import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// The site is published at the domain root and is also reachable at
// /portfolio. Both are served from the same build.
//
// `base` is relative so the same output works at either path without
// a second compilation. The root build is written by the normal
// `vite build`; the /portfolio copy is made by deploy.sh, which
// knows where the repo root is.
export default defineConfig({
  // The source entry is app.html, not index.html, so the built
  // index.html can live in the same folder without overwriting it.
  // That lets one build serve both / and /portfolio/.
  build: {
    assetsDir: "assets",
    // The favicons and the manifest are already copied verbatim
    // from public/ to the site root. Hashing them as well would
    // ship two copies of every one of them, so they keep their
    // plain names.
    assetsInlineLimit: 0,
    rollupOptions: {
      input: path.resolve(__dirname, "app.html"),
      output: {
        assetFileNames: (info) => {
          const name = info.names?.[0] ?? "";
          if (/^(favicon|apple-touch-icon|android-chrome|manifest|robots)/.test(name)) {
            return "[name][extname]";
          }
          return "assets/[name]-[hash][extname]";
        },
      },
    },
  },
  plugins: [
    react(),
    {
      // The source entry is app.html rather than index.html, so the
      // built index.html can live in the same folder as the source
      // without overwriting it. That is what lets one build serve
      // both / and /portfolio/.
      //
      // This renames the built app.html to index.html, and points
      // the 404's font reference at the hashed asset.
      name: "publish-rename",
      apply: "build",
      enforce: "post",
      closeBundle() {
        const outDir = path.resolve(__dirname, "dist");
        const assetsDir = path.join(outDir, "assets");
        if (!fs.existsSync(assetsDir)) return;

        const appHtml = path.join(outDir, "app.html");
        const indexHtml = path.join(outDir, "index.html");
        if (fs.existsSync(appHtml)) {
          fs.renameSync(appHtml, indexHtml);
        }

        const font = fs
          .readdirSync(assetsDir)
          .find((f) => f.startsWith("archivo-variable") && f.endsWith(".woff2"));
        if (!font) return;

        const p404 = path.join(outDir, "404.html");
        if (!fs.existsSync(p404)) return;

        const html = fs
          .readFileSync(p404, "utf8")
          .replace(
            /url\((["']?)[^"')]*archivo-variable[^"')]*\.woff2\1\)/,
            `url("/assets/${font}")`,
          );
        fs.writeFileSync(p404, html);
      },
    },
  ],
  base: "./",
  server: {
    port: 5173,
    open: true,
  },
  preview: {
    port: 4173,
  },
});
