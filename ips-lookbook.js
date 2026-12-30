/* In Plain Sight / THEREIAM lookbook viewer.
   One photo at a time, swipe or arrow through, caption and "n of N" under it,
   a contact sheet of every look beside it on desktop and under it on phones. */
(function () {
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var AL = '&#8592;&#xFE0E;', AR = '&#8594;&#xFE0E;';
  function mount(root, items, o) {
    o = o || {};
    if (root._lk) root._lk.destroy();
    var n = items.length, cur = -1;
    root.innerHTML = '<div class="lk' + (o.cls ? ' ' + o.cls : '') + (o.onTap ? ' tap' : '') + (o.fade ? ' fade' : '') + '" style="--lk-ar:' + (o.ratio || '4/5') + '">' +
      (o.pile ? '<div class="lk-deck">' + (n > 2 ? '<div class="lk-pile a"></div>' : '') + (n > 1 ? '<div class="lk-pile b"></div>' : '') : '') + '<div class="lk-main"><div class="lk-stage"><div class="lk-track">' + items.map(function (it, i) {
        return '<figure class="lk-slide">' + (it.html || '<img class="lk-fill" src="' + esc(it.src) + '" alt="" aria-hidden="true" loading="' + (i < 2 ? 'eager' : 'lazy') + '"/><img src="' + esc(it.src) + '" alt="' + esc(it.alt || '') + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" draggable="false"/>') + '</figure>';
      }).join('') + '</div></div>' +
      '<div class="lk-cap"><div class="lk-txt"><b class="lk-h"></b><div class="lk-l"></div></div>' +
      '<div class="lk-nav"><button class="lk-p" aria-label="Previous">' + AL + '</button><span class="lk-n"></span><button class="lk-x" aria-label="Next">' + AR + '</button></div></div>' +
      '<div class="lk-extra"></div></div>' + (o.pile ? '</div>' : '') +
      (n > 1 ? '<aside class="lk-side"><div class="lk-grid">' + items.map(function (it, i) {
        return '<button data-i="' + i + '" aria-label="Look ' + (i + 1) + '">' + (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy"/>' : it.html || '') + '</button>';
      }).join('') + '</div></aside>' : '') + '</div>';
    var track = root.querySelector('.lk-track'), thumbs = root.querySelectorAll('.lk-grid button'),
        p = root.querySelector('.lk-p'), x = root.querySelector('.lk-x'), extra = root.querySelector('.lk-extra');
    var lkEl = root.querySelector('.lk'), swapT = 0;
    function at(i) {
      if (i === cur || i < 0 || i >= n) return;
      var first = cur < 0; cur = i;
      if (o.fade) {
        Array.prototype.forEach.call(track.children, function (sl, j) { sl.classList.toggle('on', j === i); sl.style.opacity = ''; sl.style.transform = ''; });
        // the caption and the buttons fade out, change, and fade back in with the photo
        if (!first && lkEl.classList.contains('swap')) { paintInfo(i); requestAnimationFrame(function () { lkEl.classList.remove('swap'); }); return; }
        if (!first) { lkEl.classList.add('swap'); clearTimeout(swapT); swapT = setTimeout(function () { paintInfo(i); lkEl.classList.remove('swap'); }, 180); return; }
      }
      paintInfo(i);
    }
    function paintInfo(i) {
      var it = items[i];
      root.querySelector('.lk-h').textContent = it.head || '';
      root.querySelector('.lk-l').innerHTML = (it.lines || []).filter(Boolean).map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('');
      root.querySelector('.lk-n').textContent = (i + 1) + ' of ' + n;
      p.style.visibility = i ? '' : 'hidden'; x.style.visibility = i < n - 1 ? '' : 'hidden';
      thumbs.forEach(function (b, j) { b.classList.toggle('on', j === i); });
      var t = thumbs[i]; if (t && !o.pile && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.scrollIntoView({ block: 'nearest', inline: 'center' });
      if (o.fade) warm(i);
      if (o.extra) o.extra(i, extra);
      if (o.onChange) o.onChange(i);
    }
    function go(i, smooth) { i = Math.max(0, Math.min(n - 1, i)); if (o.fade) { at(i); return; } track.scrollTo({ left: i * track.clientWidth, behavior: smooth === false ? 'auto' : 'smooth' }); at(i); }
    var raf = 0;
    track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { at(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))); }); }, { passive: true });
    p.onclick = function () { go(cur - 1); }; x.onclick = function () { go(cur + 1); };
    // fade mode: the whole print (photo, paper and caption) is a card. Drag it and it lifts off
    // the stack; the next one is already sitting underneath. Let go past the line and it's tossed.
    var main = root.querySelector('.lk-main');
    function jump(i) {   // switch the card underneath at once, no fades
      lkEl.classList.add('snap'); clearTimeout(swapT); lkEl.classList.remove('swap');
      cur = i;
      Array.prototype.forEach.call(track.children, function (sl, j) { sl.classList.toggle('on', j === i); });
      paintInfo(i);
      void lkEl.offsetWidth; lkEl.classList.remove('snap');
    }
    function lift() {    // a copy of the print as it is now, on top, to be thrown (only the photo showing, so it's cheap)
      var g = main.cloneNode(false), st = main.querySelector('.lk-stage'), tr = track.cloneNode(false);
      g.classList.add('lk-ghost'); g.style.transition = g.style.transform = '';
      Array.prototype.forEach.call(main.children, function (c) {
        if (c === st) { var s2 = st.cloneNode(false); tr.appendChild(track.children[cur].cloneNode(true)); s2.appendChild(tr); g.appendChild(s2); }
        else g.appendChild(c.cloneNode(true));
      });
      g.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); });
      main.parentNode.appendChild(g); return g;
    }
    function toss(g, dir, dx, dy, v) {   // leaves at the speed it was thrown
      var w = root.clientWidth || 400, far = w * 1.35, t = Math.max(.26, Math.min(.46, (far - Math.abs(dx)) / Math.max(1.1, Math.abs(v || 0)) / 1000 * 1.5));
      void g.offsetWidth;
      g.style.transition = 'transform ' + t + 's cubic-bezier(.25,.6,.4,1), opacity ' + t * .5 + 's linear ' + t * .5 + 's';
      g.style.transform = 'translate3d(' + (dir * far) + 'px,' + (dy * .5 + 50) + 'px,0) rotate(' + (dir * 22) + 'deg)';
      g.style.opacity = '0';
      main.style.transition = 'transform .34s cubic-bezier(.2,.8,.3,1)'; main.style.transform = '';
      setTimeout(function () { g.remove(); }, t * 1000 + 40);
    }
    // the photos on either side are decoded ahead of time, so nothing hitches when they show
    function warm(i) { [i, i + 1, i - 1, i + 2].forEach(function (k) { var im = track.children[k] && track.children[k].querySelector('img:not(.lk-fill)'); if (im && !im._warm) { im._warm = 1; im.loading = 'eager'; if (im.decode) im.decode().catch(function () {}); } }); }
    if (o.fade) {
      var goFade = function (i) {   // arrows, keys, thumbnails: toss to it too
        if (i === cur || i < 0 || i >= n || cur < 0) { at(i); return; }
        var g = lift(), dir = i > cur ? -1 : 1; jump(i); main.style.transform = 'scale(.95)';
        toss(g, dir, 0, 0, 0);
      };
      go = function (i, smooth) { i = Math.max(0, Math.min(n - 1, i)); if (smooth === false || cur < 0) at(i); else goFade(i); };
    }
    if (o.fade) (function () {
      var sx = 0, sy = 0, dx = 0, dy = 0, on = false, axis = '', g = null, home = 0, tgt = -1, w = 1, v = 0, lx = 0, lt = 0, settle = null;
      track.addEventListener('pointerdown', function (e) {
        if (e.button > 0 || !e.isPrimary) return; if (settle) settle();
        on = true; axis = ''; sx = lx = e.clientX; sy = e.clientY; lt = e.timeStamp; dx = dy = v = 0; g = null; home = cur; tgt = -1; w = root.clientWidth || 1;
      });
      track.addEventListener('pointermove', function (e) {
        if (!on) return; dx = e.clientX - sx; dy = e.clientY - sy;
        if (!axis) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (axis === 'x') { try { track.setPointerCapture(e.pointerId); } catch (er) {} }
          sx = e.clientX; sy = e.clientY; dx = dy = 0;   // start from where the finger is, no jump
        }
        if (axis !== 'x') return;
        if (e.timeStamp > lt) { v = v * .4 + (e.clientX - lx) / (e.timeStamp - lt) * .6; lx = e.clientX; lt = e.timeStamp; }
        if (!dx) return;
        var nx = home + (dx < 0 ? 1 : -1);
        if (nx < 0 || nx >= n) {   // end of the stack: it only budges
          if (g) { jump(home); g.remove(); g = null; tgt = -1; }
          main.style.transition = 'none'; main.style.transform = 'translate3d(' + dx * .18 + 'px,0,0) rotate(' + dx * .01 + 'deg)'; return;
        }
        if (!g) { g = lift(); g.style.transition = 'none'; main.style.transition = 'none'; lkEl.classList.add('dragging'); }
        if (tgt !== nx) { jump(nx); tgt = nx; }
        g.style.transform = 'translate3d(' + dx + 'px,' + dy * .3 + 'px,0) rotate(' + dx * .04 + 'deg)';
        main.style.transform = 'scale(' + (.95 + Math.min(1, Math.abs(dx) / (w * .6)) * .05) + ')';
      });
      var end = function (e) {
        if (!on) return; on = false; lkEl.classList.remove('dragging');
        if (!g) { main.style.transition = 'transform .35s cubic-bezier(.3,1.3,.5,1)'; main.style.transform = ''; return; }
        var gg = g; g = null; if (e.timeStamp - lt > 90) v = 0;   // held still before letting go
        var flick = Math.abs(v) > .35 && v * dx > 0 && Math.abs(dx) > 14, back = Math.abs(v) > .35 && v * dx < 0;
        if (e.type !== 'pointercancel' && !back && (flick || Math.abs(dx) > Math.min(90, w * .24))) {
          if (navigator.vibrate) navigator.vibrate(6);
          toss(gg, dx < 0 ? -1 : 1, dx, dy, v);
        } else {   // not far enough: the print settles back on top
          gg.style.transition = 'transform .3s cubic-bezier(.3,1.2,.5,1)'; gg.style.transform = '';
          main.style.transition = 'transform .3s ease'; main.style.transform = 'scale(.95)';
          var st = setTimeout(function () { settle(); }, 300);
          settle = function () { clearTimeout(st); settle = null; jump(home); gg.remove(); main.style.transition = 'none'; main.style.transform = ''; };
        }
      };
      track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
    })();
    thumbs.forEach(function (b) { b.onclick = function () { go(+b.dataset.i); }; });
    if (o.onDouble || o.onHold) gestures(track, {
      tap: function () { if (o.onTap) o.onTap(cur); },
      dbl: function (x, y) { burst(track.children[cur], x, y, o.burst); if (o.onDouble) o.onDouble(cur); },
      hold: function () { if (o.onHold) o.onHold(cur); }
    });
    else if (o.onTap) track.addEventListener('click', function () { o.onTap(cur); });
    function key(e) {
      if (!root.offsetParent || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
      if (o.keys && !o.keys()) return;
      if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
    }
    function fit() { if (!o.fade) track.scrollTo({ left: cur * track.clientWidth }); }
    document.addEventListener('keydown', key);
    addEventListener('resize', fit);
    // the frame takes the shape of the first photo, so a vertical shoot fills it edge to edge
    if (!o.ratio) {
      var lk = root.querySelector('.lk'), first = root.querySelector('.lk-slide > img:not(.lk-fill)');
      var shape = function () { if (first && first.naturalWidth) lk.style.setProperty('--lk-ar', Math.max(.66, Math.min(1.5, first.naturalWidth / first.naturalHeight)).toFixed(3)); fit(); };
      if (first) { if (first.complete) shape(); else first.addEventListener('load', shape, { once: true }); }
    }
    var start = Math.max(0, Math.min(n - 1, o.start || 0));
    at(start); requestAnimationFrame(function () { go(start, false); });
    var api = { go: go, index: function () { return cur; }, destroy: function () { document.removeEventListener('keydown', key); removeEventListener('resize', fit); root._lk = null; } };
    root._lk = api;
    return api;
  }
  /* tap, double tap and hold on one surface, without fighting the swipe */
  function gestures(el, h) {
    var hold = 0, held = false, last = 0, lx = 0, ly = 0, tapT = 0, sx = 0, sy = 0, down = false;
    el.classList.add('lk-g');
    var H = document.documentElement, relT = 0, lockT = 0;
    var lock = function () { clearTimeout(relT); H.classList.add('ips-nosel'); };
    var release = function () { clearTimeout(relT); relT = setTimeout(function () { if (!document.querySelector('.fd.on, .ipc-sheet.on')) H.classList.remove('ips-nosel'); }, 700); };
    el.addEventListener('touchstart', function () { clearTimeout(lockT); lockT = setTimeout(lock, 200); }, { passive: true });
    var letGo = function () { clearTimeout(lockT); if (H.classList.contains('ips-nosel')) release(); };
    el.addEventListener('touchend', letGo); el.addEventListener('touchcancel', letGo);
    el.addEventListener('selectstart', function (e) { e.preventDefault(); });
    el.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return; down = true; held = false; sx = e.clientX; sy = e.clientY; clearTimeout(hold);
      if (h.hold) hold = setTimeout(function () { held = true; down = false; if (navigator.vibrate) navigator.vibrate(12); h.hold(); }, 450);
    });
    el.addEventListener('pointermove', function (e) { if (down && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) { clearTimeout(hold); clearTimeout(lockT); down = false; } });
    el.addEventListener('pointercancel', function () { clearTimeout(hold); clearTimeout(lockT); down = false; });
    el.addEventListener('pointerup', function (e) {
      clearTimeout(hold); if (held) { held = false; return; } if (!down) return; down = false;
      var now = Date.now();
      if (now - last < 320 && Math.abs(e.clientX - lx) < 40 && Math.abs(e.clientY - ly) < 40) { clearTimeout(tapT); last = 0; if (h.dbl) h.dbl(e.clientX, e.clientY); }
      else { last = now; lx = e.clientX; ly = e.clientY; clearTimeout(tapT); tapT = setTimeout(function () { if (h.tap) h.tap(); }, 320); }
    });
    el.addEventListener('contextmenu', function (e) { if (h.hold && e.pointerType !== 'mouse') e.preventDefault(); });
    el.addEventListener('dblclick', function (e) { e.preventDefault(); });
  }
  function burst(host, x, y, src) {
    if (!host) return; var r = host.getBoundingClientRect(), b = document.createElement('span');
    b.className = 'lk-burst'; b.style.left = (x - r.left) + 'px'; b.style.top = (y - r.top) + 'px';
    b.innerHTML = src ? '<img src="' + esc(src) + '" alt=""/>' : '';
    host.appendChild(b); setTimeout(function () { b.remove(); }, 900);
  }
  window.IPSLook = { mount: mount, gestures: gestures, burst: burst };
})();
