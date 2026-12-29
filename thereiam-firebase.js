/**
 * THEREIAM — Cloud Sync via Firebase Realtime Database
 * Admin changes save here. Every visitor reads from here.
 *
 * SETUP (one time — see ADMIN-SETUP.md):
 *   apiKey     → Firebase console → Project settings → General → Web API Key.
 *                Turns on real sign-in for admin.html (email + password).
 *   cloudinary → unsigned upload preset name. Turns on photo/audio uploads
 *                in admin and in the public "Submit Your Work" form.
 * Neither value is a secret; both are safe in a public file.
 */

window.THEREIAM_CONFIG = {
  db:         'https://thereiam-d3127-default-rtdb.firebaseio.com',
  apiKey:     'AIzaSyBzxh0vBovaPRpW7umikJC_-QPot23eEMY',   // Firebase Web API Key (public by design)
  adminEmail: 'martrell@thereiam.info',
  authDomain: 'thereiam-d3127.firebaseapp.com',
  projectId:  'thereiam-d3127',
  social:     ['google'],   // one-tap sign in buttons; add 'apple' and 'microsoft' once they're turned on in Firebase
  cloudinary: { cloud: 'dldobufsx', preset: 'THEREIAM' }   // unsigned upload preset; the site picks the folder per upload
};

const THEREIAM_DB = window.THEREIAM_CONFIG.db;

// Image delivery: Cloudinary converts any upload (iPhone HEIC, TIFF, huge JPGs) into a
// web-friendly format sized for the screen. Non-Cloudinary links pass through untouched.
window.THEREIAM_IMG = function (url, width) {
  if (!url || typeof url !== 'string') return url;
  var m = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/);
  if (!m) return url;
  var rest = m[2];
  if (!/^(v\d+\/|[^/]*\/)?/.test(rest)) return url;
  if (/^[a-z]_[^/]*\//.test(rest)) return url;           // already has a transformation
  rest = rest.replace(/\.(heic|heif|tiff?|bmp)$/i, '.jpg');
  // WebP, not f_auto: f_auto sends iPhone Safari JPEG XL, which iOS often fails to draw (blank covers)
  return m[1] + 'f_webp,q_auto,c_limit,w_' + (width || 1600) + '/' + rest;
};

const CLOUD_KEYS = ['music', 'podcasts', 'hoodies', 'archive', 'sightings', 'brandPhotos', 'shopEssentials', 'shopOneOfOnes', 'shopSettings', 'shopLookbook'];

window.THEREIAM_CLOUD = {

  // Public: anyone can add a new submission (they can't read or change others)
  submit: function (sub) {
    return fetch(THEREIAM_DB + '/submissions.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  },

  read: function () {
    return fetch(THEREIAM_DB + '/content.json?t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.error) return null;
        return data;
      })
      .catch(function () { return null; });
  }
};

// ── Auto-read content + publication settings on every page load ──
(function() {
  if (window.THEREIAM_NO_AUTOLOAD) return;
  var contentReq = fetch(THEREIAM_DB + '/content.json?t=' + Date.now())
    .then(function(r) { return r.json(); }).catch(function() { return null; });
  var pubReq = fetch(THEREIAM_DB + '/settings/publication.json?t=' + Date.now())
    .then(function(r) { return r.json(); }).catch(function() { return null; });

  Promise.all([contentReq, pubReq]).then(function(results) {
    var data = results[0];
    var pub  = results[1];

    // Patch THEREIAM_CONTENT with cloud data (a cloud section replaces the file's section)
    if (data && !data.error && typeof THEREIAM_CONTENT !== 'undefined') {
      CLOUD_KEYS.forEach(function(key) {
        if (data[key] != null) THEREIAM_CONTENT[key] = data[key];
      });
    }

    // Update Vol. / edition header if present on this page
    if (pub && pub.vol) {
      var el = document.getElementById('pub-edition');
      if (el) {
        var esc = function (v) { return String(v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
        // the middle dot is the quiet way into admin
        el.innerHTML = 'Vol. ' + esc(pub.vol) + ' <a class="ed-dot" href="admin.html" aria-label="Admin" tabindex="-1">·</a> ' + esc(pub.month) + ' ' + esc(pub.year);
      }
    }

    document.dispatchEvent(new Event('thereiam:cloud-ready'));
  });
})();
