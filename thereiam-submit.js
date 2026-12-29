/* ══════════════════════════════════════════════════════════════
   THEREIAM — Submissions
   One question per card, Hinge style: big prompt, one thing to do, a round
   arrow to move on. It's tied to the signed-in account, so the email and
   the account always line up and the piece shows in their Submissions tab.
   Submissions go to Firebase (/submissions) and show up in admin.html.
══════════════════════════════════════════════════════════════ */

(function () {
  var css = document.createElement('style');
  css.textContent = `
  #submit-modal { --s-bg:#f5f2eb; --s-card:#fff; --s-ink:#1a1612; --s-mid:rgba(26,22,18,.6); --s-dim:rgba(26,22,18,.4); --s-rule:rgba(26,22,18,.1); --s-gold:#b8841f;
    display:none; position:fixed; inset:0; z-index:9800; background:rgba(26,22,18,.45); -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px);
    align-items:center; justify-content:center; opacity:0; transition:opacity .3s; font-family:Inter,'DM Sans',-apple-system,sans-serif; color:var(--s-ink); }
  #submit-modal.open { display:flex; } #submit-modal.shown { opacity:1; }
  #submit-modal * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
  .sx { position:relative; width:min(460px,100%); height:min(820px,calc(100vh - 40px)); height:min(820px,calc(100dvh - 40px)); background:var(--s-bg); border-radius:28px; overflow:hidden;
    display:flex; flex-direction:column; box-shadow:0 40px 100px rgba(0,0,0,.35); transform:translateY(24px) scale(.98); transition:transform .5s cubic-bezier(.32,.72,0,1); }
  #submit-modal.shown .sx { transform:none; }
  .sx-top { flex:none; display:flex; align-items:center; gap:12px; padding:16px 16px 6px; }
  .sx-ib { width:40px; height:40px; border-radius:50%; border:0; background:rgba(26,22,18,.06); color:var(--s-ink); font-size:18px; display:grid; place-items:center; cursor:pointer; flex:none; }
  .sx-ib[hidden] { visibility:hidden; display:grid; }
  .sx-bar { flex:1; position:relative; height:6px; border-radius:3px; background:rgba(26,22,18,.08); }
  .sx-bar i { position:absolute; left:0; top:0; bottom:0; border-radius:3px; background:var(--s-ink); width:0; transition:width .5s cubic-bezier(.32,.72,0,1); }
  .sx-bar b { position:absolute; top:50%; width:26px; height:26px; margin:-13px 0 0 -13px; border-radius:50%; background:#fff; box-shadow:0 2px 8px rgba(0,0,0,.18); display:grid; place-items:center; transition:left .5s cubic-bezier(.32,.72,0,1); }
  .sx-bar b img { width:17px; height:17px; }
  .sx-n { font:600 11px/1 'Space Mono',monospace; color:var(--s-dim); letter-spacing:.06em; min-width:30px; text-align:right; }
  .sx-body { flex:1; position:relative; overflow:hidden; }
  .sx-step { position:absolute; inset:0; overflow-y:auto; padding:22px 22px 120px; -webkit-overflow-scrolling:touch; overscroll-behavior:contain;
    transition:transform .45s cubic-bezier(.32,.72,0,1), opacity .35s; }
  .sx-step.right { transform:translateX(105%); opacity:0; pointer-events:none; } .sx-step.left { transform:translateX(-30%); opacity:0; pointer-events:none; }
  .sx-k { font:10px/1 'Space Mono',monospace; letter-spacing:.24em; text-transform:uppercase; color:var(--s-gold); margin-bottom:12px; }
  .sx-q { font:700 32px/1.1 'Playfair Display',Georgia,serif; letter-spacing:-.01em; margin:0 0 8px; }
  .sx-sub { font-size:15px; color:var(--s-mid); margin:0 0 22px; line-height:1.5; }
  .sx-card { background:var(--s-card); border-radius:18px; box-shadow:0 1px 2px rgba(0,0,0,.04),0 10px 30px -12px rgba(26,22,18,.18); padding:18px; margin-bottom:12px; }
  .sx-in, .sx-ta { width:100%; border:0; outline:none; background:none; font:500 20px/1.35 Inter,sans-serif; color:var(--s-ink); padding:0; }
  .sx-in::placeholder, .sx-ta::placeholder { color:rgba(26,22,18,.28); }
  .sx-ta { font:400 17px/1.6 'Playfair Display',Georgia,serif; resize:none; min-height:220px; }
  .sx-ta.sm { min-height:110px; font:400 17px/1.5 Inter,sans-serif; }
  .sx-lab { font:10px/1 'Space Mono',monospace; letter-spacing:.18em; text-transform:uppercase; color:var(--s-dim); margin-bottom:10px; display:block; }
  .sx-err { min-height:20px; font-size:13.5px; color:#a33a2b; margin-top:6px; }
  /* who */
  .sx-me { display:flex; align-items:center; gap:14px; }
  .sx-av { width:58px; height:58px; border-radius:50%; background:#e9e3d7 center/cover; display:grid; place-items:center; font:700 22px Inter; color:#7d6a4a; flex:none; }
  .sx-me b { display:block; font:700 18px/1.2 Inter,sans-serif; } .sx-me small { display:block; font-size:13.5px; color:var(--s-mid); margin-top:3px; word-break:break-all; }
  .sx-lock { font-size:12.5px; color:var(--s-dim); margin-top:12px; display:flex; gap:6px; align-items:center; }
  .sx-chips { display:flex; flex-wrap:wrap; gap:8px; }
  .sx-chip { border:1.5px solid rgba(26,22,18,.14); background:#fff; border-radius:22px; padding:10px 16px; font:500 14.5px Inter,sans-serif; color:var(--s-ink); cursor:pointer; transition:all .15s; }
  .sx-chip.on { background:var(--s-ink); border-color:var(--s-ink); color:#f5f2eb; }
  .sx-chip:active { transform:scale(.96); }
  /* kinds */
  .sx-kinds { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .sx-kind { background:#fff; border:2px solid transparent; border-radius:18px; padding:13px 14px 12px; text-align:left; cursor:pointer; box-shadow:0 8px 24px -14px rgba(26,22,18,.25); transition:transform .15s, border-color .15s; }
  .sx-kind:active { transform:scale(.96); }
  .sx-kind.on { border-color:var(--s-ink); }
  .sx-kind svg { width:24px; height:24px; color:var(--s-gold); margin-bottom:8px; display:block; }
  .sx-kind b { display:block; font:700 16px/1.15 'Playfair Display',Georgia,serif; color:var(--s-ink); }
  .sx-kind small { display:block; font-size:12.5px; color:var(--s-dim); margin-top:3px; }
  .sx-grp { font:10px/1 'Space Mono',monospace; letter-spacing:.2em; text-transform:uppercase; color:var(--s-dim); margin:14px 2px 8px; }
  /* photos, like profile photo slots */
  .sx-slots { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
  .sx-slot { position:relative; aspect-ratio:3/4; border-radius:16px; border:2px dashed rgba(26,22,18,.16); background:rgba(255,255,255,.6) center/cover; display:grid; place-items:center; cursor:pointer; overflow:hidden; }
  .sx-slot.has { border:0; box-shadow:0 8px 20px -10px rgba(0,0,0,.35); }
  .sx-slot .pl { width:34px; height:34px; border-radius:50%; background:var(--s-gold); color:#fff; font-size:22px; line-height:34px; text-align:center; }
  .sx-slot .x { position:absolute; top:6px; right:6px; width:26px; height:26px; border-radius:50%; background:rgba(0,0,0,.55); color:#fff; border:0; font-size:13px; cursor:pointer; }
  .sx-slot .nm { position:absolute; left:6px; right:6px; bottom:6px; font-size:11px; color:var(--s-mid); text-align:center; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .sx-file { display:flex; align-items:center; gap:12px; }
  .sx-file .pl { width:44px; height:44px; border-radius:50%; background:var(--s-gold); color:#fff; font-size:24px; display:grid; place-items:center; flex:none; }
  .sx-file b { font:600 15px Inter; display:block; } .sx-file small { font-size:12.5px; color:var(--s-dim); }
  /* prompts */
  .sx-prompts { display:flex; flex-direction:column; gap:8px; margin-bottom:14px; }
  .sx-prompt { text-align:left; border:0; background:#fff; border-radius:14px; padding:14px 16px; font:600 15px Inter,sans-serif; color:var(--s-ink); cursor:pointer; box-shadow:0 6px 18px -12px rgba(26,22,18,.3); display:flex; justify-content:space-between; align-items:center; }
  .sx-prompt::after { content:'›'; color:var(--s-dim); font-size:20px; font-weight:400; }
  .sx-prompt.on { background:var(--s-ink); color:#f5f2eb; } .sx-prompt.on::after { color:#f5f2eb; }
  .sx-pq { font:600 14px Inter; color:var(--s-ink); margin-bottom:10px; }
  /* review card */
  .sx-rv { padding:0; overflow:hidden; }
  .sx-rv-img { aspect-ratio:4/3; background:#e9e3d7 center/cover; }
  .sx-rv-tx { padding:18px; }
  .sx-rv-k { font:10px/1 'Space Mono',monospace; letter-spacing:.2em; text-transform:uppercase; color:var(--s-gold); }
  .sx-rv-t { font:700 24px/1.15 'Playfair Display',Georgia,serif; margin:8px 0 6px; }
  .sx-rv-by { font-size:13.5px; color:var(--s-mid); }
  .sx-rv-ex { font:15px/1.6 'Playfair Display',Georgia,serif; color:#3a332b; margin-top:12px; white-space:pre-wrap; max-height:150px; overflow:hidden; -webkit-mask-image:linear-gradient(#000 70%,transparent); mask-image:linear-gradient(#000 70%,transparent); }
  .sx-rv-q { margin-top:14px; padding-top:14px; border-top:1px solid var(--s-rule); }
  .sx-rv-q b { display:block; font:600 13px Inter; color:var(--s-mid); } .sx-rv-q p { margin:4px 0 0; font-size:15px; }
  .sx-fine { font-size:12px; color:var(--s-dim); line-height:1.55; margin-top:14px; text-align:center; }
  /* footer: the round arrow */
  .sx-foot { position:absolute; left:0; right:0; bottom:0; padding:16px 20px calc(18px + env(safe-area-inset-bottom)); display:flex; align-items:center; justify-content:space-between; gap:12px;
    background:linear-gradient(rgba(245,242,235,0),var(--s-bg) 40%); pointer-events:none; }
  .sx-foot > * { pointer-events:auto; }
  .sx-hint { font-size:13px; color:var(--s-dim); }
  .sx-go { width:62px; height:62px; border-radius:50%; border:0; background:var(--s-ink); color:#f5f2eb; display:grid; place-items:center; cursor:pointer; box-shadow:0 12px 26px -10px rgba(0,0,0,.5); transition:transform .15s, opacity .2s, background .2s; flex:none; }
  .sx-go svg { width:26px; height:26px; }
  .sx-go:disabled { opacity:.2; box-shadow:none; cursor:default; }
  .sx-go:not(:disabled):active { transform:scale(.92); }
  .sx-send { flex:1; height:60px; border-radius:30px; border:0; background:var(--s-gold); color:#fff; font:700 16.5px Inter,sans-serif; cursor:pointer; box-shadow:0 14px 30px -12px rgba(146,104,22,.7); position:relative; overflow:hidden; }
  .sx-send i { position:absolute; left:0; top:0; bottom:0; background:rgba(255,255,255,.25); width:0; transition:width .3s; }
  .sx-send span { position:relative; }
  .sx-send:disabled { opacity:.85; }
  .sx-big { flex:1; height:58px; border-radius:29px; border:0; background:var(--s-ink); color:#f5f2eb; font:700 16px Inter,sans-serif; cursor:pointer; }
  .sx-big.alt { background:#fff; color:var(--s-ink); box-shadow:0 8px 20px -12px rgba(0,0,0,.3); }
  /* done */
  .sx-done { text-align:center; padding-top:40px; }
  .sx-done .sm { width:110px; height:110px; margin:0 auto 26px; border-radius:50%; background:#fff; display:grid; place-items:center; box-shadow:0 20px 40px -18px rgba(146,104,22,.6); animation:sxpop .7s cubic-bezier(.3,1.6,.5,1); }
  .sx-done .sm img { width:66px; height:66px; }
  @keyframes sxpop { 0% { transform:scale(.3) rotate(-20deg); opacity:0; } 100% { transform:none; opacity:1; } }
  .sx-done h3 { font:700 40px/1 'Playfair Display',Georgia,serif; margin:0 0 12px; }
  .sx-done p { font-size:15.5px; color:var(--s-mid); line-height:1.55; max-width:320px; margin:0 auto; }
  .sx-badge { display:inline-flex; gap:8px; align-items:center; margin-top:22px; padding:10px 16px; border-radius:22px; background:#fff; font:600 13.5px Inter; box-shadow:0 8px 20px -14px rgba(0,0,0,.35); }
  .sx-badge em { font-style:normal; font:700 11px 'Space Mono',monospace; background:var(--s-gold); color:#fff; border-radius:10px; padding:3px 7px; }
  .sx-burst { position:absolute; left:50%; top:30%; width:0; height:0; pointer-events:none; }
  .sx-burst i { position:absolute; width:8px; height:14px; border-radius:2px; animation:sxfly 1.2s cubic-bezier(.2,.7,.3,1) forwards; }
  @keyframes sxfly { to { transform:translate(var(--x),var(--y)) rotate(var(--r)); opacity:0; } }
  @media (max-width:600px) {
    #submit-modal { align-items:stretch; }
    .sx { width:100%; height:100%; border-radius:0; }
    .sx-top { padding-top:calc(12px + env(safe-area-inset-top)); }
    .sx-q { font-size:30px; }
  }`;
  document.head.appendChild(css);

  var m = document.createElement('div');
  m.id = 'submit-modal';
  m.innerHTML = '<div class="sx" role="dialog" aria-modal="true" aria-label="Submit your work">' +
    '<div class="sx-top"><button class="sx-ib" id="sx-back" aria-label="Back" hidden>‹</button><div class="sx-bar"><i></i><b><img src="logo2.png" alt=""/></b></div><span class="sx-n" id="sx-n"></span><button class="sx-ib" onclick="trCloseSubmit()" aria-label="Close">✕</button></div>' +
    '<div class="sx-body" id="sx-body"></div>' +
    '<div class="sx-foot" id="sx-foot"></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click', function (e) { if (e.target === m) trCloseSubmit(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('open')) trCloseSubmit(); });
})();

