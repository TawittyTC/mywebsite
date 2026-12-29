/**
 * Template Name: MyResume - v4.9.2
 * Template URL: https://bootstrapmade.com/free-html-bootstrap-template-my-resume/
 * Author: BootstrapMade.com
 * License: https://bootstrapmade.com/license/
 *
 * Reduce Motion is not followed on this site: every animation plays as
 * designed for everyone (the owner's call, v2.80.0). The old reduced paths
 * are kept behind `window.__still`, which no visitor sets: the tests set it
 * to measure a page that stands still.
 */
function siteText(english, thai) { return document.documentElement.lang === 'th' ? thai : english; }
(function () {
  "use strict";

  /**
   * Easy selector helper function
   */
  const select = (el, all = false) => {
    el = el.trim();
    if (all) {
      return [...document.querySelectorAll(el)];
    } else {
      return document.querySelector(el);
    }
  };

  /**
   * Easy event listener function
   */
  const on = (type, el, listener, all = false) => {
    let selectEl = select(el, all);
    if (selectEl) {
      if (all) {
        selectEl.forEach((e) => e.addEventListener(type, listener));
      } else {
        selectEl.addEventListener(type, listener);
      }
    }
  };

  /**
   * Scrolls to an element with offset
   */
  const scrollto = (el, duration = 600) => {
    let element = select(el);
    if (!element) return;
    let start = window.scrollY;
    let target = element.getBoundingClientRect().top + window.scrollY - 60;
    // a visitor who asked for less motion is taken there without the glide
    if (window.__still === true) {
      window.scrollTo(0, target);
      return;
    }
    let startTime = null;
    const ease = (t) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      let progress = Math.min((timestamp - startTime) / duration, 1);
      window.scrollTo(0, start + (target - start) * ease(progress));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };


  /**
   * Scrool with ofset on links with a class name .scrollto
   */
  on(
    "click",
    ".scrollto",
    function (e) {
      if (select(this.hash)) {
        e.preventDefault();
        scrollto(this.hash);
        // keyboard focus follows the jump, so the next Tab continues from
        // the section it landed on instead of pulling the page back up
        var to = select(this.hash).querySelector('.section-header[tabindex="-1"]');
        if (to) to.focus({ preventScroll: true });
      }
    },
    true
  );

  /**
   * Scroll with ofset on page load with hash links in the url
   */
  window.addEventListener("load", () => {
    if (window.location.hash) {
      if (select(window.location.hash)) {
        scrollto(window.location.hash);
      }
      // the link has done its job: take the #section off the address, so a
      // refresh keeps the reader where they are instead of jumping back to it
      // (owner, v2.101.3)
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
    }
  });

  /**
   * Hero type effect — native (replaces Typed.js, saves 11KB)
   */
  const typedEl = select(".typed");
  if (typedEl) {
    const items = typedEl.getAttribute("data-typed-items").split(",").map(s => s.trim());
    let i = 0, j = 0, deleting = false;
    // the words before the role: "I'm a " in the markup, "I'm an " before a vowel
    const lead = typedEl.previousSibling && typedEl.previousSibling.nodeType === 3 ? typedEl.previousSibling : null;
    const setArticle = (word) => {
      if (lead) lead.nodeValue = lead.nodeValue.replace(/\ban?(\s+)$/, (/^[aeiou]/i.test(word) ? "an" : "a") + "$1");
    };
    // Reduce Motion: no letter-by-letter typing and no caret (style.css).
    // The roles still take turns, a whole word at a time: every 3s the word
    // fades out (250ms), the next one is put in and fades in (250ms).
    // (Web Animations, which the stylesheet's reduce rule leaves alone.)
    if (window.__still === true) {
      typedEl.textContent = items[0];
      if (items.length > 1 && typedEl.animate) {
        setInterval(() => {
          typedEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: "ease", fill: "forwards" }).onfinish = () => {
            i = (i + 1) % items.length;
            setArticle(items[i]);
            typedEl.textContent = items[i];
            typedEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: "ease", fill: "forwards" });
          };
        }, 3000);
      }
      return;
    }
    function typeTick() {
      const cur = items[i];
      // the article follows the role, and changes while nothing is typed
      if (j === 0 && !deleting) setArticle(cur);
      typedEl.textContent = cur.slice(0, j);
      if (!deleting) {
        j++;
        if (j > cur.length) { deleting = true; setTimeout(typeTick, 2000); return; }
      } else {
        j--;
        if (j < 0) { j = 0; deleting = false; i = (i + 1) % items.length; }
      }
      setTimeout(typeTick, deleting ? 50 : 100);
    }
    typeTick();
  }


})();

/**
 * Work the first screen does not show (arming the scroll reveals, the card
 * rows, the back-to-top state) waits until the page has painted once, then
 * runs as its own small task. A phone paints the hero and can answer a tap
 * in between, and the layout those jobs measure is already fresh, so the
 * measuring costs nothing extra. The timer covers a tab where frames stall.
 */
function afterPaint(fn) {
  var go = function () {
    if (!go) return;
    go = null;
    setTimeout(fn, 0);
  };
  requestAnimationFrame(function () { if (go) go(); });
  setTimeout(function () { if (go) go(); }, 200);
}

/**
 * While a sheet or the full-screen viewer is open, the page behind it is
 * inert, as behind a native sheet: VoiceOver and Tab reach only the open
 * layer. Called after each overlay opens or closes; it reads which are open.
 */
function syncPageInert() {
  var on = !!document.querySelector(".experience-sheet.open, .cert-lightbox.open");
  ["body > .skip-link", "#main-content", "#footer", "#back-to-top"].forEach(function (sel) {
    var el = document.querySelector(sel);
    if (el) el.inert = on;
  });
}

/**
 * One Tab stop per collection, as in a native collection view: Tab lands on
 * the item last used (the first one to begin with), the arrow keys move
 * between items, Home and End go to the ends. mode is 'row' (Left/Right),
 * 'list' (Up/Down) or 'grid' (all four; the columns are read from the
 * layout). Returns settle(item), which makes item the collection's stop.
 */
function rovingFocus(container, selector, mode) {
  function items() {
    return Array.prototype.filter.call(container.querySelectorAll(selector), function (el) {
      return el.getClientRects().length > 0;
    });
  }
  function settle(current) {
    var all = container.querySelectorAll(selector);
    var list = items();
    if (list.indexOf(current) < 0) current = list[0] || all[0];
    Array.prototype.forEach.call(all, function (el) { el.tabIndex = el === current ? 0 : -1; });
  }
  container.addEventListener("focusin", function (e) {
    var it = e.target.closest && e.target.closest(selector);
    if (it && container.contains(it)) settle(it);
  });
  container.addEventListener("keydown", function (e) {
    var it = e.target.closest && e.target.closest(selector);
    if (!it || !container.contains(it) || e.altKey || e.ctrlKey || e.metaKey) return;
    var list = items(), i = list.indexOf(it), k = e.key, to;
    if (i < 0) return;
    var cols = 1;
    if (mode === "grid") {
      var top = list[0].getBoundingClientRect().top;
      cols = list.filter(function (el) { return Math.abs(el.getBoundingClientRect().top - top) < 8; }).length || 1;
    }
    if (k === "Home") to = 0;
    else if (k === "End") to = list.length - 1;
    else if (k === (mode === "list" ? "ArrowDown" : "ArrowRight")) to = i + 1;
    else if (k === (mode === "list" ? "ArrowUp" : "ArrowLeft")) to = i - 1;
    else if (mode === "grid" && k === "ArrowDown") to = i + cols;
    else if (mode === "grid" && k === "ArrowUp") to = i - cols;
    else return;
    e.preventDefault();   // the keys move focus, not the scroll position
    if (to < 0 || to >= list.length || to === i) return;
    // the project row brings the card onto its column itself (focusin there)
    list[to].focus(mode === "row" ? { preventScroll: true } : undefined);
  });
  // to begin with the first item is the stop (no layout read at start-up)
  Array.prototype.forEach.call(container.querySelectorAll(selector), function (el, n) { el.tabIndex = n ? -1 : 0; });
  return settle;
}

/**
 * Card text copied into the See-all list or the viewer's caption, as HTML:
 * escaped first, then each hyphenated compound ("Covid-19") wrapped in .nowrap,
 * so it keeps to one line there as it does on the card.
 */
function nwHtml(t) {
  var d = document.createElement("div");
  d.textContent = t;
  return d.innerHTML.replace(/[^\W_]+(?:-[^\W_]+)+/g, '<span class="nowrap">$&</span>');
}

/**
 * Two-parameter spring, the way Apple frames it: `response` is roughly how
 * long the value takes to arrive, `damping` 1 lands it without overshoot.
 * It integrates from whatever is on screen at this instant, so re-aiming
 * mid-flight is continuous — grab a closing sheet and it comes back from
 * where it actually is, carrying its velocity, instead of finishing the
 * old animation first. That is the part a CSS transition cannot do.
 */
function createSpring(opts) {
  var damping = opts.damping == null ? 1 : opts.damping;
  var omega = 2 * Math.PI / (opts.response || 0.4);
  var x = opts.from || 0;
  var v = 0;
  var target = x;
  var raf = null;
  var last = 0;

  function frame(now) {
    // a long tab-switch must not integrate one giant step
    var dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    var a = -omega * omega * (x - target) - 2 * damping * omega * v;
    v += a * dt;
    x += v * dt;
    if (Math.abs(x - target) < 0.0015 && Math.abs(v) < 0.0015) {
      x = target;
      v = 0;
      raf = null;
      opts.onFrame(x);
      if (opts.onRest) opts.onRest(x);
      return;
    }
    opts.onFrame(x);
    raf = requestAnimationFrame(frame);
  }

  return {
    to: function (t) {
      target = t;
      if (raf === null) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    // reduced motion, or any case where the move should not be animated
    jump: function (t) {
      target = x = t;
      v = 0;
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      opts.onFrame(x);
      if (opts.onRest) opts.onRest(x);
    }
  };
}

/**
 * Point a surface's growth at the thing that opened it, so it emerges from
 * that card rather than from the middle of the screen.
 */
function anchorOrigin(surface, source) {
  if (!source) { surface.style.transformOrigin = ''; return; }
  var from = source.getBoundingClientRect();
  // transform-origin is measured on the box BEFORE any transform, so the
  // surface has to be read unscaled — reading it mid-scale puts the growth
  // point off by whatever the current scale is. Restored in the same task,
  // so nothing is painted in between.
  var prev = surface.style.transform;
  surface.style.transform = 'none';
  var box = surface.getBoundingClientRect();
  surface.style.transform = prev;
  if (!box.width || !box.height) { surface.style.transformOrigin = ''; return; }
  var x = Math.max(0, Math.min(box.width, from.left + from.width / 2 - box.left));
  var y = Math.max(0, Math.min(box.height, from.top + from.height / 2 - box.top));
  surface.style.transformOrigin = x + 'px ' + y + 'px';
}

/**
 * Back closes the open sheet or picture instead of leaving the site. Each
 * overlay that opens adds one history entry for the same URL; Back takes
 * it off and closes the overlay on top. Closing by X, Escape or the
 * backdrop takes the entry back off too, so history is left as it was.
 */
var overlayHistory = (function () {
  var stack = [];        // close functions of the open overlays, top last
  var unwinding = false; // the next popstate is our own history.go()
  var pending = 0, timer = null;
  var settled = []; // run once our own history step has landed
  function flush() {
    var fns = settled;
    settled = [];
    fns.forEach(function (fn) { fn(); });
  }
  // An entry whose overlay is no longer on screen (left by a reload, or
  // reached with Forward) is stepped off, so Back is never a dead press
  function stale(depth) {
    if (depth <= stack.length) return false;
    unwinding = true;
    history.go(stack.length - depth);
    return true;
  }
  window.addEventListener('popstate', function (e) {
    // the browser restores the scroll position of the entry it lands on, so
    // anything that scrolls waits a frame past it
    if (unwinding) { unwinding = false; requestAnimationFrame(flush); return; }
    var depth = (e.state && e.state.overlay) || 0;
    if (stale(depth)) return;
    while (stack.length > depth) stack.pop()();
  });
  if (history.state && history.state.overlay) stale(history.state.overlay);
  return {
    opened: function (close) {
      stack.push(close);
      try { history.pushState({ overlay: stack.length }, ''); } catch (e) { stack.pop(); }
    },
    afterSettle: function (fn) {
      if (timer || unwinding) settled.push(fn); else fn();
    },
    closed: function (close) {
      var i = stack.lastIndexOf(close);
      if (i < 0) return; // Back already took its entry off
      stack.splice(i, 1);
      pending++;
      // Escape can close two layers in one keypress: one go() for both
      if (timer) return;
      timer = setTimeout(function () {
        var n = pending;
        timer = null;
        pending = 0;
        unwinding = true;
        history.go(-n);
      }, 0);
    }
  };
})();

// Cert lightbox
(function () {
  const lightbox = document.createElement("div");
  lightbox.className = "cert-lightbox";
  lightbox.setAttribute("role", "dialog");
  lightbox.setAttribute("aria-modal", "true");
  lightbox.setAttribute("aria-label", siteText("Certificate preview", "ดูใบรับรอง"));
  const lbImg = document.createElement("img");
  // the frame lets a wide screenshot be panned on a narrow phone
  const frame = document.createElement("div");
  frame.className = "cert-lightbox-frame";
  frame.appendChild(lbImg);
  const caption = document.createElement("p");
  caption.className = "cert-lightbox-caption";
  const closeBtn = document.createElement("button");
  closeBtn.className = "cert-lightbox-close";
  closeBtn.setAttribute("aria-label", siteText("Close", "ปิด"));
  closeBtn.innerHTML = "&#x2715;";
  lightbox.appendChild(frame);
  lightbox.appendChild(caption);
  lightbox.appendChild(closeBtn);
  document.body.appendChild(lightbox);

  let lastFocus = null;
  const reduce = window.__still === true;
  // same spring treatment as the experience sheet: the preview grows out of
  // the thumbnail it came from, and can be re-aimed mid-flight
  const motion = createSpring({
    response: 0.32,
    damping: 1,
    onFrame: function (p) {
      lightbox.style.opacity = Math.min(1, p * 1.25);
      lbImg.style.transform = "scale(" + (0.9 + 0.1 * p).toFixed(4) + ")";
      lbImg.style.opacity = Math.min(1, p * 1.4);
    },
    onRest: function (p) {
      if (p !== 0) return;
      lightbox.style.display = "";
      lightbox.style.opacity = "";
      lbImg.style.transform = "";
      lbImg.style.opacity = "";
      lbImg.style.transformOrigin = "";
      setPull(0);
    }
  });

  // Swipe down to close (touch only): the picture follows the finger and the
  // backdrop thins as it goes; let go past 120px, or flick, and it closes,
  // otherwise it springs back. Sideways panning stays the browser's own.
  let pullY = 0;
  function setPull(y) {
    pullY = y;
    frame.style.transform = y ? "translateY(" + y.toFixed(2) + "px)" : "";
    lightbox.style.backgroundColor = y ? "rgba(0, 0, 0, " + (0.85 * Math.max(0, 1 - y / 400)).toFixed(3) + ")" : "";
  }
  const pullBack = createSpring({ response: 0.3, damping: 1, onFrame: setPull });
  let pull = null;
  function springBack() {
    if (reduce) pullBack.jump(0);
    else { pullBack.jump(pullY); pullBack.to(0); }
  }
  frame.addEventListener("touchstart", function (e) {
    // a second finger ends a pull: the picture springs back, never stays put
    if (pull && (pull.on || pull.from)) springBack();
    pull = null;
    // pinch-zoomed in: a drag moves around the zoomed picture, never closes it
    if (e.touches.length !== 1 || !lightbox.classList.contains("open") || (window.visualViewport && visualViewport.scale > 1.01)) return;
    const t = e.touches[0];
    // a spring-back still settling: stop it, the finger takes the picture from where it is
    const from = pullY;
    if (from) pullBack.jump(from);
    pull = { x0: t.clientX, y0: t.clientY, y: t.clientY, at: e.timeStamp, v: 0, on: false, decided: false, from: from };
  }, { passive: true });
  frame.addEventListener("touchmove", function (e) {
    if (!pull || e.touches.length !== 1) return;
    const t = e.touches[0], dx = t.clientX - pull.x0, dy = t.clientY - pull.y0;
    if (!pull.decided) {
      pull.decided = true;
      // downward and more down than sideways, or it is a pan
      if (dy <= 0 || Math.abs(dx) > dy) { const held = pull.from; pull = null; if (held) springBack(); return; }
      pull.on = true;
    }
    if (e.cancelable) e.preventDefault();
    const dt = e.timeStamp - pull.at;
    if (dt > 0) pull.v = 0.8 * ((t.clientY - pull.y) / dt) + 0.2 * pull.v;
    pull.y = t.clientY;
    pull.at = e.timeStamp;
    setPull(Math.max(0, pull.from + dy));
  }, { passive: false });
  function endPull() {
    const p = pull;
    pull = null;
    if (!p) return;
    if (!p.on) { if (p.from) springBack(); return; }   // a tap that stopped a spring-back: finish it
    if (pullY > 120 || p.v > 0.5) closeLightbox();
    else springBack();
  }
  frame.addEventListener("touchend", endPull);
  frame.addEventListener("touchcancel", endPull);

  let showing = 0;   // which opening a late-arriving full picture belongs to
  let afterClose = null; // run once when this picture closes (the list it came from)
  function openLightbox(src, alt, source, label, title, ev, onClose) {
    if (!lightbox.classList.contains("open")) overlayHistory.opened(closeLightbox);
    afterClose = onClose || null;
    const turn = ++showing;
    lbImg.style.width = lbImg.style.height = "";
    lbImg.alt = alt;
    caption.innerHTML = nwHtml(title || "");
    caption.hidden = !title;
    // A wide screenshot on a portrait phone would shrink to a strip too
    // small to read: show it tall enough to read and let it pan sideways
    var w = parseFloat(source && source.querySelector && source.querySelector("img") ?
      source.querySelector("img").getAttribute("width") : 0);
    var h = parseFloat(source && source.querySelector && source.querySelector("img") ?
      source.querySelector("img").getAttribute("height") : 0);
    var pan = !!(w && h && w / h > 1.4 && window.innerWidth < 768 && window.innerHeight > window.innerWidth &&
      window.matchMedia("(pointer: coarse)").matches);
    lightbox.classList.toggle("lb-pan", pan);
    if (pan) {
      frame.tabIndex = 0;
      frame.setAttribute("aria-label", siteText("Screenshot, scroll sideways", "ภาพหน้าจอ เลื่อนด้านข้างเพื่อดูต่อ"));
    } else {
      frame.removeAttribute("tabindex");
      frame.removeAttribute("aria-label");
    }
    if (pan) caption.innerHTML = nwHtml((title ? title + " · " : "") + siteText("Swipe to see the whole screen", "ปัดเพื่อดูหน้าจอทั้งหมด"));
    if (pan) caption.hidden = false;
    // A tile that shows a small copy names the full picture's size: the
    // viewer opens on that copy, already at the final size, and the full
    // picture takes its place once it is decoded. Nothing waits on it.
    // (Read here, once the caption and pan state are set: both change the
    // frame the stylesheet gives the picture.)
    const tile = source && source.querySelector && source.querySelector("img[data-full-w]");
    const fw = tile ? +tile.getAttribute("data-full-w") : 0, fh = tile ? +tile.getAttribute("data-full-h") : 0;
    if (fw && fh && !pan && tile.complete && tile.naturalWidth && typeof Image === "function" && Image.prototype.decode) {
      // the frame comes from the element itself (92vw by 92vh today), so a
      // phone's toolbar or a later style change cannot make the two disagree
      const cap = window.getComputedStyle(lbImg);
      const fit = Math.min(1, (parseFloat(cap.maxWidth) || window.innerWidth * 0.92) / fw,
        (parseFloat(cap.maxHeight) || window.innerHeight * 0.92) / fh);
      lbImg.src = tile.currentSrc || tile.src;
      lbImg.style.width = fw * fit + "px";
      lbImg.style.height = fh * fit + "px";
      const full = new Image();
      const settle = function () {
        if (turn !== showing) return;   // closed, or another picture opened since
        lbImg.addEventListener("load", function () {
          if (turn === showing) lbImg.style.width = lbImg.style.height = "";
        }, { once: true });
        lbImg.src = src;
      };
      full.src = src;
      full.decode().then(settle, settle);
    } else {
      lbImg.src = src;
    }
    // one viewer serves certificates and project screenshots alike
    lightbox.setAttribute("aria-label", label || siteText("Certificate preview", "ดูใบรับรอง"));
    lightbox.classList.add("open");
    lightbox.style.display = "flex";
    document.body.style.overflow = "hidden";
    // focus returns to the control of the tile it came from, even when the
    // tile itself was clicked (Safari does not focus a clicked button)
    lastFocus = document.activeElement;
    if (!lastFocus || lastFocus === document.body) {
      var holder = source && source.closest ? source.closest(".cert-card, .rf-cards-scroller-item") : null;
      var ctl = holder && holder.querySelector("button.cert-img, .card-more-button");
      if (ctl) lastFocus = ctl;
    }
    syncPageInert();
    anchorOrigin(lbImg, source);
    frame.scrollLeft = 0;
    // reopened while a swiped picture is still fading out: start from its place
    setPull(0);
    if (reduce) motion.jump(1); else motion.to(1);
    // a tap or click shows no focus ring: the viewer itself takes focus and
    // the next Tab reaches the close button; a key press focuses it at once
    if (ev && ev.detail > 0) {
      lightbox.setAttribute("tabindex", "-1");
      lightbox.focus({ preventScroll: true });
    } else {
      closeBtn.focus();
    }
  }
  function closeLightbox() {
    if (!lightbox.classList.contains("open")) return; // Escape pressed elsewhere
    showing++;   // a full picture still on its way stays out of the closing frame
    lightbox.classList.remove("open");
    syncPageInert();
    // the overlay stays painted until the spring settles, so hold the frame
    lightbox.style.display = "flex";
    // scroll is handed back on the dismissal itself, not when the fade ends
    if (!document.querySelector(".experience-sheet.open")) document.body.style.overflow = "";
    if (reduce) motion.jump(0); else motion.to(0);
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus({ preventScroll: true });
    lastFocus = null;
    overlayHistory.closed(closeLightbox);
    // bring back what it was opened from, once its history step has landed
    // (and, after Back, once the Back handler has finished closing layers)
    const fn = afterClose;
    afterClose = null;
    if (fn) overlayHistory.afterSettle(function () { setTimeout(fn, 0); });
  }
  closeBtn.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox || e.target === caption ||
        (e.target === frame && !lightbox.classList.contains("lb-pan"))) closeLightbox();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lightbox.classList.contains("open")) { e.preventDefault(); closeLightbox(); }
    // Tab stays inside: the close button, and the screenshot when it pans
    if (e.key === "Tab" && lightbox.classList.contains("open")) {
      e.preventDefault();
      (lightbox.classList.contains("lb-pan") && document.activeElement === closeBtn ? frame : closeBtn).focus();
    }
  });

  window._certLightboxOpen = openLightbox;
})();

