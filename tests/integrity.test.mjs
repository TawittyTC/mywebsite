// Static integrity — no browser needed. Guards the mistakes that are
// easy to make while editing: broken metadata, stale service-worker
// versions, missing alt text, bloated assets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.mjs';

const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

test('every JSON-LD block parses and declares a type', () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length >= 1, 'expected JSON-LD structured data');
  for (const [, body] of blocks) {
    const data = JSON.parse(body); // throws on corruption
    assert.ok(data['@context'] || data['@type'], 'JSON-LD block missing @context/@type');
  }
});

test('every internal anchor points at an existing id', () => {
  const anchors = [...html.matchAll(/href="#([a-zA-Z][\w-]*)"/g)].map((m) => m[1]);
  const missing = [...new Set(anchors)].filter((id) => !new RegExp(`id="${id}"`).test(html));
  assert.deepEqual(missing, [], `anchors without targets: ${missing.join(', ')}`);
});

test('essential metadata present (title, description, og:image, lang)', () => {
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="description"[\s\r\n]*content="[^"]+"/);
  assert.match(html, /<meta property="og:image" content="https?:[^"]+"/);
  assert.match(html, /<html[^>]+lang="/);
});

test('no content is hidden from people but served to search engines', () => {
  // Google's spam policy on hidden text: a display:none block of copy is
  // discounted at best and a manual action at worst.
  const hidden = [...html.matchAll(/<(section|div|article)[^>]*style="[^"]*display:\s*none[^"]*"[^>]*>/g)];
  assert.deepEqual(hidden.map((m) => m[0].slice(0, 80)), [], 'hidden content blocks');
  assert.doesNotMatch(html, /<meta name="keywords"/, 'meta keywords is ignored by Google and read as stuffing by Bing');
});

test('every FAQPage question is visible on the page', () => {
  // structured data has to describe content a visitor can see
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const faq = blocks.find((b) => b['@type'] === 'FAQPage');
  if (!faq) return;
  const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  // a question may mark an abbreviation up (<abbr>, inside one <span>): compare its text
  const shown = [...html.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, '').trim()));
  const missing = faq.mainEntity.map((q) => q.name).filter((q) => !shown.includes(q));
  assert.deepEqual(missing, [], 'FAQ questions only in JSON-LD');
});

