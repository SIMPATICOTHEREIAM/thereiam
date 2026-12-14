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

  var PL_KEY = 'ips_playlists_v1', FAV_KEY = 'ips_favorites_v1', SMILEY = 'logo2.png';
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
    try { localStorage.setItem(PL_KEY, JSON.stringify(playlists)); localStorage.setItem(FAV_KEY, JSON.stringify(FAV.srcs)); storageOK = true; } catch (e) { storageOK = false; }
  }
  function findPL(id) { if (id === FAV.id) return FAV; for (var i = 0; i < playlists.length; i++) if (playlists[i].id === id) return playlists[i]; return null; }

  /* ── favorites: a built-in playlist on this device ── */
  var FAV = { id: 'favorites', name: 'Favorites', fav: true, srcs: loadFav() };
  function loadFav() { try { var v = JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : []; } catch (e) { return []; } }
  function isFav(i) { var t = T()[i]; return !!t && FAV.srcs.indexOf(t.src) > -1; }
  function toggleFav(i) {
    var t = T()[i]; if (!t) return;
    var on = !isFav(i);
    if (on) FAV.srcs.unshift(t.src); else FAV.srcs = FAV.srcs.filter(function (s) { return s !== t.src; });
    savePL();
    toast(on ? 'Added to Favorites' : 'Removed from Favorites', on ? '' : 'Undo', on ? null : function () { toggleFav(i); });
    if (window.TRP && TRP.paintFav) TRP.paintFav();
    if (route === '' || route === 'playlist/favorites') rerender();
  }
  function plIdx(p) {
    var tr = T(), by = {};
    tr.forEach(function (t, i) { if (t.kind === 'music') by[t.src] = i; });
    return p.srcs.map(function (s) { return by[s]; }).filter(function (i) { return i != null; });
  }
  function newPL(name) {
    var p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name, srcs: [], created: new Date().toISOString() };
    playlists.unshift(p); savePL(); return p;
  }
  function addTo(p, i) { addAll(p, [i]); }

  /* ── artwork ───────────────────────────────────────── */
  function cover(art, w, cls) {
    if (art) return '<div class="ipm-art ' + (cls || '') + '"><img src="' + esc(img(art, w)) + '" alt="" loading="lazy"/></div>';
    return '<div class="ipm-art ipm-art-fb ' + (cls || '') + '"><img src="' + SMILEY + '" alt=""/></div>';
  }
  function plCover(p, w, cls) {
    if (p.fav) return '<div class="ipm-art ipm-art-fav ' + (cls || '') + '"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2.1 0 3.7 1.2 5 3 1.3-1.8 2.9-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg></div>';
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
      '<div class="ipm-ct">' + esc(p.name) + '</div>' + (p.fav ? (n ? '<div class="ipm-cs">' + songs(n) + '</div>' : '') : '<div class="ipm-cs">Playlist · ' + songs(n) + '</div>') + '</div>';
  }

  function vHome(el, limit) {
    var A = albums(), all = allSongs();
    var h = actions('ipm-play-all', 'ipm-shuf-all', 'Play', 'Shuffle all');
    h += '<div class="ipm-h"><span>Albums &amp; Singles</span></div>';
    h += '<div class="ipm-grid">' + (limit ? A.slice(0, 6) : A).map(albumCard).join('') + '</div>';
    var showFav = !limit || FAV.srcs.length;
    if (!limit || playlists.length || FAV.srcs.length) {
      h += '<div class="ipm-h"><span>Your Playlists</span><em>' + (storageOK ? 'Saved on this device' : 'Your browser isn’t saving these, so they’ll clear when you leave') + '</em></div>';
      h += '<div class="ipm-grid">' + (limit ? '' : '<div class="ipm-card ipm-new" data-newpl role="button" tabindex="0" aria-label="New playlist"><div class="ipm-cover"><div class="ipm-art ipm-art-new">' + PLUS + '</div></div><div class="ipm-ct">New Playlist</div></div>') +
        (showFav ? plCard(FAV) : '') + (limit ? playlists.slice(0, 5) : playlists).map(plCard).join('') + '</div>';
    }
    if (!limit) {
      h += '<div class="ipm-h"><span>All Songs</span><em>' + songs(all.length) + '</em></div><div id="ipm-songs"></div>';
    }
    el.innerHTML = h;
    $('ipm-play-all').onclick = function () { TRP.playList(all, null, false, 'All Songs'); };
    $('ipm-shuf-all').onclick = function () { TRP.playList(all, null, true, 'All Songs'); };
    if (!limit) TRP.list($('ipm-songs'), all, { kind: 'music', sub: function (t) { return [t.artist, t.album || 'Single'].filter(Boolean).join(' · '); }, add: menu, play: function (i) { TRP.playList(all, i, false, 'All Songs'); } });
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
      buttons: actions('ipm-a-play', 'ipm-a-shuf').replace(/<\/div>$/, window.IPSShare ? '<button class="ipm-btn ipm-iconbtn" id="ipm-a-share" aria-label="Share ' + esc(a.title) + '">' + IC.share + '</button></div>' : '</div>')
    }) + '<div id="ipm-tracks" class="ipm-tracks"></div>' +
      '<div class="ipm-foot">' + esc(longDate(a.date)) + (a.date ? '<br/>' : '') + esc([songs(a.tracks.length), totalTime(a.tracks)].filter(Boolean).join(', ')) + '</div>';
    $('ipm-a-play').onclick = function () { TRP.playList(a.tracks, null, false, a.title); };
    $('ipm-a-shuf').onclick = function () { TRP.playList(a.tracks, null, true, a.title); };
    if ($('ipm-a-share')) $('ipm-a-share').onclick = function () { showMenu($('ipm-a-share'), a.title, 'Share', shareItems(a)); };
    TRP.list($('ipm-tracks'), a.tracks, {
      kind: 'music', art: false,
      num: function (t, n) { return t.trackNo || n + 1; },
      sub: function (t) { return mixed && t.artist !== a.artist ? t.artist : ''; },
      add: menu, play: function (i) { TRP.playList(a.tracks, i, false, a.title); }
    });
    wireCards(el);
  }

  function vPlaylist(el, p) {
    var idx = plIdx(p);
    el.innerHTML = header({
      art: plCover(p, 900, 'ipm-big'), eye: 'Playlist', title: p.name, artist: '',
      sub: [songs(idx.length), totalTime(idx), 'Saved on this device'].filter(Boolean).join(' · '),
      buttons: idx.length ? actions('ipm-p-play', 'ipm-p-shuf') : '',
      extra: p.fav ? '' : '<div class="ipm-links"><button class="ipm-link" id="ipm-p-ren">Rename</button><button class="ipm-link" id="ipm-p-del">Delete playlist</button></div>'
    }) + '<div id="ipm-tracks" class="ipm-tracks"></div>';
    if (idx.length) {
      $('ipm-p-play').onclick = function () { TRP.playList(idx, null, false, p.name); };
      $('ipm-p-shuf').onclick = function () { TRP.playList(idx, null, true, p.name); };
    }
    if (!p.fav) { $('ipm-p-ren').onclick = function () { renamePL(p); }; $('ipm-p-del').onclick = function () { deletePL(p); }; }
    if (!idx.length) { $('ipm-tracks').innerHTML = '<div class="ipm-empty">' + (p.fav ? 'No favorites yet. Tap the <b>♡</b> in the player, or press and hold any song and choose Favorite.' : 'No songs yet. Tap <b>+</b> next to any song to add it here.') + '<br/><button class="ipm-link" data-back>Browse music</button></div>'; wireCards(el); return; }
    TRP.list($('ipm-tracks'), idx, {
      kind: 'music', sub: function (t) { return [t.artist, t.album || 'Single'].filter(Boolean).join(' · '); },
      remove: function (i) {
        var src = T()[i].src; p.srcs = p.srcs.filter(function (s) { return s !== src; }); savePL(); rerender(); if (p.fav && TRP.paintFav) TRP.paintFav();
        toast('Removed from ' + p.name, 'Undo', function () { p.srcs.push(src); savePL(); rerender(); });
      },
      add: menu,
      play: function (i) { TRP.playList(idx, i, false, p.name); }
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
      b.onclick = function (e) { e.stopPropagation(); var a = findAlbum(b.dataset.playAlbum); if (a) TRP.playList(a.tracks, null, false, a.title); };
    });
    el.querySelectorAll('[data-play-pl]').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); var p = findPL(b.dataset.playPl); if (p) TRP.playList(plIdx(p), null, false, p.name); };
    });
    // long-press / right-click a cover for its options
    if (TRP.gest) {
      el.querySelectorAll('[data-album]').forEach(function (c) { var a = findAlbum(c.dataset.album); if (a) TRP.gest(c, { menu: function (pt) { albumMenu(a, pt); } }); });
      el.querySelectorAll('[data-pl]').forEach(function (c) { var p = findPL(c.dataset.pl); if (p) TRP.gest(c, { menu: function (pt) { plMenu(p, pt); } }); });
    }
  }
  function open(el, fn) {
    el.onclick = function (e) { if (el._noClick && Date.now() - el._noClick < 700) return; if (e && e.target.closest && e.target.closest('.ipm-cplay')) return; fn(); };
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

  /* ── menus: long-press, right-click / two-finger click, or the + button ── */
  var menuEl = null, veilEl = null;
  function closeMenu() {
    if (menuEl) { menuEl.remove(); menuEl = null; document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', menuKey, true); }
    if (veilEl) { var v = veilEl; veilEl = null; v.classList.remove('on'); setTimeout(function () { v.remove(); }, 200); }
  }
  function outside(e) {
    if (!menuEl || menuEl.contains(e.target)) return;
    e.stopPropagation(); closeMenu();
    // the tap that closes a menu shouldn't also press whatever is under it
    var swallow = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
    document.addEventListener('click', swallow, true);
    setTimeout(function () { document.removeEventListener('click', swallow, true); }, 450);
  }
  function menuKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var b = Array.prototype.slice.call(menuEl.querySelectorAll('button')), k = b.indexOf(document.activeElement);
      (b[(k + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length] || b[0]).focus();
    }
  }
  // items: {label, fn, icon?, cls?} · {sep:1} · {head:'text'}
  function showMenu(anchor, title, sub, items) {
    closeMenu();
    var phone = window.innerWidth < 640;
    var m = document.createElement('div');
    m.className = 'ipm-menu' + (phone ? ' ipm-asheet' : ''); m.setAttribute('role', 'menu');
    m.innerHTML = '<div class="ipm-mh">' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' + items.map(function (it, k) {
      if (it.sep) return '<div class="ipm-msep"></div>';
      if (it.head) return '<div class="ipm-mlabel">' + esc(it.head) + '</div>';
      return '<button role="menuitem" data-k="' + k + '"' + (it.cls ? ' class="' + it.cls + '"' : '') + '>' + (it.icon || '') + '<span>' + esc(it.label) + '</span>' + (it.note ? '<i>' + esc(it.note) + '</i>' : '') + '</button>';
    }).join('') + (phone ? '<button class="ipm-mcancel" data-cancel>Cancel</button>' : '');
    if (phone) {
      veilEl = document.createElement('div'); veilEl.className = 'ipm-mveil';
      document.body.appendChild(veilEl); requestAnimationFrame(function () { veilEl && veilEl.classList.add('on'); });
    }
    document.body.appendChild(m); menuEl = m; m._y = window.pageYOffset;
    if (!phone) {
      var r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y };
      var w = m.offsetWidth, hgt = m.offsetHeight, pt = !anchor.getBoundingClientRect;
      var left = pt ? Math.min(window.innerWidth - w - 10, Math.max(10, r.left)) : Math.min(window.innerWidth - w - 10, Math.max(10, r.right - w));
      var top = r.bottom + 6 + hgt > window.innerHeight - 10 ? Math.max(10, r.top - hgt - 6) : r.bottom + (pt ? 2 : 6);
      m.style.left = left + 'px'; m.style.top = top + 'px';
    }
    m.querySelectorAll('button[data-k]').forEach(function (b) { b.onclick = function () { var it = items[+b.dataset.k]; closeMenu(); it.fn(); }; });
    var c = m.querySelector('[data-cancel]'); if (c) c.onclick = closeMenu;
    if (!phone) { var first = m.querySelector('button'); if (first) first.focus({ preventScroll: true }); }
    setTimeout(function () { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', menuKey, true); }, 0);
  }
  var IC = {
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h11M4 12h11M4 18h7"/><path d="M17 15l4 3-4 3z" fill="currentColor"/></svg>',
    queue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h9"/><path d="M18 15v6M15 18h6"/></svg>',
    album: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    shuf: SHUF, plus: PLUS,
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2.1 0 3.7 1.2 5 3 1.3-1.8 2.9-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
    heartOn: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2.1 0 3.7 1.2 5 3 1.3-1.8 2.9-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
    story: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg>',
    rm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>'
  };
  function plItems(idxs) {
    var tr = T(), srcs = idxs.map(function (i) { return tr[i].src; });
    return [{ head: 'Add to playlist' }, { label: 'New playlist…', icon: IC.plus, fn: function () {
      ask({ title: 'New playlist', value: '', ok: 'Create', ph: 'Late night drive' }).then(function (v) { if (v) { var p = newPL(v); addAll(p, idxs); } });
    } }].concat(playlists.map(function (p) {
      var all = srcs.every(function (s) { return p.srcs.indexOf(s) > -1; });
      return { label: p.name, note: all ? 'Added' : '', cls: all ? 'on' : '', fn: function () { addAll(p, idxs); } };
    }));
  }
  function menu(i, anchor, extra) {
    var t = T()[i]; if (!t) return;
    var items = [], fav = isFav(i);
    items.push({ label: fav ? 'Remove from Favorites' : 'Favorite', icon: fav ? IC.heartOn : IC.heart, cls: fav ? 'fav' : '', fn: function () { toggleFav(i); } });
    if (TRP.current() !== i) items.push({ label: 'Play next', icon: IC.next, fn: function () { TRP.addQueue(i, true); } });
    items.push({ label: 'Add to queue', icon: IC.queue, fn: function () { TRP.addQueue(i); } });
    var alb = t.album ? albums().filter(function (a) { return !a.single && a.tracks.indexOf(i) > -1; })[0] : null;
    if (alb && route !== 'album/' + alb.id) items.push({ label: 'Go to album', icon: IC.album, fn: function () { TRP.close && TRP.close(); go('album/' + alb.id); } });
    if (window.IPSShare) {
      var home = albums().filter(function (a) { return a.tracks.indexOf(i) > -1; })[0];
      items.push({ label: 'Share to Story', icon: IC.story, fn: function () { IPSShare.story(IPSShare.songSpec(t, home && home.id)); } },
        { label: 'Share link', icon: IC.share, fn: function () { IPSShare.link({ title: t.title, url: IPSShare.absUrl(home ? 'music/album/' + home.id : 'music') }); } });
    }
    (extra || []).forEach(function (x) { items.push({ label: x.label, icon: x.icon || IC.rm, cls: x.cls, fn: x.fn }); });
    showMenu(anchor, t.title, [t.artist, t.album || 'Single'].filter(Boolean).join(' · '), items.concat({ sep: 1 }, plItems([i])));
  }
  function albumMenu(a, anchor) {
    showMenu(anchor, a.title, (a.single ? 'Single' : 'Album') + ' · ' + songs(a.tracks.length), [
      { label: 'Play', icon: IC.play, fn: function () { TRP.playList(a.tracks, null, false, a.title); } },
      { label: 'Shuffle', icon: IC.shuf, fn: function () { TRP.playList(a.tracks, null, true, a.title); } },
      { label: 'Play next', icon: IC.next, fn: function () { TRP.addQueue(a.tracks, true); } },
      { label: 'Add to queue', icon: IC.queue, fn: function () { TRP.addQueue(a.tracks); } }]
      .concat(shareItems(a)).concat({ sep: 1 }, plItems(a.tracks)));
  }
  function albumSpec(a) {
    var n = a.tracks.length;
    return { kind: a.single ? 'song' : 'album', title: a.title, sub: [a.artist, a.single ? 'Single' : 'Album', year(a.date), a.single ? '' : songs(n)].filter(Boolean).join(' · '), art: a.art, url: IPSShare.absUrl('music/album/' + a.id) };
  }
  function shareItems(a) {
    if (!window.IPSShare) return [];
    return [{ label: 'Share to Story', icon: IC.story, fn: function () { IPSShare.story(albumSpec(a)); } },
      { label: 'Share link', icon: IC.share, fn: function () { IPSShare.link({ title: a.title, url: IPSShare.absUrl('music/album/' + a.id) }); } }];
  }
  function plMenu(p, anchor) {
    var idx = plIdx(p), items = [];
    if (idx.length) items.push(
      { label: 'Play', icon: IC.play, fn: function () { TRP.playList(idx, null, false, p.name); } },
      { label: 'Shuffle', icon: IC.shuf, fn: function () { TRP.playList(idx, null, true, p.name); } },
      { label: 'Play next', icon: IC.next, fn: function () { TRP.addQueue(idx, true); } },
      { label: 'Add to queue', icon: IC.queue, fn: function () { TRP.addQueue(idx); } }, { sep: 1 });
    if (!p.fav) items.push({ label: 'Rename', icon: IC.edit, fn: function () { renamePL(p); } }, { label: 'Delete playlist', icon: IC.rm, cls: 'danger', fn: function () { deletePL(p); } });
    else if (items.length && items[items.length - 1].sep) items.pop();
    showMenu(anchor, p.name, 'Playlist · ' + songs(idx.length), items);
  }
  function addAll(p, idxs) {
    var tr = T(), n = 0;
    idxs.forEach(function (i) { var s = tr[i] && tr[i].src; if (s && p.srcs.indexOf(s) < 0) { p.srcs.push(s); n++; } });
    if (!n) { toast(idxs.length === 1 ? 'Already in ' + p.name : 'Already in ' + p.name); return; }
    p.updated = new Date().toISOString(); savePL();
    toast((idxs.length === 1 ? 'Added' : n + (n === 1 ? ' song' : ' songs') + ' added') + ' to ' + p.name);
    if (route === 'playlist/' + p.id || route === '') rerender();
  }
  function renamePL(p) { ask({ title: 'Rename playlist', value: p.name, ok: 'Save' }).then(function (v) { if (v) { p.name = v; savePL(); rerender(); } }); }
  function deletePL(p) {
    ask({ title: 'Delete “' + p.name + '”?', body: 'This only removes the playlist from this device. The songs stay on the site.', ok: 'Delete', danger: true }).then(function (v) {
      if (!v) return; playlists = playlists.filter(function (x) { return x !== p; }); savePL(); if (route === 'playlist/' + p.id) go(''); else rerender(); toast('Playlist deleted');
    });
  }
  function closeIfPopover(e) {
    if (!menuEl || menuEl.classList.contains('ipm-asheet')) return;
    if (e && e.type === 'scroll' && Math.abs(window.pageYOffset - (menuEl._y || 0)) < 40) return;   // ignore tiny drifts
    closeMenu();
  }
  window.addEventListener('resize', closeIfPopover);
  // (menus stay open while the page scrolls: a two-finger trackpad click nudges the page)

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
  window.addEventListener('storage', function (e) {
    if (e.key === PL_KEY) { playlists = loadPL(); rerender(); }
    if (e.key === FAV_KEY) { FAV.srcs = loadFav(); rerender(); if (TRP.paintFav) TRP.paintFav(); }
  });

  window.IPSMusic = {
    render: render,
    setRoute: function (r) { route = r || ''; },
    menu: menu, toast: toast, go: go, isFav: isFav, toggleFav: toggleFav, showMenu: showMenu, icons: function () { return IC; },
    albums: albums, allSongs: allSongs,
    playlists: function () { return playlists; }
  };
})();