// Experience details lightbox (text modal)
(function () {
  const lightbox = document.createElement('div');
  lightbox.className = 'experience-sheet';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', siteText('Experience details', 'รายละเอียดประสบการณ์'));
  const inner = document.createElement('div');
  inner.className = 'experience-sheet-content';
  const closeBtn = document.createElement('button');
  closeBtn.className = 'experience-sheet-close';
  closeBtn.setAttribute('aria-label', siteText('Close', 'ปิด'));
  closeBtn.innerHTML = '&#x2715;';
  // a sticky top bar: the close button, and once the big title has scrolled
  // out of the sheet a compact copy of it, so you always know where you are
  const bar = document.createElement('div');
  bar.className = 'experience-sheet-bar';
  const barTitle = document.createElement('span');
  barTitle.className = 'experience-sheet-bar-title';
  barTitle.setAttribute('aria-hidden', 'true'); // the dialog is already labelled by the title
  bar.appendChild(barTitle);
  bar.appendChild(closeBtn);
  inner.appendChild(bar);
  lightbox.appendChild(inner);
  var titleWatch = null;
  // a long title ends in an ellipsis; one left under 96px (a project opened
  // from the list on the smallest phones, beside the way back) stays out
  // rather than show only "Full…"
  function fitBarTitle() {
    barTitle.classList.toggle('is-cut', barTitle.clientWidth < 96 && barTitle.scrollWidth > barTitle.clientWidth + 1);
  }
  // the bar's material and hairline come on as soon as it sticks, before any
  // text can slide under the close button; the compact title follows later
  function syncStuck() {
    bar.classList.toggle('is-stuck', inner.scrollTop > parseFloat(getComputedStyle(inner).paddingTop) - 8);
  }
  inner.addEventListener('scroll', syncStuck, { passive: true });
  document.body.appendChild(lightbox);

  let lastFocus = null;
  // One spring owns the whole presentation: backdrop, sheet scale and fade
  // all read from it, so opening and closing are the same motion re-aimed.
  const reduce = window.__still === true;
  var pullY = 0; // how far a finger has pulled the sheet down
  const motion = createSpring({
    response: 0.34,
    damping: 1,
    onFrame: function (p) {
      // an open sheet stays visible from its first frame, so focus can land in it
      lightbox.style.visibility = (p > 0.002 || lightbox.classList.contains('open')) ? 'visible' : 'hidden';
      lightbox.style.opacity = Math.min(1, p * 1.25);
      inner.style.opacity = Math.min(1, p * 1.4);
      // swiped away, it carries on down from where the finger let go
      inner.style.transform = 'translateY(' + (pullY ? pullY + (1 - p) * 160 : (1 - p) * 8).toFixed(2) + 'px) scale('
        + (0.92 + 0.08 * p).toFixed(4) + ')';
    },
    onRest: function (p) {
      if (p !== 0) return;
      lightbox.style.visibility = '';
      lightbox.style.opacity = '';
      inner.style.opacity = '';
      inner.style.transform = '';
      inner.style.transformOrigin = '';
      setPull(0);
    }
  });

  // Swipe down to close (touch only), from the top of the sheet: it follows
  // the finger 1:1 and the dimming thins as it goes; let go past 120px, or
  // flick, and it closes, otherwise it springs back. Not from the sideways
  // client row, and not while the sheet is scrolled.
  var dim0 = 0.25, blur0 = true;
  function setPull(y) {
    pullY = y;
    if (!y) {
      lightbox.style.backgroundColor = lightbox.style.backdropFilter = lightbox.style.webkitBackdropFilter = '';
      return;
    }
    var k = Math.max(0, 1 - y / 400);
    lightbox.style.backgroundColor = 'rgba(0, 0, 0, ' + (dim0 * k).toFixed(3) + ')';
    var f = blur0 ? 'blur(' + (20 * k).toFixed(1) + 'px) saturate(' + (1 + 0.8 * k).toFixed(2) + ')' : 'none';
    lightbox.style.backdropFilter = lightbox.style.webkitBackdropFilter = f;
    inner.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
  }
  const pullBack = createSpring({ response: 0.3, damping: 1, onFrame: function (y) {
    setPull(y);
    if (!y) inner.style.transform = '';
  } });
  var pull = null;
  function springBack() {
    if (reduce) pullBack.jump(0);
    else { pullBack.jump(pullY); pullBack.to(0); }
  }
  inner.addEventListener('touchstart', function (e) {
    // a second finger ends a pull: the sheet springs back, never stays put
    if (pull && (pull.on || pull.from)) springBack();
    pull = null;
    if (e.touches.length !== 1 || !lightbox.classList.contains('open') || inner.scrollTop > 0 ||
        (window.visualViewport && visualViewport.scale > 1.01) ||
        e.target.closest('.experience-client-filter')) return;
    var t = e.touches[0];
    // a spring-back still settling: stop it, the finger takes the sheet from where it is
    var from = pullY;
    if (from) pullBack.jump(from);
    pull = { x0: t.clientX, y0: t.clientY, y: t.clientY, at: e.timeStamp, v: 0, on: false, decided: false, from: from };
  }, { passive: true });
  inner.addEventListener('touchmove', function (e) {
    if (!pull || e.touches.length !== 1) return;
    var t = e.touches[0], dx = t.clientX - pull.x0, dy = t.clientY - pull.y0;
    if (!pull.decided) {
      pull.decided = true;
      // only a downward drag from the top; anything else scrolls as usual
      if (dy <= 0 || Math.abs(dx) > dy || inner.scrollTop > 0) { var held = pull.from; pull = null; if (held) springBack(); return; }
      pull.on = true;
      // the resting dimming and blur (not the thinned ones a spring-back left inline)
      if (!pull.from) {
        var cs = getComputedStyle(lightbox), a = /rgba?\(([^)]*)\)/.exec(cs.backgroundColor);
        dim0 = a && a[1].split(',')[3] ? parseFloat(a[1].split(',')[3]) : 0.25;
        blur0 = (cs.backdropFilter || cs.webkitBackdropFilter || 'none') !== 'none';
      }
    }
    if (e.cancelable) e.preventDefault();
    var dt = e.timeStamp - pull.at;
    if (dt > 0) pull.v = 0.8 * ((t.clientY - pull.y) / dt) + 0.2 * pull.v;
    pull.y = t.clientY;
    pull.at = e.timeStamp;
    setPull(Math.max(0, pull.from + dy));
  }, { passive: false });
  function endPull() {
    var p = pull;
    pull = null;
    if (!p) return;
    if (!p.on) { if (p.from) springBack(); return; }   // a tap that stopped a spring-back: finish it
    if (pullY > 120 || p.v > 0.5) closeExp();
    else springBack();
  }
  inner.addEventListener('touchend', endPull);
  inner.addEventListener('touchcancel', endPull);

  var back = null; // a project opened from the "See all" list: Back returns to the list
  function closeExp() {
    if (!lightbox.classList.contains('open')) return; // Escape pressed elsewhere
    lightbox.classList.remove('open');
    syncPageInert();
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
    // the dismissal is honoured at once; the fade out is only the picture
    // catching up, so the page is scrollable again immediately
    if (!document.querySelector('.cert-lightbox.open')) document.body.style.overflow = '';
    if (reduce) motion.jump(0); else motion.to(0);
    if (back) { overlayHistory.closed(back); back = null; }
    overlayHistory.closed(closeExp);
  }
  closeBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    closeExp();
  });
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeExp();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !e.defaultPrevented) closeExp();
    // trap Tab inside the open dialog (WCAG: modal focus containment);
    // yield to the cert lightbox if it is layered on top
    if (e.key === 'Tab' && lightbox.classList.contains('open') &&
        !document.querySelector('.cert-lightbox.open')) {
      var focusables = Array.prototype.filter.call(
        inner.querySelectorAll('button, select, [href], [tabindex]:not([tabindex="-1"])'),
        // a list's rows other than its Tab stop carry tabindex -1
        function (el) { return el.offsetParent !== null && el.tabIndex >= 0; }
      );
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      // the sheet itself (focused after a tap) counts as the start of the loop
      if (e.shiftKey && (document.activeElement === first || document.activeElement === inner)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!inner.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  window._expLightboxOpen = function (html, source, client, ev) {
    var was = lightbox.classList.contains('open');
    if (!was) overlayHistory.opened(closeExp);
    while (inner.children.length > 1) inner.removeChild(inner.lastChild);
    var oldBack = bar.querySelector('.proj-back');
    if (oldBack) bar.removeChild(oldBack);
    const content = document.createElement('div');
    content.innerHTML = html;
    inner.appendChild(content);
    inner.scrollTop = 0;
    // label the dialog by its title so screen readers announce which role opened
    var title = inner.querySelector('.experience-sheet-headline');
    if (title) {
      title.id = 'exp-lightbox-title';
      lightbox.setAttribute('aria-labelledby', 'exp-lightbox-title');
      lightbox.removeAttribute('aria-label');
    } else {
      lightbox.setAttribute('aria-label', siteText('Experience details', 'รายละเอียดประสบการณ์'));
      lightbox.removeAttribute('aria-labelledby');
    }
    // the compact title shows in the bar once the big one has left the sheet
    barTitle.textContent = title ? title.textContent.trim() : '';
    bar.classList.remove('is-scrolled');
    fitBarTitle();
    if (titleWatch) titleWatch.disconnect();
    titleWatch = null;
    if (title && 'IntersectionObserver' in window) {
      titleWatch = new IntersectionObserver(function (entries) {
        var e = entries[entries.length - 1];
        bar.classList.toggle('is-scrolled', !e.isIntersecting && !!e.rootBounds && e.boundingClientRect.top < e.rootBounds.top);
      }, { root: inner, rootMargin: '-' + (bar.offsetHeight || 52) + 'px 0px 0px 0px' });
      titleWatch.observe(title);
    }
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (!was) lastFocus = document.activeElement;
    syncPageInert();
    // make it measurable, then grow it out of the card that was clicked
    lightbox.style.visibility = 'visible';
    anchorOrigin(inner, source);
    // reopened while a swiped sheet is still fading out: start from its place
    setPull(0);
    if (reduce) motion.jump(1); else motion.to(1);
    // a tap or click shows no focus ring: the sheet itself takes focus and
    // the next Tab reaches the close button; a key press focuses it at once
    if (ev && ev.detail > 0) {
      inner.setAttribute('tabindex', '-1');
      inner.focus({ preventScroll: true });
    } else {
      closeBtn.focus();
    }

    // Initialize the client pop-up button
    var select = inner.querySelector('.experience-client-select');
    var sections = inner.querySelectorAll('.experience-client-section');
    if (select && sections.length) {
      var clientsBlock = select.closest('.experience-sheet-section');
      var heads = [];
      // The client list is the proof, so it follows the role overview
      // straight away, each client folded to its name until opened (at
      // every size: unfolded, the stories ran to 21 sheet heights on a Mac)
      if (clientsBlock) {
        var overview = inner.querySelector('.experience-sheet-overview');
        var overviewBlock = overview && overview.closest('.experience-sheet-section');
        if (overviewBlock && overviewBlock.nextElementSibling !== clientsBlock) overviewBlock.after(clientsBlock);
        clientsBlock.classList.add('experience-clients-folded');
        sections.forEach(function (sec) {
          var head = sec.querySelector('.experience-client-section-header');
          var h3 = head && head.querySelector('h3');
          if (!h3) return;
          // a real button inside the heading (the accordion pattern), so the
          // client names stay headings for screen readers; the whole row taps
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'experience-client-toggle';
          btn.setAttribute('aria-expanded', 'false');
          while (h3.firstChild) btn.appendChild(h3.firstChild);
          h3.appendChild(btn);
          heads.push(head);
          // folded, the whole row (its padding too) opens it; open, only the
          // header closes it, so taps in the story text do nothing
          sec.addEventListener('click', function (e) {
            if (sec.classList.contains('is-open') && !head.contains(e.target)) return;
            btn.setAttribute('aria-expanded', String(sec.classList.toggle('is-open')));
          });
        });
      }
      // a native pop-up: the menu is the system's, and it says the chosen
      // client itself, so no status line is needed
      var choose = function (filter) {
        select.value = filter;
        sections.forEach(function (sec) {
          var show = filter === 'all' || sec.dataset.client === filter;
          sec.style.display = show ? '' : 'none';
          // one client chosen: its story shows open
          if (show && filter !== 'all') {
            sec.classList.add('is-open');
            var toggle = sec.querySelector('.experience-client-toggle');
            if (toggle) toggle.setAttribute('aria-expanded', 'true');
          }
        });
        // chosen from the stuck picker further down: bring the story up under it
        if (clientsBlock && inner.scrollTop > clientsBlock.offsetTop - bar.offsetHeight - 8) {
          inner.scrollTop = clientsBlock.offsetTop - bar.offsetHeight - 8;
        }
      };
      select.addEventListener('change', function () { choose(select.value); });
      var preset = client && select.querySelector('option[value="' + client + '"]');
      if (preset && clientsBlock) {
        // opened from a client-work card: straight to that client, preselected
        choose(client);
        inner.scrollTop = Math.max(0, clientsBlock.offsetTop - bar.offsetHeight - 8);
      }
    } else if (client) {
      // a sheet without a client picker (SCG): open it on that project
      var sec = inner.querySelector('.experience-client-section[data-client="' + client + '"]');
      if (sec) inner.scrollTop = Math.max(0, sec.offsetTop - bar.offsetHeight - 8);
    }
    syncStuck();
  };
  window._expLightboxClose = closeExp;
  window._expLightboxNest = function (html, source, client, restore) {
    back = function () { back = null; restore(); };
    overlayHistory.opened(back);
    window._expLightboxOpen(html, source, client);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'more proj-back';
    b.innerHTML = '<span class="icon-chevron" aria-hidden="true"></span>' + siteText('All Projects', 'ผลงานทั้งหมด');
    // screen readers hear which project they are in, not just the way back
    var nm = source && source.querySelector('.proj-name');
    if (nm) {
      var note = document.createElement('span'), co = source.closest('.proj-group');
      note.id = 'proj-back-note';
      note.hidden = true;
      note.textContent = nm.textContent + (co ? ', ' + co.querySelector('h3').textContent : '');
      b.appendChild(note);
      b.setAttribute('aria-describedby', 'proj-back-note');
    }
    b.addEventListener('click', function () { history.back(); }, { once: true });
    // the way back takes the bar's leading end, the compact title after it
    bar.insertBefore(b, bar.firstChild);
    fitBarTitle();
    b.focus({ preventScroll: true });
    // the sheet opened on a project (scrolled to it): start it below the pill
    var picker = inner.querySelector('.experience-client-select');
    var t = inner.scrollTop && (picker ? picker.closest('.experience-sheet-section') : inner.querySelector('.experience-client-section[data-client="' + client + '"]'));
    if (t) inner.scrollTop = Math.max(0, t.offsetTop - bar.offsetHeight - 8);
    syncStuck();
  };
})();

document.addEventListener('DOMContentLoaded', function () {
  // ── Auto-sync Protollcall client count from template ──
  var protollcallTmpl = document.getElementById('exp-protollcall');
  if (protollcallTmpl) {
    var options = protollcallTmpl.content.querySelectorAll(
      '.experience-client-select option[value]:not([value="all"]):not([value="general"])'
    );
    var clientCount = options.length;
    // Update stat number + data-count for count-up
    var statSpan = document.querySelector('[data-exp="protollcall"] .experience-stat-clients');
    if (statSpan) { statSpan.dataset.count = clientCount; statSpan.textContent = clientCount; }
    // Update the count wherever it is written: the card and its sheet
    document.querySelectorAll('[data-exp="protollcall"] .js-client-count-text').forEach(function (el) {
      el.textContent = clientCount;
    });
    protollcallTmpl.content.querySelectorAll('.js-client-count-text').forEach(function (el) {
      el.textContent = clientCount;
    });
    // "+ N more" after the six clients named on the card
    var more = document.querySelector('[data-exp="protollcall"] .js-client-more');
    if (more) more.textContent = Math.max(0, clientCount - 6);
  }

  document.querySelectorAll('#experience .tile[data-exp]').forEach(function (card) {
    card.addEventListener('click', function (e) {
      var tmpl = document.getElementById('exp-' + card.dataset.exp);
      if (tmpl) window._expLightboxOpen(tmpl.innerHTML, card, undefined, e);
    });
  });

  // ── Count-up animation for stat numbers ──
  function countUp(el) {
    var target = parseInt(el.dataset.count, 10);
    if (isNaN(target) || target <= 0) return;
    // Reduce Motion: the number is simply there, at its final value
    if (window.__still === true) {
      el.textContent = target.toLocaleString('en-US');
      return;
    }
    var dur = 700, t0 = performance.now();
    el.textContent = '0';
    (function step(now) {
      // (clamped at 0 too: a frame's timestamp can come before t0)
      var p = Math.max(0, Math.min((now - t0) / dur, 1));
      // v2.112.0: "2,000" with its comma, as in the figures above it
      el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    }(performance.now()));
  }

  // ── Card stagger + count-up when card enters viewport ──
  var expCards = Array.from(document.querySelectorAll('#experience .tile[data-exp]'));
  if ('IntersectionObserver' in window) {
    var cardObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var idx = expCards.indexOf(entry.target);
        // the class starts the count-up and the timeline pulse; the card's
        // entrance itself is the scroll scrub below
        entry.target.classList.add('card-visible');
        var btn = entry.target.querySelector('.experience-card-button');
        if (btn) setTimeout(function () { btn.classList.add('hint-loop'); }, idx * 80 + 400);
        var countEls = entry.target.querySelectorAll('.js-count[data-count]');
        if (countEls.length) setTimeout(function () { countEls.forEach(countUp); }, idx * 80 + 300);
        cardObs.unobserve(entry.target);
      });
    }, { threshold: 0.2 });
    expCards.forEach(function (card) { cardObs.observe(card); });
  } else {
    expCards.forEach(function (card) {
      card.classList.add('card-visible');
      card.querySelectorAll('.js-count[data-count]').forEach(countUp);
    });
  }
});

