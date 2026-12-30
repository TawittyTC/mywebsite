/**
 * Contact sheet: a way to reach the site owner from any browser.
 *
 * In-app browsers (Facebook, Messenger, Instagram, LINE, LinkedIn, TikTok,
 * WeChat, X) answer mailto: and tel: links with "Page not found", and a
 * phone with no mail app set up (older Android phones, Xiaomi among them)
 * does nothing at all. So:
 *  - inside an in-app browser, an email or phone link opens this sheet at once;
 *  - on any other touch device, the link is followed as usual, and if the
 *    page is still in front 1.6s later (no mail app or dialer took over),
 *    the sheet opens.
 * The sheet shows the address and number as text with Copy buttons, a
 * LinkedIn link (an ordinary https link works everywhere) and, in an in-app
 * browser, how to open the page in the phone's own browser.
 *
 * The address, number and LinkedIn page are read from the page's own links,
 * so they are written in one place only. Plain ES5, no dependencies: it has
 * to run on old Android WebViews too. Loaded on every page.
 */
(function () {
  // Element.closest for the oldest Android WebViews
  if (window.Element && !Element.prototype.closest) {
    Element.prototype.closest = function (s) {
      var m = this.matches || this.webkitMatchesSelector || this.msMatchesSelector;
      for (var e = this; e && e.nodeType === 1; e = e.parentNode) if (m.call(e, s)) return e;
      return null;
    };
  }
  var ua = navigator.userAgent || '';
  // named apps first; then any Android WebView ('; wv)') and any bare iOS web view (no 'Safari/' token),
  // which are apps showing the page in their own frame and answer mailto/tel/.vcf the same way (v2.117.5)
  var IN_APP = /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Instagram|Line\/|Messenger|MicroMessenger|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Twitter|Snapchat|Pinterest/i.test(ua) ||
    /; wv\)/.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua));
  window.IN_APP_BROWSER = IN_APP;
  // Add to Contacts answers "Page not found" there: hide it on every page (it was hidden on the home
  // pages only, so the services page, the articles and the footer still showed a dead button)
  function hideCards(root) { var c = root.querySelectorAll('a[href$=".vcf"]'); for (var i = 0; i < c.length; i++) c[i].hidden = true; }
  if (IN_APP) {
    var hideAll = function () { hideCards(document); var t = document.querySelectorAll('template'); for (var i = 0; i < t.length; i++) if (t[i].content) hideCards(t[i].content); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hideAll); else hideAll();
  }
  var TOUCH = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : ('ontouchstart' in window);
  var TH = /^th/i.test(document.documentElement.lang || '');
  var T = TH ? {
    title: 'ช่องทางติดต่อ', email: 'อีเมล', phone: 'โทรศัพท์', copy: 'คัดลอก', copied: 'คัดลอกแล้ว',
    call: 'โทรเลย', linkedin: 'ส่งข้อความทาง LinkedIn', close: 'ปิด',
    inApp: 'แอปนี้เปิดอีเมลหรือโทรออกเองไม่ได้ คัดลอกไปใช้ได้เลย หรือแตะ ⋯ มุมขวาบน แล้วเลือก "เปิดในเบราว์เซอร์"'
  } : {
    title: 'Get in touch', email: 'Email', phone: 'Phone', copy: 'Copy', copied: 'Copied',
    call: 'Call now', linkedin: 'Message on LinkedIn', close: 'Close',
    inApp: 'This app can’t open email or the phone itself. Copy the details, or tap ⋯ at the top right and choose "Open in browser".'
  };

  // the page's own links are the source of the details
  function details(clicked) {
    var mail = clicked && /^mailto:/i.test(clicked.getAttribute('href')) ? clicked : document.querySelector('a[href^="mailto:"]');
    var tel = clicked && /^tel:/i.test(clicked.getAttribute('href')) ? clicked : document.querySelector('a[href^="tel:"]');
    var li = document.querySelector('a[href*="linkedin.com/in/"]');
    var telHref = tel ? tel.getAttribute('href') : '';
    // the number as the page writes it (spaced), from any phone link that shows it
    var shown = '';
    var tels = document.querySelectorAll('a[href^="tel:"]');
    for (var i = 0; i < tels.length && !shown; i++) {
      var s = (tels[i].textContent || '').replace(/^[^+\d]*/, '').replace(/[^\d\s+-]+$/, '').trim();
      if (/^\+?[\d\s-]{6,}$/.test(s) && /\s/.test(s)) shown = s;
    }
    return {
      email: mail ? decodeURIComponent(mail.getAttribute('href').replace(/^mailto:/i, '').split('?')[0]) : '',
      phone: /^\+?[\d\s-]{6,}$/.test(shown) ? shown : telHref.replace(/^tel:/i, ''),
      telHref: telHref,
      linkedin: li ? li.href : ''
    };
  }

  var sheet, lastFocus;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function copyText(text, btn) {
    function done(ok) {
      if (ok) {
        btn.textContent = T.copied;
        btn.className = 'contact-sheet-copy is-copied';
        setTimeout(function () { btn.textContent = T.copy; btn.className = 'contact-sheet-copy'; }, 1800);
      } else {
        // nothing could copy: select the text so the reader can long-press it
        var v = btn.parentNode.querySelector('.contact-sheet-value');
        var sel = window.getSelection && window.getSelection();
        if (v && sel) { sel.removeAllRanges(); var r = document.createRange(); r.selectNodeContents(v); sel.addRange(r); }
      }
    }
    function legacy() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) {}
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, legacy);
    } else {
      legacy();
    }
  }

  function row(label, value, extra) {
    var r = el('div', 'contact-sheet-row');
    var text = el('div', 'contact-sheet-text');
    text.appendChild(el('div', 'contact-sheet-label', label));
    var v = el('div', 'contact-sheet-value');
    // an address may break after its @, never inside a word
    var at = value.indexOf('@');
    if (at > 0) {
      v.appendChild(document.createTextNode(value.slice(0, at + 1)));
      v.appendChild(document.createElement('wbr'));
      v.appendChild(document.createTextNode(value.slice(at + 1)));
    } else {
      v.textContent = value;
    }
    text.appendChild(v);
    r.appendChild(text);
    var b = el('button', 'contact-sheet-copy', T.copy);
    b.type = 'button';
    b.addEventListener('click', function () { copyText(value, b); });
    r.appendChild(b);
    if (extra) r.appendChild(extra);
    return r;
  }

  function build(d) {
    sheet = el('div', 'contact-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'contact-sheet-title');
    sheet.hidden = true;
    var scrim = el('div', 'contact-sheet-scrim');
    scrim.addEventListener('click', close);
    var panel = el('div', 'contact-sheet-panel');
    var head = el('div', 'contact-sheet-head');
    var h = el('h2', 'contact-sheet-title', T.title);
    h.id = 'contact-sheet-title';
    var x = el('button', 'contact-sheet-close', '×');
    x.type = 'button';
    x.setAttribute('aria-label', T.close);
    x.addEventListener('click', close);
    head.appendChild(h);
    head.appendChild(x);
    panel.appendChild(head);
    if (d.email) panel.appendChild(row(T.email, d.email));
    if (d.phone) {
      var call = null;
      if (!IN_APP && d.telHref) {
        call = el('a', 'contact-sheet-call', T.call);
        call.href = d.telHref;
        call.setAttribute('data-contact-direct', '');
      }
      panel.appendChild(row(T.phone, d.phone, call));
    }
    if (d.linkedin) {
      var li = el('a', 'contact-sheet-linkedin', T.linkedin);
      li.href = d.linkedin;
      li.target = '_blank';
      li.rel = 'noopener';
      panel.appendChild(li);
    }
    if (IN_APP) panel.appendChild(el('p', 'contact-sheet-note', T.inApp));
    sheet.appendChild(scrim);
    sheet.appendChild(panel);
    document.body.appendChild(sheet);
    document.addEventListener('keydown', function (e) {
      if (!sheet.hidden && (e.key === 'Escape' || e.key === 'Esc')) close();
    });
  }

  function open(clicked) {
    if (!sheet) build(details(clicked));
    if (!sheet.hidden) return;
    lastFocus = document.activeElement;
    sheet.hidden = false;
    // a moment later, so the slide-up transition runs
    setTimeout(function () { sheet.className = 'contact-sheet is-open'; }, 10);
    var first = sheet.querySelector('.contact-sheet-copy');
    if (first) try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
  }

  function close() {
    if (!sheet || sheet.hidden) return;
    sheet.className = 'contact-sheet';
    setTimeout(function () { sheet.hidden = true; }, 220);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }

  // a mail app or dialer that opens takes the page out of view (or the window's focus)
  var left = false;
  function gone() { left = true; }
  document.addEventListener('visibilitychange', function () { if (document.hidden) gone(); });
  window.addEventListener('pagehide', gone);
  window.addEventListener('blur', gone);

  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t.nodeType !== 1) t = t.parentNode;
    var a = t && t.closest ? t.closest('a[href^="mailto:"], a[href^="tel:"], a[href$=".vcf"]') : null;
    if (!a || a.hasAttribute('data-contact-direct')) return;
    // a contact card is a download everywhere but inside an app, where the sheet stands in for it
    if (/\.vcf$/i.test(a.getAttribute('href')) && !IN_APP) return;
    if (IN_APP) {
      e.preventDefault();
      open(a);
      return;
    }
    if (!TOUCH) return;
    left = false;
    setTimeout(function () {
      if (!left && !document.hidden) open(a);
    }, 1600);
  }, true);

  window.contactSheet = { open: open, close: close };
})();

