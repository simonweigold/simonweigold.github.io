import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// The site is published at the domain root and is also reachable at
// /portfolio. `base` is left relative so the same build works at
// both paths without a second compilation.
export default defineConfig({
  plugins: [
    react(),
    {
      // public/404.html is copied through untouched, so it cannot
      // know the hashed name of the font it references. Point it at
      // the built asset after the bundle is written.
      name: "wire-404-font",
      apply: "build",
      enforce: "post",
      closeBundle() {
        const assetsDir = path.resolve(__dirname, "dist/assets");
        if (!fs.existsSync(assetsDir)) return;

        const font = fs
          .readdirSync(assetsDir)
          .find((f) => f.startsWith("archivo-variable") && f.endsWith(".woff2"));
        if (!font) return;

        const p404 = path.resolve(__dirname, "dist/404.html");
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
  build: {
    assetsDir: "assets",
  },
});
