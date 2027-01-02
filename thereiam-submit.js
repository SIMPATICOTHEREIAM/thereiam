/* ══════════════════════════════════════════════════════════════
   In Plain Sight — adding something
   A small menu (photos, words, or a forum post), then one plain screen.
   Tied to the signed-in account. Photos and words go to Firebase
   (/submissions) and show up in admin.html; forum posts go straight up.
   Music and podcasts are ours, so they can't be submitted.
══════════════════════════════════════════════════════════════ */
(function () {
  var css = document.createElement('style');
  css.textContent = `
  #submit-modal { --i:#1a1612; --m:rgba(26,22,18,.6); --d:rgba(26,22,18,.42); --r:rgba(26,22,18,.12);
    display:none; position:fixed; inset:0; z-index:9800; background:rgba(26,22,18,.4); align-items:center; justify-content:center; opacity:0; transition:opacity .25s; font-family:Inter,-apple-system,sans-serif; color:var(--i); }
  #submit-modal.open { display:flex; } #submit-modal.shown { opacity:1; }
  #submit-modal * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
  #submit-modal button { font:inherit; color:inherit; cursor:pointer; }
  .sx { position:relative; width:min(540px,100%); height:min(720px,calc(100dvh - 40px)); background:#fffdf9; border-radius:20px; overflow:hidden; display:flex; flex-direction:column; transform:translateY(20px); transition:transform .35s cubic-bezier(.32,.72,0,1); }
  #submit-modal.shown .sx { transform:none; }
  .sx-top { flex:none; display:flex; align-items:center; gap:10px; padding:12px 16px 8px; }
  .sx-x, .sx-who { border:0; background:#fff; box-shadow:0 0 0 1px rgba(26,22,18,.1), 0 3px 12px rgba(26,22,18,.06); height:44px; padding:0; }
  .sx-x { width:44px; border-radius:50%; display:grid; place-items:center; flex:none; } .sx-x svg { width:21px; height:21px; }
  .sx-who { display:flex; align-items:center; gap:9px; min-width:0; max-width:210px; padding:0 15px 0 8px; border-radius:22px; font-weight:500 !important; font-size:15px !important; visibility:hidden; }
  .sx-who.on { visibility:visible; } .sx-who:disabled { cursor:default; } .sx-who span.n { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .sx-who > svg { width:15px; height:15px; flex:none; margin-left:-2px; }
  .sx-who i { width:28px; height:28px; border-radius:50%; overflow:hidden; flex:none; display:grid; place-items:center; background:#1a1612; color:#f5f2eb; font:600 13px Inter,sans-serif; } .sx-who i img { width:100%; height:100%; object-fit:cover; }
  .sx-send { margin-left:auto; height:44px; border:0; border-radius:22px; padding:0 22px; background:var(--i); color:#f5f2eb !important; font-weight:600 !important; font-size:15.5px !important; transition:opacity .2s; flex:none; }
  .sx-send:disabled { opacity:.25; cursor:default; }
  .sx-tools { flex:none; display:flex; align-items:center; gap:4px; height:52px; margin:6px 16px calc(14px + env(safe-area-inset-bottom)); padding:0 10px; border-radius:26px; background:#f3efe6; box-shadow:0 4px 18px rgba(26,22,18,.08); align-self:flex-start; }
  .sx-tools[hidden] { display:none; } .kb .sx-tools { margin-bottom:10px; align-self:stretch; }
  .sx-tools > * { width:46px; height:44px; display:grid; place-items:center; border:0; background:none; padding:0; cursor:pointer; } .sx-tools svg { width:23px; height:23px; } .sx-tools input { display:none; }
  .sx-tools hr { width:1px; height:26px; margin:0 6px; border:0; background:rgba(26,22,18,.14); }
  .sx-tools b, .sx-tools em { font:700 19px Inter,sans-serif; } .sx-tools em { font-style:italic; font-weight:500; font-family:Georgia,serif; font-size:21px; }
  .sx-file { display:flex; align-items:center; gap:10px; margin-top:12px; font-size:14.5px; color:var(--m); flex:none; } .sx-file[hidden] { display:none; } .sx-file button { border:0; background:none; width:30px; height:30px; padding:7px; }
  .sx-prog { height:2px; background:var(--i); width:0; transition:width .3s; margin-top:-1px; flex:none; }
  .sx-body { flex:1; overflow-y:auto; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; padding:0 18px 20px; display:flex; flex-direction:column; }
  .sx-ph { display:flex; gap:8px; overflow-x:auto; scrollbar-width:none; margin:16px -16px 0; padding:0 16px; flex:none; }
  .sx-ph::-webkit-scrollbar { display:none; }
  .sx-ph > * { position:relative; flex:none; height:210px; }
  .sx-ph img { height:100%; width:auto; max-width:78vw; object-fit:cover; display:block; background:#e9e4d8; }
  .sx-ph .nm { width:150px; background:#e9e4d8; display:grid; place-items:center; padding:12px; font-size:12px; color:var(--m); overflow-wrap:anywhere; text-align:center; }
  .sx-ph .x { position:absolute; top:8px; right:8px; width:28px; height:28px; border:0; border-radius:50%; background:rgba(20,17,14,.6); color:#fff !important; display:grid; place-items:center; padding:0; }
  .sx-ph .x svg { width:14px; height:14px; }
  .sx-add { width:96px; border:1px solid var(--r); display:grid; place-items:center; cursor:pointer; }
  .sx-add svg { width:26px; height:26px; }
  .sx-in, .sx-ta { width:100%; border:0; border-radius:0; outline:none; background:none; color:var(--i); font:400 16px/1.5 Inter,-apple-system,sans-serif; padding:16px 0; margin:0; }
  .sx-in { border-bottom:1px solid var(--r); flex:none; }
  #submit-modal .sx-in.t { font-weight:700; font-size:26px !important; line-height:1.25; letter-spacing:-.015em; border-bottom:0; padding:18px 0 8px; resize:none; overflow:hidden; display:block; }
  .sx-in::placeholder, .sx-ta::placeholder { color:var(--d); }
  .sx-ta { resize:none; flex:1 0 auto; min-height:220px; font-size:17px; line-height:1.6; }
  .sx-ph:empty { display:none; } .sx-in[hidden] { display:none; }
  .sx-err { font-size:14px; color:#a33a2b; margin:12px 0 0; flex:none; } .sx-err:empty { display:none; }
  .sx-mid { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:10px; padding-bottom:60px; }
  .sx-mid img { width:64px; margin-bottom:10px; } .sx-mid b { font-size:20px; font-weight:600; } .sx-mid span { font-size:15px; color:var(--m); max-width:270px; line-height:1.5; }
  .sx-mid button { margin-top:14px; height:44px; padding:0 24px; border:0; border-radius:22px; background:var(--i); color:#f5f2eb !important; font-weight:600 !important; }
  @media (max-width:600px) { #submit-modal { align-items:stretch; background:#fffdf9; box-shadow:0 0 0 100vmax #fffdf9; } .sx { width:100%; height:100%; border-radius:0; } .sx-top { padding-top:calc(10px + env(safe-area-inset-top)); } }
  /* the + menu */
  .sxm-veil { position:fixed; inset:0; z-index:9790; }
  .sxm { position:fixed; z-index:9791; width:226px; transform-origin:100% 100%; transform:scale(.92); opacity:0; transition:transform .2s cubic-bezier(.2,.9,.3,1), opacity .15s; font-family:Inter,-apple-system,sans-serif; }
  .sxm.down { transform-origin:100% 0; } .sxm.on { transform:none; opacity:1; }
  .sxm-g { border-radius:12px; overflow:hidden; background:rgba(250,248,243,.86); -webkit-backdrop-filter:blur(24px) saturate(1.5); backdrop-filter:blur(24px) saturate(1.5); box-shadow:0 10px 40px rgba(26,22,18,.2); }
  .sxm-g + .sxm-g { margin-top:10px; }
  .sxm-i { position:relative; display:flex; align-items:center; gap:16px; width:100%; height:54px; padding:0 18px; border:0; border-bottom:1px solid rgba(26,22,18,.09); background:none; color:#1a1612; font:500 16px Inter,-apple-system,sans-serif; text-align:left; cursor:pointer; -webkit-tap-highlight-color:transparent; }
  .sxm-i:last-child { border-bottom:0; } .sxm-i:active, .sxm-i:hover { background:rgba(26,22,18,.05); }
  .sxm-i svg { width:21px; height:21px; flex:none; } .sxm-i input { display:none; }`;
  document.head.appendChild(css);
  var m = document.createElement('div'); m.id = 'submit-modal';
  m.innerHTML = '<div class="sx" role="dialog" aria-modal="true" aria-label="New post"><div class="sx-top"><button class="sx-x" aria-label="Close" onclick="trCloseSubmit()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button><button class="sx-who" id="sx-who"></button><button class="sx-send" id="sx-send" disabled>Post</button></div><div class="sx-prog" id="sx-prog"></div><div class="sx-body" id="sx-body"></div><div class="sx-tools" id="sx-tools" hidden></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click', function (e) { if (e.target === m) trCloseSubmit(); });
  // phones: the screen ends where the keyboard starts, so the tools sit right on top of it
  var vv = window.visualViewport;
  // while it's open the page behind is pinned in place, so only the post itself scrolls
  var lock = { on: false, y: 0, hash: '' };
  window.trLock = function (on) {
    var b = document.body.style; if (on === lock.on) return; lock.on = on;
    if (on) { lock.y = scrollY; lock.hash = location.hash; b.position = 'fixed'; b.top = -lock.y + 'px'; b.left = b.right = '0'; b.width = '100%'; }
    else { b.position = b.top = b.left = b.right = b.width = ''; window.scrollTo({ top: location.hash === lock.hash ? lock.y : 0, behavior: 'instant' }); }
  };
  var ty = 0, tx = 0;
  m.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; tx = e.touches[0].clientX; }, { passive: true });
  m.addEventListener('touchmove', function (e) {
    if (e.touches.length > 1) return; var dy = e.touches[0].clientY - ty, dx = e.touches[0].clientX - tx, b = e.target.closest('.sx-body');
    if (b && e.target.closest('.sx-ph') && Math.abs(dx) > Math.abs(dy)) return;
    if (!b || b.scrollHeight <= b.clientHeight + 1 || (dy > 0 && b.scrollTop <= 0) || (dy < 0 && b.scrollTop + b.clientHeight >= b.scrollHeight - 1)) { if (e.cancelable) e.preventDefault(); }
  }, { passive: false });
  // the keyboard slides in over a few frames: keep up with it
  ['focusin', 'focusout'].forEach(function (ev) { m.addEventListener(ev, function () { [0, 60, 150, 300, 500, 800].forEach(function (ms) { setTimeout(function () { trFit(); }, ms); }); }); });
  window.trFit = function () {
    if (!vv || !m.classList.contains('open') || !matchMedia('(pointer: coarse) and (max-width: 600px)').matches) { m.style.top = m.style.height = m.style.bottom = ''; m.classList.remove('kb'); return; }
if (lock.on && (scrollY || document.documentElement.scrollTop)) window.scrollTo(0, 0);
    m.style.bottom = 'auto'; m.style.top = vv.offsetTop + 'px'; m.style.height = vv.height + 'px'; m.classList.toggle('kb', innerHeight - vv.height > 120);
  };
  if (vv) { vv.addEventListener('resize', trFit); vv.addEventListener('scroll', trFit); }
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (document.querySelector('.sxm')) trCloseMenu(); else if (m.classList.contains('open')) trCloseSubmit(); });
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

