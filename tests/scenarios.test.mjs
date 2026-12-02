// Full-loop scenario coverage: complete user journeys and component
// interplay — the seams where individual features meet (scroller ×
// filter × scrub × modal × lightbox) and where past bugs lived.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createContext, inkCount } from './helpers.mjs';

let ctx;
before(async () => { ctx = await createContext(); });
after(async () => { await ctx.close(); });

const settle = (page, ms = 400) => page.waitForTimeout(ms);

test('full user journey produces zero console errors and zero failed requests', async () => {
  const { page, errors, failed } = await ctx.openPage();
  // walk every section
  for (const id of ['resume', 'experience', 'skill', 'portfolio', 'certificates', 'contact']) {
    await page.evaluate((s) => document.getElementById(s).scrollIntoView(), id);
    await settle(page);
  }
  // exercise every filter chip
  const filters = await page.$$eval('.skills-filter-button', (b) => b.length);
  for (let i = 0; i < filters; i++) {
    await page.$$eval('.skills-filter-button', (btns, idx) => btns[idx].click(), i);
    await settle(page, 250);
  }
  // paddle both scrollers back and forth
  for (const sel of ['#portfolio [data-scroller-next]', '#portfolio [data-scroller-prev]',
                     '#skill [data-scroller-next]', '#skill [data-scroller-prev]']) {
    await page.$eval(sel, (el) => el.scrollIntoView({ block: 'center' }));
    await page.$eval(sel, (el) => el.click());
    await settle(page, 350);
  }
  // open and close every experience modal
  const keys = await page.$$eval('#experience .tile[data-exp]', (els) => els.map((e) => e.dataset.exp));
  for (const key of keys) {
    await page.$eval(`#experience .tile[data-exp="${key}"]`, (el) => el.click());
    await page.waitForSelector('.experience-sheet.open');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.experience-sheet.open'));
  }
  // certificate lightbox open + backdrop close
  await page.$eval('#certificate-grid .cert-card', (el) => el.scrollIntoView({ block: 'center' }));
  await page.$eval('#certificate-grid .cert-card', (el) => el.click());
  await page.waitForSelector('.cert-lightbox.open');
  await page.$eval('.cert-lightbox', (el) => el.click());
  await page.waitForFunction(() => !document.querySelector('.cert-lightbox.open'));
  // bottom, then back to top
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await settle(page, 600);
  assert.deepEqual(errors, [], `console/page errors during journey: ${errors.join(' | ')}`);
  assert.deepEqual(failed, [], `failed requests during journey: ${failed.join(' | ')}`);
  await page.close();
});

test('the two card scrollers are independent', async () => {
  const { page } = await ctx.openPage();
  await page.$eval('#portfolio [data-scroller-next]', (el) => el.scrollIntoView({ block: 'center' }));
  await settle(page);
  // paddle the PROJECT scroller only
  await page.$eval('#portfolio [data-scroller-next]', (el) => el.click());
  await page.waitForFunction(() => document.getElementById('scroller').scrollLeft > 100);
  const skillLeft = await page.evaluate(() => document.getElementById('skill-scroller').scrollLeft);
  assert.equal(skillLeft, 0, 'paddling projects moved the SKILL scroller');
  // wait for the project scroller's smooth glide to finish before sampling
  await page.waitForFunction(() => {
    const s = document.getElementById('scroller');
    const done = s._lastL === s.scrollLeft;
    s._lastL = s.scrollLeft;
    return done;
  }, null, { polling: 250, timeout: 5000 });
  // paddle the SKILL scroller only
  const projLeft = await page.evaluate(() => document.getElementById('scroller').scrollLeft);
  await page.$eval('#skill [data-scroller-next]', (el) => el.scrollIntoView({ block: 'center' }));
  await page.$eval('#skill [data-scroller-next]', (el) => el.click());
  await page.waitForFunction(() => document.getElementById('skill-scroller').scrollLeft > 100);
  const projAfter = await page.evaluate(() => document.getElementById('scroller').scrollLeft);
  assert.ok(Math.abs(projAfter - projLeft) < 2, 'paddling skills moved the PROJECT scroller');
  await page.close();
});

