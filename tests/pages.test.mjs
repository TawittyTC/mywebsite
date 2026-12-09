import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { ROOT } from './helpers.mjs';

const SITE = 'https://tawittytc.github.io/mywebsite/';
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'tests', 'docs', 'assets', '.git', '.claude', '.harness', '.playwright-mcp']);
const PAGE_BUDGET_KB = 100;

function htmlPages(directory = ROOT) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return SKIPPED_DIRECTORIES.has(entry.name) ? [] : htmlPages(join(directory, entry.name));
    return entry.name.endsWith('.html') ? [join(directory, entry.name)] : [];
  });
}

const pages = htmlPages().map((file) => ({
  file,
  name: relative(ROOT, file),
  html: readFileSync(file, 'utf8'),
  url: SITE + relative(ROOT, dirname(file)).split('\\').join('/').replace(/(.)$/, '$1/'),
}));
const HOME_PAGES = new Set(['index.html', 'th/index.html']);
const subPages = pages.filter((page) => !HOME_PAGES.has(page.name));

function localFileFor(target, fromFile) {
  const path = target.split('#')[0].split('?')[0];
  if (!path) return null;
  const absolute = path.startsWith(SITE) ? join(ROOT, path.slice(SITE.length)) : resolve(dirname(fromFile), path);
  return path.endsWith('/') || (existsSync(absolute) && statSync(absolute).isDirectory()) ? join(absolute, 'index.html') : absolute;
}

function localReferences(html) {
  const attributes = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  const cssUrls = [...html.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map((match) => match[1]);
  const dataFiles = [...html.matchAll(/\bdata-[a-z-]+="([^"\s|,]+\.(?:avif|webp|png|jpe?g|svg|pdf|vcf))"/g)].map((match) => match[1]);
  return [...attributes, ...cssUrls, ...dataFiles].filter((target) =>
    !/^(?:[a-z]+:|#|\/\/)/i.test(target) || target.startsWith(SITE));
}

test('every page except the two home pages stays under the page weight budget', () => {
  for (const page of subPages) {
    const kb = statSync(page.file).size / 1024;
    assert.ok(kb <= PAGE_BUDGET_KB, `${page.name} is ${kb.toFixed(0)}KB (budget ${PAGE_BUDGET_KB}KB)`);
  }
});

function bodyOutline(html) {
  const body = html.slice(html.indexOf('<body'));
  return [...body.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)].map(([, tag, attributes]) => {
    const value = (name) => (attributes.match(new RegExp(`\\b${name}="([^"]*)"`)) || [])[1] || '';
    return `${tag} #${value('id')} .${value('class')}`;
  });
}

test('the Thai home page is the English home page in Thai, element for element', () => {
  const english = bodyOutline(pages.find((page) => page.name === 'index.html').html);
  const thai = bodyOutline(pages.find((page) => page.name === 'th/index.html').html);
  const firstDifference = english.findIndex((element, index) => element !== thai[index]);
  assert.equal(firstDifference === -1 && english.length === thai.length, true,
    `first difference at element ${firstDifference}: English "${english[firstDifference]}", Thai "${thai[firstDifference]}" (${english.length} vs ${thai.length} elements)`);
});

function bodyNumbers(html) {
  const text = html.slice(html.indexOf('<body')).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
  return (text.match(/\d[\d,.]*\d/g) || []).map((n) => (/^25\d\d$/.test(n) ? String(+n - 543) : n)).sort();
}

test('the Thai home page carries every figure of the English home page (years, counts, prices), so a change on one is made on both', () => {
  const english = bodyNumbers(pages.find((page) => page.name === 'index.html').html);
  const thai = bodyNumbers(pages.find((page) => page.name === 'th/index.html').html);
  const onlyIn = (a, b) => { const rest = [...b]; return a.filter((n) => { const i = rest.indexOf(n); if (i === -1) return true; rest.splice(i, 1); return false; }); };
  assert.deepEqual({ onlyEnglish: onlyIn(english, thai), onlyThai: onlyIn(thai, english) }, { onlyEnglish: [], onlyThai: [] });
});

test('every page has a title, a description and a canonical URL that is its own address', () => {
  for (const page of pages) {
    assert.match(page.html, /<title>[^<]{10,}<\/title>/, `${page.name}: title`);
    assert.match(page.html, /<meta\s+name="description"\s+content="[^"]{50,}">/, `${page.name}: description`);
    const canonical = page.html.match(/<link rel="canonical" href="([^"]+)">/);
    assert.ok(canonical, `${page.name}: canonical`);
    assert.equal(canonical[1], page.url, `${page.name}: canonical`);
  }
});

test('every link, asset and font a page references exists on disk', () => {
  for (const page of pages) {
    const missing = localReferences(page.html)
      .map((target) => [target, localFileFor(target, page.file)])
      .filter(([, file]) => file && !existsSync(file))
      .map(([target]) => target);
    assert.deepEqual(missing, [], `${page.name} points at files that do not exist`);
  }
});

test('no page ships an unfilled template placeholder', () => {
  for (const page of pages) {
    assert.doesNotMatch(page.html, /__[A-Z][A-Z_]+__/, `${page.name} still has a template placeholder`);
  }
});

test('every page loads the shared assets at the same version as the home page', () => {
  const home = pages.find((page) => page.name === 'index.html').html;
  const version = home.match(/style\.min\.css\?v=([\d.]+)/)[1];
  for (const page of subPages) {
    for (const [, asset, pageVersion] of page.html.matchAll(/((?:style|blog|main|gallery)\.min\.(?:css|js))\?v=([\d.]+)/g)) {
      assert.equal(pageVersion, version, `${page.name}: ${asset} at v${pageVersion}, home page at v${version}`);
    }
  }
});

test('every JSON-LD block on every page parses', () => {
  for (const page of pages) {
    for (const [, block] of page.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => JSON.parse(block), `${page.name}: JSON-LD`);
    }
  }
});