/* ── the menu ── */
var TR_WORDS = ['Poetry', 'Spoken Word', 'Essay', 'Story'];
var TR = null;
function trEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function trIc(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
var TR_I = {
  cam: trIc('<path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>'),
  pics: trIc('<rect x="4" y="4" width="16" height="16"/><path d="m4 16 4.5-4.5 4 4 2.5-2.5 5 5"/><circle cx="15.5" cy="8.5" r="1.3"/>'),
  Poetry: trIc('<path d="M5 6h10M5 10h7M5 14h11M5 18h6"/>'),
  'Spoken Word': trIc('<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
  Essay: trIc('<path d="M6 3.5h8.5L18 7v13.5H6z"/><path d="M9 10h6M9 13.5h6M9 17h3.5"/>'),
  Story: trIc('<path d="M12 6.5C10 5 7 4.6 4 5v13.5c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5zM12 6.5V20"/>'),
  clip: trIc('<path d="M19.5 11.5 12 19a4.6 4.6 0 0 1-6.5-6.5l8-8a3.1 3.1 0 0 1 4.4 4.4l-8 8a1.6 1.6 0 0 1-2.2-2.2l7.2-7.2"/>'),
  talk: trIc('<path d="M4 5h16v11.5h-8L7.5 20v-3.5H4z"/>'),
  plus: trIc('<path d="M12 5v14M5 12h14"/>'), x: trIc('<path d="m6 6 12 12M18 6 6 18"/>')
};
function trCloseMenu() { var q = document.querySelector('.sxm'), v = document.querySelector('.sxm-veil'); if (v) v.remove(); if (q) { q.classList.remove('on'); setTimeout(function () { q.remove(); }, 180); } }
function trMenu(from, scope) {
  trCloseMenu(); var mem = trMember();
  var pick = function (ic, label, attrs, cat) { return mem ? '<label class="sxm-i">' + TR_I[ic] + label + '<input type="file" accept="image/*,.heic,.heif" ' + attrs + ' data-cat="' + cat + '"/></label>' : '<button class="sxm-i" data-c="' + cat + '">' + TR_I[ic] + label + '</button>'; };
  var photo = pick('cam', 'Take a photo', 'capture="environment"', 'Sighting') + pick('pics', 'Choose photos', 'multiple', 'Photography');
  var words = TR_WORDS.map(function (w) { return '<button class="sxm-i" data-c="' + w + '">' + TR_I[w] + (w === 'Poetry' ? 'Poem' : w === 'Spoken Word' ? 'Spoken word' : w) + '</button>'; }).join('');
  var talk = window.IPSForum && IPSForum.on() ? '<button class="sxm-i" data-c="Forum">' + TR_I.talk + 'Community post</button>' : '';
  var groups = scope === 'photo' ? [photo] : scope === 'words' ? [words] : [photo, words, talk];
  var v = document.createElement('div'); v.className = 'sxm-veil'; v.onclick = trCloseMenu; document.body.appendChild(v);
  var q = document.createElement('div'); q.className = 'sxm'; q.setAttribute('role', 'menu');
  q.innerHTML = groups.filter(Boolean).map(function (g) { return '<div class="sxm-g">' + g + '</div>'; }).join(''); document.body.appendChild(q);
  // opens out of whatever was tapped
  var r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null, w = 226, h = q.offsetHeight;
  if (r && (r.width || r.height)) {
    q.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w)) + 'px';
    if (r.top > innerHeight / 2) q.style.top = Math.max(12, r.top - h - 12) + 'px'; else { q.classList.add('down'); q.style.top = Math.min(innerHeight - h - 12, r.bottom + 10) + 'px'; }
  } else { q.style.left = (innerWidth - w) / 2 + 'px'; q.style.top = Math.max(12, (innerHeight - h) / 2) + 'px'; }
  requestAnimationFrame(function () { q.classList.add('on'); });
  q.querySelectorAll('button[data-c]').forEach(function (b) { b.onclick = function () { trCloseMenu(); trOpenSubmit({ cat: b.dataset.c }); }; });
  q.querySelectorAll('input[type=file]').forEach(function (i) { i.onchange = function () { if (!i.files.length) return; var f = Array.from(i.files); trCloseMenu(); trOpenSubmit({ cat: i.dataset.cat, files: f }); }; });
}

