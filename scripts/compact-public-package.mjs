import {
  readFileSync,
  readdirSync,
  writeFileSync,
  rmSync,
  existsSync,
  mkdirSync,
} from 'node:fs';
import { basename, dirname, relative, resolve, sep } from 'node:path';
import {
  isExportAssignment,
  isExportDeclaration,
  isJSDoc,
  isNamedExports,
  isNoSubstitutionTemplateLiteral,
  isStringLiteral,
  SyntaxKind,
} from '@typescript/native/ast';
import { API, ScriptKind } from '@typescript/native/sync';
import { transformAsync } from '@babel/core-angular';

const modulePath = (from, to) => {
  const path = relative(dirname(from), to).replaceAll('\\', '/');
  return path.startsWith('.') ? path : `./${path}`;
};

function exportsDefault(statement) {
  if (isExportAssignment(statement)) {
    return !statement.isExportEquals;
  }
  if (
    isExportDeclaration(statement) &&
    statement.exportClause &&
    isNamedExports(statement.exportClause)
  ) {
    return statement.exportClause.elements.some(
      (element) => element.name.text === 'default',
    );
  }
  return statement.modifiers?.some(
    (modifier) => modifier.kind === SyntaxKind.DefaultKeyword,
  );
}

/** Style modes share types; runtime modules remain separate to isolate styles. */
export function forwardPublicDeclaration(
  compiler,
  output,
  destination,
  target,
) {
  const declaration = resolve(output, `${target}.d.ts`);
  if (!existsSync(declaration)) {
    return;
  }
  const file = resolve(destination, `${target}.d.ts`);
  const path = modulePath(file, declaration.replace(/\.d\.ts$/, '.js'));
  using lease = compiler.createSourceFileFromFile(declaration);
  const hasDefault = lease.sourceFile.statements.some(exportsDefault);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    `export * from '${path}';\n${hasDefault ? `export { default } from '${path}';\n` : ''}`,
  );
}

const files = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = resolve(directory, entry.name);
    return entry.isDirectory() ? files(file) : [file];
  });

function rewritePdfWorkerUrls(compiler, file, code, targets, canonical) {
  using lease = compiler.createSourceFile(file, code, {
    scriptKind: ScriptKind.JS,
  });
  const source = lease.sourceFile;
  const edits = [];
  const directory = dirname(file);
  const value = JSON.stringify(modulePath(file, canonical));
  function visit(node) {
    if (
      (isStringLiteral(node) || isNoSubstitutionTemplateLiteral(node)) &&
      targets.has(resolve(directory, node.text))
    ) {
      edits.push({ start: node.getStart(source), end: node.end });
    }
    node.forEachChild(visit);
  }
  visit(source);
  for (const { start, end } of edits.sort((a, b) => b.start - a.start)) {
    code = code.slice(0, start) + value + code.slice(end);
  }
  return code;
}

/** All generated workers come from the same pinned PDF.js module worker. */
export function sharePdfWorker(output) {
  const all = files(output);
  const workers = all.filter((file) =>
    /\/assets\/pdf\.worker\.[^/]+\.js$/.test(file.replaceAll('\\', '/')),
  );
  if (!workers.length) {
    return;
  }
  const canonical = resolve(output, 'browser/pdf.worker.min.mjs');
  if (!existsSync(canonical)) {
    throw new Error('The public PDF module worker is missing');
  }
  const names = [...new Set(workers.map((file) => basename(file)))];
  const targets = new Set(workers);
  const referencesWorker = (code) => names.some((name) => code.includes(name));
  const modules = all.filter(
    (file) =>
      /\.[cm]?js$/.test(file) && !targets.has(file) && file !== canonical,
  );
  using compiler = new API();
  for (const file of modules) {
    const code = readFileSync(file, 'utf8');
    if (!referencesWorker(code)) {
      continue;
    }
    const rewritten = rewritePdfWorkerUrls(
      compiler,
      file,
      code,
      targets,
      canonical,
    );
    if (referencesWorker(rewritten)) {
      throw new Error(`Unresolved generated PDF worker URL: ${file}`);
    }
    writeFileSync(file, rewritten);
  }
  for (const file of workers) {
    rmSync(file);
  }
}