test('paddle arrows disable at the ends and re-enable after moving', async () => {
  const { page } = await ctx.openPage();
  await page.$eval('#portfolio [data-scroller-next]', (el) => el.scrollIntoView({ block: 'center' }));
  await settle(page, 600);
  const atStart = await page.$eval('#portfolio [data-scroller-prev]', (el) => el.disabled);
  assert.equal(atStart, true, 'prev should be disabled at the far left');
  await page.$eval('#portfolio [data-scroller-next]', (el) => el.click());
  await page.waitForFunction(() =>
    !document.querySelector('#portfolio [data-scroller-prev]').disabled, null, { timeout: 4000 });
  // ride to the far right end
  await page.evaluate(() => {
    const s = document.getElementById('scroller');
    s.scrollLeft = s.scrollWidth;
  });
  await page.waitForFunction(() =>
    document.querySelector('#portfolio [data-scroller-next]').disabled, null, { timeout: 4000 });
  await page.close();
});

test('filter cycle leaves every skill card visible, settled, and the row rewound', async () => {
  const { page } = await ctx.openPage();
  await page.$eval('#skill .section-header', (el) => el.scrollIntoView());
  await settle(page, 700);
  // scroll the row, then run through every filter and land back on All
  await page.evaluate(() => { document.getElementById('skill-scroller').scrollLeft = 500; });
  const nBtns = await page.$$eval('#skill .skills-filter-button', (b) => b.length);
  for (let i = 1; i < nBtns; i++) {
    await page.$$eval('#skill .skills-filter-button', (btns, idx) => btns[idx].click(), i);
    await settle(page, 250);
    const rewound = await page.evaluate(() => document.getElementById('skill-scroller').scrollLeft);
    assert.ok(rewound <= 1, `filter did not rewind the scroller (at ${rewound}px)`);
  }
  await page.$eval('#skill .skills-filter-button[data-filter="all"]', (el) => el.click());
  await settle(page, 600);
  const state = await page.evaluate(() => {
    const items = [...document.querySelectorAll('#skill .rf-cards-scroller-item')];
    return {
      hidden: items.filter((i) => i.style.display === 'none').length,
      dim: items.filter((i) => getComputedStyle(i).opacity !== '1').length,
      prevDisabled: document.querySelector('#skill [data-scroller-prev]').disabled,
      pressed: [...document.querySelectorAll('#skill .skills-filter-button')].map((b) => b.getAttribute('aria-pressed')),
    };
  });
  assert.equal(state.hidden, 0, `${state.hidden} cards still hidden after All`);
  assert.equal(state.dim, 0, `${state.dim} cards stuck semi-transparent after filtering`);
  assert.equal(state.prevDisabled, true, 'prev arrow should be disabled after rewind');
  assert.deepEqual(state.pressed, ['true', ...Array(state.pressed.length - 1).fill('false')],
    'only All should be marked selected');
  await page.close();
});

