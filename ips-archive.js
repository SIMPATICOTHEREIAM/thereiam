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
      return { id: 's_' + (s.id || s._id || i), city: s.city || s.location || '', date: s.date || '', caption: s.caption || s.label || '', url: s.url || s.photo || '', by: s.by || '', at: Date.parse(s.createdAt) || 0 };
    }).sort(function (a, b) { return byNewest(a, b) || b.at - a.at; });   // same month: latest post first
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

  /* photography tab: a pile of Polaroids, swipe to toss, tap to open the feed */
  var TALK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.5A8.4 8.4 0 1 1 20.5 11.6z"/></svg>';
  function renderLook(g, list) {
    if (state.photoPending) { var pi = list.map(function (p) { return String(p.id); }).indexOf(state.photoPending); if (pi > -1) { state.lookI = pi; state.photoPending = '';
      if (state.focusC) { var fp = list[pi]; setTimeout(function () { openComments(fp.id, postCtx(fp), function () { openLightbox(pi); }); }, 120); } } }
    var wide = matchMedia('(min-width: 900px)').matches;
    IPSLook.mount(g, list.map(function (p, i) {
      var real = !isLogo(p.url);
      return { src: real ? img(p.url, 1100) : '', thumb: real ? img(p.url, 240) : '', html: real ? '' : wall(p, i, true), alt: p.caption || 'THEREIAM sighting in ' + p.city,
               head: p.caption || p.city || '', lines: [[p.city, p.date].filter(Boolean).join(' · ')] };
    }), {
      cls: 'pol', ratio: '1/1', fade: true, pile: true,
      start: Math.min(state.lookI || 0, list.length - 1),
      keys: function () { return !document.querySelector('.ov.open') && !document.querySelector('.ipc-sheet.on'); },
      onChange: function (i) { state.lookI = i; },
      onTap: function (i) { openLightbox(i); },
      burst: SMILEY,
      onDouble: function (i) { smileId(list[i].id); },
      onHold: function (i) { if (wide) openLightbox(i); else if (window.IPSMembers) IPSMembers.sheet(list[i].id, postCtx(list[i])); },
      extra: function (i, el) {
        if (!wide) return;   // on phones the buttons live in the feed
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
  function saveBtn(p, lab) { return window.IPSSave && !isLogo(p.url) ? '<button class="lk-talk lk-save" aria-label="Save photo">' + SAVE_I + '<span>' + lab + '</span></button>' : ''; }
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
      var l = b.querySelector('span'); l.textContent = 'Copied'; setTimeout(function () { l.textContent = ''; }, 1600);
    };
  }
  function wireWho(post, p) {
    var b = post.querySelector('.fp-who'); if (!b || !window.IPSMembers || !IPSMembers.poster) return;
    IPSMembers.poster(p.by).then(function (P) {
      if (!P) return; b._uid = P.uid;
      if (P.username || P.name) b.querySelector('.fp-name').textContent = P.username || P.name;
      if (P.photo) b.querySelector('.fp-av').innerHTML = '<img class="ph" src="' + esc(P.photo.replace('/upload/', '/upload/c_fill,g_face,w_120,h_120,f_webp,q_auto/')) + '" alt=""/>';
    });
    b.onclick = function (e) { e.stopPropagation(); if (b._uid) IPSMembers.profile(b._uid); };
  }
  function wireSave(el, p) { var s0 = el.querySelector('.lk-save'); if (s0) s0.onclick = function (e) { e.stopPropagation(); IPSSave.open(img(p.url, 2000)); }; }
  function postCtx(p) { return { title: [p.city, p.date].filter(Boolean).join(' · '), thumb: isLogo(p.url) ? '' : img(p.url, 160) }; }

  /* phones: a feed. one post fills the screen, swipe up for the next. double tap to smile,
     hold for comments, tap to hide everything, pull down on the first one to leave */
  var feed = null;
  /* the browser bar and status bar go black with the photos, then back to paper */
  function tint(c) {
    var m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    if (!m.dataset.base) m.dataset.base = m.content;
    m.content = c || m.dataset.base;
    document.documentElement.style.backgroundColor = c || '';
  }
  var CC = {};   // comment counts already seen, so the rail never flashes 0
  var feedIO = null, feedI = 0;
  /* the blurred backdrop comes ready-made from Cloudinary; blurring live is what makes scrolling stutter */
  function fillURL(u) { return img(u, 240).replace(/,w_240\//, ',w_64,e_blur:500/'); }
  /* how small and where a photo goes when comments open, worked out once so only a transform moves */
  function dock(im) {
    var W = innerWidth, H = im.parentNode.clientHeight || innerHeight, tall = im.classList.contains('tall'), r = im.naturalHeight / im.naturalWidth;
    var h = tall ? H : Math.min(H, W * r), top = (H - h) / 2, box = H * .32, s = Math.min(1, (box - 10) / h);
    im.style.setProperty('--dock', 'translate3d(0,' + ((box - s * h) / 2 - s * top).toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')');
  }
  function openFeed(list, start) {
    if (!feed) {
      feed = document.createElement('div'); feed.className = 'fd'; feed.setAttribute('role', 'dialog'); feed.setAttribute('aria-label', 'Photos');
      feed.innerHTML = '<div class="fd-body"></div><button class="fd-x" aria-label="Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4.5L7.5 12l7.5 7.5"/></svg></button>';
      document.body.appendChild(feed);
      feed.querySelector('.fd-x').onclick = closeFeed;
      // swipe right anywhere to leave, or pull down on the first photo. The feed follows the finger
      var body = feed.querySelector('.fd-body'), on = false, x0 = 0, y0 = 0, d = 0, way = '', v = 0, lp = 0, lt = 0;
      body.addEventListener('touchstart', function (e) { on = e.touches.length === 1 && !feed.classList.contains('cm'); x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; d = v = 0; way = ''; }, { passive: true });
      body.addEventListener('touchmove', function (e) {
        if (!on) return; var x = e.touches[0].clientX, y = e.touches[0].clientY, dx = x - x0, dy = y - y0;
        if (!way) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          way = dx > 0 && dx > Math.abs(dy) * 1.2 ? 'x' : dy > 0 && dy > Math.abs(dx) * 1.3 && body.scrollTop <= 1 ? 'y' : 'no';
          if (way === 'no') { on = false; return; }
          x0 = x; y0 = y; lp = way === 'x' ? x : y; lt = e.timeStamp; body.style.transition = 'none'; return;
        }
        var p = way === 'x' ? x : y; if (e.timeStamp > lt) { v = v * .4 + (p - lp) / (e.timeStamp - lt) * .6; lp = p; lt = e.timeStamp; }
        d = Math.max(0, way === 'x' ? dx : dy);
        body.style.transform = way === 'x' ? 'translate3d(' + d + 'px,0,0)' : 'translate3d(0,' + d + 'px,0)';
        feed.style.background = 'rgba(11,9,7,' + (.75 * (1 - Math.min(1, d / (way === 'x' ? innerWidth : innerHeight)))).toFixed(3) + ')';
      }, { passive: true });
      var end = function (e) {
        if (!on) return; on = false; if (!way) return; if (e.timeStamp - lt > 90) v = 0;
        body.style.transition = 'transform .28s cubic-bezier(.32,.72,0,1)';
        if (e.type !== 'touchcancel' && v > -.2 && (d > 110 || (v > .4 && d > 20))) {
          body.style.transform = way === 'x' ? 'translate3d(100%,0,0)' : 'translate3d(0,100%,0)'; feed.style.background = 'transparent'; closeFeed();
        } else { body.style.transform = ''; feed.style.background = ''; }
      };
      body.addEventListener('touchend', end); body.addEventListener('touchcancel', end);
      var raf = 0;
      body.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { if (feed.classList.contains('on')) feedAt(Math.round(body.scrollTop / Math.max(1, body.clientHeight))); }); }, { passive: true });
      addEventListener('resize', function () { if (feed.classList.contains('on') && !feed.classList.contains('cm')) { body.scrollTop = feedI * body.clientHeight; body.querySelectorAll('.fp-img').forEach(function (im) { if (im.naturalWidth) dock(im); }); } });
      document.addEventListener('keydown', function (e) {
        if (!feed.classList.contains('on') || document.querySelector('.ipc-sheet.on')) return;
        if (e.key === 'Escape') closeFeed();
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); body.scrollTo({ top: (feedI + (e.key === 'ArrowDown' ? 1 : -1)) * body.clientHeight, behavior: 'smooth' }); }
      });
    }
    var host = feed.querySelector('.fd-body');
    host.style.transition = host.style.transform = feed.style.background = ''; feed.classList.remove('bare');
    host.innerHTML = list.map(function (p, i) {
      var real = !isLogo(p.url), lazy = Math.abs(i - start) < 2 ? 'eager' : 'lazy', place = [p.city, p.date].filter(Boolean).join(' · ');
      return '<article class="fp" data-i="' + i + '"><div class="fp-media">' +
        (real ? '<img class="fp-fill' + (/e_blur/.test(fillURL(p.url)) ? '' : ' live') + '" src="' + esc(fillURL(p.url)) + '" alt="" aria-hidden="true" decoding="async" loading="' + lazy + '"/><img class="fp-img" decoding="async" src="' + esc(img(p.url, 1290)) + '" alt="' + esc(p.caption || 'THEREIAM sighting in ' + p.city) + '" loading="' + lazy + '" draggable="false"/>' : wall(p, i, true)) + '</div>' +
        '<div class="fp-cap">' + (window.IPSMembers ? '<button class="fp-who"><span class="fp-av"><img src="' + SMILEY_SRC + '" alt=""/></span><span class="fp-name">' + (p.by ? '' : 'thereiam') + '</span></button>' : '') +
        (p.caption ? '<div class="fp-t">' + esc(p.caption) + '</div>' : '') + (place ? '<div class="fp-p">' + esc(place) + '</div>' : '') + '</div>' +
        '<div class="fp-rail">' + smile(p.id, false) +
        (window.IPSMembers ? '<button class="fp-b fp-talk" aria-label="Comments">' + TK_TALK + '<span></span></button>' : '') +
        (window.IPSSave && real ? '<button class="fp-b lk-save" aria-label="Save photo">' + TK_SAVE + '</button>' : '') +
        '<button class="fp-b lk-share" aria-label="Share">' + TK_SHARE + '<span></span></button></div></article>';
    }).join('');
    restore();
    host.querySelectorAll('.fp-img').forEach(function (im) { var f = function () { if (!im.naturalWidth) return; if (im.naturalHeight / im.naturalWidth >= 1.2) { im.classList.add('tall'); var fl = im.parentNode.querySelector('.fp-fill'); if (fl) fl.remove(); } dock(im); }; if (im.complete) f(); else im.addEventListener('load', f); });
    // each post wires itself up as it gets close, so a long feed stays light
    if (feedIO) feedIO.disconnect();
    feedIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { feedIO.unobserve(e.target); wirePost(e.target, list[+e.target.dataset.i]); } }); }, { root: host, rootMargin: '200% 0px' });
    host.querySelectorAll('.fp').forEach(function (el) { feedIO.observe(el); });
    feedI = start; host.scrollTop = start * host.clientHeight;
    document.documentElement.style.overflow = 'hidden'; if (window.IPSMembers && IPSMembers.noSel) IPSMembers.noSel(true); tint('#0b0907');
    requestAnimationFrame(function () { feed.classList.add('on'); });
    var seen = 0; try { seen = +localStorage.getItem('ips_feed_hint2') || 0; } catch (e) {}
    if (seen < 2) {
      try { localStorage.setItem('ips_feed_hint2', seen + 1); } catch (e) {}
      var h = document.createElement('div'); h.className = 'fd-hint'; h.innerHTML = (list.length > 1 ? '<b>Swipe up</b> for more<br>' : '') + '<b>Double tap</b> to smile<br><b>Hold</b> for comments';
      feed.appendChild(h); setTimeout(function () { h.remove(); }, 3300);
    }
  }
  function feedAt(i) {
    if (i === feedI) return; feedI = i; if (feed.classList.contains('bare')) feed.classList.remove('bare');
  }
  function syncPile() {   // leaving lands on the Polaroid of the photo you were on
    if (state.tab !== 'photography') return; state.lookI = feedI;
    var g = $('sightings-grid'); if (g._lk && g._lk.index() !== feedI) g._lk.go(feedI, false);
  }
  function wirePost(el, p) {
    el.querySelectorAll('.fp-media > img').forEach(function (im) { im.loading = 'eager'; if (im.decode) im.decode().catch(function () {}); });   // ready before you get to it
    wireSave(el, p); wireShare(el, p); wireWho(el, p);
    var b = el.querySelector('.fp-talk');
    if (b) {
      var lab = b.querySelector('span'), put = function (n) { CC[p.id] = n; lab.textContent = String(n); };
      if (CC[p.id] != null) put(CC[p.id]);
      var pull = function () { if (IPSMembers.count) IPSMembers.count(p.id).then(put).catch(function () {}); };
      pull();
      b.onclick = function () { IPSMembers.sheet(p.id, postCtx(p), put); };
    }
    IPSLook.gestures(el.querySelector('.fp-media'), {
      tap: function () { feed.classList.toggle('bare'); },
      dbl: function (x, y) { IPSLook.burst(el, x, y, SMILEY); smileId(p.id); },
      hold: function () { if (b) b.click(); }
    });
  }
  function closeFeed() {
    if (!feed || !feed.classList.contains('on')) return; syncPile(); feed.classList.remove('on'); document.documentElement.style.overflow = ''; if (window.IPSMembers && IPSMembers.noSel) IPSMembers.noSel(false); tint();
    var host = feed.querySelector('.fd-body'); setTimeout(function () { if (!feed.classList.contains('on')) { if (feedIO) feedIO.disconnect(); host.innerHTML = ''; host.style.transition = host.style.transform = feed.style.background = ''; } }, 320);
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