// Project cards open their screenshot whole, the way an apple.com card's
// corner button opens its story. The whole card is the target.
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("#portfolio .rf-cards-scroller-item").forEach(function (card) {
    // client-work cards open their story in the experience sheet, on that client
    if (card.dataset.openExp) {
      card.addEventListener("click", function (e) {
        var tmpl = document.getElementById("exp-" + card.dataset.openExp);
        if (tmpl) window._expLightboxOpen(tmpl.innerHTML, card, card.dataset.client, e);
      });
      return;
    }
    var img = card.querySelector(".project-media img");
    if (!img) return;
    var title = card.querySelector("h3");
    card.addEventListener("click", function (e) {
      window._certLightboxOpen(img.currentSrc || img.src, img.alt, card.querySelector(".project-media"), "Project screenshot",
        title ? title.textContent : "", e);
    });
  });
});

/**
 * "See all N projects" lists every card of the row in the sheet, grouped
 * by company as SCG is (data-company, else the client after ", " in the
 * title), the card's own drawing in a round well. Built from the cards, so the list can never disagree with
 * the row. A row opens its project in the same sheet; Back returns here.
 */
document.addEventListener("DOMContentLoaded", function () {
  var btn = document.querySelector("[data-proj-all]");
  var inner = document.querySelector(".experience-sheet-content");
  if (!btn || !inner || !window._expLightboxNest) return;
  var cards = Array.prototype.slice.call(document.querySelectorAll("#scroller > .rf-cards-scroller-item"));
  document.querySelectorAll(".js-project-count").forEach(function (count) { count.textContent = cards.length; });
  var esc = function (t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML.replace(/"/g, "&quot;"); };
  var at = 0, from = null;
  function list() {
    var groups = {}, order = [], logos = {};
    cards.forEach(function (c, i) {
      var tag = c.querySelector(".project-eyebrow").textContent, cut = tag.indexOf(" · ");
      var icon = c.querySelector(".project-card-icon svg"), img = c.querySelector(".project-media img");
      // grouped by company, as SCG is: "Vehicle sales CRM, Inchcape Thailand"
      // sits under "Inchcape Thailand"; work with no client in its title
      // names its company (Protollcall R&D, the university) in data-company
      var t = c.querySelector("h3").textContent, k = t.indexOf(", ");
      var own = c.getAttribute("data-company"), g = own || (k > 0 ? t.slice(k + 2) : "Other projects");
      var kind = own ? tag : (cut > 0 ? tag.slice(cut + 3) : tag);
      // "...research" needs no "Research ·" in front of what it is
      if (own && cut > 0 && t.toLowerCase().indexOf(tag.slice(0, cut).toLowerCase()) >= 0) kind = tag.slice(cut + 3);
      if (g.indexOf(kind) >= 0) kind = "";   // "S.B.L. Leasing" needs no "Leasing"
      if (!groups[g]) { groups[g] = []; order.push(g); }
      // the company's logo, from whichever of its cards names one; each file
      // is drawn at 3x its display size, and srcset alone (no 1x src) makes
      // every screen show it at that size; data-logo-size holds that size so
      // the heading keeps the logo's room before the file arrives
      if (!logos[g] && c.getAttribute("data-logo")) logos[g] = [c.getAttribute("data-logo"), (c.getAttribute("data-logo-size") || "").split("x")];
      groups[g].push('<li><button type="button" class="proj-row" data-i="' + i + '" aria-describedby="pg' + order.indexOf(g) + '"><span class="proj-well" aria-hidden="true">' +
        (icon ? icon.outerHTML : '<img src="' + esc(img.getAttribute("src")) + '" alt="">') +
        '</span><span class="proj-text"><span class="proj-name">' + nwHtml(k > 0 ? t.slice(0, k) : t) + "</span>" +
        (kind ? ' <span class="proj-kind"><span class="nowrap">' + esc(kind) + "</span></span>" : "") +
        '</span><span class="icon-chevron" aria-hidden="true"></span></button></li>');
    });
    return '<div class="experience-sheet-header"><h2 class="experience-sheet-headline">All projects</h2><div class="experience-sheet-company">' +
      cards.length + " projects</div></div>" + order.map(function (g, j) {
        return '<div class="proj-group"><h3 id="pg' + j + '"><span>' + nwHtml(g) + '</span>' +
          (logos[g] ? '<img class="proj-logo" srcset="' + esc(logos[g][0]) + ' 3x" width="' + esc(logos[g][1][0] || "") +
            '" height="' + esc(logos[g][1][1] || "") + '" alt="" loading="lazy" decoding="async">' : '') + '</h3><ul class="proj-rows">' + groups[g].join("") + "</ul></div>";
      }).join("");
  }
  // the list is one Tab stop; Up and Down walk it, across the companies
  var settleRows = rovingFocus(inner, ".proj-row", "list");
  // the row last opened stays marked, so the way back shows where you were
  function mark(row) {
    inner.querySelectorAll(".proj-row.is-selected").forEach(function (r) { if (r !== row) r.classList.remove("is-selected"); });
    if (row) row.classList.add("is-selected");
  }
  function showList() {
    window._expLightboxOpen(list(), btn);
    inner.scrollTop = at;
    var row = from && inner.querySelector('.proj-row[data-i="' + from + '"]');
    settleRows(row);
    mark(row);
    if (row) row.focus({ preventScroll: true });
  }
  btn.addEventListener("click", function () { at = 0; from = null; showList(); });
  inner.addEventListener("click", function (e) {
    var row = e.target.closest(".proj-row");
    if (!row) return;
    var c = cards[+row.dataset.i];
    // a screenshot card: one modal at a time. The list closes, the picture
    // opens once the list's history step has landed, and closing the
    // picture (X, Escape, backdrop or Back) brings the list back where it was
    if (!c.dataset.openExp) {
      at = inner.scrollTop;
      from = row.dataset.i;
      var img = c.querySelector(".project-media img"), h = c.querySelector("h3");
      window._expLightboxClose();
      overlayHistory.afterSettle(function () {
        // in a task of its own, not inside the animation frame that ran this:
        // the viewer's fade starts on the next frame, so opening it here
        // would paint one frame of the picture at full strength first
        setTimeout(function () {
          window._certLightboxOpen(img.currentSrc || img.src, img.alt, c.querySelector(".project-media"), "Project screenshot",
            h ? h.textContent : "", e, showList);
        }, 0);
      });
      return;
    }
    at = inner.scrollTop;
    from = row.dataset.i;
    window._expLightboxNest(document.getElementById("exp-" + c.dataset.openExp).innerHTML, row, c.dataset.client, showList);
  });
});

// Certificate grid: the DOM is built immediately so the page has its
// final length from the start (deferring it made the page grow ~4000px
// mid-scroll — the scrollbar jumped). Only the IMAGES stay lazy.
document.addEventListener("DOMContentLoaded", function () {
  const imagesList = document.getElementById("certificate-grid");
  if (!imagesList) return;

  // There is no img-24: it was a second scan of img-21 (the same Computer
  // Repair Service certificate, No 10, 16 June 2017) and was taken out.
  // The other files keep their names, so a cached copy never shows under
  // another certificate's title; from the 24th tile on, the grid draws the
  // next file up.
  const certFile = (i) => (i < 24 ? i : i + 1);

  // Each certificate's own pixel size, in grid order. The grid shows a small
  // copy (assets/img/certificate/thumb, 840px at most): the originals run to
  // 9333x6600, and decoding those for a 360px tile made the grid stutter.
  // The viewer opens on the small copy at the original's size, then trades up.
  const CERT_SIZES = ("1700x2200 1656x2339 2480x3509 2480x3509 2338x1654 1754x1241 4096x2628 4096x2900 " +
    "4096x2628 4096x2628 4096x2900 1611x1049 9333x6600 9333x6600 3509x2480 1754x1235 1754x1235 1619x1170 " +
    "1649x1185 1684x1190 1623x1040 1584x1017 1570x1011 1261x884 1684x1190 9333x6600 9333x6600 " +
    "1684x1200 1200x848 1200x738 3300x2550 2000x1545").split(" ");

  // What each certificate is, as printed on it (data-titles on the grid,
  // in grid order, "|" between them): its name for VoiceOver, for the
  // button that opens it and for the full-screen viewer. A missing entry
  // falls back to its place in the grid.
  const CERT_TITLES = (imagesList.getAttribute("data-titles") || "").split("|");
  const CERT_DIR = new URL("../img/certificate/", document.querySelector('script[src*="main.min.js"]').src).href;

  function buildCerts() {
    if (imagesList.dataset.loaded) return;
    imagesList.dataset.loaded = "1";
    for (let i = 1; i <= 32; i++) {
      const colDiv = document.createElement("div");
      colDiv.classList.add("col-6", "col-md-4", "mb-5");
      const card = document.createElement("div");
      card.classList.add("cert-card");
      // the whole tile is the button that opens the certificate: one Tab
      // stop and one name; the round "+" in its corner is only its picture
      const wrapper = document.createElement("button");
      wrapper.type = "button";
      wrapper.classList.add("cert-img");
      const imgElement = document.createElement("img");
      const src = CERT_DIR + `img-${certFile(i)}.avif`;
      const title = CERT_TITLES[i - 1] || "";
      const alt = title || siteText("Certificate " + i + " of 32", "ใบรับรอง " + i + " จาก 32");
      // a certificate printed in Thai is named in Thai, and read with a Thai voice
      const thai = /[\u0E00-\u0E7F]/.test(title);
      if (thai) wrapper.lang = "th";
      wrapper.setAttribute("aria-label", title ? (thai ? "ดูใบรับรอง " : siteText("View certificate: ", "ดูใบรับรอง ")) + title :
        siteText("View certificate " + i + " of 32, full screen", "ดูใบรับรอง " + i + " จาก 32 แบบเต็มจอ"));
      const size = (CERT_SIZES[i - 1] || "").split("x");
      imgElement.src = CERT_DIR + `thumb/img-${certFile(i)}.avif`;
      if (size.length === 2) {
        imgElement.width = size[0];
        imgElement.height = size[1];
        imgElement.setAttribute("data-full-w", size[0]);
        imgElement.setAttribute("data-full-h", size[1]);
      }
      imgElement.className = "img-fluid";
      imgElement.alt = alt;
      imgElement.loading = "lazy";
      imgElement.draggable = false;
      const expandMark = document.createElement("span");
      expandMark.className = "cert-expand-btn";
      expandMark.setAttribute("aria-hidden", "true");
      expandMark.textContent = "+";
      // a click anywhere on the tile, or Enter / Space on its button
      card.addEventListener("click", function () {
        // the viewer is named after the certificate it shows
        window._certLightboxOpen(src, alt, card, title ? siteText("Certificate: ", "ใบรับรอง: ") + title : siteText("Certificate preview", "ดูใบรับรอง"));
      });
      wrapper.appendChild(imgElement);
      wrapper.appendChild(expandMark);
      card.appendChild(wrapper);
      colDiv.appendChild(card);
      imagesList.appendChild(colDiv);
    }
  }

  buildCerts();
  // the grid is one Tab stop; the arrow keys walk it
  rovingFocus(imagesList, "button.cert-img", "grid");
});


/**
 * CardScroller — reusable horizontal card-scroller component.
 *
 * Markup contract (copy-paste into any section, no extra JS needed):
 *
 *   <div class="rf-cards-scroller">
 *     <div class="rf-cards-scroller-overflow" data-card-scroller>
 *       <div class="rf-cards-scroller-item">…card…</div>
 *       …
 *     </div>
 *     <div class="paddlenav">
 *       <button class="paddlenav-arrow" data-scroller-prev>…</button>
 *       <button class="paddlenav-arrow" data-scroller-next>…</button>
 *     </div>
 *   </div>
 *
 * Every [data-card-scroller] initializes itself on DOMContentLoaded:
 * arrow paging, arrow disabled-state sync, and the mobile swipe-hint
 * loop. Arrows are resolved from [data-scroller-prev]/[data-scroller-next]
 * inside the same <section> (or passed via options). Optional
 * data-scroller-step="480" overrides the paging distance.
 * The instance is exposed on el._cardScroller as { update, reset }.
 */
function createCardScroller(scroller, options) {
  var opts = options || {};
  var root = scroller.closest('section') || document;
  var prevBtn = opts.prev || root.querySelector('[data-scroller-prev]');
  var nextBtn = opts.next || root.querySelector('[data-scroller-next]');
  var step = parseInt(scroller.getAttribute('data-scroller-step'), 10) || opts.step || 400;

  function update() {
    if (!prevBtn || !nextBtn) return;
    var had = document.activeElement;
    var left = scroller.scrollLeft;
    var max = scroller.scrollWidth - scroller.clientWidth;
    prevBtn.disabled = left <= 0;
    prevBtn.classList.toggle('disabled', left <= 0);
    nextBtn.disabled = left >= max - 1;
    nextBtn.classList.toggle('disabled', left >= max - 1);
    // a paddle that turns off at the end of the row while it has keyboard
    // focus hands focus to the other paddle instead of dropping it
    if (had === nextBtn && nextBtn.disabled && !prevBtn.disabled) prevBtn.focus({ preventScroll: true });
    else if (had === prevBtn && prevBtn.disabled && !nextBtn.disabled) nextBtn.focus({ preventScroll: true });
  }

  // Paging, the way apple.com's gallery paddles move: a whole page of
  // cards at a time, landing with the next card exactly on the column
  // edge, on an eased glide we draw ourselves. Native smooth scrolling was
  // uneven across browsers (Safari jumps an overflow:hidden row outright)
  // and a fixed 400px step left the row resting mid-card.
  var reduceMotion = window.__still === true;
  var glide = null;

  function stops() {
    // where the row must rest for each visible card to sit on the column edge
    var items = Array.prototype.filter.call(scroller.children, function (el) {
      return el.offsetParent !== null;
    });
    if (!items.length) return null;
    var first = items[0].offsetLeft;
    return items.map(function (el) { return el.offsetLeft - first; });
  }

  function pageTarget(dir) {
    var max = scroller.scrollWidth - scroller.clientWidth;
    var s = stops();
    if (!s || s.length < 2) return Math.max(0, Math.min(max, scroller.scrollLeft + dir * step));
    // aim from where an unfinished glide is heading, so quick taps add up
    var at = glide ? glide.to : scroller.scrollLeft;
    var pitch = s[1] - s[0];
    var column = scroller.clientWidth - (parseFloat(getComputedStyle(scroller).paddingLeft) || 0);
    var perPage = Math.max(1, Math.floor((column + 1) / pitch));
    var current = 0;
    for (var i = 0; i < s.length; i++) if (s[i] <= at + 2) current = i;
    var next = Math.max(0, Math.min(s.length - 1, current + dir * perPage));
    // stepping back from a resting point between stops lands on the stop just passed
    if (dir < 0 && at > s[current] + 2) next = Math.max(0, current - perPage + 1);
    return Math.max(0, Math.min(max, s[next]));
  }

  function glideTo(to) {
    if (glide) cancelAnimationFrame(glide.raf);
    var from = scroller.scrollLeft;
    var dist = to - from;
    if (Math.abs(dist) < 1) { glide = null; return; }
    // (this glide runs under Reduce Motion too: the owner wants the row to
    // slide, not jump, when a paddle is pressed; it is a short, level move
    // the visitor asked for)
    // a longer trip takes a little longer, as a thrown object would
    var dur = Math.min(900, 520 + Math.abs(dist) * 0.18);
    var t0 = performance.now();
    var g = glide = { to: to, raf: 0 };
    function frame(now) {
      if (glide !== g) return; // cancelled or replaced by a newer glide
      var p = Math.min(1, (now - t0) / dur);
      // ease-in-out: leaves gently, travels, settles without a bump
      var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      scroller.scrollLeft = from + dist * e;
      if (p < 1) g.raf = requestAnimationFrame(frame);
      else { glide = null; update(); }
    }
    g.raf = requestAnimationFrame(frame);
  }

  // a finger on the row takes over from any glide in progress
  scroller.addEventListener('touchstart', function () {
    if (glide) { cancelAnimationFrame(glide.raf); glide = null; }
  }, { passive: true });

  if (prevBtn) {
    prevBtn.addEventListener('click', function () { glideTo(pageTarget(-1)); });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', function () { glideTo(pageTarget(1)); });
  }
  scroller.addEventListener('scroll', update, { passive: true });
  // Tab into a card: bring the whole card onto the column, not just its "+"
  scroller.addEventListener('focusin', function (e) {
    var it = e.target.closest('.rf-cards-scroller-item');
    if (!it || !e.target.matches(':focus-visible')) return;
    requestAnimationFrame(function () {
      var pad = parseFloat(getComputedStyle(scroller).paddingLeft) || 0;
      var r = it.getBoundingClientRect(), box = scroller.getBoundingClientRect();
      if (r.left < box.left + pad - 1 || r.right > box.right - pad + 1) {
        scroller.scrollLeft = it.offsetLeft - scroller.firstElementChild.offsetLeft;
      }
      it.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  });
  window.addEventListener('load', update); // re-sync once images have sized the row
  update();
  setTimeout(update, 500);

  // Mobile: nudge the row left-and-back to hint that it scrolls
  // horizontally: once when the row first enters the viewport, and once
  // more 6 s later only if the row is still untouched. The visitor's own
  // scroll (finger, wheel, paddle or keyboard) ends the hint for good.
  if (window.innerWidth <= 1024 && !reduceMotion) {
    var hintDistance = 80;
    var duration = 250;
    var userScrolling = false;
    var isAnimating = false;
    var hintInterval = null;
    var hintsOver = false;   // the visitor has used the row
    var hintsLeft = 2;

    var easeInOut = function (t) {
      return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    };
    // Where the nudge under way set out from, and the glide that takes the
    // row home when a finger only passed over it (see release below).
    var nudgeFrom = 0, settleRaf = 0, resume = null;
    // The last write of a nudge fires its scroll event on the next frame.
    // That event is still the nudge's, so the flag drops a frame later:
    // read as the visitor's, it now and then paused the nudging for 13s.
    var endNudge = function () {
      requestAnimationFrame(function () { isAnimating = false; });
    };
    var stopSettle = function () {
      if (!settleRaf) return;
      cancelAnimationFrame(settleRaf);
      settleRaf = 0;
      isAnimating = false;
    };

    var runHint = function () {
      if (hintsOver || hintsLeft <= 0 || userScrolling || isAnimating) return;
      hintsLeft--;
      var maxScrollLeft = scroller.scrollWidth - scroller.clientWidth;
      var atRightEnd = scroller.scrollLeft >= maxScrollLeft - 1;
      var dir = atRightEnd ? -1 : 1;
      isAnimating = true;
      var baseScroll = scroller.scrollLeft;
      nudgeFrom = baseScroll;
      var fwdStart = performance.now();
      function forward(ts) {
        if (userScrolling) { isAnimating = false; return; }
        var p = Math.min((ts - fwdStart) / duration, 1);
        scroller.scrollLeft = baseScroll + dir * hintDistance * easeInOut(p);
        if (p < 1) { requestAnimationFrame(forward); return; }
        var bkStart = performance.now();
        function back(ts2) {
          if (userScrolling) { isAnimating = false; return; }
          var p2 = Math.min((ts2 - bkStart) / duration, 1);
          scroller.scrollLeft = baseScroll + dir * hintDistance * (1 - easeInOut(p2));
          if (p2 < 1) { requestAnimationFrame(back); return; }
          endNudge();
        }
        requestAnimationFrame(back);
      }
      requestAnimationFrame(forward);
    };

    var rowVisible = false;
    var startHintLoop = function () {
      clearTimeout(hintInterval);
      hintInterval = null;
      // off screen nobody sees the nudge: the second one waits until the row is back
      if (rowVisible && !hintsOver && hintsLeft > 0) {
        hintInterval = setTimeout(function () { hintInterval = null; runHint(); }, 6000);
      }
    };

    var onUserScroll = function (e) {
      // The nudge's own scroll events are not the visitor's. A finger or a
      // wheel always is: it takes the row even while a nudge is under way,
      // and the nudge stops where it is on its next frame (it used to run on
      // and slide the row back under the finger).
      if (isAnimating && (!e || e.type === 'scroll')) return;
      // the visitor has scrolled the row: no more hints for this visit
      hintsOver = true;
      userScrolling = true;
      clearTimeout(hintInterval);
      hintInterval = null;
    };

    scroller.addEventListener('touchstart', function (e) {
      stopSettle();
      // a finger landing mid-nudge: remember where the nudge set out from
      resume = isAnimating ? { to: nudgeFrom, left: scroller.scrollLeft } : null;
      onUserScroll(e);
    }, { passive: true });
    // If that finger never moved the row (it was scrolling the page up or
    // down), the row is not left part way: it finishes the nudge's way home.
    var release = function () {
      var r = resume;
      resume = null;
      if (!r || Math.abs(scroller.scrollLeft - r.left) > 2) return;
      var from = scroller.scrollLeft, t0 = performance.now();
      isAnimating = true;
      settleRaf = requestAnimationFrame(function step(ts) {
        var p = Math.max(0, Math.min((ts - t0) / duration, 1));
        scroller.scrollLeft = from + (r.to - from) * easeInOut(p);
        if (p < 1) { settleRaf = requestAnimationFrame(step); return; }
        settleRaf = 0;
        endNudge();
      });
    };
    scroller.addEventListener('touchend', release, { passive: true });
    scroller.addEventListener('touchcancel', release, { passive: true });
    // a wheel counts when it moves the row sideways; one that scrolls the page
    // up or down with the pointer over the row leaves the nudge to finish
    scroller.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) { stopSettle(); onUserScroll(e); }
    }, { passive: true });
    scroller.addEventListener('scroll', onUserScroll, { passive: true });
    // a keyboard user moving through the row stops the hint at once
    scroller.addEventListener('focusin', function () { stopSettle(); isAnimating = false; onUserScroll(); });

    var hintStarted = false;
    var firstCall = true;
    var hintObs = new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1];
      rowVisible = e.isIntersecting;
      // the first hint still waits for 30% of the row, as it always has
      var started = !hintStarted && rowVisible && (firstCall || e.intersectionRatio >= 0.3);
      firstCall = false;
      if (!rowVisible) {
        clearTimeout(hintInterval);
        hintInterval = null;
      } else if (started) {
        hintStarted = true;
        runHint();
        startHintLoop();
      } else if (hintStarted && !userScrolling && !hintInterval) {
        startHintLoop();
      }
    }, { threshold: [0, 0.3] });
    hintObs.observe(scroller);
  }

  var api = {
    update: update,
    // jump back to the start and re-sync the arrows (e.g. after filtering)
    reset: function () {
      if (glide) { cancelAnimationFrame(glide.raf); glide = null; }
      scroller.scrollLeft = 0;
      setTimeout(update, 100);
    }
  };
  scroller._cardScroller = api;
  return api;
}