/* ── account ── */
function trCfg() { return window.THEREIAM_CONFIG || {}; }
function trCanUpload() { var c = trCfg().cloudinary || {}; return !!(c.cloud && c.preset); }
function trMember() { try { return JSON.parse(localStorage.getItem('ips_member_auth') || 'null'); } catch (e) { return null; } }
function trMemberToken() {
  var a = trMember(), c = trCfg(); if (!a) return Promise.resolve(null);
  if (Date.now() < a.exp - 60000) return Promise.resolve(a);
  return fetch('https://securetoken.googleapis.com/v1/token?key=' + c.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.refreshToken) })
    .then(function (r) { return r.json(); }).then(function (j) { if (!j.id_token) return null; a.idToken = j.id_token; a.refreshToken = j.refresh_token; a.exp = Date.now() + (+j.expires_in || 3600) * 1000; try { localStorage.setItem('ips_member_auth', JSON.stringify(a)); } catch (e) {} return a; })
    .catch(function () { return null; });
}

/* ── the flow ── */
var TR_WORDS = ['Poetry', 'Spoken Word', 'Essay', 'Story'];
var TR_KINDS = [
  ['Photography', 'Photos', '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>'],
  ['Sighting', 'THEREIAM out', '<circle cx="12" cy="12" r="8.5"/><path d="M9 10v1M15 10v1M8.5 14.5c1.8 2 5.2 2 7 0"/>'],
  ['Music', 'A track', '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'],
  ['Podcast', 'An episode', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'],
  ['Poetry', 'Poems', '<path d="M4 20c4-1 6-4 7-8l6-8 3 3-8 6c-4 1-7 3-8 7z"/>', 1],
  ['Spoken Word', 'Performed', '<path d="M4 12h2M8 8v8M12 5v14M16 9v6M20 11v2"/>', 1],
  ['Essay', 'Long form', '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h4"/>', 1],
  ['Story', 'Fiction or true', '<path d="M4 5c3-1 5-1 8 1 3-2 5-2 8-1v14c-3-1-5-1-8 1-3-2-5-2-8-1z"/><path d="M12 6v14"/>', 1]
];
var TR_PROMPTS = ['The story behind it is…', 'I made this when…', 'Pay attention to…', 'This is for…'];
var TR = null;

function trKind() { var c = TR.cat; return { photo: c === 'Photography' || c === 'Sighting', audio: c === 'Music' || c === 'Podcast', words: TR_WORDS.indexOf(c) > -1 }; }
function trSteps() {
  if (!TR.mem) return ['login'];
  var k = TR.cat ? trKind() : {};
  return ['you', 'kind', 'name', k.words ? 'words' : k.audio ? 'audio' : 'photos', 'story', 'review'];
}
function trEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function trBuzz() { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} }
var TR_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function trOpenSubmit() {
  TR = { i: 0, mem: trMember(), cat: '', title: '', city: '', text: '', link: '', files: [], prompt: '', answer: '', credit: 'user', realName: '', acct: null };
  var mm = document.getElementById('submit-modal');
  if (mm.parentNode !== document.body) document.body.appendChild(mm);
  mm.classList.add('open'); document.documentElement.style.overflow = 'hidden';
  requestAnimationFrame(function () { requestAnimationFrame(function () { mm.classList.add('shown'); }); });
  document.getElementById('sx-body').innerHTML = '';
  if (TR.mem) {
    var c = trCfg();
    trMemberToken().then(function (a) {
      if (!a) { TR.mem = null; return {}; }
      return Promise.all([
        fetch(c.db + '/members/' + a.uid + '.json?auth=' + a.idToken).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
        fetch(c.db + '/profiles/' + a.uid + '.json').then(function (r) { return r.json(); }).catch(function () { return {}; })
      ]).then(function (r) { TR.acct = Object.assign({}, r[0] || {}, r[1] || {}); TR.acct.email = (r[0] && r[0].email) || a.email; TR.realName = TR.acct.name || ''; if (!TR.acct.username) TR.credit = TR.realName ? 'name' : 'anon'; });
    }).then(function () { trPaint(0); });
  } else trPaint(0);
}
function trCloseSubmit() {
  var mm = document.getElementById('submit-modal');
  mm.classList.remove('shown'); document.documentElement.style.overflow = '';
  setTimeout(function () { mm.classList.remove('open'); }, 280);
}

