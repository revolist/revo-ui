import manifest from './component-pages.json';

export type PlaygroundPage = { id: string; name: string; title: string };

export type ControlPage = PlaygroundPage & {
  family: string;
  description: string;
  examples: string[];
  playgrounds?: PlaygroundPage[];
};

// The manifest is also consumed by the static gallery build.
export const controlPages: readonly ControlPage[] = manifest;

export function pageIncludesControl(page: ControlPage, name: string) {
  return (
    page.name === name || page.playgrounds?.some((item) => item.name === name)
  );
}

export function controlPageForName(name: string, family?: string) {
  return controlPages.find(
    (page) =>
      pageIncludesControl(page, name) && (!family || page.family === family),
  );
}

export function controlPageForExample(family: string, id: string) {
  return controlPages.find(
    (page) => page.family === family && page.examples.includes(id),
  );
}

export function hasFamilyOverview(family: string, id: string) {
  return family !== 'Buttons' && !controlPages.some((page) => page.id === id);
}
