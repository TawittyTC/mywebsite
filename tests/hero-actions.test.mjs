// The hero's copy (its two actions came off in v2.113.8) and what it asks of
// the constellation around it: the labelled nodes keep clear of the copy, and
// the graph's composition follows the stylesheet's breakpoint.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createContext, styled } from './helpers.mjs';

let ctx;
before(async () => { ctx = await createContext(); });
after(async () => { await ctx.close(); });

const phone = (width, height) => ({ viewport: { width, height }, hasTouch: true, isMobile: true });
// the same pseudo-random sequence on every run, so a layout is judged, not a lucky draw
const seeded = (page, seed) => page.addInitScript((s0) => {
  let s = s0;
  Math.random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}, seed);

// v2.113.8 (owner): the hero's two actions came off; the bar, Resume and Contact still lead to the projects and the CV
test('the hero carries no action buttons: the role line ends the copy, and nothing overflows or overlaps', async () => {
  for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [1440, 900], [2560, 1440], [844, 390]]) {
    const { page } = await ctx.openPage({ ...(w < 900 ? phone(w, h) : { viewport: { width: w, height: h } }), reducedMotion: 'reduce' });
    await page.waitForTimeout(900);
    const m = await page.evaluate(() => {
      const r = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
      const hint = document.querySelector('.hero-scroll-indicator');
      return {
        sw: document.documentElement.scrollWidth, vw: innerWidth,
        links: document.querySelectorAll('#hero .hero-content a, #hero .hero-content button').length,
        last: document.querySelector('#hero .hero-content').lastElementChild.className,
        copy: r(document.querySelector('.hero-content')), hero: r(document.querySelector('#hero')),
        hint: getComputedStyle(hint).display === 'none' ? null : r(hint),
        cv: document.querySelectorAll('#resume a[href$=".pdf"], #contact a[href$=".pdf"]').length,
      };
    });
    const at = `${w}x${h}`;
    assert.equal(m.links, 0, `${at}: the hero copy still has a link or button`);
    assert.equal(m.last, 'hero-subhead', `${at}: the role line should end the copy`);
    assert.equal(m.sw, m.vw, `${at}: the page is wider than the screen`);
    assert.ok(m.copy.b <= m.hero.b, `${at}: the copy reaches past the hero`);
    if (m.hint) assert.ok(m.hint.t >= m.copy.b || m.hint.b <= m.copy.t || m.hint.l >= m.copy.r || m.hint.r <= m.copy.l, `${at}: the scroll chevron overlaps the copy`);
    assert.ok(m.cv >= 2, `${at}: the CV is no longer offered in Resume and Contact`);
    await page.close();
  }
});

test('up to 992px the hero copy is centred on the screen', async () => {
  // "margin: 0" on the column pinned it to the left edge wherever it is narrower than the
  // screen: the centred name sat 30px left of centre at 600px, 50px at 820px, 136px at 992px
  for (const [w, h] of [[390, 844], [600, 960], [768, 1024], [820, 1180], [992, 800], [844, 390]]) {
    const { page } = await ctx.openPage({ ...phone(w, h), reducedMotion: 'reduce' });
    await page.waitForTimeout(900);
    const off = await page.evaluate(() => {
      const mid = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return (r.left + r.right) / 2; };
      return { name: mid('.hero-headline') - innerWidth / 2, role: mid('.hero-subhead') - innerWidth / 2 };
    });
    assert.ok(Math.abs(off.name) < 1.5 && Math.abs(off.role) < 1.5,
      `${w}x${h}: the name is ${off.name.toFixed(1)}px and the role line ${off.role.toFixed(1)}px off the centre of the screen`);
    await page.close();
  }
});

test('the glow stays behind the name, not behind the middle of a taller copy block', async () => {
  for (const opts of [{ viewport: { width: 1440, height: 900 } }, phone(390, 844)]) {
    const { page } = await ctx.openPage({ ...opts, reducedMotion: 'reduce' });
    await page.waitForTimeout(900);
    const g = await page.evaluate(() => {
      const copy = document.querySelector('.hero-content'), c = copy.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(copy, '::before').top);   // the glow's centre line (it is pulled up by half its height)
      const eyebrow = document.querySelector('.hero-eyebrow').getBoundingClientRect(), role = document.querySelector('.hero-subhead').getBoundingClientRect();
      return { glow: c.top + top, words: (eyebrow.top + role.bottom) / 2 };
    });
    assert.ok(Math.abs(g.glow - g.words) <= 3,
      `${opts.viewport.width}px: the glow is centred at ${g.glow.toFixed(1)}, the eyebrow-to-role block at ${g.words.toFixed(1)}`);
    await page.close();
  }
});

