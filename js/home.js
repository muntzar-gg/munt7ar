(function () {
  'use strict';
  var A = window.App, $ = A.$, $$ = A.$$, calm = A.calm, fine = A.fine, S = window.SITE, d = document;
  var small = matchMedia('(max-width: 760px), (max-width: 1100px) and (max-aspect-ratio: 1/1)');
  var clamp = gsap.utils.clamp;

  /* ================= splash + hero ================= */
  var splash = $('.splash'), hero = $('.hero'), ha = $('.h-a'), hb = $('.h-b');
  var seen = false; try { seen = sessionStorage.getItem('seen') === '1'; sessionStorage.setItem('seen', '1'); } catch (e) {}
  var need = $$('.hero img').map(function (i) { return i.complete ? 1 : new Promise(function (r) { i.onload = i.onerror = r; }); });
  if (d.fonts) need.push(d.fonts.load('80px Zain', 'من الفكرة').catch(function () {}));
  var got = 0;
  need.forEach(function (p) { Promise.resolve(p).then(function () { splash.style.setProperty('--p', ++got / need.length); }); });
  Promise.race([Promise.all(need), new Promise(function (r) { setTimeout(r, 3500); })]).then(function () {
    setTimeout(function () { splash.classList.add('off'); enter(); }, seen || calm ? 0 : 450);
  });

  var live = false; // mouse play starts after the entrance
  function enter() {
    if (calm) return;
    var m = small.matches;
    var t = gsap.timeline({ onComplete: function () { live = true; } });
    t.from('.glow', { scale: 0.2, opacity: 0, duration: 1.5, ease: 'power2.out' }, 0)
     .from('.hero-me', { y: 60, opacity: 0, duration: 1.1 }, 0.15)
     .from('.h-a,.h-b', { opacity: 0, duration: 0.4 }, 0.55);
    if (!m) { // both halves come out from behind him, stretched, and settle on their side
      t.fromTo(ha, { x: '-15vw', '--a': 260 }, { x: 0, '--a': 0, duration: 1.4 }, 0.55)
       .fromTo(hb, { x: '15vw', '--b': 260 }, { x: 0, '--b': 0, duration: 1.4 }, 0.55);
    }
    t.from('.hero-ui > *', { y: 20, opacity: 0, stagger: 0.09, duration: 0.6 }, m ? 0.8 : 1.5);
  }

  if (fine && !calm) {
    var q = function (s, p, dur) { return gsap.quickTo(s, p, { duration: dur, ease: 'power3.out' }); };
    var bx = q('.hero-bg', 'x', 1.1), by = q('.hero-bg', 'y', 1.1), mx = q('.hero-me', 'x', 0.9), my = q('.hero-me', 'y', 0.9),
        gx = q('.glow', 'x', 1.4), gy = q('.glow', 'y', 1.4), st = { a: 0, b: 0 };
    hero.addEventListener('pointermove', function (e) {
      if (!live || small.matches) return;
      var x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1;
      bx(-x * 16); by(-y * 8); mx(x * 12); my(Math.max(0, y * 7)); gx(x * innerWidth * 0.2); gy(y * innerHeight * 0.14);
      // the half on the mouse side stretches, inside its own column
      gsap.to(st, { a: clamp(0, 45, x * 60), b: clamp(0, 45, -x * 60), duration: 0.9, overwrite: true, onUpdate: function () {
        ha.style.setProperty('--a', st.a.toFixed(1)); hb.style.setProperty('--b', st.b.toFixed(1));
      } });
    });
    var stage = $('.stage');
    A.heroTag = function (x, y) {
      var r = stage.getBoundingClientRect(), u = (x - r.left) / r.width, v = (y - r.top) / r.height;
      if (u > 0.37 && u < 0.64 && v > 0.14) return 'منتظر';
      if (u > 0.22 && u < 0.40 && v > 0.52 && v < 0.84) return 'Editing';
      if (u > 0.34 && u < 0.43 && v > 0.32 && v < 0.52) return 'Lighting';
      if (u > 0.22 && u < 0.33 && v > 0.27 && v < 0.54) return 'Sound Design';
      if (u > 0.68 && u < 0.81) return 'Photography';
      if (u > 0.60 && u < 0.68 && v > 0.52) return 'Motion';
      return '';
    };
  }
  if (!calm) gsap.to('.hero h1', { yPercent: 38, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });

  /* ================= showreel ================= */
  (function () {
    if (S.showreel.hidden) return; // switched off: the section stays hidden and the hero points at the reels
    $('#showreel').hidden = false; $$('[data-show]').forEach(function (a) { a.href = '#showreel'; }); $('.btn[data-show] span').innerHTML = 'شاهد الـ<bdi>Reel</bdi>';
    var box = $('.sr'), media = $('.sr-media'), btn = $('.sr-play'), v = (S.showreel.vimeo || '').trim();
    media.innerHTML = '<img src="' + A.esc(S.showreel.poster) + '" width="1920" height="1080" loading="lazy" decoding="async" alt="">';
    var frame = function (p) {
      var id = v.split('/'), src = 'https://player.vimeo.com/video/' + encodeURIComponent(id[0]) + '?' + (id[1] ? 'h=' + encodeURIComponent(id[1]) + '&' : '') + p;
      var f = d.createElement('iframe'); f.src = src; f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = 'شوريل منتظر احمد'; f.loading = 'lazy';
      var old = $('iframe', media); if (old) old.remove(); media.appendChild(f); return f;
    };
    var dim = {}; // the box takes the video's own shape, so a wide cut has no black bars
    addEventListener('message', function (e) {
      var f = $('iframe', media), m = e.data; if (e.origin !== 'https://player.vimeo.com' || !f || e.source !== f.contentWindow) return;
      try { if (typeof m === 'string') m = JSON.parse(m); } catch (x) { return; }
      if (m.event === 'ready' || m.method === 'ping') f.classList.add('on'); // Vimeo answered: until then the picture stays
      if (m.event === 'ready') ['getVideoWidth', 'getVideoHeight'].forEach(function (k) { f.contentWindow.postMessage({ method: k }, e.origin); });
      if (m.method === 'getVideoWidth') dim.w = +m.value; if (m.method === 'getVideoHeight') dim.h = +m.value;
      if (dim.w && dim.h) { box.style.aspectRatio = Math.min(2.4, Math.max(1.33, dim.w / dim.h)); dim = {}; ScrollTrigger.refresh(); }
    });
    if (!v) { box.classList.add('empty'); box.dataset.tag = 'قريباً'; btn.disabled = true; btn.setAttribute('aria-label', 'الشوريل قريب يجهز'); $('.sr-soon').hidden = false; }
    else {
      if (!calm) new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { o.disconnect(); if (!box.classList.contains('playing')) { var bg = frame('background=1&muted=1&loop=1&autoplay=1&dnt=1'); bg.className = 'bg'; bg.onload = function () { bg.contentWindow.postMessage({ method: 'ping' }, 'https://player.vimeo.com'); }; } } }, { rootMargin: '200px' }).observe(box);
      btn.addEventListener('click', function () { box.classList.add('playing'); delete box.dataset.tool; frame('autoplay=1&muted=0&title=0&byline=0&portrait=0&color=F15A24&dnt=1').focus(); });
    }
    if (!calm) gsap.matchMedia().add('(min-width: 761px)', function () {
      gsap.fromTo(box, { scale: 0.72, borderRadius: 60 }, { scale: 1, borderRadius: 36, ease: 'none', scrollTrigger: { trigger: box, start: 'top 95%', end: 'center 55%', scrub: 0.5 } });
    });
  })();

  /* ================= reels ================= */
  (function () {
    var flow = $('.flow'), inn = $('.flow-in'), title = $('.flow-t'), L = S.reels || [], one = L.length < 2, n, pos = 0, target = 0, W = 300, visible = false;
    while (L.length > 1 && L.length < 5) L = L.concat(S.reels); // a short list repeats so the ring never has a hole
    n = L.length;
    if (!n) { $('.reels').hidden = true; return; }
    var ui = function (r) { // the post, the way it looks inside the app
      return '<div class="ig" dir="ltr" aria-hidden="true"><div><div class="ig-u"><img src="assets/img/avatar.webp" width="112" height="112" alt=""><span>' + A.esc(S.instagram) + '</span><i>Follow</i></div><p><bdi>' + A.esc(r.title) + '</bdi></p><div class="ig-m">' + A.icon('music-2') + '<span>' + A.esc(S.instagram) + ' · Original audio</span></div></div>' +
        '<div class="ig-a">' + ['heart', 'message-circle', 'repeat-2', 'send', 'ellipsis'].map(function (k) { return A.icon(k); }).join('') + '<img src="' + A.esc(r.poster) + '" width="60" height="60" alt=""></div></div>';
    };
    inn.innerHTML = L.map(function (r, i) {
      return '<article class="rl" data-i="' + i + '"><img src="' + A.esc(r.poster) + '" width="540" height="960" loading="lazy" decoding="async" alt="' + A.esc(r.title) + '" draggable="false">' +
        (r.video ? '<video muted loop playsinline preload="none" data-src="' + A.esc(r.video) + '" poster="' + A.esc(r.poster) + '"></video>' : '') + ui(r) + '<i class="shade"></i></article>';
    }).join('');
    var cards = $$('.rl', inn), last = -1, down = null;
    var mod = function (a) { return ((a % n) + n) % n; };
    var off = function (i) { var o = mod(i - pos + n / 2) - n / 2; return o; };
    function measure() { W = cards[0].offsetWidth; }
    function render() {
      cards.forEach(function (c, i) {
        var o = off(i), a = Math.abs(o), s = Math.sign(o), k = Math.min(a, 1);
        // RTL: the next reel waits on the left
        var x = -s * (k * (W * 1.08 + 14) + Math.max(0, a - 1) * W * 0.86);
        c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + (-120 * k - 60 * Math.max(0, a - 1)).toFixed(1) + 'px) rotateY(' + (s * k * 26).toFixed(2) + 'deg)';
        c.style.opacity = clamp(0, 1, (n / 2 - a) * 2.2);
        c.style.zIndex = 40 - Math.round(a * 10);
        c.lastElementChild.style.opacity = (0.5 * k).toFixed(2);
      });
      var now = mod(Math.round(pos)); since = 0;
      if (now !== last) { last = now; title.textContent = L[now].title; vids(); }
    }
    function vids() { // reels play in place, always muted; far ones stay unloaded
      cards.forEach(function (c, i) {
        var v = $('video', c); if (!v) return;
        if (visible && Math.abs(off(i)) < (innerWidth > 760 ? 3.6 : 1.6) && !calm) { if (!v.src) { v.muted = true; v.src = v.dataset.src; } v.play().catch(function () {}); } else if (!v.paused) v.pause();
      });
    }
    var tw, since = 0, hold = false;
    // turns by itself; waits only while someone is dragging it or is on it with the keyboard
    gsap.ticker.add(function (t, dt) {
      if (one || calm || hold || down || !visible || d.hidden || (tw && tw.isActive())) return;
      since += dt / 1000;
      var cv = $('video', cards[mod(Math.round(pos))]); // a reel stays until it has been seen whole
      if (since > (cv ? cv.duration || 7 : 3.2)) { since = 0; go(Math.round(pos) + 1); }
    });
    // iPhone low power mode refuses autoplay until the first touch
    addEventListener('touchend', function () { vids(); }, { once: true, passive: true });
    flow.addEventListener('focus', function () { hold = flow.matches(':focus-visible'); }); flow.addEventListener('blur', function () { hold = false; });
    function go(t) { if (one) t = 0; target = t; tw && tw.kill(); var o = { p: pos }; tw = gsap.to(o, { p: target, duration: calm ? 0 : 0.7, onUpdate: function () { pos = o.p; render(); }, onComplete: function () { pos = mod(target); target = pos; render(); vids(); } }); }
    var moved = 0;
    flow.addEventListener('pointerdown', function (e) { if (e.button) return; tw && tw.kill(); down = { x: e.clientX, p: pos, t: e.timeStamp, lx: e.clientX, v: 0 }; moved = 0; });
    addEventListener('pointermove', function (e) {
      if (!down) return; var dx = e.clientX - down.x; moved = Math.max(moved, Math.abs(dx));
      down.v = (e.clientX - down.lx) / Math.max(1, e.timeStamp - down.t); down.lx = e.clientX; down.t = e.timeStamp;
      pos = down.p + dx / (W * 1.06); render();
    }, { passive: true });
    var up = function (e) {
      if (!down) return; var v = down.v; down = null;
      if (moved < 6) { // a tap on a side card brings it to the centre
        var c = e.type === 'pointerup' && e.target.closest && e.target.closest('.rl');
        return go(Math.round(pos) + (c ? Math.round(off(+c.dataset.i)) : 0));
      }
      go(Math.round(pos + clamp(-0.6, 0.6, v * 0.6)));
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    flow.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(pos) + 1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(pos) - 1); } });
    $$('.flow-nav [data-dir]').forEach(function (b) { b.addEventListener('click', function () { go(Math.round(target) + +b.dataset.dir); }); });
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; vids(); }, { threshold: 0.15 }).observe(flow);
    addEventListener('resize', function () { measure(); render(); });
    measure(); render();
  })();

  /* ================= services ================= */
  (function () {
    var list = $$('.svc');
    list.forEach(function (s) {
      var b = $('h3 button', s);
      var open = function () { list.forEach(function (o) { var on = o === s; o.classList.toggle('on', on); $('h3 button', o).setAttribute('aria-expanded', on); }); };
      if (fine) { // the mouse opens it, a short wait skips the ones it only passes over
        var wait;
        s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && innerWidth > 900) wait = setTimeout(open, 90); });
        s.addEventListener('pointerleave', function () { clearTimeout(wait); });
      }
      b.addEventListener('click', function () {
        open();
        setTimeout(function () { ScrollTrigger.refresh(); if (!A.lenis && s.getBoundingClientRect().top < 84) window.scrollBy({ top: s.getBoundingClientRect().top - 92, behavior: calm ? 'auto' : 'smooth' }); }, 750);
      });
    });
    $$('[data-pick]').forEach(function (a) { a.addEventListener('click', function () { $('#f-s').value = a.dataset.pick; }); });
  })();

  /* ================= skills lab ================= */
  (function () {
    var scr = $('.lab-screen'), tabs = $$('.lab-tabs button'), cv = $('canvas', scr), cx = cv.getContext('2d'), F = window.FACE;
    var mode = 'mesh', w = 0, h = 0, on = false, touched = false, ax = 0, ay = 0, tx = 0, ty = 0, t0 = 0, grow = 0, ph = 0, drag = false;
    var TAGS = { mesh: ['scan', 'Mesh'], xray: ['scan', 'X-ray'], grade: ['eye', 'Color'], sound: ['hand', 'Scrub'] };
    var c0 = [0, 0, 0]; F.p.forEach(function (p) { c0[0] += p[0]; c0[1] += p[1]; c0[2] += p[2]; }); c0 = c0.map(function (v) { return v / F.p.length; });
    // edges sorted top to bottom, so the mesh "scans" down the face
    var E = F.e.slice().sort(function (a, b) { return F.p[a[0]][1] - F.p[b[0]][1]; });

    function size() { var r = scr.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; cv.width = w * k; cv.height = h * k; cx.setTransform(k, 0, 0, k, 0, 0); }
    // image is 16:10 and object-fit: cover, map normalised image coords to the box
    function fit() { var s = Math.max(w / 16, h / 10); return { w: 16 * s, h: 10 * s, x: (w - 16 * s) / 2, y: (h - 10 * s) / 2 }; }

    function mesh() {
      var f = fit(), sy = Math.sin(ay), cy = Math.cos(ay), sx = Math.sin(ax), cX = Math.cos(ax), P = F.p.map(function (p) {
        var x = (p[0] - c0[0]) * f.w, y = (p[1] - c0[1]) * f.h, z = (p[2] - c0[2]) * f.w;
        var x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cX - z1 * sx, z2 = y * sx + z1 * cX, k = 1 - z2 / (f.w * 1.6);
        return [c0[0] * f.w + f.x + x1 * k, c0[1] * f.h + f.y + y1 * k, z2];
      });
      var m = Math.floor(E.length * grow), R = f.w * 0.05;
      [[0.95, 1.5], [0.42, 1]].forEach(function (L, near) {
        cx.beginPath();
        for (var i = 0; i < m; i++) { var a = P[E[i][0]], b = P[E[i][1]], fr = (a[2] + b[2]) / 2 < R * -0.25; if (fr === !near) { cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); } }
        cx.strokeStyle = 'rgba(255,' + (near ? 150 : 120) + ',' + (near ? 100 : 60) + ',' + L[0] + ')'; cx.lineWidth = L[1]; cx.stroke();
      });
      cx.fillStyle = '#fff'; [1, 33, 263, 61, 291, 152, 10].forEach(function (i) { if (grow > (F.p[i][1] - 0.2)) { cx.beginPath(); cx.arc(P[i][0], P[i][1], 3.2, 0, 7); cx.fill(); } });
      if (grow < 1) { var yy = P[E[Math.min(m, E.length - 1)][0]][1]; cx.fillStyle = '#fff'; cx.fillRect(c0[0] * f.w + f.x - f.w * 0.1, yy, f.w * 0.2, 2); }
    }
    /* sound: three real layers. The playhead plays them, moving over the timeline scrubs them like an editing app */
    var N = 150, DUR = 9.6, amp = ['ffflkhlhllikkjgkijmnmiljiiinijjihhkiiijnklllmlkmlmnnonnopqqqpppopouoqrppvrrsssuwuzwvvwvquvysuvosqsolmokokoqlnjniiiklhiiigjeeeedgfajifmhcbdbiccadgaebie',
      'toljgedb98766544332u7t7t75v7s8x76s755432222246bdkjllnmnnrqjheca98765544322221859521yzh876544333344567888ccbdfegjutqojhfdca876654433222369dfgiiga654432',
      'gedbdgfgjkkjhdggffjkjijlkigfjjhgiggghwtnhgkjhhklkkilkjkkzvrklmhgjonmljonmilypjhgieffllljgljjiuzpllmmlifkiihkkigjxwkecjgghlllkhkijigzsliknqollifefljiig'].map(function (s) { return s.split('').map(function (c) { return parseInt(c, 36) / 35; }); });
    var NAMES = ['أجواء', 'مؤثرات', 'موسيقى'], COL = ['#FFE7D5', '#F15A24', '#FFFFFF'], ROW = [0.18, 0.44, 0.7], focus = -1;
    var ac, buf, rev, gains, master, src = [], from = 0, want = true, hold = false, holdT, lastG = 0, lastP = 0, loading = false, sbtn = $('.l-snd button', scr);
    function b64(u) { var s = atob(u.split(',')[1]), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
    function wake() { // needs a click or a tap first, that is the browser's rule
      if (!ac) {
        var X = window.AudioContext || window.webkitAudioContext; if (!X) return; ac = new X();
        master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
        gains = NAMES.map(function () { var g = ac.createGain(); g.connect(master); return g; });
      }
      if (ac.state !== 'running') ac.resume().then(sync, function () {});
      if (buf || loading) return; loading = true;
      var s = d.createElement('script'); s.src = 'js/sound.js?v=89e12a3a'; s.onerror = function () { loading = false; };
      s.onload = function () {
        Promise.all([SND.amb, SND.sfx, SND.mus].map(function (u) { return new Promise(function (ok, no) { ac.decodeAudioData(b64(u), ok, no); }); })).then(function (b) {
          buf = b; window.SND = null;
          rev = b.map(function (x) { var r = ac.createBuffer(1, x.length, x.sampleRate), o = r.getChannelData(0), q = x.getChannelData(0); for (var i = 0, n = q.length; i < n; i++) o[i] = q[n - 1 - i]; return r; });
          sync();
        }, function () { loading = false; });
      }; d.body.appendChild(s);
    }
    function hush() { src.forEach(function (s) { s.g.gain.setTargetAtTime(0, ac.currentTime, 0.012); s.stop(ac.currentTime + 0.08); }); src = []; }
    function sync() { // play or stop, whichever the moment asks for
      if (!ac || !buf) return;
      var go = want && on && mode === 'sound' && !hold && !d.hidden && ac.state === 'running';
      if (go === src.length > 0) return;
      if (!go) return hush();
      from = ac.currentTime - ph * DUR;
      src = buf.map(function (b, i) { var s = ac.createBufferSource(), g = s.g = ac.createGain(); s.buffer = b; s.loop = true; s.loopEnd = Math.min(DUR, b.duration); g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, 0.02); s.connect(g); g.connect(gains[i]); s.start(0, ph * s.loopEnd); return s; });
    }
    function grain() { // a short slice under the playhead: forwards or backwards, faster hand means higher pitch
      if (!ac || !buf || !want || ac.state !== 'running') return;
      var now = ac.currentTime, dt = now - lastG, dp = (ph - lastP) * DUR; if (dt < 0.045 || Math.abs(dp) < 0.004) return;
      lastG = now; lastP = ph; var back = dp < 0, rate = clamp(0.55, 1.9, Math.abs(dp) / Math.min(dt, 0.2)), len = 0.13;
      (back ? rev : buf).forEach(function (b, i) {
        var s = ac.createBufferSource(), g = ac.createGain(), at = clamp(0, b.duration - 0.3, back ? b.duration - ph * DUR : ph * DUR); s.buffer = b; s.playbackRate.value = rate;
        g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.9, now + 0.02); g.gain.setValueAtTime(0.9, now + len - 0.05); g.gain.linearRampToValueAtTime(0, now + len);
        s.connect(g); g.connect(gains[i]); s.start(now, at); s.stop(now + len + 0.02);
      });
    }
    function solo(i) { if (i === focus) return; focus = i; if (gains) gains.forEach(function (g, k) { g.gain.setTargetAtTime(i < 0 || i === k ? 1 : 0.22, ac.currentTime, 0.05); }); }
    function release() { clearTimeout(holdT); hold = false; sync(); }
    function scrub(e, r) {
      var lab = Math.max(70, r.width * 0.13), v = (e.clientY - r.top) / r.height;
      ph = clamp(0, 0.999, (r.right - e.clientX - r.width * 0.05 - lab) / (r.width * 0.9 - lab));
      solo(v > 0.86 ? -1 : v < 0.31 ? 0 : v < 0.57 ? 1 : 2);
      if (!hold) { hold = true; lastP = ph; lastG = 0; sync(); }
      grain(); clearTimeout(holdT); if (!drag) holdT = setTimeout(release, 420);
    }
    sbtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    sbtn.addEventListener('click', function () { want = !want; sbtn.setAttribute('aria-pressed', want); if (want) wake(); sync(); });
    d.addEventListener('visibilitychange', function () { sync(); });
    function snd() {
      var pad = w * 0.05, lab = Math.max(70, w * 0.13), W = w - pad * 2 - lab, rh = h * 0.17;
      cx.font = '600 ' + Math.max(15, w * 0.021) + 'px Kaff, Tahoma'; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.direction = 'rtl';
      for (var r = 0; r < 3; r++) {
        var y = ROW[r] * h, dim = focus < 0 || focus === r ? 1 : 0.4; cx.fillStyle = COL[r]; cx.globalAlpha = dim; cx.fillText(NAMES[r], w - pad, y);
        for (var i = 0; i < N; i++) { var u = i / N, near = Math.exp(-Math.pow((u - ph) * 14, 2)), a = Math.max(3, amp[r][i] * rh * (0.72 + near * 0.6)), x = w - pad - lab - u * W; cx.globalAlpha = (u < ph ? 1 : 0.38) * dim; cx.fillRect(x, y - a / 2, Math.max(1.5, W / N * 0.55), a); }
      }
      cx.globalAlpha = 1; cx.fillStyle = '#fff'; var X = w - pad - lab - ph * W; cx.fillRect(X - 1, h * 0.05, 2, h * 0.78); cx.beginPath(); cx.moveTo(X - 9, h * 0.03); cx.lineTo(X + 9, h * 0.03); cx.lineTo(X + 9, h * 0.055); cx.lineTo(X, h * 0.08); cx.lineTo(X - 9, h * 0.055); cx.fill();
      var f = Math.floor(ph * DUR * 25), z = function (n) { return ('0' + n).slice(-2); };
      cx.direction = 'ltr'; cx.textAlign = 'right'; cx.font = '600 ' + Math.max(15, w * 0.021) + 'px Kaff, Tahoma'; cx.fillText('00:00:' + z(Math.floor(f / 25)) + ':' + z(f % 25), w - pad, h * 0.915);
    }
    function tick(t) {
      if (!on) return;
      var dt = Math.min(0.05, t - t0); t0 = t;
      if (mode === 'mesh') { if (!touched && !calm) { ty = Math.sin(t * 0.9) * 0.3; tx = Math.sin(t * 0.6) * 0.1; } ax += (tx - ax) * 0.09; ay += (ty - ay) * 0.09; grow = calm ? 1 : Math.min(1, grow + dt / 1.3); cx.clearRect(0, 0, w, h); mesh(); }
      else if (mode === 'sound') { if (src.length) ph = ((ac.currentTime - from) / DUR) % 1; else if (want && !hold && !calm && !loading) ph = (ph + dt / DUR) % 1; cx.clearRect(0, 0, w, h); snd(); }
      else if (!touched && !calm) { if (mode === 'xray') { scr.style.setProperty('--x', 50 + Math.sin(t * 0.7) * 9 + '%'); scr.style.setProperty('--y', 40 + Math.cos(t * 0.9) * 8 + '%'); } else scr.style.setProperty('--s', 50 + Math.sin(t * 0.8) * 22 + '%'); }
    }
    function choose(b, focus) {
      mode = b.dataset.lab; tabs.forEach(function (x) { var s = x === b; x.setAttribute('aria-selected', s); x.tabIndex = s ? 0 : -1; });
      scr.dataset.mode = mode; scr.dataset.tool = TAGS[mode][0]; scr.dataset.tag = TAGS[mode][1]; scr.setAttribute('aria-labelledby', b.id);
      $('.lab-desc').textContent = $('span', b).textContent; touched = false; grow = 0; ph = 0; release(); solo(-1); if (mode === 'sound') wake(); cx.clearRect(0, 0, w, h); size(); if (focus) b.focus();
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { choose(b); });
      b.addEventListener('keydown', function (e) { var k = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); choose(tabs[(i + k + tabs.length) % tabs.length], true); } });
    });
    scr.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' && !drag) return;
      var r = scr.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height; touched = true;
      ty = -(u - 0.5) * 1.1; tx = (v - 0.4) * 0.7;
      scr.style.setProperty('--x', u * 100 + '%'); scr.style.setProperty('--y', v * 100 + '%'); scr.style.setProperty('--s', clamp(3, 97, u * 100) + '%');
      if (mode === 'sound') scrub(e, r);
    });
    scr.addEventListener('pointerdown', function (e) { drag = true; if (mode === 'sound') { wake(); scrub(e, scr.getBoundingClientRect()); } });
    var drop = function (e) { if (!drag) return; drag = false; if (mode === 'sound') { if (e.pointerType !== 'mouse') solo(-1); release(); wake(); } };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    scr.addEventListener('pointerleave', function () { drag = false; solo(-1); release(); if (mode === 'mesh') touched = false; });
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; if (on) size(); sync(); }, { threshold: 0.05 }).observe(scr);
    addEventListener('resize', size); gsap.ticker.add(tick);
  })();

  /* ================= testimonials ================= */
  $('.says-in').innerHTML = S.testimonials.filter(function (t) { return t.quote; }).map(function (t) {
    return '<li class="say"><div class="say-top">' + (t.logo ? '<img src="' + A.esc(t.logo) + '" alt="" loading="lazy">' : '<i></i>') + (t.approved ? '' : '<span class="say-t">رأي تجريبي</span>') + '</div><blockquote>' + A.esc(t.quote) + '</blockquote><div><b>' + A.esc(t.name) + '</b><cite>' + A.esc(t.company) + '</cite></div></li>';
  }).join('');

  /* ================= ribbon + contact ================= */
  var path = $('.ribbon path'), len = path.getTotalLength();
  if (!calm) {
    gsap.set(path, { strokeDasharray: len + 40, strokeDashoffset: len + 40 });
    gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.ribbon', start: 'top 90%', end: 'bottom 75%', scrub: 0.6 } });
    gsap.matchMedia().add('(min-width: 1081px)', function () { gsap.fromTo('.contact .sw', { '--long': 0 }, { '--long': 330, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top 75%', end: 'top 15%', scrub: 0.6 } }); });
  }

  var form = $('.form');
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var bad = null;
    [form.elements.name, form.elements.msg].forEach(function (f) { var ok = f.value.trim().length > 0; f.setAttribute('aria-invalid', !ok); f.nextElementSibling.hidden = ok; if (!ok && !bad) bad = f; });
    if (bad) return bad.focus();
    var n = form.elements.name.value.trim(), s = form.elements.service.value, m = form.elements.msg.value.trim(), C = S.contact;
    var txt = 'هلو منتظر، وياك ' + n + '\nأحتاج: ' + s + '\n\n' + m;
    if (e.submitter && e.submitter.value === 'mail') location.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent(s + ' | ' + n) + '&body=' + encodeURIComponent(txt);
    else { var url = 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(txt); if (!open(url, '_blank', 'noopener')) { /* noopener returns null by design */ } }
    $('.form-note').textContent = 'انفتحت رسالتك. إذا ما بينت، راسلني مباشرة على الرقم.';
  });
  form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) { e.target.setAttribute('aria-invalid', false); e.target.nextElementSibling.hidden = true; } });
})();