test('skills filter shows only its category and never touches project cards', async () => {
  const { page } = await ctx.openPage();
  await page.$eval('#skill .section-header', (el) => el.scrollIntoView());
  await settle(page, 500);
  await page.$eval('#skill .skills-filter-button[data-filter="ai"]', (el) => el.click());
  await settle(page, 300);
  const state = await page.evaluate(() => ({
    shown: [...document.querySelectorAll('#skill .rf-cards-scroller-item')]
      .filter((i) => i.style.display !== 'none').length,
    wrong: [...document.querySelectorAll('#skill .rf-cards-scroller-item')]
      .filter((i) => i.style.display !== 'none' && i.dataset.tech !== 'ai').length,
    projectsHidden: [...document.querySelectorAll('#portfolio .rf-cards-scroller-item')]
      .filter((i) => i.style.display === 'none').length,
  }));
  assert.ok(state.shown >= 1, 'AI filter hid every skill card');
  assert.equal(state.wrong, 0, 'non-AI skill cards remained visible');
  assert.equal(state.projectsHidden, 0, 'skills filter leaked into project cards');
  // multi-category cards (data-tech="web eng") must appear under BOTH filters
  for (const cat of ['web', 'eng']) {
    await page.$eval(`#skill .skills-filter-button[data-filter="${cat}"]`, (el) => el.click());
    await settle(page, 300);
    const bad = await page.evaluate((c) =>
      [...document.querySelectorAll('#skill .rf-cards-scroller-item')]
        .filter((i) => {
          const visible = i.style.display !== 'none';
          const belongs = i.dataset.tech.split(/\s+/).includes(c);
          return visible !== belongs;
        }).length, cat);
    assert.equal(bad, 0, `${cat} filter shows/hides the wrong cards`);
  }
  await page.$eval('#skill .skills-filter-button[data-filter="all"]', (el) => el.click());
  await settle(page, 300);
  const { restored, total } = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#skill .rf-cards-scroller-item')];
    return { restored: cards.filter((i) => i.style.display !== 'none').length, total: cards.length };
  });
  assert.equal(restored, total, 'All did not restore every skill card');
  await page.close();
});

test('experience stats count up to their exact data-count values', async () => {
  const { page } = await ctx.openPage();
  await page.$eval('#experience .tile[data-exp]', (el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(1600); // stagger + 700ms count animation
  const wrong = await page.$$eval('#experience .tile[data-exp]:first-of-type .js-count[data-count]',
    (els) => els
      .filter((el) => el.textContent.trim() !== el.dataset.count)
      .map((el) => `${el.textContent.trim()} != ${el.dataset.count}`));
  assert.deepEqual(wrong, [], `counters did not reach targets: ${wrong.join(', ')}`);
  await page.close();
});

test('each experience card opens ITS OWN modal (title matches its template)', async () => {
  const { page } = await ctx.openPage();
  const keys = await page.$$eval('#experience .tile[data-exp]', (els) => els.map((e) => e.dataset.exp));
  assert.ok(keys.length >= 3, 'expected several experience cards');
  for (const key of keys) {
    await page.$eval(`#experience .tile[data-exp="${key}"]`, (el) => el.scrollIntoView({ block: 'center' }));
    await settle(page, 300);
    await page.$eval(`#experience .tile[data-exp="${key}"]`, (el) => el.click());
    await page.waitForSelector('.experience-sheet.open');
    const ok = await page.evaluate((k) => {
      const tpl = document.getElementById('exp-' + k);
      const want = tpl.content.querySelector('.experience-sheet-headline').textContent.trim();
      const got = document.querySelector('.experience-sheet.open .experience-sheet-headline');
      const company = tpl.content.querySelector('.experience-sheet-company').textContent.trim();
      const gotCompany = document.querySelector('.experience-sheet.open .experience-sheet-company');
      return { want, got: got && got.textContent.trim(), company, gotCompany: gotCompany && gotCompany.textContent.trim() };
    }, key);
    assert.equal(ok.got, ok.want, `${key}: modal title mismatch`);
    assert.equal(ok.gotCompany, ok.company, `${key}: modal company mismatch`);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.experience-sheet.open'));
  }
  // body scroll must be restored after the deferred unlock
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => document.body.style.overflow), '', 'body scroll not restored');
  await page.close();
});

