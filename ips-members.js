/**
 * In Plain Sight — Members (inside the main site at #member)
 *   sign-in links, hoodie registration, member page, votes, giveaways, and comments on photos and pieces.
 */
(function () {
  'use strict';
  var CFG = window.THEREIAM_CONFIG, DB = CFG.db, KEY = CFG.apiKey;
  var AUTH = 'ips_member_auth', PEND = 'ips_member_pending';
  var auth = null, me = null, code = '', hoodie = null;
  var app = null, cleanUrl = location.pathname.replace(/members\.html$/, '') + '#member';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function now() { return new Date().toISOString(); }
  function pad(n) { n = String(n || 0); return n.length < 3 ? ('00' + n).slice(-3) : n; }
  function month(d) { var t = Date.parse(d); return isNaN(t) ? '' : new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); }
  function day(d) { var t = Date.parse(d); return isNaN(t) ? '' : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  var SMILEY = '<img src="logo2.png" alt=""/>';
  var MAIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3 6 9 7 9-7"/></svg>';

  /* ── Firebase sign-in links (no passwords anywhere) ── */
  var ERR = {
    OPERATION_NOT_ALLOWED: 'Member sign-in isn’t switched on yet. Check back soon.',
    ADMIN_ONLY_OPERATION: 'New member sign-ups are paused right now. Check back soon.',
    UNAUTHORIZED_DOMAIN: 'Member sign-in isn’t set up for this site yet. Check back soon.',
    INVALID_CONTINUE_URI: 'Member sign-in isn’t set up for this site yet. Check back soon.',
    UNAUTHORIZED_CONTINUE_URI: 'Member sign-in isn’t set up for this site yet. Check back soon.',
    INVALID_EMAIL: 'That email doesn’t look right.',
    INVALID_OOB_CODE: 'That sign-in link was already used or is too old. Send yourself a new one.',
    EXPIRED_OOB_CODE: 'That sign-in link expired. Send yourself a new one.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes and try again.',
    QUOTA_EXCEEDED: 'Too many sign-in emails today. Try again tomorrow.',
    INVALID_LOGIN_CREDENTIALS: 'Wrong email or password.',
    INVALID_PASSWORD: 'Wrong email or password.',
    EMAIL_NOT_FOUND: 'Wrong email or password.',
    USER_DISABLED: 'This account is turned off.',
    WEAK_PASSWORD: 'Use at least 6 characters.',
    CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'For safety, sign out and back in, then set your password.',
    TOKEN_EXPIRED: 'For safety, sign out and back in, then set your password.'
  };
  function idt(path, body) {
    return fetch('https://identitytoolkit.googleapis.com/v1/' + path + '?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) { var m = (j.error && j.error.message || '').split(' ')[0].split(':')[0]; var e = new Error(ERR[m] || 'Something went wrong. Try again.'); e.code = m; throw e; } return j; }); });
  }
  function keep(j) {
    auth = { idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, exp: Date.now() + (+(j.expiresIn || j.expires_in) || 3600) * 1000, uid: j.localId || j.user_id, email: j.email || (auth && auth.email) };
    store(AUTH, auth);
  }
  function token() {
    if (!auth) return Promise.reject(new Error('signed out'));
    if (Date.now() < auth.exp - 60000) return Promise.resolve(auth.idToken);
    return fetch('https://securetoken.googleapis.com/v1/token?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(auth.refreshToken) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.id_token) { signOut(true); throw new Error('Please sign in again.'); } keep(j); return auth.idToken; });
  }
  function api(method, path, body, anon) {
    var go = function (t) {
      return fetch(DB + path + '.json' + (t ? '?auth=' + t : ''), { method: method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!r.ok) { var e = new Error(j && j.error || 'Request failed'); e.status = r.status; throw e; } return j; }); });
    };
    return anon ? go('') : token().then(go);
  }
  function sendLink(email, extra) {
    var back = location.origin + '/members.html' + (code ? '?c=' + encodeURIComponent(code) : '');
    store(PEND, Object.assign({ email: email, code: code, at: Date.now() }, extra || {}));
    return idt('accounts:sendOobCode', { requestType: 'EMAIL_SIGNIN', email: email, continueUrl: back, canHandleCodeInApp: true });
  }
  function signOut(quiet) { auth = null; me = null; store(AUTH, null); notify(); if (!quiet && app) { history.replaceState(null, '', cleanUrl); route(); } }
  function notify() { try { document.dispatchEvent(new CustomEvent('ips:member', { detail: { signedIn: !!auth } })); } catch (e) {} }

  /* ── views ── */
  function vLoading() { app.innerHTML = '<div class="spin"></div>'; }
  function tagHTML(h, c, claimedAt) {
    return '<div class="tag">' + SMILEY + '<div><div class="no">No. ' + esc(pad(h.no)) + '</div><div class="what">' + esc([h.product, h.size].filter(Boolean).join(' · ') || 'THEREIAM hoodie') + '</div></div>' +
      (claimedAt ? '<div class="when">Registered <span>' + esc(day(claimedAt)) + '</span></div>' : '') + '</div>';
  }
  var ARROW = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function vSignIn(intro) {
    var reg = !!(code && hoodie);
    if (reg) {
      app.innerHTML = '<div class="mn"><div class="eye">Register your hoodie</div><h1>You found one.</h1>' + tagHTML(hoodie) +
        '<input class="inp" id="nm" autocomplete="name" maxlength="80" placeholder="Your name" aria-label="Your name"/>' +
        '<div class="pill"><input id="em" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Email" aria-label="Email"/>' +
        '<button id="go" aria-label="Register">' + ARROW + '</button></div>' +
        '<label class="chk"><input type="checkbox" id="up" checked/><span>The newsletter</span></label><div class="msg" id="msg"></div></div>';
    } else {
      app.innerHTML = '<div class="mn"><h1>Members</h1>' +
        '<input class="inp" id="em" type="email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Email" aria-label="Email"/>' +
        '<div class="pill"><input id="pw" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password"/>' +
        '<button id="go" aria-label="Sign in">' + ARROW + '</button></div>' +
        '<button class="link" id="lnk">Email me a link instead</button><div class="msg" id="msg"></div></div>';
    }
    var m = $('msg');
    var okEmail = function () { var em = $('em').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { m.textContent = 'Enter a real email.'; $('em').focus(); return ''; } return em; };
    var link = function () {
      var em = okEmail(); if (!em) return;
      $('go').disabled = true; m.textContent = '';
      sendLink(em, reg ? { name: $('nm').value.trim(), updates: $('up').checked } : {}).then(function () { vSent(em); })
        .catch(function (e) { m.textContent = e.message; $('go').disabled = false; });
    };
    var go = function () {
      var pw = $('pw') ? $('pw').value : '';
      if (!pw) return link();
      var em = okEmail(); if (!em) return;
      $('go').disabled = true; m.textContent = '';
      idt('accounts:signInWithPassword', { email: em, password: pw, returnSecureToken: true }).then(function (j) {
        keep(j); notify(); vLoading(); return ensureMember().then(afterSignIn);
      }).catch(function (e) { vSignIn(); $('em').value = em; $('msg').textContent = e.code === 'INVALID_LOGIN_CREDENTIALS' || e.code === 'INVALID_PASSWORD' || e.code === 'EMAIL_NOT_FOUND' ? 'Wrong email or password. No password yet? Use the email link.' : e.message; });
    };
    $('go').onclick = go;
    if ($('lnk')) $('lnk').onclick = link;
    [$('em'), $('pw')].forEach(function (x) { if (x) x.onkeydown = function (e) { if (e.key === 'Enter') go(); }; });
  }
  function vSent(em) {
    app.innerHTML = '<div class="mn">' + MAIL + '<h1>Check your email</h1><p class="sub">' + esc(em) + '</p>' +
      '<div class="row-actions"><button class="link" id="again">Different email</button></div></div>';
    $('again').onclick = function () { store(PEND, null); vSignIn(); };
  }
  function vConfirmEmail(oob, cont) {
    app.innerHTML = '<div class="eye">Almost there</div><h1>Confirm your email</h1><p class="lede">You opened the link on a different device. Type the email you used so we can finish signing you in.</p>' +
      '<div class="card"><label class="fld"><span>Email</span><input class="inp" id="em" type="email" autocomplete="email" inputmode="email" autocapitalize="off"/></label><button class="btn solid wide" id="go">Finish signing in</button><div class="msg" id="msg"></div></div>';
    $('go').onclick = function () { $('go').disabled = true; finish(oob, $('em').value.trim(), cont).catch(function (e) { $('msg').textContent = e.message; $('go').disabled = false; }); };
  }
  function vNotFound() {
    app.innerHTML = '<div class="eye">Register your hoodie</div><h1>We can’t find that code.</h1><p class="lede">Check that you scanned the whole code on your card. If it still doesn’t work, email <a href="mailto:martrell@thereiam.info">martrell@thereiam.info</a> with a photo of the card and we’ll sort it out.</p><div class="row-actions"><a class="link" href="#member" data-member-home>Members sign in</a></div>';
  }
  function vTaken() {
    app.innerHTML = '<div class="eye">Register your hoodie</div><h1>Already registered.</h1><p class="lede">This hoodie is registered to another member. If it’s yours and you didn’t register it, email <a href="mailto:martrell@thereiam.info">martrell@thereiam.info</a>.</p>' + tagHTML(hoodie) + '<div class="row-actions"><a class="link" href="#member" data-member-home>Members sign in</a></div>';
  }

  /* member home */
  var polls = {}, votes = {}, gws = {};
  function owns() { return !!(me && (me.monthly === true || (me.hoodies && Object.keys(me.hoodies).length))); }
  function avURL(u, w) { return u ? u.replace('/upload/', '/upload/c_fill,g_face,w_' + w + ',h_' + w + ',f_webp,q_auto/') : ''; }
  function avHTML(cls, src) {
    var l = esc(((me && (me.name || me.email)) || '?').charAt(0).toUpperCase());
    return '<div class="' + cls + '">' + (src ? '<img src="' + esc(src) + '" alt=""/>' : '<span>' + l + '</span>') + '</div>';
  }
  function vHome(fresh) {
    var codes = me && me.hoodies ? Object.keys(me.hoodies) : [];
    var first = me.name ? esc(me.name.split(' ')[0]) : '';
    if (!owns()) {
      app.innerHTML = '<div class="mn"><h1>Welcome' + (first ? ', ' + first : '') + '.</h1><a class="btn solid" href="page-shop.html">Become a member</a>' +
        '<div class="row-actions"><button class="link" id="edit">Edit profile</button><button class="link" id="out">Sign out</button></div></div>';
      $('out').onclick = function () { signOut(); }; $('edit').onclick = vEdit; return;
    }
    var h = '';
    if (fresh) h += '<div class="welcome"><div class="eye">Welcome' + (first ? ', ' + first : '') + '</div><div class="big">No. ' + esc(pad(fresh.no)) + '</div></div>';
    h += '<div class="prof">' + avHTML('av', avURL(me.photo, 240)) + '<div class="pm"><div class="pn">' + esc(me.name || 'Member') + '</div><div class="ps">Since ' + esc(month(me.joined)) + (me.monthly ? ' · Rewards' : '') + '</div></div></div>' +
      '<button class="btn wide ep" id="edit">Edit profile</button>';
    if (codes.length) h += '<div id="hoodies" class="tags"><div class="spin" style="margin:20px auto"></div></div>';
    h += '<div class="card"><h2>Votes</h2><div id="polls"><div class="spin" style="margin:20px auto"></div></div></div>';
    h += '<div class="card"><h2>Giveaways</h2><div id="gws"><div class="spin" style="margin:20px auto"></div></div></div>';
    app.innerHTML = h;
    $('edit').onclick = vEdit;
    if (codes.length) Promise.all(codes.map(function (c) { return api('GET', '/hoodies/' + encodeURIComponent(c)).catch(function () { return null; }).then(function (d) { return d && { c: c, d: d }; }); }))
      .then(function (list) { list = list.filter(Boolean).sort(function (a, b) { return (a.d.no || 0) - (b.d.no || 0); }); $('hoodies').innerHTML = list.map(function (x) { return tagHTML(x.d, x.c, x.d.claimedAt); }).join(''); });
    loadCommunity();
  }
  function shrink(file) {
    return new Promise(function (res) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { var k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function (b) { res(b || file); }, 'image/jpeg', .86); };
      im.onerror = function () { URL.revokeObjectURL(u); res(file); };
      im.src = u;
    });
  }
  function upload(blob) {
    var c = CFG.cloudinary || {}, fd = new FormData();
    fd.append('file', blob); fd.append('upload_preset', c.preset); fd.append('folder', 'members');
    return fetch('https://api.cloudinary.com/v1_1/' + c.cloud + '/image/upload', { method: 'POST', body: fd }).then(function (r) { return r.json(); })
      .then(function (j) { if (!j.secure_url) throw new Error('Couldn’t upload that photo.'); return j.secure_url; });
  }
  function vEdit() {
    var file = null;
    app.innerHTML = '<div class="edit"><div class="eh"><button class="link" id="x">Cancel</button><b>Edit profile</b><button class="link strong" id="done">Done</button></div>' +
      '<div class="eav"><label>' + avHTML('av big', avURL(me.photo, 300)) + '<input type="file" id="ph" accept="image/*" hidden/><span class="link">Change photo</span></label></div>' +
      '<div class="erow"><span>Name</span><input id="nm" maxlength="80" autocomplete="name" value="' + esc(me.name || '') + '" placeholder="Name"/></div>' +
      '<div class="erow"><span>Email</span><div class="ro">' + esc(me.email || auth.email || '') + '</div></div>' +
      '<div class="erow"><span>Password</span><input id="npw" type="password" autocomplete="new-password" placeholder="New password"/></div>' +
      '<label class="erow sw"><span>Newsletter</span><input type="checkbox" id="up"' + (me.updates ? ' checked' : '') + '/><i></i></label>' +
      '<div class="msg" id="smsg"></div>' +
      '<div class="row-actions"><button class="link" id="out">Sign out</button><button class="link bad" id="del">Delete account</button></div></div>';
    $('ph').onchange = function () {
      file = this.files && this.files[0]; if (!file) return;
      var u = URL.createObjectURL(file), box = app.querySelector('.eav .av');
      box.innerHTML = '<img src="' + u + '" alt=""/>';
    };
    $('x').onclick = function () { vHome(); };
    $('out').onclick = function () { signOut(); };
    $('del').onclick = delAccount;
    $('done').onclick = function () {
      var b = this, msg = $('smsg'), pw = $('npw').value;
      if (pw && pw.length < 6) { msg.className = 'msg'; msg.textContent = 'Use at least 6 characters.'; return; }
      b.disabled = true; msg.className = 'msg'; msg.textContent = '';
      var patch = { name: $('nm').value.trim().slice(0, 80), updates: $('up').checked };
      (file ? shrink(file).then(upload).then(function (u) { patch.photo = u; }) : Promise.resolve())
        .then(function () { return api('PATCH', '/members/' + auth.uid, patch); })
        .then(function () { Object.assign(me, patch); if (!pw) return; return token().then(function (t) { return idt('accounts:update', { idToken: t, password: pw, returnSecureToken: true }); }).then(keep); })
        .then(function () { vHome(); })
        .catch(function (e) { msg.textContent = e.message || 'Couldn’t save. Try again.'; b.disabled = false; });
    };
  }
  function loadCommunity() {
    Promise.all([api('GET', '/polls').catch(function () { return {}; }), api('GET', '/giveaways').catch(function () { return {}; })]).then(function (r) {
      polls = r[0] || {}; gws = r[1] || {};
      var ids = Object.keys(polls).filter(function (k) { return polls[k] && polls[k].visible !== false; });
      return Promise.all(ids.map(function (k) { return api('GET', '/votes/' + k).catch(function () { return {}; }).then(function (v) { votes[k] = v || {}; }); }));
    }).then(paintPolls).then(paintGws);
  }
  function paintPolls() {
    var box = $('polls'); if (!box) return;
    var ids = Object.keys(polls).filter(function (k) { return polls[k] && polls[k].visible !== false; }).sort(function (a, b) { return String(polls[b].createdAt).localeCompare(String(polls[a].createdAt)); });
    if (!ids.length) { box.innerHTML = '<p class="small">Nothing open.</p>'; return; }
    box.innerHTML = ids.map(function (k) {
      var p = polls[k], v = votes[k] || {}, opts = p.options || {}, total = Object.keys(v).length, mine = v[auth.uid], open = !!p.open, show = !open || !!mine || !owns();
      var cnt = {}; Object.keys(v).forEach(function (u) { cnt[v[u]] = (cnt[v[u]] || 0) + 1; });
      return '<div class="poll"><h3>' + esc(p.question) + '</h3>' + Object.keys(opts).map(function (o) {
        var pct = total ? Math.round(100 * (cnt[o] || 0) / total) : 0;
        return '<button class="opt' + (mine === o ? ' mine' : '') + '" data-p="' + esc(k) + '" data-o="' + esc(o) + '"' + (open && owns() ? '' : ' disabled') + '>' + (show ? '<i class="bar" style="width:' + pct + '%"></i>' : '') +
          '<span>' + esc(opts[o]) + (mine === o ? ' &nbsp;·&nbsp; your vote' : '') + '</span>' + (show ? '<span class="pct">' + pct + '%</span>' : '') + '</button>';
      }).join('') + '<div class="small">' + (open ? 'Open' : 'Closed') + ' · ' + total + (total === 1 ? ' vote' : ' votes') + '</div></div>';
    }).join('');
    box.querySelectorAll('.opt:not([disabled])').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.p, o = b.dataset.o;
        box.querySelectorAll('.opt').forEach(function (x) { x.disabled = true; });
        api('PUT', '/votes/' + k + '/' + auth.uid, o).then(function () { votes[k] = votes[k] || {}; votes[k][auth.uid] = o; }).catch(function () { alertBox('Couldn’t save your vote. Try again.'); }).then(paintPolls);
      };
    });
  }
  function paintGws() {
    var box = $('gws'); if (!box) return;
    var ids = Object.keys(gws).filter(function (k) { return gws[k] && gws[k].visible !== false; }).sort(function (a, b) { return String(gws[b].createdAt).localeCompare(String(gws[a].createdAt)); });
    if (!ids.length) { box.innerHTML = '<p class="small">Nothing open.</p>'; return; }
    box.innerHTML = ids.map(function (k) {
      var g = gws[k], w = g.winner, won = w && w.uid === auth.uid;
      return '<div class="gw"><div><b>' + esc(g.title) + '</b>' + (g.prize ? '<div class="small">' + esc(g.prize) + '</div>' : '') +
        (w ? '<div class="small">' + (won ? 'You won! Check your email.' : 'Won by ' + esc(w.name || 'a member') + (w.no ? ', No. ' + esc(pad(w.no)) : '')) + '</div>' : '') + '</div>' +
        '<span class="pill ' + (won ? 'win' : w ? '' : 'on') + '">' + (won ? 'Winner' : w ? 'Drawn' : 'Entered') + '</span></div>';
    }).join('');
  }
  function alertBox(t) { var m = document.createElement('div'); m.className = 'msg'; m.textContent = t; var b = $('polls'); if (b) b.prepend(m); }
  function delAccount() {
    if (!confirm('Delete your THEREIAM member account? Your hoodies stay registered to you in our records, but you’ll be signed out and your details removed.')) return;
    api('DELETE', '/members/' + auth.uid).then(function () { return token(); }).then(function (t) { return idt('accounts:delete', { idToken: t }).catch(function () {}); })
      .then(function () { signOut(true); app.innerHTML = '<div class="card sent"><h2>Account deleted</h2><p>Your member details are gone. Thanks for being part of THEREIAM.</p><div class="row-actions"><a class="link" href="#" data-go-all>Back to In Plain Sight</a></div></div>'; })
      .catch(function () { alert('Couldn’t delete your account. Try again.'); });
  }

  /* ── signing in, claiming ── */
  function finish(oob, email, cont) {
    vLoading();
    return idt('accounts:signInWithEmailLink', { email: email, oobCode: oob }).then(function (j) {
      keep(j); notify();
      var p = load(PEND) || {};
      if (!code && cont) code = cont;
      if (!code && p.code) code = p.code;
      history.replaceState(null, '', location.pathname + (code ? '?c=' + encodeURIComponent(code) : '') + '#member');
      return ensureMember(p).then(function () { store(PEND, null); return afterSignIn(); });
    });
  }
  function ensureMember(p) {
    return api('GET', '/members/' + auth.uid).then(function (m) {
      if (m) { me = m; if (p && p.name && !m.name) { me.name = p.name; return api('PATCH', '/members/' + auth.uid, { name: p.name.slice(0, 80) }); } return; }
      me = { email: auth.email, name: (p && p.name || '').slice(0, 80), joined: now(), updates: !!(p && p.updates) };
      return api('PUT', '/members/' + auth.uid, me);
    });
  }
  function afterSignIn() {
    if (!code) return vHome();
    return api('GET', '/hoodies/' + encodeURIComponent(code), undefined, true).then(function (h) {
      hoodie = h;
      if (!h || !h.no) { code = ''; history.replaceState(null, '', cleanUrl); return vNotFound(); }
      if (h.claimedBy && h.claimedBy !== auth.uid) return vTaken();
      var mine = h.claimedBy === auth.uid;
      var claim = mine ? Promise.resolve() : api('PATCH', '/hoodies/' + encodeURIComponent(code), { claimedBy: auth.uid, claimedAt: now() });
      return claim.then(function () { return api('PUT', '/members/' + auth.uid + '/hoodies/' + encodeURIComponent(code), true); })
        .then(function () { me.hoodies = me.hoodies || {}; me.hoodies[code] = true; var no = h.no; code = ''; history.replaceState(null, '', cleanUrl); vHome(mine ? null : { no: no }); });
    }).catch(function (e) { app.innerHTML = '<div class="card"><h2>Couldn’t register that hoodie</h2><p>' + esc(e.message) + '</p><div class="row-actions"><a class="link" href="#member" data-member-home>Back</a></div></div>'; });
  }

  function route() {
    var q = new URLSearchParams(location.search);
    code = (q.get('c') || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
    var oob = q.get('oobCode'), mode = q.get('mode'), cont = '';
    try { var cu = q.get('continueUrl'); if (cu) cont = (new URL(cu).searchParams.get('c') || '').toUpperCase(); } catch (e) {}
    // links for other account emails (password reset etc.) go to Firebase's own page
    if (oob && mode && mode !== 'signIn') { location.replace('https://thereiam-d3127.firebaseapp.com/__/auth/action' + location.search); return; }
    if (oob) {
      var p = load(PEND);
      if (p && p.email) return finish(oob, p.email, cont).catch(function (e) { vSignIn(); $('msg').textContent = e.message; });
      return vConfirmEmail(oob, cont);
    }
    auth = load(AUTH);
    if (auth) {
      vLoading();
      return token().then(function () { return ensureMember(); }).then(afterSignIn).catch(function () { signOut(true); route(); });
    }
    if (code) {
      vLoading();
      return api('GET', '/hoodies/' + encodeURIComponent(code), undefined, true).then(function (h) {
        hoodie = h;
        if (!h || !h.no) return vNotFound();
        if (h.claimedBy) return vTaken();
        vSignIn();
      }).catch(function () { vSignIn(); });
    }
    vSignIn();
  }

  /* ── comments on photos and pieces (members post; everyone reads) ── */
  function ensureMe() {
    if (me) return Promise.resolve(me);
    auth = auth || load(AUTH);
    if (!auth) return Promise.resolve(null);
    return token().then(function () { return api('GET', '/members/' + auth.uid); }).then(function (m) { me = m; return m; }).catch(function () { return null; });
  }
  function ago(d) {
    var s = (Date.now() - Date.parse(d)) / 1000; if (isNaN(s)) return '';
    if (s < 60) return 'now'; if (s < 3600) return Math.floor(s / 60) + 'm'; if (s < 86400) return Math.floor(s / 3600) + 'h';
    if (s < 604800) return Math.floor(s / 86400) + 'd'; if (s < 31536000) return Math.floor(s / 604800) + 'w';
    return Math.floor(s / 31536000) + 'y';
  }
  var HEART = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.4 0 5.7 3.1 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>';
  function cav(name, photo) {
    return '<span class="ipc-av">' + (photo ? '<img src="' + esc(avURL(photo, 80)) + '" alt=""/>' : esc(String(name || '?').charAt(0).toUpperCase())) + '</span>';
  }
  function comments(postId, box, opts) {
    opts = opts || {};
    if (!box || !postId) return;
    var key = String(postId).replace(/[.#$\[\]\/]/g, '_').slice(0, 80);
    box.classList.add('ipc'); box.classList.toggle('ipc-panel', !!opts.panel);
    box.innerHTML = '<div class="ipc-h">Comments <em class="ipc-n"></em></div><div class="ipc-list"><div class="ipc-wait"></div></div><div class="ipc-form"></div>';
    var list = box.querySelector('.ipc-list'), form = box.querySelector('.ipc-form'), likes = {}, data = {};
    function paint() {
      var arr = Object.keys(data || {}).map(function (k) { var c = data[k]; c._k = k; return c; }).filter(function (c) { return c && c.text; })
        .sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
      box.querySelector('.ipc-n').textContent = arr.length ? arr.length : ''; if (opts.onCount) opts.onCount(arr.length);
      list.innerHTML = arr.length ? arr.map(function (c) {
        var mine = auth && c.uid === auth.uid, L = likes[c._k] || {}, n = Object.keys(L).length, liked = !!(auth && L[auth.uid]);
        return '<div class="ipc-c">' + cav(c.name, c.photo) + '<div class="ipc-b"><p><b>' + esc(c.name || 'Member') + '</b> ' + esc(c.text) + '</p>' +
          '<div class="ipc-m"><span>' + esc(ago(c.at)) + '</span>' + (n ? '<span>' + n + (n === 1 ? ' like' : ' likes') + '</span>' : '') +
          '<button data-rep="' + esc((c.name || '').split(' ')[0]) + '">Reply</button>' + (mine ? '<button data-del="' + esc(c._k) + '">Delete</button>' : '') + '</div></div>' +
          '<button class="ipc-like' + (liked ? ' on' : '') + '" data-like="' + esc(c._k) + '" aria-label="Like">' + HEART + '</button></div>';
      }).join('') : '<div class="ipc-empty">' + (opts.emptyText || 'No comments yet.') + '</div>';
      list.querySelectorAll('[data-del]').forEach(function (b) {
        b.onclick = function () { b.disabled = true; api('DELETE', '/comments/' + key + '/' + b.dataset.del).then(refresh).catch(function () { b.disabled = false; }); };
      });
      list.querySelectorAll('[data-rep]').forEach(function (b) {
        b.onclick = function () { var ta = form.querySelector('.ipc-in'); if (!ta) { goMember(); return; } ta.value = '@' + b.dataset.rep + ' '; ta.focus(); ta.oninput && ta.oninput(); };
      });
      list.querySelectorAll('[data-like]').forEach(function (b) {
        b.onclick = function () {
          if (!auth || !me || !owns()) { goMember(); return; }
          var k = b.dataset.like, L = likes[k] = likes[k] || {}, on = !L[auth.uid];
          if (on) L[auth.uid] = true; else delete L[auth.uid]; paint();
          api(on ? 'PUT' : 'DELETE', '/likes/' + key + '/' + k + '/' + auth.uid, on ? true : undefined).catch(function () { if (on) delete L[auth.uid]; else L[auth.uid] = true; paint(); });
        };
      });
    }
    function refresh() {
      return Promise.all([api('GET', '/comments/' + key, undefined, true), api('GET', '/likes/' + key, undefined, true).catch(function () { return {}; })])
        .then(function (r) { data = r[0] || {}; likes = r[1] || {}; paint(); }).catch(function () { list.innerHTML = '<div class="ipc-empty">Comments couldn’t load.</div>'; });
    }
    function paintForm() {
      ensureMe().then(function (m) {
        if (!auth || !m || !owns()) { form.innerHTML = '<a class="ipc-bar ipc-login" href="#member" data-member-home><span class="ipc-av"><img src="logo2.png" alt="" style="width:70%;height:auto;opacity:.6"/></span><span>' + (auth && m ? 'Members can comment' : 'Log in to comment') + '</span></a>'; wireHome(form); return; }
        form.innerHTML = '<div class="ipc-bar">' + cav(m.name || m.email, m.photo) + '<textarea class="ipc-in" maxlength="500" rows="1" placeholder="Add a comment…"></textarea><button class="ipc-go" disabled>Post</button></div>';
        var ta = form.querySelector('textarea'), go = form.querySelector('.ipc-go');
        ta.oninput = function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; go.disabled = !ta.value.trim(); };
        ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go.click(); } };
        go.onclick = function () {
          var t = ta.value.trim(); if (!t) return;
          if (!m.name) { goMember(); return; }
          go.disabled = true;
          var c = { uid: auth.uid, name: m.name, text: t.slice(0, 500), at: now() }; if (m.photo) c.photo = m.photo;
          api('POST', '/comments/' + key, c)
            .then(function () { ta.value = ''; ta.oninput(); return refresh(); }).then(function () { list.scrollTop = list.scrollHeight; })
            .catch(function () { go.disabled = false; });
        };
      });
    }
    refresh(); paintForm();
  }
  /* phone: comments in a sheet that slides up */
  var sheet = null;
  function keyOf(id) { return String(id).replace(/[.#$\[\]\/]/g, '_').slice(0, 80); }
  function openSheet(postId, onCount) {
    if (!sheet) {
      sheet = document.createElement('div'); sheet.className = 'ipc-sheet';
      sheet.innerHTML = '<div class="ipc-veil"></div><div class="ipc-pane"><div class="ipc-grab"><i></i></div><div class="ipc-body"></div></div>';
      document.body.appendChild(sheet);
      var pane = sheet.querySelector('.ipc-pane'), y0 = null, dy = 0;
      sheet.querySelector('.ipc-veil').onclick = closeSheet;
      var start = function (e) { y0 = e.touches[0].clientY; dy = 0; pane.style.transition = 'none'; };
      var move = function (e) { if (y0 == null) return; if (e.cancelable) e.preventDefault(); dy = Math.max(0, e.touches[0].clientY - y0); pane.style.transform = 'translateY(' + dy + 'px)'; };
      var end = function () { if (y0 == null) return; y0 = null; pane.style.transition = ''; pane.style.transform = ''; if (dy > 90) closeSheet(); };
      [sheet.querySelector('.ipc-grab')].forEach(function (g) { g.addEventListener('touchstart', start, { passive: true }); g.addEventListener('touchmove', move, { passive: false }); g.addEventListener('touchend', end); });
      pane.addEventListener('touchstart', function (e) { if (e.target.closest('.ipc-h')) start(e); }, { passive: true });
      pane.addEventListener('touchmove', function (e) { if (y0 != null) move(e); }, { passive: false });
      // nothing behind the sheet scrolls while it is open
      sheet.querySelector('.ipc-veil').addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
      pane.addEventListener('touchmove', function (e) {
        var l = e.target.closest('.ipc-list, .ipc-in');
        if (!l || l.scrollHeight <= l.clientHeight) { if (e.cancelable) e.preventDefault(); }
      }, { passive: false });
      pane.addEventListener('touchend', function () { if (y0 != null) end(); });
    }
    comments(postId, sheet.querySelector('.ipc-body'), { panel: true, onCount: onCount });
    var H = document.documentElement, B = document.body;
    if (!sheet._lock) { sheet._lock = { h: H.style.overflow, b: B.style.overflow, y: scrollY }; H.style.overflow = 'hidden'; B.style.overflow = 'hidden'; }
    requestAnimationFrame(function () { sheet.classList.add('on'); });
  }
  function closeSheet() { if (sheet) { sheet.classList.remove('on'); var ta = sheet.querySelector('.ipc-in'); if (ta) ta.blur(); var k = sheet._lock; if (k) { document.documentElement.style.overflow = k.h; document.body.style.overflow = k.b; sheet._lock = null; } } }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet && sheet.classList.contains('on')) { e.stopPropagation(); closeSheet(); } }, true);
  function opener(btn, postId) {
    if (!btn) return;
    var lab = btn.querySelector('span');
    var set = function (n) { lab.textContent = n ? (n === 1 ? '1 comment' : n + ' comments') : 'Comments'; };
    set(0); btn.hidden = false;
    btn.onclick = function () { openSheet(postId, set); };
    api('GET', '/comments/' + keyOf(postId), undefined, true).then(function (d) { set(Object.keys(d || {}).length); }).catch(function () {});
  }
  function wireHome(el) {
    el.querySelectorAll('[data-member-home]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); if (opts_close) opts_close(); goMember(); }; });
  }
  var opts_close = null;
  function goMember() {
    document.querySelectorAll('.ips-overlay.open [data-close]').forEach(function (b) { b.click(); });
    if (location.hash !== '#member') history.pushState(null, '', location.pathname + location.search + '#member');
    if (window.IPS) IPS.show('member');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  window.IPSMembers = {
    render: function (el) {
      app = el; app.classList.add('ipmb');
      app.onclick = function (e) {
        var a = e.target.closest('[data-member-home]'); if (a) { e.preventDefault(); goMember(); return; }
        var g = e.target.closest('[data-go-all]'); if (g) { e.preventDefault(); history.pushState(null, '', location.pathname); if (window.IPS) IPS.show('all'); }
      };
      route();
    },
    comments: comments,
    opener: opener,
    closeSheet: closeSheet,
    go: goMember,
    signedIn: function () { return !!(auth || load(AUTH)); }
  };
})();
