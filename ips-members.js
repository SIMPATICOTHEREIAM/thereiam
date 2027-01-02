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
      var qs = path.split('?'), q = [qs[1], t ? 'auth=' + t : ''].filter(Boolean).join('&');
      return fetch(DB + qs[0] + '.json' + (q ? '?' + q : ''), { method: method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!r.ok) { var e = new Error(j && j.error || 'Request failed'); e.status = r.status; throw e; } return j; }); });
    };
    return anon ? go('') : token().then(go);
  }
  function sendLink(email, extra) {
    var back = location.origin + '/members.html' + (code ? '?c=' + encodeURIComponent(code) : '');
    store(PEND, Object.assign({ email: email, code: code, at: Date.now() }, extra || {}));
    return idt('accounts:sendOobCode', { requestType: 'EMAIL_SIGNIN', email: email, continueUrl: back, canHandleCodeInApp: true });
  }
  function signOut(quiet) { auth = null; me = null; store(AUTH, null); if (window.IPSNav) IPSNav.mini(null); notify(); if (!quiet && app) { history.replaceState(null, '', cleanUrl); route(); } }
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
    } else if (!intro || !intro.email) {
      var up = siMode === 'up';
      app.innerHTML = '<div class="mn si">' +
        '<div class="si-tabs" role="tablist"><button role="tab" data-m="in"' + (up ? '' : ' class="on"') + '>Sign in</button><button role="tab" data-m="up"' + (up ? ' class="on"' : '') + '>Create account</button></div>' +
        '<h1>' + (up ? 'Create account' : 'Welcome back') + '</h1>' +
        socialHTML(up) +
        '<div class="or"><span>or with email</span></div>' +
        '<div class="pill"><input id="em" type="email" autocomplete="' + (up ? 'email' : 'username') + '" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Email" aria-label="Email"/>' +
        '<button id="go" aria-label="Continue">' + ARROW + '</button></div>' +
        (up ? '<label class="chk left"><input type="checkbox" id="up" checked/><span>Email me with news and drops</span></label><p class="fine">We’ll email you a link to finish. You can add a password after.</p>' : '') +
        '<div class="msg" id="msg"></div>' + hoodieHint() + '</div>';
      app.querySelectorAll('.si-tabs button').forEach(function (b) { b.onclick = function () { siMode = b.dataset.m; vSignIn(); }; });
      wireSocial();
      wireHint();
      var step = function () {
        var em = $('em').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { $('msg').textContent = 'Enter a real email.'; $('em').focus(); return; }
        if (!up) return vSignIn({ email: em });
        $('go').disabled = true; $('msg').textContent = '';
        sendLink(em, { updates: $('up').checked }).then(function () { vSent(em, true); }).catch(function (e) { $('msg').textContent = e.message; $('go').disabled = false; });
      };
      $('go').onclick = step; $('em').onkeydown = function (e) { if (e.key === 'Enter') step(); };
      return;
    } else {
      app.innerHTML = '<div class="mn si"><h1>Sign in</h1><p class="sub2">' + esc(intro.email) + ' &nbsp;<button class="link" id="chg">Change</button></p>' +
        '<input type="email" id="em" value="' + esc(intro.email) + '" autocomplete="username" hidden/>' +
        '<div class="pill"><input id="pw" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password"/>' +
        '<button id="go" aria-label="Sign in">' + ARROW + '</button></div>' +
        '<div class="or"><span>or</span></div><button class="btn wide" id="lnk">Email me a sign-in link</button>' +
        '<p class="fine">New here? <button class="link" id="toup">Create an account</button></p><div class="msg" id="msg"></div></div>';
      $('chg').onclick = function () { vSignIn(); };
      $('toup').onclick = function () { siMode = 'up'; vSignIn(); };
      setTimeout(function () { var pw = $('pw'); if (pw) pw.focus(); }, 30);
    }
    var m = $('msg');
    var okEmail = function () { var em = $('em').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { m.textContent = 'Enter a real email.'; $('em').focus(); return ''; } return em; };
    var link = function () {
      var em = okEmail(); if (!em) return;
      $('go').disabled = true; m.textContent = '';
      sendLink(em, reg ? { name: $('nm').value.trim(), updates: $('up').checked } : { updates: !!(intro && intro.updates) }).then(function () { vSent(em); })
        .catch(function (e) { m.textContent = e.message; $('go').disabled = false; });
    };
    var go = function () {
      var pw = $('pw') ? $('pw').value : '';
      if (!pw) return link();
      var em = okEmail(); if (!em) return;
      $('go').disabled = true; m.textContent = '';
      idt('accounts:signInWithPassword', { email: em, password: pw, returnSecureToken: true }).then(function (j) {
        keep(j); notify(); vLoading(); return ensureMember().then(afterSignIn);
      }).catch(function (e) { vSignIn(intro); $('msg').textContent = e.code === 'INVALID_LOGIN_CREDENTIALS' || e.code === 'INVALID_PASSWORD' || e.code === 'EMAIL_NOT_FOUND' ? 'Wrong email or password. No password yet? Use the email link.' : e.message; });
    };
    $('go').onclick = go;
    if ($('lnk')) $('lnk').onclick = link;
    [$('em'), $('pw')].forEach(function (x) { if (x) x.onkeydown = function (e) { if (e.key === 'Enter') go(); }; });
  }
  /* one-tap sign in: Google now, Apple and Microsoft once they're switched on in Firebase */
  var siMode = 'in', SOC = { google: ['Google', '<svg viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.6 11.6 0 0 0 12 0 12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>'],
    apple: ['Apple', '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.7c0-2.4 2-3.6 2.1-3.7a4.5 4.5 0 0 0-3.6-1.9c-1.5-.2-3 .9-3.7.9-.8 0-2-.9-3.2-.9a4.8 4.8 0 0 0-4 2.5c-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8 2.1-1.2 2.9-2.4a10 10 0 0 0 1.3-2.7 4.2 4.2 0 0 1-2.4-4zM14 5.6a4.3 4.3 0 0 0 1-3.1 4.4 4.4 0 0 0-2.9 1.5 4.1 4.1 0 0 0-1 3 3.6 3.6 0 0 0 2.9-1.4z"/></svg>'],
    microsoft: ['Microsoft', '<svg viewBox="0 0 24 24"><path fill="#F25022" d="M1 1h10.5v10.5H1z"/><path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z"/><path fill="#00A4EF" d="M1 12.5h10.5V23H1z"/><path fill="#FFB900" d="M12.5 12.5H23V23H12.5z"/></svg>'] };
  function socialHTML(up) {
    var L = (CFG.social || []).filter(function (k) { return SOC[k]; }); if (!L.length) return '';
    loadSDK().catch(function () {});
    return '<div class="soc">' + L.map(function (k) { return '<button class="soc-b" data-p="' + k + '">' + SOC[k][1] + '<span>Continue with ' + SOC[k][0] + '</span></button>'; }).join('') + '</div>';
  }
  var sdk = null;
  function loadSDK() {
    if (sdk) return sdk;
    var add = function (u) { return new Promise(function (ok, no) { var x = document.createElement('script'); x.src = u; x.onload = ok; x.onerror = no; document.head.appendChild(x); }); };
    var V = 'https://www.gstatic.com/firebasejs/10.12.2/';
    sdk = add(V + 'firebase-app-compat.js').then(function () { return add(V + 'firebase-auth-compat.js'); }).then(function () {
      var app0 = firebase.apps.length ? firebase.app() : firebase.initializeApp({ apiKey: KEY, authDomain: CFG.authDomain, projectId: CFG.projectId });
      var a = app0.auth(); a.setPersistence(firebase.auth.Auth.Persistence.NONE); return a;
    }).catch(function () { sdk = null; throw new Error('Couldn’t load sign in. Check your connection.'); });
    return sdk;
  }
  function wireSocial() {
    app.querySelectorAll('.soc-b').forEach(function (b) {
      b.onclick = function () {
        var m = $('msg'), k = b.dataset.p; m.textContent = '';
        if (!window.firebase || !firebase.apps.length) { m.textContent = 'One second, still loading. Tap again.'; loadSDK().catch(function (e) { m.textContent = e.message; }); return; }
        var a = firebase.app().auth(), pr = k === 'google' ? new firebase.auth.GoogleAuthProvider() : new firebase.auth.OAuthProvider(k + '.com');
        if (k !== 'google') { pr.addScope('email'); if (k === 'apple') pr.addScope('name'); }
        if (k === 'google') pr.setCustomParameters({ prompt: 'select_account' });
        a.signInWithPopup(pr).then(function (r) {
          var u = r.user; return u.getIdToken().then(function (t) {
            keep({ idToken: t, refreshToken: u.refreshToken, expiresIn: 3500, localId: u.uid, email: u.email });
            var nm = u.displayName || '';
            try { a.signOut(); } catch (e) {}
            notify(); vLoading();
            return ensureMember({ name: nm, updates: false }).then(afterSignIn);
          });
        }).catch(function (e) {
          var c = e && e.code || '';
          if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
          m.textContent = c === 'auth/operation-not-allowed' ? SOC[k][0] + ' sign in isn’t switched on yet.' :
            c === 'auth/account-exists-with-different-credential' ? 'That email already has an account. Sign in with email instead.' :
            c === 'auth/popup-blocked' ? 'Your browser blocked the window. Allow pop-ups and try again.' : 'Couldn’t sign in with ' + SOC[k][0] + '. Try again.';
        });
      };
    });
  }
  function hoodieHint() {
    return '<div class="hh"><button class="hh-s" aria-expanded="false" aria-label="Own a THEREIAM hoodie?"><img src="logo2.png" alt=""/><span class="hh-q">Own a THEREIAM hoodie?</span></button>' +
      '<div class="hh-a" hidden>Scan the tag inside and you’re a member: votes, giveaways and Gold. <a href="page-shop.html">Shop hoodies</a></div></div>';
  }
  function wireHint() { var b = app.querySelector('.hh-s'); if (!b) return; b.onclick = function () { var a = app.querySelector('.hh-a'), on = a.hidden; a.hidden = !on; b.setAttribute('aria-expanded', on); b.parentNode.classList.toggle('open', on); }; }
  function vSent(em, made) {
    app.innerHTML = '<div class="mn">' + MAIL + '<h1>Check your email</h1><p class="sub">' + esc(em) + '</p>' + (made ? '<p class="fine">Tap the link in that email to finish creating your account.</p>' : '') +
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
  /* ── the account: profile, orders, community ── */
  var tab = 'profile', welcome = null, pickName = false;
  var I = {
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></svg>',
    stamp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1.5" stroke-dasharray="2.2 1.8"/><circle cx="12" cy="11" r="3.2"/><path d="M8 17h8"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>'
  };
  var GSTEPS = [['confirmed', 'This month'], ['printing', 'Packing'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];
  var STEPS = [['requested', 'Requested'], ['confirmed', 'Confirmed'], ['printing', 'Printing'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];
  function vHome(fresh) {
    document.body.classList.remove('acct-in');
    if (fresh) { welcome = fresh; tab = 'profile'; }
    var tabs = [['profile', 'Profile'], ['activity', 'Activity'], ['orders', 'Orders'], ['submissions', 'Submissions'], ['community', 'Members']];
    app.innerHTML = '<div class="acct"><nav class="acct-nav">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</nav><div class="acct-main" id="acct-main"></div></div>';
    app.querySelectorAll('.acct-nav button').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; welcome = null; vHome(); var a = app.querySelector('.acct'), y = a ? a.getBoundingClientRect().top + scrollY : 0; if (scrollY > y) scrollTo(0, y); }; });
    ({ profile: vProfile, activity: vActivity, orders: vOrders, submissions: vSubs, community: vCommunity })[tab]();
    paneFit();
    refreshCounts();
  }
  /* desktop: the menu stays put and the right side scrolls on its own */
  function paneFit() {
    var a = app && app.querySelector('.acct'); if (!a) return;
    if (true) { a.style.removeProperty('--acct-h'); return; }
    var top = a.getBoundingClientRect().top + scrollY;
    a.style.setProperty('--acct-h', Math.max(420, innerHeight - top - 16) + 'px');
    if (!paneFit.w) { paneFit.w = 1; addEventListener('resize', function () { paneFit(); }); }
  }
  /* ── phone notifications + the number on the app icon ── */
  var VAPID_PUB = 'BE3gKwHkCls5CefEjSRVCLsCFB1nFcK5-lvjOx2JHSNAuyje_A8vUDF5bSDqmvFSr73VJBw1WECBKooM0jU2Rw4';
  var BELL = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>';
  function pushOK() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function standalone() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  var swReg = null;
  function sw() { if (!('serviceWorker' in navigator)) return Promise.reject(new Error('no sw')); if (!swReg) swReg = navigator.serviceWorker.register('/sw.js').then(function () { return navigator.serviceWorker.ready; }); return swReg; }
  function subKey(ep) { var h = 0; for (var i = 0; i < ep.length; i++) h = (h * 31 + ep.charCodeAt(i)) | 0; return 'd' + (h >>> 0).toString(36) + ep.length.toString(36); }
  function u8(b) { b = b.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; var s = atob(b), o = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }
  function b64(buf) { var s = '', b = new Uint8Array(buf); for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function pushOn() {
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw new Error('Notifications are blocked. Turn them on in your phone’s Settings for In Plain Sight.');
      return sw();
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(VAPID_PUB) }); });
    }).then(function (s) {
      return api('PUT', '/push/' + auth.uid + '/' + subKey(s.endpoint), { endpoint: s.endpoint, p256dh: b64(s.getKey('p256dh')), auth: b64(s.getKey('auth')), at: now() });
    });
  }
  function pushOff() {
    return sw().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) {
      if (!s) return; var k = subKey(s.endpoint);
      return s.unsubscribe().catch(function () {}).then(function () { return api('DELETE', '/push/' + auth.uid + '/' + k).catch(function () {}); });
    });
  }
  var NCATS = [['mentions', 'Mentions'], ['replies', 'Replies'], ['comments', 'Comments'], ['likes', 'Smiles'], ['rooms', 'Private rooms'], ['orders', 'Orders'], ['submissions', 'Submissions'], ['community', 'Votes and giveaways']];
  function prefRows() {
    return '<div class="nprefs" id="nprefs" hidden>' + NCATS.map(function (c) {
      return '<label class="row sw"><span>' + c[1] + '</span><input type="checkbox" data-np="' + c[0] + '" checked/><i></i></label>';
    }).join('') + '</div>';
  }
  function wirePrefs() {
    var box = $('nprefs'); if (!box) return;
    api('GET', '/notifprefs/' + auth.uid).then(function (p) { p = p || {}; box.querySelectorAll('input[data-np]').forEach(function (i) { i.checked = p[i.dataset.np] !== false; }); }).catch(function () {});
    box.querySelectorAll('input[data-np]').forEach(function (i) {
      i.onchange = function () { var v = {}; v[i.dataset.np] = i.checked; api('PATCH', '/notifprefs/' + auth.uid, v).catch(function () { i.checked = !i.checked; }); };
    });
  }
  function showPrefs(on) { var b = $('nprefs'); if (b) b.hidden = !on; }
  function pushRow() {
    if (pushOK() && (!isIOS() || standalone())) return '<label class="row sw"><span class="lead">Allow notifications</span><input type="checkbox" id="t-push"/><i></i></label>' + prefRows();
    if (isIOS() && !standalone()) return '<div class="row"><span class="ri">' + BELL + '<span>Notifications<small>Add In Plain Sight to your Home Screen first (Share, then Add to Home Screen), then turn this on from there.</small></span></span></div>';
    return '<div class="row"><span class="ri muted">' + BELL + '<span>Notifications<small>This browser can’t get notifications.</small></span></span></div>';
  }
  function wirePush() {
    var t = $('t-push'); if (!t) return;
    sw().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) {
      t.checked = !!s && Notification.permission === 'granted'; showPrefs(t.checked);
      // re-save this phone's subscription each visit, in case it changed or the first save missed
      if (t.checked) api('PUT', '/push/' + auth.uid + '/' + subKey(s.endpoint), { endpoint: s.endpoint, p256dh: b64(s.getKey('p256dh')), auth: b64(s.getKey('auth')), at: now() }).catch(function () {});
      if (t.checked && !$('ptest')) { var b = document.createElement('button'); b.className = 'link'; b.id = 'ptest'; b.textContent = 'Send a test'; b.style.cssText = 'margin:10px 0 0 2px'; b.onclick = function () { pushTest(); }; $('nbox').after(b); }
    }).catch(function () {});
    wirePrefs();
    t.onchange = function () {
      var on = t.checked, m = $('pmsg'); t.disabled = true; if (m) m.textContent = '';
      (on ? pushOn().then(pushTest) : pushOff().then(function () { if (m) m.textContent = 'Notifications are off.'; }))
        .catch(function (e) { t.checked = !on; if (m) m.textContent = e && e.message && /blocked|Settings/.test(e.message) ? e.message : 'Couldn’t change notifications. Try again.'; })
        .then(function () { t.disabled = false; showPrefs(t.checked); });
    };
  }
  /* right after turning on: send a test to this phone and say what happened */
  function pushTest() {
    var m = $('pmsg'); if (m) m.textContent = 'Sending a test notification…';
    return token().then(function (t) { return fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ kind: 'test' }) }); })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!m) return;
        if (j && j.ok) m.textContent = 'Notifications are on. A test should pop up now.';
        else m.textContent = 'Notifications are on here, but the test didn’t go through' + (j && j.log && j.log[0] ? ' (' + (j.log[0].status || j.log[0].error) + ')' : j && j.error ? ' (' + j.error + ')' : '') + '. Send Ward a screenshot.';
      }).catch(function () { if (m) m.textContent = 'Notifications are on, but the test couldn’t be sent.'; });
  }
  /* ring someone's phone after we save a reply, mention or update (the server checks it's real) */
  function ping(body) {
    if (!auth) return;
    token().then(function (t) { return fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) }); }).catch(function () {});
  }
  function appBadge(n) {
    try { if (n > 0 && navigator.setAppBadge) navigator.setAppBadge(n); else if (navigator.clearAppBadge) navigator.clearAppBadge(); } catch (e) {}
  }
  var installEvt = null;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; });
  function appHint() {
    var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var off = false; try { off = localStorage.getItem('ips_app_hint') === 'off'; } catch (e) {}
    if (standalone || off || (!ios && !installEvt) || !matchMedia('(max-width: 900px)').matches) return '';
    return '<div class="apph"><img src="apple-touch-icon.png" alt=""/><span><b>Get the app</b>' +
      (ios ? 'Tap <i class="sh" aria-label="Share"></i> Share, then <b class="in">Add to Home Screen</b>. Full screen, no browser bars.' : 'Full screen, no browser bars.') +
      '</span>' + (ios ? '' : '<button class="sbtn dark" id="inst">Install</button>') + '<button class="x" id="apphx" aria-label="Dismiss">&#10005;&#xFE0E;</button></div>';
  }
  function wireAppHint() {
    var x = $('apphx'); if (x) x.onclick = function () { try { localStorage.setItem('ips_app_hint', 'off'); } catch (e) {} var a = app.querySelector('.apph'); if (a) a.remove(); };
    var i = $('inst'); if (i) i.onclick = function () { if (!installEvt) return; installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; var a = app.querySelector('.apph'); if (a) a.remove(); }); };
  }
  function secH(title, btn, id) { return '<div class="sec-h"><h3>' + title + '</h3>' + (btn ? '<button class="sbtn" id="' + id + '">' + btn + '</button>' : '') + '</div>'; }
  function addrText(a) { return a && a.line1 ? [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(', ') + (a.zip ? ' ' + a.zip : '')].filter(Boolean).map(esc).join('<br/>') : ''; }
  function save(patch, msgEl) {
    return api('PATCH', '/members/' + auth.uid, patch).then(function () { Object.assign(me, patch); }).catch(function (e) { if (msgEl) msgEl.textContent = 'Couldn’t save. Try again.'; throw e; });
  }
  /* ── the account page: who you are, then plain rows. Each row opens its own screen, like a phone's settings ── */
  var CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 5.5 6.5 6.5-6.5 6.5"/></svg>', SUBON = false, HOMEY = 0;
  function navRow(id, label, val) { return '<button class="row nav" id="' + id + '"><span>' + label + '</span><b>' + (val || '') + '</b>' + CHEV + '</button>'; }
  function sub(title, html) {
    var A = app.querySelector('.acct'), M = $('acct-main'); if (!SUBON) { HOMEY = scrollY; SUBON = true; if (window.IPS) history.pushState(null, '', location.href); }
    A.classList.add('in'); app.ownerDocument.body.classList.add('acct-in');
    M.innerHTML = '<div class="sub"><div class="sub-h"><button class="sub-b" aria-label="Back">' + CHEV + '</button><b>' + title + '</b></div>' + html + '<div class="msg" id="pmsg"></div></div>';
    M.querySelector('.sub-b').onclick = upOne; scrollTo(0, 0); return $('pmsg');
  }
  function upOne() { if (window.IPS && SUBON) history.back(); else home(); }
  function home() { var y = HOMEY; SUBON = false; vHome(); scrollTo(0, y); }
  addEventListener('popstate', function () { if (SUBON && auth && me && document.body.classList.contains('on-acct') && app && app.querySelector('.acct.in')) home(); });
  function vProfile() {
    var M = $('acct-main'), first = me.name ? esc(me.name.split(' ')[0]) : '', a = me.address;
    var nH = me.hoodies ? Object.keys(me.hoodies).length : 0, h = '';
    if (welcome) h += '<div class="welc">' + SMILEY + '<span><b>No. ' + esc(pad(welcome.no)) + ' is yours.</b>Welcome to THEREIAM' + (first ? ', ' + first : '') + '. You’re a member now.</span></div>';
    h += '<div class="prof"><label class="avl" title="Change photo">' + avHTML('av', avURL(me.photo, 240)) + '<input type="file" id="ph" accept="image/*" hidden/></label>' +
      '<button class="pm" id="pv"' + (me.username ? '' : ' disabled') + '><span class="pn">' + (me.username ? nameH(me.username, auth.email === ADMIN) : esc(me.name || 'Your name')) + gm({ paid: me.monthly === true }) + '</span><span class="pj">Since ' + esc(month(me.joined)) + '</span></button>' + (me.username ? CHEV : '') + '</div>';
    h += '<div class="box">' + navRow('r-acct', 'Account', me.username ? '' : 'Pick a username') + navRow('r-pw', 'Password') + navRow('r-addr', 'Address', a && a.line1 ? esc(a.city || '') : 'Add') + '</div>';
    h += '<div class="box">' + navRow('r-noti', 'Notifications', '<span id="nv"></span>') + navRow('r-mail', 'News and mail') + '</div>';
    h += '<div class="box">' + (nH || me.monthly ? '<div class="row"><span>Hoodies</span><b>' + (nH || 'None yet') + '</b></div>' : '<a class="row nav" href="page-shop.html"><span>Get a hoodie</span><b></b>' + CHEV + '</a>') + '</div>';
    h += '<button class="gcard" id="go-gold" aria-label="THEREIAM Gold"><img src="gold-tag-side.webp?v=1" alt="" width="1100" height="364"/></button>';
    h += '<div class="acct-foot"><button class="link" id="out">Sign out</button></div><div class="msg" id="pmsg"></div>';
    M.innerHTML = h;
    var msg = $('pmsg');
    $('pv').onclick = function () { profileCard(auth.uid); };
    M.querySelector('.prof > .chev') && (M.querySelector('.prof > .chev').onclick = function () { profileCard(auth.uid); });
    $('out').onclick = function () { signOut(); };
    $('r-acct').onclick = vAccount; $('r-pw').onclick = vPassword; $('r-addr').onclick = function () { vAddress(false); }; $('r-noti').onclick = vNotify; $('r-mail').onclick = vMail; $('go-gold').onclick = vGold;
    pushState_();
    $('ph').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      var box = M.querySelector('.prof .av'); box.innerHTML = '<img src="' + URL.createObjectURL(f) + '" alt=""/>'; box.classList.add('busy');
      shrink(f).then(upload).then(function (u) { return save({ photo: u }, msg); }).then(syncProfile).then(refreshCounts).then(function () { box.classList.remove('busy'); }).catch(function (e) { box.classList.remove('busy'); msg.textContent = e.message || 'Couldn’t upload that photo.'; });
    };
    if (GOLDNEXT) { GOLDNEXT = false; vGold(); return; }
    if (pickName) { pickName = false; vAccount(); }
  }
  /* On or Off next to Notifications; also re-saves this phone each visit, in case the first save missed */
  function pushState_() {
    var v = $('nv'); if (!v || !pushOK() || (isIOS() && !standalone())) return;
    sw().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) {
      var on = !!s && Notification.permission === 'granted'; v.textContent = on ? 'On' : 'Off';
      if (on) api('PUT', '/push/' + auth.uid + '/' + subKey(s.endpoint), { endpoint: s.endpoint, p256dh: b64(s.getKey('p256dh')), auth: b64(s.getKey('auth')), at: now() }).catch(function () {});
    }).catch(function () {});
  }
  function vNotify() { sub('Notifications', '<div class="box" id="nbox">' + pushRow() + '</div>'); wirePush(); }
  function fld(id, label, val, at) { return '<label class="row edit"><span>' + label + '</span><input id="' + id + '" value="' + esc(val || '') + '" ' + at + '/></label>'; }
  function vAccount() {
    var msg = sub('Account', '<div class="box"><label class="row edit"><span>Username</span><span class="at-in">@<input id="f-un" maxlength="20" autocapitalize="off" autocomplete="username" spellcheck="false" placeholder="yourname" value="' + esc(me.username || '') + '"/></span></label>' +
      fld('f-nm', 'Name', me.name, 'maxlength="80" autocomplete="name"') + '<div class="row"><span>Email</span><b class="muted">' + esc(me.email || auth.email || '') + '</b></div></div><button class="big" id="s-acct" disabled>Save</button><button class="link bad del" id="del">Delete account</button>');
    var un = $('f-un'), nm = $('f-nm'), go = $('s-acct'), u0 = un.value, n0 = nm.value; un.oninput = nm.oninput = function () { go.disabled = un.value.trim() === u0 && nm.value.trim() === n0; };
    if (!me.username) un.focus(); $('del').onclick = delAccount;
    go.onclick = function () {
      go.disabled = true; msg.textContent = '';
      (un.value.trim() && un.value.trim() !== u0 ? setUsername(un.value) : Promise.resolve()).then(function () { return save({ name: nm.value.trim().slice(0, 80) }, msg); })
        .then(upOne).catch(function (e) { msg.textContent = e.message || 'Couldn’t save.'; go.disabled = false; });
    };
  }
  /* the old password is checked with the sign-in server before a new one is set */
  function vPassword() {
    var em = me.email || auth.email || '', msg = sub('Password', '<form id="pwf"><input type="email" autocomplete="username" value="' + esc(em) + '" hidden/><div class="box">' + fld('p-old', 'Current', '', 'type="password" autocomplete="current-password" aria-label="Current password"') + '</div><div class="box">' + fld('p-new', 'New', '', 'type="password" autocomplete="new-password" placeholder="8 or more characters" aria-label="New password"') + fld('p-two', 'New again', '', 'type="password" autocomplete="new-password" aria-label="New password again"') + '</div><button class="big" id="s-pw" disabled>Change password</button></form><button class="link del" id="p-forgot">Forgot it or never set one</button>');
    var o = $('p-old'), n = $('p-new'), t2 = $('p-two'), go = $('s-pw'); [o, n, t2].forEach(function (x) { x.oninput = function () { msg.textContent = ''; go.disabled = !(o.value && n.value && t2.value); }; });
    $('pwf').onsubmit = function (e) {
      e.preventDefault(); if (go.disabled) return;
      if (n.value.length < 8) { msg.textContent = 'Use 8 or more characters.'; n.focus(); return; }
      if (n.value !== t2.value) { msg.textContent = 'The new passwords don’t match.'; t2.focus(); return; }
      if (n.value === o.value) { msg.textContent = 'That’s the password you have now.'; n.focus(); return; }
      go.disabled = true; msg.className = 'msg'; msg.textContent = '';
      idt('accounts:signInWithPassword', { email: auth.email || em, password: o.value, returnSecureToken: true })
        .catch(function (x) { if (/INVALID_LOGIN|INVALID_PASSWORD|EMAIL_NOT/.test(x.code || '')) { x = new Error('That’s not your current password.'); o.focus(); } throw x; })
        .then(function (j) { if (j.localId !== auth.uid) throw new Error('That’s not your current password.'); return idt('accounts:update', { idToken: j.idToken, password: n.value, returnSecureToken: true }); })
        .then(function (j) { keep(j); flash('Password changed'); upOne(); })
        .catch(function (x) { msg.textContent = x.message; go.disabled = false; });
    };
    $('p-forgot').onclick = function () {
      var b = this; b.disabled = true; msg.textContent = '';
      idt('accounts:sendOobCode', { requestType: 'PASSWORD_RESET', email: auth.email || em }).then(function () { msg.className = 'msg ok'; msg.textContent = 'Check ' + (auth.email || em) + ' for a link to set a new one.'; }).catch(function (x) { b.disabled = false; msg.textContent = x.message; });
    };
  }
  function vAddress(thenMail) {
    var a = me.address || {}, f = function (k, ph, ac) { return '<input id="a-' + k + '" placeholder="' + ph + '" autocomplete="' + ac + '" value="' + esc(a[k] || '') + '"/>'; };
    var msg = sub('Address', '<div class="aform">' + f('line1', 'Street address', 'address-line1') + f('line2', 'Apt, suite (optional)', 'address-line2') + '<div class="three">' + f('city', 'City', 'address-level2') + f('state', 'State', 'address-level1') + f('zip', 'ZIP', 'postal-code') + '</div></div><button class="big" id="s-addr">Save</button>' + (a.line1 ? '<button class="link bad del" id="a-rm">Remove address</button>' : ''));
    if (thenMail) msg.textContent = 'Add your address so we know where to send it.'; if (!a.line1) $('a-line1').focus({ preventScroll: true });
    if ($('a-rm')) $('a-rm').onclick = function () { api('DELETE', '/members/' + auth.uid + '/address').then(function () { delete me.address; if (me.mail) return save({ mail: false }); }).then(upOne).catch(function () { msg.textContent = 'Couldn’t remove it. Try again.'; }); };
    $('s-addr').onclick = function () {
      var v = {}, b = this; ['line1', 'line2', 'city', 'state', 'zip'].forEach(function (k) { v[k] = $('a-' + k).value.trim(); });
      if (!v.line1 || !v.city || !v.state || !v.zip) { msg.textContent = 'Add the street, city, state and ZIP.'; return; }
      if (!v.line2) delete v.line2;
      v.line1 = v.line1.slice(0, 120); v.city = v.city.slice(0, 80); v.state = v.state.slice(0, 40); v.zip = v.zip.slice(0, 12); b.disabled = true;
      api('PUT', '/members/' + auth.uid + '/address', v).then(function () { me.address = v; if (thenMail) return save({ mail: true }); }).then(upOne).catch(function () { b.disabled = false; msg.textContent = 'Couldn’t save the address.'; });
    };
  }
  function vMail() {
    var msg = sub('News and mail', '<div class="box"><label class="row sw"><span>Email newsletter</span><input type="checkbox" id="t-news"' + (me.updates ? ' checked' : '') + '/><i></i></label><label class="row sw"><span>Letters and stickers by mail</span><input type="checkbox" id="t-mail"' + (me.mail ? ' checked' : '') + '/><i></i></label></div>');
    $('t-news').onchange = function () { var t = this; save({ updates: t.checked }, msg).catch(function () { t.checked = !t.checked; }); };
    $('t-mail').onchange = function () { var t = this; if (t.checked && !(me.address && me.address.line1)) { t.checked = false; vAddress(true); return; } save({ mail: t.checked }, msg).catch(function () { t.checked = !t.checked; }); };
  }
  function trackUrl(o) {
    var t = encodeURIComponent(o.tracking || ''), c = String(o.carrier || '').toLowerCase();
    if (/ups/.test(c)) return 'https://www.ups.com/track?tracknum=' + t;
    if (/fedex/.test(c)) return 'https://www.fedex.com/fedextrack/?trknbr=' + t;
    return 'https://tools.usps.com/go/TrackConfirmAction?tLabels=' + t;
  }
  function vOrders() {
    var M = $('acct-main');
    M.innerHTML = secH('Orders') + '<div id="olist"><div class="spin" style="margin:30px auto"></div></div>';
    api('GET', '/orders?orderBy=%22uid%22&equalTo=%22' + encodeURIComponent(auth.uid) + '%22').then(function (d) {
      var L = Object.keys(d || {}).map(function (k) { var o = d[k]; o._k = k; return o; }).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
      var box = $('olist'); if (!box) return;
      if (!L.length) { box.innerHTML = '<div class="box"><div class="row"><span class="ri muted">' + I.bag + 'No orders yet</span><a class="sbtn" href="page-shop.html">Shop</a></div></div>'; return; }
      box.innerHTML = L.map(function (o) {
        var G = o.kind === 'gold', ST = G ? GSTEPS : STEPS, si = ST.findIndex(function (x) { return x[0] === o.status; }), cx = o.status === 'cancelled';
        var pic = (String(o.details || '').match(/^Picture: (https:\/\/res\.cloudinary\.com\/dldobufsx\/[^\s"'<>]+)$/m) || [])[1];
        return '<div class="box order' + (G ? ' gold-o' : '') + '">' + (pic ? '<img class="o-pic" alt="Your hoodie" loading="lazy" src="' + esc(pic.replace('/upload/', '/upload/c_limit,w_900,f_webp,q_auto/')) + '"/>' : '') + '<div class="o-top"><div><b>' + (G ? '<i class="o-gdot"></i>' : '') + esc(o.item) + '</b><small>' + esc(day(o.createdAt)) + (o.details ? ' · ' + esc(String(o.details).split('\n').slice(1).filter(function (l) { return !/^(Price|Picture|Design):/.test(l); }).join(' · ')) : '') + '</small></div>' + (G ? '<span class="o-p inc">Included</span>' : o.price != null ? '<span class="o-p">$' + esc(o.price) + '</span>' : '') + '</div>' +
          (cx ? '<div class="o-cx">Cancelled</div>' : '<ol class="steps">' + ST.map(function (x, i) { return '<li class="' + (i < si ? 'done' : i === si ? 'now' : '') + '"><i></i><span>' + x[1] + '</span></li>'; }).join('') + '</ol>') +
          (o.tracking ? '<div class="row"><span>Tracking</span><a href="' + esc(trackUrl(o)) + '" target="_blank" rel="noopener">' + esc((o.carrier ? o.carrier + ' ' : '') + o.tracking) + ' ↗</a></div>' : '') +
          (o.note ? '<div class="o-note">' + esc(o.note) + '</div>' : '') + '</div>';
      }).join('') + '<p class="fine">Updates show here as your order moves.</p>';
    }).catch(function () { var box = $('olist'); if (box) box.innerHTML = '<div class="box"><div class="row"><span class="ri muted">' + I.bag + 'Orders couldn’t load</span></div></div>'; });
  }
  function postLink(pid, cid) { var c = cid ? '/c/' + cid : ''; return /^s_/.test(pid) ? '#photo/' + pid + c : /^p_/.test(pid) ? '#words/' + pid + c : /^t_/.test(pid) ? '#forum/' + pid.slice(2) + c : '#all'; }
  /* activity, Instagram-ish: grouped by day, the same kind of thing on the same post folds into one row,
     faces on the left, the post on the right */
  var CONTENT = null;
  function contentAll() {
    if (CONTENT) return CONTENT;
    CONTENT = Promise.all(['sightings', 'archive'].map(function (sec) { return api('GET', '/content/' + sec, undefined, true).catch(function () { return {}; }); }))
      .then(function (r) { var m = {}; ['s', 'p'].forEach(function (t, i) { var C = r[i] || {}; Object.keys(C).forEach(function (k) { var e = C[k]; if (e) m[t + '_' + (e.id || k)] = m[t + '_' + k] = e; }); }); return m; });
    return CONTENT;
  }
  function dayBucket(iso) {
    var d = new Date(iso), n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(), t = d.getTime();
    if (t >= a) return 'Today'; if (t >= a - 6 * 864e5) return 'This week'; return 'Earlier';
  }
  function stripMe(t) { var u = me && me.username ? me.username.replace(/\./g, '\\.') : 'thereiam'; return String(t || '').replace(new RegExp('^(\\s*@(' + u + '|thereiam)\\b[\\s,]*)+', 'i'), '').trim() || String(t || ''); }
  function vActivity() {
    var M = $('acct-main');
    M.innerHTML = '<div id="alist"><div class="spin" style="margin:30px auto"></div></div>';
    Promise.all([api('GET', '/notifs/' + auth.uid + '?orderBy=%22at%22&limitToLast=120'), contentAll().catch(function () { return {}; })]).then(function (res) {
      var d = res[0], C = res[1] || {};
      var L = Object.keys(d || {}).map(function (k) { var n = d[k]; n._k = k; return n; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
      var box = $('alist'); if (!box) return;
      if (!L.length) { box.innerHTML = '<div class="empty-act"><img src="logo2.png" alt=""/><b>Nothing yet</b><span>Mentions, replies, comments and smiles on your posts show up here.</span></div>'; return; }
      return profiles(L.map(function (n) { return n.from; }).filter(Boolean)).then(function () {
        // one line per thing that happened to a post: who, what, when. New ones sit on top
        var groups = [], idx = {}, RANK = { 'New': 0, 'Today': 1, 'This week': 2, 'Earlier': 3 };
        L.forEach(function (n) {
          var day = n.read ? dayBucket(n.at) : 'New', k = day + '|' + n.type + '|' + n.post + (n.type === 'like' && n.cid ? '|' + n.cid : ''), x = idx[k];
          if (!x) { x = idx[k] = { day: day, type: n.type, post: n.post, items: [], people: [] }; groups.push(x); }
          x.items.push(n); if (n.from && x.people.indexOf(n.from) < 0) x.people.push(n.from);
        });
        groups.sort(function (a, b) { return RANK[a.day] - RANK[b.day]; });
        var nm = function (u) { var P = PROF[u] || {}, h = shown(P.username || 'member', !!P.badge); return '<b class="an" data-pu="' + esc(u) + '">' + (h === 'THEREIAM' ? '<span class="tia">THEREIAM</span>' : esc(h)) + gm(P) + '</b>'; };
        var VERB = { mention: 'mentioned you', reply: 'replied', comment: 'commented' };
        var html = '', day = '';
        groups.forEach(function (g, gi) {
          if (g.day !== day) { day = g.day; html += '<div class="ad-h">' + esc(day) + '</div>'; }
          var n = g.items[0], e = C[g.post] || {}, isP = /^s_/.test(g.post), many = g.items.length;
          var th = isP && (e.url || n.thumb) ? (e.url ? e.url.replace('/upload/', '/upload/c_fill,w_120,h_120,f_webp,q_auto/') : n.thumb) : '';
          var right = th ? '<span class="ath" style="background-image:url(\'' + esc(th).replace(/'/g, '%27') + '\')"></span>' : '';
          var face, line, sub;
          if (g.type === 'like') {
            var fresh = g.items.reduce(function (s0, x) { return s0 + (x.fresh || 1); }, 0);
            face = '<span class="ad-sm">' + SMILEY + '</span>';
            line = '<b>' + fresh + (fresh === 1 ? ' smile' : ' smiles') + '</b>'; sub = esc((isP ? e.caption || e.city : n.cid ? '' : e.title) || n.title || 'Your post');
          } else {
            var ppl = g.people, P0 = PROF[ppl[0]] || {}, h0 = shown(P0.username || n.fromName || 'member', !!P0.badge);
            face = ppl.length > 1 ? '<span class="ad-gav">' + ppl.slice(0, 2).map(function (u) { var P = PROF[u] || {}; return cav(shown(P.username || 'm', !!P.badge), P.photo); }).join('') + '</span>' : '<button class="ad-face" data-pu="' + esc(ppl[0] || '') + '">' + cav(h0, P0.photo) + '</button>';
            line = (ppl.length < 2 ? nm(ppl[0]) : ppl.length === 2 ? nm(ppl[0]) + ' and ' + nm(ppl[1]) : nm(ppl[0]) + ' and ' + (ppl.length - 1) + ' others') + ' ' + (VERB[g.type] || 'mentioned you') + (ppl.length < 2 && many > 1 ? ' ' + many + ' times' : '');
            sub = mentions(stripMe(n.text));
          }
          html += '<a class="arow' + (g.day === 'New' ? ' new' : '') + '" href="' + postLink(g.post, n.cid) + '" data-g="' + gi + '">' + face +
            '<span class="atx"><span class="a1">' + line + ' <time>' + esc(ago(n.at)) + '</time></span><span class="a2">' + sub + '</span></span>' + right + '</a>';
        });
        box.innerHTML = '<div class="act2">' + html + '</div>';
        box.querySelectorAll('[data-pu]').forEach(function (el) { el.addEventListener('click', function (ev) { if (!el.dataset.pu) return; ev.preventDefault(); ev.stopPropagation(); profileCard(el.dataset.pu); }); });
        box.querySelectorAll('.arow').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); var h = a.getAttribute('href'); history.pushState(null, '', location.pathname + h); if (window.IPS) IPS.show(h.slice(1)); if (h === '#all') window.scrollTo(0, 0); }; });
        var unread = L.filter(function (n) { return !n.read; }); if (!unread.length) return;
        var patch = {}; unread.forEach(function (n) { patch[n._k + '/read'] = true; });
        return api('PATCH', '/notifs/' + auth.uid, patch).then(refreshCounts);
      });
    }).catch(function () { var box = $('alist'); if (box) box.innerHTML = '<div class="box"><div class="row"><span class="ri muted">Activity couldn’t load</span></div></div>'; });
  }
  /* Gold: what it is, what you get, and the way in */
  var SHOPSET = null;
  function shopSettings() { if (!SHOPSET) SHOPSET = api('GET', '/content/shopSettings', undefined, true).catch(function () { return {}; }).then(function (x) { return x || {}; }); return SHOPSET; }
  // each perk stays one plain line until it's opened, then shows what it would look like with your name on it
  function goldPerks() {
    var u = me.username || (me.name || '').split(' ')[0] || 'you', brand = auth.email === ADMIN, who = nameH(u, brand), full = esc(me.name && !brand ? me.name : u), a = me.address || {}, av = cav(shown(u, brand), me.photo), city = [a.city, a.state].filter(Boolean).map(esc).join(', ');
    return [
      ['Monthly packages', 'A special one sent to you every month. Stickers, a mini canvas, codes.', '<div class="x-box"><i class="x-tape"></i><div class="x-lab"><span class="tia">THEREIAM</span><small>To</small><b>' + (brand ? who : full) + '</b>' + (city ? '<em>' + city + '</em>' : '') + '<i class="x-sm"></i></div></div>'],
      ['Private chat rooms', 'More ways to talk in private, one on one or with a group.', '<div class="x-chat"><p><i class="x-sm"></i><span>You pulling up Saturday?</span></p><p class="me"><span>On my way.</span>' + av + '</p></div>'],
      ['Event passes', 'Your way into our events.', '<div class="x-pass"><div><span class="tia">THEREIAM</span><b>' + who + '</b><small>Gold pass</small></div><i class="x-sm"></i></div>'],
      ['Gold by your name', 'It shows you support <span class="tia">THEREIAM</span>. You support all of us.', '<div class="x-name">' + av + '<b>' + who + gm({ paid: true }) + '</b></div>']
    ];
  }
  /* cancel: one tap to ask, one to confirm. The server ends the subscription with Stripe */
  function goldApi(what) { return token().then(function (t) { return fetch('/api/gold', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ do: what }) }); }).then(function (r) { if (!r.ok) throw new Error('failed'); return r.json(); }); }
  function goldCancel() {
    var x = $('g-x'); if (!x) return;
    var day = function (s) { return new Date(s).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); };
    var ask = function () {
      x.innerHTML = '<div class="g-ask"><b>Cancel Gold?</b><div><button id="g-no">Keep it</button><button id="g-yes">Cancel Gold</button></div></div>';
      $('g-no').onclick = idle; $('g-yes').onclick = function () { run('cancel', this); };
    };
    var idle = function () { x.innerHTML = '<button class="link del" id="g-cancel">Cancel Gold</button>'; $('g-cancel').onclick = ask; };
    var done = function (r) {
      if (r.portal) { location.href = r.portal; return; }
      if (r.off) { me.monthly = false; syncProfile(); flash('Gold is off'); vGold(); return; }
      if (r.asked) { x.innerHTML = '<p class="g-f">Your cancellation is in. We’ll email you when it’s done.</p>'; return; }
      if (r.ends) { x.innerHTML = '<p class="g-f">Gold ends ' + day(r.ends) + '. It’s yours until then.</p><button class="link del" id="g-keep">Keep Gold</button>'; $('g-keep').onclick = function () { run('keep', this); }; return; }
      idle();
    };
    var run = function (what, b) { b.disabled = true; goldApi(what).then(done).catch(function () { b.disabled = false; flash('Couldn’t do that. Try again.'); }); };
    idle(); goldApi('status').then(function (r) { if (x.isConnected && x.querySelector('#g-cancel') && (r.ends || r.asked)) done(r); }).catch(function () {});
  }
  function vGold() {
    sub('', '<div class="spin" style="margin:120px auto"></div>');
    shopSettings().then(function (st) {
      if (!SUBON) return;
      var gold = me.monthly === true, mem = owns(), live = !!(st.checkoutLive && st.goldLink), act;
      if (gold) act = '<button class="big" id="g-pk">Your packages</button>' + '<div id="g-x"><button class="link del" id="g-cancel">Cancel Gold</button></div>';
      else if (!mem) act = '<a class="big" href="page-shop.html">Get a hoodie first</a><p class="g-f">Gold opens up once the tag in your hoodie is registered.</p>';
      else if (live) act = '<a class="big" id="g-up" href="' + esc(st.goldLink + (st.goldLink.indexOf('?') < 0 ? '?' : '&') + 'client_reference_id=' + encodeURIComponent(auth.uid) + '&prefilled_email=' + encodeURIComponent(me.email || auth.email || '')) + '">Go Gold</a><p class="g-f">$5 a month. Cancel any time.</p>';
      else if (me.care === 'requested') act = '<div class="g-on">You’re on the list.</div><p class="g-f">You’ll be first to know when it opens.</p>';
      else act = '<button class="big" id="g-list">Save me a spot</button><p class="g-f">Opening soon. $5 a month, cancel any time.</p>';
      var M = sub('', '<div class="gold2"><div class="g-t"><img src="gold-tag.webp?v=1" alt="A gold THEREIAM hang tag" width="502" height="1516"/></div><div class="g-c"><p class="g-s">' +
        (gold ? 'You’re Gold.</p><p class="g-s2">Your support keeps <span class="tia">THEREIAM</span> running. Look out for your monthly specialty package.' : '$5 a month goes back into the community. It helps fund our events and giveaways.') + '</p><div class="g-l">' +
        goldPerks().map(function (p, i) { return '<div class="g-p"><button aria-expanded="false" aria-controls="gp' + i + '"><b>' + p[0] + '</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path class="v" d="M12 5v14"/></svg></button><div class="g-o" id="gp' + i + '"><div><p>' + p[1] + '</p>' + p[2] + '</div></div></div>'; }).join('') + '</div>' + act + '</div></div>');
      app.querySelectorAll('.g-p > button').forEach(function (b) { b.onclick = function () { var on = b.getAttribute('aria-expanded') !== 'true'; app.querySelectorAll('.g-p > button').forEach(function (x) { x.setAttribute('aria-expanded', x === b && on); x.parentNode.classList.toggle('on', x === b && on); }); }; });
      var pk = $('g-pk'); if (pk) pk.onclick = function () { tab = 'orders'; home(); };
      if (gold) goldCancel();
      var gl = $('g-list'); if (gl) gl.onclick = function () { gl.disabled = true; save({ care: 'requested' }, M).then(vGold).catch(function () { gl.disabled = false; }); };
      if (/[?&]gold=done/.test(location.search)) M.textContent = gold ? 'Welcome to Gold.' : 'Payment received. Gold turns on in a minute.';
    });
  }
  var SUBST = { new: 'In review', seen: 'In review', published: 'In the archive', archived: 'Not this time' };
  function vSubs() {
    var M = $('acct-main');
    M.innerHTML = secH('Submissions', 'Submit work', 'e-sub') + '<div id="slist"><div class="spin" style="margin:30px auto"></div></div>';
    $('e-sub').onclick = function () { if (window.trOpenSubmit) trOpenSubmit(); else if (window.openSubmit) openSubmit(); };
    var q1 = api('GET', '/submissions?orderBy=%22uid%22&equalTo=%22' + encodeURIComponent(auth.uid) + '%22').catch(function () { return {}; });
    var q2 = me.username ? api('GET', '/submissions?orderBy=%22username%22&equalTo=%22' + encodeURIComponent(me.username) + '%22').catch(function () { return {}; }) : Promise.resolve({});
    Promise.all([q1, q2]).then(function (r) {
      var all = Object.assign({}, r[1] || {}, r[0] || {});
      var L = Object.keys(all).map(function (k) { var x = all[k]; x._k = k; return x; }).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
      var box = $('slist'); if (!box) return;
      if (!L.length) { box.innerHTML = '<div class="box"><div class="empty-act"><img src="logo2.png" alt=""/><b>Nothing submitted yet</b><span>Share your photos, words or music with In Plain Sight.</span></div></div>'; return; }
      box.innerHTML = '<div class="box">' + L.map(function (x) {
        var f = (x.files || [])[0] || {}, th = f.url ? f.url.replace('/upload/', '/upload/c_fill,w_120,h_120,f_webp,q_auto/') : f.data || '';
        var st = x.status === 'published' ? 'pub' : x.status === 'archived' ? 'arc' : 'rev';
        return '<div class="srow">' + (th ? '<span class="sth" style="background-image:url(\'' + esc(th).replace(/'/g, '%27') + '\')"></span>' : '<span class="sth fb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h9"/></svg></span>') +
          '<span class="stx"><b>' + esc(x.title || (x.text || x.note || '').split('\n')[0] || 'Untitled') + '</b><small>' + esc(x.category || '') + ' · ' + esc(day(x.createdAt)) + '</small></span>' +
          '<span class="sst ' + st + '">' + (SUBST[x.status] || 'In review') + '</span></div>';
      }).join('') + '</div>';
    });
  }
  function vCommunity() {
    var M = $('acct-main'), codes = me && me.hoodies ? Object.keys(me.hoodies) : [];
    if (!owns()) { M.innerHTML = secH('Members') + '<div class="box"><div class="row"><span class="ri muted">' + I.user + 'Votes and giveaways are for members<small style="display:block;margin-top:3px">Scan the tag inside your THEREIAM hoodie to unlock</small></span><a class="sbtn dark" href="page-shop.html">Shop</a></div></div>'; return; }
    var h = '';
    if (codes.length) h += secH('Your hoodies') + '<div id="hoodies" class="tags"><div class="spin" style="margin:20px auto"></div></div>';
    h += secH('Votes') + '<div class="box pad"><div id="polls"><div class="spin" style="margin:20px auto"></div></div></div>';
    h += secH('Giveaways') + '<div class="box pad"><div id="gws"><div class="spin" style="margin:20px auto"></div></div></div>';
    M.innerHTML = h;
    if (codes.length) Promise.all(codes.map(function (c) { return api('GET', '/hoodies/' + encodeURIComponent(c)).catch(function () { return null; }).then(function (d) { return d && { c: c, d: d }; }); }))
      .then(function (list) { list = list.filter(Boolean).sort(function (a, b) { return (a.d.no || 0) - (b.d.no || 0); }); var hb = $('hoodies'); if (hb) hb.innerHTML = list.map(function (x) { return tagHTML(x.d, x.c, x.d.claimedAt); }).join(''); });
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
  function loadCommunity() {
    Promise.all([api('GET', '/polls').catch(function () { return {}; }), api('GET', '/giveaways').catch(function () { return {}; })]).then(function (r) {
      polls = r[0] || {}; gws = r[1] || {};
      var ids = Object.keys(polls).filter(function (k) { return polls[k] && polls[k].visible !== false; });
      return Promise.all(ids.map(function (k) { return api('GET', '/votes/' + k).catch(function () { return {}; }).then(function (v) { votes[k] = v || {}; }); }));
    }).then(paintPolls).then(paintGws).then(function () { seenGws(Object.keys(gws || {})); refreshCounts(); });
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
        api('PUT', '/votes/' + k + '/' + auth.uid, o).then(function () { votes[k] = votes[k] || {}; votes[k][auth.uid] = o; refreshCounts(); }).catch(function () { alertBox('Couldn’t save your vote. Try again.'); }).then(paintPolls);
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
    syncProfile(); refreshCounts();
    try { if (localStorage.getItem('ips_submit_resume')) { localStorage.removeItem('ips_submit_resume'); if (window.trOpenSubmit) setTimeout(trOpenSubmit, 700); } } catch (e) {}
    if (!code) return vHome();
    return api('GET', '/hoodies/' + encodeURIComponent(code), undefined, true).then(function (h) {
      hoodie = h;
      if (!h || !h.no) { code = ''; history.replaceState(null, '', cleanUrl); return vNotFound(); }
      if (h.claimedBy && h.claimedBy !== auth.uid) return vTaken();
      var mine = h.claimedBy === auth.uid;
      var claim = mine ? Promise.resolve() : api('PATCH', '/hoodies/' + encodeURIComponent(code), { claimedBy: auth.uid, claimedAt: now() });
      return claim.then(function () { return api('PUT', '/members/' + auth.uid + '/hoodies/' + encodeURIComponent(code), true); })
        .then(function () { me.hoodies = me.hoodies || {}; me.hoodies[code] = true; syncProfile(); var no = h.no; code = ''; history.replaceState(null, '', cleanUrl); vHome(mine ? null : { no: no }); });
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
    fromBanner();
    if (/orders/.test(location.hash)) tab = 'orders';
    if (/activity/.test(location.hash)) tab = 'activity';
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
  var TONES = ['#8a6a3b', '#5f6b52', '#6b5a7a', '#7a4f45', '#476a72', '#7d6a4a', '#55606e', '#8b5d3c'];
  function cav(name, photo) {
    var n = String(name || '?'), h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0;
    return '<span class="ipc-av' + (photo ? ' ph' : '') + '"' + (photo ? '' : ' style="--tone:' + TONES[Math.abs(h) % TONES.length] + '"') + '>' +
      (photo ? '<img src="' + esc(avURL(photo, 64)) + '" alt=""/>' : esc(n.charAt(0).toUpperCase())) + '</span>';
  }
  function keyOf(id) { return String(id).replace(/[.#$\[\]\/]/g, '_').slice(0, 80); }
  /* public profiles: @username and photo, so comments never show a real name and old comments pick up new photos */
  var PROF = {}, ADMIN = 'martrell@thereiam.info', FOCUS = null;
  function profiles(uids) {
    var need = uids.filter(function (u, i) { return u && uids.indexOf(u) === i && !(u in PROF); });
    return Promise.all(need.map(function (u) { return api('GET', '/profiles/' + u, undefined, true).then(function (p) { PROF[u] = p || null; }).catch(function () { PROF[u] = null; }); }));
  }
  /* type @ and pick someone, like Instagram */
  var ALLP = null;
  function allProfiles() {
    if (ALLP) return ALLP;
    ALLP = api('GET', '/profiles', undefined, true).then(function (d) {
      d = d || {}; Object.keys(d).forEach(function (u) { if (!(u in PROF)) PROF[u] = d[u]; });
      return Object.keys(d).filter(function (u) { return d[u] && d[u].username; }).map(function (u) { return { uid: u, h: d[u].username, photo: d[u].photo, badge: d[u].badge }; });
    }).catch(function () { ALLP = null; return []; });
    return ALLP;
  }
  function emo(ta, before) { if (window.IPSEmoji) IPSEmoji.add(ta, before); }
  function mentionPicker(ta, host) {
    var box = document.createElement('div'); box.className = 'ipc-ment'; box.hidden = true; box.setAttribute('role', 'listbox');
    host.appendChild(box);
    var items = [], sel = 0, tok = null;
    function token() {
      var v = ta.value.slice(0, ta.selectionStart || 0), m = /(^|\s)@([a-z0-9_.]{0,20})$/i.exec(v);
      return m ? { q: m[2].toLowerCase(), at: v.length - m[2].length - 1 } : null;
    }
    function close() { box.hidden = true; items = []; tok = null; }
    function draw() {
      box.innerHTML = items.map(function (p, i) { return '<button type="button" role="option" class="' + (i === sel ? 'on' : '') + '" data-i="' + i + '">' + cav(p.h, p.photo) + '<b>' + nameH(p.h, !!p.badge) + '</b>' + (p.badge ? '<span class="ipc-badge">' + esc(p.badge) + '</span>' : '') + '</button>'; }).join('');
      box.hidden = !items.length;
    }
    function choose(i) {
      var p = items[i]; if (!p || !tok) return;
      var v = ta.value, end = ta.selectionStart || v.length, ins = '@' + p.h + ' ';
      ta.value = v.slice(0, tok.at) + ins + v.slice(end); var c = tok.at + ins.length;
      ta.focus(); ta.setSelectionRange(c, c); close(); ta.oninput();
    }
    box.addEventListener('mousedown', function (e) { e.preventDefault(); });
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) choose(+b.dataset.i); });
    ta._pick = function () {
      tok = token(); if (!tok) return close();
      var t = tok;
      allProfiles().then(function (L) {
        if (tok !== t) return;
        var me0 = auth && auth.uid, q = t.q;
        var a = L.filter(function (p) { return p.uid !== me0 && p.h.indexOf(q) === 0; }), b = L.filter(function (p) { return p.uid !== me0 && p.h.indexOf(q) > 0; });
        items = a.concat(b).slice(0, 6); sel = 0; draw();
      });
    };
    ta.addEventListener('blur', function () { setTimeout(close, 150); });
    ta.addEventListener('click', function () { ta._pick(); });
    return { key: function (e) {
      if (box.hidden || !items.length) return false;
      if (e.key === 'ArrowDown') { sel = (sel + 1) % items.length; draw(); e.preventDefault(); return true; }
      if (e.key === 'ArrowUp') { sel = (sel - 1 + items.length) % items.length; draw(); e.preventDefault(); return true; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(sel); return true; }
      if (e.key === 'Escape') { close(); e.preventDefault(); e.stopPropagation(); return true; }
      return false;
    } };
  }
  function handle(c) { var p = PROF[c.uid]; return p && p.username ? p.username : String(c.name || 'member').split(' ')[0].toLowerCase(); }
  // usernames are lowercase like Instagram; the brand account alone shows in caps
  function shown(h, isBrand) { return isBrand && h === 'thereiam' ? 'THEREIAM' : h; }
  /* the brand account always shows in the THEREIAM font */
  /* someone's public card: picture, @name, and the hoodies registered to them */
  var WORKS = null;
  function works() {
    if (WORKS) return WORKS;
    WORKS = Promise.all(['sightings', 'archive'].map(function (sec) { return api('GET', '/content/' + sec, undefined, true).catch(function () { return {}; }); }))
      .then(function (r) { var out = []; ['s', 'p'].forEach(function (t, i) { var C = r[i] || {}; Object.keys(C).forEach(function (k) { var e = C[k]; if (e && e.by && e.published !== false) out.push({ id: t + '_' + (e.id || k), t: t, e: e }); }); }); return out; });
    return WORKS;
  }
  function monthYr(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); }
  function profileCard(uid) { if (uid && window.IPSProfile) IPSProfile.open(uid); }
  /* Gold: our smiley on a gold seal, right after the name */
  function gm(P) { return P && P.paid ? '<i class="gm" role="img" aria-label="Gold"></i>' : ''; }
  function nameH(h, isBrand) { var v = shown(h, isBrand); return v === 'THEREIAM' ? '<span class="tia">THEREIAM</span>' : esc(v); }
  function mentions(t) { return esc(t).replace(/(^|\s)@([a-z0-9_.]{2,20})/gi, function (m, a, h) { return a + (h.toLowerCase() === 'thereiam' ? '<em class="ipc-at"><span class="tia">THEREIAM</span></em>' : '<em class="ipc-at">@' + h + '</em>'); }); }
  function syncProfile() {
    if (!auth || !me) return Promise.resolve();
    var p = {}; if (me.username) p.username = me.username; if (me.photo) p.photo = me.photo; if (auth.email === ADMIN) p.badge = 'THEREIAM';
    if (me.hoodies && Object.keys(me.hoodies).length) p.hoodies = me.hoodies;
    if (me.joined) p.since = me.joined; p.paid = me.monthly === true;
    if (!Object.keys(p).length) return Promise.resolve();
    return api('PATCH', '/profiles/' + auth.uid, p).then(function () { PROF[auth.uid] = Object.assign({}, PROF[auth.uid] || {}, p); }).catch(function () {});
  }
  function setUsername(n) {
    n = String(n || '').trim().replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9_.]{3,20}$/.test(n)) return Promise.reject(new Error('Usernames are 3–20 letters, numbers, dots or underscores.'));
    if (/^the\.?re\.?i\.?am|^inplainsight/.test(n) && auth.email !== ADMIN) return Promise.reject(new Error('That username is reserved.'));
    if (n === me.username) return Promise.resolve();
    var old = me.username;
    return api('GET', '/usernames/' + n, undefined, true).then(function (u) {
      if (u && u !== auth.uid) throw new Error('@' + n + ' is taken.');
      return api('PUT', '/usernames/' + n, auth.uid);
    }).then(function () { return api('PATCH', '/members/' + auth.uid, { username: n }); })
      .then(function () { me.username = n; return syncProfile(); })
      .then(function () { if (old && old !== n) return api('DELETE', '/usernames/' + old).catch(function () {}); });
  }
  /* activity: tell people when they're mentioned or replied to */
  function notifyAll(c, cid, key, replyUid, replyH, ctx) {
    var names = [], m, re = /(^|\s)@([a-z0-9_.]{3,20})/gi;
    while ((m = re.exec(c.text))) { var n = m[2].toLowerCase(); if (names.indexOf(n) < 0) names.push(n); }
    var sent = {};
    var send = function (uid, type) {
      if (!uid || uid === auth.uid || sent[uid]) return Promise.resolve(); sent[uid] = 1;
      var n = { from: auth.uid, fromName: me.username || '', type: type, post: key, text: String(c.text).slice(0, 140), at: c.at, read: false };
      if (cid) n.cid = cid; if (ctx && ctx.title) n.title = String(ctx.title).slice(0, 120); if (ctx && ctx.thumb) n.thumb = String(ctx.thumb).slice(0, 300);
      return api('POST', '/notifs/' + uid, n).then(function (r) { if (r && r.name) ping({ kind: 'notif', to: uid, nid: r.name }); }).catch(function () {});
    };
    var p = send(replyUid, 'reply');
    names.forEach(function (n) { p = p.then(function () { return api('GET', '/usernames/' + n, undefined, true).then(function (u) { return send(u, 'mention'); }).catch(function () {}); }); });
    return p;
  }
  /* opening a post's comments (from a banner or by hand) counts as seeing what happened there */
  function seenPost(key) {
    if (!auth) return;
    api('GET', '/notifs/' + auth.uid + '?orderBy=%22read%22&equalTo=false').then(function (d) {
      var patch = {}, n = 0; Object.keys(d || {}).forEach(function (k) { if (d[k] && d[k].post === key) { patch[k + '/read'] = true; n++; } });
      if (n) return api('PATCH', '/notifs/' + auth.uid, patch).then(refreshCounts);
    }).catch(function () {});
  }
  /* a tapped banner says which notice it was (?rn=) and which tab it belongs to (?tab=) */
  var PENDROOM = null, GOLDNEXT = false;
  function fromBanner() {
    var q = new URLSearchParams(location.search), rn = q.get('rn'), t = q.get('tab'), rm = q.get('room');
    if (rm && rm.length < 200) PENDROOM = rm;
    if (!rn && !t && !rm) return;
    q.delete('room');
    if (t === 'gold') { tab = 'profile'; GOLDNEXT = true; }
    else if (t && /^(orders|submissions|community|activity)$/.test(t)) tab = t;
    q.delete('rn'); q.delete('tab'); var qs = q.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    readNotice(rn);
  }
  function readNotice(rn) {
    if (rn && /^[-\w]{1,40}$/.test(rn)) { auth = auth || load(AUTH); if (auth) token().then(function () { return api('PATCH', '/notifs/' + auth.uid + '/' + rn, { read: true }); }).then(refreshCounts).catch(function () {}); }
  }
  function unreadCount() {
    if (!auth) return Promise.resolve(0);
    return api('GET', '/notifs/' + auth.uid + '?orderBy=%22read%22&equalTo=false').then(function (d) { return Object.keys(d || {}).length; }).catch(function () { return 0; });
  }
  /* little gold counts on each tab: unread mentions, orders not shipped yet,
     submissions still in review, and votes or giveaways you haven't seen */
  var GWSEEN = 'ips_gw_seen';
  function seenGws(ids) { var s0 = {}; try { s0 = JSON.parse(localStorage.getItem(GWSEEN) || '{}'); } catch (e) {} ids.forEach(function (k) { s0[k] = 1; }); try { localStorage.setItem(GWSEEN, JSON.stringify(s0)); } catch (e) {} }
  function counts() {
    if (!auth) return Promise.resolve({});
    var uid = encodeURIComponent(auth.uid), z = function () { return {}; };
    return ensureMe().then(function (m) {
      var subs = [api('GET', '/submissions?orderBy=%22uid%22&equalTo=%22' + uid + '%22').catch(z)];
      if (m && m.username) subs.push(api('GET', '/submissions?orderBy=%22username%22&equalTo=%22' + encodeURIComponent(m.username) + '%22').catch(z));
      var comm = !owns() ? Promise.resolve(0) : Promise.all([api('GET', '/polls').catch(z), api('GET', '/giveaways').catch(z)]).then(function (r) {
        var P = r[0] || {}, G = r[1] || {}, seen = {}; try { seen = JSON.parse(localStorage.getItem(GWSEEN) || '{}'); } catch (e) {}
        var g = Object.keys(G).filter(function (k) { return G[k] && G[k].visible !== false && !seen[k]; }).length;
        var open = Object.keys(P).filter(function (k) { return P[k] && P[k].visible !== false && P[k].open; });
        return Promise.all(open.map(function (k) { return api('GET', '/votes/' + k + '/' + uid).then(function (v) { return v ? 0 : 1; }).catch(function () { return 0; }); }))
          .then(function (a) { return g + a.reduce(function (x, y) { return x + y; }, 0); });
      });
      return Promise.all([
        unreadCount(),
        api('GET', '/orders?orderBy=%22uid%22&equalTo=%22' + uid + '%22').catch(z).then(function (d) { d = d || {}; return Object.keys(d).filter(function (k) { return d[k] && ['delivered', 'cancelled'].indexOf(d[k].status) < 0; }).length; }),
        Promise.all(subs).then(function (r) { var all = Object.assign({}, r[1] || {}, r[0] || {}); return Object.keys(all).filter(function (k) { var st = all[k] && all[k].status; return st !== 'published' && st !== 'archived'; }).length; }),
        comm,
        api('GET', '/myrooms/' + uid).catch(z).then(function (d) { d = d || {}; return Object.keys(d).filter(function (k) { var x = d[k]; return x && x.at && (!x.seen || String(x.seen) < String(x.at)); }).length; })
      ]);
    }).then(function (r) { return { activity: r[0] || 0, orders: r[1] || 0, submissions: r[2] || 0, community: r[3] || 0, rooms: r[4] || 0 }; });
  }
  function refreshCounts() { return counts().then(function (c) { if (me && auth && window.IPSNav) IPSNav.mini({ username: me.username || '', photo: me.photo ? avURL(me.photo, 64) : '' }); paintCounts(c); }).catch(function () {}); }
  function paintCounts(c) {
    c = c || {};
    ['activity', 'orders', 'submissions', 'community'].forEach(function (k) { var t = app && app.querySelector('.acct-nav [data-t=' + k + ']'); if (t) t.setAttribute('data-n', c[k] ? (c[k] > 9 ? '9+' : c[k]) : ''); });
    paintDot((c.activity || 0) + (c.orders || 0) + (c.submissions || 0) + (c.community || 0) + (c.rooms || 0), true);
    appBadge((c.activity || 0) + (c.orders || 0) + (c.rooms || 0));
  }
  function paintDot(n, all) {
    if (!all) { refreshCounts(); return; }
    if (window.IPSNav) IPSNav.count(n);
  }
  /* iOS starts its own text loupe on a long press unless the whole page is unselectable,
     so while comments or the photo viewer are up, nothing outside a text box can be selected */
  function noSel(on) {
    document.documentElement.classList.toggle('ips-nosel', !!on);
    if (on && !noSel.w) { noSel.w = 1; document.addEventListener('selectionchange', function () {
      if (!document.documentElement.classList.contains('ips-nosel')) return;
      var a = document.activeElement; if (a && /^(TEXTAREA|INPUT)$/.test(a.tagName)) return;
      var sel = getSelection(); if (sel && sel.rangeCount && !sel.isCollapsed) sel.removeAllRanges();
    }); }
  }
  function pressable(el, fn) {
    var t = null, dim = null, sx = 0, sy = 0;
    el.addEventListener('contextmenu', function (e) {
      if (e.target.closest('textarea, .ipc-edit')) return;
      e.preventDefault(); fn(e.clientX, e.clientY, !!t || e.pointerType === 'touch' || matchMedia('(hover: none)').matches);
    });
    el.addEventListener('touchstart', function (e) {
      if (e.target.closest('textarea, .ipc-edit, .ipc-c .ipc-c')) return;
      var p = e.touches[0]; sx = p.clientX; sy = p.clientY; clearTimeout(t);
      clearTimeout(dim); dim = setTimeout(function () { el.classList.add('ipc-hold'); }, 180);   // a quick tap never dims
      t = setTimeout(function () { t = null; el.classList.remove('ipc-hold'); if (navigator.vibrate) navigator.vibrate(12); el._held = Date.now(); fn(sx, sy, true); }, 500);
    }, { passive: true });
    var stop = function () { clearTimeout(t); clearTimeout(dim); t = null; el.classList.remove('ipc-hold'); };
    el.addEventListener('touchmove', function (e) { var p = e.touches[0]; if (Math.abs(p.clientX - sx) > 8 || Math.abs(p.clientY - sy) > 8) stop(); }, { passive: true });
    el.addEventListener('touchend', function (e) { stop(); if (el._held && Date.now() - el._held < 700) e.preventDefault(); });
    el.addEventListener('touchcancel', stop);
    el.addEventListener('selectstart', function (e) { if (!e.target.closest || !e.target.closest('textarea, .ipc-edit')) e.preventDefault(); });
    el.addEventListener('click', function (e) { if (el._held && Date.now() - el._held < 700) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  function openMenu(items, x, y, touch, el) {
    var old = document.querySelector('.ipc-menu-wrap'); if (old) old.remove();
    var w = document.createElement('div'); w.className = 'ipc-menu-wrap' + (touch ? ' sheet' : '');
    w.innerHTML = '<div class="ipc-menu" role="menu">' + items.map(function (it, i) { return '<button role="menuitem" data-i="' + i + '"' + (it[2] ? ' class="' + it[2] + '"' : '') + '>' + esc(it[0]) + '</button>'; }).join('') + (touch ? '<button class="cancel">Cancel</button>' : '') + '</div>';
    document.body.appendChild(w);
    if (el) el.classList.add('ipc-sel');
    var m = w.querySelector('.ipc-menu');
    if (!touch) { var r = m.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px'; }
    requestAnimationFrame(function () { w.classList.add('on'); });
    var close = function () { if (el) el.classList.remove('ipc-sel'); w.classList.remove('on'); document.removeEventListener('keydown', key); setTimeout(function () { w.remove(); }, 180); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    w.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && b.dataset.i != null) { close(); items[+b.dataset.i][1](); } else if (b || e.target === w) close(); });
    w.addEventListener('contextmenu', function (e) { e.preventDefault(); close(); });
  }
  /* reporting a comment or a room message: pick a reason, it lands in the admin page */
  var REASONS = ['Spam', 'Harassment or bullying', 'Hate', 'Sharing personal info', 'Something else'];
  function report(o, touch) {
    if (!auth) { goMember(); return; }
    openMenu(REASONS.map(function (why) { return [why, function () {
      ensureMe().then(function (m) {
        var P = PROF[o.author] || {}, rep = { by: auth.uid, byName: (m && m.username) || '', kind: o.kind, post: o.post, author: o.author || '', authorName: P.username || '', text: String(o.text || '').slice(0, 500), reason: why, at: now(), status: 'open' };
        if (o.cid) rep.cid = o.cid; if (o.rid) rep.rid = o.rid; if (o.mid) rep.mid = o.mid;
        return api('POST', '/reports', rep);
      }).then(function (r) { if (r && r.name) ping({ kind: 'report', id: r.name }); flash('Reported. Thanks for looking out.'); })
        .catch(function () { flash('Couldn’t send the report. Try again.'); });
    }]; }), innerWidth / 2 - 100, innerHeight / 3, touch !== false);
  }
  function flash(t) { var el = document.createElement('div'); el.className = 'ipc-toast'; el.textContent = t; document.body.appendChild(el); requestAnimationFrame(function () { el.classList.add('on'); }); setTimeout(function () { el.classList.remove('on'); setTimeout(function () { el.remove(); }, 300); }, 2400); }
  var BUBBLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.5A8.4 8.4 0 1 1 20.5 11.6z"/></svg>';
  var SEND = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  function comments(postId, box, opts) {
    opts = opts || {};
    if (!box || !postId) return;
    var key = keyOf(postId), data = {}, replyTo = null, expanded = {}, rooms = {}, focused = false;
    box.classList.add('ipc'); box.classList.toggle('ipc-panel', !!opts.panel);
    box.innerHTML = '<div class="ipc-h">' + (opts.thumb ? '<span class="ipc-ctx" style="background-image:url(\'' + esc(opts.thumb).replace(/'/g, '%27') + '\')"></span>' : '') +
      '<span class="ipc-ht"><b>Comments</b>' + (opts.title ? '<small>' + esc(opts.title) + '</small>' : '') + '</span><span class="ipc-n"></span></div>' +
      '<div class="ipc-form"></div><div class="ipc-list"><div class="ipc-wait"></div></div>';
    if (opts.panel) {
      box.appendChild(box.querySelector('.ipc-form'));
      box.insertAdjacentHTML('beforeend', '<div class="ipc-rooms" hidden></div><div class="ipc-form ipc-rform" hidden></div>' +
        '<div class="ipc-tabs" hidden><button data-v="c" class="on">Comments</button><button data-v="r">Rooms<i></i></button></div>');
      var roomsEl = box.querySelector('.ipc-rooms'); roomsEl.parentNode.insertBefore(roomsEl, box.querySelector('.ipc-form'));
    }
    var list = box.querySelector('.ipc-list'), form = box.querySelector('.ipc-form:not(.ipc-rform)');
    seenPost(key);
    if (box._stop) box._stop();
    /* ── rooms: private conversations between two people, under this post ── */
    var view = 'c', myR = {}, RM = {}, thread = null, poll = null, rform = box.querySelector('.ipc-rform'), tabsEl = box.querySelector('.ipc-tabs'), roomsBox = box.querySelector('.ipc-rooms');
    function atH(h) { return h === 'THEREIAM' ? '<span class="tia">THEREIAM</span>' : esc(h); }
    function stopPoll() { if (poll) clearInterval(poll); poll = null; }
    box._stop = stopPoll;
    function canRoom() { return !!(auth && me && (me.monthly === true || auth.email === ADMIN)); }
    function others(rid) { var x = RM[rid]; return x && x.members ? Object.keys(x.members).filter(function (u) { return u !== auth.uid; }) : (myR[rid] && myR[rid].with ? [myR[rid].with] : []); }
    function names(rid) {
      if (RM[rid] && RM[rid].name) return esc(RM[rid].name);
      var L = others(rid).map(function (u) { var P = PROF[u] || {}; return atH(shown(P.username || 'member', !!P.badge)); });
      return L.length ? L.join(', ') : 'Just you';
    }
    function isOwner(rid) { return !!(RM[rid] && RM[rid].a === auth.uid); }
    function toast(t) { var el = document.createElement('div'); el.className = 'ipc-toast'; el.textContent = t; document.body.appendChild(el); requestAnimationFrame(function () { el.classList.add('on'); }); setTimeout(function () { el.classList.remove('on'); setTimeout(function () { el.remove(); }, 300); }, 2200); }
    function ridFor(u) { return key + '~' + [auth.uid, u].sort().join('~'); }
    function loadRooms() {
      if (!auth || !opts.panel) return Promise.resolve();
      return api('GET', '/myrooms/' + auth.uid).then(function (d) {
        var ks = Object.keys(d || {}).filter(function (k) { return d[k] && d[k].post === key; });
        return Promise.all(ks.map(function (k) { return api('GET', '/rooms/' + k).then(function (x) { return [k, x]; }).catch(function () { return [k, null]; }); })).then(function (L) {
          myR = {}; L.forEach(function (p) { if (p[1] && p[1].members && p[1].members[auth.uid]) { myR[p[0]] = d[p[0]]; RM[p[0]] = p[1]; } });
        });
      }).then(function () {
        paintTabs();
        if (PENDROOM && myR[PENDROOM]) { var pr = PENDROOM; PENDROOM = null; setView('r'); openThread(pr); }
      }).catch(function () {});
    }
    function unreadR() { return Object.keys(myR).filter(function (k) { var x = myR[k]; return x.at && (!x.seen || String(x.seen) < String(x.at)); }).length; }
    function paintTabs() {
      if (!tabsEl) return;
      var show = !!auth && (canRoom() || Object.keys(myR).length > 0);
      tabsEl.hidden = !show; box.classList.toggle('has-tabs', show);
      var n = unreadR(); tabsEl.querySelector('[data-v=r] i').textContent = n ? (n > 9 ? '9+' : n) : '';
    }
    function setView(v) {
      view = v; stopPoll(); thread = null;
      list.hidden = v !== 'c'; form.hidden = v !== 'c'; roomsBox.hidden = v !== 'r'; rform.hidden = true;
      tabsEl.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
      box.querySelector('.ipc-ht b').textContent = v === 'r' ? 'Rooms' : (function () { var n = Object.keys(data || {}).length; return n ? n + (n === 1 ? ' comment' : ' comments') : 'Comments'; })();
      box.querySelector('.ipc-n').style.visibility = v === 'r' ? 'hidden' : '';
      if (v === 'r') paintRoomList();
    }
    if (tabsEl) tabsEl.querySelectorAll('button').forEach(function (b) { b.onclick = function () { if (b.dataset.v !== view || thread) setView(b.dataset.v); }; });
    function paintRoomList() {
      var ks = Object.keys(myR).sort(function (a, b) { return String(myR[b].at).localeCompare(String(myR[a].at)); });
      if (!ks.length) { roomsBox.innerHTML = '<div class="ipc-empty"><img src="logo2.png" alt=""/><b>No rooms yet</b><span>Hold a comment and choose Start a room.</span></div>'; return; }
      roomsBox.innerHTML = '<div class="ipc-wait"></div>';
      var everyone = []; ks.forEach(function (k) { everyone = everyone.concat(others(k)); });
      profiles(everyone).then(function () {
        if (view !== 'r' || thread) return;
        roomsBox.innerHTML = ks.map(function (k) {
          var x = myR[k], o = others(k), P = PROF[o[0]] || {}, h = shown(P.username || 'member', !!P.badge), un = x.at && (!x.seen || String(x.seen) < String(x.at)), cl = RM[k] && RM[k].closed;
          return '<button class="ipr-row' + (un ? ' new' : '') + (cl ? ' closed' : '') + '" data-r="' + esc(k) + '">' + cav(h, P.photo) + (o.length > 1 ? '<em class="ipr-plus">+' + (o.length - 1) + '</em>' : '') + '<span class="ipr-tx"><b>' + names(k) + '</b><small>' + (cl ? 'Closed · ' : '') + esc(x.last || 'Private room') + '</small></span><time>' + esc(ago(x.at)) + '</time></button>';
        }).join('');
        roomsBox.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { openThread(b.dataset.r); }; });
      });
    }
    function openThread(rid) {
      var x = myR[rid]; if (!x) return;
      stopPoll(); thread = { rid: rid, n: -1, sig: '' };
      roomsBox.innerHTML = '<div class="ipr-head"></div><div class="ipr-msgs"><div class="ipc-wait"></div></div>';
      profiles(others(rid)).then(function () { paintHead(rid); paintComposer(rid); });
      loadMsgs(true);
      poll = setInterval(function () {
        if (!document.body.contains(roomsBox) || !thread) return stopPoll(); if (document.hidden) return;
        api('GET', '/rooms/' + rid).then(function (m) {
          if (!thread || thread.rid !== rid) return;
          if (!m || !m.members || !m.members[auth.uid]) { delete myR[rid]; delete RM[rid]; toast('You’re no longer in this room'); setView('r'); paintTabs(); return; }
          var sig = JSON.stringify([Object.keys(m.members).sort(), !!m.closed]); RM[rid] = m;
          if (sig !== thread.sig) { thread.sig = sig; profiles(others(rid)).then(function () { paintHead(rid); paintComposer(rid); }); }
        }).catch(function (e) { if (e && e.status === 401 && thread && thread.rid === rid) { delete myR[rid]; delete RM[rid]; toast('You’re no longer in this room'); setView('r'); paintTabs(); } });
        loadMsgs();
      }, 4000);
    }
    function paintHead(rid) {
      var o = others(rid), P = PROF[o[0]] || {}, h = shown(P.username || 'member', !!P.badge), cl = RM[rid] && RM[rid].closed;
      var hd = roomsBox.querySelector('.ipr-head'); if (!hd) return;
      var grp = o.length > 1;
      hd.innerHTML = '<button class="ipr-back" aria-label="Back">‹</button><button class="ipr-id">' + (grp ? groupAv(o) : cav(h, P.photo)) + '<span><b>' + names(rid) + '</b><small>' + (cl ? 'Closed' : grp ? (o.length + 1) + ' people · tap for settings' : 'Private · only you two') + '</small></span></button><button class="ipr-more" aria-label="Room options">•••</button>';
      hd.querySelector('.ipr-back').onclick = function () { setView('r'); };
      hd.querySelector('.ipr-id').onclick = function () { if (grp) groupSettings(rid); else profileCard(o[0]); };
      hd.querySelector('.ipr-more').onclick = function (e) {
        if (grp) { groupSettings(rid); return; }
        var b = e.currentTarget.getBoundingClientRect(), items = [], touch = matchMedia('(hover: none)').matches;
        if (isOwner(rid)) {
          if (!cl) items.push(['Add someone', function () { addPerson(rid); }]);
          if (o.length > 1) items.push(['Remove someone', function () { removePerson(rid, touch); }]);
          items.push(cl ? ['Reopen room', function () { setClosed(rid, false); }] : ['Close room', function () { if (confirm('Close this room? No one can send messages until you reopen it.')) setClosed(rid, true); }, 'bad']);
        } else {
          items.push(['Leave room', function () { if (confirm('Leave this room? You won’t see it anymore.')) leaveRoom(rid); }, 'bad']);
        }
        openMenu(items, b.left - 120, b.bottom + 6, touch);
      };
    }
    function paintComposer(rid) {
      if (!thread || thread.rid !== rid) return;
      rform.hidden = false;
      if (RM[rid] && RM[rid].closed) { rform.innerHTML = '<div class="ipr-closed">This room is closed' + (isOwner(rid) ? '. Reopen it from •••' : '') + '</div>'; return; }
      if (rform.querySelector('textarea')) return;
      var o = others(rid), P = PROF[o[0]] || {}, h = shown(P.username || 'member', !!P.badge);
      rform.innerHTML = '<div class="ipc-box">' + cav(me.username, me.photo) + '<textarea class="ipc-in" maxlength="1000" rows="1" placeholder="' + (o.length > 1 ? 'Message the group' : 'Message ' + esc(h)) + '"></textarea><button class="ipc-go" disabled aria-label="Send">' + SEND + '</button></div>';
      var ta = rform.querySelector('textarea'), go = rform.querySelector('.ipc-go'); emo(ta, go);
      ta.oninput = function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; go.disabled = !ta.value.trim(); };
      ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go.click(); } };
      go.onclick = function () {
        var t = ta.value.trim(); if (!t || !thread) return; go.disabled = true;
        var at = now(), m = { uid: auth.uid, text: t.slice(0, 1000), at: at }, last = t.replace(/\s+/g, ' ').slice(0, 80);
        api('POST', '/roommsg/' + rid, m).then(function (r) {
          ta.value = ''; ta.oninput();
          myR[rid].at = at; myR[rid].last = last; myR[rid].seen = at;
          return Promise.all([api('PATCH', '/myrooms/' + auth.uid + '/' + rid, { at: at, last: last, seen: at })].concat(
            others(rid).map(function (u) { return api('PATCH', '/myrooms/' + u + '/' + rid, { at: at, last: last }).catch(function () {}); }))).then(function () { if (r && r.name) ping({ kind: 'room', rid: rid, mid: r.name }); return loadMsgs(true); });
        }).catch(function () { go.disabled = false; ta.placeholder = 'Couldn’t send. Try again.'; });
      };
    }
    /* the owner runs the room: add or remove people, close or reopen it. anyone else can leave */
    function addPerson(rid) {
      rform.hidden = false;
      rform.innerHTML = '<div class="ipr-add"><span>Add</span><div class="ipc-box"><textarea class="ipc-in" rows="1" maxlength="24" placeholder="@username"></textarea><button class="ipc-go" aria-label="Add">' + SEND + '</button></div><button class="ipr-cancel" type="button">Cancel</button></div>';
      var ta = rform.querySelector('textarea'), go = rform.querySelector('.ipc-go');
      ta.value = '@'; ta.oninput = function () { if (ta._pick) ta._pick(); };
      var pick = mentionPicker(ta, rform); ta.focus(); ta.setSelectionRange(1, 1); ta.oninput();
      var back = function () { rform.innerHTML = ''; paintComposer(rid); };
      rform.querySelector('.ipr-cancel').onclick = back;
      ta.onkeydown = function (e) { if (pick.key(e)) return; if (e.key === 'Enter') { e.preventDefault(); go.click(); } };
      go.onclick = function () {
        var n = (/@?([a-z0-9_.]{3,20})/i.exec(ta.value) || [])[1]; if (!n) return; n = n.toLowerCase(); go.disabled = true;
        api('GET', '/usernames/' + n, undefined, true).then(function (u) {
          if (!u) throw new Error('No one goes by @' + n + '.');
          if (u === auth.uid || (RM[rid].members || {})[u]) throw new Error('@' + n + ' is already here.');
          var at = now(), patch = {}; patch[u] = true;
          return api('PATCH', '/rooms/' + rid + '/members', patch).then(function () {
            RM[rid].members[u] = true;
            return api('PUT', '/myrooms/' + u + '/' + rid, { with: auth.uid, post: key, at: at, last: 'You were added to a room' });
          }).then(function () { ping({ kind: 'roomadd', rid: rid, uid: u }); toast(n + ' added'); thread.sig = ''; return profiles([u]); });
        }).then(function () { paintHead(rid); back(); }).catch(function (e) { go.disabled = false; toast(e && e.message && e.message.length < 60 ? e.message : 'Couldn’t add them. Try again.'); });
      };
    }
    function groupAv(o) {
      var a = PROF[o[0]] || {}, b = PROF[o[1]] || {};
      return '<span class="ipr-gav">' + cav(shown(a.username || 'm', !!a.badge), a.photo) + cav(shown(b.username || 'm', !!b.badge), b.photo) + '</span>';
    }
    function groupSettings(rid) {
      var R = RM[rid] || {}, own = isOwner(rid), cl = !!R.closed, all = Object.keys(R.members || {}).sort(function (x, y) { return x === R.a ? -1 : y === R.a ? 1 : 0; });
      stopPoll(); rform.hidden = true; var back = function () { openThread(rid); };
      profiles(all).then(function () {
        roomsBox.innerHTML = '<div class="ipr-head"><button class="ipr-back" aria-label="Back">‹</button><span><b>Group settings</b><small>' + all.length + ' people' + (cl ? ' · closed' : '') + '</small></span></div>' +
          '<div class="ipr-set">' +
          '<div class="ipr-lab">Name</div>' + (own ? '<div class="ipr-name"><input maxlength="40" placeholder="Name this group" value="' + esc(R.name || '') + '"/><button class="sbtn">Save</button></div>' : '<div class="ipr-val">' + (R.name ? esc(R.name) : '<span class="muted">No name</span>') + '</div>') +
          '<div class="ipr-lab">People</div><div class="ipr-ppl">' + all.map(function (u) {
            var P = PROF[u] || {}, h = shown(P.username || 'member', !!P.badge);
            return '<div class="ipr-p"><button class="ipr-pp" data-pu="' + esc(u) + '">' + cav(h, P.photo) + '<span><b>' + atH(h) + (u === auth.uid ? ' <em>you</em>' : '') + '</b><small>' + (u === R.a ? 'Started this room' : 'Member') + '</small></span></button>' +
              (own && u !== auth.uid ? '<button class="ipr-x" data-rm="' + esc(u) + '">Remove</button>' : '') + '</div>';
          }).join('') + (own && !cl ? '<button class="ipr-addp">+ Add people</button>' : '') + '</div>' +
          '<div class="ipr-acts">' + (own ? (cl ? '<button data-act="open">Reopen room</button>' : '<button class="bad" data-act="close">Close room</button>') : '<button class="bad" data-act="leave">Leave group</button>') + '</div></div>';
        roomsBox.querySelector('.ipr-back').onclick = back;
        roomsBox.querySelectorAll('[data-pu]').forEach(function (b) { b.onclick = function () { profileCard(b.dataset.pu); }; });
        var nm = roomsBox.querySelector('.ipr-name');
        if (nm) nm.querySelector('button').onclick = function () {
          var v = nm.querySelector('input').value.trim().slice(0, 40);
          (v ? api('PUT', '/rooms/' + rid + '/name', v) : api('DELETE', '/rooms/' + rid + '/name')).then(function () { if (v) R.name = v; else delete R.name; toast(v ? 'Name saved' : 'Name cleared'); }).catch(function () { toast('Couldn’t save the name'); });
        };
        roomsBox.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () {
          var u = b.dataset.rm, P = PROF[u] || {}; if (!confirm('Remove ' + (P.username || 'them') + ' from this group?')) return;
          api('DELETE', '/myrooms/' + u + '/' + rid).catch(function () {}).then(function () { return api('DELETE', '/rooms/' + rid + '/members/' + u); })
            .then(function () { delete R.members[u]; toast('Removed'); if (Object.keys(R.members).length > 2) groupSettings(rid); else back(); }).catch(function () { toast('Couldn’t remove them'); });
        }; });
        var ad = roomsBox.querySelector('.ipr-addp'); if (ad) ad.onclick = function () { openThread(rid); setTimeout(function () { addPerson(rid); }, 50); };
        roomsBox.querySelectorAll('[data-act]').forEach(function (b) { b.onclick = function () {
          var a = b.dataset.act;
          if (a === 'leave') { if (confirm('Leave this group? You won’t see it anymore.')) leaveRoom(rid); }
          else if (a === 'close') { if (confirm('Close this room? No one can send messages until you reopen it.')) { R.closed = true; setClosed(rid, true); back(); } }
          else { setClosed(rid, false); back(); }
        }; });
      });
    }
    function removePerson(rid, touch) {
      var o = others(rid);
      openMenu(o.map(function (u) { var P = PROF[u] || {}; return ['Remove @' + (P.username || 'member'), function () {
        api('DELETE', '/myrooms/' + u + '/' + rid).catch(function () {}).then(function () { return api('DELETE', '/rooms/' + rid + '/members/' + u); })
          .then(function () { delete RM[rid].members[u]; paintHead(rid); toast('Removed'); }).catch(function () { toast('Couldn’t remove them. Try again.'); });
      }, 'bad']; }), innerWidth / 2 - 90, 140, touch);
    }
    function setClosed(rid, on) {
      api('PUT', '/rooms/' + rid + '/closed', on).then(function () { RM[rid].closed = on; paintHead(rid); rform.innerHTML = ''; paintComposer(rid); toast(on ? 'Room closed' : 'Room reopened'); }).catch(function () { toast('Couldn’t change the room. Try again.'); });
    }
    function leaveRoom(rid) {
      api('DELETE', '/myrooms/' + auth.uid + '/' + rid).then(function () { return api('DELETE', '/rooms/' + rid + '/members/' + auth.uid); })
        .then(function () { delete myR[rid]; delete RM[rid]; paintTabs(); refreshCounts(); toast('You left the room'); setView(Object.keys(myR).length ? 'r' : 'c'); })
        .catch(function () { toast('Couldn’t leave. Try again.'); });
    }
    function loadMsgs(force) {
      if (!thread) return Promise.resolve(); var rid = thread.rid;
      return api('GET', '/roommsg/' + rid + '?orderBy=%22%24key%22&limitToLast=200').then(function (d) {
        if (!thread || thread.rid !== rid) return;
        var L = Object.keys(d || {}).map(function (k) { return d[k]; }).filter(Boolean).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
        if (!force && L.length === thread.n) return; thread.n = L.length;
        var box2 = roomsBox.querySelector('.ipr-msgs'); if (!box2) return;
        var near = box2.scrollHeight - box2.scrollTop - box2.clientHeight < 80;
        var keys = Object.keys(d || {}).filter(function (k) { return d[k]; }).sort(function (a, b) { return String(d[a].at).localeCompare(String(d[b].at)); });
        var group = others(rid).length > 1;
        return profiles(L.map(function (m) { return m.uid; })).then(function () {
        box2.innerHTML = L.length ? L.map(function (m, i) {
          var mine = m.uid === auth.uid, prev = L[i - 1], gap = !prev || Date.parse(m.at) - Date.parse(prev.at) > 30 * 60 * 1000, P = PROF[m.uid] || {};
          var who = group && !mine && (gap || !prev || prev.uid !== m.uid) ? '<button class="ipr-who" data-pu="' + esc(m.uid) + '">' + atH(shown(P.username || 'member', !!P.badge)) + '</button>' : '';
          return (gap ? '<div class="ipr-when">' + esc(ago(m.at)) + '</div>' : '') + '<div class="ipr-m' + (mine ? ' me' : '') + '" data-mi="' + i + '">' + who + '<p>' + mentions(m.text) + '</p></div>';
        }).join('') : '<div class="ipr-first">Only the people in this room can see it.</div>';
        box2.querySelectorAll('[data-pu]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); profileCard(b.dataset.pu); }; });
        box2.querySelectorAll('[data-mi]').forEach(function (el) {
          var m = L[+el.dataset.mi], mid = keys[+el.dataset.mi];
          pressable(el, function (x, y, touch) {
            var items = [['Copy text', function () { try { navigator.clipboard.writeText(m.text); } catch (e) {} }]];
            if (m.uid !== auth.uid) items.push(['Report', function () { report({ kind: 'room', rid: rid, mid: mid, post: key, author: m.uid, text: m.text }, touch); }, 'bad']);
            openMenu(items, x, y, touch, el);
          });
        });
        if (force || near) box2.scrollTop = box2.scrollHeight;
        var x = myR[rid]; if (x && (!x.seen || String(x.seen) < String(x.at))) { var at = now(); x.seen = at; api('PATCH', '/myrooms/' + auth.uid + '/' + rid, { seen: at }).then(refreshCounts).catch(function () {}); paintTabs(); }
        });
      }).catch(function () { var b = roomsBox.querySelector('.ipr-msgs'); if (b && force) b.innerHTML = '<div class="ipr-first">This room couldn’t load.</div>'; });
    }
    function startRoom(c) {
      var other = c.uid, rid = ridFor(other);
      var go = function () { setView('r'); openThread(rid); };
      if (myR[rid]) { if (RM[rid] && RM[rid].closed && isOwner(rid)) setClosed(rid, false); return go(); }
      var at = now(), room = { post: key, a: auth.uid, b: other, members: {}, at: at };
      room.members[auth.uid] = true; room.members[other] = true; if (c._k) room.cid = c._k;
      if (opts.title) room.title = String(opts.title).slice(0, 120); if (opts.thumb) room.thumb = String(opts.thumb).slice(0, 300);
      api('PUT', '/rooms/' + rid, room).catch(function () { return api('GET', '/rooms/' + rid); }).then(function () {
        var mine = { with: other, post: key, at: at, seen: at }, theirs = { with: auth.uid, post: key, at: at };
        if (c._k) mine.cid = theirs.cid = c._k;
        return api('PUT', '/myrooms/' + auth.uid + '/' + rid, mine).then(function () { return api('PUT', '/myrooms/' + other + '/' + rid, theirs).catch(function () {}); })
          .then(function () { myR[rid] = mine; RM[rid] = room; paintTabs(); go(); });
      }).catch(function () { alert('Couldn’t start the room. Try again.'); });
    }
    ensureMe().then(loadRooms);
    function one(c, isReply) {
      var P = PROF[c.uid] || {}, h = handle(c);
      var brand = !!P.badge && h === 'thereiam';
      var nm = function (x, isB) { return shown(x, isB) === 'THEREIAM' ? '<span class="tia">THEREIAM</span>' : esc(shown(x, isB)); };
      // replies read like TikTok: "name ▸ who they answered", and the @ comes off the front of the text
      var txt = String(c.text || ''), to = '';
      if (isReply) { var m0 = /^@([a-z0-9_.]{2,20})[\s,]+/i.exec(txt); if (m0) { to = m0[1]; txt = txt.slice(m0[0].length) || txt; } }
      return '<div class="ipc-c' + (isReply ? ' rp' : '') + '" data-c="' + esc(c._k) + '" id="c-' + esc(c._k) + '"><button class="ipc-who" data-u="' + esc(c.uid) + '" aria-label="View profile">' + cav(h, P.photo || c.photo) + '</button><div class="ipc-bd"><div class="ipc-top"><b class="ipc-who" data-u="' + esc(c.uid) + '">' + nm(h, !!P.badge) + gm(P) + '</b>' + (P.badge && !brand ? '<span class="ipc-badge">' + esc(P.badge) + '</span>' : '') +
        (to ? '<span class="ipc-to">▸ ' + nm(to.toLowerCase(), to.toLowerCase() === 'thereiam') + '</span>' : '') + '</div>' +
        '<p>' + mentions(txt) + '</p>' +
        '<div class="ipc-m"><span class="ipc-t">' + esc(ago(c.at)) + (c.edited ? ' · edited' : '') + '</span><button data-rep="' + esc(c._k) + '" data-h="' + esc(h) + '">Reply</button></div></div></div>';
    }
    function paint() {
      var all = Object.keys(data || {}).map(function (k) { var c = data[k]; if (c) c._k = k; return c; }).filter(function (c) { return c && c.text; });
      // older replies were saved before threads existed: tuck "@name ..." under that person's latest earlier comment
      all.sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); }).forEach(function (c) {
        if (c.parent) return; var m = /^@([a-z0-9_.]{2,20})\b/i.exec(c.text || ''); if (!m) return; var w = m[1].toLowerCase(), hit = null;
        all.forEach(function (x) { if (x !== c && !x.parent && !x._vp && String(x.at) < String(c.at) && (handle(x) === w || String(x.name || '').split(' ')[0].toLowerCase() === w)) hit = x; });
        if (hit) c._vp = hit._k;
      });
      all.forEach(function (c) { if (!c.parent && c._vp) c.parent = c._vp; });
      var top = all.filter(function (c) { return !c.parent || !data[c.parent]; }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
      var kids = {}; all.forEach(function (c) { if (c.parent && data[c.parent]) (kids[c.parent] = kids[c.parent] || []).push(c); });
      box.querySelector('.ipc-n').textContent = all.length || ''; if (opts.onCount) opts.onCount(all.length);
      if (opts.panel && view === 'c') box.querySelector('.ipc-ht b').textContent = all.length ? all.length + (all.length === 1 ? ' comment' : ' comments') : 'Comments';
      var byTime = function (a, b) { return String(a.at).localeCompare(String(b.at)); };
      var count = function (k) { return (kids[k] || []).reduce(function (n, x) { return n + 1 + count(x._k); }, 0); };
      var people = function (k, out) { (kids[k] || []).forEach(function (x) { var h = handle(x); if (out.indexOf(h) < 0) out.push(h); people(x._k, out); }); return out; };
      /* the ladder: replies hang under a comment; replies to replies open into rooms,
         and every room deeper is a little quieter and more tucked away */
      /* Instagram style: one level of replies. Every reply in a conversation, however deep,
         sits under the comment that started it, in time order, and starts with @who it answers */
      var all0 = function (k, out) { (kids[k] || []).forEach(function (x) { out.push(x); all0(x._k, out); }); return out; };
      var node = function (c) {
        var html = one(c, false), k = all0(c._k, []).sort(byTime);
        if (!k.length) return html;
        var open = expanded[c._k] || k.length <= 1, vis = open ? k : k.slice(0, 1);
        return html + '<div class="ipc-kids">' + vis.map(function (r) { return '<div class="ipc-node">' + one(r, true) + '</div>'; }).join('') +
          (k.length > 1 ? '<button class="ipc-more" data-more="' + esc(c._k) + '"><i></i>' + (open ? 'Hide replies' : 'View ' + (k.length - 1) + ' more ' + (k.length - 1 === 1 ? 'reply' : 'replies')) + '</button>' : '') + '</div>';
      };
      list.innerHTML = top.length ? top.sort(byTime).map(function (c) {
        return '<div class="ipc-th' + ((kids[c._k] || []).length ? ' kids' : '') + '">' + node(c) + '</div>';
      }).join('') : '<div class="ipc-empty"><img src="logo2.png" alt=""/><b>No comments yet</b><span>Be the first to say something.</span></div>';
      list.querySelectorAll('[data-c]').forEach(function (el) { pressable(el, function (x, y, touch) { menuFor(el.dataset.c, el, x, y, touch); }); });
      list.querySelectorAll('.ipc-who[data-u]').forEach(function (el) { el.onclick = function (e) { e.stopPropagation(); profileCard(el.dataset.u); }; });
      list.querySelectorAll('[data-more]').forEach(function (b) { b.onclick = function () { expanded[b.dataset.more] = !expanded[b.dataset.more]; paint(); }; });
      list.querySelectorAll('[data-room]').forEach(function (b) { b.onclick = function () { rooms[b.dataset.room] = !rooms[b.dataset.room]; paint(); }; });
      list.querySelectorAll('[data-rep]').forEach(function (b) {
        b.onclick = function () {
          var ta = form.querySelector('.ipc-in'); if (!ta) { goMember(); return; }
          var c = data[b.dataset.rep]; replyTo = { top: b.dataset.rep, h: b.dataset.h, uid: c && c.uid };
          var chip = form.querySelector('.ipc-reply'); chip.hidden = false; chip.querySelector('b').textContent = '@' + replyTo.h;
          ta.focus();
        };
      });
    }
    /* hold (phone) or right-click (desktop) a comment for its options */
    function menuFor(k, el, x, y, touch) {
      var c = data[k]; if (!c) return;
      var mine = auth && c.uid === auth.uid, admin = auth && auth.email === ADMIN, items = [];
      if (form.querySelector('.ipc-in')) items.push(['Reply', function () { var b = el.querySelector('[data-rep]'); if (b) b.click(); }]);
      if (mine) items.push(['Edit', function () { editIn(k, el); }]);
      if (opts.panel && auth && c.uid && !mine) {
        var rid0 = ridFor(c.uid);
        if (myR[rid0]) items.push(['Open room', function () { startRoom(c); }]);
        else if (canRoom()) items.push(['Start a room', function () { startRoom(c); }]);
      }
      items.push(['Copy text', function () { try { navigator.clipboard.writeText(c.text); } catch (e) {} }]);
      if (auth && !mine) items.push(['Report', function () { report({ kind: 'comment', post: key, cid: k, author: c.uid, text: c.text }, touch); }, 'bad']);
      if (mine || admin) items.push(['Delete', function () {
        if (!confirm(mine ? 'Delete your comment?' : 'Delete this comment?')) return;
        el.classList.add('ipc-busy');
        api('DELETE', '/comments/' + key + '/' + k).then(refresh).catch(function () { el.classList.remove('ipc-busy'); });
      }, 'bad']);
      openMenu(items, x, y, touch, el);
    }
    function editIn(k, el) {
      var c = data[k], p = el.querySelector('.ipc-bd > p'); if (!c || !p || el.querySelector('.ipc-edit')) return;
      var f = document.createElement('div'); f.className = 'ipc-edit';
      f.innerHTML = '<textarea maxlength="500" rows="2"></textarea><div><button class="cx">Cancel</button><button class="ok">Save</button></div>';
      var ta = f.querySelector('textarea'); ta.value = c.text; p.hidden = true; p.after(f); emo(ta, f.querySelector('.cx'));
      var fit = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }; ta.oninput = fit; fit();
      ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      var done = function () { f.remove(); p.hidden = false; };
      f.querySelector('.cx').onclick = done;
      var save = f.querySelector('.ok');
      save.onclick = function () {
        var t = ta.value.trim(); if (!t || t === c.text) { done(); return; }
        save.disabled = true; save.textContent = 'Saving';
        api('PATCH', '/comments/' + key + '/' + k, { text: t, edited: new Date().toISOString() }).then(refresh)
          .catch(function () { save.disabled = false; save.textContent = 'Try again'; });
      };
      ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save.click(); } if (e.key === 'Escape') done(); };
    }
    function focusIn() {
      if (focused || !FOCUS || FOCUS.post !== postId) return;
      var cid = FOCUS.cid; if (!data[cid]) return;
      focused = true; FOCUS = null;
      for (var up = data[cid].parent; up && data[up]; up = data[up].parent) { expanded[up] = true; rooms[up] = true; }
      var root = cid; while (data[root] && data[root].parent && data[data[root].parent]) root = data[root].parent; expanded[root] = true;
      paint();
      requestAnimationFrame(function () {
        var el = list.querySelector('[data-c="' + cid.replace(/"/g, '') + '"]'); if (!el) return;
        var r0 = el.getBoundingClientRect(), r1 = list.getBoundingClientRect();
        list.scrollTo({ top: list.scrollTop + (r0.top - r1.top) - Math.max(24, (list.clientHeight - r0.height) / 3), behavior: 'smooth' });
        el.classList.add('ipc-flash'); setTimeout(function () { el.classList.remove('ipc-flash'); }, 2600);
      });
    }
    function refresh() {
      return api('GET', '/comments/' + key, undefined, true).then(function (r) {
        data = r || {};
        return profiles(Object.keys(data).map(function (k) { return data[k] && data[k].uid; }));
      }).then(paint).then(focusIn).catch(function () { list.innerHTML = '<div class="ipc-empty"><b>Comments couldn’t load</b></div>'; });
    }
    function paintForm() {
      ensureMe().then(function (m) {
        if (!auth || !m) { form.innerHTML = '<a class="ipc-box ipc-login" href="#member" data-member-home>Log in to join the conversation</a>'; wireHome(form); return; }
        if (!m.username) { form.innerHTML = '<a class="ipc-box ipc-login" href="#member" data-member-home>Pick a username to join the conversation</a>'; wireHome(form); form.querySelector('a').addEventListener('click', function () { tab = 'profile'; pickName = true; }); return; }
        syncProfile();
        form.innerHTML = '<div class="ipc-reply" hidden>Replying to <b></b><button aria-label="Cancel reply">✕</button></div>' +
          '<div class="ipc-box">' + cav(m.username, m.photo) + '<textarea class="ipc-in" maxlength="500" rows="1" placeholder="Add a comment as @' + esc(shown(m.username, auth.email === ADMIN)) + '"></textarea><button class="ipc-go" disabled aria-label="Post">' + SEND + '</button></div>';
        var ta = form.querySelector('textarea'), go = form.querySelector('.ipc-go'), chip = form.querySelector('.ipc-reply'); emo(ta, go);
        chip.querySelector('button').onclick = function () { replyTo = null; chip.hidden = true; };
        ta.oninput = function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; go.disabled = !ta.value.trim(); if (ta._pick) ta._pick(); };
        var pick = mentionPicker(ta, form);
        ta.onkeydown = function (e) { if (pick.key(e)) return; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go.click(); } };
        go.onclick = function () {
          var t = ta.value.trim(); if (!t) return;
          go.disabled = true;
          if (replyTo && t.toLowerCase().indexOf('@' + replyTo.h) !== 0) t = '@' + replyTo.h + ' ' + t;
          var c = { uid: auth.uid, name: m.username, text: t.slice(0, 500), at: now() };
          if (replyTo) { c.parent = replyTo.top; for (var up = replyTo.top; up && data[up]; up = data[up].parent) { expanded[up] = true; rooms[up] = true; } }
          var replyUid = replyTo ? replyTo.uid : '', replyH = replyTo ? replyTo.h : '';
          api('POST', '/comments/' + key, c)
            .then(function (r) { var cid = r && r.name; return notifyAll(c, cid, key, replyUid, replyH, opts).then(function () { if (cid) ping({ kind: 'comment', post: key, cid: cid, title: opts && opts.title || '', thumb: opts && opts.thumb || '' }); }); })
            .then(function () { ta.value = ''; ta.oninput(); var was = replyTo; replyTo = null; chip.hidden = true; return refresh().then(function () { if (!was) list.scrollTop = list.scrollHeight; }); })
            .catch(function () { go.disabled = false; ta.placeholder = 'Couldn’t post. Try again.'; });
        };
      });
    }
    refresh(); paintForm();
  }
  /* phone: comments in a sheet that slides up */
  var sheet = null;
  function openSheet(postId, onCount, ctx) {
    if (!sheet) {
      sheet = document.createElement('div'); sheet.className = 'ipc-sheet';
      sheet.innerHTML = '<div class="ipc-veil"></div><div class="ipc-pane"><div class="ipc-grab"><i></i></div><div class="ipc-body"></div></div>';
      document.body.appendChild(sheet);
      var pane = sheet.querySelector('.ipc-pane'), y0 = null, dy = 0;
      sheet.querySelector('.ipc-veil').onclick = closeSheet;
      // drag the top: up opens it full screen, down steps back to half, then closes
      var start = function (e) { y0 = e.touches[0].clientY; dy = 0; pane.style.transition = 'none'; };
      var move = function (e) { if (y0 == null) return; if (e.cancelable) e.preventDefault(); dy = e.touches[0].clientY - y0; pane.style.transform = 'translateY(' + (dy > 0 ? dy : dy / 4) + 'px)'; };
      var end = function () {
        if (y0 == null) return; y0 = null; pane.style.transition = ''; pane.style.transform = '';
        var full = sheet.classList.contains('full');
        if (dy < -40) { setFull(true); return; }
        if (dy > 90) { if (full && dy < 320) { var ta = sheet.querySelector('.ipc-in'); if (ta) ta.blur(); setFull(false); } else closeSheet(); }
      };
      var setFull = function (on) { sheet.classList.toggle('full', on); };
      // typing opens it full screen, sitting right on the keyboard. The keyboard's height is remembered,
      // so the sheet starts moving with it in one motion instead of waiting to be told
      var vv = window.visualViewport, touch = matchMedia('(pointer: coarse)').matches, kbT = 0;
      var kbSaved = function () { var k = 0; try { k = +localStorage.getItem('ips_kb_' + (innerWidth > innerHeight ? 'l' : 'p')) || 0; } catch (e) {} return k || Math.round(innerHeight * .4); };
      var lift = function (k, vt) { sheet.style.setProperty('--kb', Math.max(0, Math.round(k)) + 'px'); sheet.style.setProperty('--vt', Math.max(0, Math.round(vt || 0)) + 'px'); };
      var kbNow = function () { return vv ? innerHeight - vv.height : 0; };
      var fitVV = function () {
        if (!sheet.classList.contains('on') || !sheet.classList.contains('kb')) return;
        var k = kbNow(); if (k < 120) return;
        clearTimeout(kbT); kbT = 0; try { localStorage.setItem('ips_kb_' + (innerWidth > innerHeight ? 'l' : 'p'), Math.round(k)); } catch (e) {}
        lift(k - vv.offsetTop, vv.offsetTop);
      };
      var rise = function () {
        if (sheet.classList.contains('kb')) return;
        setFull(true); if (!touch || !vv) return;
        sheet.classList.add('kb'); lift(kbNow() > 120 ? kbNow() : kbSaved());
        clearTimeout(kbT); kbT = setTimeout(function () { if (kbNow() < 120) { sheet.classList.remove('kb'); lift(0); } }, 900);   // a real keyboard is attached
      };
      var fall = function () { clearTimeout(kbT); sheet.classList.remove('kb'); lift(0); };
      sheet._fall = fall;
      var typing = function (t) { return t && t.matches && t.matches('textarea, input'); };
      // focus without letting the browser scroll the page to the box: that scroll was the jump
      var tx = 0, ty = 0;
      sheet.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
      sheet.addEventListener('touchend', function (e) {
        var t = e.target; if (!typing(t) || document.activeElement === t || !t.matches('.ipc-in')) return;
        var p = e.changedTouches[0]; if (Math.abs(p.clientX - tx) > 10 || Math.abs(p.clientY - ty) > 10) return;
        e.preventDefault();
        // iOS scrolls the page to wherever the box is when it gets focus. Lift the sheet first, and
        // hold the box above the screen for that one frame, so there is nothing for it to scroll to
        rise(); t.style.transform = 'translateY(-2000px)'; t.focus({ preventScroll: true });
        requestAnimationFrame(function () { t.style.transform = ''; });
      }, { passive: false });
      sheet.addEventListener('focusin', function (e) { if (typing(e.target)) rise(); });
      sheet.addEventListener('focusout', function () { setTimeout(function () { if (!typing(document.activeElement) || !sheet.contains(document.activeElement)) fall(); }, 90); });
      if (vv) {
        vv.addEventListener('resize', function () { if (sheet.classList.contains('kb') && !kbT && kbNow() < 120) fall(); fitVV(); setTimeout(fitVV, 160); setTimeout(fitVV, 420); });
        vv.addEventListener('scroll', fitVV);
      }
      [sheet.querySelector('.ipc-grab')].forEach(function (g) { g.addEventListener('touchstart', start, { passive: true }); g.addEventListener('touchmove', move, { passive: false }); g.addEventListener('touchend', end); });
      pane.addEventListener('touchstart', function (e) { if (e.target.closest('.ipc-h')) start(e); }, { passive: true });
      pane.addEventListener('touchmove', function (e) { if (y0 != null) move(e); }, { passive: false });
      // nothing behind the sheet scrolls while it is open
      sheet.querySelector('.ipc-veil').addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
      pane.addEventListener('touchmove', function (e) {
        var l = e.target.closest('.ipc-list, .ipc-in, .ipr-msgs, .ipc-rooms');
        if (!l || l.scrollHeight <= l.clientHeight) { if (e.cancelable) e.preventDefault(); }
      }, { passive: false });
      pane.addEventListener('touchend', function () { if (y0 != null) end(); });
    }
    comments(postId, sheet.querySelector('.ipc-body'), Object.assign({ panel: true, onCount: onCount }, ctx || {}));
    var H = document.documentElement, B = document.body;
    if (!sheet._lock) { sheet._lock = { h: H.style.overflow, b: B.style.overflow, y: scrollY }; H.style.overflow = 'hidden'; B.style.overflow = 'hidden'; }
    var fd = document.querySelector('.fd.on'); sheet.classList.toggle('over', !!fd); if (fd) fd.classList.add('cm');
    noSel(true); requestAnimationFrame(function () { sheet.classList.add('on'); });
  }
  function closeSheet() { var fdc = document.querySelector('.fd.cm'); if (fdc) fdc.classList.remove('cm'); if (sheet) { var bd = sheet.querySelector('.ipc-body'); if (bd && bd._stop) bd._stop(); if (!document.querySelector('.fd.on')) noSel(false); sheet.classList.remove('on', 'full', 'kb'); if (sheet._fall) sheet._fall(); var ta = sheet.querySelector('.ipc-in'); if (ta) ta.blur(); var k = sheet._lock; if (k) { document.documentElement.style.overflow = k.h; document.body.style.overflow = k.b; if (Math.abs(scrollY - k.y) > 1) scrollTo(0, k.y); sheet._lock = null; } } }
  addEventListener('hashchange', function () { closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet && sheet.classList.contains('on')) { e.stopPropagation(); closeSheet(); } }, true);
  function opener(btn, postId, ctx) {
    if (!btn) return;
    var lab = btn.querySelector('span');
    var set = function (n) { lab.textContent = n ? (n === 1 ? '1 comment' : n + ' comments') : 'Comments'; };
    set(0); btn.hidden = false;
    btn.onclick = function () { openSheet(postId, set, ctx); };
    api('GET', '/comments/' + keyOf(postId), undefined, true).then(function (d) { set(Object.keys(d || {}).length); }).catch(function () {});
  }
  function wireHome(el) {
    el.querySelectorAll('[data-member-home]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); if (opts_close) opts_close(); goMember(); }; });
  }
  var opts_close = null;
  function goMember() {
    try { var ot = localStorage.getItem('ips_open_tab'); if (ot) { localStorage.removeItem('ips_open_tab'); tab = ot; } } catch (e) {}
    document.querySelectorAll('.ips-overlay.open [data-close]').forEach(function (b) { b.click(); });
    closeSheet();
    if (location.hash !== '#member') history.pushState(null, '', location.pathname + location.search + '#member');
    if (window.IPS) IPS.show('member');
    if (app && auth && me && app.querySelector('.acct')) vHome();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  fromBanner();
  setTimeout(function () { auth = auth || load(AUTH); if (auth) token().then(refreshCounts).catch(function () {}); }, 1200);
  /* ── hold a picture: members can save it to their phone ── */
  function saveSheet(src, extra) {
    if (!src) return;
    var touch = matchMedia('(hover: none)').matches, file = null, failed = false;
    var w = document.createElement('div'); w.className = 'ipc-menu-wrap pc sv' + (touch ? ' sheet' : '');
    w.innerHTML = '<div class="ipc-menu pcard svc"><div class="sv-img" style="background-image:url(\'' + esc(src).replace(/'/g, '%27') + '\')"></div><div class="sv-acts"></div></div>';
    document.body.appendChild(w); requestAnimationFrame(function () { w.classList.add('on'); });
    var close = function () { w.classList.remove('on'); setTimeout(function () { w.remove(); }, 200); };
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    var acts = w.querySelector('.sv-acts');
    var paint = function () {
      var mem = owns(), h = '';
      if (mem) h += '<button class="sv-b main" data-a="save">Save to Photos</button>';
      else if (auth) h += '<div class="sv-lock"><b>Saving photos is for members</b><span>Register the tag in your THEREIAM hoodie to unlock it.</span></div>';
      else h += '<div class="sv-lock"><b>Saving photos is for members</b><span>Log in with your account to save.</span></div><button class="sv-b" data-a="login">Log in</button>';
      (extra || []).forEach(function (x, i) { h += '<button class="sv-b" data-x="' + i + '">' + esc(x[0]) + '</button>'; });
      h += '<button class="sv-b dim" data-a="cancel">Cancel</button>';
      acts.innerHTML = h;
      acts.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { close(); extra[+b.dataset.x][1](); }; });
      acts.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () {
        var a = b.dataset.a;
        if (a === 'cancel') return close();
        if (a === 'login') { close(); goMember(); return; }
        if (!file) { b.textContent = failed ? 'Couldn’t get the photo' : 'One sec…'; return; }
        var done = function () { close(); };
        try {
          if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).then(done).catch(done); return; }
        } catch (e) {}
        var u = URL.createObjectURL(file), l = document.createElement('a'); l.href = u; l.download = file.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); done();
      }; });
    };
    ensureMe().catch(function () {}).then(function () { paint(); if (owns()) fetch(src).then(function (r) { return r.blob(); }).then(function (b) { var t = b.type || 'image/jpeg'; file = new File([b], 'thereiam-' + Date.now() + (/png/.test(t) ? '.png' : '.jpg'), { type: t }); }).catch(function () { failed = true; }); });
  }
  window.IPSSave = { open: saveSheet };
  var POSTER_T = null;
  // desktop: right-click a photo in the viewer or the player art
  document.addEventListener('contextmenu', function (e) {
    var im = e.target.closest && e.target.closest('#lb-img img, .tr-np-art img, .tr-np-art-wrap img');
    if (!im) return; e.preventDefault(); saveSheet(im.currentSrc || im.src);
  });
  // phones: hold the player art
  (function () {
    var t = 0, sx = 0, sy = 0;
    document.addEventListener('touchstart', function (e) {
      var im = e.target.closest && e.target.closest('.tr-np-art img, .tr-np-art-wrap img'); if (!im) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; clearTimeout(t);
      t = setTimeout(function () { if (navigator.vibrate) navigator.vibrate(12); saveSheet(im.currentSrc || im.src); }, 480);
    }, { passive: true });
    document.addEventListener('touchmove', function (e) { if (t && (Math.abs(e.touches[0].clientX - sx) > 10 || Math.abs(e.touches[0].clientY - sy) > 10)) { clearTimeout(t); t = 0; } }, { passive: true });
    document.addEventListener('touchend', function () { clearTimeout(t); t = 0; }, { passive: true });
  })();
  window.IPSMembers = {
    count: function (id) { return api('GET', '/comments/' + keyOf(id), undefined, true).then(function (d) { return Object.keys(d || {}).length; }); },
    render: function (el) {
      app = el; app.classList.add('ipmb'); if (SUBON && auth && me && app.querySelector('.acct.in')) { home(); return; } SUBON = false;
      app.onclick = function (e) {
        var a = e.target.closest('[data-member-home]'); if (a) { e.preventDefault(); goMember(); return; }
        var g = e.target.closest('[data-go-all]'); if (g) { e.preventDefault(); history.pushState(null, '', location.pathname); if (window.IPS) IPS.show('all'); }
      };
      route();
    },
    // what the forum borrows, so accounts, reports and notifications work the same there
    kit: { works: works, link: postLink, api: api, esc: esc, auth: function () { return auth || (auth = load(AUTH)); }, ensureMe: ensureMe, syncProfile: syncProfile, profiles: profiles, prof: function (u) { return PROF[u] || {}; }, handle: handle, shown: shown, cav: cav, gm: gm, ago: ago, mentions: mentions, card: profileCard, report: report, menu: openMenu, press: pressable, picker: mentionPicker, notifyAll: notifyAll, ping: ping, keyOf: keyOf, seen: seenPost, flash: flash },
    comments: comments,
    opener: opener,
    sheet: function (id, ctx, onCount) { openSheet(id, onCount || null, ctx); },
    focus: function (post, cid) { FOCUS = cid ? { post: post, cid: cid } : null; },
    profile: function (uid) { profileCard(uid); },
    poster: function (by) {
      var who = by ? Promise.resolve(by) : (POSTER_T || (POSTER_T = api('GET', '/usernames/thereiam', undefined, true).catch(function () { return null; })));
      return who.then(function (uid) { if (!uid) return null; return (PROF[uid] ? Promise.resolve(PROF[uid]) : api('GET', '/profiles/' + uid, undefined, true).then(function (x) { PROF[uid] = x || {}; return PROF[uid]; })).then(function (P) { return Object.assign({ uid: uid }, P || {}); }); }).catch(function () { return null; });
    },
    noSel: noSel,
    closeSheet: closeSheet,
    read: readNotice,
    go: goMember,
    signedIn: function () { return !!(auth || load(AUTH)); }
  };
})();
