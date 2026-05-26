# THEREIAM — Site Editing Guide
*How to update everything on the live site*

---

## TWO WAYS TO EDIT

**Option A — Edit by hand**
Open `thereiam-content.js` in any text editor (TextEdit, Notes, VS Code).
Find the section you want. Change the text. Save. Upload to GitHub.

**Option B — Tell Claude**
Open a new session in Cowork. Say exactly what you want changed.
Example: *"Add a poem called X with this text..."* or *"Change the volume to 2."*
Claude edits the file for you. Then you upload to GitHub.

---

## THE ONE RULE

Almost everything goes through **one file: `thereiam-content.js`**
Edit it → upload it to GitHub root → site updates in 60 seconds.

**GitHub upload steps (every time):**
1. Go to **github.com/SIMPATICOTHEREIAM/thereiam**
2. Click **Add file → Upload files**
3. Drag your file(s) in
4. Click **Commit changes**
5. Wait 60 seconds → refresh the site

---

## CHANGE THE VOLUME # AND DATE

Open `thereiam-content.js`. At the very top you'll see:

```js
publication: {
  vol:   "1",
  month: "May",
  year:  "2026",
},
```

Change the numbers and month. Save. Upload `thereiam-content.js` to GitHub.

**Example:** Starting Volume 2 in July →
```js
publication: {
  vol:   "2",
  month: "July",
  year:  "2026",
},
```

---

## ADD A POEM OR SPOKEN WORD

Open `thereiam-content.js`. Find the `archive: [` section.
Copy this block and paste it **before** the `// ── TO ADD` comment:

```js
{
  id:      "a4",
  type:    "Spoken Word",
  title:   "Your Title Here",
  author:  "ete",
  date:    "June 2026",
  excerpt: "First line of the piece.\n\nNew stanza starts here.\nSecond line of stanza.",
},
```

**Rules:**
- Change `"a4"` to the next number each time (a4, a5, a6...)
- `type` options: `"Poetry"` / `"Spoken Word"` / `"Essay"` / `"Story"`
- `\n` = line break · `\n\n` = blank line between stanzas
- Keep all the quotes and commas exactly as shown

Upload `thereiam-content.js` → appears in Archive immediately.

---

## REMOVE A POEM OR SPOKEN WORD

Open `thereiam-content.js`. Find the entry by its title.
Delete the entire block from `{` to `},` (including that closing comma).
Upload `thereiam-content.js` → gone from the site.

---

## ADD A MUSIC TRACK

**Step 1 — Upload to Cloudinary:**
1. Go to cloudinary.com → sign in
2. Click **Upload** → pick your MP3
3. Once done, click the file → copy the full URL (ends in `.mp3`)

**Step 2 — Add to the site:**
Open `thereiam-content.js`. Find the `music: [` section.
Copy this block and paste it before the `// ── TO ADD` comment:

```js
{
  title:    "TRACK NAME",
  artist:   "ete",
  url:      "https://res.cloudinary.com/PASTE_YOUR_URL_HERE.mp3",
  dur:      "3:42",
  project:  "",
  favorite: false,
  date:     "2026-06-01",
},
```

**Rules:**
- `dur` is optional — put `"—"` if you don't know the length
- `project` groups tracks under a tab (e.g. `"Vol. 1"`) — leave `""` if none
- `favorite: true` makes it show in the ♥ tab

Upload `thereiam-content.js` → plays on every page immediately.

---

## REMOVE A MUSIC TRACK

Open `thereiam-content.js`. Find the track by its title in the `music: [` section.
Delete the entire block from `{` to `},`.
Upload `thereiam-content.js` → track is gone.

---

## ADD PHOTOS TO A HOODIE

**Step 1 — Upload photos to GitHub:**
Go to github.com/SIMPATICOTHEREIAM/thereiam → Add file → Upload files
Drag the photo files in. Use simple filenames with no spaces (e.g. `hoodie-005-front.jpg`).
Commit.