function trPaint(i, dir) {
  var S = trSteps(); TR.i = Math.max(0, Math.min(i, S.length - 1));
  var key = S[TR.i], body = document.getElementById('sx-body');
  var old = body.querySelector('.sx-step:not(.gone)');
  var el = document.createElement('div'); el.className = 'sx-step' + (old ? (dir === -1 ? ' left' : ' right') : '');
  el.innerHTML = trView(key); body.appendChild(el);
  if (old) { old.classList.add('gone', dir === -1 ? 'right' : 'left'); setTimeout(function () { old.remove(); }, 450); requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove('left', 'right'); }); }); }
  var pct = S.length > 1 ? (TR.i / (S.length - 1)) : 0;
  document.querySelector('#submit-modal .sx-bar i').style.width = (pct * 100) + '%';
  document.querySelector('#submit-modal .sx-bar b').style.left = (pct * 100) + '%';
  document.getElementById('sx-n').textContent = TR.mem ? (TR.i + 1) + '/' + S.length : '';
  var back = document.getElementById('sx-back'); back.hidden = TR.i === 0; back.onclick = function () { trPaint(TR.i - 1, -1); };
  trWire(key, el);
}

function trFoot(html) { document.getElementById('sx-foot').innerHTML = html; }
function trNext(ok, hint) {
  trFoot('<span class="sx-hint">' + (hint || '') + '</span><button class="sx-go" id="sx-go"' + (ok ? '' : ' disabled') + ' aria-label="Next">' + TR_ARROW + '</button>');
  document.getElementById('sx-go').onclick = function () { trBuzz(); trPaint(TR.i + 1, 1); };
}
function trOK(on) { var g = document.getElementById('sx-go'); if (g) g.disabled = !on; }

