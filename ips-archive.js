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
      return { id: 's_' + (s.id || s._id || i), city: s.city || s.location || '', set: s.fromSubmission || '', date: s.date || '', caption: s.caption || s.label || '', url: s.url || s.photo || '', by: s.by || '', at: Date.parse(s.createdAt) || 0 };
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
    if (!isLogo(p.url)) return '<div class="sighting-photo has-photo"><img src="' + esc(img(p.url, big ? 2000 : 900)) + '" alt="' + esc(p.caption || 'THEREIAM sighting in ' + p.city) + '" loading="lazy"/></div>';
    var inner = /logo1/i.test(p.url) ? '<img class="wordmark" src="' + WORDMARK + '" alt=""/>'
      : i % 2 ? '<img class="smiley-tag" src="' + SMILEY + '" alt=""/><img class="wordmark" src="' + WORDMARK + '" alt=""/>'
      : '<img class="smiley-large" src="' + SMILEY + '" alt=""/>';
    return '<div class="sighting-photo ' + w + (big ? ' lb-wall' : '') + '"><div class="graffiti-tag' + (i % 2 && !/logo1/i.test(p.url) ? ' stacked' : '') + '">' + inner + '</div></div>';
  }
  function renderPhotos(limit) {
    var g = $('sightings-grid'), list = limit ? data.photos.slice(0, limit) : data.photos;
    $('photo-title').textContent = state.tab === 'photography' ? 'Photography' : 'Recent Sightings';
    $('photo-count').textContent = data.photos.length + ' documented';
    var on = !limit && state.tab === 'photography' && !!list.length;
    document.body.classList.toggle('on-photos', on);
    if (on) { stuck(); renderStream(g, list); return; }
    g._sig = ''; g.classList.remove('ph-host');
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

  /* photography tab: every photo at full width in its own shape, who took it and a few quiet icons under it.
     double tap to smile, hold to save */
  var IC = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var I_TALK = IC('<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.5A8.4 8.4 0 1 1 20.5 11.6z"/>'), I_SHARE = IC('<path d="M12 15V3.5M8 7.2l4-4 4 4M5 12v7.5h14V12"/>'), I_PLUS = IC('<path d="M12 5v14M5 12h14"/>');
  var RK = 'ips_ratios', ratios = {}; try { ratios = JSON.parse(localStorage.getItem(RK) || '{}') || {}; } catch (e) {}
  var phIO = null;
  function isWide() { return matchMedia('(min-width: 900px)').matches; }
  function renderStream(g, list) {
    var wide = isWide(), sig = (wide ? 'w' : 'n') + JSON.stringify(list);
    if (g._sig !== sig) {   // the cloud and the player both ask for a redraw; only do it when something changed
      g._sig = sig; g.classList.add('ph-host'); g.classList.toggle('two', wide && list.length > 1);
      var html = list.map(function (p, i) {
        var r = ratios[p.id], place = [p.city, p.date].filter(Boolean).join(' · ');
        var same = i && p.set && list[i - 1].set === p.set && list[i - 1].caption === p.caption;   // a set says its caption once
        return '<article class="ph" data-i="' + i + '">' +
          '<div class="ph-img' + (r ? '' : ' new') + '" style="aspect-ratio:' + (r || '4/5') + '"' + (wide ? ' role="button" tabindex="0"' : '') + '><img src="' + esc(img(p.url, 1290)) + '" alt="' + esc(p.caption || 'Photo' + (p.city ? ' in ' + p.city : '')) + '" decoding="async" draggable="false" loading="' + (i < 2 ? 'eager' : 'lazy') + '"/></div>' +
          '<div class="ph-bar"><button class="ph-who"><span class="ph-av"><img src="' + SMILEY + '" alt=""/></span><span class="ph-name">' + (p.by ? '' : 'thereiam') + '</span></button>' +
            smile(p.id, false) +
            (window.IPSMembers ? '<button class="ph-b ph-talk" aria-label="Comments">' + I_TALK + '<span></span></button>' : '') +
            '<button class="ph-b lk-share" aria-label="Share">' + I_SHARE + '<span></span></button></div>' +
          (p.caption && !same ? '<p class="ph-t">' + esc(p.caption) + '</p>' : '') + (place && !same ? '<p class="ph-p">' + esc(place) + '</p>' : '') + '</article>';
      });
      g.innerHTML = g.classList.contains('two') ? [0, 1].map(function (c) { return '<div class="ph-col">' + html.filter(function (_, i) { return i % 2 === c; }).join('') + '</div>'; }).join('') : html.join('');
      g.querySelectorAll('.ph-img > img').forEach(function (im) {
        var box = im.parentNode, p = list[+im.closest('.ph').dataset.i], f = function () {
          if (!im.naturalWidth) return; box.classList.add('in');
          var v = +(im.naturalWidth / im.naturalHeight).toFixed(4);
          if (ratios[p.id] !== v) { ratios[p.id] = v; box.style.aspectRatio = v; try { localStorage.setItem(RK, JSON.stringify(ratios)); } catch (e) {} }   // remembered, so next time nothing shifts
        };
        if (im.complete) f(); else im.addEventListener('load', f);
      });
      if (phIO) phIO.disconnect();
      phIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { phIO.unobserve(e.target); wirePhoto(e.target, list, +e.target.dataset.i, wide); } }); }, { rootMargin: '150% 0px' });
      g.querySelectorAll('.ph').forEach(function (el) { phIO.observe(el); });
      quiet(g); addBtn();
    }
    if (state.photoPending) {
      var k = list.map(function (p) { return String(p.id); }).indexOf(state.photoPending); if (k < 0) return;
      state.photoPending = ''; var q = list[k];
      if (state.focusC) setTimeout(function () { openComments(q.id, postCtx(q), function () { wide ? openLightbox(k) : goPhoto(g, k); }); }, 120); else goPhoto(g, k);
    }
  }
  function wirePhoto(el, list, i, wide) {
    var p = list[i], box = el.querySelector('.ph-img'), b = el.querySelector('.ph-talk'), im = box.querySelector('img');
    im.loading = 'eager'; wireShare(el, p); wireWho(el, p);
    if (b) {
      var put = function (n) { b.querySelector('span').textContent = n > 0 ? String(n) : ''; };
      if (IPSMembers.count) IPSMembers.count(p.id).then(put).catch(function () {});
      b.onclick = function () { wide ? openLightbox(i) : IPSMembers.sheet(p.id, postCtx(p), put); };
    }
    if (wide) {
      box.onclick = function () { openLightbox(i); };
      box.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(i); } };
    } else if (window.IPSLook) IPSLook.gestures(box, {
      dbl: function (x, y) { IPSLook.burst(box, x, y, SMILEY); smileId(p.id); },
      hold: function () { if (window.IPSSave) IPSSave.open(img(p.url, 2000)); }
    });
  }
  /* no zeros: a count only shows once there is one */
  function quiet(g) {
    g.querySelectorAll('.smile-count').forEach(function (c) {
      var f = function () { c.classList.toggle('zero', !parseInt(c.textContent, 10)); };
      f(); new MutationObserver(f).observe(c, { childList: true, characterData: true, subtree: true });
    });
  }
  /* bring one photo to the top, and hold it there while the ones above it finish loading */
  function goPhoto(g, k) {
    var el = g.querySelector('.ph[data-i="' + k + '"]'); if (!el) return;
    var stop = false, off = function () { stop = true; }, to = function () { if (!stop) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + scrollY - stuck())); };
    ['touchstart', 'wheel', 'keydown'].forEach(function (n) { addEventListener(n, off, { passive: true, once: true }); });
    g.querySelectorAll('.ph-img > img').forEach(function (im, i) { if (i <= k) { im.loading = 'eager'; if (!im.complete) im.addEventListener('load', function () { requestAnimationFrame(to); }); } });
    requestAnimationFrame(to); setTimeout(to, 80); setTimeout(off, 4000);
  }
  /* on phones only the tabs stay pinned over the photos; the rest of the header scrolls away */
  function stuck() {
    var h = document.querySelector('.pub-header'), t = document.querySelector('.pub-tabs'); if (!h || !t) return 0;
    if (isWide()) return h.offsetHeight;
    document.body.style.setProperty('--hdr', (t.offsetHeight - h.offsetHeight) + 'px'); return t.offsetHeight;
  }
  addEventListener('resize', function () { if (document.body.classList.contains('on-photos')) stuck(); });
  function addBtn() {
    if (document.querySelector('.ph-add') || typeof window.trOpenSubmit !== 'function') return;
    var b = document.createElement('button'); b.className = 'ph-add'; b.setAttribute('aria-label', 'Share a photo'); b.innerHTML = I_PLUS;
    b.onclick = function () { trOpenSubmit(); }; document.body.appendChild(b);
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
    if (tab !== 'photography') document.body.classList.remove('on-photos');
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
    if (!isWide()) {   // phones: go to that photo in the Photography tab
      var p = lbList[i]; if (!p) return; state.photoPending = String(p.id);
      if (state.tab !== 'photography') history.pushState(null, '', '#photography');
      show('photography'); return;
    }
    paintLb(); openOv($('lightbox'));
  }
  function smileId(id) {
    if (typeof window.smileIt !== 'function') return;
    var b = document.querySelector('.smile-btn[data-piece="' + String(id).replace(/"/g, '') + '"]');
    if (!b) { b = document.createElement('button'); b.dataset.piece = id; }
    window.smileIt(b);
  }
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
    var b = post.querySelector('.ph-who'); if (!b || !window.IPSMembers || !IPSMembers.poster) return;
    IPSMembers.poster(p.by).then(function (P) {
      if (!P) return; b._uid = P.uid;
      if (P.username || P.name) b.querySelector('.ph-name').textContent = P.username || P.name;
      if (P.photo) b.querySelector('.ph-av').innerHTML = '<img class="me" src="' + esc(P.photo.replace('/upload/', '/upload/c_fill,g_face,w_120,h_120,f_webp,q_auto/')) + '" alt=""/>';
    });
    b.onclick = function (e) { e.stopPropagation(); if (b._uid) IPSMembers.profile(b._uid); };
  }
  function postCtx(p) { return { title: [p.city, p.date].filter(Boolean).join(' · '), thumb: isLogo(p.url) ? '' : img(p.url, 160) }; }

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
