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
  .sx { position:relative; width:min(540px,100%); height:min(720px,calc(100dvh - 40px)); background:#f5f2eb; border-radius:16px; overflow:hidden; display:flex; flex-direction:column; transform:translateY(20px); transition:transform .35s cubic-bezier(.32,.72,0,1); }
  #submit-modal.shown .sx { transform:none; }
  .sx-top { flex:none; display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid var(--r); }
  .sx-top b { font-size:16px; font-weight:600; }
  .sx-x { width:72px; height:40px; border:0; background:none; text-align:left; padding:0; font-size:16px !important; }
  .sx-send { min-width:72px; height:36px; border:0; border-radius:18px; padding:0 16px; background:var(--i); color:#f5f2eb !important; font-weight:600 !important; font-size:15px !important; transition:opacity .2s; }
  .sx-send:disabled { opacity:.25; cursor:default; }
  .sx-prog { height:2px; background:var(--i); width:0; transition:width .3s; margin-top:-1px; flex:none; }
  .sx-body { flex:1; overflow-y:auto; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; padding:0 16px calc(30px + env(safe-area-inset-bottom)); display:flex; flex-direction:column; }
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
  .sx-in.t { font-weight:600; font-size:20px; }
  .sx-in::placeholder, .sx-ta::placeholder { color:var(--d); }
  .sx-ta { resize:none; flex:1 0 auto; min-height:220px; font-size:17px; line-height:1.6; }
  .sx-row { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:54px; border:0; border-top:1px solid var(--r); font-size:15px; flex:none; cursor:pointer; }
  .sx-row span:last-child { color:var(--m); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .sx-in + .sx-row, .sx-real:not([hidden]) + .sx-note { border-top:0; }
  .sx-cr { display:flex; gap:16px; cursor:default; justify-content:flex-start; overflow-x:auto; scrollbar-width:none; }
  .sx-cr button { border:0; background:none; padding:6px 0; white-space:nowrap; color:var(--d) !important; font-size:15px !important; }
  .sx-cr button.on { color:var(--i) !important; font-weight:600 !important; }
  .sx-note { font-size:12.5px; line-height:1.5; color:var(--d); margin:12px 0 0; flex:none; }
  .sx-err { font-size:14px; color:#a33a2b; margin:12px 0 0; flex:none; } .sx-err:empty { display:none; }
  .sx-mid { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:10px; padding-bottom:60px; }
  .sx-mid img { width:64px; margin-bottom:10px; } .sx-mid b { font-size:20px; font-weight:600; } .sx-mid span { font-size:15px; color:var(--m); max-width:270px; line-height:1.5; }
  .sx-mid button { margin-top:14px; height:44px; padding:0 24px; border:0; border-radius:22px; background:var(--i); color:#f5f2eb !important; font-weight:600 !important; }
  @media (max-width:600px) { #submit-modal { align-items:stretch; } .sx { width:100%; height:100%; border-radius:0; } .sx-top { padding-top:calc(12px + env(safe-area-inset-top)); } }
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
  m.innerHTML = '<div class="sx" role="dialog" aria-modal="true" aria-label="Add something"><div class="sx-top"><button class="sx-x" onclick="trCloseSubmit()">Cancel</button><b id="sx-name"></b><button class="sx-send" id="sx-send" disabled>Send</button></div><div class="sx-prog" id="sx-prog"></div><div class="sx-body" id="sx-body"></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click', function (e) { if (e.target === m) trCloseSubmit(); });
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
  Story: trIc('<path d="M12 6.5C10 5 7 4.6 4 5v13.5c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.500V5c-3-.4-6 0-8 1.500zM12 6.500V20"/>'),
  talk: trIc('<path d="M4 5h16v11.500h-8L7.5 20v-3.500H4z"/>'),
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
  TR = { mem: trMember(), cat: opts.cat, title: '', city: '', text: '', files: [], credit: 'user', realName: '', acct: null };
  if (opts.files) trAddImgs(opts.files);
  var k = trKind();
  if (k.words || k.talk) try { var d = JSON.parse(localStorage.getItem(trDraftKey()) || '{}'); TR.title = d.title || ''; TR.text = d.text || ''; } catch (e) {}
  var mm = document.getElementById('submit-modal');
  if (mm.parentNode !== document.body) document.body.appendChild(mm);
  mm.classList.add('open'); document.documentElement.style.overflow = 'hidden';
  requestAnimationFrame(function () { requestAnimationFrame(function () { mm.classList.add('shown'); }); });
  trPaint(); if (!TR.mem) return;
  var c = trCfg(), mine = TR;
  trMemberToken().then(function (a) {
    if (!a) { mine.mem = null; return; }
    return Promise.all([
      fetch(c.db + '/members/' + a.uid + '.json?auth=' + a.idToken).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
      fetch(c.db + '/profiles/' + a.uid + '.json').then(function (r) { return r.json(); }).catch(function () { return {}; })
    ]).then(function (r) { mine.acct = Object.assign({}, r[0] || {}, r[1] || {}); mine.acct.email = (r[0] && r[0].email) || a.email; mine.realName = mine.acct.name || ''; if (!mine.acct.username) mine.credit = mine.realName ? 'name' : 'anon'; });
  }).then(function () { if (TR !== mine) return; if (!mine.mem || (k.talk && !(mine.acct && mine.acct.username))) trPaint(); else { trPaintCredit(); trCheck(); } });
}
function trCloseSubmit() {
  var mm = document.getElementById('submit-modal');
  mm.classList.remove('shown'); document.documentElement.style.overflow = '';
  setTimeout(function () { mm.classList.remove('open'); }, 260);
}
function trCredit() { var a = TR.acct || {}; return TR.credit === 'anon' ? 'Anonymous' : TR.credit === 'name' ? (TR.realName.trim() || a.name || 'Member') : '@' + (a.username || ''); }
function trOK() { var k = trKind(); return !!TR.acct && !TR.busy && (k.photo ? TR.files.length > 0 : k.talk ? !!TR.title.trim() : !!(TR.title.trim() && TR.text.trim())) && !(TR.credit === 'name' && !TR.realName.trim()); }
function trCheck() { document.getElementById('sx-send').disabled = !trOK(); }
function trMid(t, s, b, fn) {
  var body = document.getElementById('sx-body'), send = document.getElementById('sx-send'); send.style.visibility = 'hidden';
  body.innerHTML = '<div class="sx-mid"><img src="logo2.png" alt=""/><b>' + t + '</b>' + (s ? '<span>' + s + '</span>' : '') + '<button>' + b + '</button></div>'; body.querySelector('button').onclick = fn;
}
function trPaint() {
  var k = trKind(), body = document.getElementById('sx-body'), send = document.getElementById('sx-send');
  document.getElementById('sx-name').textContent = k.photo ? 'Photo' : k.talk ? 'Community' : TR.cat === 'Poetry' ? 'Poem' : TR.cat === 'Spoken Word' ? 'Spoken word' : TR.cat;
  document.getElementById('sx-prog').style.width = '0'; send.style.visibility = ''; send.textContent = k.talk ? 'Post' : 'Send'; send.onclick = trSubmit;
  var home = function () { trCloseSubmit(); if (window.IPSMembers && IPSMembers.go) IPSMembers.go(); else location.href = 'index.html#member'; };
  if (!TR.mem) return trMid('Log in to share', '', 'Log in or sign up', function () { try { localStorage.setItem('ips_submit_resume', '1'); } catch (e) {} home(); });
  if (k.talk && TR.acct && !TR.acct.username) return trMid('Pick a username first', 'It’s the name people see in Community.', 'Go to my profile', home);
  body.innerHTML = k.photo ?
    '<div class="sx-ph" id="sx-ph"></div><input class="sx-in" id="sx-title" maxlength="120" placeholder="Caption" autocomplete="off"/><input class="sx-in" id="sx-city" maxlength="80" placeholder="City" autocomplete="off"/>' :
    '<input class="sx-in t" id="sx-title" maxlength="' + (k.talk ? 200 : 120) + '" placeholder="Title" autocomplete="off"/><textarea class="sx-ta' + (k.talk ? ' talk' : '') + '" id="sx-text" maxlength="' + (k.talk ? 20000 : 40000) + '" placeholder="' + (k.talk ? 'Ask, tell a story, start something' : 'Write or paste it here') + '"></textarea>' + (k.talk && trCanUpload() ? '<div class="sx-ph" id="sx-ph"></div>' : '') +
    (k.words && trCanUpload() ? '<label class="sx-row"><span>Add a recording or file</span><span id="sx-fn"></span><input type="file" accept="audio/*,.pdf,.txt,.doc,.docx" hidden id="sx-file"/></label>' : '');
  if (!k.talk) body.innerHTML += '<div class="sx-row sx-cr" id="sx-cr"></div><input class="sx-in sx-real" id="sx-real" maxlength="80" placeholder="Your name" autocomplete="name" hidden/><p class="sx-note">We look at everything before it goes up. Only send work that’s yours.</p>';
  body.insertAdjacentHTML('beforeend', '<div class="sx-err" id="sx-err" role="alert"></div>');
  var $ = function (i) { return document.getElementById(i); }, t = $('sx-title'), c = $('sx-city'), x = $('sx-text'), f = $('sx-file');
  var draft = function () { if (!k.photo) try { localStorage.setItem(trDraftKey(), JSON.stringify({ title: TR.title, text: TR.text })); } catch (e) {} };
  t.value = TR.title; t.oninput = function () { TR.title = t.value; draft(); trCheck(); };
  if (c) c.oninput = function () { TR.city = c.value; };
  if (x) { var grow = function () { var y = body.scrollTop; x.style.height = 'auto'; x.style.height = x.scrollHeight + 'px'; body.scrollTop = y; }; x.value = TR.text; x.oninput = function () { TR.text = x.value; grow(); draft(); trCheck(); }; setTimeout(grow, 30); t.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); x.focus(); } }; }
  if (f) f.onchange = function () { if (!f.files[0]) return; TR.files = [f.files[0]]; $('sx-fn').textContent = f.files[0].name; };
  if (k.photo || k.talk) trPaintPics();
  trPaintCredit(); trCheck();
}
function trPaintPics() {
  var box = document.getElementById('sx-ph'); if (!box) return;
  box.innerHTML = TR.files.map(function (f, i) { return '<div>' + (f._url ? '<img src="' + f._url + '" alt="Photo ' + (i + 1) + '"/>' : '<div class="nm" style="height:100%">' + trEsc(f.name) + '</div>') + '<button class="x" data-rm="' + i + '" aria-label="Remove photo">' + TR_I.x + '</button></div>'; }).join('') +
    (TR.files.length < 6 ? '<label class="sx-add" aria-label="Add photos">' + TR_I.plus + '<input type="file" accept="image/*,.heic,.heif" multiple hidden/></label>' : '');
  box.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { TR.files.splice(+b.dataset.rm, 1); trPaintPics(); trCheck(); }; });
  var i = box.querySelector('input'); if (i) i.onchange = function () { trAddImgs(i.files); trPaintPics(); trCheck(); };
}
function trPaintCredit() {
  var box = document.getElementById('sx-cr'), real = document.getElementById('sx-real'); if (!box) return; var a = TR.acct || {};
  box.innerHTML = [a.username ? ['user', trEsc(a.username)] : 0, ['name', 'My name'], ['anon', 'Anonymous']].filter(Boolean).map(function (x) { return '<button data-cr="' + x[0] + '"' + (TR.credit === x[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '</button>'; }).join('');
  real.hidden = TR.credit !== 'name'; real.value = TR.realName; real.oninput = function () { TR.realName = real.value; trCheck(); };
  box.querySelectorAll('button').forEach(function (b) { b.onclick = function () { TR.credit = b.dataset.cr; trPaintCredit(); trCheck(); }; });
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
  err.textContent = ''; TR.busy = true; btn.disabled = true; btn.textContent = k.talk ? 'Posting' : 'Sending'; fill.style.width = '6%';
  try {
    if (k.talk) {
      var up = [];
      for (var j = 0; j < files.length; j++) { var d = null; try { d = await trShrink(files[j], 1800, 0.84); } catch (x) { d = null; } up.push(await trUpload(d || files[j], function (p) { fill.style.width = Math.round(((j + p) / files.length) * 80 + 8) + '%'; })); }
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