// Auto-init every card scroller on the page (the rows sit far below the
// hero, so they are set up once it has painted)
document.addEventListener('DOMContentLoaded', function () {
  afterPaint(function () {
    document.querySelectorAll('[data-card-scroller]').forEach(function (el) {
      createCardScroller(el);
    });
    // the project row is one Tab stop; the arrow keys walk its cards
    var row = document.getElementById('scroller');
    if (row) rovingFocus(row, '.card-more-button', 'row');
  });
});




/**
 * CardFilter — companion component to CardScroller.
 *
 * A .skills-filter chip group filters the scroller cards inside ITS
 * OWN <section> only (chips carry data-filter, cards carry data-tech,
 * "all" shows everything) and rewinds that section's scroller. Drop the
 * group into any section with a card scroller and it just works — no
 * ids, no extra JS.
 */
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.skills-filter').forEach(function (group) {
    var root = group.closest('section') || document;
    var btns = group.querySelectorAll('.skills-filter-button');
    var items = root.querySelectorAll('.rf-cards-scroller-item');
    var scroller = root.querySelector('[data-card-scroller]');
    if (!btns.length || !items.length) return;

    // the selected chip is said, not only shown in colour
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.classList.contains('active'))); });
    // and VoiceOver hears what the filter left on screen
    var status = document.createElement('p');
    status.className = 'visuallyhidden';
    status.setAttribute('role', 'status');
    group.parentNode.insertBefore(status, group.nextSibling);
    btns.forEach(function (b) {
      var count = b.querySelector('.skills-filter-count');
      if (!count) return;
      var filter = b.getAttribute('data-filter');
      count.textContent = filter === 'all' ? items.length : Array.prototype.filter.call(items, function (item) {
        return (item.getAttribute('data-tech') || '').split(/\s+/).indexOf(filter) !== -1;
      }).length;
    });
    var noun = root.id === 'skill' ? siteText(['skill', 'skills'], ['ทักษะ', 'ทักษะ']) : siteText(['project', 'projects'], ['ผลงาน', 'ผลงาน']);
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        btns.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        var filter = btn.getAttribute('data-filter');
        // the cards the filter shows fade in, so the change can be followed;
        // opacity only, so it never fights the scroll reveal's transform
        var fade = window.__still !== true;
        items.forEach(function (item) {
          // data-tech may hold several space-separated categories
          var tags = (item.getAttribute('data-tech') || '').split(/\s+/);
          var show = filter === 'all' || tags.indexOf(filter) !== -1;
          item.style.display = show ? '' : 'none';
          if (show && fade && item.animate) {
            item.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.25,.1,.25,1)' });
          }
        });
        var shown = Array.prototype.filter.call(items, function (it) { return it.style.display !== 'none'; }).length;
        status.textContent = siteText('Showing ', 'แสดง ') + shown + ' ' + noun[shown === 1 ? 0 : 1] +
          (filter === 'all' ? '' : ': ' + [].filter.call(btn.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); })[0].nodeValue.trim());
        if (scroller && scroller._cardScroller) scroller._cardScroller.reset();
      });
    });
  });
});

// iOS Safari applies :active only where a touch listener exists: one on the
// document gives every control its press state, not just the two scrollers
document.addEventListener('touchstart', function () {}, { passive: true });

// Hero animation now handled by CSS (@keyframes heroFadeIn) — no GSAP needed

var currentYear = new Date().getFullYear();
document.getElementById('current-year').textContent = currentYear;

// Scroll hint: nudge project cards on mobile to hint horizontal scroll
// (the row is far below the fold: it waits for the next paint after load)
window.addEventListener('load', function () { afterPaint(scrollHint); });
function scrollHint() {
  if (window.innerWidth > 1024) return;
  var scroller = document.getElementById('scroller');
  if (!scroller) return;
  scroller.classList.add('scroll-hint');
  scroller.addEventListener('animationend', function() {
    scroller.classList.remove('scroll-hint');
  }, { once: true });
}


// Experience expand/collapse
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.exp-body').forEach(function (body) {
    var btn = body.nextElementSibling;
    if (!btn || !btn.classList.contains('experience-toggle')) return;
    // If content fits within max-height, remove restriction and hide button
    if (body.scrollHeight <= 105) {
      body.style.maxHeight = 'none';
      body.style.maskImage = 'none';
      body.style.webkitMaskImage = 'none';
      btn.hidden = true;
      return;
    }
    btn.addEventListener('click', function () {
      var open = body.classList.toggle('open');
      btn.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('.exp-lbl').textContent = open ? 'See less' : 'See more';
    });
  });

  // Hint animation: bounce chevron when card first enters viewport
  if ('IntersectionObserver' in window) {
    var hintObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var btn = entry.target.querySelector('.experience-toggle:not([hidden])');
        if (btn && !btn.classList.contains('open')) {
          btn.classList.add('hint');
          btn.addEventListener('animationend', function () {
            btn.classList.remove('hint');
          }, { once: true });
        }
        hintObs.unobserve(entry.target);
      });
    }, { threshold: 0.5 });
    document.querySelectorAll('#experience .tile').forEach(function (box) {
      hintObs.observe(box);
    });
  }
});

// Dynamic duration for Protollcall (current employer)
(function () {
  var el = document.getElementById('protollcall-duration');
  if (!el) return;
  var start = new Date(2024, 5, 1); // June 2024 (month is 0-indexed)
  var now = new Date();
  var years = now.getFullYear() - start.getFullYear();
  // v2.113.1: counted as LinkedIn and the SCG card count, the first and the
  // current month both included (June 2024 to December 2026: 2 years 7 months)
  var months = now.getMonth() - start.getMonth() + 1;
  if (months < 0) { years--; months += 12; }
  if (months >= 12) { years++; months -= 12; }
  var parts = [];
  if (years > 0) parts.push(years + siteText(years === 1 ? ' year' : ' years', ' ปี'));
  if (months > 0) parts.push(months + siteText(months === 1 ? ' month' : ' months', ' เดือน'));
  el.textContent = parts.join(' ') || siteText('1 month', '1 เดือน');
  // v2.114.6: the current role's length, from December 2026, both months counted
  var role = document.getElementById('protollcall-role-duration');
  if (role) {
    var rm = (now.getFullYear() - 2026) * 12 + now.getMonth() - 11 + 1;
    if (rm < 1) rm = 1;
    var ry = Math.floor(rm / 12); rm = rm % 12;
    var rp = [];
    if (ry > 0) rp.push(ry + siteText(ry === 1 ? '\u00a0year' : '\u00a0years', '\u00a0ปี'));
    if (rm > 0) rp.push(rm + siteText(rm === 1 ? '\u00a0month' : '\u00a0months', '\u00a0เดือน'));
    role.textContent = rp.join(' ');
  }
})();


/**
 * Hero motion — copy scroll drift/fade + scroll reveals
 * All transform/opacity, rAF-throttled, gated on motion preference.
 */
(function () {
  var reduce = window.__still === true;

  // (hero copy scroll-parallax removed — the page scrolls rigidly, so
  // nothing in the hero ever moves relative to anything else on scroll)

  // Freeze the hero's height. In-app browsers (Facebook/LINE) resize
  // the viewport on every toolbar collapse; a vh/svh-sized hero then
  // stretches and shrinks mid-scroll, shoving every section below it
  // up and down. Measure once, pin in px; re-measure only on a real
  // layout change (width change / rotation / drastic height change).
  var heroLock = document.getElementById('hero');
  if (heroLock) {
    var lockW = 0, lockH = 0;
    var lockHero = function () {
      var w = window.innerWidth;
      heroLock.style.height = '';
      heroLock.style.minHeight = '';
      var h = heroLock.getBoundingClientRect().height;
      if (h > 100) {
        lockW = w;
        lockH = h;
        heroLock.style.height = h + 'px';
        heroLock.style.minHeight = h + 'px';
      }
    };
    var maybeRelock = function () {
      // Relock ONLY on width changes (a real rotation always changes the
      // width). Height-only changes are toolbar churn — the exact thing
      // the pin exists to absorb — and transient innerHeight readings
      // during resizes have re-pinned the hero at the churned height.
      var w = window.innerWidth;
      if (!lockH || Math.abs(w - lockW) > 1) lockHero();
    };
    // pinned to the height it already has, so it can wait for the first paint
    afterPaint(function () { if (!lockH) lockHero(); });
    // Decide only once the viewport has SETTLED: mid-resize, innerWidth
    // and layout can read transient values that slip past the width
    // guard and re-pin the hero at a churned height. Debouncing means
    // transient readings are never sampled — a real rotation relocks
    // ~150ms after the storm ends, toolbar churn ends with the same
    // width and never relocks at all. (No orientationchange listener:
    // engines fire it on ANY viewport resize.)
    var relockTimer = null;
    window.addEventListener('resize', function () {
      if (relockTimer) clearTimeout(relockTimer);
      relockTimer = setTimeout(maybeRelock, 150);
    }, { passive: true });
  }

  // ---- Scroll reveals, Apple's way (measured on apple.com/environment) ----
  // Once, not scrubbed: when an element's top reaches 85% of the window it
  // gets .is-visible, and CSS fades it in over 0.9s while it rises 30px
  // over 0.7s on Apple's curve; the cards of a row follow 0.15s apart.
  // Scrolling back up leaves it shown. (Positions are read every frame and
  // on a 250ms timer, so in-app webviews that deliver scroll events
  // erratically still reveal everything.)
  if (!reduce) {
    var GROUPS = [
      { sel: '.section-header' },
      { sel: '#resume .tile' },
      { sel: '#experience .tile' },
      { sel: '#skill .boxWhyScg' },
      { sel: '#portfolio .rf-cards-scroller-item', stagger: true },
      { sel: '#certificate-grid .cert-card', stagger: true, mod: 2 },
      { sel: '.section-closing .closing-content' }
    ];
    var items = null;
    // Everything armed here starts below the fold, so the arming waits for
    // the first paint; all positions are read before any class is written,
    // so the page is laid out once, not once per element.
    var lists = GROUPS.map(function (g) { return document.querySelectorAll(g.sel); });
    afterPaint(function () {
      var found = [];
      var limit = window.innerHeight * 0.92;
      GROUPS.forEach(function (g, gi) {
        var els = lists[gi];
        for (var i = 0; i < els.length; i++) {
          if (els[i].getBoundingClientRect().top < limit) continue; // in view at load — leave as-is
          var step = g.stagger ? (g.mod ? i % g.mod : Math.min(i, 4)) : 0;
          found.push({ el: els[i], done: false, delay: step * 0.15 });
        }
      });
      found.forEach(function (it) { it.el.classList.add('js-reveal'); });
      items = found;
      if (items.length) setInterval(function () { scrubFrame(true); }, 250);
    });
    var seen = { top: -1, vh: -1, len: -1 };
    function scrubFrame(force) {
      if (!items) return; // not armed yet
      var vh = window.innerHeight;
      var se = document.scrollingElement || document.documentElement;
      var top = se.scrollTop, len = se.scrollHeight;
      if (force !== true && top === seen.top && vh === seen.vh && len === seen.len) return;
      seen.top = top; seen.vh = vh; seen.len = len;
      // at the very end of the page nothing can travel further: show the rest
      var atEnd = top + vh >= len - 2;
      var i, tops = [];
      for (i = 0; i < items.length; i++) tops.push(items[i].done ? 0 : items[i].el.getBoundingClientRect().top);
      for (i = 0; i < items.length; i++) {
        var it = items[i];
        if (it.done || !(atEnd || tops[i] < vh * 0.85)) continue;
        it.done = true;
        if (it.delay) it.el.style.setProperty('--reveal-delay', it.delay + 's');
        it.el.classList.add('is-visible');
        // once it has played, the card's own hover transitions come back
        (function (el, ms) { setTimeout(function () { el.classList.add('revealed'); }, ms); })(it.el, (it.delay + 1) * 1000);
      }
    }
    function tick() {
      if (items && items.every(function (it) { return it.done; })) return; // all shown
      scrubFrame();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    // Safety net (started with the arming above): headless/battery-saver
    // browsers can stall rAF while the screen is visually idle; a timer keeps
    // settle-correctness independent of frame delivery (styles are only
    // written when progress changes).
  }
})();

/**
 * Back-to-top — appears past the first viewport.
 */
(function () {
  var toTop = document.getElementById('back-to-top');
  if (!toTop) return;
  var reduce = window.__still === true;

  // On a touch screen the button floats over what people tap (certificates,
  // FAQ rows), so there it shows only while they scroll back up
  var touch = window.matchMedia && window.matchMedia('(hover: none)').matches;
  // (lastY is taken by the first update, after the first paint: reading the
  // scroll position here would lay out the whole page mid-script)
  var lastY = 0, upFrom = null;
  var ticking = false;
  // ...and there it leaves again two seconds after the scrolling stops: it
  // sits in the column of every round control (the row paddles, the "+" of a
  // card or a question), and left over them it takes their taps. The count
  // starts again with every scroll update, so momentum keeps it up.
  var leaveT = 0, held = false;
  function leave() {
    leaveT = 0;
    if (held) return; // a finger is on it: the release starts the count again
    upFrom = null;    // only a new upward scroll brings it back, no resize
    toTop.classList.remove('visible');
  }
  function count(on) {
    clearTimeout(leaveT);
    leaveT = on ? setTimeout(leave, 2000) : 0;
  }
  // A turned phone moves the page with no finger on it: the text reflows,
  // then the hero is pinned again 150ms after the last resize. For a second
  // after the layout width changes, that movement is nobody scrolling up.
  var wide = 0, turned = 0;
  // It never sits on another round control: the row paddles, a card's "+",
  // a "Read more", a certificate's expand button or a question. Its box,
  // grown by 8px so the two read as separate, is probed at the four corners,
  // the centre and the middle of each side (30px apart, so nothing 30px or
  // larger slips between two probes); while one is under it, it steps aside.
  var CONTROLS = '.paddlenav-arrow, .card-more-button, .experience-card-cta, .cert-expand-btn, #services .faq summary, .dotnav-item, .play-pause-button, .gallery-more';
  function overControl() {
    // offsetLeft/Top give the fixed box without its hidden-state nudge
    var l = toTop.offsetLeft - 8, t = toTop.offsetTop - 8;
    var r = l + toTop.offsetWidth + 16, b = t + toTop.offsetHeight + 16;
    var vw = document.documentElement.clientWidth - 1, vh = window.innerHeight - 1;
    var xs = [l, (l + r) / 2, r], ys = [t, (t + b) / 2, b];
    for (var i = 0; i < 9; i++) {
      var x = Math.max(0, Math.min(vw, xs[i % 3])), yy = Math.max(0, Math.min(vh, ys[(i / 3) | 0]));
      var under = document.elementsFromPoint(x, yy);
      for (var j = 0; j < under.length; j++) {
        if (under[j] !== toTop && under[j].matches && under[j].matches(CONTROLS)) return true;
      }
    }
    return false;
  }
  function update() {
    ticking = false;
    var y = window.scrollY || 0;
    var show = y > window.innerHeight * 0.9;
    if (touch) {
      var w = document.documentElement.clientWidth, now = performance.now();
      if (wide && w !== wide) turned = now;
      wide = w;
      if (turned && now - turned < 1000) {
        // one already showing keeps its place; nothing new comes out
        upFrom = toTop.classList.contains('visible') ? upFrom + y - lastY : null;
      }
      else if (y < lastY - 2) { if (upFrom === null) upFrom = lastY; }
      else if (y > lastY + 2) upFrom = null;
      show = show && upFrom !== null && upFrom - y > 30;
    }
    // on every device: hidden while a control is under it, back once clear
    if (show && overControl()) show = false;
    if (touch) count(show);
    lastY = y;
    toTop.classList.toggle('visible', show);
    // reading progress on the ring: how close the end of the page is
    var room = document.documentElement.scrollHeight - window.innerHeight;
    toTop.style.setProperty('--p', room > 0 ? Math.min(1, y / room).toFixed(4) : '0');
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  afterPaint(update); // hidden at the top of the page; measured once painted

  if (touch) {
    // it never leaves from under a finger (a keyboard or switch user's focus
    // keeps it in sight through the :focus-visible rule in the stylesheet)
    toTop.addEventListener('pointerdown', function () { held = true; }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(function (type) {
      window.addEventListener(type, function () {
        if (!held) return;
        held = false;
        if (toTop.classList.contains('visible')) count(true);
      }, { passive: true });
    });
    // a tablet with a trackpad or mouse: moving the pointer to the button's
    // corner brings it back, the way scrolling up does for a finger
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || toTop.classList.contains('visible')) return;
      if ((window.scrollY || 0) <= window.innerHeight * 0.9) return;
      var r = toTop.getBoundingClientRect();
      if (e.clientX >= r.left - 40 && e.clientX <= r.right && e.clientY >= r.top - 40 && e.clientY <= r.bottom) {
        // not over a control either: the pointer is probably heading for it
        if (overControl()) return;
        toTop.classList.add('visible');
        count(true);
      }
    }, { passive: true });
  }

  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // focus goes back to the top too: the next Tab starts at the hero
    var top = document.querySelector('#hero .hero-headline');
    if (top) top.focus({ preventScroll: true });
  });
})();
/**
 * Hero constellation — his multi-agent systems as a living graph.
 * Nodes drift and connect; six labeled nodes (CRM/POS/ASR/TTS/LLM/IVR);
 * the graph ignores the pointer (it is decoration, with nothing to click).
 * Desktop: cluster on the right of the copy. Mobile: below the copy.
 * Pauses off-screen; plays in full under Reduce Motion too (the owner's call).
 */