/** Styled and unstyled controls share the same lazy PDF.js viewer stylesheet. */
export function sharePdfStyles(output) {
  const canonical = resolve(output, 'pdf_viewer.css');
  const duplicate = resolve(output, 'unstyled/pdf_viewer.css');
  if (!readFileSync(duplicate).equals(readFileSync(canonical))) {
    throw new Error('Public PDF viewer styles differ across module builds');
  }
  let rewritten = false;
  for (const file of files(resolve(output, 'unstyled/_chunks'))) {
    if (!file.endsWith('.js')) {
      continue;
    }
    const source = readFileSync(file, 'utf8');
    const before = JSON.stringify(modulePath(file, duplicate));
    if (!source.includes(before)) {
      continue;
    }
    const after = JSON.stringify(modulePath(file, canonical));
    writeFileSync(file, source.replaceAll(before, after));
    rewritten = true;
  }
  if (!rewritten) {
    throw new Error('Unresolved generated PDF viewer style URL');
  }
  rmSync(duplicate);
}

function compactDeclaration(source, original) {
  const lineStarts = source.getLineStarts();
  const indents = new Map();

  function visit(node) {
    // Token nodes include closing delimiters that forEachChild skips.
    // Keep JSDoc out of the walk so its internal whitespace stays intact.
    if (isJSDoc(node)) {
      return;
    }
    const start = node.getStart(source);
    const lineStart =
      lineStarts[source.getLineAndCharacterOfPosition(start).line];
    if (/^[ \t]+$/.test(original.slice(lineStart, start))) {
      indents.set(lineStart, start);
    }
    for (const child of node.getChildren(source)) {
      visit(child);
    }
  }

  visit(source);
  let text = original;
  for (const [lineStart, start] of [...indents].sort(
    ([left], [right]) => right - left,
  )) {
    text = text.slice(0, lineStart) + text.slice(start);
  }
  return text;
}

/** Trim generated declaration indentation without touching comments or token text. */
export function compactPublicDeclarations(output) {
  const vendor = resolve(output, '_vendor');
  const declarations = files(output).filter(
    (file) => file.endsWith('.d.ts') && !file.startsWith(vendor + sep),
  );
  using compiler = new API();
  for (const file of declarations) {
    const original = readFileSync(file, 'utf8');
    using lease = compiler.createSourceFile(file, original);
    const rewritten = compactDeclaration(lease.sourceFile, original);
    if (rewritten !== original) {
      writeFileSync(file, rewritten);
    }
  }
}

/** Compact generated ESM while retaining licenses and tree-shaking annotations. */
export async function compactPublicModules(output) {
  const modules = [output, resolve(output, 'unstyled')].flatMap((directory) => {
    const entries = readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
      .map((entry) => resolve(directory, entry.name));
    const chunks = files(resolve(directory, '_chunks')).filter((file) =>
      file.endsWith('.js'),
    );
    return [...entries, ...chunks];
  });
  for (const file of [...modules, resolve(output, 'browser/revo-ui.js')]) {
    const result = await transformAsync(readFileSync(file, 'utf8'), {
      filename: file,
      sourceType: 'module',
      babelrc: false,
      configFile: false,
      compact: true,
      // Rolldown's region markers identify bundled source files.
      shouldPrintComment: (comment) => !/^#(?:end)?region\b/.test(comment),
    });
    if (!result?.code) {
      throw new Error(`Cannot compact public module: ${file}`);
    }
    writeFileSync(file, result.code);
  }
}

/** Compact ngc output without renaming classes, stripping metadata, or folding code. */
export async function compactAngularRuntime(output) {
  for (const directory of [
    resolve(output, 'angular'),
    resolve(output, 'unstyled/angular'),
  ]) {
    for (const file of files(directory).filter((file) =>
      file.endsWith('.js'),
    )) {
      const result = await transformAsync(readFileSync(file, 'utf8'), {
        filename: file,
        sourceType: 'module',
        babelrc: false,
        configFile: false,
        compact: true,
        minified: false,
        comments: true,
      });
      if (!result?.code)
        throw new Error(`Cannot compact Angular output: ${file}`);
      writeFileSync(file, result.code);
    }
  }
}
