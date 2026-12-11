# Portfolio — grain ground and animated scroll

A redesign of the portfolio as a scroll-driven, typographic experience
on a deep ink ground with a warm light and film grain.

## What changed

| | Before | After |
|---|---|---|
| Layout | A fixed Bauhaus dashboard grid, everything on one screen | A vertical narrative: hero, work, projects, stack, links |
| Ground | Flat `#FDFBF7` panels on `#111` | A fixed deep-ink stage: warm radial light, cold counter-light, drifting film grain |
| Type | Inter, one weight ramp | Archivo (self-hosted variable font), display set at a tight optical tracking |
| Motion | Click-to-inspect panels, a generative canvas loop | Scroll-driven: content rises into place, the ground drifts and leans, and a runner travels the headings |
| Colour | Bauhaus primaries (`#E63946`, `#F4D35E`, `#1D3557`) on cream | Six roles and one accent: warm amber `#D98A3C` on `#0B0A09` |
| Fonts | Google Fonts at runtime | One self-hosted variable file, 35 KB, no third-party request |
| Paths | Built to the repo root only | Built to the repo root, from a source tree that also lives at the root |

All content is preserved: 5 experiences, 7 projects, 59 tools,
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
promised the same thing, and they are now chips again but plain ones.
The interaction went and the chips stayed. The page has no buttons
at all.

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

## The figure

A trail runner that travels through the document. It is not
decoration and it is not a scroll progress bar. It is a character
with a route, and the route is written in terms of the page's own
content. It is a runner because that is what the person behind the
page does away from the screen: Trailventure is a running blog.

| Stage | What it does |
|---|---|
| The role line | Runs on the middle line, "& Computational", so its head is level with the top of the role block and its feet are on the line below, rather than standing on top of the block. Comes out of the last letter, crouched, stays low under "Software Engineer" above it, stands up into a jog, runs to the end of the column and stops |
| The work line | Leaps down to the far end of the heading's second line, "between data,", and lands there |
| The projects line | Leaps to the far end of the second line, "show what I do.", turns, jogs back, ducks under the overhang of "that" on the line above, and goes into the full stop |
| The stack line | Comes out of the full stop of the second line, "by what they are.", scurries under the overhang of "sorted", stands up into a jog, and runs to the end |

### The model

The runner is the mannequin from Quaternius's Universal Animation
Library, which is CC0. A faceless artist's mannequin was chosen over
a character on purpose: it has no costume, no face and no genre, so
it reads as a figure study, which suits a page that is type on a lit
ground. A KayKit knight was tried before it and reverted: a game
character in armour on a typographic page reads as a mascot.

It was prepared rather than taken as it comes, by
`scripts/prepare-figure.mjs`:

- Six clips out of forty-six: idle, walk, jog, crouch-walk, in the
  air, and landing.
- The thirty finger bones are a pixel or two at this size, so their
  animation went and the hands are curled into loose fists.
- Any channel that only repeats the rest pose went.
- The two materials are recoloured to the page: bone `#E6DDCD`, just
  under the text colour so the runner never competes with the words,
  and amber `#D98A3C` joints, the page's one accent.
- Quantised and meshopt-compressed.

3.9 MB in, 220 KB out, 128 KB over the wire.

### The drawing

**It is lit by the same room as the page.** The ground's warm key
light sits upper left, so the runner's key light comes from there.
A cold rim light from behind and to the right separates the
silhouette from the near-black ground, the way the ground's cold
counter light separates the type.

**It is seen three-quarter, not side-on.** Side-on reads the gait
best, but a figure in pure profile is flat. At rest it turns most of
the way round to face out of the page, and on a desktop it glances
toward the pointer.

**The camera is orthographic,** so a pixel is a pixel and the feet
land exactly on the baseline of the type. It looks down seven
degrees, which is enough to put the runner on a ground plane rather
than on a cut-out.

**It stands on the baseline, not in the middle of the line.** The
baseline is measured from the font's own ascent metric, read off a
canvas with the heading's computed font, which is the number the
browser used to lay the line out. A soft contact shadow sits on it,
and it shrinks and fades as the runner leaves the ground.

**It is a little taller than the headings it runs along:** 1.6 times
their font size. Big enough to read as a person, not so big that it
competes with the words. The knight before it was drawn in a 128px
canvas at a smaller scale and read as a blob; this one is drawn at
1:1 in a canvas sized to it.

