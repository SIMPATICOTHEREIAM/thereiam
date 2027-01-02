/* In Plain Sight: the shop and the archive open on top of the main page instead of replacing it,
   so whatever is playing never stops. The address bar and the back button still work as usual.
   Loaded by index.html (the host) and by page-shop.html / page-archive.html (inside the stage). */
(function () {
  'use strict';
  var host = null; try { if (window.parent !== window && window.parent.IPSStage) host = window.parent.IPSStage; } catch (e) {}
  var PAGES = /^\/page-(shop|archive)(\.html)?$/, HOME = /^\/(index(\.html)?)?$/;
  function linkOf(e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
    var a = e.target.closest && e.target.closest('a[href]'); return a && a.target !== '_blank' && !a.hasAttribute('download') ? a : null;
  }

  /* ── inside the stage ── */
  if (host) {
    if (document.getElementById('main-content')) { host.close(location.hash); return; }   // the main page never opens inside itself
    window.IPS_HOST = window.parent;
    document.documentElement.classList.add('staged');
    var css = document.createElement('style');
    css.textContent = '.staged #tr-player{display:none!important}.staged body{padding-bottom:96px!important}';
    document.head.appendChild(css);
    document.addEventListener('click', function (e) {
      var a = linkOf(e); if (!a || !a.href) return;
      if (a.origin !== location.origin) { if (/^https?:/.test(a.protocol)) a.target = '_top'; return; }   // checkout takes the whole window
      if (a.getAttribute('href').charAt(0) === '#') return;
      if (HOME.test(a.pathname) && !a.search) { e.preventDefault(); host.close(a.hash); return; }
      if (PAGES.test(a.pathname)) { e.preventDefault(); if (a.pathname.replace('.html', '') !== location.pathname.replace('.html', '')) host.open(a.href); else scrollTo({ top: 0, behavior: 'smooth' }); return; }
      a.target = '_top';
    });
    return;
  }
  if (!document.getElementById('main-content')) return;   // the shop opened by itself: nothing to do

  /* ── the main page ── */
  var el = null, frame = null, then = null, base = '', title = document.title, H = document.documentElement;
  function build() {
    var st = document.createElement('style');
    // under the player bar, over everything else on the page
    st.textContent = 'html.ips-staged body{background:var(--stg,#ece6d4)}#ips-stage{position:fixed;inset:0;z-index:9400;background:#ece6d4;opacity:0;visibility:hidden;transition:opacity .22s,visibility 0s linear .22s}#ips-stage.on{opacity:1;visibility:visible;transition:opacity .22s}#ips-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#ece6d4}';
    document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'ips-stage'; document.body.appendChild(el);
  }
  // the strip behind the phone's clock follows the page color, so it has to match whichever page is showing
  function tint(c) { H.classList.toggle('ips-staged', !!c); if (c) H.style.setProperty('--stg', c); var m = document.querySelector('meta[name="theme-color"]'); if (!m) return; if (c) { if (!base) base = m.content; m.content = c; } else if (base) { m.content = base; base = ''; } }
  function mount(href) {
    if (!el) build();
    var f = document.createElement('iframe'), old = frame; f.title = 'THEREIAM'; f.allow = 'clipboard-write; web-share'; f.src = href;
    f.onload = function () { try { document.title = f.contentDocument.title || title; } catch (e) {} if (old) { old.remove(); old = null; } };
    frame = f; el.appendChild(f); el.classList.add('on'); H.style.overflow = 'hidden'; tint(/archive/.test(href) ? '#f5f2eb' : '#ece6d4');
    var d = document.getElementById('shop-dropdown'); if (d) d.classList.remove('open');
  }
  function unmount() {
    if (!frame) return; var f = frame; frame = null; el.classList.remove('on'); H.style.overflow = ''; tint(); document.title = title;
    setTimeout(function () { f.remove(); if (!frame) el.querySelectorAll('iframe').forEach(function (x) { x.remove(); }); }, 260);
    if (window.IPSNav) IPSNav.paint();
    var g = then; then = null; if (g) { history.pushState(null, '', location.pathname + g); if (window.IPS) IPS.show(g.slice(1)); setTimeout(function () { scrollTo(0, 0); }, 60); }
  }
  function isOpen() { return !!frame; }
  function open(href) {
    var u = new URL(href, location.href), s = { stage: u.pathname + u.search + u.hash };
    if (isOpen()) history.replaceState(s, '', s.stage); else history.pushState(s, '', s.stage);
    mount(s.stage);
  }
  function close(hash) { if (!isOpen()) return; then = hash && hash.length > 1 ? hash : null; history.back(); }
  // ahead of the page's own listener, so going back lands exactly where you were instead of redrawing
  window.addEventListener('popstate', function (e) {
    var s = e.state && e.state.stage;
    if (s) { e.stopImmediatePropagation(); mount(s); } else if (isOpen()) { e.stopImmediatePropagation(); unmount(); }
  }, true);
  document.addEventListener('click', function (e) {
    var a = linkOf(e); if (!a || a.origin !== location.origin || !PAGES.test(a.pathname)) return;
    e.preventDefault(); open(a.href);
  });
  window.IPSStage = { open: open, close: close, isOpen: isOpen };
})();
