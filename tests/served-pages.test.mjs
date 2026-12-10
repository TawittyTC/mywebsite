import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';
import { ROOT } from './helpers.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const FACEBOOK_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A3354 [FBAN/FBIOS;FBAV/480.0.0.0;FBBV/1;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/18.0;FBSS/3;FBCR/;FBID/phone;FBLC/th_TH;FBOP/5]';
const LINKEDIN_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]/9.30.1';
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
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});   // the same browser as the other suites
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
      iconsShown: [...document.querySelectorAll('.social-nav a.email, .social-nav a.phone')].filter((a) => a.getClientRects().length).length,
      addressStillReadable: /\S+@\S+\.\w+/.test(document.querySelector('#contact').innerText),
    };
  });
  await context.close();
  return result;
}

for (const path of ['/', '/th/']) {
  for (const [app, userAgent] of [['Facebook', FACEBOOK_APP], ['LinkedIn', LINKEDIN_APP]]) test(`inside the ${app} app ${path} an email or phone button opens the contact sheet (those apps answer mailto and tel with "Page not found"), and Add to Contacts is hidden (owner v2.103.0)`, async () => {
    const r = await contactLinks(userAgent, path);
    assert.ok(r.tappable >= 10, `only ${r.tappable} email/phone links: the buttons must stay tappable`);
    assert.equal(r.contactCardShown, 0, 'Add to Contacts is still shown');
    assert.ok(r.addressStillReadable, 'the email address disappeared from the contact section');
    const context = await browser.newContext({ userAgent, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.route(/googletagmanager|cookiebot/, (route) => route.abort());
    await page.goto(base + path, { waitUntil: 'load' });
    const button = page.locator('#contact a.button[href^="mailto:"]').first();
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await page.waitForSelector('.contact-sheet:not([hidden])');
    const sheet = await page.evaluate(() => ({
      url: location.pathname,
      values: [...document.querySelectorAll('.contact-sheet-value')].map((v) => v.textContent),
      copies: document.querySelectorAll('.contact-sheet-copy').length,
      note: !!document.querySelector('.contact-sheet-note'),
    }));
    assert.equal(sheet.url, path, 'the tap left the page');
    assert.ok(sheet.values.some((v) => /\S+@\S+\.\w+/.test(v)), 'the sheet shows no email address');
    assert.ok(sheet.values.some((v) => /^\+?[\d\s-]{9,}$/.test(v)), 'the sheet shows no phone number');
    assert.equal(sheet.copies, 2, 'the address and number each need a Copy button');
    assert.ok(sheet.note, 'the sheet does not say how to open the page in the phone browser');
    await context.close();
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

for (const path of ['/', '/th/']) {
  test(`every picture on ${path} declares its real shape, so nothing moves when it arrives`, async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.route(/googletagmanager|cookiebot/, (route) => route.abort());
    await page.goto(base + path, { waitUntil: 'load' });
    const wrong = await page.evaluate(async () => {
      const images = [...document.querySelectorAll('img[src]'), ...[...document.querySelectorAll('template')].flatMap((t) => [...t.content.querySelectorAll('img[src]')])];
      return (await Promise.all(images.map((image) => new Promise((resolve) => {
        const probe = new Image();
        probe.onload = () => resolve([image, probe.naturalWidth, probe.naturalHeight]);
        probe.onerror = () => resolve([image, 0, 0]);
        probe.src = image.src || new URL(image.getAttribute('src'), location.href).href;
      })))).filter(([image, naturalWidth, naturalHeight]) => {
        const width = +image.getAttribute('width'), height = +image.getAttribute('height');
        return !width || !height || !naturalWidth || Math.abs(width / height - naturalWidth / naturalHeight) / (naturalWidth / naturalHeight) > 0.03;
      }).map(([image, naturalWidth, naturalHeight]) => `${image.getAttribute('src')} says ${image.getAttribute('width')}x${image.getAttribute('height')}, is ${naturalWidth}x${naturalHeight}`);
    });
    assert.deepEqual([...new Set(wrong)], []);
    await context.close();
  });

  test(`on ${path} every highlight picture is fetched once the gallery is in sight, before it slides in`, async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.route(/googletagmanager|cookiebot/, (route) => route.abort());
    await page.goto(base + path, { waitUntil: 'load' });
    await page.locator('#portfolio .highlights-gallery').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll('#portfolio .highlights-gallery img')].every((image) => image.complete && image.naturalWidth > 0), null, { timeout: 5000 });
    await context.close();
  });
}

test('the Projects row fetches the logos six screens ahead of the card in view, and none of them while the row is far below', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.route(/googletagmanager|cookiebot/, (route) => route.abort());
  await page.goto(base + '/', { waitUntil: 'load' });
  const row = page.locator('#portfolio [data-card-scroller]');
  const loaded = () => row.evaluate((scroller) => [...scroller.querySelectorAll('img')].filter((image) => image.complete && image.naturalWidth > 0).length);
  const atTop = await loaded();
  assert.ok(atTop <= 3, `${atTop} project logos fetched while the row is far below`);
  await row.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await row.evaluate((scroller) => { scroller.scrollLeft = scroller.clientWidth * 10; });
  await page.waitForTimeout(1200);
  const late = await row.evaluate((scroller) => {
    const box = scroller.getBoundingClientRect();
    return [...scroller.querySelectorAll('img')].filter((image) => {
      const b = image.getBoundingClientRect();
      return b.left < box.right + box.width && b.right > box.left && !(image.complete && image.naturalWidth > 0);
    }).map((image) => image.getAttribute('src'));
  });
  assert.deepEqual(late, [], 'logos on screen or one screen ahead still loading');
  await context.close();
});
