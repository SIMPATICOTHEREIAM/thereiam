# THEREIAM — Session Notes
*Last updated: May 24, 2026*

---

## DEPLOYMENT

- **Live URL**: https://friendly-sunburst-a4c75d.netlify.app
- **GitHub**: https://github.com/SIMPATICOTHEREIAM/thereiam
- **Netlify**: connected to GitHub, auto-deploys on every commit
- **Firebase**: thereiam-d3127-default-rtdb.firebaseio.com

---

## HOW TO PUSH UPDATES TO GITHUB

1. Go to **github.com/SIMPATICOTHEREIAM/thereiam**
2. Click **Add file → Upload files**
3. Drag files directly from the `THEREIAM (Startup)` folder (root level only)
4. Commit — Netlify auto-deploys in ~60 seconds

**Important:** GitHub web upload does NOT pick up subfolders. Everything
that needs to be live must be at the root of `THEREIAM (Startup)/`.

---

## FIREBASE STRUCTURE (correct paths)

All content lives under `/content/` prefix in Firebase Realtime DB:

| Firebase Path | What it holds |
|---|---|
| `/content/archive` | Poems & written pieces |
| `/content/sightings` | Photo sightings |
| `/content/music` | Track metadata |
| `/settings/publication` | Vol. number, month, year |

**Admin and archive pages are now using the correct paths.**

---

## IMAGE STRATEGY (as of May 2026)

All images are at the **root level** of `THEREIAM (Startup)/` — no subfolders.
HTML files reference them by filename only (e.g. `logo1.png`, `hoodie-001IMG_1395.jpg`).

| File | What it is |
|------|-----------|
| logo1.png | THEREIAM wordmark |
| logo2.png | Smiley face logo |
| hoodie-001IMG_1395.jpg → hoodie-004IMG_1406.jpg | 12 hoodie photos |

Upload all 14 image files to GitHub along with the HTML/JS files.

---

## FULL FILE LIST — drag all of these to GitHub

```
index.html
landing-preview.html
page-archive.html
page-hoodies.html
page-hoodie-detail.html
page-mystery.html
page-brand.html
admin.html
thereiam-content.js
thereiam-firebase.js
thereiam-player.js
thereiam-player.css
thereiam-ui.css
thereiam-media-db.js
thereiam-submit.js
North point.ttf
logo1.png
logo2.png
hoodie-001IMG_1395.jpg
hoodie-001IMG_1396.jpg
hoodie-001IMG_1400.jpg
hoodie-002IMG_1401.jpg
hoodie-002IMG_1402.jpg
hoodie-002IMG_1403.jpg
hoodie-003IMG_1397.jpg
hoodie-003IMG_1398.jpg
hoodie-003IMG_1399.jpg
hoodie-004IMG_1404.jpg
hoodie-004IMG_1405.jpg
hoodie-004IMG_1406.jpg
```

---

## ADMIN SYSTEM

- URL: `[live-url]/admin.html`
- Password protected (default: THEREIAM, changeable in Settings tab)
- Firebase syncs: music, poems, sightings, publication edition to all devices
- Settings tab: change Vol. number, month, year for the publication header

**Music tab fields:**
- Title, Artist, Project/Album — editable inline, auto-saves to Firebase on blur
- Heart (♥) Fav button — toggles favorite on/off in Firebase instantly
- Favorites + project tabs appear on the Sound section of every page automatically

**Content Sync (Settings tab):**
- "Seed Static Content" — pushes static content.js data to Firebase (dedupes by title/city)
- "Preview" — shows a count of what would be seeded

---

## AUDIO HOSTING PROCEDURE

### Two ways to add a track

**Option A — Cloudinary (recommended for all tracks)**
1. Go to cloudinary.com → sign in (account: tied to your email)
2. Upload the MP3 → copy the URL (ends in `.mp3`)
3. Go to admin.html → Music tab → "+ Add Track by URL"
4. Paste the URL, fill in Title / Artist / Project / Duration
5. Hit **Save to Cloud — Live Instantly** → track appears on site with no deploy needed

