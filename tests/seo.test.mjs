import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = 'https://mulisamuel.name.ng/';
const html = read('index.html');
const name = 'Muli Samuel';
const role = 'Mechanical Engineer & Software Developer';

test('homepage identifies the same person in the static page, search and social tags', () => {
  const title = name + ' | ' + role.replace('&', '&amp;');
  assert.ok(html.includes('<title>' + title + '</title>'));
  assert.ok(html.includes('<h1 id="intro">' + name + '</h1>'));
  assert.ok(html.includes('<span class="brand-name">' + name + '</span>'));
  const description = html.match(/<meta name="description" content="([^"]+)"/)[1].replaceAll('&amp;', '&');
  const bio = html.match(/<div class="bio">([\s\S]*?)<\/div>/)[1].replaceAll('&amp;', '&');
  for (const text of [name, role, 'Nairobi, Kenya', 'Machakos University']) {
    assert.ok(description.includes(text) && bio.includes(text), text);
  }
});

test('Person, ProfilePage and WebSite reference the published biography, skills and profiles', () => {
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(raw);
  assert.equal(data['@context'], 'https://schema.org');
  const find = type => data['@graph'].find(node => node['@type'] === type);
  const person = find('Person');
  const page = find('ProfilePage');
  const site = find('WebSite');
  assert.equal(person.name, name);
  assert.equal(person.jobTitle, role);
  assert.equal(person.homeLocation.name, 'Nairobi, Kenya');
  assert.equal(person.affiliation.name, 'Machakos University');
  for (const skill of ['AutoCAD', 'SolidWorks', 'JavaScript', 'Python', 'C++']) {
    assert.ok(person.knowsAbout.includes(skill) && html.split('<body>')[1].includes(skill), skill);
  }
  for (const node of [person, page, site]) assert.equal(node.url, home);
  assert.equal(page.mainEntity['@id'], person['@id']);
  assert.equal(site.publisher['@id'], person['@id']);
  assert.equal(page.isPartOf['@id'], site['@id']);
  const contact = html.split('<section id="contact"')[1].split('<form')[0];
  const profiles = [...contact.matchAll(/<a href="(https:[^"]+)" aria-label=/g)].map(m => m[1]);
  assert.equal(new Set(profiles).size, 5);
  assert.deepEqual(new Set(person.sameAs), new Set(profiles));
  assert.equal(person.contactPoint.url, 'https://wa.me/' + person.telephone.slice(1));
  assert.ok(contact.includes('href="' + person.contactPoint.url + '"'));
  assert.equal(page.primaryImageOfPage.url, home + 'img/rotor-1152.webp');
  assert.ok(html.includes('img/rotor-1152.webp 1152w'));
});

test('robots and sitemap advertise only clean canonical pages and the original rotor', () => {
  const robots = read('robots.txt');
  assert.match(robots, /^User-agent: \*\s+Allow: \/\s+Sitemap: https:\/\/mulisamuel\.name\.ng\/sitemap\.xml\s*$/);
  const xml = read('sitemap.xml');
  const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(pages, [home, home + 'age-calculator/', home + 'unit-converter/']);
  for (const url of pages) {
    const file = new URL(url).pathname.slice(1) + 'index.html';
    assert.ok(read(file).includes('<link rel="canonical" href="' + url + '">'));
  }
  assert.ok(xml.includes('<image:loc>' + home + 'img/rotor-1152.webp</image:loc>'));
});

test('the homepage, section entries and tools have one top heading, ordered subheadings and alt text', () => {
  for (const path of ['', 'about/', 'services/', 'portfolio/', 'contact/', 'unit-converter/', 'age-calculator/']) {
    const page = read(path + 'index.html');
    const levels = [...page.matchAll(/<h([1-6])\b/g)].map(m => Number(m[1]));
    assert.equal(levels[0], 1, path);
    assert.equal(levels.filter(n => n === 1).length, 1, path);
    levels.slice(1).forEach((n, i) => assert.ok(n <= levels[i] + 1, path));
    for (const image of page.matchAll(/<img\b[^>]*>/g)) assert.match(image[0], /\balt="[^"]+"/);
  }
  assert.match(html, /<img class="rotor"[^>]+alt="[^"]+turbine rotor/);
});

test('the code blocks in the installation guide match the files being deployed', () => {
  const source = { html, text: read('robots.txt'), xml: read('sitemap.xml'), apache: read('.htaccess') };
  const blocks = [...read('SEO.md').matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)];
  assert.equal(blocks.length, 8);
  for (const [, language, snippet] of blocks) {
    assert.ok(source[language].includes(snippet.trim()), 'Update the ' + language + ' example in SEO.md');
  }
});
