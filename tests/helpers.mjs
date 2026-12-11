// Shared test context: static server + Chromium + instrumented page opener.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXECUTABLE = process.env.CHROMIUM_PATH || undefined;

/**
 * True once style.css has applied. There is no loader curtain: index.html
 * holds back everything below the hero (a 3s show-late animation as the
 * failsafe) and style.css shows it, setting the footer's animation to none.
 */
export const styled = () => getComputedStyle(document.querySelector('footer')).animationName === 'none';

/**
 * The site no longer follows Reduce Motion (v2.80.0, the owner's call):
 * every animation plays for everyone. Tests that open a page with
 * reducedMotion: 'reduce' want a page that stands still to be measured,
 * so this script turns the site's old reduced behaviour back on for that
 * page only: window.__still (read by main.js, set by no visitor) and the
 * stylesheet rules the site used to apply under Reduce Motion.
 * A test about motion itself passes keepMotion: true to get the real page.
 */
export const STILL_CSS = `
*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
[data-aos]{opacity:1!important;transform:none!important;transition:none!important}
#hero .typed::after{display:none!important}
.hero-headline-line{animation:none;opacity:1;transform:none}
.js-reveal{opacity:1!important;transform:none!important;transition:none!important}
.button{transition:background .2s ease}
.button:active{transform:none}
a,button,[role="button"],.cert-card,.contact-tile,#experience .tile[data-exp]{transition:color .2s ease,background-color .2s ease}
.social-nav a:active,.social-nav-footer a:active,.footer-contact-link:active,.business-card-contacts a:active,.contact-tile:active{transform:none}
#services .faq summary::after{transition:none}
.business-card-scene::before,.business-card-scene::after{animation:none}
.experience-clients-folded .experience-client-section-header::after{transition:none}
#experience .tile[data-exp]:hover{transform:none}
.toast{transition:opacity .2s ease;transform:translate(-50%,0)}
.experience-role-spark{display:none}
.experience-sheet,.experience-sheet *{transition-property:none!important}
`;
export const STILL = (css) => {
  window.__still = true;
  const add = () => {
    if (document.getElementById('__still')) return;
    const st = document.createElement('style');
    st.id = '__still';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  };
  if (document.documentElement) add();
  document.addEventListener('DOMContentLoaded', add);
};

/** browser.newPage that stills pages asked for with reducedMotion: 'reduce' (see STILL). */
export function stillWhenReduced(browser) {
  const raw = browser.newPage.bind(browser);
  browser.newPage = async (opts = {}) => {
    const { keepMotion, ...o } = opts;
    const page = await pinTransparency(await raw(o), o.reducedTransparency);
    if (o.reducedMotion === 'reduce' && !keepMotion) await page.addInitScript(STILL, STILL_CSS);
    return page;
  };
  const rawContext = browser.newContext.bind(browser);
  browser.newContext = async (opts = {}) => {
    const context = await rawContext(opts);
    const rawPage = context.newPage.bind(context);
    context.newPage = async () => pinTransparency(await rawPage(), opts.reducedTransparency);
    return context;
  };
  return browser;
}

async function pinTransparency(page, value) {
  await (await page.context().newCDPSession(page)).send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: value || 'no-preference' }] });
  return page;
}

export async function createContext() {
  const srv = await startServer(ROOT);
  let browser;
  try {
    browser = stillWhenReduced(await chromium.launch(EXECUTABLE ? { executablePath: EXECUTABLE } : {}));
  } catch (e) {
    // Without this the test server keeps the file's process alive and the
    // job waits until its 30-minute limit instead of failing here.
    srv.server.close();
    throw e;
  }

  /** Open the page, wait for style.css to apply, collect errors. */
  async function openPage(opts = {}) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...opts });
    const errors = [];
    const failed = [];
    const sameOrigin = (url) => url.startsWith(srv.url);
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const src = m.location()?.url || '';
      if (src === '' || sameOrigin(src)) errors.push(`${m.text()} (${src})`);
    });
    page.on('response', (r) => {
      if (r.status() >= 400 && sameOrigin(r.url())) failed.push(`${r.status()} ${r.url()}`);
    });
    await page.goto(srv.url + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(styled, null, { timeout: 8000 });
    return { page, errors, failed };
  }

  return {
    srv,
    browser,
    openPage,
    close: async () => { await browser.close().catch(() => {}); srv.server.closeAllConnections(); srv.server.close(); },
  };
}

/** Count painted (non-transparent) canvas pixels inside an optional band. */
export function inkCount(sel = '#hero-net', yFrom = 0, yTo = 1) {
  return `(() => {
    const c = document.querySelector('${sel}');
    if (!c) return -1;
    const y = Math.round(c.height * ${yFrom});
    const h = Math.max(1, Math.round(c.height * (${yTo} - ${yFrom})));
    const d = c.getContext('2d').getImageData(0, y, c.width, h).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++;
    return n;
  })()`;
}
