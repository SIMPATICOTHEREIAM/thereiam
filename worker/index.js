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

function postLink(pid, cid) { const c = cid ? '/c/' + cid : ''; return /^s_/.test(pid) ? '/#photo/' + pid + c : /^p_/.test(pid) ? '/#words/' + pid + c : /^t_/.test(pid) ? '/#forum/' + String(pid).slice(2) + c : '/#all'; }
const short = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const who = (n) => (n === 'thereiam' ? 'THEREIAM' : n);

/* who a post belongs to: the person whose submission it came from, otherwise THEREIAM */
async function ownerOf(d, pid) {
  const f = /^t_(.+)$/.exec(String(pid || '')); if (f) { const e = await d.get('/forum/' + keyOf(f[1])); return e ? { uid: e.uid, e } : null; }
  const m = /^(s|p)_(.+)$/.exec(String(pid || '')); if (!m) return null;
  const e = await d.get('/content/' + (m[1] === 's' ? 'sightings' : 'archive') + '/' + keyOf(m[2]));
  if (e && e.fromSubmission) { const s = await d.get('/submissions/' + keyOf(e.fromSubmission)); if (s && s.uid) return { uid: s.uid, e }; }
  return { uid: await d.get('/usernames/thereiam'), e };
}
const postName = (pid, e) => e ? short(/^s_/.test(pid) ? [e.city || e.location, e.date].filter(Boolean).join(' · ') : e.title, 50) : '';
const withQ = (u, q) => q ? u.replace(/^\/(\?[^#]*)?/, (m, e) => '/' + (e ? e + '&' : '?') + q) : u;
const strip = (t) => String(t || '').replace(/^(@[a-z0-9_.]+[\s,]+)+/i, '') || String(t || '');

/* the number on the app icon: unread mentions + orders on their way */
async function badge(d, uid) {
  const [n, o, r] = await Promise.all([
    d.get('/notifs/' + uid, 'orderBy=%22read%22&equalTo=false'),
    d.get('/orders', 'orderBy=%22uid%22&equalTo=%22' + encodeURIComponent(uid) + '%22'),
    d.get('/myrooms/' + uid)
  ]);
  const open = Object.values(o || {}).filter((x) => x && ['delivered', 'cancelled'].indexOf(x.status) < 0).length;
  const rooms = Object.values(r || {}).filter((x) => x && x.at && (!x.seen || String(x.seen) < String(x.at))).length;
  return Object.keys(n || {}).length + open + rooms;
}

/* each person's switches in Account → Notifications; anything not set is on */
async function wants(d, uid, cat) {
  if (!cat) return true;
  const p = await d.get('/notifprefs/' + uid + '/' + cat);
  return p !== false;
}

async function deliver(env, d, uids, msg, withBadge, log, cat) {
  const jwk = JSON.parse(env.VAPID_PRIVATE);
  let sent = 0;
  for (const uid of uids) {
    if (!(await wants(d, uid, cat))) continue;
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
  let b = {}; try { b = await req.json(); } catch (e) {}
  const d = db(env);

  if (b.kind === 'smile') {
    // a smile on a forum reply goes to whoever wrote the reply
    const pid = keyOf(b.post), rp = /^r_(.+)$/.exec(pid), on = rp ? keyOf(b.on) : pid, cid = rp ? keyOf(rp[1]) : '';
    let o; if (rp) { const c = /^t_/.test(on) && await d.get('/comments/' + on + '/' + cid); o = c ? { uid: c.uid, e: { title: strip(c.text) } } : null; } else o = await ownerOf(d, pid);
    if (!o || !o.uid) return json({ ok: false });
    const last = (await d.get('/likepush/' + pid)) || {};
    const total = Number(await d.get('/smiles/' + pid)) || 0;
    if (total <= (last.n || 0) || Date.now() - (last.at || 0) < 10 * 60 * 1000) return json({ ok: true, held: true });
    await d.patch('/likepush/' + pid, { at: Date.now(), n: total });
    const fresh = total - (last.n || 0), name = postName(pid, o.e);
    await fetch(DB + '/notifs/' + o.uid + '.json?auth=' + encodeURIComponent(env.DB_SECRET), { method: 'POST', body: JSON.stringify({ from: '', type: 'like', post: on, ...(rp ? { cid } : {}), at: new Date().toISOString(), read: false, pushed: true, total, fresh: Math.max(1, fresh), ...(/^t_/.test(on) && name ? { title: name } : {}) }) });
    const title = fresh > 1 && last.n ? fresh + ' people smiled' : 'Someone smiled', body = short((/^s_/.test(pid) ? o.e && o.e.caption : '') || name || 'On your ' + (rp ? 'reply' : 'post'), 80);
    return json({ ok: true, sent: await deliver(env, d, [o.uid], { title, body, url: postLink(on, cid), tag: 'l-' + pid }, false, null, 'likes') });
  }

  const me = await caller(req); if (!me) return json({ error: 'sign in' }, 401);

  // "send me a test": goes to the caller's own devices and reports what each push service said
  if (b.kind === 'test') {
    const log = [];
    const subs = await d.get('/push/' + me.uid);
    const sent = await deliver(env, d, [me.uid], { title: 'Notifications', body: 'On. Choose what you hear about in Account → Notifications.', url: '/#member', tag: 'test' }, true, log);
    return json({ ok: sent > 0, sent, devices: Object.keys(subs || {}).length, log });
  }

  // a reply or mention someone just made: only its author can ring the bell, once
  if (b.kind === 'notif') {
    const to = keyOf(b.to), nid = keyOf(b.nid);
    const n = await d.get('/notifs/' + to + '/' + nid);
    if (!n || n.from !== me.uid || n.pushed) { console.log('notif skipped', to, nid, !!n, n && n.from === me.uid, n && n.pushed); return json({ ok: false }); }
    if (Date.now() - Date.parse(n.at) > 15 * 60 * 1000) { console.log('notif too old', to, nid); return json({ ok: false }); }
    await d.patch('/notifs/' + to + '/' + nid, { pushed: true });
    const isReply = n.type === 'reply';
    const sent = await deliver(env, d, [to], {
      title: who(n.fromName || 'Someone') + (isReply ? ' replied' : ' mentioned you'),
      body: short(strip(n.text), 120), url: withQ(postLink(n.post, n.cid), 'rn=' + nid), tag: 'n-' + nid
    }, true, null, isReply ? 'replies' : 'mentions');
    return json({ ok: true, sent });
  }

  // a message in a private room: tell the other person
  if (b.kind === 'room') {
    const rid = String(b.rid || '').slice(0, 200).replace(/[.#$\[\]\/]/g, '_'), mid = keyOf(b.mid);
    const [room, m] = await Promise.all([d.get('/rooms/' + rid), d.get('/roommsg/' + rid + '/' + mid)]);
    if (!room || room.closed || !room.members || !room.members[me.uid] || !m || m.uid !== me.uid || m.pushed) return json({ ok: false });
    if (Date.now() - Date.parse(m.at) > 15 * 60 * 1000) return json({ ok: false });
    await d.patch('/roommsg/' + rid + '/' + mid, { pushed: true });
    const to = Object.keys(room.members).filter((u) => u !== me.uid);
    const fromName = (await d.get('/members/' + me.uid + '/username')) || '';
    const sent = await deliver(env, d, to, { title: who(fromName || 'Someone') + ' sent a message', body: short(m.text, 120), url: withQ(postLink(room.post, room.cid), 'room=' + rid), tag: 'r-' + rid }, true, null, 'rooms');
    return json({ ok: true, sent });
  }

  // someone was added to a room by its owner
  if (b.kind === 'roomadd') {
    const rid = String(b.rid || '').slice(0, 200).replace(/[.#$\[\]\/]/g, '_'), uid = keyOf(b.uid);
    const room = await d.get('/rooms/' + rid);
    if (!room || room.a !== me.uid || !room.members || !room.members[uid] || uid === me.uid) return json({ ok: false });
    const fromName = (await d.get('/members/' + me.uid + '/username')) || '';
    return json({ ok: true, sent: await deliver(env, d, [uid], { title: who(fromName || 'Someone') + ' added you to a room', body: 'Only the people in it can see it', url: withQ(postLink(room.post, room.cid), 'room=' + rid), tag: 'r-' + rid }, true, null, 'rooms') });
  }

  // a report: let THEREIAM know there's something to look at
  if (b.kind === 'report') {
    const rp = await d.get('/reports/' + keyOf(b.id));
    if (!rp || rp.by !== me.uid || rp.pushed) return json({ ok: false });
    await d.patch('/reports/' + keyOf(b.id), { pushed: true });
    const admin = await d.get('/usernames/thereiam'); if (!admin) return json({ ok: false });
    const what = rp.kind === 'room' ? 'a room message' : /^t_/.test(rp.post) && !rp.cid ? 'a community post' : 'a comment';
    return json({ ok: true, sent: await deliver(env, d, [admin], { title: 'Reports', body: rp.reason + ': ' + what + (rp.authorName ? ' by ' + who(rp.authorName) : '') + ' · “' + short(rp.text, 70) + '”', url: '/admin.html#reports', tag: 'rep-' + b.id }, false) });
  }

  // a new comment: tell whoever the post belongs to (unless they were already told as a reply or mention)
  if (b.kind === 'comment') {
    const pid = keyOf(b.post), cid = keyOf(b.cid);
    const c = await d.get('/comments/' + pid + '/' + cid);
    if (!c || c.uid !== me.uid || Date.now() - Date.parse(c.at) > 15 * 60 * 1000) return json({ ok: false });
    const o = await ownerOf(d, pid); if (!o || !o.uid || o.uid === me.uid) return json({ ok: false });
    if (c.parent) { const par = await d.get('/comments/' + pid + '/' + keyOf(c.parent) + '/uid'); if (par === o.uid) return json({ ok: false }); }
    const oname = await d.get('/members/' + o.uid + '/username');
    if (oname && new RegExp('(^|\\s)@' + oname.replace(/\./g, '\\.') + '\\b', 'i').test(c.text || '')) return json({ ok: false });
    const fromName = (await d.get('/members/' + me.uid + '/username')) || c.name || '';
    const n = { from: me.uid, fromName, type: 'comment', post: pid, cid, text: short(c.text, 140), at: c.at, read: false, pushed: true };
    const title = short(b.title || postName(pid, o.e), 120); if (title) n.title = title;
    if (b.thumb && /^https:\/\//.test(b.thumb)) n.thumb = String(b.thumb).slice(0, 300);
    const made = await (await fetch(DB + '/notifs/' + o.uid + '.json?auth=' + encodeURIComponent(env.DB_SECRET), { method: 'POST', body: JSON.stringify(n) })).json().catch(() => ({}));
    const sent = await deliver(env, d, [o.uid], { title: who(fromName || 'Someone') + (/^t_/.test(pid) ? ' replied' : ' commented'), body: short(strip(c.text), 120), url: withQ(postLink(pid, cid), made && made.name ? 'rn=' + made.name : ''), tag: 'c-' + cid }, true, null, 'comments');
    return json({ ok: true, sent });
  }

  if (!me.admin) return json({ error: 'not allowed' }, 403);

  if (b.kind === 'order') {
    const o = await d.get('/orders/' + keyOf(b.id)); if (!o || !o.uid) return json({ ok: false });
    const item = short(o.item || 'your order', 60);
    const M = {
      confirmed: ['Order confirmed', item],
      printing: [o.kind === 'gold' ? 'Packing your order' : 'Printing your order', item],
      shipped: ['Shipped' + (o.carrier ? ' with ' + o.carrier : ''), item],
      delivered: ['Delivered', item],
      cancelled: ['Order cancelled', item]
    }[o.status];
    if (!M) return json({ ok: false });
    return json({ ok: true, sent: await deliver(env, d, [o.uid], { title: M[0], body: M[1], url: '/?tab=orders#member', tag: 'o-' + b.id }, true, null, 'orders') });
  }

  if (b.kind === 'sub') {
    const s = await d.get('/submissions/' + keyOf(b.id)); if (!s || !s.uid) return json({ ok: false });
    const t = s.title ? '“' + short(s.title, 50) + '”' : 'Your submission';
    const M = s.status === 'published' ? ['You’re in the archive', t] : s.status === 'archived' ? ['Not this time', t] : null;
    if (!M) return json({ ok: false });
    return json({ ok: true, sent: await deliver(env, d, [s.uid], { title: M[0], body: M[1], url: '/?tab=submissions#member', tag: 's-' + b.id }, true, null, 'submissions') });
  }

  if (b.kind === 'won') {
    const g = await d.get('/giveaways/' + keyOf(b.id)); if (!g || !g.winner || !g.winner.uid) return json({ ok: false });
    return json({ ok: true, sent: await deliver(env, d, [g.winner.uid], { title: 'You won', body: short(g.title || 'The giveaway', 80), url: '/?tab=community#member', tag: 'w-' + b.id }, true, null, 'community') });
  }

  // a new vote or giveaway: every member with notifications on
  if (b.kind === 'poll' || b.kind === 'giveaway') {
    const x = await d.get((b.kind === 'poll' ? '/polls/' : '/giveaways/') + keyOf(b.id)); if (!x) return json({ ok: false });
    const [mem, subs] = await Promise.all([d.get('/members', 'shallow=false'), d.get('/push', 'shallow=true')]);
    const uids = Object.keys(subs || {}).filter((u) => mem && mem[u] && (mem[u].monthly || (mem[u].hoodies && Object.keys(mem[u].hoodies).length)));
    const msg = b.kind === 'poll'
      ? { title: 'New vote', body: short(x.question, 110), url: '/?tab=community#member', tag: 'p-' + b.id }
      : { title: 'New giveaway', body: short(x.title || 'For members', 110), url: '/?tab=community#member', tag: 'g-' + b.id };
    return json({ ok: true, sent: await deliver(env, d, uids, msg, false, null, 'community') });
  }

  return json({ error: 'unknown kind' }, 400);
}

/* Stripe tells us when a Gold subscription starts or ends.
   Secret: STRIPE_WEBHOOK_SECRET (whsec_…) from the webhook you add in Stripe → Developers → Webhooks */
async function stripeHook(req, env) {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  if (!env.STRIPE_WEBHOOK_SECRET || !env.DB_SECRET) return json({ error: 'not set up' }, 503);
  const body = await req.text(), sig = req.headers.get('Stripe-Signature') || '';
  const parts = Object.fromEntries(sig.split(',').map((x) => x.split('=')).filter((x) => x.length === 2).map(([k, v]) => [k.trim(), v]));
  const v1s = sig.split(',').filter((x) => x.trim().startsWith('v1=')).map((x) => x.trim().slice(3));
  if (!parts.t || !v1s.length || Math.abs(Date.now() / 1000 - Number(parts.t)) > 600) return json({ error: 'bad signature' }, 400);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(parts.t + '.' + body)));
  const hex = Array.from(mac).map((b) => b.toString(16).padStart(2, '0')).join('');
  if (!v1s.includes(hex)) return json({ error: 'bad signature' }, 400);
  const ev = JSON.parse(body), o = (ev.data && ev.data.object) || {}, d = db(env);
  const setGold = async (uid, on, cust, sub, ends) => {
    if (!uid) return;
    await d.patch('/members/' + uid, { monthly: on });
    await d.patch('/profiles/' + uid, { paid: on });
    await d.patch('/gold/' + uid, Object.assign({ active: on, at: new Date().toISOString() }, cust ? { customer: cust } : {}, sub ? { sub } : {}, { ends: (on && ends) || null, asked: null }));
    if (cust) await d.patch('/stripecust', { [keyOf(cust)]: uid });
    console.log('gold', uid, on);
  };
  if (ev.type === 'checkout.session.completed' && o.mode === 'subscription' && o.client_reference_id) {
    const uid = keyOf(o.client_reference_id);
    if (await d.get('/members/' + uid + '/email')) await setGold(uid, true, o.customer, o.subscription);
  } else if (ev.type === 'customer.subscription.deleted' || ev.type === 'customer.subscription.updated') {
    const uid = o.customer ? await d.get('/stripecust/' + keyOf(o.customer)) : null;
    if (uid) await setGold(uid, ev.type === 'customer.subscription.updated' && ['active', 'trialing', 'past_due'].indexOf(o.status) >= 0, null, o.id, endsAt(o));
  }
  return json({ ok: true });
}

/* when a subscription set to cancel actually stops */
function endsAt(s) { const t = s.cancel_at || (s.cancel_at_period_end && (s.current_period_end || ((((s.items || {}).data || [])[0]) || {}).current_period_end)); return t ? new Date(t * 1000).toISOString() : ''; }

/* a Gold member checking on, cancelling or keeping their own subscription.
   Secret: STRIPE_SECRET_KEY (a restricted key that can write Subscriptions). Without it, members go to the Stripe
   portal link if there is one, otherwise THEREIAM gets a notification to cancel it by hand */
async function goldSelf(req, env) {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  if (!env.DB_SECRET) return json({ error: 'not set up' }, 503);
  const u = await caller(req); if (!u) return json({ error: 'sign in' }, 401);
  let b = {}; try { b = await req.json(); } catch (e) {}
  if (['status', 'cancel', 'keep'].indexOf(b.do) < 0) return json({ error: 'unknown' }, 400);
  const d = db(env), uid = keyOf(u.uid), [on, g0] = await Promise.all([d.get('/members/' + uid + '/monthly'), d.get('/gold/' + uid)]), g = g0 || {};
  if (on !== true) return json({ ok: true, off: true });
  if (b.do === 'status') return json({ ok: true, ends: g.ends || '', asked: !!g.asked });
  const at = new Date().toISOString(), name = (await d.get('/members/' + uid + '/username')) || u.email;
  const tell = async (body) => { try { await deliver(env, d, [await d.get('/usernames/thereiam')], { title: short(name + ' cancelled Gold', 60), body, url: '/?tab=activity#member', tag: 'gold-' + uid }, true, null, null); } catch (e) {} };
  const must = async (p, v) => { const r = await d.patch(p, v); if (!r.ok) throw new Error('db ' + r.status); };
  if (!g.sub && !g.customer) {          // turned on by hand, nothing with Stripe to stop
    if (b.do === 'keep') return json({ ok: true });
    await must('/members/' + uid, { monthly: false }); await must('/profiles/' + uid, { paid: false }); await must('/gold/' + uid, { active: false, at });
    await tell('No subscription on file. Gold is off.'); return json({ ok: true, off: true });
  }
  if (g.sub && env.STRIPE_SECRET_KEY) {
    const r = await fetch('https://api.stripe.com/v1/subscriptions/' + encodeURIComponent(g.sub), { method: 'POST', headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'cancel_at_period_end=' + (b.do === 'cancel') });
    const s = await r.json().catch(() => ({})); if (!r.ok || !s.id) { console.log('stripe cancel', r.status, s.error && s.error.code); return json({ error: 'failed' }, 502); }
    const ends = b.do === 'cancel' ? endsAt(s) : ''; await must('/gold/' + uid, { ends: ends || null, asked: null });
    if (b.do === 'cancel') await tell(ends ? 'Ends ' + ends.slice(0, 10) : 'Ends at the end of this month’s payment');
    return json({ ok: true, ends });
  }
  const st = (await d.get('/content/shopSettings')) || {}; if (st.goldPortal) return json({ ok: true, portal: st.goldPortal });
  if (b.do === 'keep') return json({ error: 'failed' }, 502);
  await must('/gold/' + uid, { asked: at }); await tell('Cancel their subscription in Stripe so they aren’t charged again.');
  return json({ ok: true, asked: true });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/api/push') { try { return await handle(req, env); } catch (e) { return json({ error: 'failed' }, 500); } }
    if (url.pathname === '/api/stripe') { try { return await stripeHook(req, env); } catch (e) { console.log('stripe error', String(e)); return json({ error: 'failed' }, 500); } }
    if (url.pathname === '/api/gold') { try { return await goldSelf(req, env); } catch (e) { console.log('gold error', String(e)); return json({ error: 'failed' }, 500); } }
    return env.ASSETS.fetch(req);
  }
};