test('certificate lightbox shows the exact card clicked, replays, and unlocks scroll', async () => {
  const { page } = await ctx.openPage();
  await page.$eval('#certificate-grid', (el) => el.scrollIntoView());
  await page.waitForSelector('#certificate-grid .cert-card img');
  for (const idx of [3, 7]) {
    // the tile draws a small copy (certificate/thumb/); the viewer ends on
    // the original of that same certificate
    const expected = await page.$$eval('#certificate-grid .cert-card img',
      (imgs, i) => imgs[i].src.replace('/certificate/thumb/', '/certificate/'), idx);
    await page.$$eval('#certificate-grid .cert-card', (cards, i) => {
      cards[i].scrollIntoView({ block: 'center' });
      cards[i].click();
    }, idx);
    await page.waitForSelector('.cert-lightbox.open');
    await page.waitForFunction((src) => document.querySelector('.cert-lightbox img').src === src, expected)
      .catch(() => {});
    const shown = await page.$eval('.cert-lightbox img', (i) => i.src);
    assert.equal(shown, expected, `lightbox shows wrong certificate for card ${idx}`);
    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden',
      'body should be scroll-locked while the lightbox is open');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.cert-lightbox.open'));
  }
  assert.equal(await page.evaluate(() => document.body.style.overflow), '', 'scroll lock not released');
  await page.close();
});

test('3D business card sways on its own, also with Reduce Motion on (not followed, v2.80.0)', async () => {
  const { page } = await ctx.openPage();
  await page.$eval('#business-card-scene', (el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(700);
  const a = await page.$eval('#business-card', (el) => el.style.transform);
  await page.waitForTimeout(500);
  const b = await page.$eval('#business-card', (el) => el.style.transform);
  assert.ok(a.includes('rotate'), `card is not tilting (transform: "${a}")`);
  assert.notEqual(a, b, 'card transform frozen — sway loop not running');
  // contacts on the card are real links
  const links = await page.$$eval('#business-card a', (els) => els.map((e) => e.getAttribute('href')));
  assert.ok(links.some((h) => h.startsWith('mailto:')), 'no mailto link on the card');
  assert.ok(links.some((h) => h.startsWith('tel:')), 'no tel link on the card');
  await page.close();

  const { page: rp } = await ctx.openPage({ reducedMotion: 'reduce', keepMotion: true });
  await rp.$eval('#business-card-scene', (el) => el.scrollIntoView({ block: 'center' }));
  await rp.waitForTimeout(700);
  const ra = await rp.$eval('#business-card', (el) => el.style.transform);
  await rp.waitForTimeout(500);
  assert.notEqual(await rp.$eval('#business-card', (el) => el.style.transform), ra, 'the card stands still with Reduce Motion on');
  await rp.close();
});

test('hero intro replays when the page returns from the back-forward cache', async () => {
  const { page } = await ctx.openPage();
  const labelsVisible = () => page.waitForFunction(() =>
    Math.max(...[...document.querySelectorAll('#hero-net-labels .hero-net-label')]
      .map((e) => parseFloat(e.style.opacity || '1'))) > 0.4, null, { timeout: 10000 });
  await labelsVisible(); // first intro fully done (slow CI runners take a while)
  // iOS-style bfcache restore
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  // as the opening starts over every label hides (a label returns with its stop on the line)
  await page.waitForFunction(() =>
    Math.max(...[...document.querySelectorAll('#hero-net-labels .hero-net-label')]
      .map((e) => parseFloat(e.style.opacity || '1'))) < 0.1, null, { timeout: 5000 });
  await labelsVisible(); // and they come back as the line reaches them
  await page.close();
});

test('cert grid shows everything at once; exp teasers clamp to three lines', async () => {
  const { page } = await ctx.openPage();
  await page.$eval('#certificates', (el) => el.scrollIntoView());
  await page.waitForSelector('#certificate-grid .cert-card');
  // the Show-all disclosure was removed on request — every card visible, no button
  const grid = await page.evaluate(() => ({
    hidden: [...document.querySelectorAll('#certificate-grid > div')]
      .filter((d) => getComputedStyle(d).display === 'none').length,
    btn: !!document.querySelector('.certs-more'),
  }));
  assert.equal(grid.hidden, 0, `${grid.hidden} cert cards hidden — disclosure should be gone`);
  assert.equal(grid.btn, false, 'the Show-all button should no longer exist');
  // experience teaser clamps to three lines; the modal carries the full story
  const clamp = await page.$$eval('#experience .tile[data-exp] .detail-copy',
    (els) => els
      .map((el) => ({ clamped: getComputedStyle(el).webkitLineClamp, h: el.offsetHeight, sh: el.scrollHeight }))
      .sort((a, b) => (b.sh - b.h) - (a.sh - a.h))[0]); // the most-overflowing card
  assert.equal(String(clamp.clamped), '3', 'experience description is not line-clamped');
  assert.ok(clamp.h < clamp.sh, 'clamp has no effect — teaser shows everything');
  // the highlight-chip row shares the type class but must stay flex —
  // clamping it once shattered the pills across lines
  const chips = await page.$eval('#experience .tile[data-exp] .experience-card-chips',
    (el) => ({ display: getComputedStyle(el).display, clamp: getComputedStyle(el).webkitLineClamp }));
  assert.equal(chips.display, 'flex', 'chip row lost its flex layout');
  assert.notEqual(String(chips.clamp), '3', 'chip row must not be line-clamped');
  await page.close();
});

test('320px (small phones): no horizontal overflow anywhere', async () => {
  const { page } = await ctx.openPage({
    viewport: { width: 320, height: 680 }, isMobile: true, hasTouch: true,
  });
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 50));
    }
  });
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 2, `320px viewport has ${overflow}px horizontal overflow`);
  await page.close();
});

