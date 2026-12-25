/* ══════════════════════════════════════════════════════════════
   THEREIAM — Submission System
   Injects the "Submit Your Work" modal into any page.
   Submissions go to Firebase (/submissions) and show up in admin.html.
   Photos are resized in the browser; audio/video go to Cloudinary when an
   upload preset is set in thereiam-firebase.js, otherwise people paste a link.
══════════════════════════════════════════════════════════════ */

(function () {
  /* ── inject CSS ── */
  const style = document.createElement('style');
  style.textContent = `
    /* ── Submit Your Work — open call (light, editorial) ── */
    #submit-modal {
      --sm-bg: #f7f4ec; --sm-paper: #fff; --sm-ink: #1a1612; --sm-mid: rgba(26,22,18,.62); --sm-dim: rgba(26,22,18,.42);
      --sm-rule: rgba(26,22,18,.12); --sm-rule2: rgba(26,22,18,.22); --sm-ember: #b8841f;
      display: none; position: fixed; inset: 0; z-index: 9800;
      background: rgba(26,22,18,.38); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
      align-items: center; justify-content: center; padding: 24px;
      opacity: 0; transition: opacity .3s ease;
    }
    #submit-modal.open { display: flex; }
    #submit-modal.shown { opacity: 1; }
    .sm-box {
      position: relative; width: 100%; max-width: 580px; max-height: calc(100vh - 48px); overflow-y: auto;
      background: var(--sm-bg); color: var(--sm-ink); border: 1px solid var(--sm-rule);
      box-shadow: 0 40px 100px rgba(26,22,18,.28); padding: 0 0 34px;
      transform: translateY(14px); transition: transform .45s cubic-bezier(.32,.72,0,1);
      scrollbar-width: thin;
      font-family: 'Inter', 'DM Sans', -apple-system, sans-serif;
    }
    #submit-modal.shown .sm-box { transform: none; }
    .sm-top { display: flex; align-items: center; justify-content: space-between; padding: 18px 26px 16px 40px; border-bottom: 1px solid var(--sm-rule); position: sticky; top: 0; background: var(--sm-bg); z-index: 2; }
    .sm-top-l { display: flex; align-items: center; gap: 12px; font-family: 'Space Mono', monospace; font-size: 9px; letter-spacing: .3em; text-transform: uppercase; color: var(--sm-mid); }
    .sm-top-l img { width: 22px; height: 22px; object-fit: contain; opacity: .85; }
    .sm-close { background: none; border: none; width: 34px; height: 34px; border-radius: 50%; color: var(--sm-mid); font-size: 15px; cursor: pointer; transition: background .2s, color .2s; }
    .sm-close:hover { background: rgba(26,22,18,.06); color: var(--sm-ink); }
    .sm-inner { padding: 30px 40px 0; }

    .sm-steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 26px; }
    .sm-step-dot { height: 2px; background: var(--sm-rule); transition: background .3s; }
    .sm-step-dot.active, .sm-step-dot.done { background: var(--sm-ink); }
    .sm-title { font-family: 'Space Mono', monospace; font-size: 9px; letter-spacing: .3em; text-transform: uppercase; color: var(--sm-ember); margin-bottom: 12px; }
    .sm-heading { font-family: 'Playfair Display', Georgia, serif; font-weight: 700; font-size: clamp(26px, 4vw, 34px); line-height: 1.12; letter-spacing: -.01em; color: var(--sm-ink); margin-bottom: 10px; }
    .sm-lede { font-family: 'Playfair Display', Georgia, serif; font-style: italic; font-size: 15.5px; line-height: 1.6; color: var(--sm-mid); margin-bottom: 28px; max-width: 460px; }

    .sm-field { margin-bottom: 20px; }
    .sm-label { display: block; font-family: 'Space Mono', monospace; font-size: 9px; letter-spacing: .22em; text-transform: uppercase; color: var(--sm-mid); margin-bottom: 8px; }
    .sm-label span, .sm-opt { text-transform: none; letter-spacing: .02em; color: var(--sm-dim); font-family: 'Inter', sans-serif; font-size: 11.5px; }
    .sm-input, .sm-select, .sm-textarea {
      width: 100%; background: var(--sm-paper); border: 1px solid var(--sm-rule2); color: var(--sm-ink);
      font-family: 'Inter', 'DM Sans', sans-serif; font-size: 15px; padding: 13px 14px; outline: none; border-radius: 2px;
      transition: border-color .2s, box-shadow .2s; -webkit-appearance: none; appearance: none;
    }
    .sm-at { display: flex; align-items: center; gap: 8px; } .sm-at > span { color: rgba(26,22,18,.4); font-size: 16px; } .sm-at .sm-input { flex: 1; }
    .sm-input::placeholder, .sm-textarea::placeholder { color: rgba(26,22,18,.32); }
    .sm-input:focus, .sm-select:focus, .sm-textarea:focus { border-color: var(--sm-ink); box-shadow: 0 0 0 3px rgba(26,22,18,.06); }
    .sm-input:disabled { background: rgba(26,22,18,.04); color: var(--sm-mid); }
    .sm-select { display: none; }
    .sm-textarea { resize: vertical; min-height: 88px; line-height: 1.55; }
    .sm-textarea.tall { min-height: 190px; font-family: 'Playfair Display', Georgia, serif; font-size: 16.5px; line-height: 1.7; }
    .sm-hint { font-size: 12px; color: var(--sm-dim); margin-top: 7px; line-height: 1.5; }

    .sm-anon { display: inline-flex; align-items: center; gap: 10px; margin-top: 12px; cursor: pointer; user-select: none; }
    .sm-anon input { width: 16px; height: 16px; accent-color: var(--sm-ink); cursor: pointer; }
    .sm-anon span { font-size: 13.5px; color: var(--sm-mid); }

    .sm-cats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .sm-cat { background: var(--sm-paper); border: 1px solid var(--sm-rule2); color: var(--sm-ink); cursor: pointer; padding: 12px 10px 11px; text-align: left; border-radius: 2px; transition: border-color .15s, background .15s, box-shadow .15s; }
    .sm-cat b { display: block; font-family: 'Playfair Display', Georgia, serif; font-size: 15px; font-weight: 700; line-height: 1.2; }
    .sm-cat small { display: block; font-family: 'Space Mono', monospace; font-size: 7.5px; letter-spacing: .2em; text-transform: uppercase; color: var(--sm-dim); margin-top: 5px; }
    .sm-cat:hover { border-color: var(--sm-ink); }
    .sm-cat.on { border-color: var(--sm-ink); box-shadow: inset 0 -3px 0 var(--sm-ember); }
    .sm-cat-grp { font-family: 'Space Mono', monospace; font-size: 8px; letter-spacing: .25em; text-transform: uppercase; color: var(--sm-dim); margin: 14px 0 8px; }

    .sm-upload-zone { position: relative; border: 1px dashed var(--sm-rule2); background: var(--sm-paper); padding: 34px 20px; text-align: center; cursor: pointer; transition: border-color .2s, background .2s; border-radius: 2px; }
    .sm-upload-zone:hover, .sm-upload-zone.over { border-color: var(--sm-ember); background: #fffdf7; }
    .sm-upload-zone input[type="file"] { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; height: 100%; }
    .sm-upload-icon { width: 38px; height: 38px; margin: 0 auto 12px; border-radius: 50%; border: 1px solid var(--sm-rule2); display: flex; align-items: center; justify-content: center; font-size: 15px; color: var(--sm-ink); }
    .sm-upload-label { font-family: 'Inter', sans-serif; font-size: 14px; color: var(--sm-ink); line-height: 1.6; }
    .sm-upload-label small { display: block; color: var(--sm-dim); font-size: 12px; }
    .sm-file-list { font-size: 12.5px; color: var(--sm-mid); margin-top: 10px; line-height: 1.7; }

    .sm-btn-row { display: flex; gap: 10px; margin-top: 30px; }
    .sm-btn {
      flex: 1; padding: 15px; font-family: 'Space Mono', monospace; font-size: 9.5px; letter-spacing: .3em; text-transform: uppercase;
      cursor: pointer; transition: background .2s, border-color .2s, color .2s, transform .1s; border: 1px solid var(--sm-rule2);
      background: transparent; color: var(--sm-ink); border-radius: 2px;
    }
    .sm-btn:hover { border-color: var(--sm-ink); }
    .sm-btn:active { transform: scale(.99); }
    .sm-btn.primary { flex: 1.6; background: var(--sm-ink); border-color: var(--sm-ink); color: #f7f4ec; }
    .sm-btn.primary:hover { background: #000; }
    .sm-btn[disabled] { opacity: .5; cursor: default; }

    .sm-progress { height: 2px; background: var(--sm-rule); margin-top: 18px; overflow: hidden; display: none; }
    .sm-progress i { display: block; height: 100%; width: 0; background: var(--sm-ember); transition: width .3s; }
    .sm-err { font-size: 13px; color: #a33a2b; margin-top: 10px; min-height: 18px; }
    .sm-fine { font-size: 11.5px; color: var(--sm-dim); line-height: 1.6; margin-top: 18px; }

    .sm-success { text-align: center; padding: 26px 0 6px; }
    .sm-success img { width: 64px; margin-bottom: 22px; opacity: .9; }
    .sm-success-msg { font-family: 'Playfair Display', Georgia, serif; font-weight: 700; font-size: 32px; margin-bottom: 12px; }
    .sm-success-sub { font-family: 'Playfair Display', Georgia, serif; font-style: italic; font-size: 16px; line-height: 1.65; color: var(--sm-mid); max-width: 400px; margin: 0 auto; }

    @media (max-width: 600px) {
      #submit-modal { padding: 0; align-items: stretch; }
      .sm-box { max-width: none; max-height: none; height: 100%; border: 0; transform: translateY(30px); }
      .sm-top { padding: 14px 14px 12px 22px; }
      .sm-inner { padding: 24px 22px 0; }
      .sm-cats { grid-template-columns: 1fr 1fr; }
    }
  `;
  document.head.appendChild(style);

  /* ── inject modal HTML ── */
  const modal = document.createElement('div');
  modal.id = 'submit-modal';
  modal.innerHTML = `
    <div class="sm-box" role="dialog" aria-modal="true" aria-labelledby="sm-h1">
      <div class="sm-top">
        <div class="sm-top-l"><img src="logo2.png" alt=""/>In Plain Sight</div>
        <button class="sm-close" onclick="trCloseSubmit()" aria-label="Close">&#10005;&#xFE0E;</button>
      </div>
      <div class="sm-inner">

      <!-- STEP 1: who -->
      <div id="sm-step-1">
        <div class="sm-steps"><div class="sm-step-dot active"></div><div class="sm-step-dot"></div><div class="sm-step-dot"></div></div>
        <h2 class="sm-heading" id="sm-h1">Join the archive.</h2>
        <p class="sm-lede">In Plain Sight is built by the people in it. Tell us who you are, show us your work, and we’ll review every piece by hand.</p>

        <div class="sm-field">
          <label class="sm-label" for="sm-name">Name or handle</label>
          <input class="sm-input" id="sm-name" type="text" placeholder="How you want to be credited" autocomplete="name" />
          <label class="sm-anon"><input type="checkbox" id="sm-anon-check" onchange="trAnonToggle()" /><span>Credit me as Anonymous</span></label>
        </div>

        <div class="sm-field">
          <label class="sm-label" for="sm-email">Email <span>— private, only used to reach you</span></label>
          <input class="sm-input" id="sm-email" type="email" placeholder="you@email.com" autocomplete="email" />
        </div>

        <div class="sm-field">
          <label class="sm-label" for="sm-user">Username <span>— optional, so it shows in your account</span></label>
          <div class="sm-at"><span>@</span><input class="sm-input" id="sm-user" type="text" placeholder="yourname" autocapitalize="off" autocomplete="username" spellcheck="false" maxlength="20" /></div>
        </div>

        <div class="sm-err" id="sm-err-1"></div>
        <div class="sm-btn-row">
          <button class="sm-btn" onclick="trCloseSubmit()">Cancel</button>
          <button class="sm-btn primary" onclick="trStep1Next()">Continue</button>
        </div>
      </div>

      <!-- STEP 2: the work -->
      <div id="sm-step-2" style="display:none;">
        <div class="sm-steps"><div class="sm-step-dot done"></div><div class="sm-step-dot active"></div><div class="sm-step-dot"></div></div>
        <h2 class="sm-heading">What are you bringing?</h2>
        <p class="sm-lede">Pick the closest fit. We’ll place it where it belongs.</p>

        <div class="sm-field">
          <select class="sm-select" id="sm-category" onchange="trCatChanged()" aria-hidden="true" tabindex="-1">
            <option value=""></option><option>Photography</option><option value="Sighting">Sighting</option><option>Music</option><option>Podcast</option><option>Poetry</option><option>Spoken Word</option><option>Essay</option><option>Story</option>
          </select>
          <div class="sm-cats">
            <button type="button" class="sm-cat" data-cat="Photography" onclick="trPickCat(this)"><b>Photography</b><small>Photos</small></button>
            <button type="button" class="sm-cat" data-cat="Sighting" onclick="trPickCat(this)"><b>Sighting</b><small>THEREIAM out</small></button>
            <button type="button" class="sm-cat" data-cat="Music" onclick="trPickCat(this)"><b>Music</b><small>A track</small></button>
            <button type="button" class="sm-cat" data-cat="Podcast" onclick="trPickCat(this)"><b>Podcast</b><small>An episode</small></button>
          </div>
          <div class="sm-cat-grp">Words</div>
          <div class="sm-cats">
            <button type="button" class="sm-cat" data-cat="Poetry" onclick="trPickCat(this)"><b>Poetry</b><small>Poems</small></button>
            <button type="button" class="sm-cat" data-cat="Spoken Word" onclick="trPickCat(this)"><b>Spoken Word</b><small>Performed</small></button>
            <button type="button" class="sm-cat" data-cat="Essay" onclick="trPickCat(this)"><b>Essay</b><small>Long form</small></button>
            <button type="button" class="sm-cat" data-cat="Story" onclick="trPickCat(this)"><b>Story</b><small>Fiction or true</small></button>
          </div>
        </div>

        <div class="sm-field">
          <label class="sm-label" for="sm-title">Title</label>
          <input class="sm-input" id="sm-title" type="text" placeholder="What’s it called?" autocomplete="off" />
        </div>

        <div class="sm-field" id="sm-city-row" style="display:none;">
          <label class="sm-label" for="sm-city">Where was this?</label>
          <input class="sm-input" id="sm-city" type="text" placeholder="City, State" autocomplete="off" />
        </div>

        <div class="sm-field" id="sm-text-row" style="display:none;">
          <label class="sm-label" for="sm-text">Your piece</label>
          <textarea class="sm-textarea tall" id="sm-text" placeholder="Paste or write it here. Line breaks are kept exactly."></textarea>
        </div>

        <div class="sm-field">
          <label class="sm-label" for="sm-note">A note for us <span>— optional</span></label>
          <textarea class="sm-textarea" id="sm-note" placeholder="The story behind it, how you want it shared, anything we should know."></textarea>
        </div>

        <div class="sm-err" id="sm-err-2"></div>
        <div class="sm-btn-row">
          <button class="sm-btn" onclick="trStepBack(1)">Back</button>
          <button class="sm-btn primary" onclick="trStep2Next()">Continue</button>
        </div>
      </div>

      <!-- STEP 3: files / link -->
      <div id="sm-step-3" style="display:none;">
        <div class="sm-steps"><div class="sm-step-dot done"></div><div class="sm-step-dot done"></div><div class="sm-step-dot active"></div></div>
        <h2 class="sm-heading" id="sm-h3">Add your files.</h2>
        <p class="sm-lede" id="sm-lede3">Last step. Attach the work, or link to where it lives.</p>

        <div class="sm-field" id="sm-file-row">
          <div class="sm-upload-zone" id="sm-drop-zone">
            <input type="file" id="sm-files" multiple onchange="trFilesChosen(this)" />
            <div class="sm-upload-icon">&#8593;&#xFE0E;</div>
            <div class="sm-upload-label" id="sm-upload-label">Click or drag files here</div>
          </div>
          <div class="sm-file-list" id="sm-file-list"></div>
        </div>

        <div class="sm-field">
          <label class="sm-label" id="sm-link-label" for="sm-link">Link <span>— optional</span></label>
          <input class="sm-input" id="sm-link" type="url" placeholder="SoundCloud, Spotify, YouTube, Drive, Dropbox…" autocomplete="off" />
          <div class="sm-hint" id="sm-link-hint"></div>
        </div>

        <div class="sm-err" id="sm-err-3"></div>
        <div class="sm-progress" id="sm-progress"><i></i></div>
        <div class="sm-btn-row">
          <button class="sm-btn" onclick="trStepBack(2)">Back</button>
          <button class="sm-btn primary" id="sm-send" onclick="trSubmit()">Submit for review</button>
        </div>
        <p class="sm-fine">By submitting, you confirm the work is yours and that In Plain Sight may feature it on the site with credit. You can ask us to take it down any time.</p>
      </div>

      <!-- SUCCESS -->
      <div id="sm-success" style="display:none;">
        <div class="sm-success">
          <img src="logo2.png" alt=""/>
          <div class="sm-success-msg">Received.</div>
          <div class="sm-success-sub" id="sm-success-sub">We read every submission by hand. If it’s chosen for the archive, we’ll reach out by email first.</div>
        </div>
        <div class="sm-btn-row">
          <button class="sm-btn primary" onclick="trCloseSubmit()">Back to the archive</button>
        </div>
      </div>

      </div>
    </div>
  `;
  document.body.appendChild(modal);

  /* ── close on backdrop click ── */
  modal.addEventListener('click', function (e) {
    if (e.target === modal) trCloseSubmit();
  });

  /* ── submission state ── */
  window._smFiles = [];

})();

