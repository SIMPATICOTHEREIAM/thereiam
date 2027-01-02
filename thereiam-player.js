/**
 * THEREIAM — Audio Player  v4
 * ─────────────────────────────────────────────────────
 * Mini bar + full "Now Playing" sheet, drag-to-scrub, queue,
 * shuffle / repeat, podcast skip + speed, media keys, lock-screen
 * controls, resume across pages.
 *
 * Tracks come from THEREIAM_CONTENT.music and THEREIAM_CONTENT.podcasts
 * (arrays in thereiam-content.js, or keyed objects from Firebase).
 * thereiam-content.js must load before this file.
 *
 * Pages only need: <div id="tr-player"></div>
 *
 * Public API (window.TRP):
 *   TRP.tracks()                 → all playable items
 *   TRP.play(index, contextIdx)  → play TR_TRACKS[index], queue = contextIdx
 *   TRP.playItem(obj)            → play any {title, artist, url} on the fly
 *   TRP.list(el, idxs, opts)     → render a tracklist into el
 *   TRP.open() / TRP.close()     → Now Playing sheet
 * Older helpers (trJump, trToggle, trNext, trPrev, trBuildSoundSection…) still work.
 * ─────────────────────────────────────────────────────
 */

var TR_TRACKS = [];
var trIdx = -1;
var trAudio = null;
var trCurrentFilter = 'all';

