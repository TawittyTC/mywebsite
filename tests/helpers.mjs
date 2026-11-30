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
 * so this script stills it the way the site's own reduce rules used to:
 * CSS animations and transitions over at once, scroll reveals shown, the
 * name in place, and the hero opening skipped (as any scroll skips it).
 * A test about motion itself passes keepMotion: true to get the real page.
 */
export const STILL = () => {
  const css = '*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}'
    + '.js-reveal,[data-aos]{opacity:1!important;transform:none!important;transition:none!important}'
    + '.hero-name-line{animation:none!important;opacity:1!important;transform:none!important}'
    + '#hero .typed::after{display:none!important}';
  const add = () => {
    if (document.getElementById('__still')) return;
    const st = document.createElement('style');
    st.id = '__still';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  };
  if (document.documentElement) add();
  document.addEventListener('DOMContentLoaded', add);
  let n = 0;
  const skip = () => { window.dispatchEvent(new Event('scroll')); if (++n < 40) setTimeout(skip, 50); };
  addEventListener('load', skip);
};

/** browser.newPage that stills pages asked for with reducedMotion: 'reduce' (see STILL). */
export function stillWhenReduced(browser) {
  const raw = browser.newPage.bind(browser);
  browser.newPage = async (opts = {}) => {
    const { keepMotion, ...o } = opts;
    const page = await raw(o);
    if (o.reducedMotion === 'reduce' && !keepMotion) await page.addInitScript(STILL);
    return page;
  };
  return browser;
}

export async function createContext() {
  const srv = await startServer(ROOT);
  const browser = stillWhenReduced(await chromium.launch(EXECUTABLE ? { executablePath: EXECUTABLE } : {}));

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
    close: async () => { await browser.close(); srv.server.close(); },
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