**Option B — Netlify-hosted (small files only, <25 MB)**
1. Drag MP3 into the Music tab drop zone in admin
2. File is staged for deploy; metadata saved to Firebase
3. Hit **Deploy Live** → file goes to GitHub → Netlify serves it at `/music/filename.mp3`
4. ⚠ GitHub web upload caps at 25 MB per file — use Cloudinary for anything larger

### SPACESHIP fix
SPACESHIP's Cloudinary URL:
`https://res.cloudinary.com/dldobufsx/video/upload/v1776618818/thereiam/jkznpq2rdv26puuksgvx.mp3`

**Action needed:** Go to admin → Music → "+ Add Track by URL" → paste URL above, title = "SPACESHIP", artist = "ete". This writes to the correct Firebase path so the player picks it up.

---

## MUSIC PLAYER

- Player bar is hidden by default, appears when a track is first played
- Tracks load from Firebase `/content/music` — no static fallback for music
- **Cross-page persistence**: saves `tr_playing` flag to localStorage when playing.
  On every page load, if that flag is set, audio auto-resumes from saved track + position.
- Queue (▲) expands player into full track list. Shuffle randomizes next track.

**Track fields in Firebase `/content/music/{id}`:**
```json
{
  "title": "Track Name",
  "artist": "ete",
  "filename": "filename.mp3",
  "url": "https://res.cloudinary.com/.../track.mp3",
  "dur": "3:42",
  "project": "Project / Album Name",
  "favorite": true,
  "date": "2026-05-01"
}
```

---

## SOUND / MUSIC SUB-TABS

Both `index.html` (Sounds tab) and `page-archive.html` (Music filter) have:

- **All** — every track
- **♥ Favorites** — tracks where `favorite: true`
- **[Project Name]** — auto-appears when tracks have a `project` field set

Set favorites and projects from the Music tab in admin.html.

---

## FIREBASE SYNC

- Admin saves → writes to Firebase under `/content/`
- Visitors read Firebase on page load → always see latest content
- `thereiam-firebase.js` fetches `/content.json` + `/settings/publication.json`,
  patches `THEREIAM_CONTENT`, then fires `thereiam:cloud-ready`
- Player re-inits on `thereiam:cloud-ready` if track list changed

---

## MOBILE EMOJI / SYMBOL FIX (May 24, 2026)

All Unicode symbols that render as color emoji on iOS have been converted to
HTML entities + `&#xFE0E;` (Variation Selector-15) to force text rendering:

| Symbol | Old | Fixed |
|--------|-----|-------|
| Warning | ⚠ | `&#9888;&#xFE0E;` |
| Hamburger/Queue | ☰ | `&#9776;&#xFE0E;` |
| Right arrow | → | `&#8594;&#xFE0E;` |
| Down arrow | ↓ | `&#8595;&#xFE0E;` |
| Left arrow | ← | `&#8592;&#xFE0E;` |
| Play | ▶ | `&#9654;&#xFE0E;` |
| Up triangle | ▲ | `&#9650;&#xFE0E;` |
| Down triangle | ▼ | `&#9660;&#xFE0E;` |
| Close X | ✕ | `&#10005;&#xFE0E;` |
| Infinity | ∞ | `&#8734;&#xFE0E;` |

Applied to: page-hoodies.html, page-brand.html, index.html, landing-preview.html,
page-mystery.html, page-archive.html, thereiam-player.js

---

## STATUS (May 24, 2026)

- ✓ All pages have persistent music player
- ✓ Cross-page audio auto-resume via localStorage
- ✓ Sound section sub-tabs: All / Favorites / Projects
- ✓ Archive Music tab same sub-tab structure
- ✓ Admin music: inline title/artist/project editing + favorite toggle
- ✓ All images moved to root (no subfolders) — drag-and-drop uploadable to GitHub
- ✓ Firebase fully connected: poems, sightings, music, publication edition
- ✓ Firebase paths fixed: admin.html + page-archive.html now read/write to `/content/*`
- ✓ Mobile emoji/symbol rendering fixed across all pages (VS-15 text selectors)
- ✓ Mobile responsive across all pages

---

## NEXT UP

1. Drag all files + images to GitHub → deploy fixes live
2. Upload music files via admin Music tab (if needed beyond Spaceship/Cloudinary)
3. Custom domain (thereiam.com)
4. App concept: member QR access, live sightings feed, exclusive events
5. LLC / EIN (external)
