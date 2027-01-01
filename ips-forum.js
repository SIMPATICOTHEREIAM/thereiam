/* In Plain Sight: the forum. Text first: a title, as much writing as you want, and a real
   back-and-forth underneath. Posts live in /forum/<id>, replies in /comments/t_<id> with
   the same accounts, reports and notifications as comments everywhere else. */
(function () {
  'use strict';
  var K = null, box = null, list = [], ready = false, route = '', focusCid = '', loadedAt = 0, ADMIN = 'martrell@thereiam.info';
  var IC = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var TALK = IC('<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.500l1.6-4.500A8.4 8.4 0 1 1 20.5 11.600z"/>'), SHARE = IC('<path d="M12 15V3.500M8 7.200l4-4 4 4M5 12v7.500h14V12"/>'), BACK = IC('<path d="M14.5 5.5 8 12l6.5 6.5"/>'), REPLY = IC('<path d="M9.5 6 4 11.5l5.5 5.5M4.5 11.5H14a6 6 0 0 1 6 6v1"/>'), MORE = IC('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.6"/>');
  function esc(s) { return K.esc(s); }
  function smile(id) { return '<div class="smile-wrap"><button class="smile-btn" data-piece="' + esc(id) + '" onclick="smileIt(this)" aria-label="Smile"><img src="logo2.png" alt=""/></button><span class="smile-count" data-count="' + esc(id) + '">0</span></div>'; }
  function name(c) { var P = K.prof(c.uid), h = K.shown(K.handle(c), !!P.badge); return h === 'THEREIAM' ? '<span class="tia">THEREIAM</span>' : esc(h); }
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
  function go(hash) { if (!route) listY = scrollY; history.pushState(null, '', location.pathname + hash); IPS.show(hash.slice(1)); }

  /* ── the list ── */
  function paintList() {
    if (!list.length) { box.innerHTML = '<div class="ips-empty">Nothing here yet. <button class="fm-start">Start something</button></div>'; box.querySelector('.fm-start').onclick = function () { trOpenSubmit({ cat: 'Forum' }); }; return; }
    box.innerHTML = list.map(function (t, i) {
      return '<article class="fm-i" data-i="' + i + '">' + who(t) + '<a class="fm-l" href="#forum/' + esc(t._k) + '"><h2>' + esc(t.title) + '</h2>' + (t.text ? '<p>' + esc(t.text.replace(/\s+/g, ' ').slice(0, 320)) + '</p>' : '') + '</a>' + bar(t) + '</article>';
    }).join('');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); var t = list[+e.target.dataset.i]; IPSMembers.count('t_' + t._k).then(function (n) { e.target.querySelector('.fm-c span').textContent = n || ''; }).catch(function () {}); }); }, { rootMargin: '300px' });
    box.querySelectorAll('.fm-i').forEach(function (el) {
      var t = list[+el.dataset.i]; io.observe(el); wireBar(el, t);
      el.querySelector('.fm-l').onclick = function (e) { e.preventDefault(); go('#forum/' + t._k); };
      el.querySelector('.fm-c').onclick = function () { go('#forum/' + t._k); };
    });
    restore();
  }

  /* ── one post and its replies ── */
  function paintPost(id) {
    var t = list.filter(function (x) { return x._k === id; })[0];
    var p = t ? Promise.resolve(t) : K.api('GET', '/forum/' + K.keyOf(id), undefined, true).then(function (x) { if (!x) return null; x._k = id; return K.profiles([x.uid]).then(function () { return x; }); });
    p.then(function (t) {
      if (route !== id) return;
      if (!t) { box.innerHTML = '<button class="fm-back">' + BACK + 'Community</button><div class="ips-empty">This post was taken down.</div>'; box.querySelector('.fm-back').onclick = function () { go('#forum'); }; return; }
      box.innerHTML = '<div class="fm-op"><div class="fm-top"><button class="fm-back">' + BACK + 'Community</button><button class="fm-more" aria-label="Options">' + MORE + '</button></div>' +
        '<article class="fm-post">' + who(t) + '<h1>' + esc(t.title) + '</h1>' + (t.text ? '<div class="fm-text">' + K.mentions(t.text) + '</div>' : '') + bar(t) + '</article></div><div class="fm-band"></div><div class="fm-form"></div><div class="fm-re"></div>';
      box.querySelector('.fm-back').onclick = function () { go('#forum'); };
      box.querySelector('.fm-more').onclick = function (e) { postMenu(t, e.currentTarget.getBoundingClientRect()); };
      wireBar(box.querySelector('.fm-post'), t); replies(t); restore();
    }).catch(function () { box.innerHTML = '<div class="ips-empty">Community couldn’t load. Check your connection.</div>'; });
  }
  function postMenu(t, r) {
    var a = K.auth(), mine = a && a.uid === t.uid, touch = matchMedia('(hover: none)').matches, items = [];
    if (mine) items.push(['Edit', function () { editPost(t); }]);
    items.push(['Copy text', function () { try { navigator.clipboard.writeText(t.title + (t.text ? '\n\n' + t.text : '')); } catch (e) {} }]);
    if (!mine) items.push(['Report', function () { K.report({ kind: 'comment', post: 't_' + t._k, author: t.uid, text: t.title + (t.text ? ': ' + t.text : '') }, touch); }, 'bad']);
    if (mine || a && a.email === ADMIN) items.push(['Delete', function () {
      if (!confirm('Delete this post?')) return;
      K.api('DELETE', '/forum/' + t._k).then(function () { list = list.filter(function (x) { return x._k !== t._k; }); go('#forum'); }).catch(function () { K.flash('Couldn’t delete it. Try again.'); });
    }, 'bad']);
    K.menu(items, r.right - 170, r.bottom + 6, touch);
  }
  function editPost(t) {
    var el = box.querySelector('.fm-text') || box.querySelector('.fm-post h1'), f = editor(t.text || '', 20000, 'Save', function (v) {
      var patch = { text: v || null, edited: new Date().toISOString() };
      return K.api('PATCH', '/forum/' + t._k, patch).then(function () { t.text = v; t.edited = patch.edited; paintPost(t._k); });
    }, function () { paintPost(t._k); }, '', true);
    if (el.classList.contains('fm-text')) el.replaceWith(f); else el.after(f); f.querySelector('textarea').focus();
  }
  /* a text box that grows with what you write, in the page itself so the keyboard never covers it */
  function editor(val, max, label, save, cancel, ph, blankOK) {
    var f = document.createElement('div'); f.className = 'fm-ed';
    f.innerHTML = '<textarea rows="1" maxlength="' + max + '" placeholder="' + esc(ph || '') + '"></textarea><div class="fm-ea"><span class="fm-er" role="alert"></span><button class="cx">Cancel</button><button class="ok">' + label + '</button></div>';
    var ta = f.querySelector('textarea'), ok = f.querySelector('.ok'), er = f.querySelector('.fm-er');
    var fit = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; ok.disabled = !blankOK && !ta.value.trim(); };
    ta.value = val; ta.oninput = function () { fit(); if (ta._pick) ta._pick(); }; setTimeout(fit, 0);
    f.querySelector('.cx').onclick = function () { if (ta.value.trim() && ta.value.trim() !== val.trim() && !confirm('Discard what you wrote?')) return; cancel(f, ta); };
    ok.onclick = function () { var v = ta.value.trim(); if (!v && !blankOK) return; ok.disabled = true; er.textContent = ''; save(v, f, ta).catch(function () { ok.disabled = false; er.textContent = 'Didn’t go through. Try again.'; }); };
    if (K.picker) { var pk = K.picker(ta, f); ta.onkeydown = function (e) { pk.key(e); }; }
    return f;
  }
  function replies(t) {
    var key = 't_' + t._k, data = {}, shut = {}, host = box.querySelector('.fm-re'), form = box.querySelector('.fm-form'), me = null;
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
          var f = editor('', 10000, 'Reply', function (v) { return send(v).then(paintForm); }, paintForm, 'Say what you think');
          form.innerHTML = ''; form.appendChild(f); f.querySelector('textarea').focus();
        };
      });
    }
    function paint() {
      var all = Object.keys(data).map(function (k) { var c = data[k]; c._k = k; return c; }).filter(function (c) { return c.text; }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); }), kids = {};
      all.forEach(function (c) { var p = c.parent && data[c.parent] ? c.parent : ''; (kids[p] = kids[p] || []).push(c); });
      var count = function (k) { return (kids[k] || []).reduce(function (n, c) { return n + 1 + count(c._k); }, 0); };
      var node = function (c, d) {
        var n = count(c._k), s = shut[c._k];
        return '<div class="fm-r' + (d > 5 ? ' deep' : '') + (s ? ' shut' : '') + '" data-c="' + esc(c._k) + '"><div class="fm-rh"><button class="fm-p" data-u="' + esc(c.uid) + '">' + av(c) + '<b>' + name(c) + '</b></button><button class="fm-t" aria-expanded="' + !s + '">' + esc(K.ago(c.at)) + (c.edited ? ' · edited' : '') + (s && n ? ' · ' + n + ' more' : '') + '</button></div>' +
          (s ? '' : '<div class="fm-rt">' + K.mentions(c.text) + '</div><div class="fm-ra"><button data-a="mo" aria-label="Options">' + MORE + '</button><button data-a="re">' + REPLY + 'Reply</button></div><div class="fm-rf"></div>' + (kids[c._k] ? '<div class="fm-k">' + kids[c._k].map(function (x) { return node(x, d + 1); }).join('') + '</div>' : '')) + '</div>';
      };
      host.innerHTML = (kids[''] || []).map(function (c) { return node(c, 0); }).join('');
      box.querySelector('.fm-post .fm-c span').textContent = all.length || '';
      host.querySelectorAll('[data-u]').forEach(function (b) { b.onclick = function () { K.card(b.dataset.u); }; });
      host.querySelectorAll('.fm-r').forEach(function (el) {
        var k = el.dataset.c, c = data[k], q = function (s) { return el.querySelector(':scope > ' + s); };
        q('.fm-rh').querySelector('.fm-t').onclick = function () { shut[k] = !shut[k]; paint(); };
        if (shut[k]) return;
        q('.fm-ra').querySelector('[data-a=re]').onclick = function () {
          if (!me || !me.username) { IPSMembers.go(); return; } var h = q('.fm-rf'); if (h.firstChild) { h.querySelector('textarea').focus(); return; }
          var f = editor('', 10000, 'Reply', function (v) { return send(v, k); }, function () { h.innerHTML = ''; }, 'Reply to ' + K.shown(K.handle(c), !!K.prof(c.uid).badge)); h.appendChild(f); f.querySelector('textarea').focus();
        };
        q('.fm-ra').querySelector('[data-a=mo]').onclick = function (e) {
          var a = K.auth(), mine = a && a.uid === c.uid, touch = matchMedia('(hover: none)').matches, r = e.currentTarget.getBoundingClientRect(), items = [];
          if (mine) items.push(['Edit', function () { var tx = q('.fm-rt'), f = editor(c.text, 10000, 'Save', function (v) { return K.api('PATCH', '/comments/' + key + '/' + k, { text: v, edited: new Date().toISOString() }).then(refresh); }, paint); tx.replaceWith(f); f.querySelector('textarea').focus(); }]);
          items.push(['Copy text', function () { try { navigator.clipboard.writeText(c.text); } catch (x) {} }]);
          if (!mine) items.push(['Report', function () { K.report({ kind: 'comment', post: key, cid: k, author: c.uid, text: c.text }, touch); }, 'bad']);
          if (mine || a && a.email === ADMIN) items.push(['Delete', function () { if (confirm('Delete this reply?')) K.api('DELETE', '/comments/' + key + '/' + k).then(refresh).catch(function () { K.flash('Couldn’t delete it. Try again.'); }); }, 'bad']);
          K.menu(items, r.left, r.bottom + 4, touch);
        };
      });
      if (focusCid) { var el = host.querySelector('[data-c="' + String(focusCid).replace(/["\\]/g, '') + '"]'); if (el) { focusCid = ''; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('hit'); setTimeout(function () { el.classList.remove('hit'); }, 2400); } }
    }
    function refresh() { return K.api('GET', '/comments/' + key, undefined, true).then(function (d) { data = d || {}; return K.profiles(Object.keys(data).map(function (k) { return data[k].uid; })); }).then(function () { if (document.body.contains(host)) paint(); }); }
    paintForm(); refresh().catch(function () { host.innerHTML = '<div class="ips-empty">Replies couldn’t load.</div>'; }); K.seen(key);
  }

  window.IPSForum = {
    on: function () { return ready; },
    render: function (el, id, cid) {
      box = el; if (!K) return; var was = route, same = route === (id || '') && el.firstChild; route = id || ''; if (cid) focusCid = cid;
      if (!el.firstChild) el.innerHTML = '<div class="ipc-wait"></div>';
      if (route) { if (!same) scrollTo(0, 0); if (!same || cid) paintPost(route); return; }
      if (ready) paintList(); if (was) scrollTo(0, listY);
      load().then(function () { if (!route && document.body.contains(el)) paintList(); }).catch(function () { if (!ready) el.innerHTML = '<div class="ips-empty">Community couldn’t load. Check your connection.</div>'; });
    },
    post: function (title, text) {
      return K.ensureMe().then(function (m) {
        if (!m || !m.username) throw new Error('auth');
        var t = { uid: K.auth().uid, name: m.username, title: title.slice(0, 200), at: new Date().toISOString() }; if (text) t.text = text.slice(0, 20000);
        return K.syncProfile().then(function () { return K.api('POST', '/forum', t); }).then(function (r) { t._k = r.name; list.unshift(t); return K.profiles([t.uid]); }).then(function () { go('#forum/' + t._k); scrollTo(0, 0); });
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