### The movement

**The scroll picks the line. The clock moves the runner.** These
are two separate things, and keeping them apart is the whole design.

The scroll decides only *which line* the runner is on. The line
changes when the next heading rises past the reading line, and the
runner leaps to the new one. That is all the scroll says.

The movement *along* the line runs on its own clock. Each line has
one destination and one trip: the runner goes there and stays. It
does not pace back and forth. Scrolling fast does not make it sprint
and scrolling slowly does not make it creep. It moves because it
moves.

**It runs like a body, not like a tween.** It speeds up to a steady
jog, holds it, and brakes in time to stop on its mark: the distance
it needs to stop is v²/2a, and it starts braking when it gets there.
The jog is about 1.1 body heights a second, roughly 175 steps a
minute.

**The feet do not skate.** Each clip's ground speed was measured by
tracking the planted foot through the cycle: 1.44 model units a
second for the jog, 0.97 for the walk, 0.62 for the crouch. The
clip's playback rate is the runner's speed divided by that, so as it
speeds up and slows down the stride follows. Below about half pace
it walks; at a standstill it idles.

**A leap is ballistic.** Horizontal at a steady rate, vertical on a
parabola, and a short landing before it sets off again. A longer
drop takes a little longer, but not much: a leap that hangs reads as
floating.

A trip starts when the runner arrives on a line, not when the page
loads, so a line the reader has not reached yet has not begun to
move. Leaving a line gives up its trip, so a line scrolled past on
the way down has not used up its journey before the reader saw it.

The last heading on the page never reaches the reading line,
because there is no scroll left by the time it gets there, so the
final line takes over as soon as its heading is on screen at all.

### The lanes

**Every line is the second line of its block.** The runner is
about one and a half lines tall, so standing on a first line it
sticks up above the heading. On the second line its head is level
with the top of the heading and its feet are on the line below, so
it sits inside the block. A heading that fits on one line falls back
to the only line it has.

**The line above is a ceiling.** The first line usually runs further
right than the second, so on a tunnel line the runner scurries under
the overhang in a crouch. At this leading the crouched head comes up
to the baseline of the line above, so while it is under it the
runner is drawn behind the words, and the letters cover the top of
its head. The crouch-walk clip plays at up to two and a half times
its speed here: a scurry rather than a creep.

**The lanes are measured from the headings themselves.** The line
is one line box of the heading's text, measured with a Range over
its first text node, which gives one rectangle per line, so the
runner runs exactly beside the text it belongs to at any viewport
width and wherever the heading breaks.

**A lane ends where the content column ends:** the same vertical the
hairline rules stop on. The dot before it ran to the edge of the
padding around the column, which put it out past everything else on
the page.

**The horizontal measurements are cached.** The text rewraps when
the web font lands and when the heading is balanced, and a lane that
changed under the runner would send it backwards. The lanes are
measured once, again when the fonts are ready, and again on resize.
A remeasure keeps how far through its trip the runner was rather
than its pixel position. Only the vertical position is measured
live, since that is what has to follow the scroll.

**The runner is absolutely positioned in the document, not fixed to
the viewport.** A fixed runner would slide against the page; it has
to travel with the text it runs along.

### Into the words

**The tunnel is a cut, not a fade.** On a tunnel line the canvas is
clipped at the edge of the last letter, a tenth of an em inside it,
and pushed under the content layer. The glyph covers the seam, so
the runner goes *into the letter* rather than fading out next to
it, and comes out of one the same way.

**It ducks to go in and comes out low.** Near the letter it drops
into a crouch-walk, which is about the height of the capitals.

**The ceiling is measured too.** The role line has "Software
Engineer" right above it, and above that the "g" of Weigold. Anything
that hangs into the runner's headroom is a ceiling, and the runner
stays crouched until it is past it. The descenders of the name are
found by their letters (g, j, p, q, y), so this holds whatever the
name and wherever it breaks. What counts is the ink, not the glyph's
box: at display sizes the box runs far below the descender, and an
earlier version that measured the box, while the name was still
rising into place, kept the runner ducking for four seconds under a
letter it was nowhere near. Coming out of a word, it stands as soon
as its head is clear; only going in does it duck a stride early.

Inside a word nobody sees the runner, so moving between two lines
while it is in one is not a leap: it is simply in its new place.