/* ── signed-in members: their submissions show in their account ── */
function trMember() { try { return JSON.parse(localStorage.getItem('ips_member_auth') || 'null'); } catch (e) { return null; } }
function trMemberToken() {
  var a = trMember(), c = trCfg(); if (!a) return Promise.resolve(null);
  if (Date.now() < a.exp - 60000) return Promise.resolve(a);
  return fetch('https://securetoken.googleapis.com/v1/token?key=' + c.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.refreshToken) })
    .then(function (r) { return r.json(); }).then(function (j) { if (!j.id_token) return null; a.idToken = j.id_token; a.refreshToken = j.refresh_token; a.exp = Date.now() + (+j.expires_in || 3600) * 1000; try { localStorage.setItem('ips_member_auth', JSON.stringify(a)); } catch (e) {} return a; })
    .catch(function () { return null; });
}
function trMemberFill() {
  var a = trMember(), c = trCfg(); if (!a) return;
  var em = document.getElementById('sm-email'); if (em && !em.value && a.email) em.value = a.email;
  fetch(c.db + '/profiles/' + a.uid + '.json').then(function (r) { return r.json(); }).then(function (p) { var u = document.getElementById('sm-user'); if (p && p.username && u && !u.value) u.value = p.username; }).catch(function () {});
}