(function () {
  var canvas = document.getElementById('hero-net');
  if (!canvas || !canvas.getContext) return;
  // the 2D context is created with the first sizing: creating it restyles
  // and lays out the page, which the running script should not wait for
  var ctx = null;
  var labelsHost = document.getElementById('hero-net-labels');
  var hero = document.getElementById('hero');
  // Reduce Motion: the owner wants the hero to play in full for everyone,
  // the opening (wave, line, gears) and the drift alike (v2.80.0). The
  // still-frame path is kept for the tests (window.__still), no visitor.
  var skipOpening = window.__still === true;
  var reduce = window.__still === true;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  var W = 0, H = 0, DPR = 1;
  var CONNECT = 130, MOUSE_DIST = 120;
  var mouse = { x: -9999, y: -9999, active: false };

  function hexToRgb(h) {
    return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) };
  }
  var WARM1 = hexToRgb('#1877F2'), WARM2 = hexToRgb('#5AA7FF'), COOL = hexToRgb('#64748B');
  // the site's own blue, for the opening's line; a soft grey-blue for its gears
  var DEEP = hexToRgb('#1264CE'), MIST = hexToRgb('#7C98BF'), MIST2 = hexToRgb('#5F8FD0');
  // the name's ink peaks at a deeper blue than the nodes' light one, so the
  // lit letters keep 3:1 on white (#5AA7FF is 2.50:1, #2F80E8 is 3.91:1)
  var INK_LIGHT = hexToRgb('#2F80E8');
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) {
    return { r: Math.round(lerp(c1.r, c2.r, t)), g: Math.round(lerp(c1.g, c2.g, t)), b: Math.round(lerp(c1.b, c2.b, t)) };
  }
  function rgba(c, a) { return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')'; }
  // "compact" layout: the graph surrounds a centred copy block. It follows
  // the stylesheet's own breakpoint (the copy is centred at 992px and
  // below). From 993px the copy sits on the left and the graph takes the
  // field to its right; at 993 to 1024px the compact graph used to stay,
  // with two of its labels hidden behind that left-hand copy.
  var compactMq = window.matchMedia ? window.matchMedia('(max-width: 992px)') : null;
  var compact = compactMq ? compactMq.matches : true;
  function isMobile() { return compact; }
  // warm on one side of the cluster blending to cool on the other
  function colorForX(x) {
    var b = frameBounds || bounds();
    var t = Math.max(0, Math.min(1, (x - b.x0) / Math.max(b.x1 - b.x0, 1)));
    return t < 0.5 ? mix(WARM1, WARM2, t / 0.5) : mix(WARM2, COOL, (t - 0.5) / 0.5);
  }
  // the same sweep for the name's ink, through INK_LIGHT instead of WARM2
  function inkColorForX(x) {
    var b = frameBounds || bounds();
    var t = Math.max(0, Math.min(1, (x - b.x0) / Math.max(b.x1 - b.x0, 1)));
    return t < 0.5 ? mix(WARM1, INK_LIGHT, t / 0.5) : mix(INK_LIGHT, COOL, (t - 0.5) / 0.5);
  }

  // bounds() for the frame being drawn (colorForX runs for every link)
  var frameBounds = null;

  var LABELS = ['CRM', 'POS', 'ASR', 'TTS', 'LLM', 'IVR'];
  var nodes = [], labelEls = [];
  var pulses = [], nextPulse = 0.9; // signals travelling along the links
  // The graph is laid out against these frozen dimensions — NOT the live
  // canvas size. In-app browser toolbars change the hero height on every
  // scroll; keying node positions to the live height made the whole
  // cluster breathe with it. Layout dims only re-adopt on a real width
  // change (rotation / window resize) or a drastic height change.
  var layoutW = 0, layoutH = 0;
  // which composition the graph was laid out for: desktop keeps it to the
  // right of the copy, phones put it in the band below
  var layoutMobile = null;
  // eased state for the node-lit name ink
  var nameEl = hero.querySelector('.hero-headline');
  var inkX = 62, inkR = 24, inkG = 119, inkB = 242;
  var inkNode = null, nextInkSwitch = 1.6;
  var inkXWritten = '', inkCWritten = '';
  var lastLabelT = 0; // the labels' own fade clock (drawFrame)
  // At 11px the labels can drift into each other on the narrowest phones
  // (320px). A label never covers another: one that would touch a label
  // already on screen waits, faded out, until it is clear (the first in
  // the list keeps its place when two shown ones meet). Boxes are last
  // frame's; the size is measured once per sizing (resize() clears it).
  function labelBlocked(el, idx, x, y) {
    if (!el._w) return false;
    var shown = (el._lo || 0) > 0, pad = shown ? 2 : 4;
    var x0 = x + 12 - pad, y0 = y - el._h / 2 - pad, x1 = x + 12 + el._w + pad, y1 = y + el._h / 2 + pad;
    for (var q = 0; q < labelEls.length; q++) {
      var o = labelEls[q];
      if (o === el || !o._box || !(o._lo > 0)) continue;
      if (shown && q > idx) continue; // a later label gives way to this one
      var b = o._box;
      if (x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) return true;
    }
    return false;
  }

  // ── The opening, one continuous piece of motion on the six labelled
  // nodes' own spots: a single line draws a sound wave, runs on as a transit
  // line through the stops (IVR, ASR, LLM, TTS, with a branch to CRM and
  // POS), is reeled into gears that grow on those stops (a clockwork of
  // three sizes), and the gears let go into the drifting graph. Times are
  // in seconds on a desktop (7 in all); a compact screen runs the same thing
  // a quarter faster, and one too narrow for readable gears goes from the
  // line straight to the graph. ──
  var T_GEAR = 3.3;
  // The opening plays in its own clock (time - introT0) so it can REPLAY:
  // iOS restores tabs from the back-forward cache without reloading,
  // which used to mean no intro at all on "reopening" the site.
  var introT0 = 0, replayQueued = false;
  // introOff: the opening is over (or was skipped); from fadeT0 the graph
  // fades in where it lives, and from calmT its drift and signals pick up
  var introOff = false, introLive = false, fadeT0 = -9, calmT = -9, drift0 = 1, OP = null;
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) replayQueued = true;
  });
  function endIntro(t) {
    for (var i = 0; i < nodes.length; i++) nodes[i].k = introLive && nodes[i].special ? nodes[i].iv : 0;
    drift0 = introLive ? driftNow : t === -9 ? 1 : 0;
    introOff = true; introLive = false;
    fadeT0 = t === undefined ? lastDrawT : t;
    calmT = lastDrawT;
  }
  // any scroll, tap, click or key goes straight to the graph
  ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (introLive) endIntro(); }, { passive: true });
  });
  var driftNow = 1;
  function sm(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  // distance run by something that eases up to speed 1 over e seconds
  function ramp(x, e) { var u = x / e; return x <= 0 ? 0 : u < 1 ? e * u * u * u * (1 - u / 2) : x - e / 2; }
  function lens(p) {
    var L = [0];
    for (var i = 1; i < p.length; i++) L[i] = L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return L;
  }
  // where a leg of the line turns, as a transit map draws it: a 45-degree
  // run and a straight one (null: the leg is as good as straight already)
  function elbow(a, b, diagFirst) {
    var dx = b[0] - a[0], dy = b[1] - a[1], ax = Math.abs(dx), ay = Math.abs(dy), m = Math.min(ax, ay);
    if (m <= 13 || Math.max(ax, ay) - m <= 13) return null;
    var sx = dx < 0 ? -m : m, sy = dy < 0 ? -m : m;
    return diagFirst ? [a[0] + sx, a[1] + sy] : [b[0] - sx, b[1] - sy];
  }
  // The line through its corners V, drawn by a calm hand onto the end of P
  // (whose last point is V[0]): no corner is left hard. An elbow is rounded
  // as far as its two legs allow, so most of a leg is one long curve; a stop
  // (a corner marked [x, y, 1]) is turned in a small arc that stays under
  // its node. Returns the index in P of each stop and of the end.
  function route(P, V) {
    var at = [], cap = compact ? 64 : 120, sr = compact ? 8 : 11, i, k;
    for (i = 1; i < V.length - 1; i++) {
      var A = V[i - 1], B = V[i], C = V[i + 1];
      var la = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, lb = Math.hypot(C[0] - B[0], C[1] - B[1]) || 1;
      var rr = B[2] ? Math.min(sr, la * 0.48, lb * 0.48) : Math.max(1, Math.min(cap, la - sr, lb - sr)), n = B[2] ? 6 : 18;
      var ex = B[0] + (A[0] - B[0]) * rr / la, ey = B[1] + (A[1] - B[1]) * rr / la;
      var fx = B[0] + (C[0] - B[0]) * rr / lb, fy = B[1] + (C[1] - B[1]) * rr / lb;
      for (k = 0; k <= n; k++) {
        var t = k / n, u = 1 - t;
        P.push([u * u * ex + 2 * u * t * B[0] + t * t * fx, u * u * ey + 2 * u * t * B[1] + t * t * fy]);
        if (B[2] && k === 3) at.push(P.length - 1);
      }
    }
    P.push(V[V.length - 1]);
    at.push(P.length - 1);
    return at;
  }
  // The opening's geometry, built once per layout from the six homes (the
  // one thing every phase shares). null when there is no room for it: the
  // six stand around the copy (a phone on its side), and the graph fades in.
  function opening() {
    var S = [], key = layoutW + layoutH * 3, i, j, k, n, e;
    for (i = 0; i < 6; i++) {
      n = nodes[i];
      S[i] = [n.fx * layoutW, n.fy * layoutH];
      key += S[i][0] * (i + 2) + S[i][1] * (i + 9);
    }
    if (OP && OP.key === key) return OP.ok ? OP : null;
    var o = OP = { key: key, S: S, at: OP ? OP.at : [], ok: false };
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, cy = 0, c = copyRect;
    for (i = 0; i < 6; i++) {
      x0 = Math.min(x0, S[i][0]); x1 = Math.max(x1, S[i][0]);
      y0 = Math.min(y0, S[i][1]); y1 = Math.max(y1, S[i][1]);
      cy += S[i][1] / 6;
    }
    if (c && x0 < c.x1 && x1 > c.x0 && y0 < c.y1 && y1 > c.y0) return null;
    o.ok = true;
    // the line: a stretch of sound wave, a curl into IVR, then the route
    var xl = Math.max(10, x0 - (x1 - x0) * 0.3), xr = S[5][0] - (x1 - x0) * 0.08;
    if (c && cy > c.y0 - 30 && cy < c.y1 + 30) xl = Math.max(xl, c.x1 + 60);
    var P = [], nW = Math.max(2, Math.round((xr - xl) / 1.5));
    for (i = 0; i < nW; i++) P.push([xl + (xr - xl) * i / (nW - 1), cy]);
    o.nW = nW; o.cy = cy; o.A = Math.max(14, Math.min(44, (y1 - y0) * 0.16));
    var ord = o.ord = [5, 2, 4, 3], V = [S[5]], I = S[5];
    for (k = 1; k < 4; k++) {
      e = elbow(S[ord[k - 1]], S[ord[k]], true);
      if (e) V.push(e);
      V.push([S[ord[k]][0], S[ord[k]][1], 1]);
    }
    var dx = V[1][0] - I[0], dy = V[1][1] - I[1], dl = Math.hypot(dx, dy) || 1;
    var cl = Math.hypot(I[0] - xr, I[1] - cy) * 0.75 + 16;
    for (k = 1; k <= 28; k++) { // arrives at IVR already heading down the route
      var t = k / 28, u = 1 - t, b1 = 3 * u * u * t, b2 = 3 * u * t * t;
      P.push([u * u * u * xr + b1 * (xr + cl) + b2 * (I[0] - dx / dl * cl) + t * t * t * I[0],
        (u * u * u + b1) * cy + b2 * (I[1] - dy / dl * cl) + t * t * t * I[1]]);
    }
    var at = [P.length - 1].concat(route(P, V));
    o.P = P; o.L = lens(P);
    o.sS = at.map(function (ix) { return o.L[ix]; });
    o.B = [[S[4]], [S[4]]];
    for (k = 0; k < 2; k++) {
      e = elbow(S[4], S[k]);
      route(o.B[k], e ? [S[4], e, S[k]] : [S[4], S[k]]);
    }
    o.BL = [lens(o.B[0]), lens(o.B[1])];
    // The gears, a clockwork of three sizes (two large, two medium, two
    // small: 1 : 0.72 : 0.5), dealt to the six stops the way that lets them
    // be largest without touching the copy, the edges, the chevron or each
    // other, with unlike sizes side by side. Neighbours that all but touch
    // are then brought into mesh; the rest turn on their own at the same
    // rim speed, so the whole reads as one movement.
    var D = function (p, r) { return Math.hypot(S[p][0] - S[r][0], S[p][1] - S[r][1]); };
    var away = function (p, r) { return r ? Math.hypot(Math.max(r.x0 - p[0], 0, p[0] - r.x1), Math.max(r.y0 - p[1], 0, p[1] - r.y1)) : 1e9; };
    var pitch = compact ? 7.5 : 11, gap = pitch * 0.6 + 5, hi = [], C = [1, 0.72, 0.5], best = 0;
    for (i = 0; i < 6; i++) {
      hi[i] = Math.min(S[i][0] - 6, layoutW - S[i][0] - 6, S[i][1] - 6, layoutH - S[i][1] - 6,
        away(S[i], c) - 16, away(S[i], hintRect) - 14) - pitch * 0.3;
    }
    var fits = function (r, mate) {
      for (var p = 0; p < 6; p++) {
        if (r[p] > hi[p]) return false;
        for (var w = p + 1; w < 6; w++) if (mate[p] !== w && mate[w] !== p && r[p] + r[w] > D(p, w) - gap) return false;
      }
      return true;
    };
    for (var a = 0; a < 729; a++) {
      var m = [], cnt = [0, 0, 0], su = compact ? 70 : 112 * Math.max(1, Math.min(layoutW / 1440, 1.4)), like = 0;
      for (i = 0, k = a; i < 6; i++, k = (k / 3) | 0) { m[i] = k % 3; cnt[m[i]]++; }
      if (cnt[0] !== 2 || cnt[1] !== 2) continue;
      for (i = 0; i < 6; i++) {
        su = Math.min(su, hi[i] / C[m[i]]);
        if (m[i] === m[(i + 1) % 6]) like++;
        for (j = i + 1; j < 6; j++) su = Math.min(su, (D(i, j) - gap) / (C[m[i]] + C[m[j]]));
      }
      var R = m.map(function (x) { return su * C[x]; }), mate = [-1, -1, -1, -1, -1, -1], done = [], pairs = [], nm = 0;
      for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) pairs.push([D(i, j) - R[i] - R[j], i, j]);
      pairs.sort(function (p, w) { return p[0] - w[0]; });
      // (a wheel gives or takes an eighth at most to reach its neighbour,
      // so a large one stays large and a small one small)
      var T = R, near = function (p, v) { return v > T[p] * 0.9 && v < T[p] * 1.12; };
      for (k = 0; k < 15; k++) {
        var pa = pairs[k][1], pb = pairs[k][2], dd = D(pa, pb), mt = mate.slice(), f = dd / (R[pa] + R[pb]), tries, r;
        if (done[pa] && done[pb]) continue;
        if (done[pa]) { j = pa; pa = pb; pb = j; } // pa joins the train pb is in
        tries = done[pb] ? [R[pb]] : [R[pb] * f, R[pb], dd - R[pa]];
        mt[pa] = pb;
        for (j = 0; j < tries.length; j++) {
          r = R.slice(); r[pb] = tries[j]; r[pa] = dd - tries[j];
          if (near(pa, r[pa]) && near(pb, r[pb]) && fits(r, mt)) { R = r; mate = mt; done[pa] = done[pb] = 1; nm++; break; }
        }
      }
      var sc = Math.min.apply(null, R) * (1 + 0.1 * nm) * (1 - 0.05 * like);
      if (sc > best) { best = sc; o.r = R; o.mate = mate; o.cls = m; }
    }
    // too small to read as gears (the narrowest phones): no gear phase
    o.gears = best > 0 && Math.min.apply(null, o.r) >= (compact ? 15 : 20);
    o.tr = o.gears ? 5.2 : T_GEAR + 0.15; // the release
    o.end = o.tr + 1.8;
    cnt = [0, 0, 0];
    o.z = []; o.st = [];
    for (i = 0; o.gears && i < 6; i++) {
      o.z[i] = Math.max(8, Math.round(6.2832 * o.r[i] / pitch));
      o.st[i] = o.cls[i] * 2 + cnt[o.cls[i]]++; // what the wheel looks like inside
    }
    o.t0 = [3.4, 3.5, 3.5, 3.8, 3.65, 3.3]; // each gear grows as the line's tail leaves its stop
    // the plain nodes ride the nearest gear until it lets go (those whose
    // way home would cross the copy just fade in where they live)
    o.cnt = [0, 0, 0, 0, 0, 0];
    for (i = 6; i < nodes.length; i++) {
      n = nodes[i];
      var hx = n.fx * layoutW, hy = n.fy * layoutH, bk = 0, bd = 1e9, d;
      for (j = 0; j < 6; j++) {
        d = Math.hypot(hx - S[j][0], hy - S[j][1]);
        if (d < bd) { bd = d; bk = j; }
      }
      n.g = o.gears && fadeAt((hx + S[bk][0]) / 2, (hy + S[bk][1]) / 2) > 0.6 && fadeAt(hx, hy) > 0.3 ? bk : -1;
      if (n.g >= 0) n.ga = o.cnt[bk]++;
    }
    return o;
  }
  function gearAngle(o, k, psi) {
    var m = o.mate[k];
    if (m < 0) return (k % 2 ? -psi : psi) / o.r[k];
    var al = Math.atan2(o.S[k][1] - o.S[m][1], o.S[k][0] - o.S[m][0]);
    return al + Math.PI + Math.PI / o.z[k] - (gearAngle(o, m, psi) - al) * o.z[m] / o.z[k];
  }
  // where everything is at q seconds in
  function openingStep(q) {
    var o = OP, k, psi = (compact ? 60 : 90) * (ramp(q - T_GEAR, 0.9) - ramp(q - o.tr, 1.4));
    o.th = []; o.b = [];
    for (k = 0; k < 6; k++) {
      o.b[k] = o.gears ? sm((q - o.t0[k]) / 0.8) : 0;
      o.th[k] = o.gears ? gearAngle(o, k, psi) : 0;
    }
    // the pen: the line's head, and the tail that follows it
    var tot = o.L[o.L.length - 1], u = Math.min(q / 2.5, 1);
    o.h = tot * (0.45 * u + 0.55 * sm(u));
    o.tl = q < T_GEAR ? o.sS[0] * sm((q - 1.4) / 1.05) : o.sS[0] + (tot - o.sS[0]) * sm((q - T_GEAR) / 0.7);
    for (k = 0; k < 4; k++) if (!o.at[o.ord[k]] && o.h >= o.sS[k]) o.at[o.ord[k]] = q;
    o.pb = o.at[4] ? sm((q - o.at[4]) / 0.7) : 0;
    if (o.pb > 0.96 && !o.at[0]) o.at[0] = o.at[1] = q;
  }
  // A stretch of a path, s0 to s1 along it, as one soft round-ended stroke.
  // With fz its tail fades out over that length instead of ending (the
  // stroke is drawn whole, then thinned along the tail, so there is no seam).
  var pen = [0, 0, 0, 0];
  function trace(P, L, s0, s1) {
    ctx.beginPath();
    for (var i = 1, on = 0; i < P.length && L[i - 1] <= s1; i++) {
      if (L[i] < s0) continue;
      var a = P[i - 1], b = P[i], sg = L[i] - L[i - 1] || 1;
      var u0 = Math.max(0, (s0 - L[i - 1]) / sg), u1 = Math.min(1, (s1 - L[i - 1]) / sg);
      if (!on) { ctx.moveTo(pen[0] = a[0] + (b[0] - a[0]) * u0, pen[1] = a[1] + (b[1] - a[1]) * u0); on = 1; }
      ctx.lineTo(pen[2] = a[0] + (b[0] - a[0]) * u1, pen[3] = a[1] + (b[1] - a[1]) * u1);
    }
  }
  function part(P, L, s0, s1, fz) {
    if (s1 - s0 < 0.5) return false;
    trace(P, L, s0, s1);
    ctx.stroke();
    var hx = pen[2], hy = pen[3], lw = ctx.lineWidth;
    fz = Math.min(fz, (s1 - s0) * 0.7);
    if (fz > 2) {
      trace(P, L, s0, s0 + fz);
      var g = ctx.createLinearGradient(pen[0], pen[1], pen[2], pen[3]);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = g; ctx.lineWidth = lw + 2;
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    pen[2] = hx; pen[3] = hy;
    return true;
  }
  function ring(x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); }
  // what is inside each wheel: [inner rim, second ring, spokes, their inner
  // end, holes] (radii as shares of the wheel's): two spoked wheels, two
  // pierced plates, a ringed pinion and a plain one
  var WHEEL = [[0.82, 0, 6, 0, 0], [0.86, 0.5, 8, 0.5, 0], [0, 0, 0, 0, 6], [0.8, 0.4, 3, 0.4, 0], [0.62, 0, 0, 0, 0], [0, 0, 0, 0, 4]];
  function gear(x, y, r, z, th, tk, al, col, st) {
    var tau = 6.2832 / z, p = r * tau, ro = r + p * 0.3 * tk, ri = r - p * 0.32 * tk, j, c;
    // the wheel: a breath of tint, and its rim
    ctx.beginPath();
    ring(x, y, ri);
    ctx.fillStyle = rgba(col, 0.05 * al); ctx.fill();
    ctx.strokeStyle = rgba(col, 0.66 * al); ctx.lineWidth = 1.15; ctx.stroke();
    // the teeth, lighter than the rim
    if (tk > 0.03) {
      ctx.beginPath();
      for (j = 0; j < z; j++) {
        c = th + j * tau;
        ctx.moveTo(x + ri * Math.cos(c - 0.3 * tau), y + ri * Math.sin(c - 0.3 * tau));
        ctx.lineTo(x + ro * Math.cos(c - 0.14 * tau), y + ro * Math.sin(c - 0.14 * tau));
        ctx.lineTo(x + ro * Math.cos(c + 0.14 * tau), y + ro * Math.sin(c + 0.14 * tau));
        ctx.lineTo(x + ri * Math.cos(c + 0.3 * tau), y + ri * Math.sin(c + 0.3 * tau));
      }
      ctx.strokeStyle = rgba(col, 0.4 * al * tk); ctx.lineWidth = 1; ctx.stroke();
    }
    // the inside turns with it
    var w = WHEEL[st], hub = Math.max(ri * 0.2, Math.min(10, ri * 0.4)), n = w[2] || w[4], a = w[3] ? ri * w[3] : hub;
    ctx.beginPath();
    ring(x, y, hub);
    if (w[0]) ring(x, y, ri * w[0]);
    if (w[1]) ring(x, y, ri * w[1]);
    for (j = 0; j < n; j++) {
      c = th + j * 6.2832 / n;
      if (w[4]) ring(x + ri * 0.58 * Math.cos(c), y + ri * 0.58 * Math.sin(c), ri * (w[4] > 4 ? 0.15 : 0.19));
      else {
        ctx.moveTo(x + a * Math.cos(c), y + a * Math.sin(c));
        ctx.lineTo(x + ri * w[0] * Math.cos(c), y + ri * w[0] * Math.sin(c));
      }
    }
    ctx.strokeStyle = rgba(col, 0.34 * al * tk); ctx.lineWidth = 0.9; ctx.stroke();
  }
  function drawOpening(q, time) {
    var o = OP, P = o.P, i, k, w = compact ? 2 : 2.4, fz = compact ? 70 : 120;
    ctx.lineCap = ctx.lineJoin = 'round';
    // the branch to CRM and POS leaves LLM under the main line
    var cut = sm((q - T_GEAR) / 0.6);
    if (o.pb > 0 && cut < 1) {
      for (k = 0; k < 2; k++) {
        var tb = o.BL[k][o.BL[k].length - 1];
        ctx.strokeStyle = rgba(COOL, 0.5); ctx.lineWidth = w * 0.75;
        part(o.B[k], o.BL[k], tb * cut, tb * o.pb, cut > 0 ? fz * 0.6 : 0);
      }
    }
    // the one line: the wave settles as the pen runs on, and the line
    // fills out and turns blue into the route; its tail fades as it goes
    var amp = o.A * (1 - sm((q - 1.1) / 0.8)), tk = sm((q - 1.3) / 1.2);
    for (i = 0; amp > 0 && i < o.nW; i++) {
      var u = i / (o.nW - 1), ph = P[i][0] * 0.7 - time * 10;
      P[i][1] = o.cy + amp * Math.pow(Math.sin(Math.PI * u), 0.7) * (0.25 + 0.75 * Math.abs(Math.sin(u * 9.4 + 1))) *
        (0.7 * Math.sin(ph) + 0.3 * Math.sin(ph * 1.73 + 1));
    }
    ctx.strokeStyle = rgba(mix(COOL, DEEP, tk), 0.62 + 0.16 * tk);
    ctx.lineWidth = (1.1 + (w - 1.1) * tk) * (1 - 0.3 * sm((q - T_GEAR) / 0.7));
    if (part(P, o.L, o.tl, o.h, fz) && q < 2.7) {
      // the pen's tip, while it writes
      ctx.beginPath();
      ring(pen[2], pen[3], w * 2.4);
      ctx.fillStyle = rgba(DEEP, 0.13 * (1 - sm((q - 2.3) / 0.4))); ctx.fill();
    }
    // the gears: grow on the stops, turn, then pull their teeth in and
    // shrink, slowly, back onto the nodes that were their axles all along,
    // while the graph's own links come up around them
    var out = sm((q - o.tr) / 1.3);
    for (k = 0; k < 6; k++) {
      if (o.b[k] <= 0 || out >= 1) continue;
      gear(nodes[k].x, nodes[k].y, 7 + (o.r[k] - 7) * o.b[k] * (1 - out), o.z[k], o.th[k],
        sm((o.b[k] - 0.35) / 0.65) * (1 - sm((q - o.tr) / 0.75)),
        Math.min(1, o.b[k] * 3) * (1 - sm((q - o.tr - 0.35) / 0.9)), k % 2 ? MIST : MIST2, o.st[k]);
    }
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.lineWidth = 1;
  }
  function bounds() {
    var bw = layoutW || W, bh = layoutH || H;
    // Mobile: the graph SURROUNDS the copy (full canvas) — the keep-out
    // fade carves the text hole, so nodes ring the words instead of
    // pooling underneath them.
    return isMobile()
      ? { x0: bw * 0.06, x1: bw * 0.94, y0: bh * 0.06, y1: bh * 0.94 }
      : desktopBounds(bw, bh);
  }
  // v2.116.4 (owner): on a wide screen the graph kept to the window's right edge while the copy keeps to the
  // container, so the pair sat right of centre. The graph now ends as far from the right edge as the copy
  // starts from the left, and starts clear of the copy.
  function desktopBounds(bw, bh) {
    var x0 = bw * 0.44, x1 = bw * 0.97;
    if (copyRect) {
      x1 = Math.min(x1, bw - copyRect.x0 * 0.8);
      x0 = Math.max(x0, Math.min(copyRect.x1 + bw * 0.04, x1 - bw * 0.3));
    }
    return { x0: x0, x1: x1, y0: bh * 0.08, y1: bh * 0.92 };
  }
  // Where the breathing hairline starts — always OUTSIDE the copy
  // block (below it on phones, to its right on desktop) so the line
  // can never cross the text.
  function anchorPoint() {
    if (copyRect) {
      return isMobile()
        ? { x: (copyRect.x0 + copyRect.x1) / 2, y: copyRect.y1 + 30 }
        : { x: copyRect.x1 + 26, y: (copyRect.y0 + copyRect.y1) / 2 };
    }
    return isMobile() ? { x: W * 0.5, y: H * 0.55 } : { x: W * 0.36, y: H * 0.46 };
  }

  // On a compact screen the labelled nodes live in a band BELOW the copy:
  // anywhere else the keep-out fade would swallow their labels. The band
  // was 55% to 92% of the hero. The copy now ends in two buttons, so the
  // band starts a little under them (40 to 70px, more on a tall screen)
  // and takes back at the bottom what it lost at the top, down to 4% from
  // the edge. `k` says how much of its usual height is left (1 = all of
  // it): on a short phone the ring opens up towards the band's edges and
  // the nodes sway less, so the lower labels stay clear while the upper
  // ones thin out towards the buttons.
  function labelBand() {
    var bh = layoutH || H, b = bounds();
    var top = bh * 0.55, bot = bh * 0.92, full = bot - top;
    var under = copyRect ? copyRect.y1 + Math.max(40, Math.min(70, bh * 0.075)) : 0;
    if (under > top) {
      bot = Math.min(bh * 0.96, bot + under - top);
      top = Math.min(under, bot - 60);
    }
    return { x0: b.x0, x1: b.x1, y0: top, y1: bot, k: Math.max(0, Math.min(1, (bot - top) / full)) };
  }
  // (Re)place the six labelled nodes from the jitter each drew when it was
  // made. Compact screens only: the desktop field is a fixed share of the
  // hero, so those homes scale with it by themselves.
  function placeSpecials() {
    if (!isMobile()) return;
    var sb = labelBand(), lw = layoutW || W, lh = layoutH || H;
    var cx = (sb.x0 + sb.x1) / 2, cy = (sb.y0 + sb.y1) / 2;
    var ry = (sb.y1 - sb.y0) * (0.32 + (1 - sb.k) * 0.2);
    // The two nodes at each end of the ring share a column, one ring radius
    // apart. In a short band that radius is small, so they sway less up
    // and down (never sideways less) and their labels keep clear.
    var vy = Math.max(0.15, Math.min(1, (ry - 16) / 90));
    // A phone on its side has almost no room under the copy and plenty
    // beside it: there the six stand three to a side, clear of the fade
    // (110px from the copy) and of the edge (a label is about 47px long).
    // On the smallest of them the columns may sit up to 20px into the fade.
    var roomL = copyRect ? copyRect.x0 - 110 - sb.x0 : -99;
    var roomR = copyRect ? sb.x1 - 47 - copyRect.x1 - 110 : -99;
    var beside = sb.y1 - sb.y0 < 100 && roomL >= -40 && roomR >= -40;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n.special) continue;
      if (beside) {
        var left = i > 1 && i < 5, row = left ? 4 - i : (i + 1) % 6;
        var room = left ? roomL : roomR;
        n.fx = ((left ? sb.x0 + room / 2 : copyRect.x1 + 110 + room / 2) + n.jx * Math.max(0, Math.min(40, room))) / lw;
        n.fy = (0.2 + row * 0.3) + n.jy * 40 / lh;
        n.vy = 1;
        continue;
      }
      var ang = (i / LABELS.length) * Math.PI * 2 + 0.5;
      n.fx = (cx + Math.cos(ang) * (sb.x1 - sb.x0) * 0.3 + n.jx * 40) / lw;
      n.fy = (cy + Math.sin(ang) * ry + n.jy * 40 * vy) / lh;
      n.vy = vy;
    }
  }

  function makeNodes() {
    nodes = [];
    var b = bounds();
    var total = isMobile() ? 50 : 55;
    // the compact field below the copy starts where the labels' band does
    var band = isMobile() ? labelBand() : null;
    for (var i = 0; i < total; i++) {
      var special = i < LABELS.length;
      var x, y, jx = 0, jy = 0;
      if (special) { // seed specials on a loose ring so labels spread out
        var ang = (i / LABELS.length) * Math.PI * 2 + 0.5;
        var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
        jx = Math.random() - 0.5;
        jy = Math.random() - 0.5;
        // (the desktop ring; placeSpecials() below sets the compact one)
        x = cx + Math.cos(ang) * (b.x1 - b.x0) * 0.3 + jx * 40;
        y = cy + Math.sin(ang) * (b.y1 - b.y0) * 0.32 + jy * 40;
      } else if (isMobile()) {
        // ambient nodes RING the copy: top band, left/right strips, and
        // the main field below — instead of uniform scatter (which puts
        // half of them behind the text where the keep-out erases them)
        var bw2 = layoutW || W, bh2 = layoutH || H, zone = Math.random();
        if (zone < 0.22) {        // above the copy
          x = bw2 * (0.06 + Math.random() * 0.88);
          y = bh2 * (0.04 + Math.random() * 0.10);
        } else if (zone < 0.34) { // left strip beside the copy
          x = bw2 * (0.02 + Math.random() * 0.07);
          y = bh2 * (0.14 + Math.random() * 0.40);
        } else if (zone < 0.46) { // right strip beside the copy
          x = bw2 * (0.91 + Math.random() * 0.07);
          y = bh2 * (0.14 + Math.random() * 0.40);
        } else {                  // the field below
          x = bw2 * (0.06 + Math.random() * 0.88);
          y = band.y0 + Math.random() * (band.y1 + bh2 * 0.02 - band.y0);
        }
      } else {
        x = b.x0 + ((Math.random() + Math.random()) / 2) * (b.x1 - b.x0);
        y = b.y0 + Math.random() * (b.y1 - b.y0);
      }
      // Organic drift: each node breathes around its home point on two
      // layered sines with incommensurate frequencies — a Lissajous
      // wander that never visibly repeats and is a pure function of time
      // (frame-rate independent, perfectly smooth). Frequencies are
      // tuned to read as alive within the first second of looking.
      var dir = Math.random() * Math.PI * 2;
      nodes.push({
        // home as FRACTIONS of the hero size — recomputed every frame,
        // so the graph tracks container resizes continuously (iOS
        // delivers resize events late during scroll; fractions don't care)
        fx: x / (layoutW || W), fy: y / (layoutH || H),
        x: x, y: y,
        a1: (special ? 10 : 16) + Math.random() * (special ? 8 : 16),
        a2: 5 + Math.random() * 7,
        // for placeSpecials(): the jitter as drawn, and how much of the
        // up-and-down sway this node keeps (1 = all of it)
        jx: jx, jy: jy, vy: 1,
        f1: 0.5 + Math.random() * 0.3,
        f2: 0.95 + Math.random() * 0.55,
        p1: Math.random() * Math.PI * 2,
        p2: Math.random() * Math.PI * 2,
        p3: Math.random() * Math.PI * 2,
        p4: Math.random() * Math.PI * 2,
        // entrance: fly in from this direction, staggered by index
        ix: Math.cos(dir), iy: Math.sin(dir),
        st: i * 0.035 + Math.random() * 0.1,
        iv: 0,
        r: special ? 7 : (2.5 + Math.random() * 2),
        px: 0, py: 0,
        special: special, label: special ? LABELS[i] : null
      });
    }
    placeSpecials();
    clearHint();
    pulses = [];
    inkNode = null;
    OP = null; // the opening's geometry belongs to the old nodes
  }

  // A labelled node whose home lies in the chevron's fade zone would spend
  // its life as a ghost (in the compact layout "POS" is seeded right on the
  // chevron). Move its home to the right of the zone, far enough that
  // neither its drift nor a pointer's push reaches the fade; the label hangs
  // to the node's right, so it moves away from the chevron too. Plain nodes
  // just fade there.
  function clearHint() {
    if (!hintRect || !layoutW || !layoutH) return;
    var amp = Math.max(1, Math.min(W / 1100, 2));
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n.special) continue;
      // the fade (42px), the node's own drift, and the 34px a pointer can push it
      var need = 76 + amp * (n.a1 + n.a2);
      var hx = n.fx * layoutW, hy = n.fy * layoutH;
      var dx = Math.max(hintRect.x0 - hx, 0, hx - hintRect.x1);
      var dy = Math.max(hintRect.y0 - hy, 0, hy - hintRect.y1);
      if (dx * dx + dy * dy < need * need) n.fx = (hintRect.x1 + need) / layoutW;
    }
  }

  function makeLabels() {
    if (!labelsHost) return;
    labelsHost.innerHTML = '';
    labelEls = [];
    LABELS.forEach(function (text) {
      var el = document.createElement('div');
      el.className = 'hero-net-label';
      el.textContent = text;
      // kept out of layout until the first frame places it (it starts
      // hidden there anyway), so it never jumps in from the corner
      el.style.display = 'none';
      labelsHost.appendChild(el);
      labelEls.push(el);
    });
  }

  // Keep-out zone: nodes and lines shrink as they approach the copy
  // block and vanish just before touching it.
  var copyEl = hero.querySelector('.hero-content');
  var copyRect = null, nameRect = null;
  // The scroll chevron gets the same protection, so no node or line is
  // drawn through it. Offset geometry again: `left` is the hero's centre
  // line (the CSS centres the box with a transform) and the bounce carries
  // it 10px down. No box while the chevron is hidden (992px and below).
  var hintEl = hero.querySelector('.hero-scroll-indicator');
  var hintRect = null;
  function updateHintRect() {
    hintRect = null;
    if (!hintEl || !hintEl.offsetWidth || hintEl.offsetParent !== hero) return;
    var half = hintEl.offsetWidth / 2;
    hintRect = {
      x0: hintEl.offsetLeft - half, y0: hintEl.offsetTop,
      x1: hintEl.offsetLeft + half, y1: hintEl.offsetTop + hintEl.offsetHeight + 10
    };
  }
  // 1 = clear of the chevron, 0 = on it; the fade runs over the last 40px
  function hintFade(x, y) {
    if (!hintRect) return 1;
    var dx = Math.max(hintRect.x0 - x, 0, x - hintRect.x1);
    var dy = Math.max(hintRect.y0 - y, 0, y - hintRect.y1);
    return Math.max(0, Math.min(1, (Math.sqrt(dx * dx + dy * dy) - 2) / 40));
  }
  // A line between two clear nodes can still cross the chevron: fade it by
  // the point of the line that comes closest.
  function lineFade(ax, ay, bx, by) {
    if (!hintRect) return 1;
    var cx = (hintRect.x0 + hintRect.x1) / 2, cy = (hintRect.y0 + hintRect.y1) / 2;
    var vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy;
    var t = len2 ? Math.max(0, Math.min(1, ((cx - ax) * vx + (cy - ay) * vy) / len2)) : 0;
    return hintFade(ax + vx * t, ay + vy * t);
  }
  function updateCopyRect() {
    updateHintRect();
    nameRect = null;
    if (!copyEl) { copyRect = null; return; }
    // Use untransformed offset geometry. getBoundingClientRect bakes in
    // the scroll-parallax translate — when an in-app browser fires
    // resize mid-scroll (toolbar collapse), that poisoned the keep-out
    // zone onto the cluster and hid nearly every node.
    var top = 0, left = 0, el = copyEl;
    while (el && el !== hero && el.offsetParent) {
      top += el.offsetTop;
      left += el.offsetLeft;
      el = el.offsetParent;
    }
    if (el === hero) {
      copyRect = { x0: left, y0: top, x1: left + copyEl.offsetWidth, y1: top + copyEl.offsetHeight };
      // the name is laid out inside the copy block (its offset parent)
      if (nameEl && nameEl.offsetParent === copyEl) {
        nameRect = {
          x0: left + nameEl.offsetLeft, y0: top + nameEl.offsetTop,
          x1: left + nameEl.offsetLeft + nameEl.offsetWidth, y1: top + nameEl.offsetTop + nameEl.offsetHeight
        };
      }
      return;
    }
    // fallback (unexpected DOM): old behaviour
    var hr = hero.getBoundingClientRect();
    var cr = copyEl.getBoundingClientRect();
    copyRect = { x0: cr.left - hr.left, y0: cr.top - hr.top, x1: cr.right - hr.left, y1: cr.bottom - hr.top };
  }
  // 1 = fully visible, 0 = gone near the text block. Compact layouts
  // use a shorter ramp — the strips above/beside the copy are narrow,
  // and the long desktop ramp would swallow them entirely.
  function fadeAt(x, y) {
    if (!copyRect) return hintFade(x, y);
    var dx = Math.max(copyRect.x0 - x, 0, x - copyRect.x1);
    var dy = Math.max(copyRect.y0 - y, 0, y - copyRect.y1);
    var d = Math.sqrt(dx * dx + dy * dy);
    var m = isMobile() ? 26 : 30;
    var ramp = isMobile() ? 84 : 130;
    return Math.min(hintFade(x, y), Math.max(0, Math.min(1, (d - m) / ramp)));
  }

  function resize() {
    // Until the stylesheet lands the canvas is still in the hero's flow:
    // sized then, it stands a screen tall and the page jumps when it leaves
    // the flow (a layout shift of ~1). The critical CSS in index.html already
    // places it, so this only waits when that is missing; the loop retries.
    if (getComputedStyle(canvas).position !== 'absolute') return;
    var rect = hero.getBoundingClientRect();
    // WKWebViews (e.g. Facebook's in-app browser) can report a transient
    // 0-sized rect mid-layout — retry instead of building degenerate state
    if (rect.width < 10 || rect.height < 10) {
      requestAnimationFrame(resize);
      return;
    }
    W = rect.width;
    H = rect.height;
    if (compactMq) compact = compactMq.matches;
    DPR = Math.min(window.devicePixelRatio || 1, 3); // 3x iPhones get a 3x bitmap
    var bw = Math.round(W * DPR), bh = Math.round(H * DPR);
    // Setting canvas.width WIPES the bitmap even when the value is
    // unchanged — a resize() storm (Firefox reports fractional sizes
    // that oscillate) then flashes blank frames. Only realloc when the
    // bitmap really changes, and repaint in the same tick so there is
    // never a blank gap on screen.
    var bitmapChanged = canvas.width !== bw || canvas.height !== bh;
    if (bitmapChanged) {
      canvas.width = bw;
      canvas.height = bh;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
    }
    // exact device-pixel mapping — fractional DPRs (Windows 125%/150%)
    // otherwise leave thin lines shimmering between pixels
    if (!ctx) ctx = canvas.getContext('2d');
    ctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
    updateCopyRect();
    for (var le = 0; le < labelEls.length; le++) labelEls[le]._w = 0; // label size follows the breakpoint
    if (!nodes.length) {
      layoutW = W;
      layoutH = H;
      layoutMobile = isMobile();
      makeNodes();
    } else if (isMobile() !== layoutMobile) {
      // crossed between the desktop and phone compositions: stretching the
      // old layout left a desktop graph crowded into the right of a phone,
      // so lay it out afresh and let it burst into its new place
      layoutW = W;
      layoutH = H;
      layoutMobile = isMobile();
      makeNodes();
      endIntro(); // no second opening: the new layout fades in
    } else if (Math.abs(W - layoutW) > 1 || Math.abs(H - layoutH) > layoutH * 0.25) {
      // real layout change (rotation, desktop window resize) — re-anchor;
      // toolbar-sized height churn is deliberately ignored
      layoutW = W;
      layoutH = H;
      placeSpecials(); // the copy's bottom edge does not scale with the hero
    }
    // The chevron appears at 993px and follows the hero's height, which
    // settles after the width does: neither always re-anchors the graph,
    // so look on every resize (a node already clear is left where it is).
    clearHint();
    // (until the loop has drawn once there is no picture to keep)
    // (under Reduce Motion nothing else repaints the still frame: redraw it
    // whenever the size is checked, which also covers pageshow and a return
    // to the tab, where iOS may have purged the canvas)
    if (nodes.length && painted && (bitmapChanged || reduce)) drawFrame(lastDrawT);
  }

  // (the graph no longer follows the pointer: a decorative pointer effect
  // with nothing to click distracts, so mouse.active stays false)
  window.addEventListener('resize', resize, { passive: true });
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () { resize(); }).observe(hero);
  }
  window.addEventListener('load', function () {
    afterPaint(function () { updateCopyRect(); resize(); });
  }, { passive: true });
  // web fonts can reflow the copy block after first paint (asking for
  // fonts.ready lays out the page, so that waits for the first paint too);
  // on a phone the labels' band starts under the copy, so they move with it
  function refitCopy() {
    var was = copyRect ? copyRect.y1 : null;
    updateCopyRect();
    if (nodes.length && copyRect && copyRect.y1 !== was) {
      placeSpecials(); clearHint();
      if (reduce && painted) drawFrame(lastDrawT);
    }
  }
  if (document.fonts && 'ready' in document.fonts) {
    afterPaint(function () {
      document.fonts.ready.then(function () { afterPaint(refitCopy); });
    });
  }
  // iOS/WKWebView can purge a canvas backing store while the page is
  // hidden or restored from the back-forward cache — repaint on return
  // (the first pageshow of a fresh load has nothing to repaint yet: it
  // only re-checks the size once the page has painted)
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) resize(); else afterPaint(resize);
  }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) resize();
  });

  function drawFrame(time) {
    if (!ctx) return; // not sized yet
    painted = true;
    frameBounds = bounds();
    ctx.clearRect(0, 0, W, H);
    var ampScale = Math.max(1, Math.min(W / 1100, 2));
    // the opening's clock; while it is live the six homes stand still
    var q = (time - introT0) * (compact ? 1.25 : 1);
    var live = !reduce && !skipOpening && !introOff && !!opening() && q < OP.end;
    if (!live && !introOff) endIntro(OP && OP.ok && q >= OP.end ? -9 : time);
    introLive = live;
    // after a skip the graph fades in where it lives; otherwise it is there
    var fin = reduce ? 1 : Math.min(1, (time - fadeT0) / 0.35);
    // how much of the drift is in play, and of the web of links
    var dg = driftNow = reduce ? 1 : live ? sm((q - OP.tr) / (OP.end - OP.tr)) : Math.min(1, drift0 + (time - calmT) / 0.6);
    var web = live ? sm((q - OP.tr - 0.05) / 1.5) : 1;
    if (live) openingStep(q);

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      // layered-sine wander around the fractional home point;
      // amplitudes scale with the hero so 2K screens feel as alive
      // as phones (fixed px reads tiny on a wide canvas)
      var A = ampScale * dg;
      n.x = n.fx * layoutW + A * (n.a1 * Math.sin(time * n.f1 + n.p1) + n.a2 * Math.sin(time * n.f2 + n.p2));
      n.y = n.fy * layoutH + A * n.vy * (n.a1 * Math.cos(time * n.f1 * 0.83 + n.p3) + n.a2 * Math.sin(time * n.f2 * 1.27 + n.p4));

      if (!live) {
        n.iv = reduce ? 1 : (n.k || 0) + (1 - (n.k || 0)) * fin;
      } else if (n.special) {
        // a stop comes up as the line reaches it
        n.iv = OP.at[i] ? Math.min(1, (q - OP.at[i]) / 0.25) : 0;
      } else {
        // let go of the gear and home, each node in its own time
        var go = sm((q - OP.tr - n.p1 * 0.06) / 1.1), gk = n.g;
        if (gk < 0) n.iv = go;
        else {
          var ja = OP.th[gk] + n.ga * 6.2832 / OP.cnt[gk], jr = OP.r[gk] * 0.62 * OP.b[gk];
          var jx = nodes[gk].x + Math.cos(ja) * jr, jy = nodes[gk].y + Math.sin(ja) * jr;
          n.x = jx + (n.x - jx) * go;
          n.y = jy + (n.y - jy) * go;
          n.iv = sm((q - OP.t0[gk] - 0.3) / 0.4);
        }
      }

      var tx = 0, ty = 0;
      if (mouse.active) {
        var dxm = n.x - mouse.x, dym = n.y - mouse.y;
        var dm = Math.sqrt(dxm * dxm + dym * dym);
        if (dm < MOUSE_DIST && dm > 0.001) {
          var f = 1 - dm / MOUSE_DIST;
          f *= f;
          tx = (dxm / dm) * f * 34;
          ty = (dym / dm) * f * 34;
        }
      }
      n.px += (tx - n.px) * 0.08;
      n.py += (ty - n.py) * 0.08;
      // how visible this node is near the copy block (0 gone → 1 full)
      var fk = fadeAt(n.x + n.px, n.y + n.py);
      n.f = fk * n.iv;
    }
    if (live) drawOpening(q, time);

    // signals: bright dots travelling along links — the system talking
    if (!reduce && !live && time > calmT + 0.4) {
      if (time >= nextPulse && pulses.length < 4) {
        var A = nodes[(Math.random() * nodes.length) | 0];
        if (A && A.f > 0.35) {
          var B = null, bd = Infinity;
          for (var q = 0; q < nodes.length; q++) {
            var nq = nodes[q];
            if (nq === A || nq.f <= 0.35) continue;
            var qdx = nq.x - A.x, qdy = nq.y - A.y;
            var qd = qdx * qdx + qdy * qdy;
            if (qd < CONNECT * CONNECT * 4 && qd > 400 && Math.random() < 0.4 && qd < bd) { bd = qd; B = nq; }
          }
          if (B) pulses.push({ a: A, b: B, t0: time, dur: 0.8 + Math.random() * 0.5 });
        }
        nextPulse = time + 0.35 + Math.random() * 0.55;
      }
      pulses = pulses.filter(function (p) { return time - p.t0 < p.dur; });
    }

    // connections (clearer than the classic treatment: alpha up to 0.3).
    // A computer spreads the same nodes over a far larger field than a phone,
    // so the links reach further and draw firmer there, keeping the web as
    // dense and clear as on a phone (owner, v2.101.2)
    var wide = !isMobile();
    CONNECT = wide ? 200 : 130;
    var LINK_A = wide ? 0.46 : 0.3;
    ctx.lineWidth = wide ? 1.2 : 1;
    for (var a = 0; a < nodes.length; a++) {
      var na = nodes[a];
      if (na.f <= 0.02) continue;
      var ax = na.x + na.px, ay = na.y + na.py;
      for (var c = a + 1; c < nodes.length; c++) {
        var nc = nodes[c];
        var lf = Math.min(na.f, nc.f);
        if (lf <= 0.02) continue;
        var bx = nc.x + nc.px, by = nc.y + nc.py;
        var dx = ax - bx, dy = ay - by;
        var d2 = dx * dx + dy * dy;
        if (d2 < CONNECT * CONNECT) {
          var d = Math.sqrt(d2);
          var lk = lineFade(ax, ay, bx, by);
          if (lk <= 0.02) continue;
          ctx.strokeStyle = rgba(colorForX((ax + bx) / 2), (1 - d / CONNECT) * LINK_A * lf * lk * web);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
      }
      if (mouse.active) { // the cursor joins the graph as a peer
        var dxc = ax - mouse.x, dyc = ay - mouse.y;
        var dc2 = dxc * dxc + dyc * dyc;
        if (dc2 < CONNECT * CONNECT) {
          ctx.strokeStyle = rgba(colorForX(ax), (1 - Math.sqrt(dc2) / CONNECT) * 0.16 * na.f * lineFade(mouse.x, mouse.y, ax, ay));
          ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(ax, ay); ctx.stroke();
        }
      }
    }

    // hairline from the copy block to the nearest node, breathing
    var anchor = anchorPoint();
    var nearest = null, best = Infinity;
    for (var k = 0; k < nodes.length; k++) {
      var nk = nodes[k];
      if (nk.f < 0.5) continue; // only link to a clearly visible node
      var ddx = nk.x + nk.px - anchor.x, ddy = nk.y + nk.py - anchor.y;
      var dd = ddx * ddx + ddy * ddy;
      if (dd < best) { best = dd; nearest = nk; }
    }
    if (nearest) {
      var breathe = (0.08 + 0.08 * (0.5 + 0.5 * Math.sin(time * 0.9))) * web *
        lineFade(anchor.x, anchor.y, nearest.x + nearest.px, nearest.y + nearest.py);
      var g = ctx.createLinearGradient(anchor.x, anchor.y, nearest.x + nearest.px, nearest.y + nearest.py);
      g.addColorStop(0, rgba(WARM2, breathe));
      g.addColorStop(1, rgba(COOL, breathe));
      ctx.strokeStyle = g;
      ctx.beginPath(); ctx.moveTo(anchor.x, anchor.y); ctx.lineTo(nearest.x + nearest.px, nearest.y + nearest.py); ctx.stroke();

      // The name mirrors the constellation's ink: the glow in the
      // letters tracks one agent node at a time — its horizontal spot
      // in the name matches where that agent sits in the cluster, in
      // that agent's own color. Focus glides to another agent every
      // few seconds.
      if (nameEl) {
        if (time >= nextInkSwitch) {
          nextInkSwitch = time + 3.5 + Math.random() * 2.5;
          var cands = [];
          for (var ci = 0; ci < nodes.length; ci++) {
            if (nodes[ci].special && nodes[ci].f > 0.4) cands.push(nodes[ci]);
          }
          inkNode = cands.length ? cands[(Math.random() * cands.length) | 0] : nearest;
        }
        var src = (inkNode && inkNode.f > 0.3) ? inkNode : nearest;
        var cb = bounds();
        var targetC = inkColorForX(src.x + src.px);
        var rel = ((src.x + src.px) - cb.x0) / Math.max(cb.x1 - cb.x0, 1);
        var targetX = 12 + Math.max(0, Math.min(1, rel)) * 76;
        // (under Reduce Motion a still frame takes the ink at once)
        var ek = reduce ? 1 : 0.02;
        inkX += (targetX - inkX) * ek;
        inkR += (targetC.r - inkR) * ek;
        inkG += (targetC.g - inkG) * ek;
        inkB += (targetC.b - inkB) * ek;
        // an unchanged value is not written again: each write restyles and
        // repaints the name
        var inkXs = inkX.toFixed(1) + '%';
        var inkCs = 'rgb(' + Math.round(inkR) + ',' + Math.round(inkG) + ',' + Math.round(inkB) + ')';
        if (inkXs !== inkXWritten) nameEl.style.setProperty('--ink-x', inkXWritten = inkXs);
        if (inkCs !== inkCWritten) nameEl.style.setProperty('--ink-c', inkCWritten = inkCs);
      }
    }

    // nodes (clearer: brighter cores, wider halos on specials);
    // near the copy block they shrink with their fade and disappear
    // (a label comes in with its node: at its stop on the line, in the opening)
    var labelGate = 1;
    // real seconds since the labels were last stepped (their fades run on
    // the wall clock; a long gap just lands them where they are going)
    var labelNow = performance.now();
    var labelDt = lastLabelT ? Math.min((labelNow - lastLabelT) / 1000, 0.3) : 0;
    lastLabelT = labelNow;
    // (under Reduce Motion each frame is a still: the labels take their
    // state at once, and only this frame's boxes count, so the earlier
    // label in the list keeps its place)
    if (reduce) {
      labelDt = 0.3;
      for (var lr = 0; lr < labelEls.length; lr++) { labelEls[lr]._lo = 0; labelEls[lr]._box = null; }
    }
    var li = 0;
    for (var m = 0; m < nodes.length; m++) {
      var nm = nodes[m];
      var nx = nm.x + nm.px, ny = nm.y + nm.py;
      var f = nm.f;
      if (nm.special) {
        var el = labelEls[li++];
        if (el) {
          if (el.style.display) el.style.display = '';
          // (measured before it is placed, so the edge and overlap rules
          // hold from the first frame after a sizing)
          if (!el._w) { el._w = el.offsetWidth; el._h = el.offsetHeight; } // once per sizing
          // (an 11px label near the right edge would be cut off by the
          // hero: it moves in just far enough to stay whole)
          var lx = el._w ? Math.min(nx, W - el._w - 16) : nx;
          el.style.left = lx + 'px';
          el.style.top = ny + 'px';
          // A label is shown or it is not: shown, it holds full opacity (and
          // full contrast); it fades only on its way in or out, over 300ms
          var lo = el._lo || 0, want = f * labelGate > 0.05 && !labelBlocked(el, li - 1, lx, ny) ? 1 : 0;
          lo = want > lo ? Math.min(want, lo + labelDt / 0.3) : Math.max(want, lo - labelDt / 0.3);
          el._lo = lo;
          el.style.opacity = String(lo);
          el._box = [lx + 12, ny - el._h / 2, lx + 12 + el._w, ny + el._h / 2];
        }
        if (f <= 0.02) continue;
        var col = colorForX(nx);
        var r = nm.r * (0.35 + 0.65 * f);
        ctx.fillStyle = rgba(col, 0.16 * f);
        ctx.beginPath(); ctx.arc(nx, ny, r + 9 * f, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgba(col, 0.95 * f);
        ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(251,251,253,' + (0.95 * f) + ')';
        ctx.beginPath(); ctx.arc(nx, ny, 2.4 * f, 0, Math.PI * 2); ctx.fill();
      } else {
        if (f <= 0.02) continue;
        ctx.fillStyle = rgba(colorForX(nx), 0.8 * f);
        ctx.beginPath(); ctx.arc(nx, ny, nm.r * (0.35 + 0.65 * f), 0, Math.PI * 2); ctx.fill();
      }
    }

    // draw travelling signals on top
    for (var s = 0; s < pulses.length; s++) {
      var pu = pulses[s];
      var pr = (time - pu.t0) / pu.dur;
      if (pr < 0 || pr > 1) continue;
      var pe = pr < 0.5 ? 2 * pr * pr : 1 - Math.pow(-2 * pr + 2, 2) / 2; // easeInOut
      var sx = pu.a.x + pu.a.px + (pu.b.x + pu.b.px - pu.a.x - pu.a.px) * pe;
      var sy = pu.a.y + pu.a.py + (pu.b.y + pu.b.py - pu.a.y - pu.a.py) * pe;
      var sa = Math.sin(Math.PI * pr) * Math.min(pu.a.f, pu.b.f) * fadeAt(sx, sy);
      if (sa <= 0.02) continue;
      var sc = colorForX(sx);
      ctx.fillStyle = rgba(sc, 0.18 * sa);
      ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba(sc, 0.9 * sa);
      ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * sa).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, 1.1, 0, Math.PI * 2); ctx.fill();
    }
    frameBounds = null;
  }

  var running = false, t0 = null, lastDrawT = 0.01;

  // Reduce Motion: two still layouts of the same graph. One is shown at a
  // time and every 10s it cross-fades (600ms, opacity only) into the other;
  // no node ever travels across the screen.
  var STILLS = [0.01, 4.2], stillIdx = 0, swapTimer = null;
  function scheduleSwap() {
    if (swapTimer) return;
    swapTimer = setTimeout(function () {
      swapTimer = null;
      // off screen or hidden: the next loop run starts the timer again
      if (running && painted && !document.hidden) crossFade(stillIdx = 1 - stillIdx);
    }, 10000);
  }
  // Each still is the same picture every time it comes back, the name's
  // ink included. The agent the ink follows is picked on the scene clock,
  // which jumps between the two stills, so it is kept per still (and picked
  // again once the graph is laid out anew).
  var stillInk = [undefined, undefined], stillNodes = null;
  function drawStill(idx) {
    if (stillNodes !== nodes) { stillNodes = nodes; stillInk = [undefined, undefined]; }
    var kept = stillInk[idx];
    inkNode = kept === undefined ? null : kept;
    nextInkSwitch = kept === undefined ? 1.6 : Infinity;
    lastDrawT = STILLS[idx];
    drawFrame(lastDrawT);
    stillInk[idx] = inkNode;
  }
  function snapshot() {
    var c = document.createElement('canvas');
    c.width = canvas.width; c.height = canvas.height;
    c.getContext('2d').drawImage(canvas, 0, 0);
    return c;
  }
  function labelState() {
    return labelEls.map(function (el) { return [el.style.left, el.style.top, parseFloat(el.style.opacity) || 0]; });
  }
  function writeInk(x, r, g, b) {
    if (!nameEl) return;
    var xs = x.toFixed(1) + '%', cs = 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
    if (xs !== inkXWritten) nameEl.style.setProperty('--ink-x', inkXWritten = xs);
    if (cs !== inkCWritten) nameEl.style.setProperty('--ink-c', inkCWritten = cs);
  }
  function crossFade(idx) {
    var bw = canvas.width, bh = canvas.height;
    var from = snapshot(), labFrom = labelState(), inkFrom = [inkX, inkR, inkG, inkB];
    drawStill(idx);
    var to = snapshot(), labTo = labelState(), inkTo = [inkX, inkR, inkG, inkB];
    var start = null;
    function step(ts) {
      if (canvas.width !== bw || canvas.height !== bh) { drawFrame(lastDrawT); scheduleSwap(); return; } // resized mid-fade
      if (start === null) start = ts;
      var p = Math.min((ts - start) / 600, 1);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, bw, bh);
      ctx.globalAlpha = 1 - p; ctx.drawImage(from, 0, 0);
      ctx.globalAlpha = p; ctx.drawImage(to, 0, 0);
      ctx.restore();
      // labels: out at the old spots in the first half, in at the new ones
      var first = p < 0.5, lab = first ? labFrom : labTo, k = first ? 1 - 2 * p : 2 * p - 1;
      for (var i = 0; i < labelEls.length; i++) {
        var el = labelEls[i], st = lab[i];
        if (!st) continue;
        el.style.left = st[0]; el.style.top = st[1]; el.style.opacity = String(st[2] * k);
      }
      writeInk(inkFrom[0] + (inkTo[0] - inkFrom[0]) * p, inkFrom[1] + (inkTo[1] - inkFrom[1]) * p,
        inkFrom[2] + (inkTo[2] - inkFrom[2]) * p, inkFrom[3] + (inkTo[3] - inkFrom[3]) * p);
      if (p < 1) requestAnimationFrame(step);
      else scheduleSwap();
    }
    requestAnimationFrame(step);
  }
  var painted = false;
  function loop(ts) {
    if (!running) return;
    // the intro clock starts on the first frame: nothing covers the hero
    if (t0 === null) t0 = ts;
    // iOS batches resize events until scroll momentum ends; catch the
    // container changing size the moment it happens instead
    // (tolerance 2px: fractional-layout jitter must not trigger it)
    if (Math.abs(hero.clientWidth - W) > 2 || Math.abs(hero.clientHeight - H) > 2) resize();
    // Under Reduce Motion the scene is a fully assembled still frame (no
    // drift, no pulses, no assembly) that cross-fades into a second still
    // layout every 10s; no frames are asked for in between. resize() draws
    // it again on a resize, pageshow or a return to the tab, which keeps
    // the canvas backing store alive on iOS/WKWebView.
    if (reduce) {
      drawStill(stillIdx);
      if (!painted) requestAnimationFrame(loop); // not sized yet: try next frame
      else scheduleSwap();
      return;
    }
    lastDrawT = (ts - t0) / 1000;
    if (replayQueued) { // bfcache reopen: restart the intro on this clock
      replayQueued = false;
      introT0 = lastDrawT;
      introOff = false; OP = null;
    }
    drawFrame(lastDrawT);
    requestAnimationFrame(loop);
  }

  makeLabels();
  // first sizing: the ResizeObserver's initial report, or the loop's size
  // check on its first frame, whichever comes first — not here, where it
  // would force a layout of the whole page while the script is running
  if (!('ResizeObserver' in window)) resize();

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      // entries arrive oldest-first and browsers (Firefox especially)
      // batch several per callback — always act on the newest state
      var vis = entries[entries.length - 1].isIntersecting;
      if (vis && !running) { running = true; requestAnimationFrame(loop); }
      else if (!vis) { running = false; }
    }, { threshold: 0 });
    io.observe(hero);
    // watchdog: if the observer ever leaves us stopped while the hero is
    // actually on screen (batched/stale entries), restart on scroll
    window.addEventListener('scroll', function () {
      if (!running) {
        var r = hero.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) {
          running = true;
          requestAnimationFrame(loop);
        }
      }
    }, { passive: true });
  } else {
    running = true;
    requestAnimationFrame(loop);
  }
})();

