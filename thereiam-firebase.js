/**
 * THEREIAM — Cloud Sync via Firebase Realtime Database
 * Admin changes save here. Every visitor reads from here.
 */

const THEREIAM_DB = 'https://thereiam-d3127-default-rtdb.firebaseio.com';

const CLOUD_KEYS = ['music', 'podcasts', 'hoodies', 'archive', 'sightings', 'brandPhotos'];

window.THEREIAM_CLOUD = {

  write: function(data) {
    var payload = {};
    CLOUD_KEYS.forEach(function(k) { if (data[k] != null) payload[k] = data[k]; });
    return fetch(THEREIAM_DB + '/content.json', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(function(r) { return r.json(); })
    .then(function(result) {
      if (result && result.error) throw new Error(result.error);
      return result;
    });
  },

  read: function() {
    return fetch(THEREIAM_DB + '/content.json?t=' + Date.now())
      .then(function(r) { return r.json(); })
      .then(function(data) {
        if (data && data.error) return null;
        return data;
      })
      .catch(function() { return null; });
  }
};

// ── Auto-read content + publication settings on every page load ──
(function() {
  var contentReq = fetch(THEREIAM_DB + '/content.json?t=' + Date.now())
    .then(function(r) { return r.json(); }).catch(function() { return null; });
  var pubReq = fetch(THEREIAM_DB + '/settings/publication.json?t=' + Date.now())
    .then(function(r) { return r.json(); }).catch(function() { return null; });

  Promise.all([contentReq, pubReq]).then(function(results) {
    var data = results[0];
    var pub  = results[1];

    // Patch THEREIAM_CONTENT with cloud data
    if (data && typeof THEREIAM_CONTENT !== 'undefined') {
      CLOUD_KEYS.forEach(function(key) {
        if (data[key] != null) THEREIAM_CONTENT[key] = data[key];
      });
    }

    // Update Vol. / edition header if present on this page
    if (pub && pub.vol) {
      var text = 'Vol. ' + pub.vol + ' · ' + pub.month + ' ' + pub.year;
      var el = document.getElementById('pub-edition');
      if (el) el.textContent = text;
    }

    document.dispatchEvent(new Event('thereiam:cloud-ready'));
  });
})();
