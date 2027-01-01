import {
  DiagnosticCategory,
  formatDiagnosticsWithColorAndContext,
  type API,
  type RawCompilerOptions,
} from '@typescript/native/sync';

export function emitNativeDeclarations(
  compiler: API,
  entries: readonly string[],
  options: RawCompilerOptions,
) {
  const program = compiler.createProgram(entries, options);
  try {
    const result = program.emitToString();
    const errors = [
      ...program.getProgramDiagnostics(),
      ...program.getGlobalDiagnostics(),
      ...program.getSyntacticDiagnostics(),
      ...program.getSemanticDiagnostics(),
      ...result.diagnostics,
    ].filter(({ category }) => category === DiagnosticCategory.Error);
    if (errors.length) {
      throw new Error(formatDiagnosticsWithColorAndContext(errors, program));
    }
    if (result.emitSkipped) {
      throw new Error(`Could not emit declarations into ${options.outDir}.`);
    }
    return result.outputFiles;
  } finally {
    program.dispose();
  }
}
