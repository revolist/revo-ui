import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const entry = new URL('../package/dashboard/arrange.ts', import.meta.url);
const result = await build({
  entryPoints: [fileURLToPath(entry)],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
});
const moduleUrl = `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`;
const { arrangeDashboard, editDashboardWidget } = await import(moduleUrl);

function measure(operation) {
  for (let warmup = 0; warmup < 10; warmup++) {
    operation();
  }
  const elapsed = [];
  for (let sample = 0; sample < 50; sample++) {
    const start = performance.now();
    operation();
    elapsed.push(performance.now() - start);
  }
  elapsed.sort((a, b) => a - b);
  return {
    median: Number(((elapsed[24] + elapsed[25]) / 2).toFixed(3)),
    p95: Number(elapsed[47].toFixed(3)),
  };
}

const rows = [];
for (const size of [20, 50, 100, 200, 400, 500]) {
  const widgets = Array.from({ length: size }, (_, i) => ({
    id: String(i),
    x: (i % 4) * 3,
    y: Math.floor(i / 4) * 2,
    width: 3,
    height: 2,
  }));
  const arrange = measure(() => arrangeDashboard(widgets));
  const resize = measure(() =>
    editDashboardWidget(widgets, '0', {
      action: 'resize',
      width: 4,
      height: 3,
    }),
  );
  rows.push({
    widgets: size,
    'arrange median (ms)': arrange.median,
    'arrange p95 (ms)': arrange.p95,
    'resize median (ms)': resize.median,
    'resize p95 (ms)': resize.p95,
  });
}
console.table(rows);
