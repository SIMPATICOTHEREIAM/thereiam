# THEREIAM — Editing Guide
*How to update everything on the site through GitHub*

---

## THE SYSTEM IN ONE SENTENCE
Edit a file → upload it to GitHub → site updates in 60 seconds.

---

## FOLDER STRUCTURE ON GITHUB

```
/ (root folder)          ← HTML, JS, CSS, font files live here
/images/                 ← ALL photos live here (logos, hoodies, sightings)
```

To upload to a subfolder on GitHub:
1. Go to github.com/SIMPATICOTHEREIAM/thereiam
2. Click the folder name (e.g. `images`)
3. Click **Add file → Upload files**
4. Drag your photo → Commit

---

## THE MASTER CONTENT FILE

**`thereiam-content.js`** — This is the ONE file you edit for most content changes.
It controls: publication header, hoodies, music, poems, sightings, brand photos.

After editing it: upload to GitHub root → live in 60 seconds.

---

## WHAT TO EDIT FOR EACH CHANGE

### ── PUBLICATION HEADER (Vol. 1 · May 2026) ──
**File:** `thereiam-content.js` → top section `publication: {}`
```js
publication: {
  vol:   "1",       ← change volume number
  month: "June",    ← change month
  year:  "2026",    ← change year
},
```
Upload `thereiam-content.js` → live on every page instantly.

---

### ── ADD / EDIT A HOODIE ──
**File:** `thereiam-content.js` → `hoodies: []` section

To edit an existing hoodie: find it by name, change price/tier/desc.
To add a new hoodie: copy the template block at the bottom of that section.

```js
{
  id:       "s5",           ← unique, keep counting up
  name:     "New Piece Name",
  tier:     "I",            ← I, II, or III
  price:    75,             ← number only
  material: "Heavy Fleece",
  ink:      "Screen Print",
  desc:     "Description.",
  images: [
    "images/photo-1.jpg",   ← must be in /images/ folder on GitHub
    "images/photo-2.jpg",
    "images/photo-3.jpg",
  ]
},
```

**For new hoodie photos:**
1. Upload photos to `/images/` folder on GitHub
2. List the filenames in the `images: []` array
3. Upload updated `thereiam-content.js` to root

---

### ── ADD / EDIT A POEM OR SPOKEN WORD ──
**File:** `thereiam-content.js` → `archive: []` section

```js
{
  id:      "a4",            ← increment number
  type:    "Spoken Word",   ← Poetry | Spoken Word | Essay | Story
  title:   "Your Title",
  author:  "ete",
  date:    "June 2026",
  excerpt: "First line.\n\nSecond stanza.\nSecond line here.",
},
```

Use `\n` for a line break, `\n\n` for a blank line between stanzas.
Upload `thereiam-content.js` → shows in Archive immediately.

---

### ── ADD A MUSIC TRACK ──
**Step 1:** Upload the MP3 to cloudinary.com → copy the URL
**Step 2:** Add to `thereiam-content.js` → `music: []` section

```js
{
  title:    "Track Name",
  artist:   "ete",
  url:      "https://res.cloudinary.com/YOUR_URL_HERE.mp3",
  dur:      "3:42",         ← optional, leave "—" if unknown
  project:  "Album Name",   ← optional — creates a sub-tab
  favorite: false,          ← true = shows in ♥ Favorites tab
  date:     "2026-06-01",
},
```

Upload `thereiam-content.js` → track plays on every page.

---

### ── ADD A SIGHTING (THEREIAM in the wild) ──
**Step 1:** Upload the photo to `/images/` folder on GitHub
**Step 2:** Add to `thereiam-content.js` → `sightings: []` section

```js
{
  id:      "sg4",
  city:    "Los Angeles, CA",
  date:    "June 2026",
  caption: "THEREIAM on Melrose Ave",
  url:     "images/sighting-la-001.jpg",
},
```

Upload `thereiam-content.js` → shows in Archive Photography tab + home grid.

---

### ── CHANGE LOGOS ──
Upload new file to `/images/` on GitHub with the SAME filename:
- **logo1.png** = the THEREIAM wordmark
- **logo2.png** = the smiley face logo

Same filename = automatically replaces the old one.

---

### ── UPDATE BRAND PAGE PHOTOS ──
**File:** `thereiam-content.js` → `brandPhotos: []` section
Just add or remove filenames. Photos flow in the order listed.

---

### ── CHANGE CODE / LAYOUT ──
Edit the specific HTML file in this folder, upload to GitHub root.

| Page | File |
|------|------|
| Home / Archive | `index.html` |
| Hoodies shop | `page-hoodies.html` |
| Brand story | `page-brand.html` |
| Mystery page | `page-mystery.html` |
| Hoodie detail | `page-hoodie-detail.html` |
| Landing / entry | `landing-preview.html` |

---

## QUICK REFERENCE — GitHub Upload Steps

1. Go to **github.com/SIMPATICOTHEREIAM/thereiam**
2. If uploading to root: click **Add file → Upload files**
3. If uploading to `/images/`: click `images` folder first, then **Add file → Upload files**
4. Drag your file(s)
5. Write a short commit message (e.g. "add new hoodie photo")
6. Click **Commit changes**
7. Wait ~60 seconds → check the live site

**Rules:**
- Max 25 MB per file. For audio → use Cloudinary instead.
- You can upload multiple files at once in the same folder.
- Filename must match exactly (case-sensitive).

---

## CLOUDINARY (for audio)

1. Go to cloudinary.com → sign in
2. Click **Upload** → choose your MP3
3. Once uploaded, click the file → copy the URL
4. Paste it into `thereiam-content.js` in the music section

Free tier: 25 GB storage — plenty for a full music catalog.

---

## LIVE SITE & LINKS

- **Site:** https://friendly-sunburst-a4c75d.netlify.app
- **GitHub:** https://github.com/SIMPATICOTHEREIAM/thereiam
- **Netlify:** netlify.com (check Deploys tab if something seems stuck)