/* ── public API ── */
var TR_SUB_WORDS = ['Poetry', 'Spoken Word', 'Essay', 'Story'];
function trCfg() { return window.THEREIAM_CONFIG || {}; }
function trCanUpload() { var c = trCfg().cloudinary || {}; return !!(c.cloud && c.preset); }

function trOpenSubmit() {
  ['sm-step-2', 'sm-step-3', 'sm-success'].forEach(function (id) { document.getElementById(id).style.display = 'none'; });
  document.getElementById('sm-step-1').style.display = 'block';
  ['sm-name', 'sm-email', 'sm-note', 'sm-title', 'sm-city', 'sm-text', 'sm-link', 'sm-user'].forEach(function (id) { document.getElementById(id).value = ''; });
  trMemberFill();
  document.getElementById('sm-category').value = '';
  document.getElementById('sm-anon-check').checked = false;
  document.getElementById('sm-name').disabled = false;
  document.getElementById('sm-file-list').textContent = '';
  document.getElementById('sm-files').value = '';
  ['sm-err-1', 'sm-err-2', 'sm-err-3'].forEach(function (id) { document.getElementById(id).textContent = ''; });
  document.getElementById('sm-progress').style.display = 'none';
  document.getElementById('sm-send').disabled = false;
  trCatChanged();
  window._smFiles = [];
  var m = document.getElementById('submit-modal');
  if (m.parentNode !== document.body) document.body.appendChild(m);
  m.classList.add('open');
  requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add('shown'); }); });
  m.querySelector('.sm-box').scrollTop = 0;
  setTimeout(function () { document.getElementById('sm-name').focus(); }, 120);
}

