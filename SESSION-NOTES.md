# THEREIAM — Session Notes
*Last updated: May 24, 2026*

---

## DEPLOYMENT

- **Live URL**: https://friendly-sunburst-a4c75d.netlify.app
- **GitHub**: https://github.com/SIMPATICOTHEREIAM/thereiam
- **Netlify**: connected to GitHub, auto-deploys on every commit (~60 sec)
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

## ⚠ URGENT — PUSH THESE FILES BEFORE ANYTHING ELSE

The live site currently shows broken symbols (`#9654; #xFEOE;` as literal text)
because of a bad sed replacement in a previous session. Local files are fixed.
Drag ALL of these to GitHub to restore the site:

```
page-hoodies.html     ← CRITICAL (broken on live site right now)
page-brand.html
index.html
landing-preview.html
page-mystery.html
page-archive.html
admin.html
thereiam-player.js
SESSION-NOTES.md
```

After deploy → go to admin.html → Music → "+ Add Track by URL" → re-add SPACESHIP:
URL: https://res.cloudinary.com/dldobufsx/video/upload/v1776618818/thereiam/jkznpq2rdv26puuksgvx.mp3
Title: SPACESHIP · Artist: ete

---

## ADMIN SYSTEM — STATUS & NEXT STEPS

- URL: `[live-url]/admin.html`
- Password protected (default: THEREIAM, changeable in Settings tab)
- Firebase syncs: music, poems, sightings, publication edition to all devices

**Admin needs verification tomorrow:**
- [ ] Login works
- [ ] Music tab → "+ Add Track by URL" → add SPACESHIP → confirm it plays on site
- [ ] Poems tab → add a test poem → confirm it shows in Archive
- [ ] Sightings tab → add a test sighting → confirm it shows in Archive
- [ ] Settings tab → change Vol/Month/Year → confirm header updates on site
- [ ] Deploy button → stage + push a file change → confirm Netlify deploys

**If admin deploy doesn't work:** Continue manual GitHub drag-upload (proven process).
Music, poems, and sightings all save to Firebase instantly — no deploy needed for content.
Only HTML/JS/image file changes require a GitHub upload.

---

## FIREBASE STRUCTURE (correct paths)

| Firebase Path | What it holds |
|---|---|
| `/content/archive` | Poems & written pieces |
| `/content/sightings` | Photo sightings |
| `/content/music` | Track metadata |
| `/settings/publication` | Vol. number, month, year |

---

## AUDIO HOSTING PROCEDURE

### Two ways to add a track

**Option A — Cloudinary (recommended for all tracks)**
1. Go to cloudinary.com → sign in
2. Upload the MP3 → copy the URL (ends in `.mp3`)
3. Go to admin.html → Music tab → "+ Add Track by URL"
4. Paste URL, fill in Title / Artist / Project / Duration
5. Hit **Save to Cloud — Live Instantly** → no deploy needed

**Option B — Netlify-hosted (small files only, <25 MB)**
1. Drag MP3 into the Music tab drop zone in admin
2. File is staged for deploy; metadata saved to Firebase
3. Hit **Deploy Live** → file goes to GitHub → Netlify serves it at `/music/filename.mp3`
4. ⚠ GitHub web upload caps at 25 MB per file — use Cloudinary for anything larger

### SPACESHIP
Cloudinary URL:
`https://res.cloudinary.com/dldobufsx/video/upload/v1776618818/thereiam/jkznpq2rdv26puuksgvx.mp3`
Must be re-added via admin → Music → "+ Add Track by URL" after the next deploy.

---

## IMAGE STRATEGY

All images at **root level** of `THEREIAM (Startup)/` — no subfolders.

| File | What it is |
|------|-----------|
| logo1.png | THEREIAM wordmark |
| logo2.png | Smiley face logo |
| hoodie-001IMG_1395.jpg → hoodie-004IMG_1406.jpg | 12 hoodie photos |

---

## FULL FILE LIST — root level

```
index.html                  landing-preview.html
page-archive.html           page-hoodies.html
page-hoodie-detail.html     page-mystery.html
page-brand.html             admin.html
thereiam-content.js         thereiam-firebase.js
thereiam-player.js          thereiam-player.css
thereiam-ui.css             thereiam-media-db.js
thereiam-submit.js          North point.ttf
logo1.png                   logo2.png
hoodie-001IMG_1395.jpg      hoodie-001IMG_1396.jpg
hoodie-001IMG_1400.jpg      hoodie-002IMG_1401.jpg
hoodie-002IMG_1402.jpg      hoodie-002IMG_1403.jpg
hoodie-003IMG_1397.jpg      hoodie-003IMG_1398.jpg
hoodie-003IMG_1399.jpg      hoodie-004IMG_1404.jpg
hoodie-004IMG_1405.jpg      hoodie-004IMG_1406.jpg
```

---

## MUSIC PLAYER

- Hidden by default — appears when a track is first played
- Tracks load from Firebase `/content/music`
- Cross-page persistence via localStorage (`tr_playing` flag)
- Queue (▲) expands full track list. Shuffle randomizes next track.

**Track fields in Firebase `/content/music/{id}`:**
```json
{
  "title": "Track Name",
  "artist": "ete",
  "url": "https://res.cloudinary.com/.../track.mp3",
  "dur": "3:42",
  "project": "Project / Album Name",
  "favorite": true,
  "date": "2026-05-01"
}
```

---

## STATUS (May 24, 2026)

- ✓ All pages built: hoodies, archive, mystery, brand, landing, detail
- ✓ Persistent music player on all pages + cross-page audio resume
- ✓ Sound section sub-tabs: All / Favorites / Projects
- ✓ Admin: Music inline editing, favorite toggle, "+ Add Track by URL"
- ✓ Firebase paths fixed: admin + archive both read/write to `/content/*`
- ✓ All images at root level — uploadable via GitHub web drag
- ✓ Mobile emoji/symbol rendering fixed (VS-15 text selectors) across all pages
- ⚠ Live site has broken symbols — needs files pushed to GitHub (see URGENT above)
- ⚠ SPACESHIP needs re-adding via admin after next deploy

---

## NEXT SESSION — APP

Vision: member-only community app with:
- **Access**: special invite code to enter (given to signups)
- **Events**: parties, shows, fashion walks — QR code ID to get in
- **Live Sightings feed**: snap-only (no camera roll), post THEREIAM in the wild
- **Community**: "THEREIAM Smiles" (like button) → discount rewards
- **Resale**: members list/sell their pieces at higher value
- **Experience**: underground event culture + public domain community feel

Tech stack to plan:
- React Native (iOS + Android from one codebase) or PWA
- Firebase Auth (invite code flow) + Firestore (feed, events, resale)
- Firebase Storage (sightings photos)
- QR code generation for event entry

Questions to answer first session:
1. Native app (App Store/Play Store) vs PWA (web-based, no install)?
2. Build new or extend existing website with app-like features?
3. Priority feature to build first: sightings feed, events, or resale?