test('share image is a format every social crawler reads, at the size they crop to', () => {
  const og = html.match(/<meta property="og:image" content="([^"]+)"/)[1];
  assert.match(og, /\.(jpe?g|png)$/i, `og:image ${og} — Facebook, LINE and LinkedIn do not render AVIF/WebP previews`);
  assert.ok(existsSync(join(ROOT, og.replace(/^https?:\/\/[^/]+\/mywebsite\//, ''))), 'og:image file missing');
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
});

test('every <img> declares alt text', () => {
  const imgs = [...html.matchAll(/<img[^>]*>/g)].map((m) => m[0]);
  const missing = imgs.filter((t) => !/\balt=/.test(t));
  assert.deepEqual(missing.map((t) => t.slice(0, 60)), [], 'images without alt');
});

test('the service worker stores nothing and always asks the server for the page', () => {
  const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(sw, /addAll|\.put\(|caches\.match/, 'sw.js must not store pages or files: a phone kept an old version that way');
  assert.match(sw, /mode === 'navigate'/, 'sw.js must special-case navigations');
  assert.match(sw, /cache: 'no-cache'/, 'navigations must ask the server every time');
  assert.match(sw, /caches\.delete/, 'older caches must be deleted on activate');
});

test('robots.txt and sitemap.xml exist and agree on the site URL', () => {
  assert.ok(existsSync(join(ROOT, 'robots.txt')));
  const sitemap = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /tawittytc\.github\.io\/mywebsite/);
});

test('asset size budgets hold', () => {
  const budget = (p, max) => {
    const kb = statSync(join(ROOT, p)).size / 1024;
    assert.ok(kb <= max, `${p} is ${kb.toFixed(0)}KB (budget ${max}KB)`);
  };
  // 48KB after the v2.71 keyboard and VoiceOver work (one Tab stop per
  // collection, the inert page behind a sheet, announced filter results)
  // 49KB after v2.72 (the owner's HIG picks: Reduce Motion stills and word
  // fades, swipe-free sheets with a client pop-up, longer toasts)
  // 55KB after v2.73 (sheet title bar, swipe to dismiss, one modal at a time,
  // Back to top stepping aside, finite hint loops, dark constellation inks)
  // 63KB with the hero's opening (wave, transit line, gears of three sizes)
  // 63KB after v2.83's longer class names
  // 65KB after v2.89.0: the Thai home page reads its button, toast and
  // filter wording from main.js in Thai (3 bytes a character)
  // 66KB after v2.89.6: certificates resolve from main.min.js's own folder,
  // contact links go plain inside in-app browsers, gallery pictures load on sight
  // (v2.103.0: the in-app link stripping moved to contact.js, which every page loads)
  // 67KB after v2.112.0 (owner's nine-skill audit): the bar marks the section
  // being read, the globe keeps it, the toast rises by the clicked link and the
  // card holds still under a finger
  budget('assets/js/main.min.js', 67);
  // 66KB minified (~13KB gzipped) after the v2.47 usability fixes and the
  // v2.48 surface system; 68KB after v2.71 (larger text, focus on whole
  // cards), with no unused class left to sweep. Sweep dead rules before
  // raising it again.
  // 71KB after v2.72 (segmented filter, equal-height Skills cards, press
  // states, Increase Contrast colours, Mac-only rules for the footer and toast)
  // 74KB after v2.74 (v2.73's sheet title bar, cursors and copy rules; Dark
  // Mode was shipped in v2.73 and removed again at the owner's request)
  // 84KB after v2.82 (Apple's system: one type scale on three widths, the
  // Experience figures, the Skills banner and the project highlights gallery)
  // 86KB after v2.83 (class names spelled out the apple.com way: no exp-/svc-/biz-)
  // 90KB with the v2.85.0 rhythm block, the Skills banner drawing and the floating gallery controls
  // 106KB after v2.112.0 (owner's nine-skill audit): 17px reading text on
  // phones, a 68ch measure, Thai line height 1.65, blue card links
  // 108KB after v2.113 (owner): Protollcall's two titled roles, LinkedIn-style, beside the job description
  // 112KB after v2.114.5 (owner): the experience cards' 8-point grid
  // 115KB after v2.116.0 (owner): the apple.com footer (footnotes, directory, folding rows on phones)
  budget('assets/css/style.min.css', 115);
  for (const f of readdirSync(join(ROOT, 'assets/img/certificate'))) {
    budget(`assets/img/certificate/${f}`, 80);
  }
});

test('main.min.js ships clean (no console.log, no unsupported syntax)', () => {
  const min = readFileSync(join(ROOT, 'assets/js/main.min.js'), 'utf8');
  assert.doesNotMatch(min, /console\.log/, 'stray console.log in production bundle');
  // `?.` followed by a digit is a ternary + decimal (e.g. `x?.15:1`),
  // which the spec explicitly excludes from optional chaining
  assert.doesNotMatch(min, /\?\.(?![0-9])/, 'optional chaining breaks older Safari');
  assert.doesNotMatch(min, /\w\?\?\w/, 'nullish coalescing breaks older Safari');
});

test('the page publishes the city, not a home street address', () => {
  assert.doesNotMatch(html, /"streetAddress"/, 'street address in structured data');
  assert.doesNotMatch(html, /45\/411/, 'house number on the page');
});

test('the CV link points at a PDF that exists', () => {
  const cv = html.match(/href="(assets\/cv\/[^"]+\.pdf)"/);
  assert.ok(cv, 'no CV download link');
  assert.ok(existsSync(join(ROOT, cv[1])), `${cv[1]} missing`);
});

test('every company logo a project card names exists, and stays small', () => {
  // the list's small logos (data-logo) and the cards' large ones (clients/card/)
  const logos = [...new Set([...html.matchAll(/data-logo="([^"]+)"/g), ...html.matchAll(/src="(assets\/img\/clients\/card\/[^"]+)"/g)].map((m) => m[1]))];
  assert.ok(logos.length > 0, 'no client logos found');
  for (const src of logos) {
    assert.ok(existsSync(join(ROOT, src)), `${src} missing`);
    const kb = statSync(join(ROOT, src)).size / 1024;
    assert.ok(kb <= 32, `${src} is ${kb.toFixed(0)}KB (budget 32KB)`);
  }
});