function trCloseSubmit() {
  var m = document.getElementById('submit-modal');
  m.classList.remove('shown');
  setTimeout(function () { m.classList.remove('open'); }, 280);
}
function trPickCat(btn) {
  var sel = document.getElementById('sm-category');
  sel.value = btn.dataset.cat;
  trCatChanged();
  document.getElementById('sm-err-2').textContent = '';
}

function trAnonToggle() {
  var checked = document.getElementById('sm-anon-check').checked, nameEl = document.getElementById('sm-name');
  nameEl.value = checked ? 'Anonymous' : '';
  nameEl.disabled = checked;
  if (!checked) nameEl.focus();
}

function trCatChanged() {
  var cat = document.getElementById('sm-category').value;
  document.querySelectorAll('#submit-modal .sm-cat').forEach(function (b) { b.classList.toggle('on', b.dataset.cat === cat); });
  var words = TR_SUB_WORDS.indexOf(cat) > -1, photo = cat === 'Photography' || cat === 'Sighting', audio = cat === 'Music' || cat === 'Podcast';
  document.getElementById('sm-text-row').style.display = words ? '' : 'none';
  document.getElementById('sm-city-row').style.display = photo ? '' : 'none';
  var f = document.getElementById('sm-files');
  f.accept = photo ? 'image/*,.heic,.heif' : audio ? 'audio/*,video/*' : words ? 'audio/*,.pdf,.txt,.doc,.docx' : 'image/*,audio/*,video/*,.pdf,.txt,.doc,.docx';
  document.getElementById('sm-h3').textContent = photo ? 'Add your photos.' : audio ? 'Add your audio.' : 'Anything to attach?';
  document.getElementById('sm-lede3').textContent = photo ? 'Up to six photos. Full quality is fine; we\u2019ll size them for the web.' : audio ? 'Upload the file, or link to where it lives.' : 'Optional: a recording of you reading it, or the piece as a document.';
  document.getElementById('sm-upload-label').innerHTML = photo ? 'Click or drag photos here<small>JPG · PNG · HEIC</small>' : audio ? (trCanUpload() ? 'Click or drag your audio here<small>MP3 · WAV · M4A · up to 100 MB</small>' : 'Audio uploads open soon<small>Paste a link below</small>') : 'Click or drag a file here<small>Audio · PDF · DOC</small>';
  document.getElementById('sm-file-row').style.display = audio && !trCanUpload() ? 'none' : '';
  document.getElementById('sm-link-label').innerHTML = audio && !trCanUpload() ? 'Link to your audio' : 'Link <span style="opacity:0.5">(optional)</span>';
  document.getElementById('sm-link-hint').textContent = audio ? 'SoundCloud, Spotify, YouTube, Drive or Dropbox. Make sure it is set to public.' : '';
}

