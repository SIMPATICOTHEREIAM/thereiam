/* THEREIAM: make your own hoodie. Full screen, one part at a time: the arrows move the camera to the part
   you're changing and light it up. Real photos; the prints are separate layers, recolored in the browser.
   Used by page-shop.html: IPSCreator.init({ price, order }), IPSCreator.open('grey') */
(function () {
  'use strict';
  var V = '1', DIR = 'creator/', RATIO = 2000 / 1900;
  // where each print sits on its photo: left, top, width, height in %
  var AT = {
    'grey-front': { word: [32.9, 14.211, 18.25, 6.474], logo: [57.7, 53.474, 16.6, 25.842], tag: [41.3, 41.263, 4.4, 13.947] },
    'black-front': { word: [32.3, 12.737, 16.65, 6.263], logo: [53.7, 53.158, 18.4, 25.053], tag: [39.1, 38.737, 4.5, 12.579] },
    'grey-back': { word: [36.4, 12.316, 25.85, 7.158], logo: [21.0, 54.737, 5.0, 19.474] },
    'black-back': { word: [35.1, 9.263, 27.8, 8.579] },
    'tag': { tag: [30.208, 20.556, 32.604, 61.389] }
  };
  var BASES = [{ id: 'grey', name: 'Grey', c: '#a9abac', std: 'Black' }, { id: 'black', name: 'Black', c: '#1b1b1d', std: 'White' }];
  // matte vinyl colors, as close as a screen gets
  var INKS = [['White', '#eeeeec'], ['Black', '#1c1c1d'], ['Gray', '#8b8d90'], ['Red', '#be1e2d'], ['Orange', '#e8622a'], ['Yellow', '#f2c12e'], ['Green', '#1f7a45'], ['Royal Blue', '#2346a0'], ['Navy Blue', '#1e2745'], ['Purple', '#573b85'], ['Pink', '#ec8fb0']];
  var BGS = [['Studio', '#f4f4f4'], ['Cream', '#ece6d4'], ['Stone', '#cfcac0'], ['Clay', '#c98f6f'], ['Rose', '#e3bfc1'], ['Sage', '#a9b8a0'], ['Sky', '#b5c9da'], ['Gold', '#d9ac4e'], ['Slate', '#5e6a75'], ['Night', '#26262a']];
  var STEPS = [['base', 'Hoodie'], ['logo', 'Smiley'], ['word', 'Wordmark'], ['tag', 'Tag'], ['bg', 'Background']];
  var SIZES = ['L', 'XL', '2XL', '3XL'];
  // null = the color that comes with the hoodie; tag 'same' follows the wordmark
  var S = { base: 0, logo: null, word: null, tag: 'same', bg: 0, size: '', step: 0, back: false, done: false };
  var el, cam = {}, opt = {}, isOpen = false, pushed = false, hlT = 0, imgs = {};

  function ink(name) { for (var i = 0; i < INKS.length; i++) if (INKS[i][0] === name) return INKS[i]; return null; }
  function std() { return BASES[S.base].std; }
  function nameOf(part) { var v = S[part]; if (part === 'tag' && v === 'same') return nameOf('word'); return v || std(); }
  function price() { var p = opt.price(); return { base: p.base, addon: p.addon, total: p.base + (S.logo ? p.addon : 0) + (S.word ? p.addon : 0) }; }
  function save() { try { localStorage.setItem('ips_build', link()); } catch (e) {} }
  function slug(s) { return String(s || 'std').toLowerCase().replace(/ /g, '-'); }
  function link() { return [BASES[S.base].id, slug(S.logo), slug(S.word), S.tag === 'same' ? 'same' : slug(S.tag), slug(BGS[S.bg][0])].join('.'); }
  function load(s) {
    var p = String(s || '').split('.'); if (p.length < 5) return false;
    var f = function (x) { for (var i = 0; i < INKS.length; i++) if (slug(INKS[i][0]) === x && INKS[i][0] !== std()) return INKS[i][0]; return null; };
    S.base = p[0] === 'black' ? 1 : 0; S.logo = f(p[1]); S.word = f(p[2]); S.tag = p[3] === 'same' ? 'same' : f(p[3]);
    S.bg = Math.max(0, BGS.map(function (b) { return slug(b[0]); }).indexOf(p[4])); return true;
  }

  /* ── the photos ── */
  function img(name) {
    return imgs[name] || (imgs[name] = new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete imgs[name]; no(); }; i.src = DIR + name + '.webp?v=' + V; }));
  }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  // print layer: red = how lit the vinyl is, green = its shine, alpha = where it is
  function paintInk(cv, map, hex) {
    var g = cv.getContext('2d', { willReadFrequently: true });
    if (!cv._d || cv._m !== map) { cv.width = map.naturalWidth; cv.height = map.naturalHeight; g.drawImage(map, 0, 0); cv._d = g.getImageData(0, 0, cv.width, cv.height); cv._m = map; }
    var s = cv._d.data, o = g.createImageData(cv.width, cv.height), d = o.data, c = rgb(hex), i, a, sh;
    for (i = 0; i < s.length; i += 4) { a = s[i + 3]; if (!a) continue; sh = s[i] * 1.1 / 255; var gl = s[i + 1] * .28; d[i] = c[0] * sh + gl; d[i + 1] = c[1] * sh + gl; d[i + 2] = c[2] * sh + gl; d[i + 3] = a; }
    g.putImageData(o, 0, 0);
  }
  function face(id) { return id === 'tag' ? 'tag' : BASES[S.base].id + '-' + id; }
  function buildFace(id) {
    var box = cam[id], f = face(id); if (box.dataset.f === f) return Promise.resolve(); box.dataset.want = f;
    var parts = AT[f], names = Object.keys(parts);
    return Promise.all([img(f)].concat(names.map(function (n) { return img(f + '-' + n); }))).then(function (r) {
      if (box.dataset.want !== f || box.dataset.f === f) return;
      box.dataset.f = f; box.innerHTML = '<img class="cz-plate" alt="" src="' + r[0].src + '"/><i class="cz-veil" style="-webkit-mask-image:url(' + r[0].src + ');mask-image:url(' + r[0].src + ')"></i>';
      names.forEach(function (n, k) {
        var c = document.createElement('canvas'), p = parts[n]; c.className = 'cz-ink'; c.dataset.p = n; c._map = r[k + 1];
        c.style.cssText = 'left:' + p[0] + '%;top:' + p[1] + '%;width:' + p[2] + '%;height:' + p[3] + '%'; box.appendChild(c);
      });
      paintFace(box); box.classList.add('ready');
    }, function () {});
  }
  function paintFace(box) { box.querySelectorAll('.cz-ink').forEach(function (c) { var k = ink(nameOf(c.dataset.p))[1]; if (c._k === k) return; c._k = k; paintInk(c, c._map, k); }); }
  function paintAll() { ['front', 'back', 'tag'].forEach(function (f) { paintFace(cam[f]); }); }

  /* ── one picture of the whole build: back and front together on the chosen background ── */
  var SHOT = { k: '', p: null };
  function picture() {
    var k = link(); if (SHOT.k === k && SHOT.p) return SHOT.p; SHOT.k = k;
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), N = 1600, bg = BGS[S.bg][1], inks = { logo: nameOf('logo'), word: nameOf('word'), tag: nameOf('tag') }; cv.width = cv.height = N;
    SHOT.p = Promise.all(['back', 'front'].map(function (f) {
      var id = face(f), ps = AT[id], ns = Object.keys(ps);
      return Promise.all([img(id)].concat(ns.map(function (n) { return img(id + '-' + n); }))).then(function (r) {
        var w = 1010, h = Math.round(w / RATIO), o = document.createElement('canvas'), q = o.getContext('2d'); o.width = w; o.height = h; q.drawImage(r[0], 0, 0, w, h);
        ns.forEach(function (n, i) { var c = document.createElement('canvas'), p = ps[n]; paintInk(c, r[i + 1], ink(inks[n])[1]); q.drawImage(c, p[0] * w / 100, p[1] * h / 100, p[2] * w / 100, p[3] * h / 100); });
        return o;
      });
    })).then(function (L) {
      g.fillStyle = bg; g.fillRect(0, 0, N, N); var gl = g.createRadialGradient(N / 2, N * .46, 0, N / 2, N * .46, N * .62); gl.addColorStop(0, 'rgba(255,255,255,.34)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, N, N);
      [[30, 70], [560, 570]].forEach(function (at, i) { g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 46; g.shadowOffsetY = 24; g.drawImage(L[i], at[0], at[1]); g.restore(); g.drawImage(L[i], at[0], at[1]); });
      return new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok(b) : no(new Error('no picture')); }, 'image/jpeg', .92); });
    });
    SHOT.p.catch(function () { SHOT.k = ''; }); return SHOT.p;
  }

  /* ── the camera ── */
  function part() { return S.done ? '' : STEPS[S.step][0]; }
  function view() { var p = part(); if (p === 'logo') return 'front'; if (p === 'word') return 'back'; if (p === 'tag') return 'tag'; return S.back ? 'back' : 'front'; }
  function aim(quick) {
    var st = el.querySelector('.cz-stage'), W = st.clientWidth, H = st.clientHeight, v = view(), p = part(), phone = W < 760; if (!W) return;
    var top = phone ? 62 : 40, h = Math.min(H - top - (phone ? 14 : 24), (W - 16) / RATIO), w = h * RATIO;
    ['front', 'back'].forEach(function (f) {
      var b = cam[f], a = AT[face(f)][p], z = 1, x = 0, y = (top - (phone ? 14 : 24)) / 2;
      b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.marginLeft = -w / 2 + 'px'; b.style.marginTop = -h / 2 + 'px';
      if (f === v && a) { z = Math.max(1.25, Math.min(3, W * (p === 'word' ? .74 : .5) / (w * a[2] / 100), H * .56 / (h * a[3] / 100))); x = (.5 - (a[0] + a[2] / 2) / 100) * w * z; y = (.5 - (a[1] + a[3] / 2) / 100) * h * z + (phone ? 16 : 10); }
      b.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + z + ')';
    });
    var t = cam.tag, th = Math.min(H * 1.04, W * 1.7), tw = th * 960 / 1800;
    t.style.width = tw + 'px'; t.style.height = th + 'px'; t.style.marginLeft = -tw * .48 + 'px'; t.style.transform = v === 'tag' ? 'none' : 'translate3d(0,-' + th + 'px,0)';
    ['front', 'back', 'tag'].forEach(function (f) { cam[f].classList.toggle('on', f === v); });
    st.classList.toggle('quick', !!quick);
  }
  // everything else fades back for a moment so you see what you're changing
  function light() {
    var st = el.querySelector('.cz-stage'), p = part(); clearTimeout(hlT); st.classList.remove('lit', 'whole');
    el.querySelectorAll('.cz-ink').forEach(function (c) { c.classList.toggle('pick', c.dataset.p === p); });
    if (S.done || p === 'bg') return;
    void st.offsetWidth; st.classList.add(p === 'base' ? 'whole' : 'lit');
    hlT = setTimeout(function () { st.classList.remove('lit', 'whole'); }, 1250);
  }

  /* ── the panel ── */
  function $(q) { return el.querySelector(q); }
  function swatches() {
    var p = part(), P = price(), L, cur;
    if (p === 'base') { L = BASES.map(function (b, i) { return [b.name, b.c, i]; }); cur = S.base; }
    else if (p === 'bg') { L = BGS.map(function (b, i) { return [b[0], b[1], i]; }); cur = S.bg; }
    else { L = INKS.map(function (k) { return [k[0], k[1], k[0]]; }); cur = nameOf(p); L.sort(function (a, b) { return (b[0] === std()) - (a[0] === std()); }); }
    $('.cz-sw').innerHTML = L.map(function (x, i) { return '<button role="radio" aria-checked="' + (x[2] === cur) + '" class="' + (x[2] === cur ? 'on' : '') + '" data-i="' + i + '" aria-label="' + x[0] + '"><i style="background:' + x[1] + '"></i></button>'; }).join('');
    var on = L.filter(function (x) { return x[2] === cur; })[0], extra = (p === 'logo' || p === 'word') && S[p] ? '+$' + P.addon : '';
    $('.cz-name').innerHTML = on[0] + (extra ? ' <span>' + extra + '</span>' : '');
    $('.cz-sw').querySelectorAll('button').forEach(function (b) { b.onclick = function () { pick(p, L[+b.dataset.i][2]); }; });
  }
  function pick(p, v) {
    if (p === 'base') { S.base = v; ['logo', 'word', 'tag'].forEach(function (k) { if (S[k] === std()) S[k] = null; }); ready(); }
    else if (p === 'bg') S.bg = v;
    else S[p] = v === std() ? null : v;
    save(); paint();
  }
  function paint() {
    var P = price(), n = BGS[S.bg][1], c = rgb(n), dark = (c[0] * .3 + c[1] * .59 + c[2] * .11) < 130;
    el.style.setProperty('--cz-bg', n); el.classList.toggle('dark', dark); el.classList.toggle('done', S.done);
    $('.cz-price').textContent = '$' + P.total; paintAll();
    $('.cz-step').innerHTML = STEPS[S.step][1] + ' <span>' + (S.step + 1) + '/' + STEPS.length + '</span>';
    $('.cz-done').textContent = S.done ? 'Edit' : 'Done';
    $('.cz-flip').hidden = !(S.done || part() === 'base' || part() === 'bg');
    swatches();
    $('.cz-sum').innerHTML = [['Hoodie', BASES[S.base].name], ['Smiley', nameOf('logo')], ['Wordmark', nameOf('word')], ['Tag', nameOf('tag')]].map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');
    $('.cz-sizes').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.textContent === S.size); });
    $('.cz-order').textContent = S.size ? 'Order · ' + S.size + ' · $' + P.total : 'Select a size';
  }
  function go(i, quick) { S.step = (i + STEPS.length) % STEPS.length; S.done = false; S.back = false; menu(false); paint(); aim(quick); ready(); light(); }
  function finish(on) { S.done = on; S.back = false; menu(false); paint(); aim(); if (!on) light(); }
  function menu(on) { var m = $('.cz-main'); m.hidden = !on; $('.cz-menu').setAttribute('aria-expanded', on); if (on) m.innerHTML = STEPS.map(function (s, i) { return '<button class="' + (i === S.step ? 'on' : '') + '" data-i="' + i + '">' + s[1] + '</button>'; }).join(''); }
  function ready() { var v = view(); buildFace(v).then(function () { aim(); ['front', 'back', 'tag'].forEach(buildFace); }); }
  function order() {
    if (!S.size) { var z = $('.cz-sizes'); z.classList.remove('need'); void z.offsetWidth; z.classList.add('need'); return; }
    var P = price(), b = BASES[S.base], t = function (v) { return v || 'Standard (' + b.std + ')'; }, r = function (v) { return v || 'STD'; };
    var tag = S.tag === 'same' ? 'Same as wordmark' : t(S.tag);
    opt.order({
      total: P.total, picture: picture(), key: link(), link: url(), ref: ['CR', b.name, 'L-' + r(S.logo), 'W-' + r(S.word), 'T-' + (S.tag === 'same' ? 'SAME' : r(S.tag)), S.size],
      summary: ['Creator build', 'Hoodie: ' + b.name, 'Logo (smiley): ' + t(S.logo), 'Wordmark: ' + t(S.word), 'Tag: ' + tag, 'Size: ' + S.size, 'Price: $' + P.total].join('\n')
    });
  }
  function url() { return location.origin + '/page-shop.html#creator~' + link(); }
  function shareMenu(on) { $('.cz-sh').hidden = !on; $('.cz-share').setAttribute('aria-expanded', on); if (on) picture().catch(function () {}); }   // drawn ahead, so saving is instant
  function saveImg() {
    picture().then(function (b) {
      var f = new File([b], 'THEREIAM-hoodie.jpg', { type: 'image/jpeg' });
      // phones: the share sheet has Save Image in it
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }
      var a = document.createElement('a'), o = URL.createObjectURL(b); a.href = o; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(o); }, 4000);
    }).catch(function () { opt.toast('Couldn’t save it. Try again'); });
  }
  function share() {
    var u = url();
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { navigator.share({ title: 'THEREIAM hoodie', url: u }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { opt.toast('Link copied'); }, function () {});
  }

  var A = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; };
  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.className = 'cz'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Customize your hoodie'); el.tabIndex = -1;
    el.innerHTML = '<div class="cz-stage"><div class="cz-face" data-f0="front"></div><div class="cz-face" data-f0="back"></div><div class="cz-face cz-tag" data-f0="tag"></div>' +
      '<button class="cz-r cz-flip" aria-label="Turn around">' + A('M4 12a8 8 0 0 1 13.7-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500') + '</button></div>' +
      '<div class="cz-top"><button class="cz-r cz-x" aria-label="Close">' + A('M6 6l12 12M18 6L6 18') + '</button><div class="cz-ttl">Your hoodie<span class="cz-price"></span></div><button class="cz-r cz-share" aria-label="Share">' + A('M12 15V3.500M8 7.200l4-4 4 4M5 12v7.500h14V12') + '</button><button class="cz-pill cz-done">Done</button></div>' +
      '<div class="cz-panel"><div class="cz-edit"><div class="cz-nav"><button class="cz-prev" aria-label="Previous part">' + A('M20 12H4M10 6l-6 6 6 6') + '</button><div class="cz-step" aria-live="polite"></div><button class="cz-next" aria-label="Next part">' + A('M4 12h16M14 6l6 6-6 6') + '</button>' +
      '<button class="cz-pill cz-menu" aria-label="All parts" aria-expanded="false">' + A('M4 7h16M4 12h16M4 17h16') + '<span>Menu</span></button></div><div class="cz-sw" role="radiogroup"></div><div class="cz-name"></div></div>' +
      '<div class="cz-buy"><div class="cz-sum"></div><div class="cz-get"><div class="cz-sizes">' + SIZES.map(function (s) { return '<button>' + s + '</button>'; }).join('') + '</div><button class="cz-order"></button><p>Shipping and sales tax included</p></div></div></div><div class="cz-list cz-main" hidden></div><div class="cz-list cz-sh" hidden><button data-a="img">Save image</button><button data-a="link">' + (navigator.share && matchMedia('(pointer:coarse)').matches ? 'Share link' : 'Copy link') + '</button></div>';
    document.body.appendChild(el);
    el.querySelectorAll('.cz-face').forEach(function (f) { cam[f.dataset.f0] = f; });
    $('.cz-x').onclick = close; $('.cz-share').onclick = function (e) { e.stopPropagation(); menu(false); shareMenu($('.cz-sh').hidden); }; $('.cz-sh').onclick = function (e) { var b = e.target.closest('button'); if (b) b.dataset.a === 'img' ? saveImg() : share(); }; $('.cz-done').onclick = function () { finish(!S.done); };
    $('.cz-prev').onclick = function () { go(S.step - 1); }; $('.cz-next').onclick = function () { go(S.step + 1); };
    $('.cz-flip').onclick = function () { S.back = !S.back; aim(); };
    $('.cz-menu').onclick = function (e) { e.stopPropagation(); shareMenu(false); menu($('.cz-main').hidden); };
    $('.cz-main').onclick = function (e) { var b = e.target.closest('button'); if (b) go(+b.dataset.i); };
    $('.cz-order').onclick = order;
    $('.cz-sizes').onclick = function (e) { if (e.target.tagName === 'BUTTON') { S.size = e.target.textContent; paint(); } };
    el.addEventListener('click', function () { if (!$('.cz-main').hidden) menu(false); if (!$('.cz-sh').hidden) shareMenu(false); });
    // tap a print to change it; drag sideways to turn it around
    var x0 = null, y0 = 0, stg = $('.cz-stage');
    stg.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    stg.addEventListener('pointerup', function (e) {
      if (x0 === null || e.target.closest('button')) { x0 = null; return; } var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { if (!$('.cz-flip').hidden) { S.back = !S.back; aim(); } return; }
      if (S.done || Math.abs(dx) + Math.abs(dy) > 10) return;
      var hit = null, a = 0; cam[view()].querySelectorAll('.cz-ink').forEach(function (c) { var r = c.getBoundingClientRect(), z = r.width * r.height; if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && (!hit || z < a)) { hit = c.dataset.p; a = z; } });
      if (hit && hit !== part()) go(STEPS.map(function (s) { return s[0]; }).indexOf(hit));
    });
    var fit = function () { if (isOpen) aim(true); };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stg); else addEventListener('resize', fit);
    document.addEventListener('keydown', function (e) {
      if (!isOpen || document.querySelector('.modal.show')) return;
      if (e.key === 'Escape') close(); else if (!S.done && e.key === 'ArrowRight') { e.preventDefault(); go(S.step + 1); } else if (!S.done && e.key === 'ArrowLeft') { e.preventDefault(); go(S.step - 1); }
    });
    addEventListener('popstate', function () { if (isOpen) hide(); });
  }
  // the music keeps playing; its bar steps aside while you're in here
  function bar(off) {
    [document, window.IPS_HOST && window.IPS_HOST.document].forEach(function (d) {
      if (!d) return; if (off && !d.getElementById('cz-hush')) { var s = d.createElement('style'); s.id = 'cz-hush'; s.textContent = '#tr-player{opacity:0!important;pointer-events:none!important}#tr-player *{pointer-events:none!important}'; d.head.appendChild(s); }
      else if (!off) { var x = d.getElementById('cz-hush'); if (x) x.remove(); }
    });
  }
  function open(base, build_, direct) {
    if (!el) { build(); var b = null; try { b = localStorage.getItem('ips_build'); } catch (e) {} load(build_ || b); } else if (build_) load(build_);
    if (base && !build_) { S.base = base === 'black' ? 1 : 0; ['logo', 'word', 'tag'].forEach(function (k) { if (S[k] === std()) S[k] = null; }); }
    if (!isOpen) { pushed = !direct; try { if (pushed) history.pushState({ cz: 1 }, '', '#creator'); } catch (e) {} }
    isOpen = true; document.documentElement.style.overflow = 'hidden'; bar(true); el.classList.add('on'); go(0, true); el.focus({ preventScroll: true });
  }
  function hide() { isOpen = false; pushed = false; el.classList.remove('on'); document.documentElement.style.overflow = ''; bar(false); }
  function close() { if (pushed) history.back(); else { try { history.replaceState(null, '', '#essentials'); } catch (e) {} hide(); } }

  var CSS = '.cz{--cz-bg:#f4f4f4;position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:#fff;color:#111;font:500 15px/1.35 Inter,-apple-system,sans-serif;opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s linear .25s;outline:0}' +
    '.cz.on{opacity:1;visibility:visible;transition:opacity .25s}.cz [hidden]{display:none!important}.cz button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}.cz button:focus-visible{outline:2px solid #111;outline-offset:3px}.cz svg{width:22px;height:22px;display:block}' +
    '.cz-stage{position:relative;flex:1;min-height:0;overflow:hidden;background:var(--cz-bg);transition:background .4s;touch-action:pan-y}' +
    '.cz-stage::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 60% at 50% 46%,rgba(255,255,255,.34),rgba(255,255,255,0) 72%)}' +
    '.cz-face{position:absolute;left:50%;top:50%;opacity:0;transition:transform .85s cubic-bezier(.3,.1,.1,1),opacity .4s;will-change:transform;pointer-events:none}.cz-face.cz-tag{top:0;transform-origin:50% 0}.quick .cz-face{transition:none}' +
    '.cz-face.on.ready{opacity:1}.cz-plate{position:absolute;inset:0;width:100%;height:100%;display:block;filter:drop-shadow(0 14px 16px rgba(0,0,0,.2)) drop-shadow(0 2px 3px rgba(0,0,0,.14))}' +
    '.cz-ink{position:absolute;z-index:1}.cz-ink.pick{z-index:3}.cz-veil{position:absolute;inset:0;z-index:2;background:var(--cz-bg);-webkit-mask-size:100% 100%;mask-size:100% 100%;opacity:0;transition:opacity .45s}' +
    '.lit .cz-veil{opacity:.74;transition-duration:.25s}.whole .cz-plate,.whole .cz-ink{animation:czw 1s ease}@keyframes czw{35%{opacity:.45}}.lit .cz-ink.pick{animation:czp 1.2s ease}@keyframes czp{30%{opacity:1}52%{opacity:.35}76%{opacity:1}}' +
    '.cz-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:calc(14px + env(safe-area-inset-top)) 16px 0;pointer-events:none}.cz-top button{pointer-events:auto}' +
    '.cz-ttl{flex:1;line-height:1.3;transition:color .3s}.cz-price{display:block;font-weight:400}.cz.dark .cz-ttl{color:#fff}' +
    '.cz .cz-r{width:44px;height:44px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.08);display:grid;place-items:center;flex:none}.cz .cz-pill{height:44px;padding:0 22px;border-radius:22px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.12);display:flex;align-items:center;gap:8px}.cz .cz-pill:hover,.cz .cz-r:hover{box-shadow:0 0 0 1px rgba(0,0,0,.45)}' +
    '.cz-flip{position:absolute!important;right:16px;bottom:16px;z-index:5}' +
    '.cz-panel{background:#fff;padding:14px 16px calc(18px + env(safe-area-inset-bottom));display:grid}.cz-edit,.cz-buy{grid-area:1/1;min-width:0}.cz-buy{visibility:hidden;opacity:0}.done .cz-buy{visibility:visible;opacity:1;transition:opacity .3s}.done .cz-edit{visibility:hidden}' +
    '.cz-nav{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;height:48px}.cz .cz-prev,.cz .cz-next{width:48px;height:48px;display:grid;place-items:center}.cz-step{width:190px;text-align:center;font-size:17px}.cz-step span{color:#767676;font-weight:400}.cz .cz-menu{position:absolute;right:0;top:2px}' +
    '.cz-sw{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 10px;margin:12px auto 0;min-height:48px;align-content:center}.cz-sw button{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;border:1px solid transparent}.cz-sw button.on{border-color:#111}.cz-sw i{width:34px;height:34px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14)}' +
    '.cz-name{text-align:center;margin-top:8px;font-size:14px;min-height:20px}.cz-name span{color:#767676;font-weight:400}' +
    '.cz-list{position:absolute;right:16px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:8;min-width:190px;padding:8px;background:#fff;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.18)}.cz-list.cz-sh{top:calc(68px + env(safe-area-inset-top));bottom:auto}.cz-sh button{color:#111!important}.cz-list button{display:block;width:100%;text-align:left;padding:12px 14px!important;border-radius:10px;color:#767676}.cz-list button.on,.cz-list button:hover{color:#111;background:#f4f4f4}' +
    '.cz-buy{max-width:860px;width:100%;margin:0 auto;display:grid;grid-template-columns:1fr 1.1fr;gap:16px 48px;align-items:center}.cz-sum div{display:flex;justify-content:space-between;padding:5px 0;font-size:14px}.cz-sum span{color:#767676;font-weight:400}.cz-sum b{font-weight:500}' +
    '.cz-sizes{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.cz-sizes button{height:44px;border:1px solid #ccc;border-radius:6px}.cz-sizes button.on{border-color:#111;box-shadow:inset 0 0 0 1px #111}.cz-sizes.need{animation:czn .4s}.cz-sizes.need button{border-color:#111}@keyframes czn{25%{transform:translateX(-5px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}}' +
    '.cz .cz-order{width:100%;height:52px;border-radius:26px;background:#111;color:#fff;margin-top:10px}.cz-get p{text-align:center;font-size:12px;font-weight:400;color:#767676;margin-top:8px}' +
    '@media(min-width:760px){.cz-top{padding:28px 40px 0}.cz-top .cz-ttl{margin-left:8px}.cz-panel{padding:20px 40px 26px}.cz-flip{right:40px;bottom:28px}.cz-step{width:260px;font-size:19px}.cz-sw{gap:6px 18px}.cz-list{right:40px;bottom:190px}.cz-list.cz-sh{top:82px}}' +
    '@media(max-width:759px){.cz .cz-menu{width:44px;padding:0;justify-content:center}.cz-menu span{display:none}.cz-step{width:130px;font-size:16px}.cz-sw{max-width:340px;min-height:98px}.cz-buy{grid-template-columns:1fr;gap:10px}.cz-sum{display:grid;grid-template-columns:1fr 1fr;column-gap:28px}.cz-sum div{padding:3px 0}.cz-nav{gap:0}}' +
    '@media(max-height:560px){.cz-panel{padding-top:6px;padding-bottom:8px}.cz-sw{margin-top:2px;min-height:48px}.cz-name{margin-top:2px}}' +
    '@media(prefers-reduced-motion:reduce){.cz-face{transition:opacity .2s}}';
  window.IPSCreator = {
    init: function (o) { opt = o; var m = location.hash.match(/^#creator(?:~(.+))?$/); if (m) open(null, m[1] ? decodeURIComponent(m[1]) : '', true); },
    open: open, refresh: function () { if (el && isOpen) paint(); }
  };
})();
