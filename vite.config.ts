import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// The whole project lives at the repo root, so `npm run dev` and
// `npm run build` both work from there.
//
// GitHub Pages serves the repo root directly, so the built site has to
// land at the root. The source entry is app.html rather than
// index.html, which frees the name so the built index.html can be
// written to the root without overwriting a source file.
//
// `base` is relative so the same output also works when it is served
// from a sub-path.
export default defineConfig({
  build: {
    outDir: "dist",
    assetsDir: "assets",
    // The favicons and the manifest are already copied verbatim
    // from public/ to the site root. Hashing them as well would
    // ship two copies of every one of them, so they keep their
    // plain names.
    assetsInlineLimit: 0,
    // three.js is one large chunk by nature, and it is already split
    // out: it is a dynamic import, fetched once the page is idle, and
    // nothing on the first paint waits for it.
    chunkSizeWarningLimit: 700,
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
      // In dev, "/" would serve the root index.html, which is the
      // last deployed build. Serve the source entry there instead, so
      // the root is always the current work.
      name: "dev-root",
      apply: "serve",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const url = req.url ?? "";
          if (url === "/" || url === "/index.html" || url.startsWith("/?")) {
            req.url = "/app.html" + url.slice(url.indexOf("?") >= 0 ? url.indexOf("?") : url.length);
          }
          next();
        });
      },
    },
    {
      // The built page is always index.html, and the 404's font
      // reference is pointed at the hashed asset.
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
