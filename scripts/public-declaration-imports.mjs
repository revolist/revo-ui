import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import {
  isExportDeclaration,
  isExternalModuleReference,
  isImportDeclaration,
  isImportTypeNode,
  isLiteralTypeNode,
  isStringLiteral,
} from '@typescript/native/ast';
import { API, ModuleKind, ModuleResolutionKind } from '@typescript/native/sync';

function* declarations(directory, skip) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (file === skip) {
      continue;
    }
    if (entry.isDirectory()) {
      yield* declarations(file, skip);
    } else if (entry.name.endsWith('.d.ts')) {
      yield file;
    }
  }
}

function relativeImport(from, to, suffix = '') {
  const path = relative(dirname(from), to)
    .replaceAll('\\', '/')
    .replace(/\.d\.ts$/, suffix);
  return path.startsWith('.') ? path : './' + path;
}

function resolveImport(resolver, specifier, file) {
  return resolver.resolveModuleName(specifier, dirname(file)).resolvedModule
    ?.resolvedFileName;
}

// Public declarations must resolve without a consumer installation of Preact.
function bundlePreact(output, preactRoot, resolver) {
  const preactTypes = resolve(output, '_vendor/preact');
  const copied = new Set();
  function copyDeclaration(file, destination, vendor = false) {
    if (copied.has(destination)) {
      return;
    }
    copied.add(destination);
    const content = readFileSync(file, 'utf8')
      .replace(
        /export\s*\{\s*default\s+as\s+(\w+)\s*\}\s*from\s*['"][^'"]+\?raw['"];?/g,
        'export declare const $1: string;',
      )
      .replace(
        /((?:from\s*|import\s*\(\s*)['"])([^'"]+)(['"])/g,
        (match, prefix, specifier, suffix) => {
          if (
            !/^preact(?:\/|$)/.test(specifier) &&
            !(vendor && specifier.startsWith('.'))
          ) {
            return match;
          }
          const target = resolveImport(resolver, specifier, file);
          if (!target || !target.startsWith(preactRoot + '/')) {
            throw new Error(
              `Cannot bundle Preact type: ${specifier} from ${file}`,
            );
          }
          const vendored = resolve(preactTypes, relative(preactRoot, target));
          copyDeclaration(target, vendored, true);
          return prefix + relativeImport(destination, vendored) + suffix;
        },
      );
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, content);
  }
  for (const file of declarations(output, resolve(output, '_vendor'))) {
    copyDeclaration(file, file);
  }
  mkdirSync(preactTypes, { recursive: true });
  cpSync(resolve(preactRoot, 'LICENSE'), resolve(preactTypes, 'LICENSE'));
  // Upstream Preact declarations use CommonJS export assignments.
  writeFileSync(resolve(preactTypes, 'package.json'), '{"type":"commonjs"}\n');
}

function moduleSpecifier(node) {
  if (isImportDeclaration(node) || isExportDeclaration(node)) {
    return node.moduleSpecifier;
  }
  if (isImportTypeNode(node) && isLiteralTypeNode(node.argument)) {
    return node.argument.literal;
  }
  if (isExternalModuleReference(node)) {
    return node.expression;
  }
}

function normalizeRelativeImports(source, resolver) {
  const { fileName, text } = source;
  const edits = [];
  function visit(node) {
    const specifier = moduleSpecifier(node);
    if (
      specifier &&
      isStringLiteral(specifier) &&
      specifier.text.startsWith('.')
    ) {
      const target = resolveImport(resolver, specifier.text, fileName);
      if (!target?.endsWith('.d.ts')) {
        throw new Error(
          `Cannot resolve declaration: ${specifier.text} from ${fileName}`,
        );
      }
      edits.push({
        start: specifier.getStart(source) + 1,
        end: specifier.end - 1,
        path: relativeImport(fileName, target, '.js'),
      });
    }
    node.forEachChild(visit);
  }
  visit(source);
  let rewritten = text;
  for (const { start, end, path } of edits.sort((a, b) => b.start - a.start)) {
    rewritten = rewritten.slice(0, start) + path + rewritten.slice(end);
  }
  return rewritten;
}

function normalizeDeclarations(output, compiler, resolver) {
  for (const file of declarations(output)) {
    const lease = compiler.createSourceFileFromFile(file);
    try {
      writeFileSync(file, normalizeRelativeImports(lease.sourceFile, resolver));
    } finally {
      lease.dispose();
    }
  }
}

/** Resolve directory and extensionless imports to Node-compatible declaration paths. */
export function rewritePublicDeclarationImports(output, preactRoot) {
  const compiler = new API();
  try {
    const options = {
      module: ModuleKind.ESNext,
      moduleResolution: ModuleResolutionKind.Bundler,
    };
    const vendorResolver = compiler.createModuleResolver(options);
    try {
      bundlePreact(output, preactRoot, vendorResolver);
    } finally {
      vendorResolver.dispose();
    }

    // The second resolver sees the declarations and package scope just written.
    const resolver = compiler.createModuleResolver(options);
    try {
      normalizeDeclarations(output, compiler, resolver);
    } finally {
      resolver.dispose();
    }
  } finally {
    compiler.close();
  }
}
