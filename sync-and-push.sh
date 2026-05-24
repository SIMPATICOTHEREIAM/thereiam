#!/bin/bash
# ─────────────────────────────────────────────
# THEREIAM — Sync & Deploy to Netlify via GitHub
# Run this any time Claude makes changes.
# ─────────────────────────────────────────────

WORKSPACE="/Users/martrell/Desktop/THEREIAM (Claude)/THEREIAM (Startup)"
GIT="$WORKSPACE/thereiam"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " THEREIAM — Syncing to Git Folder"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── HTML Pages (edit these in Claude sessions) ──
PAGES=(
  "index.html"
  "landing-preview.html"
  "page-hoodies.html"
  "page-hoodie-detail.html"
  "page-archive.html"
  "page-brand.html"
  "page-mystery.html"
  "admin.html"
)

echo ""
echo "📄 Pages:"
for file in "${PAGES[@]}"; do
  if [ -f "$WORKSPACE/$file" ]; then
    cp "$WORKSPACE/$file" "$GIT/$file" && echo "  ✓ $file"
  else
    echo "  — skipped (not found): $file"
  fi
done

# ── JavaScript & CSS (edit these in Claude sessions) ──
SCRIPTS=(
  "thereiam-firebase.js"
  "thereiam-content.js"
  "thereiam-media-db.js"
  "thereiam-player.js"
  "thereiam-player.css"
  "thereiam-submit.js"
  "thereiam-ui.css"
)

echo ""
echo "⚙️  Scripts & Styles:"
for file in "${SCRIPTS[@]}"; do
  if [ -f "$WORKSPACE/$file" ]; then
    cp "$WORKSPACE/$file" "$GIT/$file" && echo "  ✓ $file"
  else
    echo "  — skipped: $file"
  fi
done

# ── Font ──
echo ""
echo "🔤 Font:"
cp "$WORKSPACE/North point.ttf" "$GIT/North point.ttf" && echo "  ✓ North point.ttf"

# ── Images (only sync if newer than git copy) ──
echo ""
echo "🖼️  Images & Logos:"
rsync -a --update "$WORKSPACE/logos/" "$GIT/logos/" && echo "  ✓ logos/"
rsync -a --update "$WORKSPACE/img/"   "$GIT/img/"   && echo "  ✓ img/"

# ── Commit & Push ──
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " Pushing to GitHub → Netlify"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
cd "$GIT"
git add -A
git commit -m "Deploy: $(date '+%b %d %Y %I:%M%p')"
git push

echo ""
echo "✅ Done. Netlify will be live in ~30 seconds."
echo "   Check: https://app.netlify.com"
