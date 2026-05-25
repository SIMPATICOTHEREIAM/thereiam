# THEREIAM — Session Notes
*Last updated: May 24, 2026*

---

## LIVE LINKS
- **Site:** https://friendly-sunburst-a4c75d.netlify.app
- **GitHub:** https://github.com/SIMPATICOTHEREIAM/thereiam
- **Netlify:** netlify.com → check Deploys tab if something looks stuck

---

## THE EDITING SYSTEM (read this first)

**One master content file: `thereiam-content.js`**
Edit this file for almost everything → upload to GitHub root → live in 60 seconds.

**For photos:** upload to the `/images/` folder on GitHub (navigate into it first).

**See `EDITING-GUIDE.md`** for step-by-step instructions on every content type.

---

## GITHUB FOLDER STRUCTURE

```
/ (root)                ← all code files go here (HTML, JS, CSS, font)
/images/                ← ALL photos go here (logos, hoodies, sightings)
```

**How to upload to /images/:**
1. github.com/SIMPATICOTHEREIAM/thereiam
2. Click the `images` folder
3. Add file → Upload files → drag photos → Commit

**How to upload to root:**
1. github.com/SIMPATICOTHEREIAM/thereiam
2. Add file → Upload files (from main page, not inside a folder)
3. Drag file(s) → Commit

---

## WHAT TO EDIT FOR EACH CHANGE

| What | File | Where to upload |
|------|------|-----------------|
| Vol / Month / Year header | `thereiam-content.js` → `publication:{}` | root |
| Add/edit poem or spoken word | `thereiam-content.js` → `archive:[]` | root |
| Add music track | `thereiam-content.js` → `music:[]` | root |
| Add sighting photo | photo → `/images/`, then add to `sightings:[]` | images + root |
| Add hoodie | photo(s) → `/images/`, then add to `hoodies:[]` | images + root |
| Edit hoodie price/name | `thereiam-content.js` → `hoodies:[]` | root |
| Change brand page photos | `thereiam-content.js` → `brandPhotos:[]` | root |
| Change logos | upload `logo1.png` or `logo2.png` | images |
| Fix page layout/code | edit the `.html` file | root |

---

## AUDIO — CLOUDINARY PROCESS

1. cloudinary.com → sign in → Upload MP3
2. Copy URL (ends in `.mp3`)
3. Add to `thereiam-content.js` → `music:[]` section
4. Upload `thereiam-content.js` to GitHub root
5. Track plays on every page immediately

**SPACESHIP URL:**
`https://res.cloudinary.com/dldobufsx/video/upload/v1776618818/thereiam/jkznpq2rdv26puuksgvx.mp3`

---

## FULL FILE LIST — what should be on GitHub

**Root folder files:**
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
EDITING-GUIDE.md
```

**Images folder (/images/):**
```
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

## FIRST UPLOAD SESSION — DO THIS ONCE TO SET EVERYTHING UP

**Upload to GitHub ROOT (drag all at once):**
```
thereiam-content.js     ← master content file (rewritten)
thereiam-firebase.js    ← publication fallback fixed
page-hoodies.html       ← image paths fixed
page-archive.html       ← Firebase paths + image paths fixed
page-brand.html         ← image paths fixed
page-hoodie-detail.html ← image paths fixed
index.html              ← arrows + symbols fixed
landing-preview.html    ← arrows + symbols fixed
page-mystery.html       ← arrows + symbols fixed
admin.html              ← password login (no token needed)
thereiam-player.js      ← symbols fixed
EDITING-GUIDE.md        ← new editing reference
```

**Then create the images/ folder and upload all photos:**
- Navigate into the `images` folder on GitHub
- Upload all 14 images (logos + hoodie photos)

**After both uploads go live:**
- Site should look correct everywhere
- SPACESHIP is already in `thereiam-content.js` → music plays automatically

---

## FIREBASE (background info)
- Firebase syncs content across devices in real time
- Currently the site reads `thereiam-content.js` as primary source
- Firebase is a bonus layer — not required for the site to work
- Path structure: `/content/archive`, `/content/sightings`, `/content/music`

---

## NEXT SESSION — APP

Vision for the THEREIAM app:
- **Entry:** special invite code (given to email signups)
- **Events:** parties, shows, fashion walks — QR code ID to scan in
- **Live Sightings feed:** snap-and-post only (no camera roll — must be in the moment)
- **Community:** "THEREIAM Smiles" like button → builds toward discounts
- **Resale:** members list/sell their THEREIAM pieces at higher value
- **Feel:** underground event culture, public domain, community-first

Key questions to answer next session:
1. Native app (App Store) vs PWA (works from phone browser, no install)?
2. First feature to build: sightings feed, events, or resale?
3. How do invite codes work — who gets them and how?

