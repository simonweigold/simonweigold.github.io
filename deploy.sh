#!/bin/bash

# Exit immediately if a command exits with a non-zero status.
set -e

# --- Configuration ---
# The directory containing your portfolio's source code.
SOURCE_DIR="portfolio"
# The directory where the built files are placed by 'npm run build'.
BUILD_DIR_NAME="dist"
BUILD_DIR="$SOURCE_DIR/$BUILD_DIR_NAME"

# --- Script ---
echo "Building the portfolio..."
# Navigate into the source directory, install dependencies, and build.
(cd "$SOURCE_DIR" && npm install && npm run build)

if [ ! -f "$BUILD_DIR/index.html" ]; then
  echo "❌ Build did not produce $BUILD_DIR/index.html. Nothing copied." >&2
  exit 1
fi

echo "Cleaning old build files from the root directory..."
# Remove old files from the root. This is safer than 'rm -rf *'
# It removes specific known files and directories.
# Add or remove items here based on what your build generates.
rm -f index.html
rm -f 404.html
rm -rf assets

echo "Copying new build files to the root directory..."
# Copy the contents of the 'dist' directory to the root.
# The `/.` ensures the contents are copied, not the directory itself.
# This is what GitHub Pages serves at the domain root.
cp -a "$BUILD_DIR/." .

echo "Copying the same build into $SOURCE_DIR/ so /portfolio/ serves it too..."
# The source entry is app.html, not index.html, so the built index.html
# and the assets folder can sit in the same directory as the source
# without overwriting it. The build uses relative asset paths
# (Vite base './'), so the same output works unchanged here.
rm -f "$SOURCE_DIR/index.html"
rm -rf "$SOURCE_DIR/assets"
cp -a "$BUILD_DIR/." "$SOURCE_DIR/"

# The sub-path copy's favicon and manifest are referenced with
# root-absolute paths, so point them at the sub-path.
for f in manifest.json robots.txt; do
  if [ -f "$SOURCE_DIR/$f" ]; then
    sed -i 's|href="/|href="/'"$SOURCE_DIR"'/|g; s|src="/|src="/'"$SOURCE_DIR"'/|g' \
      "$SOURCE_DIR/$f"
  fi
done

# The 404 page belongs at the site root only, and its font path is
# absolute, so it must not be duplicated into the sub-path.
rm -f "$SOURCE_DIR/404.html"

echo "Cleaning up the empty build directory..."
# This might not be necessary if you don't commit the build dir, but it's clean.
# Note: This command removes the now-empty 'dist' directory.
# rm -rf "$BUILD_DIR"

echo ""
echo "✅ Build complete."
echo "The built files are at the site root and at /$SOURCE_DIR/."
echo "Please review the changes, then commit and push them to deploy."
echo ""
echo "You can now run:"
echo "git status"
echo "git add ."
echo "git commit -m \"Deploy new version of portfolio\""
echo "git push"