/**
 * BizCard — Apple Card-style idle sway.
 * The card sways gently on its own and does not follow the pointer, so
 * its links stay where they are. Runs only while visible; skipped
 * entirely under reduced motion.
 */
(function () {
  var card = document.getElementById('business-card');
  var scene = document.getElementById('business-card-scene');
  if (!card || !scene) return;
  var reduce = window.__still === true;
  if (reduce) return; // the card is fully readable standing still

  var run = false, raf = null, hold = false;
  var tx = 0, ty = 0, cx = 0, cy = 0;
  // v2.112.0: a finger or pointer on the card, or focus in it, eases it flat
  // and still, so its email and phone links stay put to be tapped
  function still(v) { return function () { hold = v; }; }
  scene.addEventListener('pointerenter', still(true));
  scene.addEventListener('pointerleave', still(false));
  scene.addEventListener('focusin', still(true));
  scene.addEventListener('focusout', still(false));

  function frame(ts) {
    if (!run) { raf = null; return; }
    var t = ts / 1000;
    // a slow left-right sway, like the Apple Card promo
    tx = hold ? 0 : Math.sin(t * 0.85) * 17;
    ty = hold ? 0 : Math.cos(t * 0.6) * 8;
    cx += (tx - cx) * 0.08;
    cy += (ty - cy) * 0.08;
    card.style.transform = 'rotateY(' + cx.toFixed(2) + 'deg) rotateX(' + cy.toFixed(2) + 'deg)';
    raf = requestAnimationFrame(frame);
  }

  var io = new IntersectionObserver(function (entries) {
    var vis = entries[entries.length - 1].isIntersecting;
    if (vis && !run) { run = true; if (!raf) raf = requestAnimationFrame(frame); }
    else if (!vis) { run = false; }
  }, { threshold: 0.1 });
  io.observe(scene);
})();

