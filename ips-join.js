/**
 * In Plain Sight — "The List" popup
 * Email list sign-up with a free THEREIAM sticker pack + letter by mail.
 * Saves to Firebase /subscribers (one entry per email). Shown on first visit;
 * if dismissed, it comes back after 10 days. Open any time with IPSList.open().
 */
(function () {
  'use strict';
  var KEY = 'ips_list_v1', AGAIN_DAYS = 10;
  var CFG = window.THEREIAM_CONFIG || {}, DB = CFG.db || 'https://thereiam-d3127-default-rtdb.firebaseio.com';
  var STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR'.split(' ');

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }

  var css = `
  #ips-list{--l-bg:#f7f4ec;--l-ink:#1a1612;--l-mid:rgba(26,22,18,.62);--l-dim:rgba(26,22,18,.42);--l-rule:rgba(26,22,18,.14);--l-rule2:rgba(26,22,18,.24);--l-ember:#b8841f;--l-kraft:#cdb48c;
    position:fixed;inset:0;z-index:9700;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(26,22,18,.4);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .35s ease;font-family:'Inter','DM Sans',-apple-system,sans-serif;color:var(--l-ink)}
  #ips-list.open{display:flex}#ips-list.shown{opacity:1}
  .il-box{position:relative;width:100%;max-width:900px;max-height:calc(100vh - 48px);overflow:auto;display:grid;grid-template-columns:1fr 1.15fr;background:var(--l-bg);border:1px solid var(--l-rule);box-shadow:0 40px 100px rgba(26,22,18,.3);transform:translateY(16px) scale(.99);transition:transform .5s cubic-bezier(.32,.72,0,1)}
  #ips-list.shown .il-box{transform:none}
  .il-art{position:relative;background:radial-gradient(120% 90% at 30% 20%,#d9c39c,#bfa274);display:flex;align-items:center;justify-content:center;padding:40px 30px;overflow:hidden}
  .il-art::after{content:'';position:absolute;inset:0;background-image:radial-gradient(rgba(60,40,10,.08) 1px,transparent 1px);background-size:4px 4px;pointer-events:none}
  .il-env{position:relative;width:100%;max-width:330px;transform:rotate(-4deg);filter:drop-shadow(0 18px 26px rgba(60,40,10,.35));z-index:1;animation:il-float 6s ease-in-out infinite}
  @keyframes il-float{50%{transform:rotate(-3deg) translateY(-6px)}}
  .il-env svg{display:block;width:100%;height:auto}
  .il-note{position:absolute;left:24px;bottom:20px;right:24px;z-index:1;font-family:'Space Mono',monospace;font-size:8.5px;letter-spacing:.24em;text-transform:uppercase;color:rgba(40,28,10,.62)}
  .il-form{padding:42px 40px 34px}
  .il-x{position:absolute;top:12px;right:12px;z-index:3;width:34px;height:34px;border-radius:50%;border:none;background:rgba(247,244,236,.9);color:var(--l-mid);font-size:15px;cursor:pointer}
  .il-x:hover{color:var(--l-ink);background:#fff}
  .il-eye{font-family:'Space Mono',monospace;font-size:9px;letter-spacing:.3em;text-transform:uppercase;color:var(--l-ember);margin-bottom:12px}
  .il-h{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:clamp(26px,3.4vw,34px);line-height:1.1;letter-spacing:-.01em;margin:0 0 10px}
  .il-lede{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-size:15.5px;line-height:1.6;color:var(--l-mid);margin:0 0 22px}
  .il-lede b{font-style:normal;color:var(--l-ink);font-weight:700}
  .il-row{display:grid;gap:10px;margin-bottom:10px}
  .il-row.two{grid-template-columns:1fr 1fr}.il-row.csz{grid-template-columns:1.6fr .9fr 1fr}
  .il-in{width:100%;background:#fff;border:1px solid var(--l-rule2);border-radius:2px;padding:12px 13px;font:15px 'Inter','DM Sans',sans-serif;color:var(--l-ink);outline:none;transition:border-color .2s,box-shadow .2s;-webkit-appearance:none;appearance:none}
  .il-in::placeholder{color:rgba(26,22,18,.34)}
  .il-in:focus{border-color:var(--l-ink);box-shadow:0 0 0 3px rgba(26,22,18,.06)}
  select.il-in{background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%231a1612' stroke-width='2.4'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 11px center;padding-right:28px}
  .il-lab{display:block;font-family:'Space Mono',monospace;font-size:8.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--l-mid);margin:14px 0 8px}
  .il-chk{display:flex;gap:11px;align-items:flex-start;margin:16px 0 4px;cursor:pointer;padding:12px 13px;border:1px dashed var(--l-rule2);background:rgba(255,255,255,.5)}
  .il-chk input{width:16px;height:16px;margin-top:2px;accent-color:var(--l-ink);flex:0 0 auto;cursor:pointer}
  .il-chk span{font-size:13.5px;line-height:1.5;color:var(--l-mid)}
  .il-chk b{color:var(--l-ink);font-weight:600}
  .il-btn{width:100%;margin-top:18px;padding:16px;border:1px solid var(--l-ink);background:var(--l-ink);color:#f7f4ec;font-family:'Space Mono',monospace;font-size:10px;letter-spacing:.3em;text-transform:uppercase;cursor:pointer;border-radius:2px;transition:background .2s,transform .1s}
  .il-btn:hover{background:#000}.il-btn:active{transform:scale(.99)}.il-btn[disabled]{opacity:.55;cursor:default}
  .il-skip{display:block;margin:12px auto 0;background:none;border:none;font-size:13px;color:var(--l-dim);cursor:pointer;text-decoration:underline;text-underline-offset:3px}
  .il-skip:hover{color:var(--l-ink)}
  .il-err{color:#a33a2b;font-size:13px;min-height:18px;margin-top:10px}
  .il-fine{font-size:11.5px;line-height:1.6;color:var(--l-dim);margin-top:12px}
  .il-done{text-align:center;padding:30px 0 10px}
  .il-done img{width:58px;margin-bottom:18px;opacity:.9}
  .il-done h3{font-family:'Playfair Display',Georgia,serif;font-size:30px;margin:0 0 10px}
  .il-done p{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-size:16px;line-height:1.65;color:var(--l-mid);max-width:360px;margin:0 auto}
  @media (max-width:760px){
    #ips-list{padding:0;align-items:flex-end}
    .il-box{grid-template-columns:1fr;max-height:94vh;border-radius:16px 16px 0 0;border:0;transform:translateY(40px)}
    .il-art{padding:18px 24px 30px;min-height:0}
    .il-env{max-width:165px}
    .il-note{bottom:9px;font-size:7px;text-align:center}
    .il-row.two{grid-template-columns:1fr}
    .il-form{padding:26px 22px 28px}
    .il-row.csz{grid-template-columns:1fr 1fr}.il-row.csz .il-city{grid-column:1/-1}
  }`;

  var envelope =
    '<svg viewBox="0 0 330 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="1" y="1" width="328" height="218" rx="4" fill="#f8f3e7" stroke="#e5dcc6"/>' +
      '<path d="M1 5 L165 120 L329 5" fill="none" stroke="#e3d8bf" stroke-width="1.5"/>' +
      '<path d="M1 215 L130 112 M329 215 L200 112" fill="none" stroke="#ece3cf" stroke-width="1.2"/>' +
      // stamp
      '<g transform="translate(250 16)"><rect width="62" height="74" fill="#fff" stroke="#d9cfb8" stroke-dasharray="3 2.4" stroke-width="2"/>' +
      '<rect x="6" y="6" width="50" height="62" fill="#efe6d2"/>' +
      '<image href="logo2.png" x="13" y="12" width="36" height="40" opacity=".85"/>' +
      '<text x="31" y="63" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.5" letter-spacing="1" fill="#7a6a4c">IPS · 01</text></g>' +
      // postmark
      '<g transform="translate(212 58)" opacity=".55" fill="none" stroke="#7b6e57"><circle r="26" stroke-width="1.3"/><circle r="20" stroke-width=".8"/>' +
      '<path d="M30 -8 q12 -6 24 0 t24 0 M30 0 q12 -6 24 0 t24 0 M30 8 q12 -6 24 0 t24 0" stroke-width="1"/></g>' +
      '<text x="212" y="56" text-anchor="middle" font-family="Space Mono, monospace" font-size="5.6" letter-spacing=".8" fill="#7b6e57" opacity=".7">BALTIMORE</text>' +
      '<text x="212" y="64" text-anchor="middle" font-family="Space Mono, monospace" font-size="5.6" letter-spacing=".8" fill="#7b6e57" opacity=".7">MD</text>' +
      // address
      '<text x="58" y="150" font-family="Playfair Display, Georgia, serif" font-style="italic" font-size="17" fill="#2a241c">To: You</text>' +
      '<line x1="58" y1="164" x2="230" y2="164" stroke="#cfc4ac" stroke-width="1"/><line x1="58" y1="182" x2="200" y2="182" stroke="#cfc4ac" stroke-width="1"/>' +
      '<text x="18" y="30" font-family="Space Mono, monospace" font-size="7" letter-spacing="1.6" fill="#8b7b5e">IN PLAIN SIGHT</text>' +
      '<text x="18" y="41" font-family="Space Mono, monospace" font-size="6" letter-spacing="1.2" fill="#a89a7e">STICKERS ENCLOSED</text>' +
    '</svg>';

  function build() {
    if (document.getElementById('ips-list')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var el = document.createElement('div'); el.id = 'ips-list';
    el.innerHTML =
      '<div class="il-box" role="dialog" aria-modal="true" aria-labelledby="il-h">' +
        '<button class="il-x" data-close aria-label="Close">&#10005;&#xFE0E;</button>' +
        '<div class="il-art"><div class="il-env">' + envelope + '</div><div class="il-note">Free sticker pack · Mailed to your door</div></div>' +
        '<div class="il-form">' +
          '<form id="il-f" novalidate>' +
            '<div class="il-eye">The List</div>' +
            '<h2 class="il-h" id="il-h">We’d like to send you something.</h2>' +
            '<p class="il-lede">Join the In Plain Sight list for new issues, stories and drops. <b>Every new member gets a free THEREIAM sticker pack and a letter, mailed to your door.</b></p>' +
            '<div class="il-row two"><input class="il-in" id="il-name" placeholder="Full name" autocomplete="name"/><input class="il-in" id="il-email" type="email" placeholder="Email" autocomplete="email"/></div>' +
            '<label class="il-lab">Where should we mail it?</label>' +
            '<div class="il-row"><input class="il-in" id="il-a1" placeholder="Street address" autocomplete="address-line1"/></div>' +
            '<div class="il-row"><input class="il-in" id="il-a2" placeholder="Apt, suite, unit (optional)" autocomplete="address-line2"/></div>' +
            '<div class="il-row csz"><input class="il-in il-city" id="il-city" placeholder="City" autocomplete="address-level2"/>' +
              '<select class="il-in" id="il-state" autocomplete="address-level1"><option value="">State</option>' + STATES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>' +
              '<input class="il-in" id="il-zip" placeholder="ZIP" inputmode="numeric" autocomplete="postal-code" maxlength="10"/></div>' +
            '<label class="il-chk"><input type="checkbox" id="il-sub"/><span><b>Become a THEREIAM member.</b> $5 a month for stickers, a mini THEREIAM canvas and member perks.</span></label>' +
            '<div class="il-err" id="il-err"></div>' +
            '<button class="il-btn" id="il-go" type="submit">Send my free pack</button>' +
            '<button class="il-skip" type="button" data-close>Not now</button>' +
            '<p class="il-fine">One free pack per person for new members, while supplies last. US addresses only. Your address is only used to mail you things, and you can unsubscribe any time.</p>' +
          '</form>' +
          '<div class="il-done" id="il-done" hidden><img src="logo2.png" alt=""/><h3>You’re on the list.</h3><p id="il-done-p">Your sticker pack and letter will head out soon. Keep an eye on your mailbox.</p><button class="il-btn" data-close style="max-width:280px">Back to the archive</button></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('[data-close]')) close(); });
    document.getElementById('il-f').addEventListener('submit', submit);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && el.classList.contains('open')) close(); });
  }

  function open() {
    build();
    var el = document.getElementById('ips-list'), joined = (load() || {}).state === 'joined';
    document.getElementById('il-f').hidden = joined;
    document.getElementById('il-done').hidden = !joined;
    if (joined) document.getElementById('il-done-p').textContent = 'You’re already on the list. Your sticker pack is on its way, or already in your mailbox.';
    el.classList.add('open');
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('shown'); }); });
    if (!joined) setTimeout(function () { var n = document.getElementById('il-name'); if (n && window.innerWidth > 760) n.focus({ preventScroll: true }); }, 350);
  }
  function close() {
    var el = document.getElementById('ips-list'); if (!el) return;
    el.classList.remove('shown');
    setTimeout(function () { el.classList.remove('open'); }, 320);
    var s = load();
    if (!s || s.state !== 'joined') save({ state: 'dismissed', t: Date.now() });
  }

  function val(id) { return document.getElementById(id).value.trim(); }
  async function submit(e) {
    e.preventDefault();
    var err = document.getElementById('il-err'), btn = document.getElementById('il-go');
    var d = { name: val('il-name'), email: val('il-email').toLowerCase(), address1: val('il-a1'), address2: val('il-a2'), city: val('il-city'), state: val('il-state'), zip: val('il-zip') };
    var miss = !d.name ? 'il-name' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email) ? 'il-email' : !d.address1 ? 'il-a1' : !d.city ? 'il-city' : !d.state ? 'il-state' : !/^\d{5}(-\d{4})?$/.test(d.zip) ? 'il-zip' : '';
    if (miss) {
      err.textContent = miss === 'il-email' ? 'That email doesn’t look right.' : miss === 'il-zip' ? 'Add a 5-digit ZIP code.' : 'Fill in your name and full mailing address so we can send your pack.';
      document.getElementById(miss).focus(); return;
    }
    d.wantsSubscription = document.getElementById('il-sub').checked;
    d.source = 'popup';
    d.status = 'to-mail';
    d.createdAt = new Date().toISOString();
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Sending…';
    var key = d.email.replace(/[.#$\[\]\/]/g, ',');
    try {
      var r = await fetch(DB + '/subscribers/' + encodeURIComponent(key) + '.json', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      if (r.status === 401 || r.status === 403) {
        // the database only allows creating a new entry, so this email is already on the list
        save({ state: 'joined', t: Date.now() });
        done('You’re already on the list. Your sticker pack is on its way, or already in your mailbox.');
        return;
      }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      save({ state: 'joined', t: Date.now() });
      done('Thank you, ' + d.name.split(' ')[0] + '. Your sticker pack and letter will head out soon. Keep an eye on your mailbox.');
    } catch (x) {
      err.textContent = 'That didn’t go through. Check your connection and try again.';
    } finally { btn.disabled = false; btn.textContent = 'Send my free pack'; }
  }
  function done(msg) {
    setTimeout(function () { var f = document.getElementById('il-fab'); if (f) f.remove(); }, 400);
    document.getElementById('il-f').hidden = true;
    document.getElementById('il-done').hidden = false;
    document.getElementById('il-done-p').textContent = msg;
    var b = document.querySelector('#ips-list .il-box'); if (b) b.scrollTop = 0;
  }

  /* phones: no popup on arrival. a little smiley waits in the corner instead */
  var PHONE = function () { return window.matchMedia('(max-width: 760px)').matches; };
  function fab() {
    if (document.getElementById('il-fab') || (load() || {}).state === 'joined') return;
    var st = document.createElement('style');
    st.textContent = '#il-fab{position:fixed;right:14px;bottom:calc(98px + env(safe-area-inset-bottom));z-index:9000;display:flex;align-items:center;gap:0;border:0;padding:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .3s,transform .3s}' +
      '#il-fab .f-l{order:0;font:700 9px/1 "Space Mono",monospace;letter-spacing:.2em;text-transform:uppercase;color:#1a1612;background:#f7f4ec;border:1px solid rgba(26,22,18,.12);border-right:0;border-radius:999px 0 0 999px;padding:11px 8px 11px 14px;margin-right:-6px;box-shadow:0 8px 22px rgba(26,22,18,.16);max-width:0;opacity:0;overflow:hidden;white-space:nowrap;transition:max-width .45s cubic-bezier(.32,.72,0,1),opacity .3s,padding .45s}' +
      '#il-fab.talk .f-l{max-width:140px;opacity:1}#il-fab:not(.talk) .f-l{padding-left:0;padding-right:0;border:0}' +
      '#il-fab .f-s{order:1;width:54px;height:54px;border-radius:50%;background:#1a1612;border:1px solid rgba(26,22,18,.2);box-shadow:0 10px 26px rgba(26,22,18,.22);display:flex;align-items:center;justify-content:center;position:relative}' +
      '#il-fab .f-s img{width:32px;height:32px;filter:invert(1) sepia(1) saturate(4) hue-rotate(-16deg) brightness(.82);animation:ilWig 7s ease-in-out infinite}' +
      '#il-fab .f-s::after{content:"";position:absolute;top:3px;right:3px;width:10px;height:10px;border-radius:50%;background:#b8841f;box-shadow:0 0 0 2px #f7f4ec}' +
      '#il-fab.bump .f-s{animation:ilBump .6s cubic-bezier(.2,.9,.3,1.4)}' +
      '@keyframes ilWig{0%,86%,100%{transform:rotate(0)}89%{transform:rotate(-16deg) scale(1.08)}92%{transform:rotate(12deg) scale(1.08)}95%{transform:rotate(-6deg)}}' +
      '@keyframes ilBump{40%{transform:scale(1.22) rotate(-10deg)}}' +
      'html.ips-nosel #il-fab,body:has(.fd.on) #il-fab,body:has(.ips-overlay.open) #il-fab,body:has(#ips-list.open) #il-fab,body:has(.ipc-sheet.on) #il-fab{opacity:0;pointer-events:none;transform:scale(.8)}' +
      '@media (min-width:761px){#il-fab{display:none}}';
    document.head.appendChild(st);
    var b = document.createElement('button'); b.id = 'il-fab'; b.setAttribute('aria-label', 'Free THEREIAM stickers');
    b.innerHTML = '<span class="f-l">Free stickers</span><span class="f-s"><img src="logo2.png" alt=""/></span>';
    b.onclick = function () { open(); };
    document.body.appendChild(b);
    var talk = function () { b.classList.add('talk'); setTimeout(function () { b.classList.remove('talk'); }, 4200); };
    setTimeout(talk, 1800); setInterval(function () { if (!document.hidden) talk(); }, 45000);
  }
  function bump() { var b = document.getElementById('il-fab'); if (!b) return; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump', 'talk'); setTimeout(function () { b.classList.remove('talk'); }, 3000); }

  function maybeShow() {
    if (PHONE()) { fab(); return; }
    // not on top of a hoodie registration or a sign-in link
    if (/^#member/.test(location.hash) || /[?&](c|oobCode)=/.test(location.search)) return;
    if (/[?&]nolist\b/.test(location.search)) return;
    var s = load();
    if (s && (s.state === 'joined' || (s.state === 'dismissed' && Date.now() - s.t < AGAIN_DAYS * 864e5))) return;
    setTimeout(function () {
      var busy = document.querySelector('#submit-modal.open, #reader.open, #lightbox.open, #tr-player.sheet-open');
      if (!busy) open();
    }, 1600);
  }

  window.IPSList = { open: open, close: close, bump: bump, phone: PHONE };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeShow); else maybeShow();
})();
