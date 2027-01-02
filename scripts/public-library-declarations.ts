import { readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import {
  API,
  formatDiagnosticsWithColorAndContext,
} from '@typescript/native/sync';
import type { Plugin } from 'vite';
import { cleanUtilityDeclaration } from './bundled-utility-types.ts';
import { emitNativeDeclarations } from './native-declaration-emit.ts';

function isLibrarySource(file: string, root: string) {
  if (!file.startsWith(root + sep)) {
    return false;
  }
  const name = relative(root, file).replaceAll(sep, '/');
  // Angular's partial compiler publishes its own declarations.
  return (
    !/^angular(?:-adapter|-control)?\.ts$|^angular-components\//.test(name) &&
    !/\.(?:test|typecheck)\.tsx?$/.test(name)
  );
}

function svelteDeclarations(
  entries: readonly string[],
  modules: Iterable<string>,
  rootDir: string,
  outDir: string,
  rewrite: (file: string, text: string) => string,
) {
  const sources = new Map(
    entries
      .filter((entry) => entry.endsWith('.svelte.d.ts'))
      .map((file) => [file, readFileSync(file, 'utf8')]),
  );
  for (const id of modules) {
    const source = id.split('?')[0];
    if (!isAbsolute(source) || !source.endsWith('.svelte')) {
      continue;
    }
    const declaration = resolve(source) + '.d.ts';
    if (declaration.startsWith(rootDir + sep) && !sources.has(declaration)) {
      // Internal Svelte modules can be in the bundle without an authored type.
      sources.set(
        declaration,
        "export { SvelteComponent as default } from 'svelte';\n",
      );
    }
  }
  return Array.from(sources, ([file, content]) => {
    const fileName = relative(rootDir, file).replaceAll(sep, '/');
    return {
      type: 'asset' as const,
      fileName,
      source: rewrite(resolve(outDir, fileName), content),
    };
  });
}

export function publicLibraryDeclarations(
  rewrite: (file: string, text: string) => string,
): Plugin {
  let root: string;
  let outDir: string;

  return {
    name: 'native-public-library-declarations',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(root, config.build.outDir);
    },
    generateBundle() {
      using compiler = new API();
      const config = compiler.parseConfigFile(resolve(root, 'tsconfig.json'));
      if (config.errors.length) {
        this.error(
          formatDiagnosticsWithColorAndContext(config.errors, compiler),
        );
      }
      const rootDir = resolve(root, 'package');
      const entries = config.fileNames
        .map((file) => resolve(file))
        .filter((file) => isLibrarySource(file, rootDir));
      const declarations = emitNativeDeclarations(compiler, entries, {
        ...config.options,
        rootDir,
        outDir,
        declaration: true,
        emitDeclarationOnly: true,
        incremental: false,
        noEmit: false,
      });
      for (const [file, { text }] of declarations) {
        this.emitFile({
          type: 'asset',
          fileName: relative(outDir, file).replaceAll(sep, '/'),
          source: cleanUtilityDeclaration(rewrite(file, text)),
        });
      }
      const svelte = svelteDeclarations(
        entries,
        this.getModuleIds(),
        rootDir,
        outDir,
        rewrite,
      );
      for (const asset of svelte) {
        this.emitFile(asset);
      }
    },
  };
}
