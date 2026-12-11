// v2.105.0 (owner picks round 3): local nav, process steps, FAQ topics,
// the home articles feature and the five-style articles page.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createContext, styled, ROOT } from './helpers.mjs';

let ctx;
before(async () => { ctx = await createContext(); });
after(async () => { await ctx.close(); });

const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

async function open(path, opts = {}) {
  const page = await ctx.browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...opts });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(ctx.srv.url + path, { waitUntil: 'load' });
  await page.waitForFunction(styled, null, { timeout: 8000 });
  return { page, errors };
}

test('local nav: every link reaches its section, and the bar does not cover the section heading (EN and TH)', async () => {
  for (const path of ['/index.html', '/th/index.html']) {
    const { page, errors } = await open(path);
    const links = await page.$$eval('.local-nav-links a', (as) => as.map((a) => a.getAttribute('href')));
    assert.deepEqual(links, ['#resume', '#experience', '#portfolio', '#services', '#popular'], path);
    assert.equal(await page.$('.local-nav-cta'), null, `${path}: no Contact button in the bar`);
    const bar = await page.$eval('.local-nav', (n) => n.getBoundingClientRect().height);
    assert.equal(bar, 52, `${path}: the bar is ${bar}px`);
    for (const href of links) {
      await page.click(`.local-nav-links a[href="${href}"]`);
      await page.waitForTimeout(250);
      const r = await page.evaluate((h) => {
        const nav = document.querySelector('.local-nav').getBoundingClientRect();
        const sec = document.querySelector(h).getBoundingClientRect();
        return { navBottom: nav.bottom, navTop: nav.top, secTop: sec.top, secBottom: sec.bottom };
      }, href);
      assert.equal(r.navTop, 0, `${path} ${href}: the bar stays at the top`);
      assert.ok(r.secTop <= r.navBottom + 20 && r.secBottom > r.navBottom + 100, `${path} ${href}: section at ${r.secTop}`);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
});

test('local nav on phones: name and a menu button that opens and closes the links', async () => {
  const { page } = await open('/index.html', PHONE);
  const r = await page.evaluate(() => ({
    h: document.querySelector('.local-nav').getBoundingClientRect().height,
    links: getComputedStyle(document.querySelector('.local-nav-links')).visibility,
    btn: document.querySelector('.local-nav-toggle').getBoundingClientRect().height,
    sw: document.documentElement.scrollWidth,
  }));
  assert.equal(r.h, 48);
  assert.equal(r.links, 'hidden');
  assert.ok(r.btn >= 44);
  assert.equal(r.sw, 390);
  await page.click('.local-nav-toggle');
  assert.equal(await page.getAttribute('.local-nav-toggle', 'aria-expanded'), 'true');
  await page.waitForTimeout(500);
  assert.ok(await page.isVisible('.local-nav-links a[href="#services"]'));
  await page.keyboard.press('Escape');
  assert.equal(await page.getAttribute('.local-nav-toggle', 'aria-expanded'), 'false');
  await page.click('.local-nav-toggle');
  await page.click('.local-nav-links a[href="#services"]');
  assert.equal(await page.getAttribute('.local-nav-toggle', 'aria-expanded'), 'false');
  await page.close();
});

test('How a project runs: four steps in an ordered list before Services, in EN and TH', async () => {
  for (const path of ['/index.html', '/th/index.html']) {
    const { page } = await open(path);
    const r = await page.evaluate(() => {
      const sec = document.getElementById('process');
      return {
        next: sec.nextElementSibling.id,
        steps: sec.querySelectorAll('ol.process-steps > li').length,
        titles: [...sec.querySelectorAll('.process-step-title')].map((h) => h.textContent.trim()),
        first: getComputedStyle(sec.querySelector('.process-dot')).backgroundColor,
      };
    });
    assert.equal(r.next, 'services', path);
    assert.equal(r.steps, 4, path);
    assert.ok(r.titles.every(Boolean), path);
    assert.equal(r.first, 'rgb(18, 100, 206)', path);
    await page.close();
  }
});

test('FAQ topics filter the list; all 14 questions stay in the page and in the FAQPage data', async () => {
  const src = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const ld = JSON.parse([...src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('FAQPage')));
  const faq = (ld['@graph'] || [ld]).find((x) => x['@type'] === 'FAQPage') || ld;
  assert.equal(faq.mainEntity.length, 14);
  const { page } = await open('/index.html');
  const shown = () => page.$$eval('#faq-list details', (ds) => ds.filter((d) => d.offsetParent !== null).length);
  assert.equal(await page.isVisible('.faq-tabs'), true);
  assert.equal(await shown(), 5);
  const counts = {};
  for (const cat of ['about', 'price', 'web', 'ai']) {
    await page.click(`.faq-tab[data-cat="${cat}"]`);
    assert.equal(await page.getAttribute(`.faq-tab[data-cat="${cat}"]`, 'aria-pressed'), 'true');
    counts[cat] = await shown();
    assert.equal(counts[cat], await page.$$eval(`#faq-list details[data-cat="${cat}"]`, (d) => d.length));
    assert.equal(await page.isVisible('.faq-more'), false, `${cat}: no Show all`);
    assert.equal(await page.$$eval('#faq-list details', (d) => d.length), 14);
  }
  assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), 14, 'every question has a topic');
  await page.click('.faq-tab[data-cat="all"]');
  assert.equal(await shown(), 5);
  assert.equal(await page.isVisible('.faq-more'), true);
  // the tabs answer the keyboard
  await page.focus('.faq-tab[data-cat="ai"]');
  await page.keyboard.press('Enter');
  assert.equal(await shown(), counts.ai);
  await page.close();
});