function trStep1Next() {
  var name = document.getElementById('sm-name').value.trim(), email = document.getElementById('sm-email').value.trim(), err = document.getElementById('sm-err-1');
  if (!name) { err.textContent = 'Add a name, or choose Anonymous.'; return; }
  if (!email) { err.textContent = 'We need an email to reach you.'; return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'That email doesn\u2019t look right.'; return; }
  err.textContent = '';
  document.getElementById('sm-step-1').style.display = 'none';
  document.getElementById('sm-step-2').style.display = 'block';
  trTop();
}

function trStep2Next() {
  var cat = document.getElementById('sm-category').value, err = document.getElementById('sm-err-2');
  if (!cat) { err.textContent = 'Pick the kind of work you\u2019re sending.'; return; }
  if (TR_SUB_WORDS.indexOf(cat) > -1 && !document.getElementById('sm-text').value.trim()) { err.textContent = 'Paste your piece in the box.'; return; }
  err.textContent = '';
  trCatChanged();
  document.getElementById('sm-step-2').style.display = 'none';
  document.getElementById('sm-step-3').style.display = 'block';
  trTop();
}

function trTop() { var b = document.querySelector('#submit-modal .sm-box'); if (b) b.scrollTop = 0; }
function trStepBack(to) {
  trTop();
  [1, 2, 3].forEach(function (n) { document.getElementById('sm-step-' + n).style.display = 'none'; });
  document.getElementById('sm-step-' + to).style.display = 'block';
}

