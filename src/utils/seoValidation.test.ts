import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');
const CANONICAL_URL = 'https://faik-devloper.github.io/kaif-new-portfolio/';
const EXPECTED_SAME_AS = [
  'https://www.linkedin.com/in/kaifa1i/',
  'https://github.com/kaifali68791-creator',
  'https://www.instagram.com/kaifa1i/',
];

function extractMetaContent(html: string, attrName: 'name' | 'property', attrVal: string): string | null {
  const escaped = attrVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagRegex = new RegExp(`<meta\\s+[^>]*${attrName}=["']${escaped}["'][^>]*>`, 'i');
  const tagMatch = html.match(tagRegex);
  if (!tagMatch) return null;
  const contentMatch = tagMatch[0].match(/content=["']([^"']*)["']/i);
  return contentMatch ? contentMatch[1] : null;
}

function decodeBasicEntities(value: string): string {
  return value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

test('index.html has compliant SEO title, meta description, canonical, OG, and Twitter tags', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  assert.ok(titleMatch, 'Missing <title> tag');
  const titleText = decodeBasicEntities(titleMatch[1].trim());
  assert.ok(titleText.includes('Kaif Ali'), 'Title must include Kaif Ali');
  assert.ok(
    titleText.length >= 30 && titleText.length <= 60,
    `Title length should be 30-60 chars, got ${titleText.length}: "${titleText}"`,
  );

  const rawDesc = extractMetaContent(html, 'name', 'description');
  assert.ok(rawDesc, 'Missing meta description');
  const desc = decodeBasicEntities(rawDesc);
  assert.ok(desc.includes('Kaif Ali'), 'Meta description must include Kaif Ali');
  assert.ok(
    desc.length >= 120 && desc.length <= 160,
    `Meta description length should be 120-160 chars, got ${desc.length}: "${desc}"`,
  );

  assert.equal(extractMetaContent(html, 'name', 'author'), 'Kaif Ali');
  assert.ok(
    html.includes(`<link rel="canonical" href="${CANONICAL_URL}" />`),
    'Missing or mismatched canonical URL link tag',
  );

  // Open Graph & Twitter
  assert.equal(extractMetaContent(html, 'property', 'og:type'), 'website');
  assert.equal(extractMetaContent(html, 'property', 'og:url'), CANONICAL_URL);
  assert.equal(extractMetaContent(html, 'property', 'og:site_name'), 'KAIF — Beyond The Screen');
  assert.ok(extractMetaContent(html, 'property', 'og:title')?.includes('Kaif Ali'));
  assert.ok(extractMetaContent(html, 'property', 'og:description')?.includes('Kaif Ali'));
  const ogImage = extractMetaContent(html, 'property', 'og:image');
  assert.ok(ogImage?.startsWith(CANONICAL_URL), 'og:image must resolve under canonical base URL');

  assert.equal(extractMetaContent(html, 'name', 'twitter:card'), 'summary_large_image');
  assert.ok(extractMetaContent(html, 'name', 'twitter:title')?.includes('Kaif Ali'));
  assert.ok(extractMetaContent(html, 'name', 'twitter:description')?.includes('Kaif Ali'));
  assert.equal(extractMetaContent(html, 'name', 'twitter:image'), ogImage);
});

test('index.html contains valid Schema.org JSON-LD graph with Person, ProfilePage, WebSite, and real projects', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const jsonLdMatch = html.match(
    /<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/i,
  );
  assert.ok(jsonLdMatch, 'Missing JSON-LD script block');

  const parsed = JSON.parse(jsonLdMatch[1]) as {
    '@context': string;
    '@graph': Array<Record<string, unknown>>;
  };

  assert.equal(parsed['@context'], 'https://schema.org');
  assert.ok(Array.isArray(parsed['@graph']), 'JSON-LD must contain @graph array');

  const byType = (type: string) => parsed['@graph'].find((node) => node['@type'] === type);
  const website = byType('WebSite');
  const person = byType('Person');
  const profilePage = byType('ProfilePage');
  const portrait = byType('ImageObject');
  const projects = byType('ItemList');

  assert.ok(website && website.url === CANONICAL_URL, 'Valid WebSite node required');
  assert.ok(profilePage && profilePage.url === CANONICAL_URL, 'Valid ProfilePage node required');
  assert.ok(portrait && String(portrait.url).startsWith(CANONICAL_URL), 'Valid portrait ImageObject required');

  assert.ok(person, 'Person node required');
  assert.equal(person.name, 'Kaif Ali');
  assert.equal(person.jobTitle, 'Student | AI-Assisted Web & App Development');
  assert.equal(person.url, CANONICAL_URL);
  assert.deepEqual(person.sameAs, EXPECTED_SAME_AS);

  assert.ok(projects && Array.isArray(projects.itemListElement), 'ItemList projects node required');
  assert.ok(projects.itemListElement.length >= 4, 'Published projects should be listed in ItemList');

  const projectNames = (projects.itemListElement as Array<{ item: { name: string } }>).map(
    (entry) => entry.item.name,
  );
  assert.ok(projectNames.includes('Apex Velocity'));
  assert.ok(projectNames.includes('Smart Math Solver'));
});

test('public/sitemap.xml, public/robots.txt, and public/404.html are valid for GitHub Pages SEO', () => {
  const sitemap = fs.readFileSync(path.join(ROOT_DIR, 'public/sitemap.xml'), 'utf8');
  assert.ok(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(sitemap.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.ok(sitemap.includes(`<loc>${CANONICAL_URL}</loc>`));
  assert.ok(!sitemap.includes('#'), 'sitemap.xml should not contain fragment (#) URLs');

  const robots = fs.readFileSync(path.join(ROOT_DIR, 'public/robots.txt'), 'utf8');
  assert.ok(robots.includes('User-agent: *'));
  assert.ok(robots.includes('Allow: /'));
  assert.ok(robots.includes(`Sitemap: ${CANONICAL_URL}sitemap.xml`));

  const notFound = fs.readFileSync(path.join(ROOT_DIR, 'public/404.html'), 'utf8');
  assert.ok(notFound.includes('name="robots" content="noindex, nofollow"'));
});

test('Hero portrait and contact profile links expose accurate Kaif Ali metadata and rel=me signals', () => {
  const hero = fs.readFileSync(path.join(ROOT_DIR, 'src/components/HeroSection.tsx'), 'utf8');
  assert.ok(
    hero.includes('alt="Kaif Ali — Student and AI-Assisted Web & App Developer"'),
    'Hero portrait image alt text must identify Kaif Ali and role',
  );

  const contact = fs.readFileSync(path.join(ROOT_DIR, 'src/components/ContactSection.tsx'), 'utf8');
  assert.ok(contact.includes('me noopener noreferrer'), 'Contact social profiles should expose rel="me"');
});
