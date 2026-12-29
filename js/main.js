/* shared by every page: menu, smooth scroll, cursor, about timeline, files list */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 0.7 });
  var App = window.App = { $: $, $$: $$, calm: calm, fine: fine, lenis: null };

  App.icon = function (n, c) { return '<svg class="ic ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  App.esc = function (s) { var e = d.createElement('i'); e.textContent = s == null ? '' : s; return e.innerHTML.replace(/"/g, '&quot;'); };

  /* ---- contact details, socials and CV: one place (content.js) feeds every link ---- */
  var C = SITE.contact || {}, wa = String(C.whatsapp || '').replace(/\D/g, '');
  var each = function (sel, fn) { $$(sel).forEach(fn); };
  if (wa) {
    each('a[href*="wa.me/"]', function (a) { a.href = a.getAttribute('href').replace(/wa\.me\/\d+/, 'wa.me/' + wa); });
    each('.ways a[href*="wa.me/"] bdi', function (b) { b.textContent = wa.indexOf('964') === 0 && wa.length === 13 ? '0' + wa.slice(3, 6) + ' ' + wa.slice(6, 9) + ' ' + wa.slice(9) : '+' + wa; });
  }
  if (C.email) { each('a[href^="mailto:"]', function (a) { a.href = 'mailto:' + C.email; }); each('.ways a[href^="mailto:"] bdi', function (b) { b.textContent = C.email; }); }
  if (SITE.instagram) each('a[href*="instagram.com/"]', function (a) { a.href = 'https://www.instagram.com/' + SITE.instagram; });
  if (C.telegram) each('a[href*="//t.me/"]', function (a) { a.href = 'https://t.me/' + C.telegram; });
  if (C.youtube) each('a[href*="youtube.com/"]', function (a) { a.href = C.youtube; });
  if (SITE.cv) each('a[href$=".pdf"][download]', function (a) { a.href = SITE.cv; });

  /* ---- smooth scroll (desktop only, one RAF owner) ---- */
  if (!calm && fine && window.Lenis) {
    var l = App.lenis = new Lenis({ autoRaf: false, anchors: { offset: -72 }, lerp: 0.12 });
    l.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { l.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---- mobile menu ---- */
  var burger = $('.burger'), sheet = $('#sheet');
  function menu(open) {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'سد القائمة' : 'القائمة');
    sheet.hidden = !open;
    d.body.style.overflow = open ? 'hidden' : '';
    $('#main').inert = open;
    if (open && !calm) gsap.from($$('li', sheet), { y: 24, opacity: 0, stagger: 0.05, duration: 0.5 });
  }
  burger.addEventListener('click', function () { menu(sheet.hidden); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) { menu(false); burger.focus(); } });
  sheet.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', function (e) { if (e.matches && !sheet.hidden) menu(false); });

  /* ---- cursor: turns into the editing tool that fits what is under it ---- */
  if (fine && !calm) {
    var cur = $('.cur'), tag = $('.cur-tag');
    var set = function (t, label) { if (cur.dataset.t !== t) cur.dataset.t = t; if (tag.textContent !== label) tag.textContent = label; };
    var tx = gsap.quickTo(tag, 'x', { duration: 0.35 }), ty = gsap.quickTo(tag, 'y', { duration: 0.35 }), px = 0, py = 0;
    var pick = function (el) {
      if (!el || !el.closest) return;
      if (el.closest('input,textarea,select,iframe')) return set('text', '');
      if (el.closest('a,button') && !el.closest('.sr-play') && !el.closest('.svc:not(.on)')) return set('link', '');
      var z = el.closest('[data-tool]');
      if (z) return set(z.dataset.tool, z.dataset.tag || '');
      if (el.closest('.hero')) return set('arrow', App.heroTag ? App.heroTag(px, py) : '');
      set('arrow', '');
    };
    App.retag = function () { pick(d.elementFromPoint(px, py)); };
    addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (!root.classList.contains('has-cur')) root.classList.add('has-cur');
      var dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
      cur.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)';
      tx(Math.max(-14, Math.min(14, -dx * 0.5))); ty(Math.max(-14, Math.min(14, -dy * 0.5)));
      pick(e.target);
    }, { passive: true });
    d.addEventListener('mouseleave', function () { root.classList.remove('has-cur'); });
  }

  /* ---- about: the process is a timeline, scroll moves the playhead ---- */
  var tl = $('.tl');
  if (tl) {
    var clips = $$('.tl-c'), head = $('.tl-head'), mm = gsap.matchMedia();
    var light = function (p) { clips.forEach(function (c, i) { c.classList.toggle('on', p >= i / clips.length + 0.01); }); };
    if (calm) { clips.forEach(function (c) { c.classList.add('on'); }); head.style.display = 'none'; }
    else {
      mm.add('(min-width: 901px)', function () {
        ScrollTrigger.create({ trigger: tl, start: 'top 78%', end: 'bottom 45%', scrub: 0.4,
          animation: gsap.fromTo(head, { x: 0 }, { x: function () { return -tl.offsetWidth; }, ease: 'none' }),
          onUpdate: function (s) { light(s.progress); }, invalidateOnRefresh: true });
      });
      mm.add('(max-width: 900px)', function () {
        ScrollTrigger.create({ trigger: tl, start: 'top 60%', end: 'bottom 60%', scrub: 0.2,
          animation: gsap.fromTo(head, { scaleY: 0 }, { scaleY: 1, ease: 'none' }),
          onUpdate: function (s) { light(s.progress); } });
      });
    }
  }

  /* ---- files page ---- */
  var list = $('.lib-list');
  if (list) {
    var files = SITE.files || [];
    if (!files.length) $('.lib-empty').hidden = false;
    else {
      var bar = $('.lib-bar'), q = $('input', bar), chips = $('.chips', bar), type = '';
      bar.hidden = files.length < 4;
      var types = files.map(function (f) { return f.type; }).filter(function (t, i, a) { return t && a.indexOf(t) === i; });
      if (types.length > 1) chips.innerHTML = [''].concat(types).map(function (t) { return '<button type="button" aria-pressed="' + (!t) + '" data-v="' + App.esc(t) + '">' + (t ? App.esc(t) : 'الكل') + '</button>'; }).join('');
      var draw = function () {
        var s = q.value.trim().toLowerCase();
        var r = files.filter(function (f) { return (!type || f.type === type) && (!s || (f.title + ' ' + (f.note || '')).toLowerCase().indexOf(s) > -1); });
        list.innerHTML = r.map(function (f) {
          var ext = /^https?:/i.test(f.href);
          return '<li><a href="' + App.esc(f.href) + '" ' + (ext ? 'target="_blank" rel="noopener"' : 'download="' + App.esc(f.name || '') + '"') + '>' + App.icon(ext ? 'link' : 'file-text') + '<span><b>' + App.esc(f.title) + '</b>' + (f.note ? '<small>' + App.esc(f.note) + '</small>' : '') + '</span><span>' + (ext ? 'افتح الرابط' : 'تحميل') + '</span></a></li>';
        }).join('');
        $('.lib-none').hidden = r.length > 0;
      };
      q.addEventListener('input', draw);
      chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; type = b.dataset.v; $$('button', chips).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); });
      draw();
    }
  }

  /* ---- courses: the last letter stretches out once ---- */
  var soon = $('.soon .sw');
  if (soon && !calm) gsap.fromTo(soon, { '--long': 0 }, { '--long': innerWidth > 760 ? 420 : 0, duration: 1.4, delay: 0.3, ease: 'power3.inOut' });

  d.fonts && d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
