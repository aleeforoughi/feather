# The composition grammar: `feather.compose/0`

A page's sections can be **composed** instead of chosen from the library. A composed section is a small tree of
Feather's atoms and molecules, written for one brand's direction. Feather renders it on the brand's tokens with its
floors kept. The writer (a person, or a program such as Qooler) only writes JSON. Feather draws it fast, accessibly and
on brand.

Feather is the base that renders a design, never a pattern to follow. The library blocks stay available, but they are
one option, not the only shapes a page can take.

```json
{
  "schema": "feather.page/1",
  "brand": "brand/tokens.json",
  "assets": { "hero_image": { "src": "hero.jpg", "alt": "Still water at first light" } },
  "components": {
    "Reading": { "slots": ["value", "label"], "tree": { "kind": "stack", "gap": "2xs", "children": [
      { "kind": "text", "role": "eyebrow", "text": "{label}", "case": "upper" },
      { "kind": "text", "role": "figure", "text": "{value}", "scale": "huge" } ] } }
  },
  "sections": [
    { "block": "composed", "purpose": "nav", "tree": { "kind": "nav", "position": "top", "style": "numbers", "children": [
      { "kind": "mark", "text": "Halcyon", "href": "#top" },
      { "kind": "control", "type": "action", "label": "Rings", "href": "#rings" } ] } },
    { "block": "composed", "purpose": "hero", "id": "top", "tree": { "kind": "layers", "children": [
      { "kind": "media", "src": "{hero_image}", "alt": "Still water at first light", "motion": "drift" },
      { "kind": "layout", "height": "screen", "rows": 4, "align": "end", "children": [
        { "kind": "place", "col": "2/9", "row": "2/3", "motion": "mask", "children": [
          { "kind": "text", "role": "display", "text": "Agents that hold still under load.", "effect": "words" } ] },
        { "kind": "place", "col": "2/8", "row": "4/5", "children": [
          { "kind": "control", "type": "composer", "label": "Ask Halcyon about your agents" } ] } ] } ] } },
    { "block": "composed", "purpose": "evals", "id": "rings", "tree": { "kind": "layout", "children": [
      { "kind": "place", "col": "1/5", "children": [{ "kind": "use", "component": "Reading", "with": { "value": "99.2%", "label": "Passed" } }] },
      { "kind": "place", "col": "6/13", "children": [{ "kind": "text", "role": "body", "text": "Every change is evaluated before it ships." }] } ] } },
    { "block": "foundation" }
  ]
}
```

The real fixtures are in `conformance/compose/valid/`: thirteen Qooler pilot sheets, kits and concepts, and
`cinematic-kiln.page.json`, which uses every kind once (a scene behind the hero, a film, tabs, a scroller, a marquee,
a pin and disclosures).

## 1. The parts

- `packages/page/src/compose/spec.ts` is the single table: every kind, its props, their enums, their defaults and a
  one-line "use when" for each. The validator reads it. So do the page's JSON Schema (`schema/feather.page-1.json`,
  `node scripts/generate.ts`) and the manifest (`feather-page manifest --json`).
- `validate.ts` checks a tree, the page's `components` and `assets`. It returns **errors**: what the renderer cannot
  draw safely or without guessing. It also returns **notes**: what the renderer resolves as a floor and the writer may
  still want to fix. Both come back by JSON pointer. Notes never make a page invalid.
- `render.tsx` draws a tree; `compose.css` (`@aleeforoughi/feather-page/compose.css`, in the release's
  `feather-page.css`) styles it with Feather's tokens only.
- `foundation.tsx` draws the brand foundation of a pilot sheet.
- `svg.ts` cleans an `art` drawing to shapes, paths and text.
- `bin/measure.mjs` is `feather-page measure`.

## 2. The blocks

