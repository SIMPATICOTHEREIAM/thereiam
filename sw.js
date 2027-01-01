/* In Plain Sight: phone notifications and the number on the app icon */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  var jobs = [self.registration.showNotification(d.title || 'In Plain Sight', {
    body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: d.tag || undefined, data: { url: d.url || '/', badge: d.badge }
  })];
  var nav = self.navigator;
  if (nav && typeof d.badge === 'number') jobs.push(d.badge > 0 && nav.setAppBadge ? nav.setAppBadge(d.badge) : nav.clearAppBadge ? nav.clearAppBadge() : null);
  e.waitUntil(Promise.all(jobs).catch(function () {}));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  // take one off the app icon right away; the page sets the exact number once it opens
  var nb = e.notification.data && e.notification.data.badge, nav = self.navigator;
  if (nav && typeof nb === 'number' && /[?&]rn=/.test(e.notification.data.url || '')) { try { nb > 1 && nav.setAppBadge ? nav.setAppBadge(nb - 1) : nav.clearAppBadge && nav.clearAppBadge(); } catch (x) {} }
  var url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  // also leave a note: a phone that is waking the app up can drop the message below, and the page reads this instead
  var note = self.caches ? caches.open('ips-open').then(function (c) { return c.put('/__open', new Response(JSON.stringify({ url: url, at: Date.now() }))); }).catch(function () {}) : null;
  e.waitUntil(note);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ws) {
    ws = ws.filter(function (w) { return w.frameType !== 'nested'; });   // not the shop opened over the main page
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i]; if (!('focus' in w)) continue;
      // tell the open page where to go (works even if this worker doesn't control it), then bring it forward
      try { w.postMessage({ type: 'open', url: url }); } catch (x) {}
      return w.focus().catch(function () {});
    }
    return self.clients.openWindow(url);
  }));
});
