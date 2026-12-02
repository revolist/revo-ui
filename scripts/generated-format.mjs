import { readFileSync } from 'node:fs';
import { format } from 'prettier';
import svelte from 'prettier-plugin-svelte';

const { plugins: _plugins, ...options } = JSON.parse(
  readFileSync(new URL('../.prettierrc.json', import.meta.url), 'utf8'),
);

/** Keep generated output aligned with the repository formatting options. */
export function formatGenerated(content, filepath) {
  return format(content, { ...options, filepath, plugins: [svelte] });
}
