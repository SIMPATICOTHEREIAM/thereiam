/**
 * In Plain Sight — archive renderer (index.html)
 * Builds Photography, Music, Podcasts and Words from THEREIAM_CONTENT
 * (thereiam-content.js, then patched by Firebase cloud data).
 * Tabs: All · Photography · Words · Music · Podcast   (linkable with #hash)
 */
(function () {
  'use strict';

  var SMILEY = 'logo2.png', WORDMARK = 'logo1.png';
  var LIMIT = { photography: 6, music: 6, podcast: 3, words: 3 };
  var TABS = ['all', 'photography', 'words', 'music', 'podcast', 'member'];
  var ALIAS = { poetry: 'words', 'spoken-word': 'words', sound: 'music', sounds: 'music', podcasts: 'podcast', episodes: 'podcast' };
  var state = { tab: 'all', sub: '', wordType: 'All' };
  function full() { return state.tab === 'music' && state.sub ? 'music/' + state.sub : state.tab; }
  var data = { photos: [], words: [] };

  function $(id) { return document.getElementById(id); }
  function img(u, w) { return window.THEREIAM_IMG ? THEREIAM_IMG(u, w) : u; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function C() { return typeof THEREIAM_CONTENT !== 'undefined' ? THEREIAM_CONTENT : {}; }
  function toArr(x) {
    if (!x) return [];
    if (Array.isArray(x)) return x.filter(Boolean);
    return Object.keys(x).filter(function (k) { return k.charAt(0) !== '_' && x[k] && typeof x[k] === 'object'; }).map(function (k) { var v = x[k]; v._id = v._id || k; return v; });
  }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
  function when(d) { var t = Date.parse(d); if (!isNaN(t)) return t; t = Date.parse('1 ' + d); return isNaN(t) ? 0 : t; }
  function byNewest(a, b) { return when(b.date) - when(a.date); }

  /* ── data ──────────────────────────────────────────── */
  function gather() {
    // only real photos of THEREIAM out in the world (entries with no photo, or the old logo placeholders, are skipped)
    data.photos = toArr(C().sightings).filter(function (s) { return s.published !== false && !isLogo(s.url || s.photo); }).map(function (s, i) {
      return { id: 's_' + (s.id || s._id || i), city: s.city || s.location || '', date: s.date || '', caption: s.caption || s.label || '', url: s.url || s.photo || '', by: s.by || '' };
    }).sort(byNewest);
    data.words = toArr(C().archive).filter(function (a) { return a.published !== false; }).map(function (a, i) {
      return { id: 'p_' + (a.id || a._id || slug(a.title) || i), type: a.type || 'Poetry', title: a.title || 'Untitled', author: a.author || '', date: a.date || '', text: a.body || a.text || a.excerpt || '', audio: a.audio || '' };
    }).sort(byNewest);
  }
  function trackIdx(kind) {
    if (!window.TRP) return [];
    return TRP.tracks().map(function (t, i) { return t.kind === kind ? i : -1; }).filter(function (i) { return i > -1; });
  }

  /* ── photography ───────────────────────────────────── */
  function isLogo(u) { return !u || /(^|\/)logo[12]\.png$/i.test(u); }
  function wall(p, i, big) {
    var w = 'wall-' + (i % 3 + 1);
    if (!isLogo(p.url)) return '<div class="sighting-photo has-photo"><img src="' + esc(img(p.url, big ? 2000 : 900)) + '" alt=""' + esc(p.caption || 'THEREIAM sighting in ' + p.city) + '" loading="lazy"/></div>';
    var inner = /logo1/i.test(p.url) ? '<img class="wordmark" src="' + WORDMARK + '" alt=""/>'
      : i % 2 ? '<img class="smiley-tag" src="' + SMILEY + '" alt=""/><img class="wordmark" src="' + WORDMARK + '" alt=""/>'
      : '<img class="smiley-large" src="' + SMILEY + '" alt=""/>';
    return '<div class="sighting-photo ' + w + (big ? ' lb-wall' : '') + '"><div class="graffiti-tag' + (i % 2 && !/logo1/i.test(p.url) ? ' stacked' : '') + '">' + inner + '</div></div>';
  }
  function renderPhotos(limit) {
    var g = $('sightings-grid'), list = limit ? data.photos.slice(0, limit) : data.photos;
    $('photo-title').textContent = state.tab === 'photography' ? 'Photography' : 'Recent Sightings';
    $('photo-count').textContent = data.photos.length + ' documented';
    var lookMode = !limit && state.tab === 'photography' && window.IPSLook && list.length;
    g.classList.toggle('lk-host', !!lookMode);
    if (lookMode) { renderLook(g, list); return; }
    if (g._lk) g._lk.destroy();
    if (!list.length) { g.innerHTML = '<div class="ips-empty">No photos yet. Spot THEREIAM out in the world? <a href="#" onclick="trOpenSubmit();return false;" style="color:inherit">Send it in.</a></div>'; return; }
    g.innerHTML = list.map(function (p, i) {
      return '<div class="sighting-card" style="animation-delay:' + (0.06 * i + 0.05).toFixed(2) + 's">' +
        '<div class="lb-open" data-i="' + i + '" role="button" tabindex="0" aria-label="View ' + esc(p.city) + ' photo">' + wall(p, i) + '</div>' +
        '<div class="card-footer"><div class="card-meta"><span class="card-location">' + esc(p.city) + '</span><span class="card-date">' + esc(p.date) + '</span></div>' +
        smile(p.id, false) + '</div></div>';
    }).join('');
    g.querySelectorAll('.lb-open').forEach(function (el) {
      var go = function () { openLightbox(+el.dataset.i); };
      el.onclick = go;
      el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
  }

  /* photography tab: one look at a time, lookbook style */
  var TALK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.5A8.4 8.4 0 1 1 20.5 11.6z"/></svg>';
  function renderLook(g, list) {
    if (state.photoPending) { var pi = list.map(function (p) { return String(p.id); }).indexOf(state.photoPending); if (pi > -1) { state.lookI = pi; state.photoPending = '';
      if (state.focusC) { var fp = list[pi]; setTimeout(function () { openComments(fp.id, postCtx(fp), function () { openLightbox(pi); }); }, 120); } } }
    var wide = matchMedia('(min-width: 900px)').matches;
    IPSLook.mount(g, list.map(function (p, i) {
      var real = !isLogo(p.url);
      return { src: real ? img(p.url, 1600) : '', thumb: real ? img(p.url, 240) : '', html: real ? '' : wall(p, i, true), alt: p.caption || 'THEREIAM sighting in ' + p.city,
               head: p.city || '', lines: [p.date, p.caption] };
    }), {
      start: Math.min(state.lookI || 0, list.length - 1),
      keys: function () { return !document.querySelector('.ov.open') && !document.querySelector('.ipc-sheet.on'); },
      onChange: function (i) { state.lookI = i; },
      onTap: function (i) { openLightbox(i); },
      burst: SMILEY,
      onDouble: function (i) { smileId(list[i].id); },
      onHold: function (i) { var b = g.querySelector('.lk-extra .lk-talk'); if (b) b.click(); },
      extra: function (i, el) {
        var p = list[i];
        el.innerHTML = smile(p.id, false) + (window.IPSMembers ? '<button class="lk-talk">' + TALK + '<span>Comments</span></button>' : '') + saveBtn(p, 'Save');
        restore(); wireSave(el, p);
        var b = el.querySelector('.lk-talk'); if (!b) return;
        IPSMembers.opener(b, p.id, { title: [p.city, p.date].filter(Boolean).join(' · '), thumb: isLogo(p.url) ? '' : img(p.url, 160) });
        if (wide) b.onclick = function () { openLightbox(i); };
      }
    });
  }

  /* ── words ─────────────────────────────────────────── */
  function excerpt(t) {
    var lines = String(t).split('\n'), out = [], n = 0;
    for (var i = 0; i < lines.length && n < 7; i++) { out.push(lines[i]); if (lines[i].trim()) n++; }
    var cut = out.join('\n');
    return { text: cut, more: cut.length < String(t).trim().length };
  }
  function renderWords(limit) {
    var types = [];
    data.words.forEach(function (w) { if (types.indexOf(w.type) < 0) types.push(w.type); });
    var f = $('words-filter');
    if (state.tab === 'words' && types.length > 1) {
      f.innerHTML = ['All'].concat(types).map(function (t) { return '<button class="wf' + (t === state.wordType ? ' on' : '') + '" data-t="' + esc(t) + '">' + esc(t) + '</button>'; }).join('');
      f.querySelectorAll('.wf').forEach(function (b) { b.onclick = function () { state.wordType = b.dataset.t; renderWords(); restore(); }; });
    } else f.innerHTML = '';
    var list = data.words.filter(function (w) { return state.tab !== 'words' || state.wordType === 'All' || w.type === state.wordType; });
    var total = list.length;
    if (limit) list = list.slice(0, limit);
    $('words-title').textContent = state.tab === 'words' ? (state.wordType === 'All' ? 'Words' : state.wordType) : 'From the Archive';
    $('archive-count').textContent = total + (total === 1 ? ' work' : ' works');
    var box = $('words-list');
    if (!list.length) { box.innerHTML = '<div class="ips-empty">Nothing here yet.</div>'; return; }
    box.innerHTML = list.map(function (w, i) {
      var ex = excerpt(w.text);
      return '<article class="piece" data-piece-id="' + esc(w.id) + '" style="animation-delay:' + (0.08 * i).toFixed(2) + 's">' +
        '<div class="piece-category">' + esc(w.type) + '</div>' +
        '<h2 class="piece-title">' + esc(w.title) + '</h2>' +
        '<div class="piece-byline">' + esc(w.author || 'Anonymous') + (w.date ? ' &nbsp;·&nbsp; ' + esc(w.date) : '') + '</div>' +
        '<div class="piece-excerpt">' + esc(ex.text).replace(/\n/g, '<br/>') + '</div>' +
        '<div class="piece-footer"><div class="piece-actions">' +
          '<a class="piece-read" data-w="' + esc(w.id) + '" href="#">' + (ex.more ? 'Read in full' : 'Open') + '</a>' +
          (w.audio ? '<button class="piece-listen" data-w="' + esc(w.id) + '">&#9654;&#xFE0E; Listen</button>' : '') +
          (window.IPSShare ? '<button class="piece-listen piece-share" data-w="' + esc(w.id) + '">Share</button>' : '') +
        '</div>' + smile(w.id, true) + '</div></article>';
    }).join('');
    box.querySelectorAll('.piece-read').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); openReader(a.dataset.w); }; });
    box.querySelectorAll('.piece-listen:not(.piece-share)').forEach(function (b) { b.onclick = function () { listen(b.dataset.w); }; });
    box.querySelectorAll('.piece-share').forEach(function (b) { b.onclick = function () { poemMenu(findWord(b.dataset.w), b); }; });
    // press and hold (or right-click / two-finger click) a piece to share it
    if (window.TRP && TRP.gest) box.querySelectorAll('.piece').forEach(function (el) {
      var w = findWord(el.dataset.pieceId); if (w) TRP.gest(el, { menu: function (pt) { poemMenu(w, pt); } });
    });
  }
  function poemSpec(w) { return { kind: 'poem', title: w.title, author: w.author, type: w.type, text: w.text, url: IPSShare.absUrl('words/' + w.id) }; }
  function poemMenu(w, anchor) {
    if (!w || !window.IPSShare) return;
    var items = [
      { label: 'Share to Story', fn: function () { IPSShare.story(poemSpec(w)); } },
      { label: 'Share link', fn: function () { IPSShare.link({ title: w.title, url: IPSShare.absUrl('words/' + w.id) }); } }
    ];
    if (window.IPSMusic && IPSMusic.showMenu) {
      var ic = IPSMusic.icons(); items[0].icon = ic.story; items[1].icon = ic.share;
      items.unshift({ label: 'Read', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/></svg>', fn: function () { openReader(w.id); } });
      if ($('reader').classList.contains('open')) items.shift();
      IPSMusic.showMenu(anchor, w.title, [w.type, w.author].filter(Boolean).join(' · '), items);
    } else IPSShare.story(poemSpec(w));
  }
  function findWord(id) { for (var i = 0; i < data.words.length; i++) if (data.words[i].id === id) return data.words[i]; return null; }
  function listen(id) {
    var w = findWord(id); if (!w || !w.audio || !window.TRP) return;
    TRP.playItem({ title: w.title, artist: w.author || 'In Plain Sight', url: w.audio, project: w.type, kind: 'music' });
  }

  function smile(id, words) {
    return '<div class="smile-wrap"><button class="smile-btn" data-piece="' + esc(id) + '" onclick="smileIt(this)" aria-label="Smile"><img src="' + SMILEY + '" alt=""/></button>' +
      '<span class="smile-count" id="count-' + esc(id) + '" data-count="' + esc(id) + '">' + (words ? '0 smiles' : '0') + '</span></div>';
  }
  function restore() { if (typeof window.restoreSmiles === 'function') window.restoreSmiles(); }

  /* ── music + podcasts ──────────────────────────────── */
  function renderAudio(limit) {
    if (!window.TRP) return;
    var m = trackIdx('music'), p = trackIdx('podcast');
    $('music-count').textContent = m.length + (m.length === 1 ? ' song' : ' songs');
    $('pod-count').textContent = p.length + (p.length === 1 ? ' episode' : ' episodes');
    $('pod-title').textContent = state.tab === 'podcast' ? 'Episodes' : 'Podcast';
    if (window.IPSMusic) { $('music-actions').style.display = 'none'; IPSMusic.render($('music-list'), !!limit); }
    else { $('music-actions').hidden = !m.length; TRP.list($('music-list'), limit ? m.slice(0, LIMIT.music) : m, { kind: 'music', empty: 'No tracks yet.' }); }
    TRP.list($('pod-list'), limit ? p.slice(0, LIMIT.podcast) : p, { kind: 'podcast', empty: 'First episodes coming soon.' });
    $('music-actions').querySelectorAll('.la-btn').forEach(function (b) {
      b.onclick = function () { if (!m.length) return; b.dataset.act === 'shuffle' ? TRP.shuffleAll(m) : TRP.play(m[0], m); };
    });
  }

  /* ── sidebar ───────────────────────────────────────── */
  function renderSide() {
    var counts = [['Photography', data.photos.length, 'photography'], ['Words', data.words.length, 'words'], ['Music', trackIdx('music').length, 'music'], ['Podcast', trackIdx('podcast').length, 'podcast']];
    $('side-types').innerHTML = counts.map(function (c) {
      return '<div class="sidebar-item link" data-go="' + c[2] + '"><span class="sidebar-label">' + c[0] + '</span><span class="sidebar-num">' + c[1] + '</span></div>';
    }).join('');
    var cities = {};
    data.photos.forEach(function (p) { if (p.city) cities[p.city] = (cities[p.city] || 0) + 1; });
    var keys = Object.keys(cities).sort(function (a, b) { return cities[b] - cities[a] || a.localeCompare(b); });
    $('side-city-block').hidden = !keys.length;
    $('side-cities').innerHTML = keys.map(function (k) { return '<div class="sidebar-item"><span class="sidebar-label">' + esc(k) + '</span><span class="sidebar-num">' + cities[k] + '</span></div>'; }).join('');
    $('side-types').querySelectorAll('[data-go]').forEach(goLink);
  }

  /* ── tabs ──────────────────────────────────────────── */
  /* "#photo/<id>/c/<comment>" opens that post with its comments, at that comment */
  function takeComment(t) { var m = /^((?:photo|words)\/[^/]+)\/c\/(.+)$/.exec(t); if (!m) return t; state.focusC = m[2]; return m[1]; }
  function openComments(postId, ctx, wideOpen) {
    var cid = state.focusC; state.focusC = '';
    if (!cid || !window.IPSMembers) return wideOpen && wideOpen();
    IPSMembers.focus(postId, cid);
    if (wideOpen) wideOpen();
    if (!matchMedia('(min-width: 900px)').matches) setTimeout(function () { IPSMembers.sheet(postId, ctx); }, 380);
  }
  function goLink(el) {
    el.onclick = function () { history.pushState(null, '', '#' + el.dataset.go); show(el.dataset.go); window.scrollTo({ top: document.querySelector('.pub-tabs').offsetTop - 10, behavior: 'smooth' }); };
  }
  function show(tab) {
    var sub = '', readId = '';
    if (/^music\//.test(tab || '')) { sub = tab.slice(6); tab = 'music'; }
    tab = takeComment(tab || '');
    if (/^words\//.test(tab || '')) { readId = tab.slice(6); tab = 'words'; }
    if (readId) state.readPending = readId;
    if (/^photo\//.test(tab || '')) { state.photoPending = tab.slice(6); tab = 'photography'; }
    tab = ALIAS[tab] || tab;
    state.sub = tab === 'music' ? sub : '';
    if (window.IPSMusic) IPSMusic.setRoute(state.sub);
    if (TABS.indexOf(tab) < 0) tab = 'all';
    if (tab !== state.tab && tab === 'words') state.wordType = 'All';
    state.tab = tab;
    document.querySelectorAll('.pub-tab').forEach(function (t) { t.classList.toggle('active', t.dataset.tab === tab); });
    var all = tab === 'all';
    var m = trackIdx('music').length, p = trackIdx('podcast').length;
    document.querySelectorAll('#main-content [data-sec]').forEach(function (el) {
      var sec = el.dataset.sec, on = all || sec === tab || (sec === 'photography-cta' && tab === 'photography');
      if (all && sec === 'music' && !m) on = false;
      if (all && sec === 'podcast' && !p) on = false;
      if (all && sec === 'photography' && !data.photos.length) on = false;
      if (sec === 'member') on = tab === 'member';
      el.hidden = !on;
    });
    document.body.classList.toggle('on-acct', tab === 'member');
    if (tab === 'member') {
      if (window.IPSMembers && !state.memberOn) IPSMembers.render($('member-view'));
      state.memberOn = true; restore(); return;
    }
    state.memberOn = false;
    renderPhotos(all ? LIMIT.photography : 0);
    renderWords(all ? LIMIT.words : 0);
    renderAudio(all);
    document.querySelectorAll('.see-all').forEach(function (b) {
      var g = b.dataset.go, n = g === 'photography' ? data.photos.length : g === 'words' ? data.words.length : g === 'music' ? (window.IPSMusic && m ? 99 : m) : p;
      b.hidden = !all || n <= LIMIT[g];
      if (!b._wired) { goLink(b); b._wired = 1; }
    });
    restore();
    // a shared link to a piece (#words/<id>) opens it once it has loaded
    if (state.readPending && findWord(state.readPending)) { var rid = state.readPending, rw = findWord(rid); state.readPending = ''; setTimeout(function () { openComments(rid, { title: rw.title }, function () { openReader(rid); }); }, 60); }
  }

  function render() { gather(); renderSide(); show(full()); }

  /* ── overlays ──────────────────────────────────────── */
  var lastFocus = null;
  function openOv(el) { lastFocus = document.activeElement; el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); document.documentElement.style.overflow = 'hidden'; var c = el.querySelector('.ov-close'); if (c) c.focus({ preventScroll: true }); }
  function closeOv(el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); document.documentElement.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
  function openReader(id) {
    var w = findWord(id); if (!w) return;
    $('rd-cat').textContent = w.type;
    $('rd-title').textContent = w.title;
    $('rd-by').innerHTML = esc(w.author || 'Anonymous') + (w.date ? ' &nbsp;·&nbsp; ' + esc(w.date) : '');
    $('rd-text').textContent = w.text;
    var l = $('rd-listen'); l.hidden = !w.audio; l.onclick = function () { listen(id); };
    var sh = $('rd-share'); if (sh) { sh.hidden = !window.IPSShare; sh.onclick = function () { poemMenu(w, sh); }; }
    var wide = matchMedia('(min-width: 900px)').matches, rbox = $('reader').querySelector('.reader-box');
    rbox.classList.toggle('has-c', !!window.IPSMembers && wide);
    if (window.IPSMembers) {
      if (wide) IPSMembers.comments(w.id, $('rd-comments'), { panel: true });
      else { $('rd-comments').innerHTML = ''; IPSMembers.opener($('rd-talk'), w.id, { title: w.title }); }
    }
    rbox.querySelector('.rd-main').scrollTop = 0;
    rbox.scrollTop = 0;
    openOv($('reader'));
  }
  var lbI = 0, lbList = [];
  function openLightbox(i) {
    lbList = state.tab === 'all' ? data.photos.slice(0, LIMIT.photography) : data.photos; lbI = i;
    if (!matchMedia('(min-width: 900px)').matches && window.IPSLook) { openFeed(lbList, i); return; }
    paintLb(); openOv($('lightbox'));
  }
  function smileId(id) {
    if (typeof window.smileIt !== 'function') return;
    var b = document.querySelector('.smile-btn[data-piece="' + String(id).replace(/"/g, '') + '"]');
    if (!b) { b = document.createElement('button'); b.dataset.piece = id; }
    window.smileIt(b);
  }
  var SAVE_I = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
  function saveBtn(p, lab, icon) { return window.IPSSave && !isLogo(p.url) ? '<button class="lk-talk lk-save" aria-label="Save photo">' + (icon || SAVE_I) + '<span>' + lab + '</span></button>' : ''; }
  var SMILEY_SRC = 'logo2.png';
  var TK_TALK = '<svg viewBox="0 0 24 24" class="tk"><path fill="currentColor" d="M12 3C6.75 3 2.5 6.6 2.5 11.05c0 2.5 1.33 4.73 3.43 6.2-.14 1.13-.62 2.27-1.43 3.25a.4.4 0 0 0 .37.65c1.9-.2 3.53-.9 4.72-1.73.78.17 1.58.25 2.41.25 5.25 0 9.5-3.6 9.5-8.05S17.25 3 12 3z"/><circle cx="7.9" cy="11.1" r="1.35" fill="#111"/><circle cx="12" cy="11.1" r="1.35" fill="#111"/><circle cx="16.1" cy="11.1" r="1.35" fill="#111"/></svg>';
  var TK_SAVE = '<svg viewBox="0 0 24 24" class="tk"><path fill="currentColor" d="M6.5 2.75h11a1.75 1.75 0 0 1 1.75 1.75v16.2a.8.8 0 0 1-1.25.66L12 17.3l-6 4.06a.8.8 0 0 1-1.25-.66V4.5A1.75 1.75 0 0 1 6.5 2.75z"/></svg>';
  var TK_SHARE = '<svg viewBox="0 0 24 24" class="tk"><path fill="currentColor" d="M13.6 3.4a.9.9 0 0 1 1 .2l7 7a.9.9 0 0 1 0 1.3l-7 7a.9.9 0 0 1-1.55-.64V14.9c-4.6.1-7.6 1.6-9.9 4.9a.6.6 0 0 1-1.08-.42C2.7 12.6 6.4 8.9 13.05 8.4V4.24a.9.9 0 0 1 .55-.84z"/></svg>';
  function wireShare(el, p) {
    var b = el.querySelector('.lk-share'); if (!b) return;
    b.onclick = function (e) {
      e.stopPropagation();
      var url = location.origin + '/#photo/' + p.id, title = [p.city, p.date].filter(Boolean).join(' · ') || 'In Plain Sight';
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      try { navigator.clipboard.writeText(url); } catch (x) {}
      var l = b.querySelector('span'); l.textContent = 'Copied'; setTimeout(function () { l.textContent = 'Share'; }, 1600);
    };
  }
  function wireWho(el, p) {
    var b = el.querySelector('.lk-who'); if (!b || !window.IPSMembers || !IPSMembers.poster) return;
    // it sits to the left of the title, not in the rail
    var cap = el.parentNode && el.parentNode.querySelector('.lk-cap');
    if (cap) { var old = cap.querySelector('.lk-who'); if (old) old.remove(); cap.insertBefore(b, cap.firstChild); }
    IPSMembers.poster(p.by).then(function (P) {
      if (!P) return; b._uid = P.uid;
      var av = b.querySelector('.lk-av'); if (P.photo) av.innerHTML = '<img class="ph" src="' + esc(P.photo.replace('/upload/', '/upload/c_fill,g_face,w_120,h_120,f_webp,q_auto/')) + '" alt=""/>';
    });
    b.onclick = function (e) { e.stopPropagation(); if (b._uid) IPSMembers.profile(b._uid); };
  }
  function wireSave(el, p) { var s0 = el.querySelector('.lk-save'); if (s0) s0.onclick = function (e) { e.stopPropagation(); IPSSave.open(img(p.url, 2000)); }; }
  function postCtx(p) { return { title: [p.city, p.date].filter(Boolean).join(' · '), thumb: isLogo(p.url) ? '' : img(p.url, 160) }; }

  /* phones: the photo takes the whole screen. swipe across, double tap to smile,
     hold for comments, tap to hide everything, pull down to leave */
  var feed = null;
  /* the browser bar and status bar go black with the photos, then back to paper */
  function tint(c) {
    var m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    if (!m.dataset.base) m.dataset.base = m.content;
    m.content = c || m.dataset.base;
    document.documentElement.style.backgroundColor = c || '';
  }
  var CC = {};   // comment counts already seen, so the rail never flashes 0
  function openFeed(list, start) {
    if (!feed) {
      feed = document.createElement('div'); feed.className = 'fd'; feed.setAttribute('role', 'dialog'); feed.setAttribute('aria-label', 'Photos');
      feed.innerHTML = '<div class="fd-body"></div><button class="fd-x" aria-label="Close">&#10005;&#xFE0E;</button>';
      document.body.appendChild(feed);
      feed.querySelector('.fd-x').onclick = closeFeed;
      var body = feed.querySelector('.fd-body'), y0 = null, x0 = 0, dy = 0, vert = null;
      feed.addEventListener('touchstart', function (e) { if (e.target.closest('.lk-extra, .fd-x')) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; vert = null; }, { passive: true });
      feed.addEventListener('touchmove', function (e) {
        if (y0 == null) return; var ddy = e.touches[0].clientY - y0, ddx = e.touches[0].clientX - x0;
        if (vert == null && (Math.abs(ddy) > 8 || Math.abs(ddx) > 8)) vert = ddy > 0 && Math.abs(ddy) > Math.abs(ddx) * 1.3;
        if (!vert) return; dy = Math.max(0, ddy); body.style.transition = 'none';
        body.style.transform = 'translateY(' + dy + 'px) scale(' + (1 - Math.min(dy, 400) / 2400) + ')'; feed.style.background = 'rgba(11,9,7,' + (1 - Math.min(dy, 400) / 600) + ')';
      }, { passive: true });
      feed.addEventListener('touchend', function () {
        if (y0 == null) return; y0 = null; body.style.transition = ''; feed.style.background = '';
        if (vert && dy > 110) closeFeed(); else body.style.transform = '';
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && feed.classList.contains('on') && !document.querySelector('.ipc-sheet.on')) closeFeed(); });
    }
    var host = feed.querySelector('.fd-body');
    host.style.transform = ''; feed.classList.remove('bare', 'acts');
    IPSLook.mount(host, list.map(function (p, i) {
      var real = !isLogo(p.url);
      return { src: real ? img(p.url, 1600) : '', html: real ? '' : wall(p, i, true), alt: p.caption || 'THEREIAM sighting in ' + p.city, head: p.caption || p.city || '', lines: [[p.city, p.date].filter(Boolean).join(' · ')] };
    }), {
      ratio: '9/16', start: start, burst: SMILEY, fade: true,
      keys: function () { return feed.classList.contains('on') && !document.querySelector('.ipc-sheet.on'); },
      onTap: function () { feed.classList.toggle('acts'); },   // tap swaps the caption for the actions
      onDouble: function (i) { smileId(list[i].id); },
      onHold: function () { var b = host.querySelector('.lk-talk'); if (b) b.click(); },
      onChange: function (i) { if (state.tab === 'photography') { state.lookI = i; var g = $('sightings-grid'); if (g._lk && g._lk.index() !== i) g._lk.go(i, false); } },
      extra: function (i, el) {
        var p = list[i];
        el.innerHTML = (window.IPSMembers ? '<button class="lk-who" aria-label="Who posted this"><span class="lk-av"><img src="' + SMILEY_SRC + '" alt=""/></span></button>' : '') + smile(p.id, false) + (window.IPSMembers ? '<button class="lk-talk">' + TK_TALK + '<span>0</span></button>' : '') + saveBtn(p, 'Save', TK_SAVE) + '<button class="lk-talk lk-share" aria-label="Share">' + TK_SHARE + '<span>Share</span></button>';
        restore(); wireSave(el, p); wireShare(el, p); wireWho(el, p);
        var b = el.querySelector('.lk-talk:not(.lk-save):not(.lk-share)'); if (!b) return;
        var lab = b.querySelector('span'), known = CC[p.id] != null, got = false, show = function () { el.classList.remove('wait'); };
        if (!known) { el.classList.add('wait'); setTimeout(show, 900); }
        var fix = function () {
          var v = (lab.textContent.match(/\d+/) || ['0'])[0];
          if (!got && CC[p.id] != null && v === '0' && CC[p.id] > 0) v = String(CC[p.id]);   // opener resets to 0 before the real number comes back
          if (lab.textContent !== v) lab.textContent = v;
        };
        new MutationObserver(fix).observe(lab, { childList: true, characterData: true, subtree: true });
        IPSMembers.opener(b, p.id, postCtx(p)); fix();
        if (IPSMembers.count) IPSMembers.count(p.id).then(function (c) { got = true; CC[p.id] = c; lab.textContent = String(c); show(); }).catch(show);
        [list[i + 1], list[i - 1]].forEach(function (q) { if (q && CC[q.id] == null && IPSMembers.count) IPSMembers.count(q.id).then(function (c) { CC[q.id] = c; }).catch(function () {}); });
      }
    });
    // tall photos fill the screen edge to edge; wide ones sit centered
    host.querySelectorAll('.lk-slide > img:not(.lk-fill)').forEach(function (im) { var f = function () { if (im.naturalWidth && im.naturalHeight / im.naturalWidth >= 1.2) im.classList.add('tall'); }; if (im.complete) f(); else im.addEventListener('load', f); });
    document.documentElement.style.overflow = 'hidden'; if (window.IPSMembers && IPSMembers.noSel) IPSMembers.noSel(true); tint('#fdfdfb');
    requestAnimationFrame(function () { feed.classList.add('on'); });
    var seen = 0; try { seen = +localStorage.getItem('ips_feed_hint') || 0; } catch (e) {}
    if (seen < 2) {
      try { localStorage.setItem('ips_feed_hint', seen + 1); } catch (e) {}
      var h = document.createElement('div'); h.className = 'fd-hint'; h.innerHTML = '<b>Double tap</b> to smile<br><b>Hold</b> for comments';
      feed.appendChild(h); setTimeout(function () { h.remove(); }, 3300);
    }
  }
  function closeFeed() {
    if (!feed) return; feed.classList.remove('on'); document.documentElement.style.overflow = ''; if (window.IPSMembers && IPSMembers.noSel) IPSMembers.noSel(false); tint();
    var host = feed.querySelector('.fd-body'); setTimeout(function () { if (!feed.classList.contains('on') && host._lk) { host._lk.destroy(); host.innerHTML = ''; } }, 300);
  }
  function paintLb() {
    var p = lbList[lbI]; if (!p) return;
    $('lb-img').innerHTML = isLogo(p.url) ? wall(p, lbI, true) : '<img src="' + esc(img(p.url, 2000)) + '" alt="' + esc(p.caption) + '"/>';
    $('lb-cap').innerHTML = esc(p.city) + (p.date ? ' · ' + esc(p.date) : '') + (p.caption ? '<em>' + esc(p.caption) + '</em>' : '') + '<span style="opacity:.5"> ' + (lbI + 1) + ' / ' + lbList.length + '</span>';
    $('lb-prev').style.visibility = $('lb-next').style.visibility = lbList.length > 1 ? '' : 'hidden';
    var wide = matchMedia('(min-width: 900px)').matches, fig = $('lightbox').querySelector('.lb-fig');
    fig.classList.toggle('has-c', !!window.IPSMembers && wide); $('lightbox').classList.toggle('has-c', !!window.IPSMembers && wide);
    if (window.IPSMembers) {
      if (wide) IPSMembers.comments(p.id, $('lb-comments'), { panel: true });
      else { $('lb-comments').innerHTML = ''; IPSMembers.opener($('lb-talk'), p.id, { title: [p.city, p.date].filter(Boolean).join(' · '), thumb: isLogo(p.url) ? '' : img(p.url, 160) }); }
    }
  }
  function lbStep(d) { if (lbList.length < 2) return; lbI = (lbI + d + lbList.length) % lbList.length; paintLb(); }

  function wireOverlays() {
    ['reader', 'lightbox'].forEach(function (id) {
      var el = $(id);
      el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('[data-close]')) closeOv(el); });
    });
    $('lb-img').addEventListener('dblclick', function (e) { var p = lbList[lbI]; if (!p) return; e.preventDefault(); if (window.getSelection) getSelection().removeAllRanges(); IPSLook && IPSLook.burst($('lb-img'), e.clientX, e.clientY, SMILEY); smileId(p.id); });
    $('lb-prev').onclick = function (e) { e.stopPropagation(); lbStep(-1); };
    $('lb-next').onclick = function (e) { e.stopPropagation(); lbStep(1); };
    var x0 = null;
    $('lightbox').addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    $('lightbox').addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1); x0 = null; });
    document.addEventListener('keydown', function (e) {
      var lb = $('lightbox').classList.contains('open'), rd = $('reader').classList.contains('open');
      if (!lb && !rd) return;
      if (e.key === 'Escape') { e.stopPropagation(); closeOv(lb ? $('lightbox') : $('reader')); }
      var typing = /^(TEXTAREA|INPUT)$/.test((e.target && e.target.tagName) || '');
      if (lb && !typing && e.key === 'ArrowLeft') lbStep(-1);
      if (lb && !typing && e.key === 'ArrowRight') lbStep(1);
    }, true);
  }

  /* ── boot ──────────────────────────────────────────── */
  function boot() {
    if (!$('main-content') || !$('sightings-grid')) return;
    // overlays live directly under <body> so no transformed ancestor can trap their fixed position
    ['reader', 'lightbox'].forEach(function (id) { var el = $(id); if (el && el.parentNode !== document.body) document.body.appendChild(el); });
    wireOverlays();
    var h0 = location.hash.slice(1);
    if (/^music\//.test(h0)) { state.sub = h0.slice(6); h0 = 'music'; }
    h0 = takeComment(h0);
    if (/^words\//.test(h0)) { state.readPending = h0.slice(6); h0 = 'words'; }
    if (/^photo\//.test(h0)) { state.photoPending = h0.slice(6); h0 = 'photography'; }
    if (/[?&](c|oobCode)=/.test(location.search)) h0 = 'member';   // a QR scan or a sign-in link
    state.tab = ALIAS[h0] || h0 || 'all';
    render();
    window.addEventListener('popstate', function () { show(location.hash.slice(1) || 'all'); });
    document.addEventListener('thereiam:cloud-ready', render);
    document.addEventListener('thereiam:player-ready', function () { renderSide(); show(full()); });
  }
  window.IPS = { show: show, render: render };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