/**
 * Decorations that loop forever — the "Active" pulse, the spark that runs
 * down an Experience role line and the card's drifting light — ask for a new
 * frame on every screen refresh wherever they are on the page, and the pulse
 * and the spark are painted by the main thread (the spark moves by its top,
 * a new layout each frame). Off screen nobody sees them, so there they wait,
 * and they carry on from the same spot as they come back into view.
 */
(function () {
  if (!('IntersectionObserver' in window) || !document.documentElement.getAnimations) return;
  var hosts = document.querySelectorAll('.experience-status-active, .experience-role-spark, .business-card-scene');
  if (!hosts.length) return;
  var held = new Map(); // host -> the animations this paused
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var host = e.target;
      var svgs = host.querySelectorAll('svg');
      if (e.isIntersecting) {
        (held.get(host) || []).forEach(function (a) { a.play(); });
        held.delete(host);
        svgs.forEach(function (s) { if (s.unpauseAnimations) s.unpauseAnimations(); });
      } else if (!held.has(host)) {
        var mine = host.getAnimations({ subtree: true }).filter(function (a) {
          return a.playState === 'running' && a.effect && a.effect.getTiming().iterations === Infinity;
        });
        mine.forEach(function (a) { a.pause(); });
        held.set(host, mine);
        svgs.forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
      }
    });
  }, { rootMargin: '200px 0px' });
  hosts.forEach(function (h) { io.observe(h); });
})();

