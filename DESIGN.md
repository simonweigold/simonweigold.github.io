# Portfolio — grain ground and animated scroll

A redesign of the portfolio as a scroll-driven, typographic experience
on a deep ink ground with a warm light and film grain.

## What changed

| | Before | After |
|---|---|---|
| Layout | A fixed Bauhaus dashboard grid, everything on one screen | A vertical narrative: hero, work, projects, stack, links |
| Ground | Flat `#FDFBF7` panels on `#111` | A fixed deep-ink stage: warm radial light, cold counter-light, drifting film grain |
| Type | Inter, one weight ramp | Archivo (self-hosted variable font), display set at a tight optical tracking |
| Motion | Click-to-inspect panels, a generative canvas loop | Scroll-driven: content rises into place, and the ground drifts and leans |
| Colour | Bauhaus primaries (`#E63946`, `#F4D35E`, `#1D3557`) on cream | Six roles and one accent: warm amber `#D98A3C` on `#0B0A09` |
| Fonts | Google Fonts at runtime | One self-hosted variable file, 35 KB, no third-party request |
| Paths | Built to the repo root only | Built to the repo root, from a source tree that also lives at the root |

All content is preserved: 5 experiences, 7 projects, 38 tools,
2 degrees.

## What was cut

The first draft carried a fixed header with a wordmark and a section
nav, a field trace rail fixed to the bottom of the viewport, a closing
statement with a "Get in touch" label and an email address, a
colophon reading "Grain and type", and an "Available for work" line
that was not true.

All of it is gone. The page now opens straight into the name, and it
ends on the links. There is no fixed chrome at all: nothing is pinned
to the viewport, and the page is simply type on a lit ground.

Without the header, the hero no longer needs top padding to clear it,
so the title sits lower in the frame and the light above it does more
work. Without the trace rail, the page no longer needs bottom padding
to clear it either, and the last section ends where it ends.

The tools went through the same treatment twice. They started as
buttons that filtered the page, then as outlined chips that all
promised the same thing, and they are now words in a line. The page
has no buttons at all.

## The page grammar

**Typographic poster.** Type is the imagery. There is no photography,
because a stock-looking image would weaken the page rather than
support it. The grain ground carries the atmosphere and the scale
contrast does the rest.

This grammar forbids photographic grounds, scrims, cards and
decorative motion. Every section is type on space.

## The signature move: the leaning room

There is no fixed chrome on the page. Nothing is pinned, nothing is
always there. What remains is the ground, and it responds.

- The warm key light **travels across the frame** with scroll
  progress and dims toward the end, so the page walks through a room
  rather than scrolling past a background.
- The key light **leans toward the pointer**, eased rather than
  tracked. Tracking reads as artificial; leaning reads as weight.
- A colder, fainter counter light sits off-centre, so the ground
  never reads as a symmetrical vignette.
- The grain **drifts** on a stepped animation, so the ground is alive
  without anything moving that the eye has to read.

The pointer lean is the one thing on the page that only exists on
desktop. It is seasoning, not the meal: everything is still legible
and still complete without it.

## The feeling curve

```
1  Arrival     the name, lit from one side, grain settling
2  Weight      the ledger of five roles, dates in the accent
3  Range       the work as an index in two aligned columns
4  Inventory   the tools, highlighted by where they were used
5  Arrival     education and links, and nothing after them
```

## Design decisions and their reasons

**The ground is a fixed stage, not a section.** Three layers, back to
front: a warm radial key light, a colder and much fainter counter
light offset from centre, and a fine grain tile. The key light travels
across the frame with scroll progress and dims as the page closes, so
the ending arrives from a quieter room. The grain drifts on a stepped
animation and is the difference between "a dark page" and "a lit
room".

**The pointer leans the room.** The light shifts a few pixels toward
the pointer, eased rather than tracked directly. Tracking reads as
artificial; leaning reads as weight. Gated to a fine pointer and off
under reduced motion.

**Content rises 14px and fades over 620ms.** A fade with no rise
reads as a loading glitch. A rise past 24px reads as a slide.

**One accent, and it does work.** Amber marks the dates in the ledger,
the section labels, the role line in the hero, and the separators
between tools. It is never sprinkled as confetti.

**Section headings are stacked, not split.** A headline left with a
small explainer floating right is on the refuse list, and a short
label alone in a wide column leaves dead space.

**The projects are two clean columns.** The previous version varied
the column spans, which was more interesting and less legible: the
left edges fell on three different lines, the titles shared no
baseline, and the hairline rules sat at whatever height each
description happened to end. Two equal columns, one gutter, and every
title starts on the same vertical. The tech list and the link sit at
the bottom of each plate so they line up across a row too.

**The phone is art-directed, not shrunk.** Below 700px the hero steps
down one rung so it does not read as a caption, and the type sizes,
gaps and measure all change.

## The stack, and what a tool is

The 38 tools are grouped by what each one actually is, not by how it
looks:

| Group | What it holds |
|---|---|
| Languages | Python, R, JavaScript |
| Frameworks | What gets built on top of them: FastAPI, React, PyTorch, Langchain… |
| Platforms | Where it runs: PostgreSQL, Docker, Kubernetes, GCP… |
| Practice | What the work is about: DevOps, NLP, Statistics, Knowledge Graphs… |

An earlier version sorted tools into languages, "abstract" things and
everything else, which put Databases in with the languages and filed
NLP and Statistics under libraries. The groups were 4 items, 2 items
and 33 items, and the split did not mean anything. Every tool now
fits exactly one group.

**A tool is a name, not a control.** They are set as a single line of
type with a slash between them, not as chips. There are no borders, no
fills, no buttons and nothing to click.

The earlier versions made them look like controls and mostly were:
the chips in the experience and project lists were buttons that
filtered the stack, and the stack chips were buttons that filtered
everything else. That was a promise the page could not keep, because
half the same shape was inert depending on where it appeared. And a
row of 13 bordered boxes in the middle of a page is a wall of UI
where the rest of the page is type.

So the whole interaction is gone. There are no buttons on the page
now, only the eleven real links: the projects, the contact links and
the trail in the hero. A tool is now just a word in a sentence, which
is what it always was.

**The separator is a slash, and it hangs off the end.** A middot
before each name put a stray mark at the start of any wrapped line.
A slash after each name puts it at the end of a wrapped line instead,
where it reads as a continuation. Both are imperfect, the slash is
the one that looks deliberate.

## Accessibility

- Body contrast ≥ 4.5:1 and large text ≥ 3:1, measured on the render.
  The harness reports zero violations.
- Every interactive element has a hover, focus-visible and active
  state. Focus rings are themed to the accent with an offset.
- `prefers-reduced-motion` removes the grain drift, the hero line
  animation, the reveal rise and the pointer lean, but **keeps every
  piece of content at full opacity**. Nothing is hidden behind motion.
- Tab order follows the reading order of the page.
- There are no buttons on the page. The only interactive elements are
  the eleven real links, and every one of them has a hover,
  focus-visible and active state.
- Tool names are 7.8:1 on the ground and the separators are 5.3:1.
  Both clear the 4.5:1 floor.

## Two bugs worth recording

**A Chromium crash.** `text-wrap: balance` on a heading containing a
nested inline element (an `<em>` inside an `<h1>`) segfaults
Chromium 159's headless renderer. It reproduces in a three-line HTML
file. The hero no longer nests an inline inside a balanced heading:
the role is a separate block element with its own measure, which is
both more robust and reads better.

**Entity escaping.** `&nearr;` in JSX renders as the literal text
rather than the character. The arrow is now the character itself.

**A sheared descender.** The hero title is set at a `line-height` of
0.84, which is what makes the display type tight, and each line sits
inside an `overflow: hidden` mask for the rise animation. Together
those two clip the tail off the "g" in Weigold.

The fix is padding on the masked line rather than on the text:
`padding-bottom: 0.14em` gives the glyph room to descend without
loosening the leading between the two lines.

## Verification

Checked with a headless Chromium walk at 24 scroll positions, at
1440×900, 834×1112 and 390×844, plus a reduced-motion pass.

- No console errors, no failed requests, no horizontal overflow.
- Zero contrast violations.
- No cues stuck below full opacity.
- No buttons on the page, and every tool name is plain text.

## Files

```
.
├── app.html                 the source entry (not index.html, see below)
├── vite.config.ts           relative base, publish rename, favicon naming
├── deploy.sh                publishes dist/ to the site root
├── src/
│   ├── App.tsx              the page
│   ├── data.ts              all content, moved out of the component
│   ├── index.css            tokens, ground, type, motion
│   ├── components/Ground.tsx  the grain-and-light stage
│   ├── hooks/useReveal.ts   entry reveals, fired once
│   └── fonts/               Archivo variable, 35 KB
└── public/                  static files copied verbatim into the build
```

Everything lives at the repo root, so `npm run dev`, `npm run build`
and `npm run deploy` all run from there. GitHub Pages serves the repo
root from the `main` branch, so `npm run deploy` copies the build over
the root files that Pages serves.

### Why the entry is `app.html` and not `index.html`

The built `index.html` has to land at the repo root, because that is
what GitHub Pages serves. If the source entry were also called
`index.html`, the build would overwrite it.

Renaming the source entry to `app.html` frees the name, and a small
Vite plugin renames the built file back to `index.html` after the
bundle is written.

The build uses relative asset paths, so the same output also works
when it is served from a sub-path.

### A bug worth recording

An earlier version of the deploy script used the same string for the
publish sub-path and for the source directory, and its cleanup step
was `rm -rf "$PUBLISH_SUBDIR"`. That deleted the entire source tree
on the first run. The script now checks that the build produced
output before it copies anything.