(function () {
  'use strict';

  var SMILEY = 'logo2.png', WORDMARK = 'logo1.png';
  var KEY = 'tr4_state', POD_KEY = 'tr4_pods', DUR_KEY = 'tr4_durs';
  var RATES = [1, 1.25, 1.5, 2];

  var st = load(KEY, {}) || {};
  var podPos = load(POD_KEY, {}) || {};
  var durs = load(DUR_KEY, {}) || {};
  var ctx = [];          // indexes in TR_TRACKS that make up the current queue context
  var order = [];        // play order over ctx (shuffled or not)
  var userQ = [];        // songs the listener queued ("Next in queue"); they play before the context continues
  var cpos = -1;         // where we are in `order`
  var fromQ = false;     // the current song came from userQ
  var ctxName = st.cn || '';
  var shuffle = !!st.shuffle, repeat = st.repeat || 'off', rate = st.rate || 1;
  var dragging = null, built = false, lists = [], toastTimer = null, raf = 0;

  /* ── utils ─────────────────────────────────────────── */
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.floor(s % 60);
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x;
  }
  function $(id) { return document.getElementById(id); }
  function niceDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || '');
    if (!m) return d || '';
    return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1];
  }
  function cur() { return TR_TRACKS[trIdx] || null; }
  function isPod(t) { return t && t.kind === 'podcast'; }

  function toArr(x) {
    if (!x) return [];
    if (Array.isArray(x)) return x.filter(Boolean);
    return Object.keys(x).filter(function (k) { return k.charAt(0) !== '_' && x[k] && typeof x[k] === 'object'; }).map(function (k) { var v = x[k]; v._id = v._id || k; return v; })
      .sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
  }
  function norm(t, kind) {
    var src = t.url || t.file || t.audio || '';
    var k = (t.kind || t.type || kind || '').toString().toLowerCase().indexOf('podcast') > -1 ? 'podcast' : (kind || 'music');
    return {
      title: t.title || 'Untitled', artist: t.artist || t.host || t.show || (k === 'podcast' ? 'In Plain Sight' : ''),
      show: t.show || '', src: src, art: t.art || t.cover || t.image || '', dur: t.dur && t.dur !== '—' ? t.dur : '',
      date: t.date || '', project: t.project || '', favorite: !!t.favorite, desc: t.desc || t.description || '',
      kind: k, id: t.id || t._id || src, file: src, url: src,
      album: t.project || '', trackNo: +t.trackNo || 0, created: t.createdAt || ''
    };
  }
  function gather() {
    var C = typeof THEREIAM_CONTENT !== 'undefined' ? THEREIAM_CONTENT : {};
    var out = [], seen = {};
    toArr(C.music).forEach(function (t) { if (t.published === false) return; var n = norm(t, 'music'); if (n.src && !seen[n.src]) { seen[n.src] = 1; out.push(n); } });
    toArr(C.podcasts).forEach(function (t) { if (t.published === false) return; var n = norm(t, 'podcast'); if (n.src && !seen[n.src]) { seen[n.src] = 1; out.push(n); } });
    return out;
  }

  /* ── artwork ───────────────────────────────────────── */
  function artHTML(t, cls) {
    if (t && t.art) return '<div class="' + cls + '"><img src="' + esc(window.THEREIAM_IMG ? THEREIAM_IMG(t.art, cls === 'tr-np-art' ? 800 : 240) : t.art) + '" alt="" loading="lazy"/></div>';
    var pod = isPod(t);
    return '<div class="' + cls + ' tr-art-fb' + (pod ? ' pod' : '') + '"><img src="' + (pod ? WORDMARK : SMILEY) + '" alt=""/></div>';
  }

  /* ── markup ────────────────────────────────────────── */
  var I = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M4 6.2v11.6a.8.8 0 0 0 1.25.66L13 13v4.8a.8.8 0 0 0 1.25.66l8.3-5.8a.8.8 0 0 0 0-1.32l-8.3-5.8A.8.8 0 0 0 13 6.2V11L5.25 5.54A.8.8 0 0 0 4 6.2z"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M20 6.2v11.6a.8.8 0 0 1-1.25.66L11 13v4.8a.8.8 0 0 1-1.25.66l-8.3-5.8a.8.8 0 0 1 0-1.32l8.3-5.8A.8.8 0 0 1 11 6.2V11l7.75-5.46A.8.8 0 0 1 20 6.2z"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" font-family="Space Mono,monospace" stroke="none" fill="currentColor">15</text></svg>',
    fwd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" font-family="Space Mono,monospace" stroke="none" fill="currentColor">30</text></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2.1 0 3.7 1.2 5 3 1.3-1.8 2.9-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
    grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 9h14M5 15h14"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    volLo: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/></svg>',
    volHi: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };

  function buildDOM() {
    var host = $('tr-player');
    if (!host) return false;
    host.className = 'tr4 tr-hidden';
    host.setAttribute('role', 'region');
    host.setAttribute('aria-label', 'Audio player');
    host.innerHTML =
      '<div class="tr-mini" id="tr-mini">' +
        '<div class="tr-mini-hit" id="tr-mini-open" role="button" tabindex="0" aria-label="Open Now Playing">' +
          '<div id="tr-mini-art"></div>' +
          '<div class="tr-mini-meta"><div class="tr-mini-title" id="tr-mini-title">—</div><div class="tr-mini-sub" id="tr-mini-sub"></div></div>' +
        '</div>' +
        '<div class="tr-mini-ctl">' +
          '<button class="tr-ic tr-hide-sm" id="tr-mini-prev" aria-label="Previous">' + I.prev + '</button>' +
          '<button class="tr-ic tr-pp" id="tr-mini-pp" aria-label="Play">' + I.play + '</button>' +
          '<button class="tr-ic" id="tr-mini-next" aria-label="Next">' + I.next + '</button>' +
          '<button class="tr-ic tr-hide-sm" id="tr-mini-x" aria-label="Close player">' + I.close + '</button>' +
        '</div>' +
        '<div class="tr-scrub tr-mini-scrub" data-scrub="mini" role="slider" aria-label="Seek" tabindex="-1"><div class="tr-scrub-track"><div class="tr-scrub-buf"></div><div class="tr-scrub-fill"></div></div></div>' +
      '</div>' +
      '<div class="tr-sheet-veil" id="tr-veil"></div>' +
      '<section class="tr-sheet" id="tr-sheet" aria-label="Now Playing" aria-hidden="true">' +
        '<header class="tr-sheet-top">' +
          '<button class="tr-ic" id="tr-sheet-close" aria-label="Close">' + I.down + '</button>' +
          '<span class="tr-sheet-label" id="tr-sheet-label">Now Playing</span>' +
          '<span class="tr-sheet-r"><button class="tr-ic" id="tr-sheet-fav" aria-label="Favorite" aria-pressed="false" hidden>' + I.heart + '</button><button class="tr-ic" id="tr-sheet-add" aria-label="Add to a playlist" hidden>' + I.plus + '</button>' +
          '<button class="tr-ic" id="tr-sheet-q" aria-label="Up Next">' + I.list + '</button></span>' +
        '</header>' +
        '<div class="tr-sheet-body">' +
          '<div class="tr-np" id="tr-np">' +
            '<div class="tr-np-art-wrap" id="tr-np-art-wrap"><div id="tr-np-art"></div></div>' +
            '<div class="tr-np-meta"><div class="tr-np-title" id="tr-np-title">—</div><div class="tr-np-sub" id="tr-np-sub"></div></div>' +
            '<div class="tr-scrub tr-np-scrub" data-scrub="np" role="slider" aria-label="Seek" tabindex="0"><div class="tr-scrub-track"><div class="tr-scrub-buf"></div><div class="tr-scrub-fill"></div><span class="tr-scrub-knob"></span></div></div>' +
            '<div class="tr-np-times"><span id="tr-t-el">0:00</span><span id="tr-t-rem">-0:00</span></div>' +
            '<div class="tr-np-ctl">' +
              '<button class="tr-ic tr-sm" id="tr-shuf" aria-label="Shuffle">' + I.shuffle + '</button>' +
              '<button class="tr-ic tr-md" id="tr-prev" aria-label="Previous">' + I.prev + '</button>' +
              '<button class="tr-ic tr-lg tr-pp" id="tr-pp" aria-label="Play">' + I.play + '</button>' +
              '<button class="tr-ic tr-md" id="tr-next" aria-label="Next">' + I.next + '</button>' +
              '<button class="tr-ic tr-sm" id="tr-rep" aria-label="Repeat">' + I.repeat + '<i id="tr-rep-one">1</i></button>' +
            '</div>' +
            '<div class="tr-np-vol"><span class="tr-vi">' + I.volLo + '</span><input type="range" id="tr-vol" min="0" max="1" step="0.01" aria-label="Volume"/><span class="tr-vi">' + I.volHi + '</span></div>' +
          '</div>' +
          '<div class="tr-q" id="tr-q"><div class="tr-q-head"><span>Up Next</span><span id="tr-q-ctx"></span></div><div id="tr-q-list"></div></div>' +
        '</div>' +
      '</section>' +
      '<div class="tr-toast" id="tr-toast" role="status"></div>';

    $('tr-mini-open').onclick = function () { if (this._noClick && Date.now() - this._noClick < 600) return; openSheet(); };
    $('tr-mini-open').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet(); } };
    $('tr-mini-pp').onclick = toggle;
    $('tr-pp').onclick = toggle;
    $('tr-mini-next').onclick = function () { isPod(cur()) ? skip(30) : next(); };
    $('tr-mini-prev').onclick = function () { isPod(cur()) ? skip(-15) : prev(); };
    $('tr-mini-x').onclick = hide;
    $('tr-next').onclick = function () { isPod(cur()) ? skip(30) : next(); };
    $('tr-prev').onclick = function () { isPod(cur()) ? skip(-15) : prev(); };
    $('tr-shuf').onclick = function () { isPod(cur()) ? cycleRate() : setShuffle(!shuffle); };
    $('tr-rep').onclick = function () { if (!isPod(cur())) { repeat = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off'; persist(); paintModes(); } };
    $('tr-sheet-close').onclick = closeSheet;
    $('tr-veil').onclick = closeSheet;
    $('tr-sheet-q').onclick = function () { $('tr-sheet').classList.toggle('show-q'); };
    $('tr-sheet-fav').onclick = function () { if (window.IPSMusic && trIdx > -1) IPSMusic.toggleFav(trIdx); };
    $('tr-sheet-add').onclick = function () { if (window.IPSMusic && trIdx > -1) IPSMusic.menu(trIdx, $('tr-sheet-add')); };
    var vol = $('tr-vol');
    vol.value = st.vol != null ? st.vol : 1;
    vol.oninput = function () { trAudio.volume = +vol.value; st.vol = +vol.value; persist(); paintVol(); };
    paintVol();

    document.querySelectorAll('#tr-player [data-scrub]').forEach(wireScrub);
    wireSwipe();
    built = true;
    return true;
  }

  function paintVol() { var v = $('tr-vol'); if (v) v.style.setProperty('--v', (v.value * 100) + '%'); }

  /* ── scrubbing ─────────────────────────────────────── */
  function wireScrub(el) {
    function pct(e) { var r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); }
    el.addEventListener('pointerdown', function (e) {
      if (!trAudio || !isFinite(trAudio.duration)) return;
      e.preventDefault();
      dragging = { el: el, p: pct(e) };
      el.setPointerCapture(e.pointerId);
      el.classList.add('drag');
      paintProgress();
    });
    el.addEventListener('pointermove', function (e) { if (dragging && dragging.el === el) { dragging.p = pct(e); paintProgress(); } });
    function end(e) {
      if (!dragging || dragging.el !== el) return;
      var p = dragging.p; dragging = null; el.classList.remove('drag');
      if (trAudio && isFinite(trAudio.duration)) trAudio.currentTime = p * trAudio.duration;
      paintProgress();
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); skip(5); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); skip(-5); }
    });
  }

  function wireSwipe() {
    var sh = $('tr-sheet'), y0 = null, x0 = 0, dy = 0, lock = null;
    sh.addEventListener('touchstart', function (e) {
      if (e.target.closest('.tr-scrub,input,.tr-q')) return;
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; lock = null; sh.style.transition = 'none';
    }, { passive: true });
    sh.addEventListener('touchmove', function (e) {
      if (y0 == null) return;
      var my = e.touches[0].clientY - y0, mx = e.touches[0].clientX - x0;
      if (!lock) { if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my)) lock = 'x'; else if (Math.abs(my) > 10) lock = 'y'; }
      if (lock !== 'y') return;
      dy = Math.max(0, my);
      sh.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: true });
    sh.addEventListener('touchend', function () {
      if (y0 == null) return;
      sh.style.transition = ''; sh.style.transform = '';
      if (lock === 'y' && dy > 110) closeSheet();
      y0 = null;
    });
    // swipe the artwork or the mini player sideways to change songs
    hSwipe($('tr-np-art-wrap'), $('tr-np-art-wrap'));
    hSwipe($('tr-mini-open'), $('tr-mini-open'));
  }
  function hSwipe(el, mover) {
    if (!el) return;
    var x0, y0, lock = null, dx = 0;
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; lock = null; dx = 0; mover.style.transition = 'none'; }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (!lock) { if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my)) lock = 'x'; else if (Math.abs(my) > 10) lock = 'y'; }
      if (lock !== 'x' || isPod(cur())) return;
      dx = mx;
      mover.style.transform = 'translateX(' + dx * 0.6 + 'px)'; mover.style.opacity = String(Math.max(0.35, 1 - Math.abs(dx) / 320));
    }, { passive: true });
    el.addEventListener('touchend', function () {
      mover.style.transition = ''; mover.style.transform = ''; mover.style.opacity = '';
      if (lock === 'x') { el._noClick = Date.now(); if (!isPod(cur())) { if (dx < -60) next(); else if (dx > 60) prevSong(); } }
      lock = null;
    });
  }

  /* ── painting ──────────────────────────────────────── */
  function paintProgress() {
    if (!trAudio || !built) return;
    var d = trAudio.duration, t = trAudio.currentTime;
    var p = dragging ? dragging.p : (isFinite(d) && d > 0 ? t / d : 0);
    var shown = dragging && isFinite(d) ? p * d : t;
    var buf = 0;
    try { if (trAudio.buffered.length && isFinite(d)) buf = trAudio.buffered.end(trAudio.buffered.length - 1) / d; } catch (e) {}
    document.querySelectorAll('#tr-player .tr-scrub-fill').forEach(function (f) { f.style.transform = 'scaleX(' + p + ')'; });
    document.querySelectorAll('#tr-player .tr-scrub-knob').forEach(function (k) { k.style.left = (p * 100) + '%'; });
    document.querySelectorAll('#tr-player .tr-scrub-buf').forEach(function (b) { b.style.transform = 'scaleX(' + buf + ')'; });
    var el = $('tr-t-el'), rem = $('tr-t-rem');
    if (el) el.textContent = fmt(shown);
    if (rem) rem.textContent = isFinite(d) ? '-' + fmt(d - shown) : '--:--';
    var np = document.querySelector('.tr-np-scrub');
    if (np) { np.setAttribute('aria-valuenow', Math.round(shown)); np.setAttribute('aria-valuemax', Math.round(d || 0)); np.setAttribute('aria-valuetext', fmt(shown)); }
  }
  function loop() {
    paintProgress();
    raf = trAudio && !trAudio.paused ? requestAnimationFrame(loop) : 0;
  }

  function paintMeta() {
    var t = cur(); if (!t || !built) return;
    $('tr-mini-art').innerHTML = artHTML(t, 'tr-mini-art');
    $('tr-np-art').innerHTML = artHTML(t, 'tr-np-art');
    $('tr-mini-title').textContent = t.title;
    $('tr-mini-sub').textContent = t.artist || '';
    $('tr-np-title').textContent = t.title;
    $('tr-np-sub').textContent = [t.artist, t.project].filter(Boolean).join(' · ');
    $('tr-sheet-label').textContent = isPod(t) ? 'Podcast' : 'Now Playing';
    var pod = isPod(t);
    $('tr-sheet-add').hidden = pod || !window.IPSMusic;
    $('tr-sheet-fav').hidden = pod || !window.IPSMusic;
    paintFav();
    $('tr-player').classList.toggle('is-pod', pod);
    $('tr-prev').innerHTML = pod ? I.back : I.prev;
    $('tr-next').innerHTML = pod ? I.fwd : I.next;
    $('tr-mini-prev').innerHTML = pod ? I.back : I.prev;
    $('tr-mini-next').innerHTML = pod ? I.fwd : I.next;
    $('tr-prev').setAttribute('aria-label', pod ? 'Back 15 seconds' : 'Previous');
    $('tr-next').setAttribute('aria-label', pod ? 'Forward 30 seconds' : 'Next');
    $('tr-mini-next').setAttribute('aria-label', pod ? 'Forward 30 seconds' : 'Next');
    paintModes();
    paintQueue();
    media();
  }

  function paintFav() {
    var b = $('tr-sheet-fav'); if (!b || trIdx < 0 || !window.IPSMusic) return;
    var on = IPSMusic.isFav(trIdx);
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'Remove from Favorites' : 'Add to Favorites');
  }
  function paintPlay() {
    if (!built) return;
    var playing = trAudio && !trAudio.paused;
    ['tr-mini-pp', 'tr-pp'].forEach(function (id) {
      var b = $(id); if (!b) return;
      b.innerHTML = playing ? I.pause : I.play;
      b.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    });
    $('tr-player').classList.toggle('is-playing', !!playing);
    refreshLists();
    if (playing && !raf) raf = requestAnimationFrame(loop);
  }

  function paintModes() {
    if (!built) return;
    var pod = isPod(cur()), s = $('tr-shuf'), r = $('tr-rep');
    if (pod) {
      s.innerHTML = '<span class="tr-rate">' + rate + '×</span>';
      s.setAttribute('aria-label', 'Playback speed ' + rate + 'x');
      s.classList.toggle('on', rate !== 1);
      r.style.visibility = 'hidden';
    } else {
      s.innerHTML = I.shuffle; s.setAttribute('aria-label', 'Shuffle'); s.classList.toggle('on', shuffle);
      r.style.visibility = '';
      r.classList.toggle('on', repeat !== 'off');
      r.classList.toggle('one', repeat === 'one');
      r.setAttribute('aria-label', 'Repeat ' + repeat);
    }
  }

  function posNow() { return cpos > -1 && order[cpos] != null ? cpos : fromQ ? -1 : order.indexOf(trIdx); }
  function upNext() {
    var pos = posNow();
    if (pos < 0) return fromQ ? order.slice(0) : [];
    return order.slice(pos + 1).concat(repeat === 'all' ? order.slice(0, pos + (fromQ ? 1 : 0)) : []);
  }
  function qRow(i, k) {
    var t = TR_TRACKS[i], u = k != null;
    return '<div class="tr-q-row' + (u ? ' tr-q-u' : '') + '" role="button" tabindex="0" data-i="' + i + '"' + (u ? ' data-k="' + k + '"' : '') + '>' + artHTML(t, 'tr-q-art') +
      '<span class="tr-q-meta"><span class="tr-q-t">' + esc(t.title) + '</span><span class="tr-q-s">' + esc([t.artist, t.album].filter(Boolean).join(' · ')) + '</span></span>' +
      '<span class="tr-q-d">' + esc(durOf(t)) + '</span>' +
      (u ? '<button class="tr-q-x" type="button" aria-label="Remove ' + esc(t.title) + ' from the queue">' + I.close + '</button><span class="tr-q-drag" aria-label="Drag to reorder" title="Drag to reorder">' + I.grip + '</span>' : '') + '</div>';
  }
  function paintQueue() {
    var box = $('tr-q-list'); if (!box) return;
    var up = upNext(), n = userQ.length + up.length;
    $('tr-q-ctx').textContent = n ? n + (n === 1 ? ' song' : ' songs') : '';
    if (!n) { box.innerHTML = '<div class="tr-q-empty">Nothing up next. Swipe right on any song, or long-press it, to add it to your queue.</div>'; return; }
    var h = '';
    if (userQ.length) h += '<div class="tr-qs-h"><span>Next in queue</span><button class="tr-qs-clear" type="button" id="tr-q-clear">Clear queue</button></div><div class="tr-qs tr-qs-u">' + userQ.map(qRow).join('') + '</div>';
    if (up.length) h += '<div class="tr-qs-h"><span>Next from' + (ctxName ? ': <b>' + esc(ctxName) + '</b>' : '') + '</span></div><div class="tr-qs">' + up.slice(0, 80).map(function (i) { return qRow(i, null); }).join('') + '</div>';
    box.innerHTML = h;
    if ($('tr-q-clear')) $('tr-q-clear').onclick = function () { var was = userQ.slice(); userQ = []; afterQ(); note('Queue cleared', 'Undo', function () { userQ = was.concat(userQ); afterQ(); }); };
    box.querySelectorAll('.tr-q-row').forEach(function (r) {
      var i = +r.dataset.i, u = r.dataset.k != null, k = +r.dataset.k;
      var go = function () {
        if ((r._noClick && Date.now() - r._noClick < 700) || Date.now() - dragEnd < 500) return;
        if (u) { userQ.splice(0, k + 1); persist(); loadTrack(i, null, true); playNow(); }
        else jump(i, true);
      };
      r.onclick = function (e) { if (e.target.closest('.tr-q-x,.tr-q-drag')) return; go(); };
      r.onkeydown = function (e) { if (e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(); } if (u && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); removeQ(k); } };
      gest(r, {
        left: u ? { label: 'Remove', cls: 'rm', fn: function () { removeQ(k); } } : null,
        right: u ? null : { label: 'Add to queue', fn: function () { addQueue(i); } },
        menu: window.IPSMusic ? function (pt) { IPSMusic.menu(i, pt, u ? [{ label: 'Remove from queue', fn: function () { removeQ(k); } }] : null); } : null
      });
    });
    box.querySelectorAll('.tr-q-x').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); removeQ(+b.closest('.tr-q-row').dataset.k); }; });
    wireDrag(box);
  }
  var dragEnd = 0;
  function removeQ(k) {
    var i = userQ[k]; if (i == null) return;
    userQ.splice(k, 1); afterQ();
    note('Removed from queue', 'Undo', function () { userQ.splice(Math.min(k, userQ.length), 0, i); afterQ(); });
  }
  function afterQ() { persist(); paintQueue(); warmNext(); }
  // drag the grip to reorder "Next in queue"
  function wireDrag(box) {
    box.querySelectorAll('.tr-q-drag').forEach(function (h) {
      h.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        var row = h.closest('.tr-q-row'), list = row.parentNode, y0 = e.clientY;
        try { h.setPointerCapture(e.pointerId); } catch (er) {}
        row.classList.add('dragging');
        function move(ev) {
          var dy = ev.clientY - y0, sib = dy < 0 ? row.previousElementSibling : row.nextElementSibling;
          if (sib) {
            var r = sib.getBoundingClientRect(), mid = r.top + r.height / 2;
            if ((dy < 0 && ev.clientY < mid) || (dy > 0 && ev.clientY > mid)) {
              if (dy < 0) list.insertBefore(row, sib); else list.insertBefore(sib, row);
              y0 += (dy < 0 ? -1 : 1) * r.height; dy = ev.clientY - y0;
            }
          }
          row.style.transform = 'translateY(' + dy + 'px)';
        }
        function up() {
          h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
          row.style.transform = ''; row.classList.remove('dragging'); dragEnd = Date.now();
          userQ = Array.prototype.map.call(list.querySelectorAll('.tr-q-u'), function (r) { return +r.dataset.i; });
          afterQ();
        }
        h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
      });
    });
  }

  /* ── touch gestures: swipe a row sideways, long-press (or right/two-finger click) for options ── */
  function gest(row, o) {
    var x0, y0, id = null, mode = null, dx = 0, lp = 0;
    function reset() { clearTimeout(lp); row.classList.remove('sw-on', 'sw-armed', 'sw-l', 'sw-r'); row.style.removeProperty('--sx'); delete row.dataset.swc; mode = null; id = null; }
    row.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch' || e.target.closest('.tr-q-drag,.tr-row-act,.tr-q-x')) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; mode = null;
      if (o.menu) lp = setTimeout(function () {
        if (mode) return;
        mode = 'press'; row._noClick = Date.now();
        row.classList.add('pressed'); setTimeout(function () { row.classList.remove('pressed'); }, 260);
        try { navigator.vibrate && navigator.vibrate(10); } catch (er) {}
        o.menu({ x: x0, y: y0 });
      }, 480);
    });
    row.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id || mode === 'press' || mode === 'y') return;
      var mx = e.clientX - x0, my = e.clientY - y0;
      if (!mode) {
        if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.2 && (o.left || o.right)) { mode = 'x'; clearTimeout(lp); try { row.setPointerCapture(id); } catch (er) {} row.classList.add('sw-on'); }
        else if (Math.abs(mx) > 8 || Math.abs(my) > 8) { mode = 'y'; clearTimeout(lp); return; }
        else return;
      }
      dx = mx;
      if (dx > 0 && !o.right) dx = 0;
      if (dx < 0 && !o.left) dx = 0;
      var a = Math.abs(dx); if (a > 96) dx = (dx > 0 ? 1 : -1) * (96 + (a - 96) * 0.25);
      row.style.setProperty('--sx', dx + 'px');
      row.classList.toggle('sw-r', dx > 0); row.classList.toggle('sw-l', dx < 0);
      var side = dx > 0 ? o.right : dx < 0 ? o.left : null;
      row.dataset.swl = side ? side.label : '';
      if (side && side.cls) row.dataset.swc = side.cls; else delete row.dataset.swc;
      var arm = Math.abs(dx) > 72;
      if (arm !== row.classList.contains('sw-armed')) { row.classList.toggle('sw-armed', arm); if (arm) { try { navigator.vibrate && navigator.vibrate(6); } catch (er) {} } }
    });
    function end(e) {
      if (e.pointerId !== id) return;
      clearTimeout(lp);
      if (mode === 'x') { row._noClick = Date.now(); var act = dx > 72 ? o.right : dx < -72 ? o.left : null; reset(); if (act) act.fn(); return; }
      reset();
    }
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', function (e) { if (e.pointerId === id) reset(); });
    if (o.menu) row.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      if (row._noClick && Date.now() - row._noClick < 800) return;
      o.menu({ x: e.clientX, y: e.clientY });
    });
  }

  /* ── the listener's queue ── */
  function addQueue(list, front) {
    list = (Array.isArray(list) ? list : [list]).filter(function (i) { return TR_TRACKS[i]; });
    if (!list.length) return;
    if (HOST) { HOST.TRP.addQueue(list.map(hostIdx).filter(function (k) { return k > -1; }), front); return; }
    if (trIdx < 0 || !trAudio.src) {           // nothing playing yet: start with these
      ctxName = ''; setContext(list); persist(); loadTrack(order[0]); playNow();
      note('Playing ' + (list.length === 1 ? TR_TRACKS[list[0]].title : list.length + ' songs')); return;
    }
    if (front) userQ = list.concat(userQ); else userQ = userQ.concat(list);
    afterQ();
    var what = list.length === 1 ? '“' + TR_TRACKS[list[0]].title + '”' : list.length + ' songs';
    note(front ? what + ' plays next' : what + ' added to queue');
  }
  function note(msg, action, fn) { if (window.IPSMusic && IPSMusic.toast) IPSMusic.toast(msg, action, fn); else toast(msg); }

  /* ── core playback ─────────────────────────────────── */
  function persist() {
    var t = cur();
    st.key = t ? t.src : st.key; st.shuffle = shuffle; st.repeat = repeat; st.rate = rate;
    st.ctx = ctx.map(function (i) { return TR_TRACKS[i] && TR_TRACKS[i].src; });
    st.uq = userQ.map(function (i) { return TR_TRACKS[i] && TR_TRACKS[i].src; }).filter(Boolean);
    st.cn = ctxName; st.fq = fromQ;
    if (trAudio && t) {
      st.pos = trAudio.currentTime || 0;
      if (isPod(t) && isFinite(trAudio.duration)) {
        if (trAudio.duration - trAudio.currentTime < 20) delete podPos[t.src]; else podPos[t.src] = trAudio.currentTime;
        save(POD_KEY, podPos);
      }
    }
    save(KEY, st);
  }

  function setContext(list, name) {
    if (name !== undefined) ctxName = name || '';
    ctx = (list && list.length ? list : TR_TRACKS.map(function (_, i) { return i; })).slice();
    buildOrder();
  }
  function buildOrder() {
    order = ctx.slice();
    if (shuffle && order.length > 1) {
      for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = order[i]; order[i] = order[j]; order[j] = x; }
      var p = order.indexOf(trIdx);
      if (p > 0 && !fromQ) { order.splice(p, 1); order.unshift(trIdx); }
    }
    cpos = fromQ ? -1 : order.indexOf(trIdx);
  }
  function setShuffle(on) { shuffle = on; buildOrder(); persist(); paintModes(); paintQueue(); }
  function cycleRate() { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; trAudio.playbackRate = rate; persist(); paintModes(); }

  function loadTrack(i, resumeAt, queued) {
    var t = TR_TRACKS[i]; if (!t) return;
    trIdx = i;
    fromQ = !!queued;
    if (!queued) cpos = order.indexOf(i);
    trAudio.src = t.src;
    trAudio.playbackRate = isPod(t) ? rate : 1;
    var at = resumeAt != null ? resumeAt : (isPod(t) ? podPos[t.src] || 0 : 0);
    if (at > 0) {
      trAudio.addEventListener('loadedmetadata', function once() {
        trAudio.removeEventListener('loadedmetadata', once);
        if (at < trAudio.duration - 1) trAudio.currentTime = at;
        paintProgress();
      });
    }
    trAudio.load();
    paintMeta(); paintProgress(); persist(); warmNext();
  }

  function warmNext() { afterLoad(warmNextNow); }
  function warmNextNow() {
    var n = userQ.length ? userQ[0] : upNext()[0];
    if (n == null || !TR_TRACKS[n]) return;
    // only the first bit of the next song, so skipped songs don't cost a full download
    try { var a = new Audio(); a.preload = 'metadata'; a.src = TR_TRACKS[n].src; } catch (e) {}
  }

  function playNow() {
    show();
    var p = trAudio.play();
    if (p && p.catch) p.catch(function (err) { if (err && err.name !== 'AbortError') paintPlay(); });
  }

  /* inside the shop/archive overlay there is one player, the main page's. Lists here just drive it */
  var HOST = window.IPS_HOST || null;
  function hostIdx(i) { var s = TR_TRACKS[i] && TR_TRACKS[i].src, k = -1; HOST.TRP.tracks().some(function (t, n) { if (t.src === s) { k = n; return true; } }); return k; }
  function followHost() {
    trAudio = { src: 'host', get paused() { return !HOST.TRP.isPlaying(); }, play: function () {}, pause: function () {} };
    var last = '';
    setInterval(function () {
      var t = HOST.TRP && HOST.TRP.tracks()[HOST.TRP.current()], s = (t ? t.src : '') + trAudio.paused; if (s === last) return; last = s;
      trIdx = -1; TR_TRACKS.some(function (x, n) { if (t && x.src === t.src) { trIdx = n; return true; } });
      markLists();
    }, 300);
  }
  function jump(i, keepCtx, list) {
    if (!TR_TRACKS[i]) return;
    if (HOST) {
      var hi = hostIdx(i); if (hi < 0) return;
      if (HOST.TRP.current() === hi) HOST.TRP.toggle(); else HOST.TRP.play(hi, list && list.map(hostIdx).filter(function (k) { return k > -1; }));
      return;
    }
    if (!keepCtx) setContext(list);
    else if (ctx.indexOf(i) < 0) { ctx.push(i); buildOrder(); }
    if (i === trIdx && trAudio.src) { trAudio.paused ? playNow() : trAudio.pause(); return; }
    persist();
    loadTrack(i);
    playNow();
  }

  function toggle() {
    if (!trAudio) return;
    if (trIdx < 0 || !trAudio.src) { if (TR_TRACKS.length) jump(0); return; }
    trAudio.paused ? playNow() : trAudio.pause();
  }

  function next(auto) {
    if (!TR_TRACKS.length) return;
    if (auto && repeat === 'one') { trAudio.currentTime = 0; playNow(); return; }
    if (userQ.length) { var q = userQ.shift(); persist(); loadTrack(q, null, true); playNow(); return; }
    if (!order.length) setContext();
    var pos = posNow(), n = pos < 0 && fromQ ? order[0] : order[pos + 1];
    if (n == null) {
      if (repeat === 'all' || !auto) { if (shuffle) buildOrder(); n = order[0]; }
      else { trAudio.pause(); trAudio.currentTime = 0; paintProgress(); return; }
    }
    persist();
    loadTrack(n);
    playNow();
  }

  function prev() {
    if (!TR_TRACKS.length) return;
    if (trAudio.currentTime > 3) { trAudio.currentTime = 0; paintProgress(); return; }
    var pos = posNow(), n = fromQ ? order[pos] : order[pos - 1];
    if (n == null) n = repeat === 'all' ? order[order.length - 1] : trIdx;
    var was = !trAudio.paused;
    persist();
    loadTrack(n);
    if (was) playNow();
  }

  function prevSong() { if (trAudio && isFinite(trAudio.duration)) trAudio.currentTime = 0; prev(); }   // a swipe always goes to the previous song
  function skip(s) {
    if (!trAudio || !isFinite(trAudio.duration)) return;
    trAudio.currentTime = Math.max(0, Math.min(trAudio.duration - 0.25, trAudio.currentTime + s));
    paintProgress();
  }

  /* ── visibility ────────────────────────────────────── */
  function show() {
    var h = $('tr-player'); if (!h) return;
    h.classList.remove('tr-hidden');
    document.body.classList.add('tr-page');
  }
  function hide() {
    if (trAudio) trAudio.pause();
    closeSheet();
    var h = $('tr-player'); if (h) h.classList.add('tr-hidden');
    document.body.classList.remove('tr-page');
    st.hidden = true; persist();
  }
  /* the phone's top strip matches the full player while it's open */
  var stripWas = null;
  function strip(on) {
    var m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    if (on && stripWas === null && innerWidth < 900) { stripWas = m.content; m.content = '#f5f2eb'; }
    else if (!on && stripWas !== null) { m.content = stripWas; stripWas = null; }
  }
  function openSheet() {
    if (!built) return; strip(true);
    $('tr-player').classList.add('sheet-open');
    $('tr-sheet').setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('tr-lock');
    setTimeout(function () { var b = $('tr-pp'); if (b) b.focus({ preventScroll: true }); }, 50);
  }
  function closeSheet() {
    if (!built) return; strip(false);
    $('tr-player').classList.remove('sheet-open');
    $('tr-sheet').classList.remove('show-q');
    $('tr-sheet').setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('tr-lock');
  }

  function toast(msg) {
    var t = $('tr-toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  /* ── media session / lock screen ───────────────────── */
  function media() {
    if (!('mediaSession' in navigator)) return;
    var t = cur(); if (!t) return;
    try {
      // JPEG for the lock screen: iOS won't draw WebP or JPEG XL there
      var jpg = function (w) { var u = window.THEREIAM_IMG ? THEREIAM_IMG(t.art, w) : t.art; return new URL(u.replace('/f_webp,', '/f_jpg,'), location.href).href; };
      var art = t.art ? [96, 256, 512].map(function (w) { return { src: jpg(w), sizes: w + 'x' + w, type: 'image/jpeg' }; })
        : [{ src: new URL(SMILEY, location.href).href, sizes: '704x763', type: 'image/png' }];
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist || 'THEREIAM', album: t.project || t.album || 'In Plain Sight', artwork: art });
      // songs get previous/next on the lock screen; podcasts get the skip-back/forward buttons
      var pod = isPod(t);
      try { navigator.mediaSession.setActionHandler('seekbackward', pod ? function (d) { skip(-(d.seekOffset || 15)); } : null); } catch (e) {}
      try { navigator.mediaSession.setActionHandler('seekforward', pod ? function (d) { skip(d.seekOffset || 30); } : null); } catch (e) {}
    } catch (e) {}
  }
  function wireMedia() {
    if (!('mediaSession' in navigator)) return;
    var h = {
      play: function () { playNow(); }, pause: function () { trAudio.pause(); },
      previoustrack: function () { prev(); }, nexttrack: function () { next(); },
      seekto: function (d) { if (isFinite(d.seekTime)) { trAudio.currentTime = d.seekTime; paintProgress(); } }
    };
    Object.keys(h).forEach(function (k) { try { navigator.mediaSession.setActionHandler(k, h[k]); } catch (e) {} });
  }
  function mediaPos() {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
    try { if (isFinite(trAudio.duration)) navigator.mediaSession.setPositionState({ duration: trAudio.duration, playbackRate: trAudio.playbackRate, position: Math.min(trAudio.currentTime, trAudio.duration) }); } catch (e) {}
  }

  /* ── durations (fetched lazily, cached) ────────────── */
  function durOf(t) {
    if (t.dur) return t.dur;
    if (durs[t.src]) return fmt(durs[t.src]);
    return '';
  }
  var durQ = [], durBusy = 0, durFail = {}, durWait = false;
  function wantDur(t) {
    if (t.dur || durs[t.src] || durFail[t.src] || durQ.indexOf(t) > -1) return;
    durQ.push(t); pumpDur();
  }
  // Media fetches hold up the page's load event, so probe only after the page has loaded
  function afterLoad(fn) {
    if (document.readyState === 'complete') { (window.requestIdleCallback || setTimeout)(fn); return; }
    window.addEventListener('load', function () { (window.requestIdleCallback || setTimeout)(fn); }, { once: true });
  }
  function pumpDur() {
    if (document.readyState !== 'complete') { if (!durWait) { durWait = true; afterLoad(function () { durWait = false; pumpDur(); }); } return; }
    while (durBusy < 3 && durQ.length) {
      (function (t) {
        durBusy++;
        var a = new Audio(); a.preload = 'metadata';
        var done = function () { durBusy--; a.removeAttribute('src'); pumpDur(); };
        a.onloadedmetadata = function () { if (isFinite(a.duration)) { durs[t.src] = a.duration; save(DUR_KEY, durs); refreshLists(); } done(); };
        a.onerror = function () { durFail[t.src] = 1; done(); };
        a.src = t.src;
      })(durQ.shift());
    }
  }

  /* ── tracklists ────────────────────────────────────── */
  var EQ = '<span class="tr-eq" aria-hidden="true"><i></i><i></i><i></i></span>';
  function renderList(el, idxs, opts) {
    if (!el) return;
    opts = opts || {};
    idxs = (idxs || []).filter(function (i) { return TR_TRACKS[i]; });
    lists = lists.filter(function (l) { return l.el !== el && document.body.contains(l.el); });
    lists.push({ el: el, idxs: idxs, opts: opts });
    if (!idxs.length) { el.innerHTML = '<div class="tr-empty">' + esc(opts.empty || 'Nothing here yet.') + '</div>'; return; }
    var pod = opts.kind === 'podcast', noArt = opts.art === false, acts = !!(opts.add || opts.remove);
    el.classList.add('tr-list');
    el.classList.toggle('tr-list-pod', pod);
    el.classList.toggle('tr-list-noart', noArt);
    el.classList.toggle('tr-list-acts', acts);
    el.innerHTML = idxs.map(function (i, n) {
      var t = TR_TRACKS[i];
      wantDur(t);
      var saved = pod && podPos[t.src] && durs[t.src] ? Math.min(1, podPos[t.src] / durs[t.src]) : 0;
      var sub = opts.sub ? opts.sub(t, i) : pod ? [niceDate(t.date), t.artist].filter(Boolean).join(' · ') : [t.artist, t.project].filter(Boolean).join(' · ');
      return '<div class="tr-row" data-i="' + i + '" role="button" tabindex="0" aria-label="Play ' + esc(t.title) + '">' +
        '<span class="tr-row-n"><span class="tr-row-num">' + (opts.num ? opts.num(t, n) : n + 1) + '</span>' + EQ + '<span class="tr-row-play">' + I.play + '</span></span>' +
        (noArt ? '' : artHTML(t, 'tr-row-art')) +
        '<span class="tr-row-meta"><span class="tr-row-t">' + esc(t.title) + (t.favorite ? ' <em class="tr-fav">♥</em>' : '') + '</span>' +
          (sub ? '<span class="tr-row-s">' + esc(sub) + '</span>' : '') +
          (pod && t.desc ? '<span class="tr-row-desc">' + esc(t.desc) + '</span>' : '') +
          (saved > 0.01 ? '<span class="tr-row-prog"><i style="width:' + (saved * 100).toFixed(1) + '%"></i></span>' : '') +
        '</span>' +
        '<span class="tr-row-d">' + esc(durOf(t)) + '</span>' +
        (acts ? '<span class="tr-row-acts">' + (opts.add ? '<button class="tr-row-act" type="button" data-act="add" aria-label="Add ' + esc(t.title) + ' to a playlist" title="Add to a playlist">' + I.plus + '</button>' : '') +
          (opts.remove ? '<button class="tr-row-act" type="button" data-act="remove" aria-label="Remove ' + esc(t.title) + '" title="Remove from this playlist">' + I.minus + '</button>' : '') + '</span>' : '') +
        '</div>';
    }).join('');
    el.querySelectorAll('.tr-row-act').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); var i = +b.closest('.tr-row').dataset.i; (b.dataset.act === 'add' ? opts.add : opts.remove)(i, b); };
      b.onkeydown = function (e) { e.stopPropagation(); };
    });
    el.querySelectorAll('.tr-row').forEach(function (r) {
      var go = function () {
        if (r._noClick && Date.now() - r._noClick < 700) return;
        if (opts.play) opts.play(+r.dataset.i, idxs);
        else { if (opts.ctxName !== undefined) ctxName = opts.ctxName; jump(+r.dataset.i, false, idxs); }
      };
      r.onclick = go;
      if (!pod) {
        var i = +r.dataset.i;
        gest(r, {
          right: { label: 'Add to queue', fn: function () { addQueue(i); } },
          left: opts.remove ? { label: 'Remove', cls: 'rm', fn: function () { opts.remove(i); } } : { label: 'Play next', cls: 'nx', fn: function () { addQueue(i, true); } },
          menu: window.IPSMusic ? function (pt) { IPSMusic.menu(i, pt, opts.menuExtra ? opts.menuExtra(i) : null); } : null
        });
      }
      r.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
    markLists();
  }
  function markLists() {
    var playing = trAudio && !trAudio.paused;
    lists.forEach(function (l) {
      l.el.querySelectorAll('.tr-row').forEach(function (r) {
        var on = +r.dataset.i === trIdx && trIdx > -1;
        r.classList.toggle('cur', on);
        r.classList.toggle('playing', on && playing);
        var d = r.querySelector('.tr-row-d'), t = TR_TRACKS[+r.dataset.i];
        if (d && t && !d.textContent) d.textContent = durOf(t);
      });
    });
  }
  function refreshLists() { markLists(); }

  /* ── boot ──────────────────────────────────────────── */
  function initAudio() {
    trAudio = new Audio();
    trAudio.preload = 'metadata';
    trAudio.volume = st.vol != null ? st.vol : 1;
    trAudio.addEventListener('play', function () { st.playing = true; st.hidden = false; persist(); paintPlay(); });
    trAudio.addEventListener('playing', function () { $('tr-player') && $('tr-player').classList.remove('is-wait'); media(); mediaPos(); });
    trAudio.addEventListener('pause', function () { st.playing = false; persist(); paintPlay(); paintProgress(); });
    trAudio.addEventListener('waiting', function () { $('tr-player') && $('tr-player').classList.add('is-wait'); });
    trAudio.addEventListener('canplay', function () { $('tr-player') && $('tr-player').classList.remove('is-wait'); });
    trAudio.addEventListener('ended', function () { var t = cur(); if (isPod(t)) { delete podPos[t.src]; save(POD_KEY, podPos); } next(true); });
    trAudio.addEventListener('loadedmetadata', function () {
      var t = cur(); if (t && isFinite(trAudio.duration)) { durs[t.src] = trAudio.duration; save(DUR_KEY, durs); }
      paintProgress(); mediaPos(); paintQueue(); refreshLists();
    });
    trAudio.addEventListener('progress', paintProgress);
    trAudio.addEventListener('seeked', function () { paintProgress(); mediaPos(); });
    trAudio.addEventListener('error', function () {
      if (!trAudio.src || trAudio.src === location.href) return;
      $('tr-player') && $('tr-player').classList.remove('is-wait');
      toast('This track couldn’t load.');
      var was = st.playing;
      if (was && order.length > 1) setTimeout(function () { next(true); }, 1200);
    });
    setInterval(function () { if (trAudio && !trAudio.paused) persist(); }, 3000);
    window.addEventListener('pagehide', persist);
    window.addEventListener('beforeunload', persist);
    document.addEventListener('keydown', function (e) {
      if (!built || $('tr-player').classList.contains('tr-hidden')) return;
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
      if (e.key === 'Escape' && $('tr-player').classList.contains('sheet-open')) { closeSheet(); return; }
      if (e.code === 'Space' && !(tag === 'button' || e.target.getAttribute('role') === 'button')) { e.preventDefault(); toggle(); }
    });
    wireMedia();
  }

  function restore() {
    var i = -1;
    if (st.key) TR_TRACKS.some(function (t, n) { if (t.src === st.key) { i = n; return true; } });
    var c = (st.ctx || []).map(function (src) { var k = -1; TR_TRACKS.some(function (t, n) { if (t.src === src) { k = n; return true; } }); return k; }).filter(function (k) { return k > -1; });
    setContext(c);
    userQ = (st.uq || []).map(function (src) { var k = -1; TR_TRACKS.some(function (t, n) { if (t.src === src) { k = n; return true; } }); return k; }).filter(function (k) { return k > -1; });
    if (i < 0) return;
    loadTrack(i, st.pos || 0, !!st.fq && ctx.indexOf(i) < 0);
    if (st.hidden) return;
    show();
    if (st.playing) {
      var p = trAudio.play();
      if (p && p.catch) p.catch(function () { st.playing = false; persist(); paintPlay(); });
    }
  }

  function init() {
    TR_TRACKS = gather();
    if (HOST) { followHost(); document.dispatchEvent(new Event('thereiam:player-ready')); return; }
    if (!trAudio) initAudio();
    if (!built && !buildDOM()) return;
    restore();
    paintModes(); paintPlay(); paintProgress();
    if (typeof window.trBuildSoundSection === 'function' && document.getElementById('sound-tracklist')) window.trBuildSoundSection();
    document.dispatchEvent(new Event('thereiam:player-ready'));
  }

  // Cloud data arrives after load: merge without interrupting playback
  document.addEventListener('thereiam:cloud-ready', function () {
    if (!trAudio) return; // not booted yet; init() will read the patched content
    var next = gather();
    if (JSON.stringify(next.map(function (t) { return t.src + t.title + t.art; })) === JSON.stringify(TR_TRACKS.map(function (t) { return t.src + t.title + t.art; }))) return;
    var curSrc = cur() && cur().src, ctxSrc = ctx.map(function (i) { return TR_TRACKS[i] && TR_TRACKS[i].src; }), qSrc = userQ.map(function (i) { return TR_TRACKS[i] && TR_TRACKS[i].src; });
    TR_TRACKS = next;
    if (HOST) { document.dispatchEvent(new Event('thereiam:player-ready')); return; }
    trIdx = -1;
    TR_TRACKS.some(function (t, n) { if (t.src === curSrc) { trIdx = n; return true; } });
    ctx = ctxSrc.map(function (s) { var k = -1; TR_TRACKS.some(function (t, n) { if (t.src === s) { k = n; return true; } }); return k; }).filter(function (k) { return k > -1; });
    userQ = qSrc.map(function (s) { var k = -1; TR_TRACKS.some(function (t, n) { if (t.src === s) { k = n; return true; } }); return k; }).filter(function (k) { return k > -1; });
    if (!ctx.length) setContext(); else buildOrder();
    if (trIdx < 0 && !trAudio.src && st.key) restore();
    paintMeta();
    document.dispatchEvent(new Event('thereiam:player-ready'));
  });

  /* ── public API ────────────────────────────────────── */
  window.TRP = {
    tracks: function () { return TR_TRACKS; },
    current: function () { return trIdx; },
    isPlaying: function () { return !!(trAudio && !trAudio.paused); },
    play: function (i, list) { jump(i, false, list); },
    shuffleAll: function (list) {
      shuffle = true; fromQ = false; setContext(list); paintModes();
      if (!order.length) return;
      // a fresh shuffle shouldn't just restart the song that's already on
      if (order.length > 1 && order[0] === trIdx) { order.push(order.shift()); }
      persist(); loadTrack(order[0]); playNow();
    },
    // play a list in order (or shuffled), starting from track i (defaults to the first)
    playList: function (list, i, shuf, name) {
      list = (list || []).filter(function (k) { return TR_TRACKS[k]; });
      if (!list.length) return;
      if (name !== undefined) ctxName = name || '';
      if (shuf) { window.TRP.shuffleAll(list); return; }
      shuffle = false; setContext(list); paintModes();
      var k = i != null && list.indexOf(i) > -1 ? i : list[0];
      if (k === trIdx && trAudio.src && ctx.length) { if (trAudio.paused) playNow(); paintQueue(); return; }
      persist(); loadTrack(k); playNow();
    },
    // put a track right after the one playing
    addQueue: addQueue,                                   // (index or [indexes], front?)
    queueNext: function (i) { addQueue(i, true); },
    queue: function () { return userQ.slice(); },
    clearQueue: function () { userQ = []; afterQ(); },
    gest: gest,
    paintFav: function () { paintFav(); },
    playItem: function (o) {
      var n = norm(o, o.kind || 'music'); if (!n.src) return;
      var k = -1; TR_TRACKS.some(function (t, x) { if (t.src === n.src) { k = x; return true; } });
      if (k < 0) { TR_TRACKS.push(n); k = TR_TRACKS.length - 1; }
      jump(k, false, [k]);
    },
    list: renderList, refresh: refreshLists,
    open: openSheet, close: closeSheet, toggle: toggle, next: next, prev: prev, hide: hide,
    fmt: fmt, durOf: function (i) { return TR_TRACKS[i] ? durOf(TR_TRACKS[i]) : ''; }
  };

  /* ── v3 compatibility (other pages still call these) ── */
  window.trJump = function (i) { jump(i); };
  window.trToggle = toggle;
  window.trNext = function () { next(); };
  window.trPrev = prev;
  window.trHide = hide;
  window.trReveal = show;
  window.trSyncSoundTab = refreshLists;
  window.trSetSoundFilter = function (f, btn) {
    trCurrentFilter = f;
    document.querySelectorAll('.sound-subtab').forEach(function (b) { b.classList.remove('active'); });
    if (btn) btn.classList.add('active');
    window.trBuildSoundSection();
  };
  window.trBuildSoundSection = function () {
    var el = document.getElementById('sound-tracklist'); if (!el) return;
    var tabs = document.getElementById('sound-subtabs');
    if (tabs) {
      tabs.querySelectorAll('.sound-subtab[data-filter^="proj:"]').forEach(function (b) { b.remove(); });
      var seen = {};
      TR_TRACKS.forEach(function (t) {
        if (!t.project || seen[t.project]) return; seen[t.project] = 1;
        var b = document.createElement('button');
        b.className = 'sound-subtab' + (trCurrentFilter === 'proj:' + t.project ? ' active' : '');
        b.textContent = t.project;
        b.onclick = function () { window.trSetSoundFilter('proj:' + t.project, b); };
        tabs.appendChild(b);
      });
    }
    var idx = TR_TRACKS.map(function (_, i) { return i; }).filter(function (i) {
      var t = TR_TRACKS[i];
      if (trCurrentFilter === 'favorites') return t.favorite;
      if (trCurrentFilter.indexOf('proj:') === 0) return t.project === trCurrentFilter.slice(5);
      return true;
    });
    var c = document.getElementById('tr-sound-count'); if (c) c.textContent = idx.length + ' track' + (idx.length === 1 ? '' : 's');
    renderList(el, idx, { empty: 'No tracks uploaded yet.' });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