**Step 2 — Add filenames to content:**
Open `thereiam-content.js`. Find the hoodie by name in `hoodies: [`.
Add the filename to its `images: [` list:

```js
images: [
  "hoodie-005-front.jpg",
  "hoodie-005-back.jpg",
  "hoodie-005-detail.jpg",
]
```

Upload `thereiam-content.js` → photos appear on the hoodie detail page.

---

## TAKE DOWN / REMOVE A HOODIE PHOTO

Open `thereiam-content.js`. Find the hoodie. Remove the filename from its `images: [` list.
Upload `thereiam-content.js` → photo is gone from the site.
(The image file stays on GitHub — it just won't be referenced anymore.)

---

## ADD A BRAND NEW HOODIE (full setup)

**Step 1 — Upload photos to GitHub** (see above)

**Step 2 — Add to `thereiam-content.js`:**
Find the `hoodies: [` section. Copy this block and paste it in:

```js
{
  id:       "s8",
  name:     "Piece Name",
  tier:     "I",
  price:    50,
  material: "Heavy Fleece",
  ink:      "B&W Ink",
  desc:     "One or two sentences describing the piece.",
  images: [
    "your-photo-1.jpg",
    "your-photo-2.jpg",
    "your-photo-3.jpg",
  ]
},
```

- Tier options: `"I"` ($50) · `"II"` ($100) · `"III"` ($150) · `"IV"` ($200) · `"V"` ($300) · `"VI"` ($400)
- Keep the `id` unique — count up from wherever you left off

**Step 3 — Tell Claude** to add the hoodie row to `page-hoodies.html` and the dropdowns.
*(Adding a new hoodie to the list page requires editing the HTML — easiest to have Claude do it.)*

---

## TAKE DOWN A HOODIE ENTIRELY

Tell Claude: *"Remove [Hoodie Name] from the site"* — Claude will remove it from:
- `thereiam-content.js`
- `page-hoodies.html` (tracklist + sidebar dropdown)
- `index.html` (landing page dropdown)

Then upload all 3 files to GitHub.

---

## ADD A SIGHTING (THEREIAM in the wild)

**Step 1 — Upload the photo to GitHub root**

**Step 2 — Add to `thereiam-content.js` → `sightings: [` section:**

```js
{
  id:      "sg4",
  city:    "Los Angeles, CA",
  date:    "June 2026",
  caption: "THEREIAM spotted on Melrose",
  url:     "your-sighting-photo.jpg",
},
```

Upload `thereiam-content.js` → shows in the Archive photography tab.

---

## CHANGE THE LOGOS

Upload a new file to GitHub root with the **exact same filename**:
- `logo1.png` = the THEREIAM wordmark (used in headers)
- `logo2.png` = the smiley face (used as watermark)

Same name = replaces automatically. No code changes needed.

---

## QUICK REFERENCE

| What to change | File to edit | Also upload images? |
|---|---|---|
| Vol / Month / Year | `thereiam-content.js` | No |
| Add or remove poem/spoken word | `thereiam-content.js` | No |
| Add or remove music track | `thereiam-content.js` | No (use Cloudinary for audio) |
| Add photos to existing hoodie | `thereiam-content.js` | Yes — upload JPGs first |
| Remove a hoodie photo | `thereiam-content.js` | No |
| Add a brand new hoodie | `thereiam-content.js` + HTML files | Yes — upload JPGs first |
| Add a sighting photo | `thereiam-content.js` | Yes — upload JPG first |
| Change logos | Just upload new logo file | Yes — same filename |
| Remove a whole hoodie | Tell Claude | No |

---

## LINKS

- **Live site:** https://inplainsight.simpaticothereiam.workers.dev
- **GitHub:** https://github.com/SIMPATICOTHEREIAM/thereiam
- **Cloudflare:** dash.cloudflare.com (check deployments if something looks stuck)
- **Cloudinary:** cloudinary.com (audio uploads)