function trFilesChosen(input) {
  window._smFiles = Array.from(input.files).slice(0, 6);
  document.getElementById('sm-file-list').textContent = window._smFiles.map(function (f) { return '↳ ' + f.name + ' (' + (f.size / 1048576).toFixed(1) + ' MB)'; }).join('  ·  ');
}

/* resize a photo in the browser → JPEG data URL (keeps the database light) */
function trShrink(file, max, q) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var r = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', q));
    };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('unreadable image')); };
    img.src = url;
  });
}

function trUpload(fileOrData, onProg) {
  var c = trCfg().cloudinary || {};
  return new Promise(function (resolve, reject) {
    var fd = new FormData();
    fd.append('file', fileOrData); fd.append('upload_preset', c.preset); fd.append('folder', 'submissions');
    var x = new XMLHttpRequest();
    x.open('POST', 'https://api.cloudinary.com/v1_1/' + c.cloud + '/auto/upload');
    x.upload.onprogress = function (e) { if (e.lengthComputable && onProg) onProg(e.loaded / e.total); };
    x.onload = function () { try { var j = JSON.parse(x.responseText); j.secure_url ? resolve(j.secure_url) : reject(new Error((j.error && j.error.message) || 'upload failed')); } catch (e) { reject(e); } };
    x.onerror = function () { reject(new Error('network')); };
    x.send(fd);
  });
}

