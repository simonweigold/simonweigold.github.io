# simonweigold.github.io

Personal website, hosted on GitHub Pages. The repo root is the site.

## Everyday commands

Run everything from the repo root.

```bash
npm install       # once, or after pulling
npm run dev       # dev server with hot reload at http://localhost:5173
npm run build     # production build into dist/
npm run preview   # serve the production build at http://localhost:4173
npm run typecheck # types only
npm run deploy    # build, then publish to the site root
```

## Deploying

GitHub Pages serves the repo root from the `main` branch, so the built
site has to be committed at the root.

```bash
npm run deploy
git add .
git commit -m "Deploy new version of portfolio"
git push
```

`npm run deploy` builds into `dist/` and copies it over the root files
that Pages serves: `index.html`, `assets/`, `404.html` and the static
files in `public/`.

## Layout

```
.
├── app.html          the source entry point
├── src/              the React app
├── public/           static files copied verbatim into the build
├── scripts/          favicon and runner model generators (see their headers)
├── dist/             build output (gitignored)
├── index.html        build output, what Pages serves
├── assets/           build output, what Pages serves
├── vite.config.ts
├── tsconfig.json
└── deploy.sh
```

The source entry is `app.html` rather than `index.html` because the
built `index.html` is written to the repo root, and it needs that name.
A small Vite plugin renames the built file back to `index.html`.

See [DESIGN.md](DESIGN.md) for the design rationale.

## Credits

The runner is the mannequin from Quaternius's
[Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html),
released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
`scripts/prepare-figure.mjs` turns the source into `src/assets/runner.glb`.
