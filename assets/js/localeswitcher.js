/*
 * Locale switcher (v2.89.0), after Apple's #ac-localeswitcher.
 * When the browser's language is not the page's language, a band at the top of the page
 * offers the other language, written in the visitor's own language. "Continue" goes to the
 * same page in the chosen language (the page's hreflang links); the close button hides the
 * band for the rest of the visit. Nothing is stored beyond this tab's session.
 */
(function () {
  'use strict';

  var COPY = {
    th: { copy: 'เลือกภาษาอื่น หากต้องการดูเนื้อหาในภาษาของคุณ', go: 'ต่อไป', close: 'ปิด', label: 'เลือกภาษา' },
    en: { copy: 'Choose another language to see content in your language.', go: 'Continue', close: 'Close', label: 'Choose a language' }
  };
  var NAMES = { th: 'ไทย', en: 'English' };
  var ORDER = ['th', 'en'];
  var KEY = 'ls-closed';

  var page = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var hrefs = {};
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(function (l) {
    var h = l.getAttribute('hreflang').slice(0, 2).toLowerCase();
    if (COPY[h] && !hrefs[h]) hrefs[h] = l.href;
  });
  if (!hrefs.th || !hrefs.en) return;

  // the visitor's language: the first of theirs that this site has
  var want = null;
  var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
  for (var i = 0; i < langs.length && !want; i++) {
    var l = String(langs[i]).slice(0, 2).toLowerCase();
    if (COPY[l]) want = l;
  }
  var forced = /[?&]ls=(th|en)\b/.exec(location.search);   // for previews and tests
  if (forced) want = forced[1];
  if (!want || want === page) return;
  try { if (!forced && sessionStorage.getItem(KEY)) return; } catch (e) { /* private mode: show it */ }

  var t = COPY[want];
  var chosen = want;
  var CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 8.6 6.2 12.2 13.5 3.8"/></svg>';
  var CHEVRON = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 6 8 11 13 6"/></svg>';
  var CROSS = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 3 13 13M13 3 3 13"/></svg>';

  var band = document.createElement('div');
  band.id = 'ac-localeswitcher';
  band.className = 'ac-ls';
  band.setAttribute('role', 'region');
  band.setAttribute('aria-label', t.label);
  band.lang = want;
  band.innerHTML =
    '<div class="ac-ls-content">' +
      '<p class="ac-ls-copy">' + t.copy + '</p>' +
      '<div class="ac-ls-actions">' +
        '<div class="ac-ls-dropdown select-collapsed">' +
          '<button type="button" class="ac-ls-dropdown-select" aria-haspopup="listbox" aria-expanded="false" aria-label="' + t.label + '">' +
            '<span class="ac-ls-dropdown-check">' + CHECK + '</span>' +
            '<span class="ac-ls-dropdown-copy"></span>' +
            '<span class="ac-ls-dropdown-chevron">' + CHEVRON + '</span>' +
          '</button>' +
          '<ul class="ac-ls-dropdown-options" role="listbox" aria-label="' + t.label + '" tabindex="-1">' +
            ORDER.map(function (k) {
              return '<li class="ac-ls-dropdown-option" role="option" data-locale="' + k + '" lang="' + k + '" tabindex="-1">' +
                '<span class="ac-ls-dropdown-check">' + CHECK + '</span>' +
                '<span class="ac-ls-dropdown-copy">' + NAMES[k] + '</span>' +
                (k === ORDER[0] ? '<span class="ac-ls-dropdown-chevron is-up">' + CHEVRON + '</span>' : '') +
              '</li>';
            }).join('') +
          '</ul>' +
        '</div>' +
        '<a class="ac-ls-continue" href="#">' + t.go + '</a>' +
        '<button type="button" class="ac-ls-close" aria-label="' + t.close + '">' + CROSS + '</button>' +
      '</div>' +
    '</div>';

  var drop = band.querySelector('.ac-ls-dropdown');
  var select = band.querySelector('.ac-ls-dropdown-select');
  var list = band.querySelector('.ac-ls-dropdown-options');
  var options = [].slice.call(band.querySelectorAll('.ac-ls-dropdown-option'));
  var go = band.querySelector('.ac-ls-continue');

  function paint() {
    var face = band.querySelector('.ac-ls-dropdown-select .ac-ls-dropdown-copy');
    face.textContent = NAMES[chosen];
    face.lang = chosen;
    options.forEach(function (o) {
      var on = o.getAttribute('data-locale') === chosen;
      o.setAttribute('aria-selected', on ? 'true' : 'false');
      o.classList.toggle('ac-ls-selected', on);
    });
    go.href = hrefs[chosen] + (chosen === page ? '' : location.hash);
  }

  function open() {
    drop.classList.remove('select-collapsed');
    select.setAttribute('aria-expanded', 'true');
    var cur = band.querySelector('.ac-ls-dropdown-option.ac-ls-selected') || options[0];
    cur.focus();
  }

  function shut(refocus) {
    if (drop.classList.contains('select-collapsed')) return;
    drop.classList.add('select-collapsed');
    select.setAttribute('aria-expanded', 'false');
    if (refocus) select.focus();
  }

  function pick(o) {
    chosen = o.getAttribute('data-locale');
    paint();
    shut(true);
  }

  select.addEventListener('click', function () {
    if (drop.classList.contains('select-collapsed')) open(); else shut(true);
  });
  options.forEach(function (o, n) {
    o.addEventListener('click', function () { pick(o); });
    o.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); (options[n + 1] || o).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (options[n - 1] || o).focus(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(o); }
      else if (e.key === 'Escape') { e.preventDefault(); shut(true); }
      else if (e.key === 'Tab') shut(false);
    });
  });
  document.addEventListener('click', function (e) { if (!drop.contains(e.target)) shut(false); });

  go.addEventListener('click', function (e) {
    if (chosen === page) { e.preventDefault(); hide(); }
  });

  function hide() {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* nothing to remember */ }
    band.remove();
    document.documentElement.classList.remove('ac-ls-visible');
  }
  band.querySelector('.ac-ls-close').addEventListener('click', hide);

  paint();
  // after the stylesheet has landed (it loads without blocking the page), so the band never shows unstyled
  function show() {
    document.body.insertBefore(band, document.body.firstChild);
    document.documentElement.classList.add('ac-ls-visible');
  }
  if (document.readyState === 'complete') show(); else window.addEventListener('load', show);
})();