test('reduced motion: modals and lightbox still fully functional', async () => {
  const { page } = await ctx.openPage({ reducedMotion: 'reduce' });
  await page.$eval('#experience .tile[data-exp]', (el) => el.click());
  await page.waitForSelector('.experience-sheet.open');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.experience-sheet.open'));
  await page.$eval('#certificate-grid .cert-card', (el) => el.click());
  await page.waitForSelector('.cert-lightbox.open');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.cert-lightbox.open'));
  await page.close();
});

test('violent jump-scrolling then landing anywhere leaves nothing half-faded', async () => {
  const { page } = await ctx.openPage();
  await settle(page, 600);
  await page.evaluate(async () => {
    const H = document.body.scrollHeight;
    const stops = [H, 0, H * 0.6, H * 0.2, H, 0.4 * H, H];
    for (const y of stops) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
  });
  await settle(page, 700); // engine settles from live geometry
  const stuck = await page.evaluate(() =>
    [...document.querySelectorAll('.js-reveal')]
      .filter((el) => !el.classList.contains('is-visible')).length);
  assert.equal(stuck, 0, `${stuck} elements left un-settled after jump-scrolling to bottom`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page, 700);
  assert.ok(await page.evaluate(inkCount()) > 300, 'hero constellation broken after jump-scrolling');
  await page.close();
});