/**
 * v2.112.0 (owner, nine-skill audit): where people reach out from.
 *  - An email link gets a subject on its way out, so a mail says which page
 *    it came from ("Re: <article title>"; on the home page, a plain hello).
 *    The address itself stays as written.
 *  - Five clicks are counted in Google Analytics: the CV, an email link, a
 *    phone link, a project's details and (in main.js) a copied address.
 *    gtag only sends once the visitor has accepted cookies; without it,
 *    nothing happens.
 */
(function () {
  var TH = /^th/i.test(document.documentElement.lang || '');
  var home = !!document.getElementById('hero');
  function count(name, a) {
    if (typeof window.gtag !== 'function') return;
    var s = a.closest('section[id], footer, aside[id]');
    window.gtag('event', name, { link_location: s ? (s.id || s.tagName.toLowerCase()) : 'page' });
  }
  window._count = count;
  document.addEventListener('click', function (e) {
    var t = e.target;
    var a = t && t.closest ? t.closest('a[href], #portfolio .card-more-button') : null;
    if (!a) return;
    if (a.tagName !== 'A') { count('project_sheet_open', a); return; }
    var h = a.getAttribute('href');
    if (/\.pdf($|\?)/i.test(h)) count('cv_download', a);
    else if (/^tel:/i.test(h)) count('tel_click', a);
    else if (/^mailto:/i.test(h)) {
      count('email_click', a);
      if (h.indexOf('?') < 0) {
        var subject = home ? (TH ? 'ติดต่อจากเว็บไซต์' : 'Hello from your website')
          : 'Re: ' + document.title.split(' | ')[0];
        a.setAttribute('href', h + '?subject=' + encodeURIComponent(subject));
      }
    }
  }, true);
})();
