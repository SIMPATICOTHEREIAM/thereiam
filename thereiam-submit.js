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
    /* Submit modal overlay */
    #submit-modal {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.88);
      z-index: 7000;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    #submit-modal.open { display: flex; }

    .sm-box {
      background: #09080d;
      border: 1px solid rgba(237,233,223,0.09);
      width: 100%;
      max-width: 480px;
      max-height: 90vh;
      overflow-y: auto;
      padding: 44px 36px 36px;
      position: relative;
      scrollbar-width: thin;
      scrollbar-color: rgba(237,233,223,0.08) transparent;
    }

    .sm-close {
      position: absolute;
      top: 16px; right: 20px;
      background: none;
      border: none;
      color: rgba(237,233,223,0.25);
      font-size: 18px;
      cursor: pointer;
      line-height: 1;
      transition: color 0.2s;
    }
    .sm-close:hover { color: rgba(237,233,223,0.7); }

    .sm-title {
      font-family: 'Space Mono', monospace;
      font-size: 8px;
      letter-spacing: 0.55em;
      text-transform: uppercase;
      color: rgba(237,233,223,0.2);
      margin-bottom: 28px;
    }

    .sm-heading {
      font-family: 'Playfair Display', Georgia, serif;
      font-size: clamp(20px, 4vw, 28px);
      font-style: italic;
      color: #ede9df;
      line-height: 1.3;
      margin-bottom: 32px;
    }

    /* step indicator */
    .sm-steps {
      display: flex;
      gap: 6px;
      margin-bottom: 32px;
    }
    .sm-step-dot {
      width: 24px; height: 2px;
      background: rgba(237,233,223,0.1);
      transition: background 0.3s;
    }
    .sm-step-dot.active { background: #c4962a; }

    /* form fields */
    .sm-field { margin-bottom: 20px; }

    .sm-label {
      display: block;
      font-family: 'Space Mono', monospace;
      font-size: 8px;
      letter-spacing: 0.4em;
      text-transform: uppercase;
      color: rgba(237,233,223,0.32);
      margin-bottom: 8px;
    }

    .sm-input, .sm-select, .sm-textarea {
      width: 100%;
      background: rgba(237,233,223,0.03);
      border: 1px solid rgba(237,233,223,0.08);
      color: #ede9df;
      font-family: 'DM Sans', 'Inter', sans-serif;
      font-size: 14px;
      font-weight: 300;
      padding: 12px 14px;
      outline: none;
      transition: border-color 0.2s;
    }
    .sm-input:focus, .sm-select:focus, .sm-textarea:focus {
      border-color: rgba(196,150,42,0.45);
    }

    .sm-select option { background: #09080d; }
    .sm-hint { font-family: 'Space Mono', monospace; font-size: 8px; letter-spacing: .12em; color: rgba(237,233,223,0.32); margin-top: 6px; line-height: 1.7; }
    .sm-textarea.tall { min-height: 160px; font-family: 'Playfair Display', Georgia, serif; font-size: 15px; line-height: 1.6; }
    .sm-progress { height: 2px; background: rgba(237,233,223,0.08); margin-top: 18px; overflow: hidden; display: none; }
    .sm-progress i { display: block; height: 100%; width: 0; background: #c4962a; transition: width .3s; }
    .sm-btn[disabled] { opacity: .45; cursor: default; }

    .sm-textarea { resize: vertical; min-height: 80px; }

    /* anon toggle */
    .sm-anon {
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      margin-top: -8px;
    }
    .sm-anon input { accent-color: #c4962a; cursor: pointer; }
    .sm-anon span {
      font-family: 'Space Mono', monospace;
      font-size: 9px;
      letter-spacing: 0.25em;
      text-transform: uppercase;
      color: rgba(237,233,223,0.3);
    }

    /* file upload zone */
    .sm-upload-zone {
      border: 1px dashed rgba(237,233,223,0.1);
      padding: 24px;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.2s, background 0.2s;
      margin-bottom: 8px;
      position: relative;
    }
    .sm-upload-zone:hover {
      border-color: rgba(196,150,42,0.3);
      background: rgba(196,150,42,0.03);
    }
    .sm-upload-zone input[type="file"] {
      position: absolute;
      inset: 0;
      opacity: 0;
      cursor: pointer;
      width: 100%;
      height: 100%;
    }
    .sm-upload-icon {
      font-size: 22px;
      margin-bottom: 8px;
      opacity: 0.3;
    }
    .sm-upload-label {
      font-family: 'Space Mono', monospace;
      font-size: 8px;
      letter-spacing: 0.3em;
      text-transform: uppercase;
      color: rgba(237,233,223,0.25);
    }
    .sm-file-list {
      font-family: 'Space Mono', monospace;
      font-size: 9px;
      color: rgba(196,150,42,0.7);
      letter-spacing: 0.1em;
      min-height: 16px;
    }

    /* buttons */
    .sm-btn-row {
      display: flex;
      gap: 12px;
      margin-top: 28px;
    }

    .sm-btn {
      flex: 1;
      padding: 13px;
      font-family: 'Space Mono', monospace;
      font-size: 9px;
      letter-spacing: 0.35em;
      text-transform: uppercase;
      cursor: pointer;
      transition: all 0.2s;
      border: 1px solid rgba(237,233,223,0.12);
      background: none;
      color: rgba(237,233,223,0.4);
    }
    .sm-btn:hover { color: #ede9df; border-color: rgba(237,233,223,0.35); }

    .sm-btn.primary {
      background: #c4962a;
      border-color: #c4962a;
      color: #07060a;
      font-weight: 700;
    }
    .sm-btn.primary:hover { background: #d4a634; border-color: #d4a634; }

    /* success state */
    .sm-success {
      text-align: center;
      padding: 20px 0;
    }
    .sm-success-icon {
      font-size: 36px;
      margin-bottom: 20px;
      opacity: 0.6;
    }
    .sm-success-msg {
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 22px;
      font-style: italic;
      color: #ede9df;
      margin-bottom: 10px;
    }
    .sm-success-sub {
      font-family: 'Space Mono', monospace;
      font-size: 8px;
      letter-spacing: 0.35em;
      text-transform: uppercase;
      color: rgba(237,233,223,0.22);
    }

    .sm-err {
      font-family: 'Space Mono', monospace;
      font-size: 8px;
      color: #b54a3a;
      letter-spacing: 0.2em;
      margin-top: 8px;
      min-height: 14px;
    }
  `;
  document.head.appendChild(style);

  /* ── inject modal HTML ── */
  const modal = document.createElement('div');
  modal.id = 'submit-modal';
  modal.innerHTML = `
    <div class="sm-box">
      <button class="sm-close" onclick="trCloseSubmit()">✕</button>

      <!-- STEP 1: identity -->
      <div id="sm-step-1">
        <div class="sm-title">Submit Your Work</div>
        <h2 class="sm-heading">Who's sharing<br/>with us?</h2>
        <div class="sm-steps">
          <div class="sm-step-dot active"></div>
          <div class="sm-step-dot"></div>
          <div class="sm-step-dot"></div>
        </div>

        <div class="sm-field">
          <label class="sm-label">Your name</label>
          <input class="sm-input" id="sm-name" type="text" placeholder="First name, handle, anything" autocomplete="off" />
        </div>

        <label class="sm-anon">
          <input type="checkbox" id="sm-anon-check" onchange="trAnonToggle()" />
          <span>Stay anonymous</span>
        </label>

        <div class="sm-field" style="margin-top:20px;">
          <label class="sm-label">Email <span style="opacity:0.5">(so we can reach you)</span></label>
          <input class="sm-input" id="sm-email" type="email" placeholder="your@email.com" autocomplete="off" />
        </div>

        <div class="sm-err" id="sm-err-1"></div>
        <div class="sm-btn-row">
          <button class="sm-btn" onclick="trCloseSubmit()">Cancel</button>
          <button class="sm-btn primary" onclick="trStep1Next()">Next →</button>
        </div>
      </div>

      <!-- STEP 2: what -->
      <div id="sm-step-2" style="display:none;">
        <div class="sm-title">Submit Your Work</div>
        <h2 class="sm-heading">What are you<br/>bringing?</h2>
        <div class="sm-steps">
          <div class="sm-step-dot"></div>
          <div class="sm-step-dot active"></div>
          <div class="sm-step-dot"></div>
        </div>

        <div class="sm-field">
          <label class="sm-label">Category</label>
          <select class="sm-select" id="sm-category" onchange="trCatChanged()">
            <option value="">— select one —</option>
            <option value="Photography">Photography</option>
            <option value="Sighting">THEREIAM sighting</option>
            <option value="Music">Music</option>
            <option value="Podcast">Podcast</option>
            <option value="Poetry">Words · Poetry</option>
            <option value="Spoken Word">Words · Spoken Word</option>
            <option value="Essay">Words · Essay</option>
            <option value="Story">Words · Story</option>
          </select>
        </div>

        <div class="sm-field">
          <label class="sm-label">Title</label>
          <input class="sm-input" id="sm-title" type="text" placeholder="What's it called?" autocomplete="off" />
        </div>

        <div class="sm-field" id="sm-city-row" style="display:none;">
          <label class="sm-label">Where was this? <span style="opacity:0.5">(city)</span></label>
          <input class="sm-input" id="sm-city" type="text" placeholder="Baltimore, MD" autocomplete="off" />
        </div>

        <div class="sm-field" id="sm-text-row" style="display:none;">
          <label class="sm-label">Your piece</label>
          <textarea class="sm-textarea tall" id="sm-text" placeholder="Paste or write it here. Line breaks are kept."></textarea>
        </div>

        <div class="sm-field">
          <label class="sm-label">Note <span style="opacity:0.5">(optional)</span></label>
          <textarea class="sm-textarea" id="sm-note" placeholder="Anything we should know?"></textarea>
        </div>

        <div class="sm-err" id="sm-err-2"></div>
        <div class="sm-btn-row">
          <button class="sm-btn" onclick="trStepBack(1)">← Back</button>
          <button class="sm-btn primary" onclick="trStep2Next()">Next →</button>
        </div>
      </div>

      <!-- STEP 3: files / link -->
      <div id="sm-step-3" style="display:none;">
        <div class="sm-title">Submit Your Work</div>
        <h2 class="sm-heading" id="sm-h3">Add your<br/>files.</h2>
        <div class="sm-steps">
          <div class="sm-step-dot"></div>
          <div class="sm-step-dot"></div>
          <div class="sm-step-dot active"></div>
        </div>

        <div class="sm-field" id="sm-file-row">
          <div class="sm-upload-zone" id="sm-drop-zone">
            <input type="file" id="sm-files" multiple onchange="trFilesChosen(this)" />
            <div class="sm-upload-icon">⬆</div>
            <div class="sm-upload-label" id="sm-upload-label">Click or drag files</div>
          </div>
          <div class="sm-file-list" id="sm-file-list"></div>
        </div>

        <div class="sm-field">
          <label class="sm-label" id="sm-link-label">Link <span style="opacity:0.5">(optional)</span></label>
          <input class="sm-input" id="sm-link" type="url" placeholder="SoundCloud, Spotify, YouTube, Drive, Dropbox…" autocomplete="off" />
          <div class="sm-hint" id="sm-link-hint"></div>
        </div>

        <div class="sm-err" id="sm-err-3"></div>
        <div class="sm-progress" id="sm-progress"><i></i></div>
        <div class="sm-btn-row">
          <button class="sm-btn" onclick="trStepBack(2)">← Back</button>
          <button class="sm-btn primary" id="sm-send" onclick="trSubmit()">Submit →</button>
        </div>
      </div>

      <!-- SUCCESS -->
      <div id="sm-success" style="display:none;">
        <div class="sm-success">
          <div class="sm-success-icon">◎</div>
          <div class="sm-success-msg">We see you.</div>
          <div class="sm-success-sub">Submission received</div>
        </div>
        <div class="sm-btn-row" style="margin-top:36px;">
          <button class="sm-btn primary" onclick="trCloseSubmit()">Close</button>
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

/* ── public API ── */
var TR_SUB_WORDS = ['Poetry', 'Spoken Word', 'Essay', 'Story'];
function trCfg() { return window.THEREIAM_CONFIG || {}; }
function trCanUpload() { var c = trCfg().cloudinary || {}; return !!(c.cloud && c.preset); }

function trOpenSubmit() {
  ['sm-step-2', 'sm-step-3', 'sm-success'].forEach(function (id) { document.getElementById(id).style.display = 'none'; });
  document.getElementById('sm-step-1').style.display = 'block';
  ['sm-name', 'sm-email', 'sm-note', 'sm-title', 'sm-city', 'sm-text', 'sm-link'].forEach(function (id) { document.getElementById(id).value = ''; });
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
  setTimeout(function () { document.getElementById('sm-name').focus(); }, 60);
}

function trCloseSubmit() { document.getElementById('submit-modal').classList.remove('open'); }

function trAnonToggle() {
  var checked = document.getElementById('sm-anon-check').checked, nameEl = document.getElementById('sm-name');
  nameEl.value = checked ? 'Anonymous' : '';
  nameEl.disabled = checked;
  if (!checked) nameEl.focus();
}

function trCatChanged() {
  var cat = document.getElementById('sm-category').value;
  var words = TR_SUB_WORDS.indexOf(cat) > -1, photo = cat === 'Photography' || cat === 'Sighting', audio = cat === 'Music' || cat === 'Podcast';
  document.getElementById('sm-text-row').style.display = words ? '' : 'none';
  document.getElementById('sm-city-row').style.display = photo ? '' : 'none';
  var f = document.getElementById('sm-files');
  f.accept = photo ? 'image/*' : audio ? 'audio/*,video/*' : words ? 'audio/*,.pdf,.txt,.doc,.docx' : 'image/*,audio/*,video/*,.pdf,.txt,.doc,.docx';
  document.getElementById('sm-h3').innerHTML = photo ? 'Add your<br/>photos.' : audio ? 'Add your<br/>audio.' : 'Anything<br/>else?';
  document.getElementById('sm-upload-label').innerHTML = photo ? 'Click or drag photos<br/>JPG · PNG · HEIC' : audio ? (trCanUpload() ? 'Click or drag audio<br/>MP3 · WAV · M4A' : 'Audio uploads open soon<br/>Paste a link below') : 'Optional: a recording or document';
  document.getElementById('sm-file-row').style.display = audio && !trCanUpload() ? 'none' : '';
  document.getElementById('sm-link-label').innerHTML = audio && !trCanUpload() ? 'Link to your audio' : 'Link <span style="opacity:0.5">(optional)</span>';
  document.getElementById('sm-link-hint').textContent = audio ? 'SoundCloud, Spotify, YouTube, Drive or Dropbox. Make sure it is set to public.' : '';
}

function trStep1Next() {
  var name = document.getElementById('sm-name').value.trim(), email = document.getElementById('sm-email').value.trim(), err = document.getElementById('sm-err-1');
  if (!name) { err.textContent = 'add a name or go anonymous'; return; }
  if (!email) { err.textContent = 'email is required so we can reach you'; return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'valid email please'; return; }
  err.textContent = '';
  document.getElementById('sm-step-1').style.display = 'none';
  document.getElementById('sm-step-2').style.display = 'block';
}

function trStep2Next() {
  var cat = document.getElementById('sm-category').value, err = document.getElementById('sm-err-2');
  if (!cat) { err.textContent = 'choose a category'; return; }
  if (TR_SUB_WORDS.indexOf(cat) > -1 && !document.getElementById('sm-text').value.trim()) { err.textContent = 'paste your piece in the box'; return; }
  err.textContent = '';
  trCatChanged();
  document.getElementById('sm-step-2').style.display = 'none';
  document.getElementById('sm-step-3').style.display = 'block';
}

function trStepBack(to) {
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
  if (photo && !files.length) { err.textContent = 'add at least one photo'; return; }
  if (audio && !files.length && !link) { err.textContent = trCanUpload() ? 'add your audio file or a link' : 'paste a link to your audio'; return; }
  var big = files.filter(function (f) { return !f.type.startsWith('image/') && f.size > 100 * 1048576; });
  if (big.length) { err.textContent = big[0].name + ' is over 100 MB. Paste a link instead.'; return; }
  if (!files.every(function (f) { return f.type.startsWith('image/') || trCanUpload(); }) && !link) {
    err.textContent = 'file uploads for this type open soon. Paste a link instead.'; return;
  }
  err.textContent = ''; btn.disabled = true; btn.textContent = 'Sending…';
  bar.style.display = 'block'; var fill = bar.firstElementChild; fill.style.width = '4%';
  try {
    var out = [], n = files.length || 1;
    for (var i = 0; i < files.length; i++) {
      var f = files[i], rec = { name: f.name, type: f.type || '', size: f.size };
      var step = function (p) { fill.style.width = Math.round(((i + p) / n) * 92 + 4) + '%'; };
      if (f.type.startsWith('image/')) {
        var data = await trShrink(f, 1800, 0.84);
        if (trCanUpload()) rec.url = await trUpload(data, step);
        else rec.data = await trShrink(f, 1400, 0.8);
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
    if (!window.THEREIAM_CLOUD || !THEREIAM_CLOUD.submit) throw new Error('offline');
    await THEREIAM_CLOUD.submit(sub);
    fill.style.width = '100%';
    [1, 2, 3].forEach(function (k) { document.getElementById('sm-step-' + k).style.display = 'none'; });
    document.getElementById('sm-success').style.display = 'block';
  } catch (e) {
    err.textContent = 'that didn’t go through. check your connection and try again.';
  } finally {
    btn.disabled = false; btn.textContent = 'Submit →';
    setTimeout(function () { bar.style.display = 'none'; fill.style.width = '0'; }, 600);
  }
}

document.addEventListener('keydown', function (e) {
  var m = document.getElementById('submit-modal');
  if (e.key === 'Escape' && m && m.classList.contains('open')) trCloseSubmit();
});
