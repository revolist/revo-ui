import { dirname, relative, resolve } from 'node:path';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import {
  API,
  JsxEmit,
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
} from '@typescript/native/sync';
import type { Plugin, ResolvedConfig } from 'vite';
import { emitNativeDeclarations } from './native-declaration-emit.ts';

/** Bundle private workspace utility declarations with each consuming product. */
export function createBundledUtilityTypes(
  packageRoot: string,
  output = resolve(packageRoot, 'dist'),
) {
  const owners = ['dates', 'chart-utils'].map((name) => ({
    name: `@revolist/ui-${name}`,
    source: resolve(packageRoot, 'internal', name, 'src'),
    destination: resolve(output, '_shared', `ui-${name}`),
  }));
  function rewrite(filePath: string, content: string) {
    return content.replace(
      /(['"])(@revolist\/(?:ui-chart-utils|chart-utils|ui-dates|dates|ui|data-query))(?:\/([^'"]+))?\1/g,
      (_match, quote: string, name: string, subpath?: string) => {
        const owner = owners.find((candidate) => candidate.name === name);
        if (!owner) {
          return _match;
        }
        const target =
          relative(
            dirname(filePath),
            resolve(
              owner.destination,
              subpath ?? (name === '@revolist/ui' ? 'native' : 'index'),
            ),
          ).replaceAll('\\', '/') +
          (name === '@revolist/data-query' ? '.js' : '');
        return `${quote}${target.startsWith('.') ? target : `./${target}`}${quote}`;
      },
    );
  }
  return {
    rewrite,
    plugin: {
      name: 'bundled-utility-declarations',
      configResolved(this: void, config: ResolvedConfig) {
        for (const owner of owners) {
          owner.destination = resolve(
            config.root,
            config.build.outDir,
            '_shared',
            owner.name.slice('@revolist/'.length),
          );
        }
      },
      closeBundle() {
        writeUtilityDeclarations(owners, rewrite);
      },
    } satisfies Plugin,
  };
}

function writeUtilityDeclarations(
  owners: readonly { source: string; destination: string }[],
  rewrite: (file: string, text: string) => string,
) {
  const compiler = new API();
  try {
    const outputs = owners.map(({ source, destination }) =>
      emitUtilityDeclarations(compiler, source, destination),
    );
    for (const files of outputs) {
      for (const [filePath, { text }] of files) {
        mkdirSync(dirname(filePath), { recursive: true });
        writeFileSync(
          filePath,
          cleanUtilityDeclaration(rewrite(filePath, text)),
        );
      }
    }
  } finally {
    compiler.close();
  }
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(file);
    }
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [file]
      : [];
  });
}

function emitUtilityDeclarations(
  compiler: API,
  source: string,
  destination: string,
) {
  return emitNativeDeclarations(compiler, sourceFiles(source), {
    target: ScriptTarget.ESNext,
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    declaration: true,
    emitDeclarationOnly: true,
    skipLibCheck: true,
    strict: true,
    types: [],
    jsx: JsxEmit.ReactJSX,
    jsxImportSource: 'preact',
    rootDir: source,
    outDir: destination,
  });
}

export function cleanUtilityDeclaration(content: string): string {
  // Consumer TypeScript projects need the declarations, including raw SVG types.
  // The product's JavaScript already owns the corresponding assets.
  return content
    .replace(/^import ['"][^'"]+\.(?:scss|css)['"];\r?\n?/gm, '')
    .replace(
      /^export \{ default as (\w+) \} from ['"][^'"]+\?raw['"];\r?\n?/gm,
      'export declare const $1: string;\n',
    );
}
