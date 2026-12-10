#!/bin/bash

# Exit immediately if a command exits with a non-zero status.
set -e

# --- Configuration ---
# The directory containing your portfolio's source code.
SOURCE_DIR="portfolio"
# The directory where the built files are placed by 'npm run build'.
BUILD_DIR_NAME="dist"
BUILD_DIR="$SOURCE_DIR/$BUILD_DIR_NAME"
# The sub-path the portfolio is also published under, so that
# both / and /portfolio/ serve the same site.
PORTFOLIO_PATH="portfolio"

# --- Script ---
echo "Building the portfolio..."
# Navigate into the source directory, install dependencies, and build.
(cd "$SOURCE_DIR" && npm install && npm run build)

echo "Cleaning old build files from the root directory..."
# Remove old files from the root. This is safer than 'rm -rf *'
# It removes specific known files and directories.
# Add or remove items here based on what your build generates.
rm -f index.html
rm -rf assets
rm -rf "$PORTFOLIO_PATH"

echo "Copying new build files to the root directory..."
# Copy the contents of the 'dist' directory to the root.
# The `/.` ensures the contents are copied, not the directory itself.
cp -a "$BUILD_DIR/." .

echo "Copying the same build to /$PORTFOLIO_PATH/ ..."
# The build uses relative asset paths (Vite base './'), so the same
# output works unchanged under a sub-path. The favicons and the
# manifest are referenced with root-absolute paths in index.html,
# so those are rewritten for the copy.
mkdir -p "$PORTFOLIO_PATH"
cp -a "$BUILD_DIR/." "$PORTFOLIO_PATH/"

# Point the sub-path copy's absolute asset references at itself,
# so /portfolio/ resolves its own favicon and manifest.
for f in favicon.svg favicon-32x32.png favicon-16x16.png favicon.ico \
         apple-touch-icon.png manifest.json robots.txt; do
  if [ -f "$PORTFOLIO_PATH/$f" ]; then
    sed -i 's|href="/|href="/'"$PORTFOLIO_PATH"'/|g; s|src="/|src="/'"$PORTFOLIO_PATH"'/|g' \
      "$PORTFOLIO_PATH/$f"
  fi
done

echo "Cleaning up the empty build directory..."
# This might not be necessary if you don't commit the build dir, but it's clean.
# Note: This command removes the now-empty 'dist' directory.
# rm -rf "$BUILD_DIR"

echo ""
echo "✅ Build complete."
echo "The built files have been copied to the root directory and to /$PORTFOLIO_PATH/."
echo "Please review the changes, then commit and push them to deploy."
echo ""
echo "You can now run:"
echo "git status"
echo "git add ."
echo "git commit -m \"Deploy new version of portfolio\""
echo "git push"
