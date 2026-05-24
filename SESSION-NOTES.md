# THEREIAM — Session Notes
*Last updated: April 19, 2026*

---

## ⚡ UPLOAD CHEAT SHEET — READ THIS EVERY TIME

```
THEREIAM (Startup)/          ← YOUR FOLDER ON YOUR MAC
│
├── thereiam/                ← SUBFOLDER (admin.html lives here)
│   └── admin.html           ← Upload this one for admin changes
│
├── index.html               ← Upload from ROOT for landing page
├── landing-preview.html     ← Upload from ROOT
├── page-archive.html        ← Upload from ROOT
├── page-brand.html          ← Upload from ROOT
├── page-hoodies.html        ← Upload from ROOT
├── page-mystery.html        ← Upload from ROOT
├── thereiam-content.js      ← Upload from ROOT
├── thereiam-firebase.js     ← Upload from ROOT
└── (all other .js/.css)     ← Upload from ROOT
```

**Rule: Everything from ROOT except admin.html (which comes from the thereiam/ subfolder)**

### How to upload:
1. Go to **github.com/SIMPATICOTHEREIAM/thereiam**
2. Click **Add file → Upload files**
3. Drag the files from the correct location above
4. Click **Commit changes**
5. Vercel auto-deploys in ~30 seconds ✓

---

## DEPLOYMENT STATUS
- **Live URL**: https://thereiam.vercel.app
- **GitHub**: https://github.com/SIMPATICOTHEREIAM/thereiam
- **Vercel**: connected to GitHub, auto-deploys on every commit
- **Firebase**: thereiam-d3127-default-rtdb.firebaseio.com (syncs admin content to all devices)

---

## HOW FIREBASE SYNC WORKS
- Admin saves → writes music/hoodies/archive/sightings to Firebase cloud
- Every visitor reads from Firebase on page load → sees latest content
- brandPhotos (base64 images) are NOT synced via Firebase — too large, embedded directly in page-brand.html
- If admin toast says "✓ Saved — live on all devices now" → Firebase write succeeded

---

## IMAGE STRATEGY
All images are embedded as base64 data URIs — no external img/ folder needed on Vercel.

| File | What's embedded |
|------|----------------|
| index.html | logos |
| landing-preview.html | logos |
| page-hoodies.html | logos + all 12 hoodie JPGs (~2.6MB) |
| page-brand.html | logos + all 12 brand JPGs (~3MB) |
| page-archive.html | logos |
| thereiam-content.js | paths only — do NOT embed images here (breaks JS) |

---

## ADMIN SYSTEM
- Open admin.html from Vercel URL or directly from your Mac
- Firebase syncs: music, hoodies, archive, sightings across all devices
- brandPhotos: edit in page-brand.html directly (embedded base64)
- Password protected

---

## CURRENT STATUS (April 19, 2026)
- ✓ Landing page working
- ✓ Like system (localStorage, all-time, one like per post per session)
- ✓ Corner popup after first like (Popover API, truly fixed to viewport)
- ✓ Brand page images loading (base64 override fix)
- ✓ Firebase cloud sync connected
- ✓ Admin saves to cloud

## NEXT PRIORITIES
1. Verify Firebase sync is working end-to-end
2. Custom domain setup (thereiam.com)
3. App planning — member app concept
4. Media uploads (pictures, video, music) via Firebase Storage
