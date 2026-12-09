// The project highlights gallery (apple.com's media-card gallery): it plays on
// its own and never stops: no pause button, See more sits in its place. A finger that touches it on the
// way to scrolling the page used to stop it on phones (v2.82.0).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { devices } from 'playwright';
import { createContext } from './helpers.mjs';

let ctx;
const FINGER_REST_MS = 250;
before(async () => { ctx = await createContext(); });
after(async () => { await ctx?.close(); });

const state = (page) => page.evaluate(() => ({
  playing: document.querySelector('.highlights-gallery').classList.contains('is-playing'),
  slide: +document.querySelector('.dotnav-item.is-on').dataset.i,
}));

async function touchDrag(page, cdp, from, dx, dy) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let k = 1; k <= 10; k++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + dx * k / 10, y: from.y + dy * k / 10 }] });
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(FINGER_REST_MS);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('the highlights keep playing when a finger scrolls the page across them; a swipe moves on, nothing stops them and See more leads to every project', async () => {
  const context = await ctx.browser.newContext({ ...devices['iPhone 13'] });
  const page = await context.newPage();
  await page.goto(ctx.srv.url + '/index.html', { waitUntil: 'networkidle' });
  await page.$eval('.highlights-gallery', (e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(800);
  const cdp = await context.newCDPSession(page);
  // the middle of the part of the gallery that is on screen (a taller slide can push its own middle off the top)
  const mid = () => page.$eval('.highlights-gallery-items', (e) => { const r = e.getBoundingClientRect(); const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, innerHeight); return { x: r.left + r.width / 2, y: (top + bottom) / 2 }; });

  // the page scrolls up 240px with the finger starting on the gallery
  await touchDrag(page, cdp, await mid(), 0, -240);
  await page.waitForTimeout(300);
  assert.equal((await state(page)).playing, true, 'scrolling the page across the gallery stopped it');

  // a swipe to the next card: it shows that card and keeps playing
  const m = await mid();
  await touchDrag(page, cdp, { x: m.x + 100, y: m.y }, -250, 0);
  await page.waitForTimeout(1200);
  const swiped = await state(page);
  assert.deepEqual(swiped, { playing: true, slide: 1 }, `after a swipe: ${JSON.stringify(swiped)}`);
  await page.waitForTimeout(4400);
  assert.equal((await state(page)).slide, 2, 'it did not move on 4s after the swipe');

  assert.equal(await page.locator('#portfolio .play-pause-button').count(), 0, 'the project highlights still have a pause button');
  await page.click('#portfolio .gallery-more');
  await page.waitForTimeout(1500);
  const listTop = await page.$eval('#all-projects', (e) => e.getBoundingClientRect().top);
  assert.ok(listTop >= 0 && listTop < 200, `See more did not bring every project into view (top ${listTop})`);
  await context.close();
});

test('a card never moves on while a finger rests on the gallery, and the clock restarts when it lifts', async () => {
  const context = await ctx.browser.newContext({ ...devices['iPhone 13'] });
  const page = await context.newPage();
  await page.goto(ctx.srv.url + '/index.html', { waitUntil: 'networkidle' });
  await page.$eval('.highlights-gallery', (e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(3300);
  const cdp = await context.newCDPSession(page);
  const point = await page.$eval('.highlights-gallery-items', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.max(r.top, 0) + 40 }; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.waitForTimeout(1500);
  assert.equal((await state(page)).slide, 0, 'the card moved on under a resting finger');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(3000);
  assert.equal((await state(page)).slide, 0, 'the clock did not restart when the finger lifted');
  await page.waitForTimeout(1600);
  assert.equal((await state(page)).slide, 1, 'it did not move on 4s after the finger lifted');
  await context.close();
});
