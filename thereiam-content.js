/**
 * ═══════════════════════════════════════════════════════════
 *  THEREIAM — MASTER CONTENT FILE
 *  Edit this file to update content on the site.
 *  Upload to GitHub root after saving → site updates in ~60s
 * ═══════════════════════════════════════════════════════════
 *
 *  WHAT LIVES HERE:
 *    1. Publication header (Vol / Month / Year)
 *    2. Hoodies — names, prices, tiers, materials, photos
 *    3. Music — tracks (use Cloudinary URLs)
 *    3b. Podcasts — episodes (use Cloudinary URLs)
 *    4. Words — poems, spoken word, essays, stories
 *    5. Sightings — THEREIAM in the wild
 *    6. Brand page photos
 *
 *  PHOTO RULE: Upload images directly to GitHub root (same folder as index.html)
 *  AUDIO RULE: Upload MP3 to Cloudinary → paste URL here
 * ═══════════════════════════════════════════════════════════
 */

const THEREIAM_CONTENT = {

  // ─────────────────────────────────────────────────────────
  // 1. PUBLICATION HEADER
  //    Shows as "Vol. 1 · June 2026" on every page
  // ─────────────────────────────────────────────────────────
  publication: {
    vol:   "1",
    month: "May",
    year:  "2026",
  },


  // ─────────────────────────────────────────────────────────
  // 2. HOODIES
  //    Add or edit pieces here.
  //    Photos → upload to GitHub root, then list filenames here.
  //    tier: "I" | "II" | "III"
  //    material: short description for display
  //    price: number only (shown as $XX)
  // ─────────────────────────────────────────────────────────
  hoodies: [

    {
      id:       "s1",
      name:     "Origin",
      tier:     "I",
      price:    50,
      material: "Light Heavy Fleece",
      ink:      "B&W Ink",
      desc:     "Where it started. The THEREIAM wordmark on a clean, no-frills heavyweight pull. Simple is the statement.",
      images: [
        "hoodie-001IMG_1395.jpg",
        "hoodie-001IMG_1396.jpg",
        "hoodie-001IMG_1400.jpg",
      ]
    },

    {
      id:       "s2",
      name:     "Canvas",
      tier:     "II",
      price:    100,
      material: "Medium Heavy Fleece",
      ink:      "B&W Ink",
      desc:     "A blank that speaks. The Canvas is a deliberate nod to the empty frame — the potential before the mark is made.",
      images: [
        "hoodie-002IMG_1401.jpg",
        "hoodie-002IMG_1402.jpg",
        "hoodie-002IMG_1403.jpg",
      ]
    },

    {
      id:       "s4",
      name:     "Spectrum",
      tier:     "III",
      price:    150,
      material: "Medium Heavy Fleece",
      ink:      "Acid Dye · Art Frame",
      desc:     "Acid-dyed. Every piece comes out different. The process is the point — you can't replicate what water and time do together.",
      images: [
        "hoodie-003IMG_1397.jpg",
        "hoodie-003IMG_1398.jpg",
        "hoodie-003IMG_1399.jpg",
      ]
    },

    {
      id:       "s5",
      name:     "In Plain Sight",
      tier:     "IV",
      price:    200,
      material: "Super Heavy Fleece",
      ink:      "B&W Ink · Art Frame",
      desc:     "Hidden in the open. In Plain Sight is for those who carry the most weight quietly — seen by everyone, understood by few.",
      images: [
        "hoodie-004IMG_1404.jpg",
        "hoodie-004IMG_1405.jpg",
        "hoodie-004IMG_1406.jpg",
      ]
    },

    {
      id:       "s6",
      name:     "Shadow",
      tier:     "V",
      price:    300,
      material: "Super Heavy Fleece",
      ink:      "Camo / Bleach · Art Frame",
      desc:     "Built from absence. The Shadow moves where light can't follow — camo construction, bleach techniques, no two the same.",
      images: []
    },

    {
      id:       "s7",
      name:     "Cipher",
      tier:     "VI",
      price:    400,
      material: "Super Heavy Fleece",
      ink:      "Custom Ink · Gift Package",
      desc:     "Fully custom. You bring the vision, we build the piece. Cipher is a one-of-one — designed around you, delivered as a gift.",
      images: []
    },

    // ── TO ADD A NEW HOODIE ──────────────────────────────
    // Copy the block below, fill it in, add photos to GitHub root
    //
    // {
    //   id:       "s5",           ← unique ID, keep incrementing
    //   name:     "New Piece",
    //   tier:     "I",            ← I ($50), II ($100), or III ($150+)
    //   price:    75,
    //   material: "Heavy Fleece",
    //   ink:      "Screen Print",
    //   desc:     "Description of the piece.",
    //   images: [
    //     "new-photo-1.jpg",
    //     "new-photo-2.jpg",
    //     "new-photo-3.jpg",
    //   ]
    // },

  ],


  // ─────────────────────────────────────────────────────────
  // 3. MUSIC
  //    Each track needs a Cloudinary URL.
  //    HOW TO ADD A TRACK:
  //      1. Upload MP3 to cloudinary.com (free account)
  //      2. Copy the URL it gives you
  //      3. Add an entry below
  //      4. Save file → upload to GitHub
  //
  //    favorite: true  → marked with ♥
  //    project: "name" → album / project name, shown under the title
  //    art: "cover.jpg" → optional square cover art (upload to GitHub root)
  // ─────────────────────────────────────────────────────────
  music: [

    {
      title:    "SPACESHIP",
      artist:   "ete",
      url:      "https://res.cloudinary.com/dldobufsx/video/upload/v1776618818/thereiam/jkznpq2rdv26puuksgvx.mp3",
      dur:      "—",
      project:  "",
      favorite: false,
      date:     "2026-05-01",
    },

    // ── TO ADD A TRACK ───────────────────────────────────
    // {
    //   title:    "Track Name",
    //   artist:   "ete",
    //   url:      "https://res.cloudinary.com/YOUR_URL_HERE.mp3",
    //   dur:      "3:42",         ← optional, shows in player
    //   project:  "Album Name",   ← optional, creates a tab
    //   favorite: false,          ← true = marked with ♥
    //   art:      "cover.jpg",    ← optional square cover
    //   date:     "2026-06-01",
    // },

  ],


  // ─────────────────────────────────────────────────────────
  // 3b. PODCASTS
  //    Same as music: upload the MP3 to Cloudinary, paste the URL.
  //    Newest episode goes at the TOP of the list.
  //    Listeners get ‑15 / +30 skip, speed control, and the
  //    player remembers where they stopped in each episode.
  // ─────────────────────────────────────────────────────────
  podcasts: [

    // ── TO ADD AN EPISODE ────────────────────────────────
    // {
    //   title:  "Ep. 1 — Hidden in the open",
    //   artist: "In Plain Sight",            ← show or host name
    //   url:    "https://res.cloudinary.com/YOUR_URL_HERE.mp3",
    //   desc:   "One or two sentences about the episode.",
    //   date:   "2026-12-15",
    //   art:    "podcast-cover.jpg",         ← optional square cover
    // },

  ],


  // ─────────────────────────────────────────────────────────
  // 4. WORDS — Poems, Spoken Word, Essays, Stories
  //    type: "Poetry" | "Spoken Word" | "Essay" | "Story"
  //    excerpt: the full text. Use \n for line breaks.
  //             The site shows the first stanza or two; "Read in full" opens the rest.
  //    audio: optional recording URL (Cloudinary) → adds a Listen button
  // ─────────────────────────────────────────────────────────
  archive: [

    {
      id:      "a1",
      type:    "Spoken Word",
      title:   "I looked for myself in the faces of strangers",
      author:  "ete",
      date:    "March 2026",
      excerpt: "and found I was already there.\n\nIn the hands that built what I touch.\nIn the voice that said what I felt.\n\nI have been everywhere.\nI just didn't know to look.",
    },

    {
      id:      "a2",
      type:    "Poetry",
      title:   "The city keeps moving",
      author:  "ete",
      date:    "January 2026",
      excerpt: "and I keep being still\nand somehow\n\nwe meet\nin the middle of everything\nlike we planned it.",
    },

    {
      id:      "a3",
      type:    "Spoken Word",
      title:   "Every room I walk into",
      author:  "ete",
      date:    "February 2026",
      excerpt: "I've already left something behind.\n\nA word someone will repeat\nwithout knowing where it came from.\n\nThat's not loss.\nThat's how you stay everywhere.",
    },

    // ── TO ADD A POEM / SPOKEN WORD ─────────────────────
    // {
    //   id:      "a4",            ← increment the number
    //   type:    "Spoken Word",   ← Poetry | Spoken Word | Essay | Story
    //   title:   "Title here",
    //   author:  "ete",
    //   date:    "June 2026",
    //   excerpt: "First line.\n\nSecond stanza.\nSecond line.",
    //   audio:   "",              ← optional spoken recording URL
    // },

  ],


  // ─────────────────────────────────────────────────────────
  // 5. SIGHTINGS — THEREIAM in the wild
  //    Photo must be uploaded to GitHub root.
  //    url: just the filename (e.g. "sighting-001.jpg")
  //    If no photo yet, leave url as ""
  // ─────────────────────────────────────────────────────────
  sightings: [

    {
      id:      "sg1",
      city:    "Atlanta, GA",
      date:    "April 2026",
      caption: "THEREIAM spotted in Atlanta",
      url:     "logo1.png",
    },
    {
      id:      "sg2",
      city:    "Brooklyn, NY",
      date:    "March 2026",
      caption: "THEREIAM spotted in Brooklyn",
      url:     "logo2.png",
    },
    {
      id:      "sg3",
      city:    "Chicago, IL",
      date:    "February 2026",
      caption: "THEREIAM spotted in Chicago",
      url:     "logo2.png",
    },

    // ── TO ADD A SIGHTING ────────────────────────────────
    // 1. Upload the photo to GitHub root
    // 2. Add an entry here with the filename
    //
    // {
    //   id:      "sg4",
    //   city:    "Los Angeles, CA",
    //   date:    "June 2026",
    //   caption: "THEREIAM on Melrose Ave",
    //   url:     "sighting-la-001.jpg",
    // },

  ],


  // ─────────────────────────────────────────────────────────
  // 6. BRAND PAGE PHOTOS
  //    Photos shown on the Brand page in flowing grid.
  //    Just list filenames — layout auto-adjusts.
  // ─────────────────────────────────────────────────────────
  brandPhotos: [
    "hoodie-001IMG_1395.jpg",
    "hoodie-002IMG_1401.jpg",
    "hoodie-003IMG_1397.jpg",
    "hoodie-004IMG_1404.jpg",
    "hoodie-001IMG_1396.jpg",
    "hoodie-004IMG_1405.jpg",
    "hoodie-002IMG_1402.jpg",
    "hoodie-001IMG_1400.jpg",
    "hoodie-003IMG_1398.jpg",
    "hoodie-002IMG_1403.jpg",
    "hoodie-003IMG_1399.jpg",
    "hoodie-004IMG_1406.jpg",
  ],

  instagram:    "@__thereiam",
  instagramUrl: "https://instagram.com/__thereiam",


  // ─────────────────────────────────────────────────────────
  // 7. SHOP PAGE (page-shop.html)
  //    essentials → the two $60 hoodies (tab 01)
  //    oneOfOnes  → single pieces (tab 02). Empty list = "coming soon" message.
  //    checkout   → Stripe payment links. Creator prices live in page-shop.html.
  // ─────────────────────────────────────────────────────────
  shop: {
    // ── CARD CHECKOUT ──
    //    live: false → orders go by DM/email (card button hidden).
    //    live: true  → "Checkout" button sends buyers to Stripe.
    //    Flip to true only after the Maryland sales tax license is added in Stripe Tax.
    //    To test while off, open the shop with ?checkout=test at the end of the URL.
    checkout: {
      live: false,
      creator: {
        60: "https://buy.stripe.com/bJe7sLczU0tq4uU8ir3gk02",
        70: "https://buy.stripe.com/5kQ28r2Zk6RO8LaeGP3gk03",
        80: "https://buy.stripe.com/7sY6oH7fAb849Pe7en3gk04",
      },
    },

    essentials: [
      {
        id: "ess-ash", name: "Essential · Grey", price: 60,
        spec: "Grey heavy blend · Black logos",
        checkout: "https://buy.stripe.com/eVq9ATfM6cc8gdC2Y73gk00",
        images: ["ess-grey-front.jpg","ess-grey-back.jpg","ess-grey-hood-side.jpg","ess-grey-tag-detail.jpg"],
      },
      {
        id: "ess-onyx", name: "Essential · Black", price: 60,
        spec: "Black heavy blend · White logos",
        checkout: "https://buy.stripe.com/cNi3cv2Zk2Bye5u1U33gk01",
        images: ["ess-black-front.jpg","ess-black-back.jpg","ess-black-hood-side.jpg","ess-black-tag-detail.jpg"],
      },
    ],

    oneOfOnes: [
      // ── TO ADD a one-of-one: copy this block, remove the // marks, fill it in.
      //    Set sold: true once it sells — it stays up with a SOLD badge.
      // {
      //   name:      "Bleach Study 01",
      //   price:     35,
      //   size:      "L",
      //   condition: "Worn, great shape",
      //   note:      "First bleach test. Never made again.",
      //   image:     "ooo-bleach-study-01.jpg",
      //   sold:      false,
      // },
    ],
  },

};