function trView(key) {
  var a = TR.acct || {}, k = TR.cat ? trKind() : {};
  if (key === 'login') return '<div class="sx-k">Submit your work</div><h2 class="sx-q">First, who’s sending it?</h2><p class="sx-sub">Log in or make an account so your piece is tied to you. You’ll track it in your account, and we’ll reach you at that email.</p>' +
    '<div class="sx-card"><div class="sx-me"><div class="sx-av"><img src="logo2.png" alt="" style="width:34px"/></div><div><b>One account</b><small>Your work, your email and your submissions all in one place.</small></div></div></div>';
  if (key === 'you') {
    var nm = a.username ? '@' + a.username : a.name || 'Your account';
    return '<div class="sx-k">Step one</div><h2 class="sx-q">This is you, right?</h2><p class="sx-sub">Your piece goes in under your account.</p>' +
      '<div class="sx-card"><div class="sx-me"><div class="sx-av"' + (a.photo ? ' style="background-image:url(\'' + trEsc(a.photo.replace('/upload/', '/upload/c_fill,g_face,w_120,h_120/')) + '\')"' : '') + '>' + (a.photo ? '' : trEsc((a.username || a.name || '?').charAt(0).toUpperCase())) + '</div><div><b>' + trEsc(nm) + '</b><small>' + trEsc(a.email || '') + '</small></div></div>' +
      '<div class="sx-lock">Private. We only use it to reach you about this piece.</div></div>' +
      '<div class="sx-card"><span class="sx-lab">Credit me as</span><div class="sx-chips">' +
      (a.username ? '<button class="sx-chip' + (TR.credit === 'user' ? ' on' : '') + '" data-cr="user">@' + trEsc(a.username) + '</button>' : '') +
      '<button class="sx-chip' + (TR.credit === 'name' ? ' on' : '') + '" data-cr="name">My name</button><button class="sx-chip' + (TR.credit === 'anon' ? ' on' : '') + '" data-cr="anon">Anonymous</button></div>' +
      '<input class="sx-in" id="sx-real" style="margin-top:14px;font-size:17px' + (TR.credit === 'name' ? '' : ';display:none') + '" placeholder="Your name" value="' + trEsc(TR.realName) + '" autocomplete="name"/></div>';
  }
  if (key === 'kind') {
    var tile = function (x) { return '<button class="sx-kind' + (TR.cat === x[0] ? ' on' : '') + '" data-k="' + x[0] + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + x[2] + '</svg><b>' + x[0] + '</b><small>' + x[1] + '</small></button>'; };
    return '<div class="sx-k">Step two</div><h2 class="sx-q">What are you bringing?</h2><p class="sx-sub">Tap one. We’ll put it where it belongs.</p>' +
      '<div class="sx-kinds">' + TR_KINDS.filter(function (x) { return !x[3]; }).map(tile).join('') + '</div><div class="sx-grp">Words</div><div class="sx-kinds">' + TR_KINDS.filter(function (x) { return x[3]; }).map(tile).join('') + '</div>';
  }
  if (key === 'name') return '<div class="sx-k">' + trEsc(TR.cat) + '</div><h2 class="sx-q">Give it a name.</h2><p class="sx-sub">What should it be called in the archive?</p>' +
    '<div class="sx-card"><input class="sx-in" id="sx-title" maxlength="120" placeholder="Title" value="' + trEsc(TR.title) + '" autocomplete="off"/></div>' +
    (k.photo ? '<div class="sx-card"><span class="sx-lab">Where was this?</span><input class="sx-in" id="sx-city" maxlength="80" placeholder="City, State" value="' + trEsc(TR.city) + '" autocomplete="off"/></div>' : '');
  if (key === 'words') return '<div class="sx-k">' + trEsc(TR.cat) + '</div><h2 class="sx-q">Let’s read it.</h2><p class="sx-sub">Paste or write it. Line breaks stay exactly how you put them.</p>' +
    '<div class="sx-card"><textarea class="sx-ta" id="sx-text" placeholder="Start here…">' + trEsc(TR.text) + '</textarea></div>' +
    '<div class="sx-card"><span class="sx-lab">A recording or document, optional</span>' + trFileRow('audio/*,.pdf,.txt,.doc,.docx', 'Add a file') + '</div>';
  if (key === 'audio') return '<div class="sx-k">' + trEsc(TR.cat) + '</div><h2 class="sx-q">Let’s hear it.</h2><p class="sx-sub">' + (trCanUpload() ? 'Upload the file, or link to where it lives.' : 'Link to where it lives. Make sure it’s public.') + '</p>' +
    (trCanUpload() ? '<div class="sx-card">' + trFileRow('audio/*,video/*', 'Upload audio', 'MP3, WAV or M4A, up to 100 MB') + '</div>' : '') +
    '<div class="sx-card"><span class="sx-lab">Link</span><input class="sx-in" id="sx-link" type="url" inputmode="url" placeholder="SoundCloud, Spotify, YouTube…" value="' + trEsc(TR.link) + '" autocomplete="off" style="font-size:17px"/></div>';
  if (key === 'photos') {
    var slots = ''; for (var i = 0; i < 6; i++) { var f = TR.files[i]; slots += f ? '<div class="sx-slot has" style="background-image:url(\'' + f._url + '\')">' + (f._url ? '' : '<span class="nm">' + trEsc(f.name) + '</span>') + '<button class="x" data-rm="' + i + '" aria-label="Remove">✕</button></div>' : '<label class="sx-slot"><span class="pl">+</span><input type="file" accept="image/*,.heic,.heif" multiple hidden data-add/></label>'; }
    return '<div class="sx-k">' + trEsc(TR.cat) + '</div><h2 class="sx-q">Add your photos.</h2><p class="sx-sub">Up to six. Full quality is fine, we’ll size them for the web.</p><div class="sx-slots">' + slots + '</div>';
  }
  if (key === 'story') return '<div class="sx-k">Almost there</div><h2 class="sx-q">Tell us the story.</h2><p class="sx-sub">Pick a prompt and finish the sentence. Skip it if you want.</p>' +
    '<div class="sx-prompts">' + TR_PROMPTS.map(function (p) { return '<button class="sx-prompt' + (TR.prompt === p ? ' on' : '') + '" data-p="' + trEsc(p) + '">' + trEsc(p) + '</button>'; }).join('') + '</div>' +
    '<div class="sx-card" id="sx-ans"' + (TR.prompt ? '' : ' hidden') + '><div class="sx-pq">' + trEsc(TR.prompt) + '</div><textarea class="sx-ta sm" id="sx-answer" maxlength="600" placeholder="Your answer">' + trEsc(TR.answer) + '</textarea></div>';
  if (key === 'review') {
    var img = TR.files[0] && TR.files[0]._url;
    var by = TR.credit === 'anon' ? 'Anonymous' : TR.credit === 'name' ? (TR.realName || 'You') : '@' + (a.username || '');
    return '<div class="sx-k">Last look</div><h2 class="sx-q">Ready to send?</h2><p class="sx-sub">This is how it’ll look to us.</p>' +
      '<div class="sx-card sx-rv">' + (img ? '<div class="sx-rv-img" style="background-image:url(\'' + img + '\')"></div>' : '') +
      '<div class="sx-rv-tx"><div class="sx-rv-k">' + trEsc(TR.cat) + (TR.city ? ' · ' + trEsc(TR.city) : '') + (TR.files.length > 1 ? ' · ' + TR.files.length + ' photos' : '') + '</div><div class="sx-rv-t">' + trEsc(TR.title || 'Untitled') + '</div><div class="sx-rv-by">by ' + trEsc(by) + '</div>' +
      (TR.text ? '<div class="sx-rv-ex">' + trEsc(TR.text) + '</div>' : '') + (TR.link ? '<div class="sx-rv-by" style="margin-top:10px">↗ ' + trEsc(TR.link) + '</div>' : '') +
      (!img && TR.files.length ? '<div class="sx-rv-by" style="margin-top:10px">Attached: ' + trEsc(TR.files.map(function (f) { return f.name; }).join(', ')) + '</div>' : '') +
      (TR.prompt && TR.answer ? '<div class="sx-rv-q"><b>' + trEsc(TR.prompt) + '</b><p>' + trEsc(TR.answer) + '</p></div>' : '') + '</div></div>' +
      '<div class="sx-err" id="sx-err"></div><p class="sx-fine">By sending, you confirm it’s yours and that In Plain Sight may feature it with credit. Ask us to take it down any time.</p>';
  }
  return '';
}
function trFileRow(accept, label, sub) {
  var f = TR.files.filter(function (x) { return !x._img; })[0];
  return '<label class="sx-file"><span class="pl">' + (f ? '✓' : '+') + '</span><span><b>' + trEsc(f ? f.name : label) + '</b><small>' + trEsc(f ? (f.size / 1048576).toFixed(1) + ' MB · tap to change' : sub || 'Optional') + '</small></span><input type="file" accept="' + accept + '" hidden data-one/></label>';
}