| block | fields | what it is |
|---|---|---|
| `composed` | `tree` (required), `id`, `purpose`, `title`, `loudness` | A section composed from atoms and molecules. `purpose` is any short word; `hero` and `nav` have a meaning. |
| `foundation` | `id`, `title`, `note` | The pilot sheet's brand foundation: the palette with roles, the type pair speaking the page's own headline, the brand's components with their real words, and its motion and navigation. |

Page fields (feather.page/1): `components` (at most 12, PascalCase names, `{ slots, tree, about }`) and `assets`
(names to `{ src, alt, poster, film }`, referenced from trees as `{name}`; `{{name}}` is read the same). Living scenes
may hold composed blocks too.

## 3. The grammar

A node is `{ "kind": "...", ...props, "children": [node] }`. Every value is a token or a listed word, never px or hex.
`feather-page manifest` lists every prop and value with its use. In short:

**Atoms**
- `text`: `role` display, title, lede, body, eyebrow, label, caption, figure or quote; `scale` normal, huge or poster
  (huge and poster are sized so the longest word fits its column); `effect` none, words, highlight or outline
  (outline only at huge or poster); `tone`, `measure`, `weight`, `case` (upper for eyebrow and label), `align`.
- `media`: `src`, `alt` or `decorative`, art direction (`ratio`, `focal`, `fit`, `frame`: rounded, circle, arch, pill
  or cut), and `motion` (reveal, parallax or drift). A media whose asset has a `film` plays the film.
- `film`: a looping film with its poster and a pause button. It never autoplays under reduced motion or without
  script.
- `shape`: circle, pill, arch, ring, line, dots, wave, blob (seeded) or star, drawn as SVG, hidden from screen
  readers.
- `rule`, `mark`, `icon`.
- `control`: action, ask, composer, sound or language. An ask and the composer hand their question to the page's
  Living Page, and are drawn only where it exists. Sound is drawn only where the page has a bed.
- `art`: inline SVG.
- `scene`: a feather-scene shader, particles or model. It runs only at loudness 3 (set it on the block) and keeps a
  poster in the theme's colours everywhere else.

**Molecules**
- `layout` of `place`s: the writer's own 12 columns (4 on a phone). A place takes `col` and `row` ("2/9", "1/-1",
  "3/span 4"), `phone`, `z`, `rotate` (±90 sets the words vertically), `nudge`, `align`, `justify` and `motion` (rise,
  fade, mask, scale, slide, parallax or sticky).
- `stack`, `cluster`, `split`, `grid`, `offset`: small arrangements inside a place.
- `frame`: a surface with its own ink.
- `layers`: depth order, with an automatic scrim.
- `bleed`, `pin`, `scroller`, `marquee`, `list`, `disclosure` (a real `<details>`), `reveal`.
- `nav`: position top, side, floating or inline; style bar, index, pill, rail or numbers.
- `tabs` of `pane`s.
- `use`: a brand component with its slots filled.

**Limits:** depth 7, 48 nodes a section, 12 components a page, 12 slots a component.

## 4. The floors (kept by the renderer, never by a retry)

- **Tokens only.** Spacing is on the 4px unit. Type takes the brand's faces and display steps. Colour is the theme's
  roles. A drawing's `var(--ink)`, `--accent`, `--primary`, `--muted`, `--surface` and `--bg` map to the theme.
- **One h1.** The first composed hero's display owns it; a library hero takes it instead when there is one. In each
  section the first display or title is an h2 and later ones h3.
- **Contrast.**
  - A surface (`frame`) gives its words its own ink, and every ground sets all its inks.
  - Small muted and accent words are mixed toward their ground's ink.
  - Words over a picture, film or scene get the brand's measured media scrim and the ink that reads on it, with a margin inside the picture.
- **Targets of 44px or more.** One primary action a section: a later one is drawn secondary.
- **Words above pictures.** A place with words is lifted above every place without them.
- **Room for words.** Words keep at least 3 of the 12 columns, and on a phone at least 3 of 4 (else the whole width). A
  layout never collapses below `min(100%, 280px)`. Copy never runs past about 75 characters a line.