### Loading, failure and reduced motion

three.js is a dynamic import, so it lands in its own chunk, 168 KB
gzipped, and the model is fetched with it once the browser is idle.
Nothing on the first paint waits for either. The runner fades in
once it is ready and the title has finished rising, so the role
line's trip begins when the reader can see it.

If WebGL is not available or the model does not arrive, the amber
dot that came before the runner takes its place on the same route.

Under reduced motion the runner does not travel and does not
animate. It stands at the end of each line, facing out, and still
changes line when the reader scrolls, so the route stays legible
without anything moving on its own.

Off screen, or inside a word, nothing is drawn.

## The favicon

"SW" on the page's own ground. The tile is not a black slab: it is
the ground the page is set on, pulled into a square, with the warm
key light from the upper left, the faint cold counter-light low on
the right, and grain where the icon is big enough for grain to read
as grain. The light is a little brighter than on the page, because
the page has a viewport to fill and an icon has a few hundred pixels.

The letters are Archivo at 700 in paper, the outline taken from the
site's own font file, so the icon needs no web font, which a favicon
cannot load.

**The full stop is there when there is room for it.** On the home
screen icons the mark is "SW.", with the stop as an amber dot: every
heading ends in a full stop, and the dot is the shape the runner grew
out of. In a browser tab, two letters and a dot do not fit: at 16 px
the dot is one blurred pixel. The tab sizes are "SW" alone.

**The tracking is optically sized.** The home screen icons use the
headings' -0.035em. The tab sizes are set looser, because at 16 px
tight letters run into one shape.

The home screen icons are full bleed, because iOS and Android cut
their own shape, and the mark stays inside the safe zone a maskable
icon may be cropped to.

`scripts/generate-favicon.py` draws every size from the font;
`--mark` takes another mark, such as `S.`.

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
the section labels, the role line in the hero, and the language chips
and practice chips. It is never sprinkled as confetti.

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

## The stack, and what a chip is

The 59 tools are listed in one flat run of chips. Each chip carries
its category in the way it is drawn, so the categories are legible
without the list being broken into separate blocks.

| Chip | Category | Example |
|---|---|---|
| Accent border, bold | Language | Python, R, JavaScript |
| Solid pale border | Framework | FastAPI, React, PyTorch, Langchain… |
| Dashed faint border | Platform | PostgreSQL, Docker, Kubernetes, GCP… |
| Washed accent fill | Practice | DevOps, NLP, Statistics, Knowledge Graphs… |

A legend above the list teaches the four treatments using the same
chip shapes, so the reader can decode the list without guessing.

An earlier version sorted tools into languages, "abstract" things and
everything else, which put Databases in with the languages and filed
NLP and Statistics under libraries. The groups were 4 items, 2 items
and 33 items, and the split did not mean anything. Every tool now
fits exactly one category, and the four treatments replace the
colour coding that used to be the only signal.

**A chip is a chip, and it is not a control.** There are no buttons
on the page. The tools in the experience and project lists are chips
too, in the same four treatments, so the page has one chip language
rather than two.

The earlier versions made them look like controls and mostly were:
the chips in the experience and project lists were buttons that
filtered the stack, and the stack chips were buttons that filtered
everything else. That was a promise the page could not keep, because
half the same shape was inert depending on where it appeared. So the
interaction went and the chips stayed.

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
- Chip text runs from 7.8:1 to 17.1:1 on the ground depending on the
  category, and the practice chips sit at 14.6:1 on their wash. Every
  treatment clears the 4.5:1 floor comfortably.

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

The runner was walked through its whole route at the same three
sizes, and checked on the built site served from the repo root:

- It stands on the baseline of every line, and stops where the
  hairline rules end.
- It never overlaps a glyph: under an overhang it crouches and is
  drawn behind the words.
- With the model blocked, the dot runs the same route.
- Under reduced motion it stands still at the end of each line.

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
│   ├── components/Figure.tsx  the runner's route and choreography
│   ├── components/runner.ts   the runner, drawn in three.js
│   ├── assets/runner.glb    the prepared model, 220 KB
│   ├── hooks/useReveal.ts   entry reveals, fired once
│   └── fonts/               Archivo variable, 35 KB
├── scripts/prepare-figure.mjs  rebuilds runner.glb from the CC0 source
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