test('section headings are a headline and a line of text, with nothing moving under them', async () => {
  // the animated drawings under each heading (waves, equalizer bars, a travelling spark) were
  // removed at the owner's request: they did not read as an Apple product page
  for (const opts of [{}, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]) {
    const { page } = await ctx.openPage({ ...opts, reducedMotion: 'no-preference' });
    const heads = await page.$$eval('section .section-header', (els) => els.map((t) => {
      // a headline (its second line in blue), or a headline and a line of text
      const sub = t.lastElementChild, r = t.getBoundingClientRect();
      let next = t.nextElementSibling;
      while (next && !next.getClientRects().length) next = next.nextElementSibling;
      return {
        id: t.closest('section').id,
        kids: [...t.children].map((k) => k.tagName.toLowerCase()).join(','),
        drawings: t.querySelectorAll('svg, canvas, img').length,
        moving: t.getAnimations({ subtree: true }).length,
        // the content starts where the heading's own bottom spacing ends
        gap: next ? Math.round(next.getBoundingClientRect().top - sub.getBoundingClientRect().bottom) : null,
        pad: parseFloat(getComputedStyle(t).paddingBottom),
        bottom: Math.round(r.bottom - sub.getBoundingClientRect().bottom),
      };
    }));
    const at = opts.viewport ? '390px' : '1440px';
    assert.deepEqual(heads.map((h) => h.id), ['resume', 'experience', 'skill', 'portfolio', 'certificates', 'services', 'popular']);
    for (const h of heads) {
      assert.ok(['h2', 'h2,p'].includes(h.kids), `${at} #${h.id}: the heading holds ${h.kids}`);
      assert.equal(h.drawings, 0, `${at} #${h.id}: a drawing is back under the heading`);
      assert.equal(h.moving, 0, `${at} #${h.id}: something under the heading is animated`);
      assert.equal(h.bottom, h.pad, `${at} #${h.id}: the heading ends ${h.bottom}px under its text, expected its ${h.pad}px spacing`);
    }
    await page.close();
  }
});

test('the SCG timeline pulse rides the connector from the oldest entry to the newest', async () => {
  const { page } = await ctx.openPage();
  const card = '#experience [data-exp="scg"]';
  // the reveal observer arms the animation; scroll the card into view first
  await page.$eval(card, (el) => el.scrollIntoView());
  await page.waitForFunction((sel) => document.querySelector(sel).classList.contains('card-visible'), card);

  // one pulse per connector: the last entry has none below it
  const sparks = await page.$$eval(`${card} .experience-role-spark`, (els) =>
    els.map((el) => getComputedStyle(el).display));
  assert.equal(sparks.length, 2, 'expected a pulse element on each timeline entry');
  assert.deepEqual(sparks, ['block', 'none'], 'only the entry with a connector may show a pulse');

  const orb = await page.$eval(`${card} .experience-role-spark`, (el) => {
    const cs = getComputedStyle(el, '::after');
    const track = el.getBoundingClientRect();
    return { anim: cs.animationName, radius: cs.borderTopLeftRadius, trackH: track.height };
  });
  assert.notEqual(orb.anim, 'none', 'the timeline pulse is not animated');
  assert.ok(parseFloat(orb.radius) >= 3, 'the pulse must be round');

  // node, connector and pulse must sit on one vertical axis — a half-pixel
  // of drift here is plainly visible against a 1.5px line
  const axis = await page.$eval(`${card} .experience-role`, (role) => {
    const mid = (pseudo) => {
      const cs = getComputedStyle(role, pseudo);
      return parseFloat(cs.left) + parseFloat(cs.width) / 2;
    };
    const track = role.querySelector('.experience-role-spark');
    const ts = getComputedStyle(track);
    const os = getComputedStyle(track, '::after');
    return {
      dot: mid('::before'),
      line: mid('::after'),
      orb: parseFloat(ts.left) + parseFloat(ts.width) / 2
        + parseFloat(os.marginLeft) + parseFloat(os.width) / 2,
    };
  });
  assert.ok(Math.abs(axis.line - axis.dot) < 0.5,
    `connector is off the node axis by ${(axis.line - axis.dot).toFixed(2)}px`);
  assert.ok(Math.abs(axis.orb - axis.dot) < 0.5,
    `pulse is off the node axis by ${(axis.orb - axis.dot).toFixed(2)}px`);

  // sample a full cycle: where the orb actually goes, and what colour it is
  const frames = [];
  for (let i = 0; i < 14; i++) {
    frames.push(await page.$eval(`${card} .experience-role-spark`, (el) => {
      const cs = getComputedStyle(el, '::after');
      return { y: el.getBoundingClientRect().top + parseFloat(cs.top),
        rgb: (cs.backgroundColor.match(/\d+/g) || []).map(Number), op: parseFloat(cs.opacity) };
    }));
    await page.waitForTimeout(300);
  }
  const seen = frames.filter((f) => f.op > 0.6);
  assert.ok(seen.length >= 4, 'expected to catch the pulse mid-travel');

  // the two ends of the run are the two nodes themselves, not points near them
  const dots = await page.$$eval(`${card} .experience-role`, (roles) => roles.map((r) => {
    const cs = getComputedStyle(r, '::before');
    return r.getBoundingClientRect().top + parseFloat(cs.top) + parseFloat(cs.height) / 2;
  }));
  const [newest, oldest] = dots;
  const lowest = Math.max(...seen.map((f) => f.y));
  const highest = Math.min(...seen.map((f) => f.y));
  assert.ok(Math.abs(highest - newest) <= 3,
    `pulse should finish on the current node (ended ${highest.toFixed(1)}, node at ${newest.toFixed(1)})`);
  assert.ok(oldest - lowest <= 8,
    `pulse should set out from the older node (started ${lowest.toFixed(1)}, node at ${oldest.toFixed(1)})`);

  // and it changes colour on the way: grey at the bottom, link blue at the top
  const low = seen.reduce((a, b) => (a.y > b.y ? a : b));
  const high = seen.reduce((a, b) => (a.y < b.y ? a : b));
  assert.ok(low.rgb[0] > 150, `pulse should leave the older node grey, got rgb(${low.rgb})`);
  // sampled every 300ms, the top frame can land a hair before the last
  // keyframe: within 3 of link blue on every channel is arriving as it
  const blue = [18, 100, 206];
  assert.ok(high.rgb.slice(0, 3).every((c, i) => Math.abs(c - blue[i]) <= 3),
    `pulse should arrive as link blue, got rgb(${high.rgb})`);
  await page.close();
});

