/* In Plain Sight: the site's static files, plus /api/push, which sends phone notifications.
   Secrets (Cloudflare → Worker → Settings → Variables and Secrets):
     VAPID_PRIVATE  the private key JSON we generated for push
     DB_SECRET      Firebase Realtime Database secret, so this worker can read who to notify */
import { sendPush, b64u } from './webpush.js';

const DB = 'https://thereiam-d3127-default-rtdb.firebaseio.com';
const API_KEY = 'AIzaSyBzxh0vBovaPRpW7umikJC_-QPot23eEMY';
const ADMIN = 'martrell@thereiam.info';
const SUBJECT = 'mailto:martrell@thereiam.info';

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const keyOf = (s) => String(s).replace(/[.#$\[\]\/]/g, '_').slice(0, 80);

function db(env) {
  const q = (path, qs) => DB + path + '.json?auth=' + encodeURIComponent(env.DB_SECRET) + (qs ? '&' + qs : '');
  return {
    get: (p, qs) => fetch(q(p, qs)).then((r) => (r.ok ? r.json() : null)),
    patch: (p, v) => fetch(q(p), { method: 'PATCH', body: JSON.stringify(v) }),
    del: (p) => fetch(q(p), { method: 'DELETE' })
  };
}

/* who is calling: a signed-in member or the THEREIAM admin, checked with Firebase */
async function caller(req) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t) return null;
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: t }) });
  if (!r.ok) return null;
  const u = ((await r.json()).users || [])[0];
  return u ? { uid: u.localId, email: (u.email || '').toLowerCase(), admin: (u.email || '').toLowerCase() === ADMIN } : null;
}

function postLink(pid, cid) { const c = cid ? '/c/' + cid : ''; return /^s_/.test(pid) ? '/#photo/' + pid + c : /^p_/.test(pid) ? '/#words/' + pid + c : '/#all'; }
const short = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const who = (n) => (n === 'thereiam' ? 'THEREIAM' : '@' + n);

/* the number on the app icon: unread mentions + orders on their way */
async function badge(d, uid) {
  const [n, o] = await Promise.all([
    d.get('/notifs/' + uid, 'orderBy=%22read%22&equalTo=false'),
    d.get('/orders', 'orderBy=%22uid%22&equalTo=%22' + encodeURIComponent(uid) + '%22')
  ]);
  const open = Object.values(o || {}).filter((x) => x && ['shipped', 'delivered', 'cancelled'].indexOf(x.status) < 0).length;
  return Object.keys(n || {}).length + open;
}

async function deliver(env, d, uids, msg, withBadge, log) {
  const jwk = JSON.parse(env.VAPID_PRIVATE);
  let sent = 0;
  for (const uid of uids) {
    const subs = await d.get('/push/' + uid);
    if (!subs) continue;
    const data = Object.assign({}, msg);
    if (withBadge) data.badge = await badge(d, uid);
    await Promise.all(Object.keys(subs).map(async (k) => {
      const s = subs[k]; if (!s || !s.endpoint) return;
      try {
        const st = await sendPush(s, data, jwk, SUBJECT);
        if (log) log.push({ to: new URL(s.endpoint).host, status: st });
        console.log('push', uid, new URL(s.endpoint).host, st);
        if (st === 404 || st === 410) await d.del('/push/' + uid + '/' + k);
        else if (st < 300) sent++;
      } catch (e) { if (log) log.push({ error: String(e && e.message || e) }); console.log('push error', String(e)); }
    }));
  }
  return sent;
}

