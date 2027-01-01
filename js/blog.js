/* the blog: a grid of posts, each opens in a window over the page. The address keeps #id, so any post can be shared */
(function () {
  'use strict';
  var d = document, A = window.App, $ = A.$, $$ = A.$$, esc = A.esc, posts = SITE.files || [];
  // posts.py gives each post its own page and writes the links here; a post it has not seen yet opens by #id
  var pages = {}; $$('.posts .post').forEach(function (a) { pages[a.dataset.id] = a.getAttribute('href'); });
  var MON = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  var grid = $('.posts'), dlg = $('.post-d'), box = $('.post-box'), cur = $('.cur'), home = cur && cur.parentNode, opener;
  function date(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? '<time datetime="' + s + '">' + +m[3] + ' ' + MON[m[2] - 1] + ' ' + m[1] + '</time>' : ''; }
  function isLink(p) { return /^https?:/i.test(p.href || ''); }
  function kind(p) { return p.type || (!p.href ? 'مقال' : isLink(p) ? 'رابط' : 'ملف'); }
  function pic(p, k) { var s = (p.images || [])[0]; return s ? '<img src="' + esc(s) + '" alt="" ' + (k ? 'loading="lazy" ' : '') + 'decoding="async">' : A.icon(!p.href ? 'book-open' : isLink(p) ? 'link' : 'file-text'); }
  // plain text with a little shape: "## heading", "- item", [words](https://link)
  function inline(s) {
    return esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,،)])/g, function (_, t, u, raw) { return '<a href="' + (u || raw) + '" target="_blank" rel="noopener">' + (t || '<bdi>' + raw + '</bdi>') + '</a>'; });
  }
  function text(s) {
    var o = '', li = [], p = [], end = function () { if (li.length) o += '<ul>' + li.join('') + '</ul>'; if (p.length) o += '<p>' + p.join('<br>') + '</p>'; li = []; p = []; };
    String(s || '').split(/\r?\n/).forEach(function (l) {
      l = l.trim();
      if (!l) end(); else if (/^#+ /.test(l)) { end(); o += '<h3>' + inline(l.replace(/^#+ /, '')) + '</h3>'; }
      else if (/^[-•] /.test(l)) { if (p.length) end(); li.push('<li>' + inline(l.slice(2)) + '</li>'); }
      else { if (li.length) end(); p.push(inline(l)); }
    }); end(); return o;
  }

  /* ---- the sheets in the hero drift apart with the mouse ---- */
  if (A.fine && !A.calm) (function () {
    var hero = $('.bl-hero'), sh = $$('.bl-art .sh').map(function (g) { return { k: +g.dataset.d, x: gsap.quickTo(g, 'x', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(g, 'y', { duration: 0.9, ease: 'power3' }) }; });
    hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; sh.forEach(function (s) { s.x(x * s.k); s.y(y * s.k); }); });
    hero.addEventListener('pointerleave', function () { sh.forEach(function (s) { s.x(0); s.y(0); }); });
  })();

  /* ---- grid ---- */
  if (!posts.length) { $('.lib-empty').hidden = false; }
  else {
    var bar = $('.lib-bar'), q = $('input', bar), chips = $('.chips', bar), type = '';
    bar.hidden = posts.length < 4;
    var types = posts.map(kind).filter(function (t, i, a) { return a.indexOf(t) === i; });
    if (types.length > 1) chips.innerHTML = [''].concat(types).map(function (t) { return '<button type="button" aria-pressed="' + !t + '" data-v="' + esc(t) + '">' + (t ? esc(t) : 'الكل') + '</button>'; }).join('');
    var draw = function () {
      var s = q.value.trim().toLowerCase();
      var r = posts.filter(function (p) { return (!type || kind(p) === type) && (!s || (p.title + ' ' + (p.note || '') + ' ' + (p.body || '')).toLowerCase().indexOf(s) > -1); });
      grid.classList.toggle('one', posts.length === 1);
      grid.innerHTML = r.map(function (p, i) {
        return '<li><a class="post" href="' + esc(pages[p.id] || '#' + p.id) + '" data-id="' + esc(p.id) + '" aria-haspopup="dialog"><span class="post-pic">' + pic(p, i > 2) + '</span><span class="post-tx"><span class="post-m"><i>' + esc(kind(p)) + '</i>' + date(p.date) + '</span><b>' + esc(p.title) + '</b>' + (p.note ? '<span class="post-n">' + esc(p.note) + '</span>' : '') + '</span></a></li>';
      }).join('');
      $('.lib-none').hidden = r.length > 0; ScrollTrigger.refresh();
    };
    q.addEventListener('input', draw);
    chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; type = b.dataset.v; $$('button', chips).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); });
    draw();
  }

  /* ---- the window ---- */
  function show(id) {
    var p = posts.filter(function (x) { return x.id === id; })[0]; if (!p) return false;
    var im = p.images || [], pdf = /\.pdf$/i.test(p.href || ''), act = '';
    if (p.href) act = isLink(p) ? '<a class="btn btn-orange" href="' + esc(p.href) + '" target="_blank" rel="noopener">' + A.icon('external-link') + '<span>افتح الرابط</span></a>'
      : '<a class="btn btn-orange" href="' + esc(p.href) + '" download="' + esc(p.name || '') + '">' + A.icon('download') + '<span>حمّل الملف</span></a>' + (pdf ? '<a class="btn btn-line" href="' + esc(p.href) + '" target="_blank" rel="noopener">' + A.icon('book-open') + '<span>اقراه بالمتصفح</span></a>' : '');
    box.innerHTML = '<button class="post-x" type="button" aria-label="سد النافذة">' + A.icon('x') + '</button><div class="post-top' + (im.length ? '' : ' bare') + '">' +
      (im.length ? '<div class="post-im"' + (im.length > 1 ? ' tabindex="0" role="group" aria-label="صور، اسحب للجانب"' : '') + '>' + im.map(function (s) { return '<img src="' + esc(s) + '" alt="' + esc(p.title) + '" decoding="async">'; }).join('') + '</div>' : '') +
      '<div class="post-h"><p class="post-m"><i>' + esc(kind(p)) + '</i>' + date(p.date) + '</p><h2 id="post-t" tabindex="-1">' + esc(p.title) + '</h2>' + (p.note ? '<p class="post-n">' + esc(p.note) + '</p>' : '') + '<div class="btns">' + act + '<button class="btn btn-line post-s" type="button" data-id="' + esc(p.id) + '">' + A.icon('share-2') + '<span>شارك</span></button></div></div></div>' +
      (p.body ? '<div class="post-b">' + text(p.body) + '</div>' : '');
    if (!dlg.open) { dlg.showModal(); if (A.lenis) A.lenis.stop(); d.documentElement.classList.add('lock'); if (cur) dlg.appendChild(cur); }
    box.scrollTop = 0; $('#post-t').focus({ preventScroll: true }); return true;
  }
  function url(id) { return location.pathname + location.search + (id ? '#' + id : ''); }
  grid.addEventListener('click', function (e) {
    var a = e.target.closest('.post'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation(); opener = a.dataset.id; history.pushState({ post: 1 }, '', url(opener)); show(opener);
  });
  function shut() { if (history.state && history.state.post) history.back(); else { history.replaceState(null, '', url('')); dlg.close(); } }
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });
  dlg.addEventListener('close', function () {
    if (A.lenis) A.lenis.start(); d.documentElement.classList.remove('lock'); if (cur) home.appendChild(cur);
    var a = opener && $$('.post', grid).filter(function (x) { return x.dataset.id === opener; })[0]; if (a) a.focus({ preventScroll: true });
  });
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.closest('.post-x')) return shut();
    var s = e.target.closest('.post-s'); if (!s) return;
    var u = new URL(pages[s.dataset.id] || location.href, location.href).href, say = function (t) { $('span', s).textContent = t; setTimeout(function () { $('span', s).textContent = 'شارك'; }, 2500); };
    if (navigator.share && !A.fine) navigator.share({ title: $('#post-t').textContent, url: u }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { say('انتسخ الرابط'); }, function () { say('ما انتسخ'); });
    else say('انسخه من فوك');
  });
  function route() { var id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) {} if (!(id && show(id)) && dlg.open) dlg.close(); }
  addEventListener('popstate', route); route();
})();