test('looping decorations rest off screen and carry on from the same spot', async () => {
  const { page } = await ctx.openPage();
  // the "Active" pulse and the spark on the SCG timeline (the spark moves by its top: a layout each frame)
  for (const sel of ['.experience-status-active', '#experience [data-exp="scg"] .experience-role-spark']) {
    const state = () => page.$eval(sel, (el) => el.getAnimations({ subtree: true })
      .filter((a) => a.effect.getTiming().iterations === Infinity)
      .map((a) => ({ s: a.playState, t: a.currentTime })));
    await page.$eval(sel, (el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForFunction((sel) => document.querySelector(sel).getAnimations({ subtree: true })
      .some((a) => a.playState === 'running'), sel);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    const off = await state();
    assert.ok(off.length && off.every((a) => a.s === 'paused'), `${sel}: still looping off screen (${JSON.stringify(off)})`);
    await page.$eval(sel, (el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(300);
    const on = await state();
    assert.ok(on.every((a) => a.s === 'running'), `${sel}: did not carry on back in view`);
    assert.ok(on[0].t - off[0].t < 600, `${sel}: jumped ahead while off screen (${off[0].t} to ${on[0].t})`);
  }
  await page.close();
});

test('a sheet grows from the card that opened it and never jumps back when re-grabbed', async () => {
  const { page } = await ctx.openPage();
  const card = '#experience [data-exp="scg"]';
  const scale = () => page.$eval('.experience-sheet-content', (el) =>
    new DOMMatrixReadOnly(getComputedStyle(el).transform).a);

  // park the card high in the viewport on purpose: centring it would put its
  // middle on the sheet's own middle and make "is it anchored?" unanswerable
  await page.$eval(card, (el) => el.scrollIntoView({ block: 'start' }));
  await settle(page, 400);
  await page.$eval(card, (el) => el.click());
  await page.waitForSelector('.experience-sheet.open');
  await page.waitForFunction(() =>
    new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.experience-sheet-content')).transform).a > 0.995);

  // The growth point must track the trigger. Pinning it to an exact pixel
  // would be chasing sub-pixel reflow (the scroll lock and the reveal scrub
  // both nudge the card as it opens), so prove the behaviour instead: move
  // the trigger, and the origin has to travel with it and stay on the sheet.
  const originOf = () => page.evaluate(() => {
    const inner = document.querySelector('.experience-sheet-content');
    const prev = inner.style.transform;
    inner.style.transform = 'none';
    const h = inner.getBoundingClientRect().height;
    inner.style.transform = prev;
    return { y: parseFloat(getComputedStyle(inner).transformOrigin.split(' ')[1]), h };
  });
  const first = await originOf();
  assert.ok(first.y >= 0 && first.y <= first.h,
    `growth origin ${first.y} sits outside the sheet (0..${first.h})`);

  await page.keyboard.press('Escape');
  // closing also takes the sheet's history entry back off; scroll once it has
  await page.waitForFunction(() => !document.querySelector('.experience-sheet.open') && history.state === null);
  await page.evaluate(() => window.scrollBy(0, 140));
  await settle(page, 250);
  await page.$eval(card, (el) => el.click());
  await page.waitForSelector('.experience-sheet.open');
  const second = await originOf();
  assert.ok(Math.abs(second.y - first.y) > 40,
    `growth origin barely moved (${first.y} -> ${second.y}) — it is not following the card`);
  assert.ok(second.y >= 0 && second.y <= second.h,
    `growth origin ${second.y} sits outside the sheet (0..${second.h})`);
  await page.waitForFunction(() =>
    new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.experience-sheet-content')).transform).a > 0.995);

  // catch it mid-close and re-open: the motion must carry on from where it
  // is, not restart. Measured inside one frame pair so a slow runner cannot
  // drift the reading.
  await page.keyboard.press('Escape');
  await page.waitForFunction(() =>
    new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.experience-sheet-content')).transform).a < 0.99);
  const caught = await page.evaluate((sel) => new Promise((done) => {
    const inner = document.querySelector('.experience-sheet-content');
    const read = () => new DOMMatrixReadOnly(getComputedStyle(inner).transform).a;
    const before = read();
    document.querySelector(sel).click();
    requestAnimationFrame(() => requestAnimationFrame(() => done({ before, after: read() })));
  }), card);
  assert.ok(caught.after >= caught.before - 0.01,
    `sheet restarted instead of resuming (${caught.before.toFixed(3)} -> ${caught.after.toFixed(3)})`);

  // and it still lands fully open
  await page.waitForFunction(() =>
    new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.experience-sheet-content')).transform).a > 0.995);
  assert.ok(await scale() > 0.995, 'sheet did not settle open after the interruption');
  await page.close();
});

test('type follows the reader\'s own text-size setting, layout and all', async () => {
  const { page } = await ctx.openPage();
  const read = () => page.evaluate(() => ({
    root: parseFloat(getComputedStyle(document.documentElement).fontSize),
    body: parseFloat(getComputedStyle(document.body).fontSize),
    head: parseFloat(getComputedStyle(document.querySelector('.section-header h2')).fontSize),
    small: parseFloat(getComputedStyle(document.querySelector('#footer')).fontSize),
  }));
  const normal = await read();
  assert.ok(Math.abs(normal.root - 17) < 0.5, `default root should still be 17px, got ${normal.root}`);

  // this is the browser's own "default font size" preference, the web's
  // equivalent of Dynamic Type — a px root would simply ignore it
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 24, fixed: 24 } });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  const larger = await read();

  for (const key of ['root', 'body', 'head', 'small']) {
    const ratio = larger[key] / normal[key];
    assert.ok(Math.abs(ratio - 1.5) < 0.05,
      `${key} should scale 1.5x with a 16 -> 24 setting, scaled x${ratio.toFixed(3)}`);
  }
  await page.close();
});
