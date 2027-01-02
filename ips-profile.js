/* In Plain Sight: everyone's page, #u/<username>. What they've put up, what they've said, how many
   smiles it all got. Every name and face on the site leads here. Anonymous work is never listed. */
(function () {
  'use strict';
  var K = null, box = null, cur = '', came = false, ret = null, tab = '', ALLC = null, ALLC_AT = 0;
  var IC = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var LEFT = IC('<path d="M20 12H4M10.5 5.5 4 12l6.5 6.5"/>'), SHARE = IC('<path d="M12 15V3.5M8 7.2l4-4 4 4M5 12v7.5h14V12"/>'), SET = IC('<path d="M4 7h16M4 12h16M4 17h16"/>');
  var ART = IC('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.9 0-1.3-1-1.6-1-2.8 0-1 .8-1.8 2-1.8h2.3c2 0 3.2-1.3 3.2-3.3C20.5 6.6 16.7 3.5 12 3.5z"/><path d="M7.6 12.5h.01M9.5 8.3h.01M14.3 7.8h.01" stroke-width="2.4"/>');
  var MIX = IC('<path d="M4 7.5h3.2c1.500 0 2.800.7 3.600 2l2.400 5c.8 1.300 2.100 2 3.600 2H20M4 16.500h3.200c1.500 0 2.800-.7 3.600-2l.3-.5M14.200 8.800c.8-.9 1.700-1.300 2.600-1.300H20M17.500 5 20 7.500 17.500 10M17.500 14l2.500 2.500-2.500 2.500"/>');
  // matte grounds: name, color, and whether the writing on top is dark
  var BG = [['chalk', '#f1ece2', 1], ['bone', '#e4dccf', 1], ['sand', '#d2c2a9', 1], ['butter', '#e0cc9a', 1], ['honey', '#c49a56', 1], ['peach', '#dcae8e', 1], ['blush', '#cfb0a2', 1], ['clay', '#b5937b', 1], ['terra', '#b06c4f', 0], ['rust', '#84513c', 0], ['brick', '#7a3c34', 0], ['wine', '#522b31', 0], ['rose', '#b98689', 1], ['mauve', '#90737d', 0], ['plum', '#4d3a49', 0], ['lilac', '#b9aec4', 1],
    ['mist', '#b9c5cb', 1], ['sky', '#8fa8ba', 1], ['denim', '#546d86', 0], ['navy', '#2b3547', 0], ['teal', '#486867', 0], ['pine', '#33463b', 0], ['moss', '#62634e', 0], ['olive', '#7c7548', 0], ['sage', '#a8b199', 1], ['pear', '#c6cca4', 1], ['stone', '#b8b1a5', 1], ['taupe', '#7b6e61', 0], ['slate', '#5f656b', 0], ['cocoa', '#54423a', 0], ['graphite', '#393b3e', 0], ['onyx', '#1f1c1a', 0]];
  // patterns, each with the two letters it is saved under when it has its own color: "clay.ssrust"
  var PATS = { plain: 'pl', smiley: 'sm', smileys: 'ss', thereiam: 'th', tags: 'tg', topo: 'tp', camo: 'cm', check: 'ck', brick: 'br', stitch: 'st', dots: 'dt', grid: 'gd', rib: 'rb', wave: 'wv', fade: 'fd', grain: 'gr' }, PAT = Object.keys(PATS);
  function shade(n) { return BG.filter(function (b) { return b[0] === n; })[0]; }
  function esc(s) { return K.esc(s); }
  function tone(n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0; return ['taupe', 'moss', 'slate', 'rust', 'cocoa'][Math.abs(h) % 5]; }
  function ground(P, h) {
    var m = /^([a-z]+)\.([a-z]+)$/.exec(P.bg || '') || [], s = m[2] || '', g = { c: shade(m[1]) || shade(tone(h)), p: PATS[s] ? s : 'plain', k: null };
    if (!PATS[s]) PAT.forEach(function (p) { if (PATS[p] === s.slice(0, 2) && shade(s.slice(2))) { g.p = p; g.k = shade(s.slice(2)); } });
    return g;
  }
  function saved(g) { return g.c[0] + '.' + (g.k && g.p !== 'plain' && g.p !== 'grain' ? PATS[g.p] + g.k[0] : g.p); }
  function pat(el, g, lt) { el.className = 'pf-pat ' + g.p + (g.k && g.p !== 'grain' ? ' ik' : ''); el.style.backgroundColor = g.p === 'grain' || g.p === 'plain' ? 'transparent' : g.k ? g.k[1] : lt ? '#1a1612' : '#fbf8f1'; }
  // the phone's strip behind the clock takes the page color, so the two read as one
  function strip(c) { var r = document.documentElement.style; if (c) r.setProperty('--pfbg', c); else r.removeProperty('--pfbg'); }
  function lay(el, g) { el.style.setProperty('--bg', g.c[1]); el.classList.toggle('lt', !!g.c[2]); pat(el.querySelector('.pf-pat'), g, g.c[2]); strip(g.c[1]); }
  function smiles(id) { try { return (counts[id] || 0) + (pending[id] || 0); } catch (e) { return 0; } }
  function age(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); }
  function pic(u, w) { return esc(u.replace('/upload/', '/upload/c_fill,w_' + w + ',h_' + w + ',f_auto,q_auto/')); }
  function plain(t) { return window.IPSForum && IPSForum.plain ? IPSForum.plain(t) : String(t || ''); }
  function get(p) { return K.api('GET', p, undefined, true).catch(function () { return null; }); }
  function everyReply() { if (ALLC && Date.now() - ALLC_AT < 60000) return ALLC; ALLC_AT = Date.now(); return (ALLC = get('/comments')); }

  function go(hash) { ret = { hash: location.hash, y: scrollY }; came = true; closeUp(); history.pushState(null, '', location.pathname + hash); IPS.show(hash.slice(1)); }
  function closeUp() { if (window.IPSMembers) IPSMembers.closeSheet(); document.querySelectorAll('.ips-overlay.open [data-close]').forEach(function (b) { b.click(); }); document.querySelectorAll('.ipc-menu-wrap').forEach(function (m) { m.remove(); }); }
  function open(uid) {
    K = K || window.IPSMembers && IPSMembers.kit; if (!uid || !K) return; if (!window.IPS) { location.href = '/#u/' + uid; return; }
    (K.prof(uid).username ? Promise.resolve() : K.profiles([uid])).then(function () { go('#u/' + (K.prof(uid).username || uid)); });
  }
  function back() { if (came) { came = false; history.back(); } else { history.pushState(null, '', location.pathname + '#all'); IPS.show('all'); scrollTo({ top: 0, behavior: 'instant' }); } }
  // coming back lands you where you were
  addEventListener('popstate', function () {
    if (!ret || location.hash !== ret.hash) return; var y = ret.y; ret = null; [0, 80, 320, 700].forEach(function (ms) { setTimeout(function () { if (Math.abs(scrollY - y) > 4) scrollTo({ top: y, behavior: 'instant' }); }, ms); });
  });

  function load(who) {
    return (/^[a-z0-9_.]{3,20}$/.test(who) ? get('/usernames/' + who) : Promise.resolve(null)).then(function (uid) {
      uid = uid || (/^[\w-]{20,40}$/.test(who) ? who : ''); if (!uid) return null;
      return Promise.all([get('/profiles/' + uid), K.works(), get('/forum?orderBy=%22at%22&limitToLast=300'), everyReply()]).then(function (r) {
        var P = r[0]; if (!P) return null; var F = r[2] || {}, C = r[3] || {};
        var W = r[1].filter(function (x) { return x.e.by === uid && !x.e.anon && !/^anonymous$/i.test(x.e.author || ''); }).sort(function (a, b) { return String(b.e.createdAt || '').localeCompare(String(a.e.createdAt || '')); });
        var posts = Object.keys(F).filter(function (k) { return F[k].uid === uid && F[k].title; }).map(function (k) { return Object.assign({ _k: k }, F[k]); }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
        var name = {}; r[1].forEach(function (x) { name[x.id] = x.t === 's' ? x.e.caption || x.e.city || 'a photo' : x.e.title || 'a piece'; }); Object.keys(F).forEach(function (k) { name['t_' + k] = F[k].title; });
        var said = []; Object.keys(C).forEach(function (p) { if (!/^t_/.test(p)) return; Object.keys(C[p] || {}).forEach(function (k) { var c = C[p][k]; if (c && c.uid === uid && c.text && name[p]) said.push({ p: p, k: k, text: c.text, at: c.at, on: name[p] }); }); }); said.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
        return Promise.all(Object.keys(P.hoodies || {}).map(function (c) { return get('/hoodies/' + encodeURIComponent(c)).then(function (d) { return d && d.claimedBy === uid ? d : null; }); })).then(function (H) {
          return { uid: uid, P: P, photos: W.filter(function (x) { return x.t === 's' && x.e.url; }), words: W.filter(function (x) { return x.t === 'p'; }), posts: posts, said: said, hoodies: H.filter(Boolean).sort(function (a, b) { return (a.no || 0) - (b.no || 0); }) };
        });
      });
    });
  }

  function paint(D) {
    var P = D.P, h = P.username || 'member', brand = !!P.badge && h === 'thereiam', a = K.auth(), mine = a && a.uid === D.uid;
    var sum = 0; D.photos.concat(D.words).forEach(function (x) { sum += smiles(x.id); }); D.posts.forEach(function (t) { sum += smiles('t_' + t._k); }); D.said.forEach(function (c) { sum += smiles('r_' + c.k); });
    var tier = brand ? '' : P.paid ? 'GOLD MEMBER' : D.hoodies.length ? 'MEMBER' : '';
    var stats = [[sum, sum === 1 ? 'Smile' : 'Smiles'], [D.photos.length + D.words.length + D.posts.length, D.photos.length + D.words.length + D.posts.length === 1 ? 'Post' : 'Posts'], [D.said.length, D.said.length === 1 ? 'Reply' : 'Replies']]; if (P.since && !brand) stats.push([age(P.since), 'Joined']);
    var tabs = [['photos', 'Photos'], ['words', 'Words'], ['posts', 'Forum'], ['said', 'Replies'], ['hoodies', 'Hoodies']].filter(function (t) { return D[t[0]].length; });
    if (!tabs.some(function (t) { return t[0] === tab; })) tab = tabs.length ? tabs[0][0] : '';
    box.innerHTML = '<div class="pf-nav"><button class="fm-rd pf-back" aria-label="Back">' + LEFT + '</button><span class="fm-pill"><button class="pf-share" aria-label="Share">' + SHARE + '</button>' + (mine ? '<button class="pf-art" aria-label="Background">' + ART + '</button><button class="pf-set" aria-label="Account and settings">' + SET + '</button>' : '') + '</span></div>' +
      '<div class="pf-head"><i class="pf-pat"></i><div class="pf-av">' + K.cav(h, P.photo ? P.photo : '') + '</div><div class="pf-n"><h1>' + (brand ? '<span class="tia">THEREIAM</span>' : esc(h)) + K.gm(P) + '</h1>' + (mine ? '<button class="pf-edit">Edit</button>' : '') + '</div>' + (tier ? '<div class="pf-t"><span class="tia">THEREIAM</span> ' + tier + '</div>' : '') +
      '<div class="pf-st">' + stats.map(function (s) { return '<div><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('') + '</div></div>' +
      (tabs.length ? '<div class="pf-tabs" role="tablist">' + tabs.map(function (t) { return '<button role="tab" data-t="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div>' : '') + '<div class="pf-body"></div>';
    var im = box.querySelector('.pf-av img'); if (im && P.photo) im.src = P.photo.replace('/upload/', '/upload/c_fill,g_face,w_280,h_280,f_auto,q_auto/');
    lay(box.querySelector('.pf-head'), ground(P, h)); var art = box.querySelector('.pf-art'); if (art) art.onclick = function () { picker(D, h); };
    box.querySelector('.pf-back').onclick = back;
    box.querySelector('.pf-share').onclick = function () { var u = location.origin + '/#u/' + (P.username || D.uid); if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title: h, url: u }).catch(function () {}); else { try { navigator.clipboard.writeText(u); } catch (e) {} K.flash('Link copied'); } };
    [].forEach.call(box.querySelectorAll('.pf-set,.pf-edit'), function (b) { b.onclick = function () { IPSMembers.go(); scrollTo({ top: 0, behavior: 'instant' }); }; });
    box.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; box.querySelectorAll('[data-t]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); body(D); }; });
    body(D);
  }
  /* pick a background: it changes behind you as you tap, and saves itself */
  function picker(D, h) {
    if (document.querySelector('.pf-pick')) return;
    var head = box.querySelector('.pf-head'), g = ground(D.P, h), q = document.createElement('div'); q.className = 'pf-pick'; q.setAttribute('role', 'dialog'); q.setAttribute('aria-label', 'Background');
    var dot = function (b, a) { return '<button ' + a + '="' + b[0] + '" aria-label="' + b[0] + '"><i style="background:' + b[1] + '"></i></button>'; };
    q.innerHTML = '<div class="pk-h"><span role="tablist"><button role="tab" data-v="c" aria-selected="true">Color</button><button role="tab" data-v="p" aria-selected="false">Pattern</button></span></div>' +
      '<div class="pk-v" data-w="c"><div class="pk-c">' + BG.map(function (b) { return dot(b, 'data-c'); }).join('') + '</div></div>' +
      '<div class="pk-v" data-w="p" hidden><div class="pk-p">' + PAT.map(function (p) { return '<button data-p="' + p + '" aria-label="' + p + '" class="pk-t"><i class="pf-pat ' + p + '"></i></button>'; }).join('') + '</div><div class="pk-k"><button data-k="" aria-label="Match"><i class="au"></i></button>' + BG.map(function (b) { return dot(b, 'data-k'); }).join('') + '</div></div><div class="pk-f"><button class="pk-mix">' + MIX + 'Shuffle</button><button class="pk-ok">Done</button></div>';
    var mark = function (a, v) { q.querySelectorAll('[' + a + ']').forEach(function (b) { b.classList.toggle('on', b.getAttribute(a) === v); }); };
    var show = function () {
      lay(head, g); q.style.setProperty('--bg', g.c[1]); q.classList.toggle('lt', !!g.c[2]); mark('data-c', g.c[0]); mark('data-p', g.p); mark('data-k', g.k ? g.k[0] : '');
      q.querySelectorAll('.pk-t').forEach(function (b) { pat(b.firstChild, { p: b.dataset.p, k: g.k }, g.c[2]); }); q.querySelector('.pk-k').classList.toggle('off', g.p === 'plain' || g.p === 'grain');
    };
    var find = function () { q.querySelectorAll('.pk-v:not([hidden]) .on').forEach(function (b) { var s = b.parentNode; s.scrollLeft = b.offsetLeft - s.clientWidth / 2 + b.offsetWidth / 2; }); };
    var any = function (a) { return a[Math.floor(Math.random() * a.length)]; }, lum = function (b) { var n = parseInt(b[1].slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; };
    var was = D.P.bg || '', close = function () {
      veil.remove(); q.classList.remove('on'); setTimeout(function () { q.remove(); }, 260); removeEventListener('popstate', close); var v = saved(g); if (v === was) return; D.P.bg = v;
      K.api('PATCH', '/profiles/' + D.uid, { bg: v }).catch(function () { D.P.bg = was; if (head.isConnected) lay(head, ground(D.P, h)); K.flash('Couldn’t save it. Try again.'); });
    };
    q.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.v) { q.querySelectorAll('[data-v]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); q.querySelectorAll('.pk-v').forEach(function (x) { x.hidden = x.dataset.w !== b.dataset.v; }); find(); return; }
      if (b.classList.contains('pk-mix')) { g.c = any(BG); g.p = any(PAT.slice(1)); var far = BG.filter(function (x) { return Math.abs(lum(x) - lum(g.c)) > 45; }); g.k = Math.random() < .75 ? any(far) : null; show(); find(); return; }
      if (b.dataset.c) g.c = shade(b.dataset.c); else if (b.dataset.p) g.p = b.dataset.p; else if (b.dataset.k != null) g.k = shade(b.dataset.k) || null; else if (b.classList.contains('pk-ok')) return close(); else return;
      show();
    };
    var veil = document.createElement('div'); veil.className = 'pk-veil'; veil.onclick = function () { close(); }; veil.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false }); document.body.appendChild(veil);
    document.body.appendChild(q); scrollTo({ top: 0, behavior: 'smooth' }); show(); find(); requestAnimationFrame(function () { q.classList.add('on'); }); addEventListener('popstate', close);
  }
  function body(D) {
    var host = box.querySelector('.pf-body'), row = function (href, title, text, meta) { return '<a class="pf-i" href="' + href + '">' + (title ? '<b>' + esc(title) + '</b>' : '') + (text ? '<p>' + esc(text) + '</p>' : '') + '<small>' + meta + '</small></a>'; };
    var cut = function (t) { return plain(t).replace(/\s+/g, ' ').trim().slice(0, 240); }, sm = function (id) { var n = smiles(id); return n ? ' · ' + n + (n === 1 ? ' smile' : ' smiles') : ''; };
    host.innerHTML = tab === 'photos' ? '<div class="pf-g">' + D.photos.map(function (x) { return '<a href="#photo/' + esc(x.id) + '" aria-label="' + esc(x.e.caption || x.e.city || 'Photo') + '"><img loading="lazy" alt="" src="' + pic(x.e.url, 420) + '"/></a>'; }).join('') + '</div>'
      : tab === 'words' ? D.words.map(function (x) { return row('#words/' + esc(x.id), x.e.title || 'Untitled', cut(x.e.body || x.e.text || x.e.excerpt), esc(x.e.type || 'Words') + sm(x.id)); }).join('')
      : tab === 'posts' ? D.posts.map(function (t) { return row('#forum/' + esc(t._k), t.title, cut(t.text), esc(K.ago(t.at)) + sm('t_' + t._k)); }).join('')
      : tab === 'said' ? D.said.slice(0, 60).map(function (c) { return row(K.link(c.p, c.k), '', cut(c.text), esc(K.ago(c.at)) + ' · ' + esc(c.on) + sm('r_' + c.k)); }).join('')
      : tab === 'hoodies' ? D.hoodies.map(function (d) { return '<div class="pf-i"><b>No. ' + esc(('000' + (d.no || 0)).slice(-3)) + '</b><small>' + esc([d.product, d.size].filter(Boolean).join(' · ') || 'THEREIAM hoodie') + '</small></div>'; }).join('')
      : '<div class="ips-empty">Nothing here yet.</div>';
    host.querySelectorAll('a').forEach(function (l) { l.onclick = function (e) { e.preventDefault(); var hh = l.getAttribute('href'); ret = { hash: location.hash, y: scrollY }; history.pushState(null, '', location.pathname + hh); IPS.show(hh.slice(1)); if (!/^#photo/.test(hh) && !/\/c\//.test(hh)) scrollTo({ top: 0, behavior: 'instant' }); }; });
  }
  window.IPSProfile = {
    open: open,
    render: function (el, who) {
      box = el; K = window.IPSMembers && IPSMembers.kit; if (!K) return; who = decodeURIComponent(who || ''); if (!/^[\w-]{20,40}$/.test(who)) who = who.toLowerCase();
      var same = cur === who && el.querySelector('.pf-head'); if (!same) { tab = ''; cur = who; el.innerHTML = '<div class="ipc-wait"></div>'; scrollTo({ top: 0, behavior: 'instant' }); }
      load(who).then(function (D) {
        if (cur !== who || el.hidden) return;
        if (!D) { el.innerHTML = '<div class="pf-nav"><button class="fm-rd pf-back" aria-label="Back">' + LEFT + '</button></div><div class="ips-empty">Nobody here by that name.</div>'; el.querySelector('.pf-back').onclick = back; return; }
        paint(D);
      });
    }
  };
  // a name someone tagged in their writing opens that person too
  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('.ipc-at'); if (!m || e.target.closest('textarea,input')) return; K = K || window.IPSMembers && IPSMembers.kit; if (!K || !window.IPS) return;
    e.preventDefault(); e.stopPropagation(); go('#u/' + m.textContent.replace('@', '').toLowerCase());
  }, true);
})();