async function trSubmit() {
  var err = document.getElementById('sm-err-3'), btn = document.getElementById('sm-send'), bar = document.getElementById('sm-progress');
  var cat = document.getElementById('sm-category').value;
  var audio = cat === 'Music' || cat === 'Podcast', photo = cat === 'Photography' || cat === 'Sighting';
  var files = window._smFiles || [], link = document.getElementById('sm-link').value.trim();
  if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
  if (photo && !files.length) { err.textContent = 'Add at least one photo.'; return; }
  if (audio && !files.length && !link) { err.textContent = trCanUpload() ? 'Add your audio file or a link.' : 'Paste a link to your audio.'; return; }
  var big = files.filter(function (f) { return !f.type.startsWith('image/') && f.size > 100 * 1048576; });
  if (big.length) { err.textContent = big[0].name + ' is over 100 MB. Paste a link instead.'; return; }
  if (!files.every(function (f) { return f.type.startsWith('image/') || trCanUpload(); }) && !link) {
    err.textContent = 'File uploads for this type open soon. Paste a link instead.'; return;
  }
  err.textContent = ''; btn.disabled = true; btn.textContent = 'Sending…';
  bar.style.display = 'block'; var fill = bar.firstElementChild; fill.style.width = '4%';
  try {
    var out = [], n = files.length || 1;
    for (var i = 0; i < files.length; i++) {
      var f = files[i], rec = { name: f.name, type: f.type || '', size: f.size };
      var step = function (p) { fill.style.width = Math.round(((i + p) / n) * 92 + 4) + '%'; };
      if (f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name)) {
        var data = null;
        try { data = await trShrink(f, 1800, 0.84); } catch (x) { data = null; }   // HEIC can't be read in most browsers
        if (trCanUpload()) rec.url = await trUpload(data || f, step);          // Cloudinary converts HEIC itself
        else if (data) rec.data = await trShrink(f, 1400, 0.8);
        else throw new Error('format');
      } else if (trCanUpload()) {
        rec.url = await trUpload(f, step);
      } else continue;
      out.push(rec); step(1);
    }
    var sub = {
      name: document.getElementById('sm-name').value.trim(),
      email: document.getElementById('sm-email').value.trim(),
      category: cat,
      title: document.getElementById('sm-title').value.trim(),
      city: document.getElementById('sm-city').value.trim(),
      text: document.getElementById('sm-text').value.replace(/\s+$/, ''),
      note: document.getElementById('sm-note').value.trim(),
      link: link,
      files: out,
      status: 'new',
      createdAt: new Date().toISOString(),
      page: location.pathname
    };
    var un = (document.getElementById('sm-user').value || '').trim().replace(/^@/, '').toLowerCase().slice(0, 20);
    if (un) sub.username = un;
    var mem = await trMemberToken();
    if (mem) {
      sub.uid = mem.uid;
      var r = await fetch(trCfg().db + '/submissions.json?auth=' + mem.idToken, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub) });
      if (!r.ok) { delete sub.uid; await THEREIAM_CLOUD.submit(sub); }
    } else {
      if (!window.THEREIAM_CLOUD || !THEREIAM_CLOUD.submit) throw new Error('offline');
      await THEREIAM_CLOUD.submit(sub);
    }
    fill.style.width = '100%';
    [1, 2, 3].forEach(function (k) { document.getElementById('sm-step-' + k).style.display = 'none'; });
    var first = sub.name && sub.name !== 'Anonymous' ? sub.name.split(' ')[0] : '';
    document.getElementById('sm-success-sub').textContent = (first ? 'Thank you, ' + first + '. ' : 'Thank you. ') + 'We read every submission by hand. If it\u2019s chosen for the archive, we\u2019ll reach out at ' + sub.email + ' first.';
    document.getElementById('sm-success').style.display = 'block';
    document.querySelector('#submit-modal .sm-box').scrollTop = 0;
  } catch (e) {
    err.textContent = e && e.message === 'format' ? 'That photo format isn’t supported here. Try a JPG or PNG.' : 'That didn’t go through. Check your connection and try again.';
  } finally {
    btn.disabled = false; btn.textContent = 'Submit for review';
    setTimeout(function () { bar.style.display = 'none'; fill.style.width = '0'; }, 600);
  }
}

document.addEventListener('keydown', function (e) {
  var m = document.getElementById('submit-modal');
  if (e.key === 'Escape' && m && m.classList.contains('open')) trCloseSubmit();
});