// What a visitor sees of the six labels, sampled for 3 s after the intro on three seeded loads
async function labels(opts) {
  const sum = {}; let overlaps = 0, onCopy = 0, cut = 0, looks = 0;
  for (const seed of [11, 222, 3333]) {
    const page = await ctx.browser.newPage({ serviceWorkers: 'block', ...opts });
    await seeded(page, seed);
    await page.goto(ctx.srv.url + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(styled, null, { timeout: 8000 });
    await page.waitForTimeout(2600);
    const r = await page.evaluate(async () => {
      const out = { sum: {}, overlaps: 0, onCopy: 0, cut: 0, looks: 0 };
      const hit = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
      for (let i = 0; i < 20; i++) {
        await new Promise((res) => setTimeout(res, 150));
        const hero = document.querySelector('#hero').getBoundingClientRect(), copy = document.querySelector('.hero-content').getBoundingClientRect();
        const ls = [...document.querySelectorAll('.hero-net-label')].map((l) => ({ t: l.textContent, op: +getComputedStyle(l).opacity, r: l.getBoundingClientRect() }));
        for (const l of ls) out.sum[l.t] = (out.sum[l.t] || 0) + l.op;
        const vis = ls.filter((l) => l.op > 0.3);
        for (let a = 0; a < vis.length; a++) for (let b = a + 1; b < vis.length; b++) if (hit(vis[a].r, vis[b].r)) out.overlaps++;
        for (const l of vis) {
          if (hit(l.r, copy)) out.onCopy++;
          if (l.r.right > hero.right - 1 || l.r.left < hero.left + 1 || l.r.bottom > hero.bottom - 1) out.cut++;
        }
        out.looks++;
      }
      return out;
    });
    for (const [t, v] of Object.entries(r.sum)) sum[t] = (sum[t] || 0) + v;
    overlaps += r.overlaps; onCopy += r.onCopy; cut += r.cut; looks += r.looks;
    await page.close();
  }
  const mean = Object.fromEntries(Object.entries(sum).map(([t, v]) => [t, v / looks]));
  return { mean, shown: Object.values(mean).filter((v) => v > 0.6).length, total: Object.values(mean).reduce((a, v) => a + v, 0), overlaps, onCopy, cut };
}

test('on a phone the labelled nodes sit below the buttons: none on the copy, none cut off, none on another', async () => {
  // [screen, labels that must be clearly shown (mean opacity over .6), least total opacity of the six].
  // The floors are what the live site showed before the buttons existed (5, 3, 3, 6, 6 of six).
  for (const [w, h, shown, total] of [[360, 740, 5, 4.6], [360, 640, 3, 3.4], [390, 664, 3, 3.6], [390, 844, 6, 5.5], [430, 932, 6, 5.6]]) {
    const l = await labels(phone(w, h));
    const at = `${w}x${h}`, seen = JSON.stringify(Object.fromEntries(Object.entries(l.mean).map(([t, v]) => [t, +v.toFixed(2)])));
    assert.equal(Object.keys(l.mean).length, 6, 'the constellation names six systems');
    assert.equal(l.onCopy, 0, `${at}: a label sits on the copy block or its buttons`);
    assert.equal(l.cut, 0, `${at}: a label is cut by the edge of the hero`);
    assert.equal(l.overlaps, 0, `${at}: two labels overlap`);
    assert.ok(l.shown >= shown, `${at}: ${l.shown} of 6 labels are clearly shown, expected at least ${shown}: ${seen}`);
    assert.ok(l.total >= total, `${at}: the six labels add up to ${l.total.toFixed(2)}, expected at least ${total}: ${seen}`);
  }
});

test('on a phone held sideways the six labels stand beside the copy, all of them readable', async () => {
  // under the copy there is no room left (the live site showed 3 of 6 there, some on top of each other)
  for (const [w, h] of [[844, 390], [932, 430], [667, 375]]) {
    const l = await labels(phone(w, h));
    const at = `${w}x${h}`, seen = JSON.stringify(Object.fromEntries(Object.entries(l.mean).map(([t, v]) => [t, +v.toFixed(2)])));
    assert.equal(l.onCopy, 0, `${at}: a label sits on the copy block or its buttons`);
    assert.equal(l.cut, 0, `${at}: a label is cut by the edge of the hero`);
    assert.equal(l.overlaps, 0, `${at}: two labels overlap`);
    assert.ok(l.shown >= 6, `${at}: ${l.shown} of 6 labels are clearly shown: ${seen}`);
  }
});

test('from 993px the graph takes the field to the right of the copy, and all six labels show', async () => {
  // at 993 to 1024px the compact graph used to stay under a left-hand copy block, hiding two labels
  for (const [w, h] of [[993, 700], [1024, 768], [1280, 720]]) {
    const l = await labels({ viewport: { width: w, height: h } });
    const at = `${w}x${h}`, seen = JSON.stringify(Object.fromEntries(Object.entries(l.mean).map(([t, v]) => [t, +v.toFixed(2)])));
    assert.equal(l.onCopy, 0, `${at}: a label sits on the copy block or its buttons`);
    assert.equal(l.cut, 0, `${at}: a label is cut by the edge of the hero`);
    assert.equal(l.overlaps, 0, `${at}: two labels overlap`);
    assert.ok(l.shown >= 6, `${at}: ${l.shown} of 6 labels are clearly shown: ${seen}`);
  }
  // and at 992px it is still the phone composition: the labels are below the copy
  const page = await ctx.browser.newPage({ viewport: { width: 992, height: 1000 }, serviceWorkers: 'block' });
  await page.goto(ctx.srv.url + '/index.html', { waitUntil: 'load' });
  await page.waitForFunction(styled, null, { timeout: 8000 });
  await page.waitForTimeout(2600);
  const below = await page.evaluate(() => {
    const copy = document.querySelector('.hero-content').getBoundingClientRect();
    return [...document.querySelectorAll('.hero-net-label')].filter((l) => l.getBoundingClientRect().top > copy.bottom).length;
  });
  assert.equal(below, 6, 'at 992px every labelled node should sit below the centred copy');
  await page.close();
});
