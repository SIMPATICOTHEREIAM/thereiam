/* In Plain Sight: the account button, top right on every page.
   Signed out it says Log in; signed in it is your photo with a gold count. */
(function () {
  'use strict';
  var st = document.createElement('style');
  st.textContent =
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