/* ── the one screen ── */
function trKind() { var c = TR.cat; return { photo: c === 'Photography' || c === 'Sighting', words: TR_WORDS.indexOf(c) > -1, talk: c === 'Forum' }; }
function trDraftKey() { return 'ips_draft_' + TR.cat; }
function trOpenSubmit(opts) {
  opts = opts && typeof opts === 'object' ? opts : {};
  if (!opts.cat) return trMenu(opts.from, opts.scope);
  TR = { mem: trMember(), cat: opts.cat, title: '', city: '', text: '', files: [], credit: 'user', realName: '', acct: null, edit: opts.edit || null };
  if (TR.edit) { TR.title = TR.edit.title; TR.text = TR.edit.text; TR.files = TR.edit.pics.map(function (u) { return { _img: true, _kept: u, _url: u.replace('/upload/', '/upload/c_limit,w_700,f_auto,q_auto/') }; }); TR.was = trState(); }
  if (opts.files) trAddImgs(opts.files);
  var k = trKind();
  if (!TR.edit && (k.words || k.talk)) try { var d = JSON.parse(localStorage.getItem(trDraftKey()) || '{}'); TR.title = d.title || ''; TR.text = d.text || ''; } catch (e) {}
  var mm = document.getElementById('submit-modal');
  if (mm.parentNode !== document.body) document.body.appendChild(mm);
  mm.classList.add('open'); document.documentElement.style.overflow = 'hidden'; trLock(true);
  requestAnimationFrame(function () { requestAnimationFrame(function () { mm.classList.add('shown'); }); });
  trPaint(); trFit(); if (!TR.mem) return;
  var c = trCfg(), mine = TR;
  trMemberToken().then(function (a) {
    if (!a) { mine.mem = null; return; }
    return Promise.all([
      fetch(c.db + '/members/' + a.uid + '.json?auth=' + a.idToken).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
      fetch(c.db + '/profiles/' + a.uid + '.json').then(function (r) { return r.json(); }).catch(function () { return {}; })
    ]).then(function (r) { mine.acct = Object.assign({}, r[0] || {}, r[1] || {}); mine.acct.email = (r[0] && r[0].email) || a.email; mine.realName = mine.acct.name || ''; if (!mine.acct.username) mine.credit = mine.realName ? 'name' : 'anon'; });
  }).then(function () { if (TR !== mine) return; if (!mine.mem || (k.talk && !(mine.acct && mine.acct.username))) trPaint(); else { trPaintCredit(); trCheck(); trTools(); } });
}
function trState() { return JSON.stringify([TR.title.trim(), TR.text.trim(), TR.files.map(function (f) { return f._kept || f.name; })]); }
function trCloseSubmit() {
  if (TR && TR.edit && !TR.done && !TR.busy && trState() !== TR.was && !confirm('Discard your changes?')) return;
  var mm = document.getElementById('submit-modal');
  mm.classList.remove('shown'); document.documentElement.style.overflow = ''; trLock(false);
  trCloseMenu(); if (document.activeElement && mm.contains(document.activeElement)) document.activeElement.blur();
  setTimeout(function () { mm.classList.remove('open'); trFit(); }, 260);
}
function trCredit() { var a = TR.acct || {}; return TR.credit === 'anon' ? 'Anonymous' : TR.credit === 'name' ? (TR.realName.trim() || a.name || 'Member') : '@' + (a.username || ''); }
function trOK() { var k = trKind(); return !!TR.acct && !TR.busy && !(TR.edit && trState() === TR.was) && (k.photo ? TR.files.length > 0 : k.talk ? !!TR.title.trim() : !!(TR.title.trim() && TR.text.trim())) && !(TR.credit === 'name' && !TR.realName.trim()); }
function trCheck() { document.getElementById('sx-send').disabled = !trOK(); }
function trMid(t, s, b, fn) {
  var body = document.getElementById('sx-body'), send = document.getElementById('sx-send'); send.style.visibility = 'hidden'; document.getElementById('sx-tools').hidden = true; document.getElementById('sx-who').classList.remove('on');
  body.innerHTML = '<div class="sx-mid"><img src="logo2.png" alt=""/><b>' + t + '</b>' + (s ? '<span>' + s + '</span>' : '') + '<button>' + b + '</button></div>'; body.querySelector('button').onclick = fn;
}
function trPaint() {
  var k = trKind(), body = document.getElementById('sx-body'), send = document.getElementById('sx-send');
  trTools(); trPaintCredit();
  document.getElementById('sx-prog').style.width = '0'; send.style.visibility = ''; send.textContent = TR.edit ? 'Save' : k.talk ? 'Post' : 'Send'; send.onclick = trSubmit;
  var home = function () { trCloseSubmit(); if (window.IPSMembers && IPSMembers.go) IPSMembers.go(); else location.href = 'index.html#member'; };
  if (!TR.mem) return trMid('Log in to share', '', 'Log in or sign up', function () { try { localStorage.setItem('ips_submit_resume', '1'); } catch (e) {} home(); });
  if (k.talk && TR.acct && !TR.acct.username) return trMid('Pick a username first', '', 'Go to my account', home);
  var what = TR.cat === 'Poetry' ? 'Poem' : TR.cat === 'Spoken Word' ? 'Spoken word' : k.talk ? 'Text' : TR.cat;
  body.innerHTML = k.photo ?
    '<div class="sx-ph" id="sx-ph"></div><input class="sx-in" id="sx-title" maxlength="120" placeholder="Caption" autocomplete="off"/><input class="sx-in" id="sx-city" maxlength="80" placeholder="City" autocomplete="off"/>' :
    '<textarea class="sx-in t" id="sx-title" rows="1" maxlength="' + (k.talk ? 200 : 120) + '" placeholder="Title" autocomplete="off"></textarea><textarea class="sx-ta' + (k.talk ? ' talk' : '') + '" id="sx-text" maxlength="' + (k.talk ? 19000 : 40000) + '" placeholder="' + what + '"></textarea>' +
    (k.talk ? '<div class="sx-ph" id="sx-ph"></div>' : '<div class="sx-file" id="sx-file" hidden><span></span><button aria-label="Remove file">' + TR_I.x + '</button></div>');
  if (!k.talk) body.innerHTML += '<input class="sx-in" id="sx-real" maxlength="80" placeholder="Your name" autocomplete="name" hidden/>';
  body.insertAdjacentHTML('beforeend', '<div class="sx-err" id="sx-err" role="alert"></div>');
  var $ = function (i) { return document.getElementById(i); }, t = $('sx-title'), c = $('sx-city'), x = $('sx-text'), f = $('sx-file');
  trTools.last = null; [t, c, x].forEach(function (i) { if (i) i.onfocus = function () { trTools.last = i; }; });
  if (!k.photo) (TR.edit && x ? x : t).focus({ preventScroll: true });
  var draft = function () { if (!k.photo && !TR.edit) try { localStorage.setItem(trDraftKey(), JSON.stringify({ title: TR.title, text: TR.text })); } catch (e) {} };
  var tall = function () { if (k.photo) return; if (/\n/.test(t.value)) t.value = t.value.replace(/\s*\n\s*/g, ' '); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  t.value = TR.title; setTimeout(tall, 0); t.oninput = function () { tall(); TR.title = t.value; draft(); trCheck(); };
  if (c) c.oninput = function () { TR.city = c.value; };
  if (x) { var grow = function () { var y = body.scrollTop; x.style.height = 'auto'; x.style.height = x.scrollHeight + 'px'; body.scrollTop = y; }; x.value = TR.text; x.oninput = function () { TR.text = x.value; grow(); draft(); trCheck(); }; setTimeout(grow, 30); t.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); x.focus(); } }; }
  if (f) f.querySelector('button').onclick = function () { TR.files = []; f.hidden = true; };
  if (k.photo || k.talk) trPaintPics();
  trPaintCredit(); trCheck();
}
function trPaintPics() {
  var box = document.getElementById('sx-ph'); if (!box) return;
  box.innerHTML = TR.files.map(function (f, i) { return '<div>' + (f._url ? '<img src="' + f._url + '" alt="Photo ' + (i + 1) + '"/>' : '<div class="nm" style="height:100%">' + trEsc(f.name) + '</div>') + '<button class="x" data-rm="' + i + '" aria-label="Remove photo">' + TR_I.x + '</button></div>'; }).join('') +
    (TR.files.length < 6 && trKind().photo ? '<label class="sx-add" aria-label="Add photos">' + TR_I.plus + '<input type="file" accept="image/*,.heic,.heif" multiple hidden/></label>' : '');
  box.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { TR.files.splice(+b.dataset.rm, 1); trPaintPics(); trCheck(); }; });
  var i = box.querySelector('input'); if (i) i.onchange = function () { trAddImgs(i.files); trPaintPics(); trCheck(); };
}
/* who it's from. Photos and words can go up under your name or as Anonymous; tap to switch */
function trPaintCredit() {
  var w = document.getElementById('sx-who'), real = document.getElementById('sx-real'), a = TR.acct || {}, talk = trKind().talk, n = TR.credit === 'anon' ? 'Anonymous' : TR.credit === 'name' ? (TR.realName.trim() || a.name || 'My name') : a.username || '';
  w.classList.toggle('on', !!(TR.mem && TR.acct && n)); w.disabled = talk;
  w.innerHTML = '<i>' + (TR.credit !== 'anon' && a.photo ? '<img alt="" src="' + trEsc(a.photo.replace('/upload/', '/upload/c_fill,g_face,w_80,h_80,f_auto,q_auto/')) + '"/>' : trEsc(n.charAt(0).toUpperCase())) + '</i><span class="n">' + trEsc(n) + '</span>' + (talk ? '' : trIc('<path d="M5.5 9 12 15.5 18.5 9"/>'));
  w.onclick = function () {
    trPop([a.username ? ['user', a.username] : 0, ['name', a.name || 'My name'], ['anon', 'Anonymous']].filter(Boolean).map(function (x) { return [x[1], function () { TR.credit = x[0]; trPaintCredit(); trCheck(); if (x[0] === 'name' && !TR.realName.trim()) real.focus(); }, TR.credit === x[0]]; }), w);
  };
  if (real) { real.hidden = TR.credit !== 'name' || !!a.name; real.value = TR.realName; real.oninput = function () { TR.realName = real.value; w.querySelector('.n').textContent = real.value || 'My name'; trCheck(); }; }
}
function trPop(items, from) {
  trCloseMenu(); var v = document.createElement('div'); v.className = 'sxm-veil'; v.style.zIndex = 9810; v.onclick = trCloseMenu; document.body.appendChild(v);
  var q = document.createElement('div'); q.className = 'sxm down'; q.style.zIndex = 9811; q.setAttribute('role', 'menu'); q.innerHTML = '<div class="sxm-g">' + items.map(function (x, i) { return '<button class="sxm-i" data-i="' + i + '" style="' + (x[2] ? 'font-weight:600' : '') + '">' + trEsc(x[0]) + '</button>'; }).join('') + '</div>'; document.body.appendChild(q);
  var r = from.getBoundingClientRect(); q.style.left = Math.max(12, Math.min(innerWidth - 238, r.left)) + 'px'; q.style.top = r.bottom + 8 + 'px'; q.style.transformOrigin = '20% 0'; requestAnimationFrame(function () { q.classList.add('on'); });
  q.querySelectorAll('button').forEach(function (b) { b.onclick = function () { trCloseMenu(); items[+b.dataset.i][1](); }; });
}
/* the bar above the keyboard */
function trTools() {
  var k = trKind(), t = document.getElementById('sx-tools'), up = trCanUpload(); t.hidden = true; t.innerHTML = ''; var em = window.IPSEmoji && IPSEmoji.on; if (!TR.mem || (!em && (k.photo || (k.words && !up))) || (k.talk && TR.acct && !TR.acct.username)) return;
  var pic = function (ic, label, at) { return '<label aria-label="' + label + '">' + TR_I[ic] + '<input type="file" ' + at + '/></label>'; };
  t.innerHTML = k.talk ? (up ? pic('pics', 'Add photos', 'accept="image/*,.heic,.heif" multiple') + pic('cam', 'Take a photo', 'accept="image/*" capture="environment"') + '<hr/>' : '') + '<button data-w="**" aria-label="Bold"><b>B</b></button><button data-w="*" aria-label="Italic"><em>i</em></button>'
    : k.photo || !up ? '' : pic('clip', 'Add a recording or file', 'accept="audio/*,.pdf,.txt,.doc,.docx"');
  // goes into whichever box you were last typing in
  if (em) t.appendChild(IPSEmoji.button(function () { var l = trTools.last; return l && l.isConnected && !l.hidden ? l : document.getElementById(k.photo ? 'sx-title' : 'sx-text'); }));
  t.hidden = false;
  t.querySelectorAll('input').forEach(function (i) { i.onchange = function () { if (!i.files.length) return; if (k.talk) { trAddImgs(i.files); trPaintPics(); } else { TR.files = [i.files[0]]; var f = document.getElementById('sx-file'); f.hidden = false; f.querySelector('span').textContent = i.files[0].name; } i.value = ''; trCheck(); }; });
  t.querySelectorAll('[data-w]').forEach(function (b) {
    b.onpointerdown = function (e) { e.preventDefault(); };   // keep the keyboard up
    b.onclick = function () { var x = document.getElementById('sx-text'), w = b.dataset.w, s = x.selectionStart, e = x.selectionEnd; if (document.activeElement !== x) { x.focus(); s = e = x.value.length; } x.setRangeText(w + x.value.slice(s, e) + w, s, e, 'end'); if (s === e) x.selectionStart = x.selectionEnd = s + w.length; x.dispatchEvent(new Event('input')); };
  });
}
function trAddImgs(list) {
  Array.from(list).slice(0, 6 - TR.files.length).forEach(function (f) { f._img = true; try { f._url = /\.(heic|heif)$/i.test(f.name) ? '' : URL.createObjectURL(f); } catch (e) { f._url = ''; } TR.files.push(f); });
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
  if (!trOK()) return;
  var err = document.getElementById('sx-err'), btn = document.getElementById('sx-send'), fill = document.getElementById('sx-prog');
  var k = trKind(), files = TR.files || [], a = TR.acct || {}, lab = btn.textContent;
  var big = files.filter(function (f) { return !f._img && f.size > 100 * 1048576; });
  if (big.length) { err.textContent = big[0].name + ' is over 100 MB.'; return; }
  err.textContent = ''; TR.busy = true; btn.disabled = true; btn.textContent = TR.edit ? 'Saving' : k.talk ? 'Posting' : 'Sending'; fill.style.width = '6%';
  try {
    if (k.talk) {
      var up = [];
      for (var j = 0; j < files.length; j++) { if (files[j]._kept) { up.push(files[j]._kept); continue; } var d = null; try { d = await trShrink(files[j], 1800, 0.84); } catch (x) { d = null; } up.push(await trUpload(d || files[j], function (p) { fill.style.width = Math.round(((j + p) / files.length) * 80 + 8) + '%'; })); }
      if (TR.edit) { await TR.edit.save(TR.title.trim(), TR.text.trim(), up); TR.done = true; trCloseSubmit(); return; }
      await IPSForum.post(TR.title.trim(), TR.text.trim(), up); fill.style.width = '100%';
      try { localStorage.removeItem(trDraftKey()); } catch (e) {}
      trCloseSubmit(); return;
    }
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
    var sub = { name: trCredit().slice(0, 120), email: a.email || mem.email, category: TR.cat, title: TR.title.trim() || (TR.cat === 'Sighting' ? 'Sighting' + (TR.city.trim() ? ' in ' + TR.city.trim() : '') : ''), city: TR.city.trim(), text: (TR.text || '').replace(/\s+$/, ''),
      note: '', link: '', files: out, status: 'new', createdAt: new Date().toISOString(), page: location.pathname, uid: mem.uid };
    if (a.username) sub.username = a.username;
    var r = await fetch(trCfg().db + '/submissions.json?auth=' + mem.idToken, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub) });
    if (!r.ok) throw new Error('save');
    fill.style.width = '100%'; try { localStorage.removeItem(trDraftKey()); } catch (e) {}
    try { navigator.vibrate && navigator.vibrate(10); } catch (e) {}
    trMid('Sent', 'You’ll hear from us when it’s up.', 'Done', trCloseSubmit);
  } catch (e) {
    TR.busy = false; fill.style.width = '0'; btn.textContent = lab; trCheck();
    err.textContent = e && e.message === 'format' ? 'That photo format isn’t supported here. Try a JPG or PNG.' : e && e.message === 'auth' ? 'You were signed out. Log in and try again.' : 'That didn’t go through. Check your connection and try again.';
  }
}