function trWire(key, el) {
  var $$ = function (s) { return el.querySelector(s); };
  if (key === 'login') {
    trFoot('<button class="sx-big" id="sx-login">Log in or sign up</button>');
    document.getElementById('sx-login').onclick = function () {
      try { localStorage.setItem('ips_submit_resume', '1'); } catch (e) {}
      trCloseSubmit();
      if (window.IPSMembers && IPSMembers.go) IPSMembers.go(); else location.href = 'index.html#member';
    };
    return;
  }
  if (key === 'you') {
    var real = $$('#sx-real');
    var check = function () { trOK(TR.credit !== 'name' || !!TR.realName.trim()); };
    el.querySelectorAll('[data-cr]').forEach(function (b) { b.onclick = function () { TR.credit = b.dataset.cr; el.querySelectorAll('[data-cr]').forEach(function (x) { x.classList.toggle('on', x === b); }); real.style.display = TR.credit === 'name' ? '' : 'none'; if (TR.credit === 'name') real.focus(); trBuzz(); check(); }; });
    real.oninput = function () { TR.realName = real.value; check(); };
    trNext(true, 'Looks right?'); check(); return;
  }
  if (key === 'kind') {
    trNext(!!TR.cat);
    el.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () {
      var was = TR.cat; TR.cat = b.dataset.k; if (was && trKindKey(was) !== trKindKey(TR.cat)) { TR.files = []; TR.text = TR.text; }
      el.querySelectorAll('[data-k]').forEach(function (x) { x.classList.toggle('on', x === b); }); trBuzz();
      setTimeout(function () { trPaint(TR.i + 1, 1); }, 260);
    }; });
    return;
  }
  if (key === 'name') {
    var t = $$('#sx-title'), c = $$('#sx-city');
    var ok = function () { trOK(!!TR.title.trim()); };
    t.oninput = function () { TR.title = t.value; ok(); }; if (c) c.oninput = function () { TR.city = c.value; };
    t.onkeydown = function (e) { if (e.key === 'Enter' && TR.title.trim()) { e.preventDefault(); if (c) c.focus(); else document.getElementById('sx-go').click(); } };
    trNext(!!TR.title.trim()); setTimeout(function () { t.focus(); }, 380); return;
  }
  if (key === 'words') {
    var tx = $$('#sx-text'); tx.oninput = function () { TR.text = tx.value; trOK(!!TR.text.trim()); };
    trWireOne(el); trNext(!!TR.text.trim()); return;
  }
  if (key === 'audio') {
    var ln = $$('#sx-link'); var ok2 = function () { trOK(!!(TR.link.trim() || TR.files.length)); };
    ln.oninput = function () { TR.link = ln.value; ok2(); };
    trWireOne(el, ok2); trNext(!!(TR.link.trim() || TR.files.length)); return;
  }
  if (key === 'photos') {
    el.querySelectorAll('[data-add]').forEach(function (inp) { inp.onchange = function () {
      var room = 6 - TR.files.length;
      Array.from(inp.files).slice(0, room).forEach(function (f) { f._img = true; try { f._url = /\.(heic|heif)$/i.test(f.name) ? '' : URL.createObjectURL(f); } catch (e) { f._url = ''; } TR.files.push(f); });
      trBuzz(); trRepaint();
    }; });
    el.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { TR.files.splice(+b.dataset.rm, 1); trRepaint(); }; });
    trNext(TR.files.length > 0, TR.files.length ? TR.files.length + ' of 6' : ''); return;
  }
  if (key === 'story') {
    el.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () {
      TR.prompt = TR.prompt === b.dataset.p ? '' : b.dataset.p; el.querySelectorAll('[data-p]').forEach(function (x) { x.classList.toggle('on', x.dataset.p === TR.prompt); });
      var box = $$('#sx-ans'); box.hidden = !TR.prompt; box.querySelector('.sx-pq').textContent = TR.prompt; if (TR.prompt) box.querySelector('textarea').focus(); trBuzz();
    }; });
    var an = $$('#sx-answer'); an.oninput = function () { TR.answer = an.value; };
    trNext(true, 'Optional'); return;
  }
  if (key === 'review') {
    trFoot('<button class="sx-send" id="sx-send"><i></i><span>Send it</span></button>');
    document.getElementById('sx-send').onclick = trSubmit; return;
  }
}
function trKindKey(c) { return c === 'Photography' || c === 'Sighting' ? 'p' : c === 'Music' || c === 'Podcast' ? 'a' : 'w'; }
function trWireOne(el, after) {
  var inp = el.querySelector('[data-one]'); if (!inp) return;
  inp.onchange = function () { var f = inp.files[0]; if (!f) return; TR.files = [f]; trBuzz(); trRepaint(); if (after) after(); };
}
function trRepaint() {
  var S = trSteps(), el = document.querySelector('#sx-body .sx-step:not(.gone)'); if (!el) return;
  var y = el.scrollTop; el.innerHTML = trView(S[TR.i]); el.scrollTop = y; trWire(S[TR.i], el);
}

