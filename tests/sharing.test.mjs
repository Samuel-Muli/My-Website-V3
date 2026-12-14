import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const host = 'https://www.mulisamuel.name.ng';
const pages = {
  'index.html': '/',
  'portfolio/index.html': '/portfolio',
  'about/index.html': '/about',
  'services/index.html': '/services',
  'contact/index.html': '/contact',
  'age-calculator/index.html': '/age-calculator/',
  'unit-converter/index.html': '/unit-converter/',
  'Your Age.html': '/age-calculator/',
  'unit converter.html': '/unit-converter/'
};

for (const [file, path] of Object.entries(pages)) {
  test('static share metadata for ' + file, () => {
    const html = readFileSync(new URL(file, root), 'utf8');
    // A link unfurler must not need to execute the redirect or the application.
    const head = html.split(/<script|<\/head>/)[0];
    const meta = Object.fromEntries([...head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)"/g)]
      .map(([, key, value]) => [key, value]));
    const title = head.match(/<title>(.+)<\/title>/)?.[1];
    assert.ok(title && meta.description);
    assert.equal(meta['og:type'], 'website');
    assert.equal(meta['og:url'], host + path);
    assert.ok(head.includes('<link rel="canonical" href="' + host + path + '">'));
    assert.equal(meta['twitter:card'], 'summary_large_image');
    for (const namespace of ['og', 'twitter']) {
      assert.equal(meta[namespace + ':title'], title);
      assert.equal(meta[namespace + ':description'], meta.description);
      assert.ok(meta[namespace + ':image:alt']);
      assert.equal(meta[namespace + ':image'], meta['og:image']);
    }
    const card = path.endsWith('/') && path !== '/' ? path.slice(1, -1) : 'portfolio';
    assert.equal(meta['og:image'], host + '/img/social/' + card + '.jpg');
    assert.equal(meta['og:image:secure_url'], meta['og:image']);
    assert.equal(meta['og:image:type'], 'image/jpeg');
    assert.equal(meta['og:image:width'], '1200');
    assert.equal(meta['og:image:height'], '630');
    const jpeg = readFileSync(new URL('img/social/' + card + '.jpg', root));
    assert.equal(jpeg.readUInt16BE(), 0xffd8);
    assert.ok(jpeg.length < 300 * 1024);
    assert.doesNotMatch(html, /<a\b[^>]*\shref="[^"]*\.html/i);
    for (const [, href] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (href.startsWith('#') || href.startsWith('https:')) continue;
      const url = new URL(href, new URL(file, root));
      assert.ok(existsSync(url), 'Missing local resource ' + href);
    }
  });
}

test('legacy tool links point to their new directories and preserve the query', () => {
  for (const name of ['Your Age.html', 'unit converter.html']) {
    const html = readFileSync(new URL(name, root), 'utf8');
    assert.ok(html.includes("location.replace('" + pages[name].slice(1) + "' + location.search)"));
  }
  const portfolio = readFileSync(new URL('index.html', root), 'utf8');
  assert.match(portfolio, /href="unit-converter\/"/);
  assert.match(portfolio, /href="age-calculator\/"/);
});
