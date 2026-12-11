/**
 * Articles page (v2.105.0, owner: "use all five article styles on the articles page").
 * The daily automation writes one list, #blog-list, newest first. This script only
 * re-groups those same <li>s, so every article appears once and new ones flow in:
 *   1-3   the newest one large, the next two beside it (D)
 *   4-6   coloured cards in a row (B)
 *   7-9   tiles, three up (C)
 *   10-17 a two-column list with Show more after four (A)
 *   18+   a plain archive with the date first (E)
 * Without the script the list stays the plain grid.
 */
(function () {
  var list = document.getElementById('blog-list');
  if (!list) return;
  var items = [].slice.call(list.children);
  if (items.length < 4) return;
  var th = document.documentElement.lang === 'th';
  var W = th
    ? { b: 'น่าอ่าน', c: 'บทความเพิ่มเติม', a: 'บทความก่อนหน้า', e: 'คลังบทความ', more: 'ดูเพิ่มเติม' }
    : { b: 'Worth a read.', c: 'More articles.', a: 'Earlier articles.', e: 'Archive.', more: 'Show more' };
  var SVG = '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" focusable="false">';
  var ART = {
    sys: '<rect x="7" y="11" width="42" height="34" rx="6"/><circle cx="20" cy="24" r="5"/><path d="M12 38c1-5 4-7 8-7s7 2 8 7M34 22h9M34 29h9M34 36h5"/>',
    ai: '<path d="M9 13a6 6 0 0 1 6-6h26a6 6 0 0 1 6 6v17a6 6 0 0 1-6 6H24l-9 8v-8a6 6 0 0 1-6-6z"/><path d="M28 12.5c1 5 2.4 6.4 7.5 7.5-5.1 1.1-6.5 2.5-7.5 7.5-1-5-2.4-6.4-7.5-7.5 5.1-1.1 6.5-2.5 7.5-7.5z"/>',
    web: '<rect x="5" y="10" width="46" height="36" rx="6"/><path d="M5 19h46M12 14.5h1M17 14.5h1M22 14.5h1M13 27h18M13 34h12"/>'
  };
  items.forEach(function (li) {
    var a = li.querySelector('.blog-tile');
    var cat = li.querySelector('.blog-tile-category');
    if (!a || !cat) return;
    var t = cat.textContent;
    var k = /AI/.test(t) ? 'ai' : /Web|เว็บ/.test(t) ? 'web' : 'sys';
    var art = document.createElement('span');
    art.className = 'blog-art';
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = SVG + ART[k] + '</svg>';
    a.insertBefore(art, a.firstChild);
  });

  var hero = list.closest('.blog-list');
  hero.classList.add('is-composed');
  list.className = 'blog-feature';
  var after = hero, n = 0;
  function group(key, from, to) {
    var part = items.slice(from, to);
    if (!part.length) return null;
    n++;
    var sec = document.createElement('section');
    sec.className = 'blog-group blog-group-' + key;
    sec.setAttribute('aria-labelledby', 'blog-group-' + n);
    sec.innerHTML = '<div class="container"><h2 class="blog-group-title" id="blog-group-' + n + '">' + W[key] + '</h2><ul class="blog-' + key + '"></ul></div>';
    var ul = sec.querySelector('ul');
    part.forEach(function (li) { ul.appendChild(li); });
    after.parentNode.insertBefore(sec, after.nextSibling);
    after = sec;
    return ul;
  }
  group('b', 3, 6);
  group('c', 6, 9);
  var older = group('a', 9, 17);
  group('e', 17, items.length);

  // the two-column list shows four, "Show more" brings the rest
  if (older && older.children.length > 4) {
    older.id = 'blog-older';
    [].slice.call(older.children, 4).forEach(function (li) { li.hidden = true; });
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'blog-more-button';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'blog-older');
    btn.textContent = W.more;
    btn.addEventListener('click', function () {
      var next = older.children[4];
      [].forEach.call(older.children, function (li) { li.hidden = false; });
      btn.remove();
      var link = next && next.querySelector('a');
      if (link) link.focus();
    });
    older.parentNode.appendChild(btn);
  }
})();
