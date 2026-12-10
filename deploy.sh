#!/bin/bash

# Publishes the built site to the repo root, which is what GitHub
# Pages serves.
#
# Run from the repo root:
#   npm run build && bash deploy.sh
# or, in one step:
#   npm run deploy
#
# The source lives in src/ and app.html at the root. The build output
# goes to dist/, and this script copies it over the root files that
# Pages serves: index.html, assets/, and the static files in public/.

# Exit immediately if a command exits with a non-zero status.
set -e

cd "$(dirname "$0")"

# --- Configuration ---
# The directory where 'npm run build' writes its output.
BUILD_DIR="dist"

# --- Script ---
# Skip the build if it was already run, so `npm run deploy` does not
# build twice.
if [ "${1:-}" != "--skip-build" ]; then
  echo "Building the portfolio..."
  npm install
  npm run build
fi

if [ ! -f "$BUILD_DIR/index.html" ]; then
  echo "❌ $BUILD_DIR/index.html is missing. Run 'npm run build' first." >&2
  exit 1
fi

echo "Publishing to the site root..."
# Remove the previous build output. These are only ever build
# artifacts, never source.
rm -f index.html
rm -f 404.html
rm -f manifest.json
rm -f robots.txt
rm -f favicon.svg
rm -f favicon-16x16.png
rm -f favicon-32x32.png
rm -f favicon.ico
rm -f apple-touch-icon.png
rm -f android-chrome-192x192.png
rm -f android-chrome-512x512.png
rm -rf assets

# Copy the build over the root.
cp -a "$BUILD_DIR/." .

echo ""
echo "✅ Published. The site root now holds the built site."
echo ""
echo "Review, then commit and push to deploy:"
echo "  git status"
echo "  git add ."
echo "  git commit -m \"Deploy new version of portfolio\""
echo "  git push"
