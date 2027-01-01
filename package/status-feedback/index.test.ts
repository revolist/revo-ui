// @vitest-environment node

import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { createFileSystemLayer } from '@typescript/native/fs';
import {
  API,
  formatDiagnostics,
  JsxEmit,
  ModuleKind,
  ModuleResolutionKind,
  type RawCompilerOptions,
  ScriptTarget,
} from '@typescript/native/sync';
import { compileAsync } from 'sass-embedded';

// Allow the TypeScript consumer check to finish on shared CI runners.
it('compiles the status feedback entry with strict side-effect import checks and no SCSS declarations', () => {
  const options: RawCompilerOptions = {
    target: ScriptTarget.ES2022,
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    jsx: JsxEmit.ReactJSX,
    jsxImportSource: 'preact',
    skipLibCheck: true,
    noEmit: true,
    noUncheckedSideEffectImports: true,
    types: [],
  };
  // Match Angular's SVG support without Vite's ambient stylesheet modules.
  const assets = resolve(import.meta.dirname, 'consumer-assets.d.ts');
  using compiler = new API();
  using snapshot = compiler.createSnapshot({
    fileSystem: createFileSystemLayer([
      [
        assets,
        "declare module '*.svg?raw' { const svg: string; export default svg; }",
      ],
    ]),
    createPrograms: [
      {
        rootFiles: [resolve(import.meta.dirname, 'index.ts'), assets],
        compilerOptions: options,
      },
    ],
  });
  const [{ program }] = snapshot.getProjects();
  const diagnostics = [
    ...program.getGlobalDiagnostics(),
    ...program.getProgramDiagnostics(),
    ...program.getSyntacticDiagnostics(),
    ...program.getSemanticDiagnostics(),
  ];
  expect(formatDiagnostics(diagnostics, program)).toBe('');
}, 30_000);

it('includes feedback panel and badge styles in the shared stylesheet', async () => {
  const { css } = await compileAsync(
    resolve(import.meta.dirname, '../styles.scss'),
    {
      logger: { warn() {}, debug() {} },
    },
  );
  expect(css).toContain('.rv-status-feedback {');
  expect(css).toContain('.rv-status-badge {');
});