- **Phones.** A layout recomposes by its own width (a container query), so a component placed in a narrow column
  stacks too. On a phone the places stack in reading order (rows, then columns), stand straight and drop their
  offsets. Turned pieces never widen the page.
- **Nudges.** A nudge down takes its own space, so it never slides onto the words below it.
- **Pictures fill their place.** A picture with no words over it keeps a least height, so it is never a zero-height
  box on a phone.
- **Navigation.**
  - A fixed nav's section comes first in the page, and keeps the nav's space, so the nav never covers the hero.
  - It replaces the page's overlay menu, and anchors land below it.
  - Links to sections that are not on the page are not drawn.
- **Unfilled slots.** A part a slot fills is left out; `{slot}` is never shown.
- **Motion.**
  - All motion is scroll-driven CSS, inside `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: view())`.
  - Every entrance finishes within its entry, so nothing is left faded where a page ends.
  - Entrances attach only after the visitor's first scroll. At load, in a capture, and without script, every piece is simply there.
  - The marquee pauses on hover, on focus and with its own button.
- **Without script.** Tabs show every pane under its label. A disclosure is a native `<details>`. A film keeps its
  poster.

## 5. Errors and notes

Errors (the page is invalid) include:
- `unknown-kind`, `unknown-field`, `type`, `raw-value`, `bad-span`;
- `misplaced` (a place outside a layout, a pane outside tabs);
- `bad-href`, `bad-media`, `bad-svg` (not a drawing, almost empty, or raw colours);
- `missing` (alt, words, a place's `col`, an action's `href`), `placeholder` (unfilled words in a section);
- `unknown-component`, `cycle`, `unknown-asset`;
- `too-deep`, `too-many`;
- `needs-schema-1`.

Notes (drawn anyway) are:
- `unfilled-slot`, `unknown-anchor`;
- `too-long` (a role over its length convention: it is fitted, never cut);
- capitals or a large scale on a role that never takes them;
- a layout with one place;
- several displays in a section.

`feather-page validate` prints both.

## 6. The tools

```bash
feather-page validate page.json
```

```bash
feather-page manifest --json
```

Lists every block, variant, knob, edge, atom, molecule, prop, enum, token and face, each with a "use when" line.

```bash
feather-page measure page.json --widths 390,1440 --shots shots/
```

Renders the page in Chromium (through Playwright) with the release's web assets (`--assets <dir>`, default beside the
CLI). It reports by JSON pointer:
- contrast per text node, against the worst picture under a scrim;
- overflow and clipping, and a page wider than the screen;
- covered words;
- the fold's media share and action count;
- the display-to-body ratio;
- body line length;
- targets under 44px;
- filled actions per section;
- moving pieces per section against the budget.

`--json` gives the report as data and `--strict` exits 1 on any finding. Every composed node carries its pointer in
`data-cx`, and a component's inner nodes carry `<use pointer>#/components/Name/tree/...`.

The release also carries `feather-thumbnails-<version>.zip`: a picture of every kind and of every variant that changes
how it looks, and of every library block variant, with `index.json` saying what each is and when to use it
(`apps/release/scripts/thumbnails.mjs`).

## 7. Display faces

`feather-tokens` now hosts 25 open faces. Wave 8 added ten with character, each self-hosted, under the SIL Open Font
License, with its variable axes where it has them:
- serif: Bodoni Moda, Newsreader, Instrument Serif;
- grotesk: Bricolage Grotesque, Archivo;
- mono: Martian Mono;
- display: Syne, Unbounded, Big Shoulders Display;
- rounded: Fredoka.

`FONT_FACES` (`@aleeforoughi/feather-tokens`) gives each family's category, axes, licence, designer and a "use when"
line, and `packages/tokens/fonts/LICENSES.md` records every licence.