/**
 * The three hints that repeat — the scroll chevron's bounce, the "Active"
 * pulse and the spark on the role line — run while their element is first
 * in view, stop at the end of the cycle that is playing 10s later, and play
 * again for 10s each time the element comes back into view. (Under Reduce
 * Motion they are single, instant plays already and are left alone.)
 */
(function () {
  if (!('IntersectionObserver' in window) || !document.documentElement.getAnimations) return;
  var hosts = document.querySelectorAll('.hero-scroll-indicator, .experience-status-active, .experience-role-spark');
  if (!hosts.length) return;
  var loops = function (host) {
    return host.getAnimations({ subtree: true }).filter(function (a) {
      return a.effect && a.effect.getTiming().iterations === Infinity;
    });
  };
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var host = e.target;
      clearTimeout(host._stopT);
      if (!e.isIntersecting) return;
      // back in view: play again from the start (a finished animation is
      // no longer listed by getAnimations, so the host keeps hold of it)
      (host._capped || []).forEach(function (a) {
        a.effect.updateTiming({ iterations: Infinity });
        a.currentTime = 0;
        a.play();
      });
      host._capped = null;
      host._stopT = setTimeout(function () {
        host._capped = loops(host);
        host._capped.forEach(function (a) {
          var it = a.effect.getComputedTiming().currentIteration;
          // finish the cycle under way, so it comes to rest where it began
          a.effect.updateTiming({ iterations: (it == null ? 0 : Math.floor(it)) + 1 });
        });
      }, 10000);
    });
  });
  hosts.forEach(function (h) { io.observe(h); });
})();

/**
 * Small rewards. On a computer an email address or phone number is copied
 * when clicked (a phone link there has nothing to dial; a mail link still
 * opens the mail app), and the CV and the contact card say they are on
 * their way. One quiet toast, announced politely to screen readers.
 */
(function () {
  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  var check = document.createElement('span');
  check.className = 'toast-check';
  check.setAttribute('aria-hidden', 'true');
  var text = document.createElement('span');
  text.className = 'toast-text';
  toast.appendChild(check);
  toast.appendChild(text);
  document.body.appendChild(toast);
  // It stays 5 s, long enough to read; a pointer resting on it holds it
  // open, and leaving gives it 2 s more. Escape or the next click anywhere
  // closes it at once.
  var hideTimer = null;
  function hide() {
    clearTimeout(hideTimer);
    hideTimer = null;
    toast.classList.remove('is-shown');
  }
  function later(ms) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, ms);
  }
  function show(msg, fail, at) {
    check.hidden = !!fail;   // no tick on a message that says something failed
    text.textContent = msg;
    // v2.112.0: on a computer the toast rises just above the link that was
    // clicked, where the eye already is (Microinteractions)
    toast.style.top = toast.style.bottom = toast.style.left = '';
    if (at) {
      var r = at.getBoundingClientRect();
      var w = toast.offsetWidth / 2 + 8;
      toast.style.left = Math.min(innerWidth - w, Math.max(w, r.left + r.width / 2)) + 'px';
      toast.style.top = Math.max(8, r.top - toast.offsetHeight - 12) + 'px';
      toast.style.bottom = 'auto';
    }
    toast.classList.add('is-shown');
    later(5000);
  }
  window._toast = show;
  toast.addEventListener('mouseenter', function () { clearTimeout(hideTimer); hideTimer = null; });
  toast.addEventListener('mouseleave', function () {
    if (toast.classList.contains('is-shown')) later(2000);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toast.classList.contains('is-shown')) hide();
  });
  // capture phase: runs before the handler below, so the click that brings
  // up a toast does not also close it
  document.addEventListener('click', function () {
    if (toast.classList.contains('is-shown')) hide();
  }, true);

  var desk = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (/\.pdf$/i.test(href)) { show(siteText('Downloading the CV', 'กำลังดาวน์โหลด CV')); return; }
    if (/\.vcf$/i.test(href)) { if (desk && desk.matches) show(siteText('Contact card downloaded', 'ดาวน์โหลดนามบัตรแล้ว')); return; }
    var m = /^(mailto|tel):([^?]+)/i.exec(href);
    if (!m || !desk || !desk.matches || !navigator.clipboard) return;
    var tel = m[1].toLowerCase() === 'tel';
    var shown = (a.querySelector('.contact-tile-copy') || a).textContent.trim();
    var value = tel && /^\+?[\d\s-]{6,}$/.test(shown) ? shown : decodeURIComponent(m[2]);
    if (tel) e.preventDefault();
    navigator.clipboard.writeText(value).then(function () {
      if (window._count) window._count(tel ? 'tel_copy' : 'email_copy', a);
      show((tel ? siteText('Phone number copied: ', 'คัดลอกเบอร์โทรแล้ว: ') : siteText('Email copied: ', 'คัดลอกอีเมลแล้ว: ')) + value, false, a);
    }, function () {
      // the browser refused the copy: select the text so Command-C works
      var sel = window.getSelection && window.getSelection();
      if (sel) sel.selectAllChildren(a.querySelector('.contact-tile-copy') || a);
      show(tel ? siteText("Couldn't copy. The number is selected", 'คัดลอกไม่ได้ เลือกเบอร์ไว้ให้แล้ว') : siteText("Couldn't copy. The address is selected", 'คัดลอกไม่ได้ เลือกอีเมลไว้ให้แล้ว'), true);
    });
  });
})();

/**
 * Cookie settings: the footer button reopens the consent dialog, so a
 * choice made once can be looked at and changed later. It stays hidden
 * unless the consent script has loaded (a blocker or no network leaves it
 * out, rather than a button that does nothing).
 */
(function () {
  var btn = document.querySelector('[data-cookie-settings]');
  if (!btn) return;
  function ready() {
    if (window.Cookiebot && typeof window.Cookiebot.renew === 'function') btn.hidden = false;
  }
  ready();
  window.addEventListener('CookiebotOnLoad', ready);
  window.addEventListener('CookiebotOnConsentReady', ready);
  btn.addEventListener('click', function () {
    if (window.Cookiebot) window.Cookiebot.renew();
  });
})();

/**
 * The foot of an experience sheet leads on: close it, then go to Contact
 * once the sheet's history entry is gone (or the browser would put the
 * scroll back where the sheet was opened).
 */
document.addEventListener('click', function (e) {
  var link = e.target.closest && e.target.closest('.experience-sheet-link');
  if (!link) return;
  e.preventDefault();
  var close = document.querySelector('.experience-sheet.open .experience-sheet-close');
  if (close) close.click();
  overlayHistory.afterSettle(function () {
    var target = document.getElementById('contact');
    var reduce = window.__still === true;
    if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
});

(function () {
  if (!/FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|Messenger|MicroMessenger|TikTok|LinkedInApp|Twitter/i.test(navigator.userAgent)) return;
  function plain(root) {
    // Add to Contacts answers "Page not found" there; email and phone links
    // stay, and contact.js opens its contact sheet for them (v2.103.0)
    root.querySelectorAll('a[href$=".vcf"]').forEach(function (a) { a.hidden = true; });
  }
  plain(document);
  document.querySelectorAll('template').forEach(function (t) { plain(t.content); });
})();

(function () {
  if (!('IntersectionObserver' in window)) return;
  document.querySelectorAll('[data-card-scroller]').forEach(function (scroller) {
    var ahead = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.loading = 'eager';
        ahead.unobserve(entry.target);
      });
    }, { root: scroller, rootMargin: '0px 600% 0px 600%' });
    var near = new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) return;
      near.disconnect();
      scroller.querySelectorAll('img[loading="lazy"]').forEach(function (img) { ahead.observe(img); });
    }, { rootMargin: '600px 0px' });
    near.observe(scroller);
  });
})();

/**
 * FAQ: five questions show, "Show all" opens the rest (v2.104.0). Every
 * question stays in the page, so search engines and AI assistants read them all.
 */
(function () {
  document.querySelectorAll('.faq-more').forEach(function (btn) {
    var list = document.getElementById(btn.getAttribute('aria-controls'));
    if (!list) return;
    btn.addEventListener('click', function () {
      list.classList.remove('is-short');
      btn.setAttribute('aria-expanded', 'true');
      // keyboard focus goes to the first question that just appeared
      var next = list.querySelectorAll('details')[5];
      var s = next && next.querySelector('summary');
      if (s) s.focus({ preventScroll: true });
    });
  });
})();

/**
 * FAQ topics: "All" keeps the five-and-Show-all list; a topic shows all of
 * its questions. Questions are only hidden, never removed (search engines and
 * AI assistants still read all 14, and the FAQPage data is untouched).
 */
(function () {
  var box = document.querySelector('.faq-tabs');
  var list = document.getElementById('faq-list');
  if (!box || !list) return;
  var tabs = box.querySelectorAll('.faq-tab');
  var more = document.querySelector('.faq-more');
  box.hidden = false;
  box.addEventListener('click', function (e) {
    var tab = e.target.closest('.faq-tab');
    if (!tab) return;
    var cat = tab.getAttribute('data-cat'), all = cat === 'all';
    tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b === tab)); });
    list.querySelectorAll('details').forEach(function (d) {
      d.classList.toggle('faq-off', !all && d.getAttribute('data-cat') !== cat);
    });
    list.classList.toggle('is-filtered', !all);
    list.classList.toggle('is-short', all && !(more && more.getAttribute('aria-expanded') === 'true'));
  });
})();

// The most-read articles are a list now, not a carousel: no "slide 1 of 5"
document.querySelectorAll('#popular-items > li').forEach(function (li) {
  li.removeAttribute('aria-roledescription');
  li.removeAttribute('aria-label');
});

/**
 * v2.112.0 (owner, nine-skill audit): the home page's bar says where you
 * are. The link of the section being read turns black, as on apple.com, and
 * the globe takes you to the same section on the other language's page.
 */
(function () {
  var bar = document.querySelector('.site-bar-home');
  if (!bar) return;
  var links = bar.querySelectorAll('.site-bar-links a[href^="#"]');
  var lang = bar.querySelector('.site-bar-lang');
  var secs = document.querySelectorAll('main section[id]');
  var base = lang && lang.getAttribute('href');
  var ticking = false;
  function here() {
    var id = '';
    for (var i = 0; i < secs.length; i++) {
      var top = secs[i].getBoundingClientRect().top;
      if (top <= innerHeight * 0.35) id = secs[i].id; else if (top > 0) break;
    }
    return id;
  }
  function paint() {
    ticking = false;
    var id = here();
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('href') === '#' + id) links[i].setAttribute('aria-current', 'location');
      else links[i].removeAttribute('aria-current');
    }
    if (lang) lang.setAttribute('href', base + (id && id !== 'hero' ? '#' + id : ''));
  }
  addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(paint); }
  }, { passive: true });
  paint();
})();
