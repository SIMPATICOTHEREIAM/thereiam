/**
 * In Plain Sight — Music library (index.html, Music tab)
 * Albums, singles, all songs, and playlists saved on this device.
 *
 * Albums are built from the "Album" (project) field on each track. Tracks with no album
 * show as singles. Playlists live in localStorage on the visitor's own phone/browser.
 *
 * Routes (inside the Music tab):  #music · #music/album/<id> · #music/playlist/<id>
 * Needs thereiam-player.js (window.TRP).  Exposes window.IPSMusic.
 */
(function () {
  'use strict';

  var PL_KEY = 'ips_playlists_v1', SMILEY = 'logo2.png';
  var route = '', storageOK = true, playlists = loadPL();

  /* ── utils ─────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'x'; }
  function hash(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36).slice(0, 5); }
  function img(u, w) { return window.THEREIAM_IMG ? THEREIAM_IMG(u, w) : u; }
  function T() { return window.TRP ? TRP.tracks() : []; }
  function year(d) { var m = /^(\d{4})/.exec(d || ''); if (m) return m[1]; var t = Date.parse(d); return isNaN(t) ? '' : String(new Date(t).getFullYear()); }
  function longDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || '');
    if (!m) return d || '';
    return ['January','February','March','April','May','June','July','August','September','October','November','December'][+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1];
  }
  function secs(str) { var p = String(str || '').split(':').map(Number); if (!p.length || p.some(isNaN)) return 0; return p.reduce(function (a, b) { return a * 60 + b; }, 0); }
  function totalTime(idxs) {
    var s = 0, all = true;
    idxs.forEach(function (i) { var d = secs(TRP.durOf(i)); if (d) s += d; else all = false; });
    if (!s) return '';
    var m = Math.round(s / 60);
    return (all ? '' : 'about ') + (m >= 60 ? Math.floor(m / 60) + ' hr ' + (m % 60) + ' min' : m + (m === 1 ? ' minute' : ' minutes'));
  }
  function songs(n) { return n + (n === 1 ? ' song' : ' songs'); }
  function mostCommon(arr) {
    var c = {}, best = '', n = 0;
    arr.forEach(function (v) { if (!v) return; c[v] = (c[v] || 0) + 1; if (c[v] > n) { n = c[v]; best = v; } });
    return best;
  }

  /* ── library ───────────────────────────────────────── */
  function musicIdx() { return T().map(function (t, i) { return t.kind === 'music' ? i : -1; }).filter(function (i) { return i > -1; }); }

  function albums() {
    var tr = T(), map = {}, list = [];
    musicIdx().forEach(function (i) {
      var t = tr[i], name = String(t.album || t.project || '').trim();
      var id = name ? slug(name) : 's-' + slug(t.title) + '-' + hash(t.src);
      if (!map[id]) { map[id] = { id: id, title: name || t.title, single: !name, tracks: [] }; list.push(map[id]); }
      map[id].tracks.push(i);
    });
    list.forEach(function (a) {
      // songs without a track # keep the order they were added in
      var eff = {};
      a.tracks.slice().sort(function (x, y) { return String(tr[x].created).localeCompare(String(tr[y].created)); })
        .forEach(function (i, r) { eff[i] = tr[i].trackNo || r + 1; });
      a.tracks.sort(function (x, y) {
        return eff[x] - eff[y] || (tr[y].trackNo ? 1 : 0) - (tr[x].trackNo ? 1 : 0) || String(tr[x].created).localeCompare(String(tr[y].created)) || tr[x].title.localeCompare(tr[y].title);
      });
      var ts = a.tracks.map(function (i) { return tr[i]; });
      a.art = mostCommon(ts.map(function (t) { return t.art; }));
      a.date = mostCommon(ts.map(function (t) { return t.date; }));
      a.artist = mostCommon(ts.map(function (t) { return t.artist; }));
      a.latest = ts.reduce(function (m, t) { return String(t.created) > m ? String(t.created) : m; }, '');
      // an "album" with one song and the same name as the song is really a single
      if (!a.single && ts.length === 1 && slug(ts[0].title) === slug(a.title)) a.single = true;
    });
    return list.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || b.latest.localeCompare(a.latest) || a.title.localeCompare(b.title); });
  }
  function findAlbum(id) { var a = albums(); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function allSongs() { return albums().reduce(function (out, a) { return out.concat(a.tracks); }, []); }

  /* ── playlists (this device only) ──────────────────── */
  function loadPL() {
    try { var v = JSON.parse(localStorage.getItem(PL_KEY) || '[]'); return Array.isArray(v) ? v.filter(function (p) { return p && p.id && Array.isArray(p.srcs); }) : []; }
    catch (e) { storageOK = false; return []; }
  }
  function savePL() {
    try { localStorage.setItem(PL_KEY, JSON.stringify(playlists)); storageOK = true; } catch (e) { storageOK = false; }
  }
  function findPL(id) { for (var i = 0; i < playlists.length; i++) if (playlists[i].id === id) return playlists[i]; return null; }
  function plIdx(p) {
    var tr = T(), by = {};
    tr.forEach(function (t, i) { if (t.kind === 'music') by[t.src] = i; });
    return p.srcs.map(function (s) { return by[s]; }).filter(function (i) { return i != null; });
  }
  function newPL(name) {
    var p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name, srcs: [], created: new Date().toISOString() };
    playlists.unshift(p); savePL(); return p;
  }
  function addTo(p, i) {
    var t = T()[i]; if (!t) return;
    if (p.srcs.indexOf(t.src) > -1) { toast('Already in ' + p.name); return; }
    p.srcs.push(t.src); p.updated = new Date().toISOString(); savePL();
    toast('Added to ' + p.name);
    if (route === 'playlist/' + p.id || route === '') rerender();
  }

  /* ── artwork ───────────────────────────────────────── */
  function cover(art, w, cls) {
    if (art) return '<div class="ipm-art ' + (cls || '') + '"><img src="' + esc(img(art, w)) + '" alt="" loading="lazy"/></div>';
    return '<div class="ipm-art ipm-art-fb ' + (cls || '') + '"><img src="' + SMILEY + '" alt=""/></div>';
  }
  function plCover(p, w, cls) {
    var tr = T(), arts = [];
    plIdx(p).forEach(function (i) { var a = tr[i].art; if (a && arts.indexOf(a) < 0) arts.push(a); });
    if (arts.length >= 4) return '<div class="ipm-art ipm-mosaic ' + (cls || '') + '">' + arts.slice(0, 4).map(function (a) { return '<img src="' + esc(img(a, Math.round(w / 2))) + '" alt="" loading="lazy"/>'; }).join('') + '</div>';
    if (arts.length) return cover(arts[0], w, cls);
    return '<div class="ipm-art ipm-art-pl ' + (cls || '') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></div>';
  }
  var PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  var SHUF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  var PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

  /* ── views ─────────────────────────────────────────── */
  var lastEl = null, lastLimit = false;
  function rerender() { if (lastEl) render(lastEl, lastLimit); }

  function actions(playId, shufId, playLabel, shufLabel) {
    return '<div class="ipm-actions"><button class="ipm-btn ipm-solid" id="' + playId + '">' + PLAY + '<span>' + (playLabel || 'Play') + '</span></button>' +
      '<button class="ipm-btn" id="' + shufId + '">' + SHUF + '<span>' + (shufLabel || 'Shuffle') + '</span></button></div>';
  }
  function albumCard(a) {
    var n = a.tracks.length;
    return '<div class="ipm-card" data-album="' + esc(a.id) + '" role="link" tabindex="0" aria-label="' + esc(a.title) + (a.single ? ', single' : ', album') + '">' +
      '<div class="ipm-cover">' + cover(a.art, 480) + '<button class="ipm-cplay" data-play-album="' + esc(a.id) + '" aria-label="Play ' + esc(a.title) + '">' + PLAY + '</button></div>' +
      '<div class="ipm-ct">' + esc(a.title) + '</div>' +
      '<div class="ipm-cs">' + esc([a.single ? 'Single' : 'Album', year(a.date)].filter(Boolean).join(' · ')) + (a.single || n < 2 ? '' : ' · ' + n + ' songs') + '</div></div>';
  }
  function plCard(p) {
    var n = plIdx(p).length;
    return '<div class="ipm-card" data-pl="' + esc(p.id) + '" role="link" tabindex="0" aria-label="Playlist ' + esc(p.name) + '">' +
      '<div class="ipm-cover">' + plCover(p, 480) + (n ? '<button class="ipm-cplay" data-play-pl="' + esc(p.id) + '" aria-label="Play ' + esc(p.name) + '">' + PLAY + '</button>' : '') + '</div>' +
      '<div class="ipm-ct">' + esc(p.name) + '</div><div class="ipm-cs">Playlist · ' + songs(n) + '</div></div>';
  }

  function vHome(el, limit) {
    var A = albums(), all = allSongs();
    var h = actions('ipm-play-all', 'ipm-shuf-all', 'Play', 'Shuffle all');
    h += '<div class="ipm-h"><span>Albums &amp; Singles</span></div>';
    h += '<div class="ipm-grid">' + (limit ? A.slice(0, 6) : A).map(albumCard).join('') + '</div>';
    if (!limit || playlists.length) {
      h += '<div class="ipm-h"><span>Your Playlists</span><em>' + (storageOK ? 'Saved on this device' : 'Your browser isn’t saving these, so they’ll clear when you leave') + '</em></div>';
      h += '<div class="ipm-grid">' + (limit ? '' : '<div class="ipm-card ipm-new" data-newpl role="button" tabindex="0" aria-label="New playlist"><div class="ipm-cover"><div class="ipm-art ipm-art-new">' + PLUS + '</div></div><div class="ipm-ct">New Playlist</div><div class="ipm-cs">Tap + on any song to add it</div></div>') +
        (limit ? playlists.slice(0, 6) : playlists).map(plCard).join('') + '</div>';
    }
    if (!limit) {
      h += '<div class="ipm-h"><span>All Songs</span><em>' + songs(all.length) + '</em></div><div id="ipm-songs"></div>';
    }
    el.innerHTML = h;
    $('ipm-play-all').onclick = function () { TRP.playList(all); };
    $('ipm-shuf-all').onclick = function () { TRP.playList(all, null, true); };
    if (!limit) TRP.list($('ipm-songs'), all, { kind: 'music', sub: function (t) { return [t.artist, t.album || 'Single'].filter(Boolean).join(' · '); }, add: menu, play: function (i) { TRP.playList(all, i); } });
    wireCards(el);
  }

  function header(o) {
    return '<button class="ipm-back" data-back>' + BACK + '<span>Music</span></button>' +
      '<div class="ipm-head">' + o.art +
        '<div class="ipm-hmeta"><div class="ipm-eye">' + esc(o.eye) + '</div><h2 class="ipm-title">' + esc(o.title) + '</h2>' +
          (o.artist ? '<div class="ipm-artist">' + esc(o.artist) + '</div>' : '') +
          '<div class="ipm-sub">' + esc(o.sub) + '</div>' + o.buttons + (o.extra || '') + '</div></div>';
  }

  function vAlbum(el, a) {
    var tr = T();
    var artists = a.tracks.map(function (i) { return tr[i].artist; });
    var mixed = artists.some(function (x) { return x && x !== a.artist; });
    el.innerHTML = header({
      art: cover(a.art, 900, 'ipm-big'), eye: a.single ? 'Single' : 'Album', title: a.title, artist: a.artist,
      sub: [year(a.date), songs(a.tracks.length), totalTime(a.tracks)].filter(Boolean).join(' · '),
      buttons: actions('ipm-a-play', 'ipm-a-shuf')
    }) + '<div id="ipm-tracks" class="ipm-tracks"></div>' +
      '<div class="ipm-foot">' + esc(longDate(a.date)) + (a.date ? '<br/>' : '') + esc([songs(a.tracks.length), totalTime(a.tracks)].filter(Boolean).join(', ')) + '</div>';
    $('ipm-a-play').onclick = function () { TRP.playList(a.tracks); };
    $('ipm-a-shuf').onclick = function () { TRP.playList(a.tracks, null, true); };
    TRP.list($('ipm-tracks'), a.tracks, {
      kind: 'music', art: false,
      num: function (t, n) { return t.trackNo || n + 1; },
      sub: function (t) { return mixed && t.artist !== a.artist ? t.artist : ''; },
      add: menu, play: function (i) { TRP.playList(a.tracks, i); }
    });
    wireCards(el);
  }

  function vPlaylist(el, p) {
    var idx = plIdx(p);
    el.innerHTML = header({
      art: plCover(p, 900, 'ipm-big'), eye: 'Playlist', title: p.name, artist: '',
      sub: [songs(idx.length), totalTime(idx), 'Saved on this device'].filter(Boolean).join(' · '),
      buttons: idx.length ? actions('ipm-p-play', 'ipm-p-shuf') : '',
      extra: '<div class="ipm-links"><button class="ipm-link" id="ipm-p-ren">Rename</button><button class="ipm-link" id="ipm-p-del">Delete playlist</button></div>'
    }) + '<div id="ipm-tracks" class="ipm-tracks"></div>';
    if (idx.length) {
      $('ipm-p-play').onclick = function () { TRP.playList(idx); };
      $('ipm-p-shuf').onclick = function () { TRP.playList(idx, null, true); };
    }
    $('ipm-p-ren').onclick = function () {
      ask({ title: 'Rename playlist', value: p.name, ok: 'Save' }).then(function (v) { if (v) { p.name = v; savePL(); rerender(); } });
    };
    $('ipm-p-del').onclick = function () {
      ask({ title: 'Delete “' + p.name + '”?', body: 'This only removes the playlist from this device. The songs stay on the site.', ok: 'Delete', danger: true }).then(function (v) {
        if (!v) return; playlists = playlists.filter(function (x) { return x !== p; }); savePL(); go(''); toast('Playlist deleted');
      });
    };
    if (!idx.length) { $('ipm-tracks').innerHTML = '<div class="ipm-empty">No songs yet. Tap <b>+</b> next to any song to add it here.<br/><button class="ipm-link" data-back>Browse music</button></div>'; wireCards(el); return; }
    TRP.list($('ipm-tracks'), idx, {
      kind: 'music', sub: function (t) { return [t.artist, t.album || 'Single'].filter(Boolean).join(' · '); },
      remove: function (i) {
        var src = T()[i].src; p.srcs = p.srcs.filter(function (s) { return s !== src; }); savePL(); rerender();
        toast('Removed from ' + p.name, 'Undo', function () { p.srcs.push(src); savePL(); rerender(); });
      },
      play: function (i) { TRP.playList(idx, i); }
    });
    wireCards(el);
  }

  function wireCards(el) {
    el.querySelectorAll('[data-album]').forEach(function (c) { open(c, function () { go('album/' + c.dataset.album); }); });
    el.querySelectorAll('[data-pl]').forEach(function (c) { open(c, function () { go('playlist/' + c.dataset.pl); }); });
    el.querySelectorAll('[data-newpl]').forEach(function (c) {
      open(c, function () { ask({ title: 'New playlist', value: '', ok: 'Create', ph: 'Late night drive' }).then(function (v) { if (v) { var p = newPL(v); go('playlist/' + p.id); } }); });
    });
    el.querySelectorAll('[data-back]').forEach(function (b) { b.onclick = function () { go(''); }; });
    el.querySelectorAll('[data-play-album]').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); var a = findAlbum(b.dataset.playAlbum); if (a) TRP.playList(a.tracks); };
    });
    el.querySelectorAll('[data-play-pl]').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); var p = findPL(b.dataset.playPl); if (p) TRP.playList(plIdx(p)); };
    });
  }
  function open(el, fn) {
    el.onclick = fn;
    el.onkeydown = function (e) { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fn(); } };
  }

  function render(el, limit) {
    if (!el || !window.TRP) return;
    lastEl = el; lastLimit = limit;
    el.classList.add('ipm');
    if (!musicIdx().length) { el.innerHTML = '<div class="tr-empty">No tracks yet.</div>'; return; }
    var m = /^(album|playlist)\/(.+)$/.exec(limit ? '' : route);
    if (m && m[1] === 'album') { var a = findAlbum(m[2]); if (a) return vAlbum(el, a); }
    if (m && m[1] === 'playlist') { var p = findPL(m[2]); if (p) return vPlaylist(el, p); }
    vHome(el, limit);
  }

  function go(sub) {
    var h = '#music' + (sub ? '/' + sub : '');
    if (location.hash !== h) history.pushState(null, '', h);
    if (window.IPS) IPS.show('music' + (sub ? '/' + sub : ''));
    var sec = document.querySelector('[data-sec="music"]');
    if (sec) { var y = sec.getBoundingClientRect().top + window.pageYOffset - 70; if (Math.abs(window.pageYOffset - y) > 40) window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }
  }

  /* ── add-to-playlist menu ──────────────────────────── */
  var menuEl = null;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', menuKey, true); } }
  function outside(e) { if (menuEl && !menuEl.contains(e.target)) closeMenu(); }
  function menuKey(e) { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } }
  function menu(i, anchor) {
    closeMenu();
    var t = T()[i]; if (!t) return;
    var m = document.createElement('div');
    m.className = 'ipm-menu'; m.setAttribute('role', 'menu');
    m.innerHTML = '<div class="ipm-mh">' + esc(t.title) + '</div>' +
      (TRP.current() === i ? '' : '<button role="menuitem" data-m="next">Play next</button><div class="ipm-msep"></div>') +
      '<div class="ipm-mlabel">Add to playlist</div>' +
      '<button role="menuitem" data-m="new">' + PLUS + 'New playlist…</button>' +
      playlists.map(function (p) { var on = p.srcs.indexOf(t.src) > -1; return '<button role="menuitem" data-m="pl" data-id="' + esc(p.id) + '"' + (on ? ' class="on"' : '') + '>' + esc(p.name) + (on ? '<i>Added</i>' : '') + '</button>'; }).join('');
    document.body.appendChild(m); menuEl = m;
    var r = anchor.getBoundingClientRect(), w = m.offsetWidth, hgt = m.offsetHeight;
    var left = Math.min(window.innerWidth - w - 10, Math.max(10, r.right - w));
    var top = r.bottom + 6 + hgt > window.innerHeight - 10 ? Math.max(10, r.top - hgt - 6) : r.bottom + 6;
    m.style.left = left + 'px'; m.style.top = top + 'px';
    m.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.m; closeMenu();
        if (k === 'next') { TRP.queueNext(i); toast('Playing next'); }
        if (k === 'pl') { var p = findPL(b.dataset.id); if (p) addTo(p, i); }
        if (k === 'new') ask({ title: 'New playlist', value: '', ok: 'Create', ph: 'Late night drive' }).then(function (v) { if (v) { var p = newPL(v); addTo(p, i); } });
      };
    });
    var first = m.querySelector('button'); if (first) first.focus({ preventScroll: true });
    setTimeout(function () { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', menuKey, true); }, 0);
  }
  window.addEventListener('resize', closeMenu);
  window.addEventListener('scroll', closeMenu, { passive: true });

  /* ── small dialog (name / confirm) ─────────────────── */
  function ask(o) {
    return new Promise(function (res) {
      var d = document.createElement('div');
      d.className = 'ipm-dlg-veil';
      d.innerHTML = '<div class="ipm-dlg" role="dialog" aria-modal="true"><h3>' + esc(o.title) + '</h3>' + (o.body ? '<p>' + esc(o.body) + '</p>' : '') +
        (o.value != null ? '<input class="ipm-inp" maxlength="60" placeholder="' + esc(o.ph || 'Playlist name') + '" value="' + esc(o.value) + '"/>' : '') +
        '<div class="ipm-dlg-b"><button class="ipm-btn" data-no>Cancel</button><button class="ipm-btn ipm-solid' + (o.danger ? ' ipm-danger' : '') + '" data-ok>' + esc(o.ok || 'OK') + '</button></div></div>';
      document.body.appendChild(d);
      requestAnimationFrame(function () { d.classList.add('on'); });
      var inp = d.querySelector('input');
      function done(v) { d.classList.remove('on'); setTimeout(function () { d.remove(); }, 200); document.removeEventListener('keydown', key, true); res(v); }
      function ok() { if (inp) { var v = inp.value.trim(); if (!v) { inp.focus(); return; } done(v); } else done(true); }
      function key(e) { if (e.key === 'Escape') { e.stopPropagation(); done(null); } if (e.key === 'Enter') { e.preventDefault(); ok(); } }
      d.querySelector('[data-ok]').onclick = ok;
      d.querySelector('[data-no]').onclick = function () { done(null); };
      d.onclick = function (e) { if (e.target === d) done(null); };
      document.addEventListener('keydown', key, true);
      setTimeout(function () { (inp || d.querySelector('[data-ok]')).focus(); if (inp) inp.select(); }, 60);
    });
  }

  /* ── toast ─────────────────────────────────────────── */
  var toastEl = null, toastT = 0;
  function toast(msg, action, fn) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'ipm-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button>' + esc(action) + '</button>' : '');
    if (action) toastEl.querySelector('button').onclick = function () { toastEl.classList.remove('on'); fn(); };
    toastEl.classList.toggle('lift', document.body.classList.contains('tr-page'));
    toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, action ? 5000 : 2200);
  }

  // another tab changed the playlists: pick it up
  window.addEventListener('storage', function (e) { if (e.key === PL_KEY) { playlists = loadPL(); rerender(); } });

  window.IPSMusic = {
    render: render,
    setRoute: function (r) { route = r || ''; },
    menu: menu,
    albums: albums, allSongs: allSongs,
    playlists: function () { return playlists; }
  };
})();