test('the sitemap lists only pages that exist and may be indexed, with their hreflang partners', () => {
  const sitemap = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  for (const url of [...listed, ...[...sitemap.matchAll(/hreflang="[^"]+" href="([^"]+)"/g)].map((match) => match[1])]) {
    const file = localFileFor(url, join(ROOT, 'index.html'));
    assert.ok(existsSync(file), `sitemap lists ${url}, which has no page`);
    assert.doesNotMatch(readFileSync(file, 'utf8'), /<meta name="robots" content="noindex/, `sitemap lists ${url}, which is noindex`);
  }
  for (const page of pages) {
    if (/<meta name="robots" content="index/.test(page.html)) {
      assert.ok(listed.includes(page.url), `${page.name} may be indexed but is not in the sitemap`);
    }
  }
});

test('every hreflang alternate points at a page that exists', () => {
  for (const page of pages) {
    for (const [, url] of page.html.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)">/g)) {
      assert.ok(existsSync(localFileFor(url, page.file)), `${page.name}: hreflang target ${url} does not exist`);
    }
  }
});

test('the client count on the web developer pages and llms.txt matches the Protollcall client list (owner v2.101.0)', () => {
  const home = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const tmpl = home.slice(home.indexOf('<template id="exp-protollcall">'), home.indexOf('</template>', home.indexOf('<template id="exp-protollcall">')));
  const clients = [...tmpl.matchAll(/<option value="([^"]*)"/g)].map((m) => m[1]).filter((v) => v !== 'all' && v !== 'general').length;
  assert.ok(clients > 0, 'no clients found in the Protollcall picker');
  const said = {
    'web-developer-bangkok/index.html': [/(\d+) enterprise clients/g],
    'th/web-developer-bangkok/index.html': [/ลูกค้าองค์กร (\d+) ราย/g],
    'llms.txt': [/(\d+) enterprise clients/g],
  };
  for (const [file, patterns] of Object.entries(said)) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    const found = patterns.flatMap((p) => [...text.matchAll(p)].map((m) => Number(m[1])));
    assert.ok(found.length > 0, `${file} no longer states the client count`);
    for (const n of found) assert.equal(n, clients, `${file} says ${n} clients, the client list holds ${clients}`);
  }
});

function visibleText(html) {
  const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  return decode(html.slice(html.indexOf('<body')).replace(/<(script|style|svg|template)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, '').replace(/​/g, '')).replace(/\s+/g, ' ');
}

test('every FAQPage question and answer is shown on its page word for word, so AI quotes what visitors read', () => {
  for (const page of pages) {
    const blocks = [...page.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const faqs = blocks.flatMap((block) => (block['@graph'] || [block])).filter((block) => block['@type'] === 'FAQPage');
    if (!faqs.length) continue;
    const shown = visibleText(page.html);
    const flatten = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const missing = faqs.flatMap((faq) => faq.mainEntity).flatMap((entry) =>
      [flatten(entry.name), flatten(entry.acceptedAnswer.text)].filter((text) => !shown.includes(text)));
    assert.deepEqual(missing, [], `${page.name}: FAQPage text not shown on the page`);
  }
});

test('the man-day rate is the same on the home pages, the web developer pages and llms.txt', () => {
  const files = ['index.html', 'th/index.html', 'web-developer-bangkok/index.html', 'th/web-developer-bangkok/index.html', 'llms.txt'];
  const rates = files.map((file) => {
    const raw = readFileSync(join(ROOT, file), 'utf8');
    const text = file.endsWith('.html') ? visibleText(raw) : raw;
    return [file, [...new Set([...text.matchAll(/([\d,]+)\s*(?:บาท)?\s*(?:per|ต่อ)\s*man-day/g)].map((m) => m[1]))]];
  });
  for (const [file, found] of rates) assert.ok(found.length > 0, `${file} no longer states the man-day rate`);
  const all = new Set(rates.flatMap(([, found]) => found));
  assert.equal(all.size, 1, `man-day rates differ: ${JSON.stringify(Object.fromEntries(rates))}`);
});

test('llms.txt lists every article in both languages', () => {
  const llms = readFileSync(join(ROOT, 'llms.txt'), 'utf8');
  const articles = pages.filter((page) => /^(?:th\/)?blog\/[^/]+\/index\.html$/.test(page.name));
  assert.ok(articles.length > 0);
  const missing = articles.filter((page) => !llms.includes(page.url)).map((page) => page.name);
  assert.deepEqual(missing, [], 'articles missing from llms.txt');
});