test('home articles: the first is a large card beside two smaller ones; the list markup is unchanged', async () => {
  const { page } = await open('/index.html');
  const r = await page.evaluate(() => {
    const lis = [...document.querySelectorAll('#popular-items > li.gallery-item')];
    const box = (e) => e.getBoundingClientRect();
    return {
      n: lis.length,
      shown: lis.filter((l) => l.offsetParent !== null).length,
      big: box(lis[0]), a: box(lis[1]), b: box(lis[2]),
      all: document.querySelector('#popular .popular-all a').getAttribute('href'),
    };
  });
  assert.ok(r.n >= 3);
  assert.equal(r.shown, 3);
  assert.ok(r.big.width > r.a.width * 1.6, 'the first card is the wide one');
  assert.ok(Math.abs(r.a.left - r.b.left) < 1 && r.b.top > r.a.top, 'the other two stack beside it');
  assert.equal(r.all, 'blog/');
  await page.close();
});

test('articles page: every tile in the source appears exactly once, in five styles, EN and TH', async () => {
  for (const path of ['/blog/index.html', '/th/blog/index.html']) {
    const src = readFileSync(join(ROOT, path), 'utf8');
    const hrefs = [...src.matchAll(/<a class="blog-tile" href="([^"]+)"/g)].map((m) => m[1]);
    const page = await ctx.browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(ctx.srv.url + path, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({
      hrefs: [...document.querySelectorAll('a.blog-tile')].map((a) => a.getAttribute('href')),
      feature: document.querySelectorAll('#blog-list.blog-feature > li').length,
      b: document.querySelectorAll('.blog-b > li').length,
      groups: [...document.querySelectorAll('.blog-group h2')].map((h) => h.textContent),
      sw: document.documentElement.scrollWidth,
    }));
    assert.deepEqual(r.hrefs, hrefs, `${path}: the same articles, in the same order`);
    assert.equal(r.feature, Math.min(3, hrefs.length));
    assert.equal(r.b, Math.min(3, Math.max(0, hrefs.length - 3)));
    assert.ok(r.groups.length >= 2, path);
    assert.equal(r.sw, 1440);
    await page.close();
  }
});

test('local nav marks the section in view, as apple.com does', async () => {
  const { page } = await open('/index.html');
  await page.evaluate(() => document.querySelector('#services').scrollIntoView());
  await page.waitForTimeout(400);
  const cur = await page.$$eval('.local-nav-links a[aria-current="true"]', (as) => as.map((a) => a.getAttribute('href')));
  assert.deepEqual(cur, ['#services']);
  await page.close();
});

test('How a project runs: the blue disc slides from step 1 to step 4 as the page scrolls, on a phone and a Mac (v2.107.0)', async () => {
  for (const vp of [PHONE, undefined]) {
    const { page } = await open('/index.html', vp);
    const at = async (y) => {
      await page.evaluate((v) => scrollTo(0, v), y);
      await page.waitForTimeout(500);
      return page.evaluate(() => {
        const d = document.querySelector('.process-dot').getBoundingClientRect();
        const on = [...document.querySelectorAll('.process-step-number')].map((n, i) => n.classList.contains('is-on') ? i + 1 : 0).filter(Boolean);
        return { x: Math.round(d.left), y: Math.round(d.top), on, white: getComputedStyle(document.querySelector('.process-step-number.is-on') || document.body).color };
      });
    };
    const top = await page.evaluate(() => document.querySelector('.process-steps').getBoundingClientRect().top + scrollY);
    const h = await page.evaluate(() => innerHeight);
    const a = await at(top - h + 80);
    const z = await at(vp ? top + 600 : top - 100);
    assert.deepEqual(a.on, [1], `the disc starts on step 1 (${JSON.stringify(a)})`);
    assert.deepEqual(z.on, [4], `the disc ends on step 4 (${JSON.stringify(z)})`);
    assert.equal(a.white, 'rgb(255, 255, 255)', 'the number under the disc is white');
    assert.ok(vp ? z.y !== a.y : z.x > a.x, 'the disc moved');
    await page.close();
  }
});
