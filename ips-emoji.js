/* An emoji button for text boxes on a computer. Phones already have one on the keyboard.
   IPSEmoji.add(textbox, before)  puts the button in front of an element
   IPSEmoji.button(function () { return textbox; })  just makes one
   The list (ips-emoji.json, from emojibase, MIT) loads the first time it's opened. */
(function () {
  'use strict';
  var on = matchMedia('(hover: hover) and (pointer: fine)').matches, DATA = null, box = null, KEY = 'ips_emoji';
  var IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.7"/><path d="M8.3 14.2c.9 1.3 2.2 2 3.7 2s2.8-.7 3.7-2M9.2 9.6v.4M14.8 9.6v.4"/></svg>';
  var TABS = [['😀', 'Smileys and people'], ['🌿', 'Nature'], ['🍕', 'Food'], ['✈️', 'Places'], ['🏀', 'Activities'], ['💡', 'Objects'], ['❤️', 'Symbols'], ['🏁', 'Flags']];
  // what people mean by the plain word
  var FIRST = { heart: '❤️', love: '❤️', laugh: '😂', lol: '😂', cry: '😭', ok: '👌', clap: '👏', pray: '🙏', muscle: '💪', happy: '😀', smile: '🙂', cool: '😎', party: '🎉', thumbs: '👍️', wave: '👋', star: '⭐️' };
  function recent() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function used(c) { try { localStorage.setItem(KEY, JSON.stringify([c].concat(recent().filter(function (x) { return x !== c; })).slice(0, 18))); } catch (e) {} }
  function style() {
    var s = document.createElement('style');
    s.textContent = '.em-b{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:none;color:#6d655b;cursor:pointer}.em-b:hover,.em-b[aria-expanded=true]{color:#1a1612;background:rgba(26,22,18,.07)}.em-b svg{width:22px;height:22px;display:block}' +
      '.em{position:fixed;z-index:9900;width:344px;height:372px;max-height:calc(100vh - 24px);box-sizing:border-box;display:flex;flex-direction:column;background:#fffdf9;color:#1a1612;border-radius:18px;box-shadow:0 12px 44px rgba(26,22,18,.24),0 0 0 1px rgba(26,22,18,.06);overflow:hidden;font-family:Inter,-apple-system,sans-serif}' +
      '.em input{flex:none;margin:12px 12px 8px;height:38px;box-sizing:border-box;padding:0 14px;border:0;border-radius:19px;outline:0;background:#f1ece2;color:#1a1612;font:400 15px Inter,-apple-system,sans-serif}.em input:focus{box-shadow:0 0 0 1.5px rgba(26,22,18,.35)}' +
      '.em-l{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 10px 8px;position:relative}.em-g{display:grid;grid-template-columns:repeat(8,1fr);padding-bottom:10px;content-visibility:auto;contain-intrinsic-size:auto 800px}.em-g+.em-g{border-top:1px solid rgba(26,22,18,.08);padding-top:10px}' +
      '.em button{border:0;background:none;padding:0;cursor:pointer;border-radius:9px;height:39px;font:24px/39px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;color:#1a1612}.em button:hover,.em button:focus-visible{background:#efe9dd;outline:0}.em-t{flex:none;display:flex;padding:5px 10px;border-top:1px solid rgba(26,22,18,.09)}.em-t button{flex:1;height:34px;font-size:18px;line-height:34px;filter:grayscale(1);opacity:.55}.em-t button:hover{opacity:1;filter:none}.em-n{padding:60px 0;text-align:center;font-size:15px;color:#857c70}';
    document.head.appendChild(s);
  }
  function put(ta, c) {
    var s = ta.selectionStart, e = ta.selectionEnd, max = ta.maxLength; if (max > 0 && ta.value.length - (e - s) + c.length > max) return;
    ta.setRangeText(c, s, e, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); used(c);
  }
  function shut(back) { if (!box) return; var b = box; box = null; b.el.remove(); b.btn.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc, true); removeEventListener('resize', bye); if (back && b.ta.isConnected) b.ta.focus(); }
  function bye() { shut(); }
  function away(e) {
    if (!box || box.el.contains(e.target) || box.btn.contains(e.target)) return; shut();
    // clicking an empty spot only puts the picker away, it doesn't also close what's behind it
    if (!e.target.closest('button,a,input,textarea,label')) { var eat = function (c) { c.preventDefault(); c.stopPropagation(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(function () { removeEventListener('click', eat, true); }, 500); }
  }
  function esc(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); shut(true); } else if (e.key === 'Enter' && box && e.target === box.el.querySelector('input')) { e.preventDefault(); e.stopImmediatePropagation(); var f = box.el.querySelector('.em-g button'); if (f && e.target.value.trim()) f.click(); } }
  function grid(a) { return '<div class="em-g">' + a.map(function (x) { return '<button type="button" tabindex="-1" data-e="' + x[0] + '" title="' + (x[1] || '').split('|')[0].replace(/"/g, '') + '">' + x[0] + '</button>'; }).join('') + '</div>'; }
  function open(btn, ta) {
    var el = document.createElement('div'); el.className = 'em'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Emojis');
    el.innerHTML = '<input type="text" placeholder="Search" aria-label="Search emojis" autocomplete="off" spellcheck="false"/><div class="em-l"></div><div class="em-t">' + TABS.map(function (t, i) { return '<button type="button" data-t="' + i + '" aria-label="' + t[1] + '" title="' + t[1] + '">' + t[0] + '</button>'; }).join('') + '</div>';
    document.body.appendChild(el); box = { el: el, btn: btn, ta: ta }; btn.setAttribute('aria-expanded', 'true');
    var r = btn.getBoundingClientRect(), h = el.offsetHeight, w = el.offsetWidth, y = r.top - h - 8; if (y < 12) y = Math.min(r.bottom + 8, innerHeight - h - 12);
    el.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 < innerWidth / 2 ? r.left : r.right - w)) + 'px'; el.style.top = Math.max(12, y) + 'px';
    var list = el.querySelector('.em-l'), q = el.querySelector('input'), off = 0;
    function all() { var rc = recent(); off = rc.length ? 1 : 0; list.innerHTML = (rc.length ? grid(rc.map(function (c) { return [c, '']; })) : '') + DATA.map(grid).join(''); }
    function find() {
      var v = q.value.trim().toLowerCase(); if (!DATA) return; if (!v) return all(); var z = [], a = [], b = [], ws = v.split(/\s+/);
      DATA.forEach(function (g) { g.forEach(function (x) { var s = ' ' + x[1].replace('|', ' '); if (!ws.every(function (k) { return s.indexOf(' ' + k) > -1; })) return; (x[1].split('|')[0] === v || FIRST[v] === x[0] ? z : s.indexOf(' ' + v) === 0 || (s + ' ').indexOf(' ' + v + ' ') > -1 ? a : b).push(x); }); });
      a = z.concat(a, b).slice(0, 160); list.innerHTML = a.length ? grid(a) : '<div class="em-n">Nothing found</div>'; list.scrollTop = 0;
    }
    q.oninput = find;
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.e) { put(box.ta, b.dataset.e); return; }
      if (!DATA) return; if (q.value) { q.value = ''; all(); } var g = list.children[+b.dataset.t + off]; if (g) { list.scrollTop = g.offsetTop; requestAnimationFrame(function () { list.scrollTop = g.offsetTop; }); }
    };
    addEventListener('pointerdown', away, true); addEventListener('keydown', esc, true); addEventListener('resize', bye); q.focus({ preventScroll: true });
    if (DATA) return all();
    fetch('ips-emoji.json?v=1').then(function (x) { if (!x.ok) throw 0; return x.json(); }).then(function (d) { DATA = d; if (box && box.el === el) find(); }).catch(function () { list.innerHTML = '<div class="em-n">Couldn’t load. Try again.</div>'; });
  }
  function button(get) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'em-b'; b.setAttribute('aria-label', 'Add an emoji'); b.setAttribute('aria-expanded', 'false'); b.title = 'Emoji'; b.innerHTML = IC;
    b.onpointerdown = function (e) { e.preventDefault(); };   // the cursor stays where it was
    b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); if (box && box.btn === b) return shut(true); shut(); var t = get(); if (t) open(b, t); };
    return b;
  }
  if (on) style();
  window.IPSEmoji = { on: on, button: button, add: function (ta, before) { if (on && ta && before) before.parentNode.insertBefore(button(function () { return ta; }), before); } };
})();
