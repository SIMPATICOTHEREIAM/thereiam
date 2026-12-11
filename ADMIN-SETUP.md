# Admin setup — In Plain Sight

Admin lives at **/admin.html** (or the gear icon on the site).

## What the admin does
- **Overview**: what's live in each section, new submissions, quick add.
- **Submissions**: everything sent through "Submit Your Work". Open one, then
  **Publish** (opens the editor pre-filled), **Archive**, or **Delete**.
- **Photography / Music / Podcasts / Words**: exactly what's on the site.
  Click **Live/Hidden** to show or hide, the pencil to edit, the bin to delete
  (every delete and hide has **Undo**).
- **Site file** badge: the item still comes from `thereiam-content.js`. The first
  change in that section copies it into the database, and from then on the admin
  manages it. Nothing on the site changes until you make a change.

## One-time: lock it down (about 10 minutes)
Until this is done the admin uses a simple password and the database accepts
writes from anyone who knows its address, so submitters' emails aren't private.

1. console.firebase.google.com → project **thereiam-d3127**.
2. **Authentication** → Get started → Sign-in method → enable **Email/Password**.
3. Authentication → **Users** → Add user → `martrell@thereiam.info` + a strong password.
4. Authentication → **Settings** → User actions → turn **off** "Enable create (sign-up)".
5. **Project settings** → General → copy the **Web API Key** → paste it into
   `apiKey` in `thereiam-firebase.js` (or send it to Claude).
6. **Realtime Database** → **Rules** → replace everything with `firebase-rules.json`
   from this repo → **Publish**.

Do step 6 last (after the new `thereiam-firebase.js` is live), or the admin will be
locked out until you sign in with the new account.

## One-time: turn on uploads (5 minutes)
1. cloudinary.com → Settings (gear) → **Upload** → Upload presets → **Add upload preset**.
2. Signing mode **Unsigned**, folder `in-plain-sight`, Save.
3. Paste the preset name into `cloudinary.preset` in `thereiam-firebase.js` (or send it to Claude).

With uploads on, you can upload photos/audio/cover art in the admin, and people can
send audio files (not just links) through Submit Your Work.
