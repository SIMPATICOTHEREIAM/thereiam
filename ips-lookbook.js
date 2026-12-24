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
    root.innerHTML = '<div class="lk' + (o.cls ? ' ' + o.cls : '') + (o.onTap ? ' tap' : '') + '" style="--lk-ar:' + (o.ratio || '4/5') + '">' +
      '<div class="lk-main"><div class="lk-stage"><div class="lk-track">' + items.map(function (it, i) {
        return '<figure class="lk-slide">' + (it.html || '<img class="lk-fill" src="' + esc(it.src) + '" alt="" aria-hidden="true" loading="' + (i < 2 ? 'eager' : 'lazy') + '"/><img src="' + esc(it.src) + '" alt="' + esc(it.alt || '') + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" draggable="false"/>') + '</figure>';
      }).join('') + '</div></div>' +
      '<div class="lk-cap"><div class="lk-txt"><b class="lk-h"></b><div class="lk-l"></div></div>' +
      '<div class="lk-nav"><button class="lk-p" aria-label="Previous">' + AL + '</button><span class="lk-n"></span><button class="lk-x" aria-label="Next">' + AR + '</button></div></div>' +
      '<div class="lk-extra"></div></div>' +
      (n > 1 ? '<aside class="lk-side"><div class="lk-grid">' + items.map(function (it, i) {
        return '<button data-i="' + i + '" aria-label="Look ' + (i + 1) + '">' + (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy"/>' : it.html || '') + '</button>';
      }).join('') + '</div></aside>' : '') + '</div>';
    var track = root.querySelector('.lk-track'), thumbs = root.querySelectorAll('.lk-grid button'),
        p = root.querySelector('.lk-p'), x = root.querySelector('.lk-x'), extra = root.querySelector('.lk-extra');
    function at(i) {
      if (i === cur || i < 0 || i >= n) return; cur = i; var it = items[i];
      root.querySelector('.lk-h').textContent = it.head || '';
      root.querySelector('.lk-l').innerHTML = (it.lines || []).filter(Boolean).map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('');
      root.querySelector('.lk-n').textContent = (i + 1) + ' of ' + n;
      p.style.visibility = i ? '' : 'hidden'; x.style.visibility = i < n - 1 ? '' : 'hidden';
      thumbs.forEach(function (b, j) { b.classList.toggle('on', j === i); });
      var t = thumbs[i]; if (t && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.scrollIntoView({ block: 'nearest', inline: 'center' });
      if (o.extra) o.extra(i, extra);
      if (o.onChange) o.onChange(i);
    }
    function go(i, smooth) { i = Math.max(0, Math.min(n - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: smooth === false ? 'auto' : 'smooth' }); at(i); }
    var raf = 0;
    track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { at(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))); }); }, { passive: true });
    p.onclick = function () { go(cur - 1); }; x.onclick = function () { go(cur + 1); };
    thumbs.forEach(function (b) { b.onclick = function () { go(+b.dataset.i); }; });
    if (o.onTap) track.addEventListener('click', function () { o.onTap(cur); });
    function key(e) {
      if (!root.offsetParent || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
      if (o.keys && !o.keys()) return;
      if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
    }
    function fit() { track.scrollTo({ left: cur * track.clientWidth }); }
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
  window.IPSLook = { mount: mount };
})();
