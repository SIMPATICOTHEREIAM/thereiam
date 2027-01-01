/* In Plain Sight: the account button, top right on every page.
   Signed out it says Log in; signed in it is your photo with a gold count. */
(function () {
  'use strict';
  document.addEventListener('copy', function (e) { var t = e.target; if (!(t && t.closest && t.closest('input,textarea,[contenteditable]'))) e.preventDefault(); });
  /* a tapped notification opens the exact post or comment it came from. The service worker sends the address
     and also leaves it in a note, because a phone waking the app up can drop the message */
  var START = location.pathname + location.hash, lastGo = { url: '', at: 0 };
  function openNotice(url) {
    var u; try { u = new URL(url, location.origin); } catch (x) { return; }
    if (u.origin !== location.origin || (lastGo.url === u.href && Date.now() - lastGo.at < 4000)) return;
    lastGo = { url: u.href, at: Date.now() };
    var post = /^#(photo|words|forum)\//.test(u.hash) && !u.searchParams.get('room');
    if (post && window.IPS && /^\/(index(\.html)?)?$/.test(location.pathname)) {   // already on the main page: go there without stopping the music
      document.querySelectorAll('.ips-overlay.open [data-close]').forEach(function (b) { b.click(); });
      if (window.trCloseSubmit) trCloseSubmit();
      if (window.IPSMembers) { IPSMembers.closeSheet(); IPSMembers.read(u.searchParams.get('rn')); }
      history.pushState(null, '', '/' + u.hash); IPS.show(u.hash.slice(1)); return;
    }
    if (u.href === location.href) location.reload(); else location.assign(u.href);
  }
  function checkNote(first) {
    if (window.IPS_HOST || !window.caches) return;
    caches.open('ips-open').then(function (c) { return c.match('/__open').then(function (r) { if (!r) return; return r.json().then(function (n) { return c.delete('/__open').then(function () {
      if (!n || !n.url || Date.now() - n.at > 60000) return;
      var u = new URL(n.url, location.origin); if (first && u.pathname + u.hash === START) return;   // it opened in the right place by itself
      openNotice(n.url);
    }); }); }); }).catch(function () {});
  }
  if ('serviceWorker' in navigator && !window.IPS_HOST) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {}; if (d.type !== 'open' || !d.url) return;
      if (window.caches) caches.open('ips-open').then(function (c) { c.delete('/__open'); }).catch(function () {});
      openNotice(d.url);
    });
    var wake = function () { if (document.visibilityState === 'visible') [0, 400, 1200, 2500].forEach(function (ms) { setTimeout(checkNote, ms); }); };
    document.addEventListener('visibilitychange', wake); addEventListener('pageshow', function (e) { if (e.persisted) wake(); }); addEventListener('focus', wake);
    addEventListener('load', function () { checkNote(true); setTimeout(function () { checkNote(true); }, 1500); });
  }
  document.addEventListener('dragstart', function (e) { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
  var st = document.createElement('style');
  st.textContent =
    /* no text selecting or copying anywhere but where you type; photos don't open the phone's own menu */
    'html,body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'input,textarea,select,[contenteditable]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}' +
    'img{-webkit-touch-callout:none;-webkit-user-drag:none;user-drag:none}' +
    '.pub-top-nav a.nav-acct{display:inline-flex;align-items:center;gap:8px;position:relative;text-decoration:none;border:0;padding:0}' +
    '.nav-acct .na-i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;overflow:hidden;flex:none;background:radial-gradient(120% 90% at 28% 18%,rgba(255,255,255,.9),rgba(255,255,255,0) 55%),linear-gradient(155deg,#efe8da,#d9cfbd 60%,#c3b69e);color:#2b241d;font:12px/1 Northpoint,\'Playfair Display\',serif;letter-spacing:0;padding-top:1px;box-sizing:border-box;box-shadow:0 0 0 1px rgba(26,22,18,.16);transition:box-shadow .2s}' +
    '.nav-acct .na-i img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.nav-acct .na-i svg{width:15px;height:15px}' +
    '.nav-acct:hover .na-i{box-shadow:0 0 0 1px rgba(26,22,18,.45)}' +
    '.nav-acct.in .na-i{box-shadow:0 0 0 2px #f5f2eb,0 0 0 3px rgba(184,132,31,.55)}' +
    '.nav-acct[data-n]:not([data-n=""])::after{content:attr(data-n);position:absolute;top:-7px;right:-9px;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;border-radius:8px;background:#b8841f;color:#fff;font:700 9px/16px Inter,-apple-system,sans-serif;letter-spacing:0;text-align:center;box-shadow:0 0 0 2px #f5f2eb}' +
    '@media (max-width:600px){.nav-acct .na-t{display:none}}';
  document.head.appendChild(st);
  var USER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>';
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function paint() {
    var a = get('ips_member_auth'), m = get('ips_me_mini') || {}, on = !!(a && a.uid);
    document.querySelectorAll('.nav-acct').forEach(function (el) {
      el.classList.toggle('in', on);
      el.setAttribute('aria-label', on ? 'Your account' : 'Log in');
      el.title = on ? (m.username ? '@' + m.username : 'Your account') : 'Log in or create an account';
      el.innerHTML = on
        ? '<span class="na-i">' + (m.photo ? '<img src="' + esc(m.photo) + '" alt=""/>' : esc(((m.username || a.email || '?') + '').charAt(0).toUpperCase())) + '</span>'
        : '<span class="na-i">' + USER + '</span><span class="na-t">Log in</span>';
      if (!on) el.setAttribute('data-n', '');
    });
  }
  window.IPSNav = {
    paint: paint,
    mini: function (m) { try { localStorage.setItem('ips_me_mini', JSON.stringify(m || null)); } catch (e) {} paint(); },
    count: function (n) { document.querySelectorAll('.nav-acct').forEach(function (el) { el.setAttribute('data-n', n > 0 ? (n > 9 ? '9+' : String(n)) : ''); }); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
  addEventListener('storage', function (e) { if (e.key === 'ips_member_auth' || e.key === 'ips_me_mini') paint(); });
  document.addEventListener('ips:member', paint);
})();
/* the faint corner smiley steps aside when the footer comes into view */
(function () {
  function go() {
    var w = document.querySelector('.watermark'), f = document.querySelector('.pub-footer');
    if (!w || !f || !('IntersectionObserver' in window)) return;
    w.style.transition = (w.style.transition ? w.style.transition + ',' : '') + 'opacity .3s';
    new IntersectionObserver(function (en) { var on = en[0].isIntersecting; w.style.visibility = on ? 'hidden' : ''; w.style.opacity = on ? '0' : ''; }).observe(f);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

/* phones: a small "get the app" card, now and then, until it's on the home screen */
(function () {
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (window.IPS_HOST || standalone || !matchMedia('(max-width: 900px)').matches) return;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var evt = null; addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); evt = e; });
  var K = 'ips_app_pop', st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) {}
  if (st.off || (st.n || 0) >= 3 || (st.at && Date.now() - st.at < 4 * 864e5)) return;
  setTimeout(function () {
    if (!ios && !evt) return;
    if (document.querySelector('.fd.on, .ipc-sheet.on, .ips-overlay.open, #ips-list.open, #ips-stage.on')) return;
    st.n = (st.n || 0) + 1; st.at = Date.now(); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {}
    var css = document.createElement('style');
    css.textContent = '.appop{position:fixed;left:12px;right:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:9600;display:flex;align-items:center;gap:13px;padding:13px 42px 13px 13px;border-radius:18px;background:#1a1612;color:#d9d2c5;font:13px/1.45 Inter,-apple-system,sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.28);transform:translateY(20px);opacity:0;transition:transform .35s cubic-bezier(.2,.9,.3,1.2),opacity .25s}' +
      '.appop.on{transform:none;opacity:1}.appop img{width:46px;height:46px;border-radius:11px;flex:none}.appop b{color:#fff}.appop .h{display:block;font-size:14.5px;font-weight:700;color:#fff;margin-bottom:1px}' +
      '.appop .sh{display:inline-block;width:12px;height:14px;vertical-align:-2px;margin:0 1px;background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 24%27 fill=%27none%27 stroke=%27%23ffffff%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M10 15V2M5 7l5-5 5 5%27/%3E%3Cpath d=%27M6 10H3v12h14V10h-3%27/%3E%3C/svg%3E")}' +
      '.appop .x{position:absolute;top:6px;right:6px;width:32px;height:32px;border:0;background:none;color:#8a8278;font-size:13px}.appop .go{flex:none;border:0;border-radius:999px;padding:8px 14px;background:#fff;color:#1a1612;font:600 13px Inter,sans-serif}';
    document.head.appendChild(css);
    var d = document.createElement('div'); d.className = 'appop'; d.setAttribute('role', 'dialog');
    d.innerHTML = '<img src="apple-touch-icon.png" alt=""/><span><span class="h">Get the app</span>' +
      (ios ? 'Tap <i class="sh"></i> Share, then <b>Add to Home Screen</b>.' : 'Keep In Plain Sight on your home screen.') + '</span>' +
      (ios ? '' : '<button class="go">Install</button>') + '<button class="x" aria-label="Close">&#10005;&#xFE0E;</button>';
    document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add('on'); });
    var bye = function () { d.classList.remove('on'); setTimeout(function () { d.remove(); }, 300); };
    d.querySelector('.x').onclick = bye;
    var g = d.querySelector('.go'); if (g) g.onclick = function () { if (evt) { evt.prompt(); evt.userChoice.then(bye); } };
    setTimeout(bye, 12000);
  }, 25000);
})();
/* no zooming: phones pinch or double-tap into the page and it feels broken, so the site stays at 100% */
(function () {
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) { document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  var st = document.createElement('style');
  st.textContent = 'html{-webkit-text-size-adjust:100%;text-size-adjust:100%;touch-action:manipulation}html,body{overflow-x:clip;max-width:100%}' +
    '@media (max-width:900px){input,select,textarea{font-size:16px!important}}';   // iPhone zooms into any box with text under 16px
  document.head.appendChild(st);
})();