async function handle(req, env) {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  if (!env.VAPID_PRIVATE || !env.DB_SECRET) return json({ error: 'push not set up' }, 503);
  const me = await caller(req); if (!me) return json({ error: 'sign in' }, 401);
  let b = {}; try { b = await req.json(); } catch (e) {}
  const d = db(env);

  // "send me a test": goes to the caller's own devices and reports what each push service said
  if (b.kind === 'test') {
    const log = [];
    const subs = await d.get('/push/' + me.uid);
    const sent = await deliver(env, d, [me.uid], { title: 'In Plain Sight', body: 'Notifications are on. You’ll hear about replies, mentions, orders and drops here.', url: '/#member', tag: 'test' }, true, log);
    return json({ ok: sent > 0, sent, devices: Object.keys(subs || {}).length, log });
  }

  // a reply or mention someone just made: only its author can ring the bell, once
  if (b.kind === 'notif') {
    const to = keyOf(b.to), nid = keyOf(b.nid);
    const n = await d.get('/notifs/' + to + '/' + nid);
    if (!n || n.from !== me.uid || n.pushed) { console.log('notif skipped', to, nid, !!n, n && n.from === me.uid, n && n.pushed); return json({ ok: false }); }
    if (Date.now() - Date.parse(n.at) > 15 * 60 * 1000) { console.log('notif too old', to, nid); return json({ ok: false }); }
    await d.patch('/notifs/' + to + '/' + nid, { pushed: true });
    const sent = await deliver(env, d, [to], {
      title: who(n.fromName || 'someone') + (n.type === 'reply' ? ' replied' : ' mentioned you'),
      body: short(n.text, 140), url: postLink(n.post, n.cid), tag: 'n-' + nid
    }, true);
    return json({ ok: true, sent });
  }

  if (!me.admin) return json({ error: 'not allowed' }, 403);

  if (b.kind === 'order') {
    const o = await d.get('/orders/' + keyOf(b.id)); if (!o || !o.uid) return json({ ok: false });
    const item = short(o.item || 'your order', 60);
    const M = {
      confirmed: ['Order confirmed', item + ' is confirmed. We’ll let you know when it’s printing.'],
      printing: ['Printing now', item + ' is being printed by hand in Baltimore.'],
      shipped: ['Your order shipped', item + (o.carrier ? ' is on its way with ' + o.carrier + '.' : ' is on its way.')],
      delivered: ['Delivered', item + ' was delivered. Wear it well.'],
      cancelled: ['Order cancelled', item + ' was cancelled. Reply to us if that’s a surprise.']
    }[o.status];
    if (!M) return json({ ok: false });
    return json({ ok: true, sent: await deliver(env, d, [o.uid], { title: M[0], body: M[1], url: '/#member', tag: 'o-' + b.id }, true) });
  }

  if (b.kind === 'sub') {
    const s = await d.get('/submissions/' + keyOf(b.id)); if (!s || !s.uid) return json({ ok: false });
    const t = s.title ? '“' + short(s.title, 50) + '”' : 'Your submission';
    const M = s.status === 'published' ? ['You’re in the archive', t + ' is now part of In Plain Sight.'] : s.status === 'archived' ? ['Thanks for sending it in', t + ' wasn’t picked this time. Keep them coming.'] : null;
    if (!M) return json({ ok: false });
    return json({ ok: true, sent: await deliver(env, d, [s.uid], { title: M[0], body: M[1], url: '/#member', tag: 's-' + b.id }, true) });
  }

  if (b.kind === 'won') {
    const g = await d.get('/giveaways/' + keyOf(b.id)); if (!g || !g.winner || !g.winner.uid) return json({ ok: false });
    return json({ ok: true, sent: await deliver(env, d, [g.winner.uid], { title: 'You won', body: 'You won the ' + short(g.title || 'giveaway', 60) + '. We’ll be in touch.', url: '/#member', tag: 'w-' + b.id }, true) });
  }

  // a new vote or giveaway: every member with notifications on
  if (b.kind === 'poll' || b.kind === 'giveaway') {
    const x = await d.get((b.kind === 'poll' ? '/polls/' : '/giveaways/') + keyOf(b.id)); if (!x) return json({ ok: false });
    const [mem, subs] = await Promise.all([d.get('/members', 'shallow=false'), d.get('/push', 'shallow=true')]);
    const uids = Object.keys(subs || {}).filter((u) => mem && mem[u] && (mem[u].monthly || (mem[u].hoodies && Object.keys(mem[u].hoodies).length)));
    const msg = b.kind === 'poll'
      ? { title: 'New vote', body: short(x.question, 120), url: '/#member', tag: 'p-' + b.id }
      : { title: 'New giveaway', body: short(x.title || 'A new giveaway for members.', 120), url: '/#member', tag: 'g-' + b.id };
    return json({ ok: true, sent: await deliver(env, d, uids, msg, false) });
  }

  return json({ error: 'unknown kind' }, 400);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/api/push') { try { return await handle(req, env); } catch (e) { return json({ error: 'failed' }, 500); } }
    return env.ASSETS.fetch(req);
  }
};
