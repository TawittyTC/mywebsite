import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';
import { ROOT } from './helpers.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const FACEBOOK_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A3354 [FBAN/FBIOS;FBAV/480.0.0.0;FBBV/1;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/18.0;FBSS/3;FBCR/;FBID/phone;FBLC/th_TH;FBOP/5]';
const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

let server, base, browser;
before(async () => {
  server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = join(ROOT, path);
    if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function contactLinks(userAgent, path) {
  const context = await browser.newContext({ userAgent, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.route(/googletagmanager|cookiebot/, (route) => route.abort());
  await page.goto(base + path, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof siteText === 'function');
  const result = await page.evaluate(() => {
    const links = 'a[href^="mailto:"], a[href^="tel:"]';
    const inTemplates = [...document.querySelectorAll('template')].flatMap((t) => [...t.content.querySelectorAll(links)]);
    return {
      tappable: document.querySelectorAll(links).length + inTemplates.length,
      contactCardShown: [...document.querySelectorAll('a[href$=".vcf"]')].filter((a) => a.getClientRects().length).length,
      addressStillReadable: /\S+@\S+\.\w+/.test(document.querySelector('#contact').innerText),
    };
  });
  await context.close();
  return result;
}

for (const path of ['/', '/th/']) {
  test(`inside the Facebook app ${path} shows email, phone and contact card as plain text, since the app answers those links with "Page not found"`, async () => {
    const r = await contactLinks(FACEBOOK_APP, path);
    assert.equal(r.tappable, 0, 'an email or phone link can still be tapped');
    assert.equal(r.contactCardShown, 0, 'Add to Contacts is still shown');
    assert.ok(r.addressStillReadable, 'the email address disappeared from the contact section');
  });

  test(`in Safari ${path} keeps every email, phone and contact card link`, async () => {
    const r = await contactLinks(SAFARI, path);
    assert.ok(r.tappable >= 10, `only ${r.tappable} email/phone links`);
    assert.equal(r.contactCardShown, 1);
  });
}

for (const path of ['/', '/th/']) {
  test(`every certificate picture on ${path} loads`, async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.route(/googletagmanager|cookiebot/, (route) => route.abort());
    const missing = [];
    page.on('response', (response) => { if (/certificate/.test(response.url()) && response.status() >= 400) missing.push(response.url()); });
    await page.goto(base + path, { waitUntil: 'load' });
    await page.locator('#certificates').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelectorAll('#certificates .cert-img img').length > 0);
    const sources = await page.$$eval('#certificates .cert-img img', (images) => images.map((image) => image.getAttribute('src')));
    const statuses = await Promise.all(sources.map((source) => page.evaluate((url) => fetch(url).then((r) => r.status), source)));
    assert.equal(sources.length, 32);
    assert.deepEqual(statuses.filter((status) => status !== 200), [], `broken certificate pictures: ${missing.slice(0, 3)}`);
    await context.close();
  });
}
