import { galleryRoutes as paths } from './gallery-routes.mjs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

function checkApiContent(path, html) {
  assert.ok(
    !/<[^>]*class="(?:api-workspace|component-api)[^"]*"[^>]*aria-busy="true"/.test(
      html,
    ),
    `Unfinished API content: ${path}`,
  );
  if (path.startsWith('api/')) {
    assert.ok(
      html.includes(
        path === 'api/'
          ? 'class="api-directory"'
          : 'class="component-api api-document-reference"',
      ),
      `Missing API content: ${path}`,
    );
  }
}

function checkNavigation(path, html, base) {
  for (const [, href] of html.matchAll(/href="(\/[^"#?]*)[^"]*"/g)) {
    if (!href.includes('.')) {
      assert.ok(
        href.startsWith(base) && paths.includes(href.slice(base.length)),
        `Unknown navigation target: ${href}`,
      );
    }
  }
  assert.ok(
    !/href="(?:\?page=|#component\/|#buttons")/.test(html),
    `Legacy navigation: ${path}`,
  );
}

export async function checkPages(base = '/') {
  const sitemap = await readFile(
    new URL('dist-gallery/sitemap.xml', root),
    'utf8',
  );
  assert.equal([...sitemap.matchAll(/<loc>/g)].length, paths.length);
  const titles = new Set();
  const descriptions = new Set();
  for (const path of paths) {
    const html = await readFile(
      new URL(`dist-gallery/${path}index.html`, root),
      'utf8',
    );
    checkApiContent(path, html);
    const canonical = `https://ui.rv-grid.com${base}${path}`;
    assert.ok(
      sitemap.includes(`<loc>${canonical}</loc>`),
      `Missing sitemap URL: ${path}`,
    );
    assert.ok(
      html.includes(`rel="canonical" href="${canonical}"`),
      `Missing canonical: ${path}`,
    );
    assert.ok(
      html.includes(`property="og:url" content="${canonical}"`),
      `Missing social URL: ${path}`,
    );
    assert.match(html, /<h1[\s>]/, `Missing rendered heading: ${path}`);
    const title = html.match(/<title>(.*?)<\/title>/s)?.[1];
    assert.ok(
      title && !titles.has(title),
      `Missing or duplicate title: ${path}`,
    );
    titles.add(title);
    const description = html.match(
      /<meta name="description" content="([^"]+)"/,
    )?.[1];
    assert.ok(
      description && !descriptions.has(description),
      `Missing or duplicate description: ${path}`,
    );
    descriptions.add(description);
    checkNavigation(path, html, base);
  }
  console.log(
    `Verified ${paths.length} static pages: rendered headings, unique titles, canonicals, social URLs, sitemap and clean navigation.`,
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await checkPages();
}
