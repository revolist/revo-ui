import { readFile } from 'node:fs/promises';
import { apiRoutes } from './api-routes.mjs';

const readJson = async (name) =>
  JSON.parse(
    await readFile(new URL(`../src/${name}.json`, import.meta.url), 'utf8'),
  );

const [pages, documentation, controls, aliases] = await Promise.all([
  readJson('pages'),
  readJson('documentation'),
  readJson('component-pages'),
  readJson('component-aliases'),
]);

const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const controlIds = new Set(controls.map((page) => page.id));
export const componentRedirects = Object.entries(aliases)
  .filter(([id]) => !controlIds.has(id))
  .map(([id, target]) => {
    const [route, anchor] = target.split('#');
    const example = anchor?.startsWith('example-')
      ? anchor.slice(8)
      : undefined;
    const owner =
      example && controls.find((page) => page.examples.includes(example));
    return [`components/${id}/`, `components/${owner?.id ?? route}/`];
  });
const redirectPaths = new Set(componentRedirects.map(([path]) => path));
const componentPaths = [
  ...pages.components.map((page) => slug(page.title)),
  ...controlIds,
].map((id) => `components/${id}/`);

export const galleryRoutes = [
  ...apiRoutes,
  '',
  'components/',
  ...new Set(componentPaths.filter((path) => !redirectPaths.has(path))),
  'customize/',
  'accessibility/',
  'frameworks/',
  ...Object.keys(documentation).map((id) => `frameworks/${id}/`),
  ...pages.frameworks.map((name) => `frameworks/${slug(name)}/`),
];
