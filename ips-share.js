/**
 * In Plain Sight — sharing
 *   IPSShare.link({ title, url })          → phone share sheet, or copies the link
 *   IPSShare.story({ kind: 'song'|'album'|'poem', ... })
 *       → draws a 1080×1920 story card in the site's look, shows a preview,
 *         then hands it to the share sheet (Instagram → Story) or saves it.
 */
(function () {
  'use strict';

  var W = 1080, H = 1920;
  var PAPER = '#f1ece2', INK = '#1a1612', MID = '#5c554c', DIM = '#9a9188', EMBER = '#b8841f';
  var SERIF = '"Playfair Display", Georgia, serif', MONO = '"Space Mono", ui-monospace, monospace', SANS = 'Inter, "DM Sans", -apple-system, sans-serif';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { if (window.IPSMusic && IPSMusic.toast) IPSMusic.toast(m); else { try { console.log(m); } catch (e) {} } }
  function base() { return location.origin && location.origin !== 'null' ? location.origin : 'https://inplainsight.us.com'; }
  function absUrl(hash) { return base() + '/' + (hash ? '#' + hash.replace(/^#/, '') : ''); }

  /* ── links ─────────────────────────────────────────── */
  function link(o) {
    var url = o.url || location.href;
    if (navigator.share) {
      navigator.share({ title: o.title || 'In Plain Sight', url: url }).catch(function () {});
      return;
    }
    copy(url).then(function (ok) { toast(ok ? 'Link copied' : url); });
  }
  function copy(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return false; });
    return Promise.resolve(false);
  }

  /* ── drawing helpers ───────────────────────────────── */
  function loadImg(src, cors) {
    return new Promise(function (res) {
      if (!src) return res(null);
      var im = new Image();
      if (cors) im.crossOrigin = 'anonymous';
      im.onload = function () { res(im); }; im.onerror = function () { res(null); };
      im.src = src;
    });
  }
  function artUrl(u, w) {
    if (!u) return '';
    var x = window.THEREIAM_IMG ? THEREIAM_IMG(u, w) : u;
    return x.replace('/f_webp,', '/f_jpg,');
  }
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['700 70px "Playfair Display"', 'italic 400 40px "Playfair Display"', '400 42px "Playfair Display"', '400 28px "Space Mono"', '400 40px Inter'].map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  }
  // letter-spaced text (canvas letterSpacing isn't everywhere yet)
  function spaced(ctx, text, x, y, sp, align) {
    var chars = String(text).split(''), w = chars.reduce(function (a, c) { return a + ctx.measureText(c).width; }, 0) + sp * (chars.length - 1);
    var cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.textAlign = 'left';
    chars.forEach(function (c) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + sp; });
  }
  function wrap(ctx, text, maxW) {
    var out = [];
    String(text || '').split('\n').forEach(function (para) {
      if (!para.trim()) { out.push(''); return; }
      var words = para.split(/\s+/), line = '';
      words.forEach(function (w) {
        var t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; }
        else line = t;
      });
      out.push(line);
    });
    return out;
  }
  function clampLines(ctx, lines, n, maxW) {
    if (lines.length <= n) return lines;
    var l = lines.slice(0, n), last = l[n - 1];
    while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
    l[n - 1] = last.replace(/\s+$/, '') + '…';
    return l;
  }
  function rounded(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function paper(ctx) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(W * 0.25, H * 0.12, 0, W * 0.25, H * 0.12, H * 0.8);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // a little grain so it reads like paper, not a flat fill
    for (var i = 0; i < 9000; i++) { ctx.fillStyle = Math.random() < 0.5 ? 'rgba(26,22,18,.035)' : 'rgba(255,255,255,.08)'; ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  }
  function wash(ctx, im) {
    // soft colour wash from the cover: shrink it to a few pixels, then stretch it back (a cheap blur that works on every phone)
    var c = document.createElement('canvas'); c.width = 18; c.height = 18;
    c.getContext('2d').drawImage(im, 0, 0, 18, 18);
    ctx.save(); ctx.globalAlpha = 0.42; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(c, -W * 0.25, -H * 0.08, W * 1.5, H * 0.95); ctx.restore();
    var g = ctx.createLinearGradient(0, H * 0.35, 0, H * 0.82);
    g.addColorStop(0, 'rgba(241,236,226,0)'); g.addColorStop(1, PAPER);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function header(ctx, label) {
    ctx.fillStyle = MID; ctx.font = '400 26px ' + MONO;
    spaced(ctx, label.toUpperCase(), W / 2, 150, 9, 'center');
  }
  function footer(ctx, smiley) {
    if (smiley) { var h = 112, w = h * smiley.width / smiley.height; ctx.globalAlpha = 0.9; ctx.drawImage(smiley, W / 2 - w / 2, H - 300, w, h); ctx.globalAlpha = 1; }
    ctx.fillStyle = EMBER; ctx.font = '400 26px ' + MONO;
    spaced(ctx, 'INPLAINSIGHT.US.COM', W / 2, H - 120, 8, 'center');
  }

  function drawMusic(ctx, o, cover, smiley) {
    paper(ctx);
    if (cover) wash(ctx, cover);
    header(ctx, 'In Plain Sight');
    var S = 760, x = (W - S) / 2, y = 260;
    ctx.save(); ctx.shadowColor = 'rgba(14,11,8,.32)'; ctx.shadowBlur = 90; ctx.shadowOffsetY = 36;
    rounded(ctx, x, y, S, S, 26); ctx.fillStyle = '#e7e0cf'; ctx.fill(); ctx.restore();
    ctx.save(); rounded(ctx, x, y, S, S, 26); ctx.clip();
    if (cover) {
      var r = Math.max(S / cover.width, S / cover.height), cw = cover.width * r, ch = cover.height * r;
      ctx.drawImage(cover, x + (S - cw) / 2, y + (S - ch) / 2, cw, ch);
    } else if (smiley) { var h2 = S * 0.5, w2 = h2 * smiley.width / smiley.height; ctx.globalAlpha = 0.85; ctx.drawImage(smiley, W / 2 - w2 / 2, y + S / 2 - h2 / 2, w2, h2); ctx.globalAlpha = 1; }
    ctx.restore();
    var ty = y + S + 130;
    ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.font = '700 70px ' + SERIF;
    var lines = clampLines(ctx, wrap(ctx, o.title, 900), 2, 900);
    lines.forEach(function (l, i) { ctx.fillText(l, W / 2, ty + i * 84); });
    ty += (lines.length - 1) * 84 + 72;
    ctx.fillStyle = '#8f6514'; ctx.font = '400 38px ' + SANS;
    var sub = clampLines(ctx, wrap(ctx, o.sub || '', 900), 1, 900)[0] || '';
    ctx.fillText(sub, W / 2, ty);
    ctx.fillStyle = DIM; ctx.font = '400 22px ' + MONO;
    spaced(ctx, (o.kind === 'album' ? 'LISTEN TO THE ALBUM' : 'NOW PLAYING') + ' · IN PLAIN SIGHT', W / 2, ty + 92, 7, 'center');
    footer(ctx, smiley);
  }

  function drawPoem(ctx, o, smiley) {
    paper(ctx);
    header(ctx, 'In Plain Sight · ' + (o.type || 'Words'));
    var L = 110, maxW = W - L * 2, y = 330;
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = '700 76px ' + SERIF;
    var t = clampLines(ctx, wrap(ctx, o.title || 'Untitled', maxW), 3, maxW);
    t.forEach(function (l, i) { ctx.fillText(l, L, y + i * 88); });
    y += (t.length - 1) * 88 + 70;
    ctx.fillStyle = MID; ctx.font = 'italic 400 40px ' + SERIF;
    ctx.fillText(o.author ? 'by ' + o.author : '', L, y);
    y += 56; ctx.fillStyle = INK; ctx.fillRect(L, y, 120, 3);
    y += 100;
    ctx.font = '400 42px ' + SERIF; ctx.fillStyle = '#2a241e';
    var LH = 66, maxLines = Math.floor((H - 420 - y) / LH);
    var body = wrap(ctx, String(o.text || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim(), maxW);
    var cut = body.length > maxLines;
    body = cut ? clampLines(ctx, body.slice(0, maxLines - 1).concat(body[maxLines - 1] || ''), maxLines, maxW) : body;
    if (cut && !/…$/.test(body[body.length - 1])) body[body.length - 1] = (body[body.length - 1] || '').replace(/\s+$/, '') + '…';
    body.forEach(function (l, i) { ctx.fillText(l, L, y + i * LH); });
    if (cut) { ctx.fillStyle = DIM; ctx.font = '400 22px ' + MONO; spaced(ctx, 'READ THE REST AT THE LINK', L, y + body.length * LH + 30, 6, 'left'); }
    footer(ctx, smiley);
  }

  function build(o) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var art = o.art ? artUrl(o.art, 1080) : '';
    return Promise.all([fonts(), loadImg(art, true), loadImg(new URL('logo2.png', location.href).href, false)]).then(function (r) {
      var cover = r[1], smiley = r[2];
      if (o.kind === 'poem') drawPoem(ctx, o, smiley); else drawMusic(ctx, o, cover, smiley);
      return toBlob(cv).catch(function () {
        // cover couldn't be used (blocked by the image host): draw again without it
        ctx.clearRect(0, 0, W, H);
        if (o.kind === 'poem') drawPoem(ctx, o, smiley); else drawMusic(ctx, o, null, smiley);
        return toBlob(cv);
      });
    });
  }
  function toBlob(cv) {
    return new Promise(function (res, rej) {
      try { cv.toBlob(function (b) { b ? res(b) : rej(new Error('no image')); }, 'image/png'); } catch (e) { rej(e); }
    });
  }

  /* ── preview + share ───────────────────────────────── */
  var veil = null;
  function close() { if (!veil) return; var v = veil; veil = null; v.classList.remove('on'); setTimeout(function () { var i = v.querySelector('img'); if (i && i.src.indexOf('blob:') === 0) URL.revokeObjectURL(i.src); v.remove(); }, 220); document.removeEventListener('keydown', key, true); }
  function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  function story(o) {
    close();
    veil = document.createElement('div');
    veil.className = 'ips-story';
    veil.innerHTML = '<div class="ips-story-box" role="dialog" aria-modal="true" aria-label="Share to your story">' +
      '<button class="ips-story-x" aria-label="Close">&#10005;&#xFE0E;</button>' +
      '<div class="ips-story-frame"><div class="ips-story-wait">Making your card…</div></div>' +
      '<div class="ips-story-t">Share to your story</div>' +
      '<div class="ips-story-h">Tap Share, choose Instagram, then Story. Add a link sticker with the copied link so people can find it.</div>' +
      '<div class="ips-story-b"><button class="ipm-btn ipm-solid" data-share disabled>Share</button><button class="ipm-btn" data-save disabled>Save image</button></div></div>';
    document.body.appendChild(veil);
    requestAnimationFrame(function () { veil && veil.classList.add('on'); });
    veil.onclick = function (e) { if (e.target === veil) close(); };
    veil.querySelector('.ips-story-x').onclick = close;
    document.addEventListener('keydown', key, true);
    var v = veil;
    build(o).then(function (blob) {
      if (v !== veil) return;
      var name = 'in-plain-sight-' + String(o.title || 'story').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '.png';
      var file = new File([blob], name, { type: 'image/png' }), url = URL.createObjectURL(blob);
      v.querySelector('.ips-story-frame').innerHTML = '<img src="' + url + '" alt="Story card preview"/>';
      var sh = v.querySelector('[data-share]'), sv = v.querySelector('[data-save]');
      var canFiles = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      sh.disabled = false; sv.disabled = false;
      if (!canFiles) { sh.textContent = 'Copy link'; v.querySelector('.ips-story-h').textContent = 'Save the image, post it to your story, and add a link sticker with the copied link.'; }
      sh.onclick = function () {
        if (o.url) copy(o.url);   // the link is ready to paste into a link sticker
        if (canFiles) navigator.share({ files: [file] }).then(function () { close(); }).catch(function () {});
        else toast('Link copied');
      };
      sv.onclick = function () {
        var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        if (o.url) copy(o.url);
      };
    }).catch(function () {
      if (v !== veil) return;
      v.querySelector('.ips-story-frame').innerHTML = '<div class="ips-story-wait">Couldn’t make the card. Try again.</div>';
    });
  }

  /* ── ready-made specs ──────────────────────────────── */
  function songSpec(t, albumId) {
    return { kind: 'song', title: t.title, sub: [t.artist, t.album || t.project].filter(Boolean).join(' · '), art: t.art, url: absUrl(albumId ? 'music/album/' + albumId : 'music') };
  }

  window.IPSShare = { link: link, story: story, absUrl: absUrl, songSpec: songSpec, copy: copy };
})();
