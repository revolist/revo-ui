import {
  readFileSync,
  readdirSync,
  writeFileSync,
  rmSync,
  existsSync,
  mkdirSync,
} from 'node:fs';
import { basename, dirname, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { transformAsync } from '@babel/core-angular';

const modulePath = (from, to) => {
  const path = relative(dirname(from), to).replaceAll('\\', '/');
  return path.startsWith('.') ? path : `./${path}`;
};

/** Style modes share types; runtime modules remain separate to isolate styles. */
export function forwardPublicDeclaration(output, destination, target) {
  const declaration = resolve(output, `${target}.d.ts`);
  if (!existsSync(declaration)) return;
  const file = resolve(destination, `${target}.d.ts`);
  const path = modulePath(file, declaration.replace(/\.d\.ts$/, '.js'));
  const source = ts.createSourceFile(
    declaration,
    readFileSync(declaration, 'utf8'),
    ts.ScriptTarget.Latest,
  );
  const hasDefault = source.statements.some(
    (statement) =>
      (ts.isExportAssignment(statement) && !statement.isExportEquals) ||
      statement.modifiers?.some(
        (modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword,
      ) ||
      (ts.isExportDeclaration(statement) &&
        statement.exportClause &&
        ts.isNamedExports(statement.exportClause) &&
        statement.exportClause.elements.some(
          (element) => element.name.text === 'default',
        )),
  );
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

/** All generated workers come from the same pinned PDF.js module worker. */
export function sharePdfWorker(output) {
  const all = files(output);
  const workers = all.filter((file) =>
    /\/assets\/pdf\.worker\.[^/]+\.js$/.test(file.replaceAll('\\', '/')),
  );
  if (!workers.length) return;
  const canonical = resolve(output, 'browser/pdf.worker.min.mjs');
  if (!existsSync(canonical))
    throw new Error('The public PDF module worker is missing');
  const names = [...new Set(workers.map((file) => basename(file)))];
  const targets = new Set(workers);
  for (const file of all.filter(
    (file) =>
      /\.[cm]?js$/.test(file) && !targets.has(file) && file !== canonical,
  )) {
    let code = readFileSync(file, 'utf8');
    if (!names.some((name) => code.includes(name))) continue;
    const source = ts.createSourceFile(
      file,
      code,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.JS,
    );
    const edits = [];
    function visit(node) {
      if (
        ts.isStringLiteralLike(node) &&
        targets.has(resolve(dirname(file), node.text))
      ) {
        edits.push({
          start: node.getStart(source),
          end: node.end,
          value: JSON.stringify(modulePath(file, canonical)),
        });
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
    for (const edit of edits.sort((a, b) => b.start - a.start))
      code = code.slice(0, edit.start) + edit.value + code.slice(edit.end);
    if (names.some((name) => code.includes(name)))
      throw new Error(`Unresolved generated PDF worker URL: ${file}`);
    writeFileSync(file, code);
  }
  for (const file of workers) rmSync(file);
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

/** Trim generated declaration indentation without touching comments or token text. */
export function compactPublicDeclarations(output) {
  const vendor = resolve(output, '_vendor');
  const declarations = files(output).filter(
    (file) => file.endsWith('.d.ts') && !file.startsWith(vendor + sep),
  );
  for (const file of declarations) {
    const original = readFileSync(file, 'utf8');
    const source = ts.createSourceFile(file, original, ts.ScriptTarget.Latest);
    const lineStarts = source.getLineStarts();
    const indents = new Map();

    function visit(node) {
      // Token nodes include closing delimiters that forEachChild skips.
      // Keep JSDoc out of the walk so its internal whitespace stays intact.
      if (ts.isJSDoc(node)) {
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
    if (!indents.size) {
      continue;
    }
    let text = original;
    for (const [lineStart, start] of [...indents].sort(
      ([left], [right]) => right - left,
    )) {
      text = text.slice(0, lineStart) + text.slice(start);
    }
    writeFileSync(file, text);
  }
}

/** Compact generated ESM while retaining licenses and tree-shaking annotations. */
export async function compactPublicModules(output) {
  const chunks = ['_chunks', 'unstyled/_chunks'].flatMap((directory) =>
    files(resolve(output, directory)).filter((file) => file.endsWith('.js')),
  );
  for (const file of [...chunks, resolve(output, 'browser/revo-ui.js')]) {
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
