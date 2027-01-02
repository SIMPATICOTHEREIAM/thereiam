/* In Plain Sight: the forum. Text first: a title, as much writing as you want, and a real
   back-and-forth underneath. Posts live in /forum/<id>, replies in /comments/t_<id> with
   the same accounts, reports and notifications as comments everywhere else. */
(function () {
  'use strict';
  var K = null, box = null, list = [], ready = false, route = '', focusCid = '', loadedAt = 0, ADMIN = 'martrell@thereiam.info';
  var IC = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var TALK = IC('<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.500l1.6-4.500A8.4 8.4 0 1 1 20.5 11.600z"/>'), SHARE = IC('<path d="M12 15V3.500M8 7.200l4-4 4 4M5 12v7.500h14V12"/>'), BACK = IC('<path d="M14.5 5.5 8 12l6.5 6.5"/>'), REPLY = IC('<path d="M9.5 6 4 11.5l5.5 5.5M4.5 11.5H14a6 6 0 0 1 6 6v1"/>'), MORE = IC('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.6"/>'),
    LEFT = IC('<path d="M20 12H4M10.5 5.5 4 12l6.5 6.5"/>'), PLUS = IC('<path d="M12 4.500v15M4.5 12h15"/>'), FIND = IC('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'), SORT = IC('<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.6"/><circle cx="8" cy="16" r="2.6"/>'), DOWN = IC('<path d="M5.5 9 12 15.5 18.5 9"/>'), PIC = IC('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 3.5 3 3-2.5 4.5 4"/>'), X = IC('<path d="M6 6l12 12M18 6 6 18"/>');
  var sortBy = 'new', find = '', finding = false, sortRe = 'top', CNT = {}, fromList = false, READ = {};
  try { READ = JSON.parse(localStorage.getItem('ips_forum_read') || '{}') || {}; } catch (e) {}
  // photos ride along at the end of a post's text
  var PICS = /\s*!\[\]\((https:\/\/res\.cloudinary\.com\/dldobufsx\/image\/upload\/[^\s)"'<>]+)\)/g;
  function words(t) { return String(t.text || '').replace(PICS, '').trim(); }
  function pics(t) { var out = []; String(t.text || '').replace(PICS, function (m, u) { out.push(u); return ''; }); return out.slice(0, 6); }
  function packed(text, urls) { var p = (urls || []).map(function (u) { return '\n\n![](' + u + ')'; }).join(''); return (text.slice(0, 20000 - p.length) + p).trim(); }
  function strip(t) { var p = pics(t); return p.length ? '<div class="fm-pics' + (p.length > 1 ? ' many' : '') + '">' + p.map(function (u) { return '<img loading="lazy" alt="" src="' + esc(u.replace('/upload/', '/upload/c_limit,w_1100,h_1400,f_auto,q_auto/')) + '"/>'; }).join('') + '</div>' : ''; }
  // **bold**, *italic* and web links
  function rich(t) { return K.mentions(t).replace(/(^|\s)(https?:\/\/[^\s<]+[^\s<.,!?)])/g, '$1<a href="$2" target="_blank" rel="noopener nofollow ugc">$2</a>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,!?)]|$)/gm, '$1<i>$2</i>'); }
  function plain(t) { return String(t || '').replace(PICS, '').replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,!?)]|$)/gm, '$1$2').trim(); }
  function smiles(id) { try { return (counts[id] || 0) + (pending[id] || 0); } catch (e) { return 0; } }
  function esc(s) { return K.esc(s); }
  function smile(id, on) { return '<div class="smile-wrap"><button class="smile-btn" data-piece="' + esc(id) + '"' + (on ? ' data-on="' + esc(on) + '"' : '') + ' onclick="smileIt(this)" aria-label="Smile"><img src="logo2.png" alt=""/></button><span class="smile-count" data-count="' + esc(id) + '">0</span></div>'; }
  function name(c) { var P = K.prof(c.uid), h = K.shown(K.handle(c), !!P.badge); return (h === 'THEREIAM' ? '<span class="tia">THEREIAM</span>' : esc(h)) + K.gm(P); }
  function av(c) { var P = K.prof(c.uid); return K.cav(K.shown(K.handle(c), !!P.badge), P.photo); }
  function restore() { if (window.restoreSmiles) restoreSmiles(); box.querySelectorAll('.smile-count').forEach(function (c) { var f = function () { c.classList.toggle('zero', !parseInt(c.textContent, 10)); }; f(); if (!c._z) { c._z = 1; new MutationObserver(f).observe(c, { childList: true, characterData: true, subtree: true }); } }); }
  function load(force) {
    if (!force && ready && Date.now() - loadedAt < 20000) return Promise.resolve();
    return K.api('GET', '/forum?orderBy=%22at%22&limitToLast=100', undefined, true).then(function (d) {
      list = Object.keys(d || {}).map(function (k) { var t = d[k]; t._k = k; return t; }).filter(function (t) { return t.title; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
      ready = true; loadedAt = Date.now(); return K.profiles(list.map(function (t) { return t.uid; }));
    });
  }
  function who(t) { return '<div class="fm-who"><button class="fm-p" data-u="' + esc(t.uid) + '">' + av(t) + '<b>' + name(t) + '</b></button><time>' + esc(K.ago(t.at)) + (t.edited ? ' · edited' : '') + '</time></div>'; }
  function bar(t) { var id = 't_' + t._k; return '<div class="fm-bar">' + smile(id) + '<button class="fm-b fm-c" aria-label="Replies">' + TALK + '<span></span></button><button class="fm-b fm-s" aria-label="Share">' + SHARE + '<span></span></button></div>'; }
  function wireBar(el, t) {
    el.querySelectorAll('[data-u]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); K.card(b.dataset.u); }; });
    el.querySelector('.fm-s').onclick = function (e) {
      e.stopPropagation(); var url = location.origin + '/#forum/' + t._k, l = this.querySelector('span');
      if (navigator.share) { navigator.share({ title: t.title, url: url }).catch(function () {}); return; }
      try { navigator.clipboard.writeText(url); } catch (x) {} l.textContent = 'Copied'; setTimeout(function () { l.textContent = ''; }, 1600);
    };
  }
  var listY = 0;   // where you were in the list, so coming back lands there
  function jump(y) { window.scrollTo({ top: y, behavior: 'instant' }); }
  function go(hash) { if (!route) listY = scrollY; history.pushState(null, '', location.pathname + hash); IPS.show(hash.slice(1)); }

  /* ── the list ── */
  function leave() { var p = window.IPSPrevTab || 'all'; history.pushState(null, '', location.pathname + '#' + p); IPS.show(p); jump(0); }
  function back() { if (fromList) { fromList = false; history.back(); } else go('#forum'); }
  function start() { trOpenSubmit({ cat: 'Forum' }); }
  function shownList() {
    var a = K.auth(), q = find.trim().toLowerCase(), L = list.slice();
    if (sortBy === 'mine' && a) L = L.filter(function (t) { return t.uid === a.uid; });
    if (q) L = L.filter(function (t) { return (t.title + ' ' + words(t) + ' ' + K.handle(t)).toLowerCase().indexOf(q) > -1; });
    if (sortBy === 'top') { var s = function (t) { return smiles('t_' + t._k) + (CNT[t._k] || 0); }; L.sort(function (x, y) { return s(y) - s(x) || String(y.at).localeCompare(String(x.at)); }); }
    return L;
  }
  // what the list shows, so a refresh that changes nothing doesn't redraw it under your finger
  function look() { var a = K.auth(); return [a ? a.uid : '', sortBy, find].concat(list.map(function (t) { var P = K.prof(t.uid); return [t._k, t.title, t.edited, P.username, P.photo, P.paid, P.badge].join('~'); })).join('|'); }
  function paintList() {
    var a = K.auth(), now = look(); if (box.querySelector('.fm-list') && box._look === now) { restore(); return; } box._look = now;
    box.innerHTML = '<div class="fm-nav' + (finding ? ' finding' : '') + '"><button class="fm-rd fm-out" aria-label="Back to In Plain Sight">' + LEFT + '</button><b>Community forum</b><input type="search" name="forum-search" placeholder="Search" aria-label="Search the forum" autocomplete="off" data-1p-ignore data-lpignore="true"' + (finding ? '' : ' readonly tabindex="-1"') + '/><span class="fm-pill"><button class="fm-find" aria-label="Search">' + (finding ? X : FIND) + '</button><button class="fm-new" aria-label="New post">' + PLUS + '</button></span></div>' +
      '<button class="fm-start">' + (a ? av({ uid: a.uid, name: '' }) : '') + '<span>Start a post</span>' + PIC + '</button>' +
      '<div class="fm-sort" role="tablist">' + [['new', 'New'], ['top', 'Top']].concat(a ? [['mine', 'Yours']] : []).map(function (s) { return '<button role="tab" data-s="' + s[0] + '" aria-selected="' + (sortBy === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div><div class="fm-list"></div>';
    var inp = box.querySelector('input');
    box.querySelector('.fm-out').onclick = leave; box.querySelector('.fm-new').onclick = box.querySelector('.fm-start').onclick = start;
    box.querySelector('.fm-find').onclick = function () { finding = !finding; box.querySelector('.fm-nav').classList.toggle('finding', finding); this.innerHTML = finding ? X : FIND; inp.readOnly = !finding; inp.tabIndex = finding ? 0 : -1; inp.value = ''; if (finding) inp.focus(); else if (find) { find = ''; paintItems(); } };
    // a browser filling in a saved login must never count as a search
    inp.value = find; inp.oninput = function () { if (!finding) { inp.value = ''; return; } find = inp.value; paintItems(); };
    box.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { sortBy = b.dataset.s; box.querySelectorAll('[data-s]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); paintItems(); }; });
    paintItems();
    if (a) K.ensureMe().then(function () { return K.profiles([a.uid]); }).then(function () { var s = box.querySelector('.fm-start .ipc-av'); if (s) s.outerHTML = av({ uid: a.uid, name: '' }); }).catch(function () {});
  }
  function paintItems() {
    var L = shownList(), host = box.querySelector('.fm-list');
    box._look = look();
    if (!L.length) { host.innerHTML = '<div class="ips-empty">' + (find ? 'Nothing matches that.' : sortBy === 'mine' ? 'You haven’t posted yet.' : 'Nothing here yet.') + '</div>'; return; }
    host.innerHTML = L.map(function (t, i) {
      var w = plain(t.text);
      return '<article class="fm-i' + (READ[t._k] ? ' read' : '') + '" data-i="' + i + '"><div class="fm-ih">' + who(t) + '<button class="fm-more" aria-label="Options">' + MORE + '</button></div><a class="fm-l" href="#forum/' + esc(t._k) + '"><h2>' + esc(t.title) + '</h2>' + (w ? '<p>' + esc(w.replace(/\s+/g, ' ').slice(0, 320)) + '</p>' : '') + '</a>' + strip(t) + bar(t) + '</article>';
    }).join('');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); var t = L[+e.target.dataset.i]; IPSMembers.count('t_' + t._k).then(function (n) { CNT[t._k] = n; e.target.querySelector('.fm-c span').textContent = n || ''; }).catch(function () {}); }); }, { rootMargin: '300px' });
    host.querySelectorAll('.fm-i').forEach(function (el) {
      var t = L[+el.dataset.i], open = function () { go('#forum/' + t._k); fromList = true; }; io.observe(el); wireBar(el, t);
      // anywhere on the post opens it, except its own buttons
      el.onclick = function (e) { if (e.target.closest('.fm-l')) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); } else if (e.target.closest('button:not(.fm-c),a,.smile-wrap')) return; open(); };
      el.querySelector('.fm-more').onclick = function (e) { postMenu(t, e.currentTarget.getBoundingClientRect(), true); }; hold(el, function (r) { postMenu(t, r, true); });
    });
    restore();
  }

  /* ── one post and its replies ── */
  function paintPost(id) {
    var t = list.filter(function (x) { return x._k === id; })[0];
    var p = t ? { then: function (fn) { try { fn(t); } catch (e) { console.error(e); } return { catch: function () {} }; } } : K.api('GET', '/forum/' + K.keyOf(id), undefined, true).then(function (x) { if (!x) return null; x._k = id; return K.profiles([x.uid]).then(function () { return x; }); });
    p.then(function (t) {
      if (route !== id) return;
      if (!t) { box.innerHTML = '<div class="fm-nav"><button class="fm-rd fm-back" aria-label="Back">' + LEFT + '</button></div><div class="ips-empty">This post was taken down.</div>'; box.querySelector('.fm-back').onclick = back; return; }
      READ[t._k] = 1; try { var ks = Object.keys(READ); if (ks.length > 400) delete READ[ks[0]]; localStorage.setItem('ips_forum_read', JSON.stringify(READ)); } catch (e) {}
      var a = K.auth(), w = words(t);
      box.innerHTML = '<div class="fm-nav post"><button class="fm-rd fm-back" aria-label="Back to the forum">' + LEFT + '</button><span class="fm-pill"><button class="fm-so" aria-label="Sort replies">' + SORT + '</button><button class="fm-more" aria-label="Options">' + MORE + '</button>' + (a ? '<button class="fm-me" aria-label="Your account">' + av({ uid: a.uid, name: '' }) + '</button>' : '') + '</span></div><div class="fm-op">' +
        '<article class="fm-post">' + who(t) + '<h1>' + esc(t.title) + '</h1>' + (w ? '<div class="fm-text">' + rich(w) + '</div>' : '') + strip(t) + bar(t) + '</article></div><div class="fm-band"></div><div class="fm-form"></div><div class="fm-re"></div><button class="fm-jump" aria-label="Next reply" hidden>' + DOWN + '</button>';
      box.querySelector('.fm-back').onclick = back;
      var mb = box.querySelector('.fm-me'); if (mb) { mb.onclick = function () { K.card(a.uid); }; K.ensureMe().then(function () { return K.profiles([a.uid]); }).then(function () { if (mb.isConnected) mb.innerHTML = av({ uid: a.uid, name: '' }); }).catch(function () {}); }
      box.querySelector('.fm-jump').onclick = function () {
        var top = box.querySelector('.fm-nav').getBoundingClientRect().bottom + 4, n = Array.prototype.filter.call(box.querySelectorAll('.fm-re > .fm-r'), function (r) { return r.getBoundingClientRect().top > top + 12; })[0];
        scrollTo({ top: n ? n.getBoundingClientRect().top + scrollY - top : document.documentElement.scrollHeight, behavior: 'smooth' });
      };
      box.querySelector('.fm-more').onclick = function (e) { postMenu(t, e.currentTarget.getBoundingClientRect()); };
      hold(box.querySelector('.fm-post'), function (r) { postMenu(t, r); }); wireBar(box.querySelector('.fm-post'), t); replies(t); restore();
    }).catch(function () { box.innerHTML = '<div class="ips-empty">Community couldn’t load. Check your connection.</div>'; });
  }
  function postMenu(t, r, inList) {
    var a = K.auth(), mine = a && a.uid === t.uid, touch = matchMedia('(hover: none)').matches, items = [];
    if (mine) items.push(['Edit', function () { editPost(t); }]);
    items.push(['Copy text', function () { try { navigator.clipboard.writeText(t.title + (words(t) ? '\n\n' + words(t) : '')); } catch (e) {} }]);
    if (!mine) items.push(['Report', function () { K.report({ kind: 'comment', post: 't_' + t._k, author: t.uid, text: t.title + (t.text ? ': ' + words(t) : '') }, touch); }, 'bad']);
    if (mine || a && a.email === ADMIN) items.push(['Delete', function () {
      if (!confirm('Delete this post?')) return;
      K.api('DELETE', '/forum/' + t._k).then(function () { list = list.filter(function (x) { return x._k !== t._k; }); if (inList) paintItems(); else back(); }).catch(function () { K.flash('Couldn’t delete it. Try again.'); });
    }, 'bad']);
    K.menu(items, r.right - 170, r.bottom + 6, touch);
  }
  /* the whole post, in the same screen you wrote it in: title, text and photos */
  function editPost(t) {
    trOpenSubmit({ cat: 'Forum', edit: { title: t.title, text: words(t), pics: pics(t), save: function (title, text, urls) {
      var v = packed(text, urls), patch = { title: title.slice(0, 200), text: v || null, edited: new Date().toISOString() };
      return K.api('PATCH', '/forum/' + t._k, patch).then(function () {
        list.concat(t).forEach(function (x) { if (x._k === t._k) { x.title = patch.title; x.text = v; x.edited = patch.edited; } });
        if (route === t._k) paintPost(t._k); else if (!route) paintItems();
      });
    } } });
  }
  // press and hold (or right click) for the same options as the dots
  function hold(el, fn) { if (!K.press) return; K.press(el, function (x, y) { fn({ left: x, right: x + 170, bottom: y }); }); }
  /* a text box that grows with what you write, in the page itself so the keyboard never covers it */
  function editor(val, max, label, save, cancel, ph, blankOK) {
    var f = document.createElement('div'); f.className = 'fm-ed';
    f.innerHTML = '<textarea rows="1" maxlength="' + max + '" placeholder="' + esc(ph || '') + '"></textarea><div class="fm-ea"><span class="fm-er" role="alert"></span><button class="cx">Cancel</button><button class="ok">' + label + '</button></div>';
    var ta = f.querySelector('textarea'), ok = f.querySelector('.ok'), er = f.querySelector('.fm-er');
    var fit = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; ok.disabled = !blankOK && !ta.value.trim(); };
    if (window.IPSEmoji) IPSEmoji.add(ta, er);
    ta.value = val; ta.oninput = function () { fit(); if (ta._pick) ta._pick(); }; setTimeout(fit, 0);
    f.querySelector('.cx').onclick = function () { if (ta.value.trim() && ta.value.trim() !== val.trim() && !confirm('Discard what you wrote?')) return; cancel(f, ta); };
    ok.onclick = function () { var v = ta.value.trim(); if (!v && !blankOK) return; ok.disabled = true; er.textContent = ''; save(v, f, ta).catch(function () { ok.disabled = false; er.textContent = 'Didn’t go through. Try again.'; }); };
    if (K.picker) { var pk = K.picker(ta, f); ta.onkeydown = function (e) { pk.key(e); }; }
    return f;
  }
  function replies(t) {
    var key = 't_' + t._k, data = {}, shut = {}, host = box.querySelector('.fm-re'), form = box.querySelector('.fm-form'), me = null;
    box.querySelector('.fm-so').onclick = function (e) { var r = e.currentTarget.getBoundingClientRect(); K.menu([['top', 'Top'], ['new', 'Newest'], ['old', 'Oldest']].map(function (s) { return [s[1] + (sortRe === s[0] ? '  ✓' : ''), function () { sortRe = s[0]; paint(); }]; }), r.left, r.bottom + 8, matchMedia('(hover: none)').matches); };
    function send(text, parent) {
      var c = { uid: K.auth().uid, name: me.username, text: text.slice(0, 10000), at: new Date().toISOString() }, p = parent && data[parent]; if (p) c.parent = parent;
      return K.api('POST', '/comments/' + key, c).then(function (r) {
        var cid = r && r.name; K.notifyAll(c, cid, key, p ? p.uid : '', p ? K.handle(p) : '', { title: t.title }).then(function () { if (cid) K.ping({ kind: 'comment', post: key, cid: cid, title: t.title }); });
        focusCid = cid; return refresh();
      });
    }
    function paintForm() {
      K.ensureMe().then(function (m) {
        me = m; if (!document.body.contains(form)) return;
        if (!K.auth() || !m || !m.username) { form.innerHTML = '<button class="fm-join">' + (m ? 'Pick a username to join in' : 'Log in to join in') + '</button>'; form.firstChild.onclick = function () { IPSMembers.go(); }; return; }
        form.innerHTML = '<button class="fm-join">Join the conversation</button>';
        form.firstChild.onclick = function () {
          var f = editor('', 10000, 'Reply', function (v) { return send(v).then(paintForm); }, paintForm, '');
          form.innerHTML = ''; form.appendChild(f); f.querySelector('textarea').focus();
        };
      });
    }
    function paint() {
      var all = Object.keys(data).map(function (k) { var c = data[k]; c._k = k; return c; }).filter(function (c) { return c.text; }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); }), kids = {};
      all.forEach(function (c) { var p = c.parent && data[c.parent] ? c.parent : ''; (kids[p] = kids[p] || []).push(c); });
      if (sortRe !== 'old') Object.keys(kids).forEach(function (k) { if (sortRe === 'new') { if (!k) kids[k].reverse(); return; } kids[k].sort(function (x, y) { return smiles('r_' + y._k) - smiles('r_' + x._k) || String(x.at).localeCompare(String(y.at)); }); });
      var count = function (k) { return (kids[k] || []).reduce(function (n, c) { return n + 1 + count(c._k); }, 0); };
      var node = function (c, d) {
        var n = count(c._k), s = shut[c._k];
        return '<div class="fm-r' + (d > 5 ? ' deep' : '') + (s ? ' shut' : '') + '" data-c="' + esc(c._k) + '"><div class="fm-rh"><button class="fm-p" data-u="' + esc(c.uid) + '">' + av(c) + '<b>' + name(c) + '</b></button><button class="fm-t" aria-expanded="' + !s + '">' + esc(K.ago(c.at)) + (c.edited ? ' · edited' : '') + (s && n ? ' · ' + n + ' more' : '') + '</button></div>' +
          (s ? '' : '<div class="fm-rt">' + rich(c.text) + '</div><div class="fm-ra"><button data-a="mo" aria-label="Options">' + MORE + '</button><button data-a="re">' + REPLY + 'Reply</button>' + smile('r_' + c._k, key) + '</div><div class="fm-rf"></div>' + (kids[c._k] ? '<div class="fm-k">' + kids[c._k].map(function (x) { return node(x, d + 1); }).join('') + '</div>' : '')) + '</div>';
      };
      host.innerHTML = (kids[''] || []).map(function (c) { return node(c, 0); }).join('');
      box.querySelector('.fm-post .fm-c span').textContent = all.length || ''; CNT[t._k] = all.length; box.querySelector('.fm-jump').hidden = (kids[''] || []).length < 3; restore();
      host.querySelectorAll('[data-u]').forEach(function (b) { b.onclick = function () { K.card(b.dataset.u); }; });
      host.querySelectorAll('.fm-r').forEach(function (el) {
        var k = el.dataset.c, c = data[k], q = function (s) { return el.querySelector(':scope > ' + s); };
        q('.fm-rh').querySelector('.fm-t').onclick = function () { shut[k] = !shut[k]; paint(); };
        if (shut[k]) return;
        q('.fm-ra').querySelector('[data-a=re]').onclick = function () {
          if (!me || !me.username) { IPSMembers.go(); return; } var h = q('.fm-rf'); if (h.firstChild) { h.querySelector('textarea').focus(); return; }
          var f = editor('', 10000, 'Reply', function (v) { return send(v, k); }, function () { h.innerHTML = ''; }, 'Reply to ' + K.shown(K.handle(c), !!K.prof(c.uid).badge)); h.appendChild(f); f.querySelector('textarea').focus();
        };
        var opts = function (r) {
          var a = K.auth(), mine = a && a.uid === c.uid, touch = matchMedia('(hover: none)').matches, items = [];
          if (mine) items.push(['Edit', function () { var tx = q('.fm-rt'), f = editor(c.text, 10000, 'Save', function (v) { return K.api('PATCH', '/comments/' + key + '/' + k, { text: v, edited: new Date().toISOString() }).then(refresh); }, paint); tx.replaceWith(f); f.querySelector('textarea').focus(); }]);
          items.push(['Copy text', function () { try { navigator.clipboard.writeText(c.text); } catch (x) {} }]);
          if (!mine) items.push(['Report', function () { K.report({ kind: 'comment', post: key, cid: k, author: c.uid, text: c.text }, touch); }, 'bad']);
          if (mine || a && a.email === ADMIN) items.push(['Delete', function () { if (confirm('Delete this reply?')) K.api('DELETE', '/comments/' + key + '/' + k).then(refresh).catch(function () { K.flash('Couldn’t delete it. Try again.'); }); }, 'bad']);
          K.menu(items, r.left, r.bottom + 4, touch);
        };
        q('.fm-ra').querySelector('[data-a=mo]').onclick = function (e) { opts(e.currentTarget.getBoundingClientRect()); }; hold(q('.fm-rt'), opts);
      });
      if (focusCid) { var el = host.querySelector('[data-c="' + String(focusCid).replace(/["\\]/g, '') + '"]'); if (el) { focusCid = ''; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('hit'); setTimeout(function () { el.classList.remove('hit'); }, 2400); } }
    }
    function refresh() { return K.api('GET', '/comments/' + key, undefined, true).then(function (d) { data = d || {}; return K.profiles(Object.keys(data).map(function (k) { return data[k].uid; })); }).then(function () { if (document.body.contains(host)) paint(); }); }
    paintForm(); refresh().catch(function () { host.innerHTML = '<div class="ips-empty">Replies couldn’t load.</div>'; }); K.seen(key);
  }

  window.IPSForum = {
    left: function () { document.body.classList.remove('fm-in'); fromList = false; },
    on: function () { return ready; },
    plain: plain,
    render: function (el, id, cid) {
      box = el; if (!K) return; if (!document.body.classList.contains('fm-in')) { document.body.classList.add('fm-in'); el.innerHTML = ''; route = ''; listY = 0; if (!cid) jump(0); } var was = route, same = route === (id || '') && el.firstChild; route = id || ''; if (cid) focusCid = cid;
      if (!el.firstChild) el.innerHTML = '<div class="ipc-wait"></div>';
      if (route) { if (!same) jump(0); if (!same || cid) { paintPost(route); } return; }
      if (ready) paintList(); if (was) jump(listY);
      load().then(function () { if (!route && document.body.contains(el)) paintList(); }).catch(function () { if (!ready) el.innerHTML = '<div class="ips-empty">Community couldn’t load. Check your connection.</div>'; });
    },
    post: function (title, text, urls) {
      text = packed(text || '', urls);
      return K.ensureMe().then(function (m) {
        if (!m || !m.username) throw new Error('auth');
        var t = { uid: K.auth().uid, name: m.username, title: title.slice(0, 200), at: new Date().toISOString() }; if (text) t.text = text.slice(0, 20000);
        return K.syncProfile().then(function () { return K.api('POST', '/forum', t); }).then(function (r) { t._k = r.name; list.unshift(t); K.notifyAll({ text: t.title + (plain(t.text) ? '. ' + plain(t.text) : ''), at: t.at }, '', 't_' + t._k, '', '', { title: t.title }); return K.profiles([t.uid]); }).then(function () { fromList = false; go('#forum/' + t._k); jump(0); });
      });
    }
  };
  // the tab only shows once the forum's part of the database is open
  function boot() {
    K = window.IPSMembers && IPSMembers.kit; if (!K) return;
    load().then(function () {
      var b = document.querySelector('.pub-tab[data-tab=forum]'); if (b) { b.hidden = false; if (window.IPSSlideTabs) IPSSlideTabs(); }
      if (/^#forum/.test(location.hash) && window.IPS) IPS.show(location.hash.slice(1));
    }).catch(function () { if (/^#forum/.test(location.hash) && window.IPS) IPS.show('all'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
