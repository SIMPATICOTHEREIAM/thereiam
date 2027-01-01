/* In Plain Sight: everyone's page, #u/<username>. What they've put up, what they've said, how many
   smiles it all got. Every name and face on the site leads here. Anonymous work is never listed. */
(function () {
  'use strict';
  var K = null, box = null, cur = '', came = false, ret = null, tab = '', ALLC = null, ALLC_AT = 0;
  var IC = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var LEFT = IC('<path d="M20 12H4M10.5 5.5 4 12l6.5 6.5"/>'), SHARE = IC('<path d="M12 15V3.5M8 7.2l4-4 4 4M5 12v7.5h14V12"/>'), SET = IC('<path d="M4 7h16M4 12h16M4 17h16"/>');
  var ART = IC('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.9 0-1.3-1-1.6-1-2.8 0-1 .8-1.8 2-1.8h2.3c2 0 3.2-1.3 3.2-3.3C20.5 6.6 16.7 3.5 12 3.5z"/><path d="M7.6 12.5h.01M9.5 8.3h.01M14.3 7.8h.01" stroke-width="2.4"/>');
  // matte grounds: name, color, and whether the writing on top is dark
  var BG = [['bone', '#e4dccf', 1], ['sand', '#d2c2a9', 1], ['blush', '#cfb0a2', 1], ['clay', '#b5937b', 1], ['taupe', '#7b6e61', 0], ['moss', '#62634e', 0], ['slate', '#5f656b', 0], ['rust', '#84513c', 0], ['cocoa', '#54423a', 0], ['onyx', '#1f1c1a', 0]];
  var PAT = ['plain', 'smiley', 'smileys', 'thereiam', 'grain', 'rib', 'wave'];
  function esc(s) { return K.esc(s); }
  function tone(n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0; return BG[4 + Math.abs(h) % 5][0]; }
  function ground(P, h) { var m = /^([a-z]+)\.([a-z]+)$/.exec(P.bg || '') || [], c = BG.filter(function (b) { return b[0] === m[1]; })[0] || BG.filter(function (b) { return b[0] === tone(h); })[0]; return { c: c, p: PAT.indexOf(m[2]) > -1 ? m[2] : 'plain' }; }
  function lay(el, g) { el.style.setProperty('--bg', g.c[1]); el.classList.toggle('lt', !!g.c[2]); el.querySelector('.pf-pat').className = 'pf-pat ' + g.p; }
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
  function back() { if (came) { came = false; history.back(); } else { history.pushState(null, '', location.pathname + '#all'); IPS.show('all'); scrollTo(0, 0); } }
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
      '<div class="pf-head"><i class="pf-pat"></i><div class="pf-av">' + K.cav(h, P.photo ? P.photo : '') + '</div><div class="pf-n"><h1>' + (brand ? '<span class="tia">THEREIAM</span>' : esc(h)) + '</h1>' + (mine ? '<button class="pf-edit">Edit</button>' : '') + '</div>' + (tier ? '<div class="pf-t"><span class="tia">THEREIAM</span> ' + tier + '</div>' : '') +
      '<div class="pf-st">' + stats.map(function (s) { return '<div><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('') + '</div></div>' +
      (tabs.length ? '<div class="pf-tabs" role="tablist">' + tabs.map(function (t) { return '<button role="tab" data-t="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div>' : '') + '<div class="pf-body"></div>';
    var im = box.querySelector('.pf-av img'); if (im && P.photo) im.src = P.photo.replace('/upload/', '/upload/c_fill,g_face,w_280,h_280,f_auto,q_auto/');
    lay(box.querySelector('.pf-head'), ground(P, h)); var art = box.querySelector('.pf-art'); if (art) art.onclick = function () { picker(D, h); };
    box.querySelector('.pf-back').onclick = back;
    box.querySelector('.pf-share').onclick = function () { var u = location.origin + '/#u/' + (P.username || D.uid); if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title: h, url: u }).catch(function () {}); else { try { navigator.clipboard.writeText(u); } catch (e) {} K.flash('Link copied'); } };
    [].forEach.call(box.querySelectorAll('.pf-set,.pf-edit'), function (b) { b.onclick = function () { IPSMembers.go(); scrollTo(0, 0); }; });
    box.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; box.querySelectorAll('[data-t]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); body(D); }; });
    body(D);
  }
  /* pick a background: it changes behind you as you tap, and saves itself */
  function picker(D, h) {
    var old = document.querySelector('.pf-pick'); if (old) { old.remove(); return; }
    var head = box.querySelector('.pf-head'), g = ground(D.P, h), q = document.createElement('div'); q.className = 'pf-pick'; q.setAttribute('role', 'dialog'); q.setAttribute('aria-label', 'Background');
    q.innerHTML = '<div class="pk-c">' + BG.map(function (b) { return '<button data-c="' + b[0] + '" aria-label="' + b[0] + '"><i style="background:' + b[1] + '"></i></button>'; }).join('') + '</div><div class="pk-p">' + PAT.map(function (p) { return '<button data-p="' + p + '" aria-label="' + p + '" class="pk-t"><i class="pf-pat ' + p + '"></i></button>'; }).join('') + '</div><button class="pk-ok">Done</button>';
    var show = function () { lay(head, g); q.style.setProperty('--bg', g.c[1]); q.classList.toggle('lt', !!g.c[2]); q.querySelectorAll('[data-c]').forEach(function (b) { b.classList.toggle('on', b.dataset.c === g.c[0]); }); q.querySelectorAll('[data-p]').forEach(function (b) { b.classList.toggle('on', b.dataset.p === g.p); }); };
    var was = D.P.bg || '', close = function () {
      q.classList.remove('on'); setTimeout(function () { q.remove(); }, 260); removeEventListener('popstate', close); var v = g.c[0] + '.' + g.p; if (v === was) return; D.P.bg = v;
      K.api('PATCH', '/profiles/' + D.uid, { bg: v }).catch(function () { D.P.bg = was; if (head.isConnected) lay(head, ground(D.P, h)); K.flash('Couldn’t save it. Try again.'); });
    };
    q.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.c) g.c = BG.filter(function (x) { return x[0] === b.dataset.c; })[0]; else if (b.dataset.p) g.p = b.dataset.p; else return close(); show(); };
    document.body.appendChild(q); scrollTo({ top: 0, behavior: 'smooth' }); show(); requestAnimationFrame(function () { q.classList.add('on'); }); addEventListener('popstate', close);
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
    host.querySelectorAll('a').forEach(function (l) { l.onclick = function (e) { e.preventDefault(); var hh = l.getAttribute('href'); ret = { hash: location.hash, y: scrollY }; history.pushState(null, '', location.pathname + hh); IPS.show(hh.slice(1)); if (!/^#photo/.test(hh) && !/\/c\//.test(hh)) scrollTo(0, 0); }; });
  }
  window.IPSProfile = {
    open: open,
    render: function (el, who) {
      box = el; K = window.IPSMembers && IPSMembers.kit; if (!K) return; who = decodeURIComponent(who || ''); if (!/^[\w-]{20,40}$/.test(who)) who = who.toLowerCase();
      var same = cur === who && el.querySelector('.pf-head'); if (!same) { tab = ''; cur = who; el.innerHTML = '<div class="ipc-wait"></div>'; scrollTo(0, 0); }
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
