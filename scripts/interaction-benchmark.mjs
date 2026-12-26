import { availableParallelism, cpus, platform, release } from 'node:os';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import {
  measureConsumer,
  measureEntry,
  measurePackage,
} from './bundle-size.mjs';

const samples = Number(process.env.REVO_UI_BENCH_SAMPLES ?? 7);
if (!Number.isInteger(samples) || samples < 1) {
  throw new Error('REVO_UI_BENCH_SAMPLES must be a positive integer');
}

const scenarios =
  process.env.REVO_UI_BENCH_SCENARIOS?.split(',').filter(Boolean) ?? [];

function quantiles(samples) {
  const values = [...samples].sort((a, b) => a - b);
  const at = (fraction) => values[Math.ceil(values.length * fraction) - 1];
  return { median: at(0.5), p95: at(0.95), worst: values.at(-1) };
}

async function artifact(path) {
  const manifest = JSON.parse(await readFile(resolve(path, 'package.json')));
  const entry = (subpath) => resolve(path, manifest.exports[subpath].import);
  const imports = [
    [
      './behaviors',
      'attachRovingFocus, attachResizeHandle, createFocusRecovery, createTypeahead, optionIndexForKey, PopoverController, restoreFocus, startDragSession',
    ],
    ['./agent', 'createRevoAgent, defineAgentAction'],
    ['./dropdown/control', 'createDropdownControl'],
  ];
  const entries = imports.map(
    ([subpath, names]) =>
      `import { ${names} } from ${JSON.stringify(entry(subpath))};`,
  );
  const exports = imports.map(([, names]) => names).join(', ');
  const scenarios = fileURLToPath(
    new URL('./interaction-benchmark-scenarios.mjs', import.meta.url),
  );
  const { code } = await measureConsumer(`
    ${entries.join('\n')}
    import { measureInteractions } from ${JSON.stringify(scenarios)};
    const api = { ${exports} };
    globalThis.measureUiInteractions = (options) => measureInteractions(api, options);
  `);

  const sizes = await measurePackage(path);
  const additional = {
    main: '.',
    button: './buttons/svg-button',
    behaviors: './behaviors',
    testing: './testing',
    agent: './agent',
    'native-dropdown': './dropdown/control',
  };
  for (const [label, subpath] of Object.entries(additional)) {
    const { bytes, gzip } = await measureEntry(entry(subpath));
    sizes[label] = { bytes, gzip };
  }
  return { code, path, sizes, runs: [] };
}

async function sampleInPage(browser, bundle) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  try {
    await page.addScriptTag({ content: bundle });
    for (let warmup = 0; warmup < 2; warmup++) {
      await page.evaluate(
        (names) => globalThis.measureUiInteractions({ names }),
        scenarios,
      );
    }
    const timing = await page.evaluate(
      (names) => globalThis.measureUiInteractions({ names }),
      scenarios,
    );
    const resources = await page.evaluate(
      (names) =>
        globalThis.measureUiInteractions({ names, trackResources: true }),
      scenarios,
    );
    return Object.fromEntries(
      Object.entries(timing).map(([name, result]) => [
        name,
        { ...result, resources: resources[name].resources },
      ]),
    );
  } finally {
    await page.close();
  }
}

function summarize({ path, sizes, runs }) {
  const timing = Object.fromEntries(
    Object.keys(runs[0]).map((name) => [
      name,
      quantiles(runs.map((run) => run[name].ms)),
    ]),
  );
  return { path, sizes, timing, runs };
}

const [, , baseline, candidate] = process.argv;
if (!baseline || !candidate) {
  throw new Error(
    'Usage: node scripts/interaction-benchmark.mjs BASELINE_DIST CANDIDATE_DIST',
  );
}
const a = await artifact(resolve(baseline));
const b = await artifact(resolve(candidate));
const browser = await chromium.launch();
try {
  for (let index = 0; index < samples; index++) {
    for (const target of index % 2 ? [b, a] : [a, b]) {
      target.runs.push(await sampleInPage(browser, target.code));
    }
  }
  console.log(
    JSON.stringify(
      {
        environment: {
          node: process.version,
          os: `${platform()} ${release()}`,
          cpu: cpus()[0]?.model,
          cores: availableParallelism(),
          browser: `Chromium ${browser.version()}`,
          viewport: { width: 1280, height: 900 },
          samples,
          scenarios,
          warmupsPerSample: 2,
        },
        baseline: summarize(a),
        candidate: summarize(b),
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