/* ── sending ── */
function trShrink(file, max, q) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () { var r = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', q)); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('unreadable image')); };
    img.src = url;
  });
}
function trUpload(fileOrData, onProg) {
  var c = trCfg().cloudinary || {};
  return new Promise(function (resolve, reject) {
    var fd = new FormData(); fd.append('file', fileOrData); fd.append('upload_preset', c.preset); fd.append('folder', 'submissions');
    var x = new XMLHttpRequest(); x.open('POST', 'https://api.cloudinary.com/v1_1/' + c.cloud + '/auto/upload');
    x.upload.onprogress = function (e) { if (e.lengthComputable && onProg) onProg(e.loaded / e.total); };
    x.onload = function () { try { var j = JSON.parse(x.responseText); j.secure_url ? resolve(j.secure_url) : reject(new Error((j.error && j.error.message) || 'upload failed')); } catch (e) { reject(e); } };
    x.onerror = function () { reject(new Error('network')); }; x.send(fd);
  });
}
async function trSubmit() {
  var err = document.getElementById('sx-err'), btn = document.getElementById('sx-send'), fill = btn.querySelector('i'), lab = btn.querySelector('span');
  var k = trKind(), files = TR.files || [], link = (TR.link || '').trim(), a = TR.acct || {};
  if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
  var big = files.filter(function (f) { return !f._img && f.size > 100 * 1048576; });
  if (big.length) { err.textContent = big[0].name + ' is over 100 MB. Use a link instead.'; return; }
  if (!files.every(function (f) { return f._img || trCanUpload(); }) && !link && !k.words) { err.textContent = 'File uploads for this open soon. Add a link instead.'; return; }
  err.textContent = ''; btn.disabled = true; lab.textContent = 'Sending…'; fill.style.width = '6%';
  try {
    var mem = await trMemberToken(); if (!mem) throw new Error('auth');
    var out = [], n = files.length || 1;
    for (var i = 0; i < files.length; i++) {
      var f = files[i], rec = { name: f.name, type: f.type || '', size: f.size };
      var step = function (p) { fill.style.width = Math.round(((i + p) / n) * 86 + 6) + '%'; };
      if (f._img || (f.type || '').indexOf('image/') === 0) {
        var data = null; try { data = await trShrink(f, 1800, 0.84); } catch (x) { data = null; }
        if (trCanUpload()) rec.url = await trUpload(data || f, step);
        else if (data) rec.data = await trShrink(f, 1400, 0.8);
        else throw new Error('format');
      } else if (trCanUpload()) rec.url = await trUpload(f, step);
      else continue;
      out.push(rec); step(1);
    }
    var credit = TR.credit === 'anon' ? 'Anonymous' : TR.credit === 'name' ? (TR.realName.trim() || a.name || 'Member') : '@' + (a.username || '');
    var note = TR.prompt && TR.answer.trim() ? TR.prompt + ' ' + TR.answer.trim() : '';
    var sub = { name: credit.slice(0, 120), email: a.email || mem.email, category: TR.cat, title: TR.title.trim(), city: (TR.city || '').trim(), text: (TR.text || '').replace(/\s+$/, ''),
      note: note, link: link, files: out, status: 'new', createdAt: new Date().toISOString(), page: location.pathname, uid: mem.uid };
    if (a.username) sub.username = a.username;
    var r = await fetch(trCfg().db + '/submissions.json?auth=' + mem.idToken, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub) });
    if (!r.ok) throw new Error('save');
    fill.style.width = '100%';
    var count = 1;
    try { var q = await fetch(trCfg().db + '/submissions.json?orderBy=%22uid%22&equalTo=%22' + encodeURIComponent(mem.uid) + '%22&auth=' + mem.idToken); var d = q.ok ? await q.json() : null; count = Object.keys(d || {}).length || 1; } catch (e) {}
    trDone(sub, count);
  } catch (e) {
    err.textContent = e && e.message === 'format' ? 'That photo format isn’t supported here. Try a JPG or PNG.' : e && e.message === 'auth' ? 'You were signed out. Close this, log in, and try again.' : 'That didn’t go through. Check your connection and try again.';
    btn.disabled = false; lab.textContent = 'Send it'; fill.style.width = '0';
  }
}
function trDone(sub, count) {
  var body = document.getElementById('sx-body');
  body.innerHTML = '<div class="sx-step"><div class="sx-done"><div class="sm"><img src="logo2.png" alt=""/></div><h3>Sent.</h3><p>We read every piece by hand. If it’s picked for the archive, you’ll get a notification and an email at ' + trEsc(sub.email) + '.</p>' +
    '<div class="sx-badge"><em>No. ' + String(count).padStart(3, '0') + '</em>' + (count === 1 ? 'Your first submission' : 'Submissions sent: ' + count) + '</div></div><div class="sx-burst" id="sx-burst"></div></div>';
  document.querySelector('#submit-modal .sx-bar i').style.width = '100%'; document.querySelector('#submit-modal .sx-bar b').style.left = '100%';
  document.getElementById('sx-n').textContent = ''; document.getElementById('sx-back').hidden = true;
  var b = document.getElementById('sx-burst'), cols = ['#b8841f', '#1a1612', '#e2b45a', '#d9cbb0'];
  for (var i = 0; i < 36; i++) { var p = document.createElement('i'), ang = Math.random() * Math.PI * 2, d = 120 + Math.random() * 180; p.style.background = cols[i % 4]; p.style.setProperty('--x', Math.cos(ang) * d + 'px'); p.style.setProperty('--y', Math.sin(ang) * d + 120 + 'px'); p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg'); b.appendChild(p); }
  try { navigator.vibrate && navigator.vibrate([10, 40, 14]); } catch (e) {}
  trFoot('<button class="sx-big alt" id="sx-more">Send another</button><button class="sx-big" id="sx-track">Track it</button>');
  document.getElementById('sx-more').onclick = trOpenSubmit;
  document.getElementById('sx-track').onclick = function () {
    trCloseSubmit();
    try { localStorage.setItem('ips_open_tab', 'submissions'); } catch (e) {}
    if (window.IPSMembers && IPSMembers.go) { IPSMembers.go(); } else location.href = 'index.html?tab=submissions#member';
  };
}
