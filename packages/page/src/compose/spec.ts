// feather.compose/0: the composition grammar. A composed section is a small tree of Feather's atoms and molecules,
// written for one brand's direction, that Feather renders on the brand's tokens with its floors kept (docs/compose.md).
// This file is the single table of the grammar: `validate.ts` reads it, `render.tsx` follows it, the page's JSON
// Schema and `feather-page manifest` are written from it. Every value is a token name or an enumerated word, never a
// raw measurement.

export const COMPOSE_SCHEMA = "feather.compose/0"

/** A prop's shape. */
export type PropSpec =
  /** One of a fixed set of words or numbers; `use` says when to pick each. */
  | { kind: "enum"; values: readonly (string | number)[]; use?: Record<string, string> }
  | { kind: "text"; max?: number }
  | { kind: "int"; min: number; max: number }
  | { kind: "bool" }
  /** A grid line span on the layout's 12 columns: "2/9", "1/-1", "3/span 4". */
  | { kind: "span" }
  /** Two whole numbers, "5:7". */
  | { kind: "ratio" }
  /** Grid columns: a count, a fraction ("1:2" or "1:1:2"), or { phone, tablet, desktop } of either. */
  | { kind: "columns" }
  /** Rows of a layout: a count from 1 to 12, or "auto". */
  | { kind: "rows" }
  /** A picture or film: a path, an https URL, or a `{slot}` the page's assets (or a component's slot) fill. */
  | { kind: "media" }
  | { kind: "href" }
  /** Inline SVG, sanitised before it is drawn (svg.ts). */
  | { kind: "svg" }
  /** A component name in page.components. */
  | { kind: "component" }
  /** A component's slots, filled: { slot: text }. */
  | { kind: "slots" }

export interface Prop {
  spec: PropSpec
  /** One line: what it does, and when to set it. */
  use: string
  /** The value the renderer takes when the prop is not set. */
  default?: string | number | boolean
}

/** What a kind may hold. leaf: nothing. any: any nodes. places: only `place` nodes. panes: only `pane` nodes. */
export type Holds = "leaf" | "any" | "places" | "panes"

export interface KindSpec {
  /** atom: a piece of content. molecule: an arrangement of pieces. */
  tier: "atom" | "molecule"
  doc: string
  /** One line: when to reach for it. */
  use: string
  holds: Holds
  /** The fewest children it needs (molecules). */
  min?: number
  props: Record<string, Prop>
}

const e = (values: readonly (string | number)[], use: Record<string, string> = {}): PropSpec => ({ kind: "enum", values, use })

/** Space tokens (gaps and padding), smallest to largest. */
export const SPACE = ["none", "2xs", "xs", "s", "m", "l", "xl", "2xl", "3xl"] as const
/** The space tokens on Feather's 8px rhythm (docs/visual-system.md section 2): 0, 4, 8, 12, 20, 32, 48, 96, 128 px
 * at the spacious end, each a multiple of the 4px unit. */
export const SPACE_STEPS: Record<(typeof SPACE)[number], number> = { none: 0, "2xs": 1, xs: 2, s: 3, m: 5, l: 8, xl: 12, "2xl": 24, "3xl": 32 }
export const RADIUS = ["none", "s", "m", "l", "pill"] as const
/** The turns a place may take. ±90 sets its words vertically (writing-mode), never a rotated box. */
export const ROTATE = [-90, -12, -6, -3, 0, 3, 6, 12, 90] as const
export const PLACE_MOTION = ["none", "rise", "fade", "mask", "scale", "slide", "parallax", "sticky"] as const
export const MEDIA_MOTION = ["none", "reveal", "parallax", "drift"] as const
export const NUDGE = ["none", "up-s", "up-m", "up-l", "down-s", "down-m", "down-l"] as const
export const TONE = ["ink", "muted", "accent", "inverse"] as const
export const ALIGN = ["start", "center", "end", "stretch"] as const
export const RATIOS = ["1:1", "4:5", "3:2", "16:9", "21:9", "3:1", "free"] as const
export const FRAMES = ["none", "rounded", "circle", "arch", "pill", "cut"] as const
export const SHAPES = ["circle", "pill", "arch", "ring", "line", "dots", "wave", "blob", "star"] as const
export const SURFACES = ["none", "surface", "accent", "ink", "inverse", "glass"] as const
export const HEIGHTS = ["auto", "half", "three-quarter", "screen"] as const

/** Text roles and the most characters each takes (convention, Qooler file 31). */
export const ROLE_MAX = { display: 60, title: 80, lede: 260, body: 600, eyebrow: 32, label: 40, caption: 140, figure: 12, quote: 280 } as const
export type TextRole = keyof typeof ROLE_MAX
export const ROLES = Object.keys(ROLE_MAX) as TextRole[]
/** The roles that may be set huge or as a poster: type as the image. */
export const LARGE_ROLES: readonly TextRole[] = ["display", "title", "figure", "quote"]

/** The scenes a composed section may hold (feather-scene, wave 4): a shader field, particles, or a model to turn. */
export const SCENE_KINDS = ["shader", "particles", "model"] as const
export const SCENE_PRESETS = { shader: ["gradient-noise", "aurora", "grain-field", "flow"], particles: ["dust", "field", "morph"], model: [] } as const

/** The limits of one section and one page. */
export const LIMITS = { depth: 7, nodes: 48, components: 12, slots: 12 } as const

const SPAN_USE = 'start/end on the 12 columns ("2/9", "1/-1" runs to the end) or "3/span 4"'

export const KINDS: Record<string, KindSpec> = {
  // ---- atoms ------------------------------------------------------------------------------------------------------
  text: {
    tier: "atom",
    doc: "Every piece of copy, by its role. Heading levels are derived: the page's first display is its one h1, a section's first display or title its h2, later ones h3.",
    use: "Any words: the headline (display), a section's name (title), the line under it (lede), copy (body), small caps over a heading (eyebrow), a tag (label), a note (caption), a number set large (figure), someone's words (quote).",
    holds: "leaf",
    props: {
      role: {
        spec: e(ROLES, {
          display: "The section's headline; one a section, and the hero's is the page's h1.",
          title: "A section's or a piece's name.",
          lede: "The sentence that opens a section, under its headline.",
          body: "Running copy.",
          eyebrow: "A few words over a heading, often in capitals.",
          label: "A tag, a field name, a step's number word.",
          caption: "A note under a picture or a figure.",
          figure: "A number or one short word set large (tabular figures); a word of five letters or more is sized to fit whole.",
          quote: "Someone else's words.",
        }),
        use: "What the words are; sets the size, face and heading level.",
        default: "body",
      },
      text: { spec: { kind: "text" }, use: "The words. Real words only, never a placeholder (a component's {slot} is filled where it is used)." },
      measure: { spec: e(["narrow", "text", "wide"], { narrow: "A short column (22ch for headings, 36ch for copy).", text: "A readable line (60ch).", wide: "As wide as its place." }), use: "The line length.", default: "wide" },
      tone: {
        spec: e(TONE, { ink: "The ground's own ink.", muted: "Quieter words; small ones are mixed toward the ink so they keep 4.5:1.", accent: "The brand's accent; small ones are mixed toward the ink so they keep 4.5:1.", inverse: "Kept for older trees: a surface already gives its words the right ink, so this reads as ink." }),
        use: "The emphasis of the words on their ground.",
        default: "ink",
      },
      weight: { spec: e(["regular", "medium", "bold"]), use: "The weight from the type scale; the display's comes from the brand's heading weight.", default: "regular" },
      case: { spec: e(["upper", "none"], { upper: "Capitals, for an eyebrow or a label only.", none: "As written." }), use: "Capitals, only for eyebrow and label.", default: "none" },
      align: { spec: e(["start", "center", "end"]), use: "The words' alignment in their place.", default: "start" },
      scale: {
        spec: e(["normal", "huge", "poster"], { normal: "The role's own size.", huge: "Type as the image, up to 15% of its column.", poster: "The largest the line allows, up to 24% of its column." }),
        use: "Set a display, title, figure or quote as the image. Never larger than its longest word fits across its place.",
        default: "normal",
      },
      effect: {
        spec: e(["none", "words", "highlight", "outline"], { none: "Still type.", words: "The words rise one by one as the section scrolls in (read as one line).", highlight: "A highlight is drawn under the words as they are read.", outline: "Outlined type; only at huge or poster size, where it can be read." }),
        use: "One signature type effect a page; every one is scroll-driven CSS and absent under reduced motion.",
        default: "none",
      },
    },
  },
  media: {
    tier: "atom",
    doc: "A picture (or a film, when its asset has one) from the project's own assets, with art direction.",
    use: "A photograph or illustration made for the brand: the hero's picture, a product, a place.",
    holds: "leaf",
    props: {
      src: { spec: { kind: "media" }, use: "A path, an https URL, or {hero_image}: an asset of the page (page.assets)." },
      alt: { spec: { kind: "text", max: 300 }, use: "What the picture shows, for someone who cannot see it. Required unless decorative." },
      decorative: { spec: { kind: "bool" }, use: "The picture says nothing the words do not: hidden from screen readers.", default: false },
      ratio: { spec: e(RATIOS, { free: "As tall as its place (behind words in layers) or the picture's own shape." }), use: "The frame's aspect ratio.", default: "free" },
      fit: { spec: e(["cover", "contain"], { cover: "Fill the frame, cropping.", contain: "Show it whole." }), use: "How the picture fills its frame.", default: "cover" },
      focal: { spec: e(["center", "top", "bottom", "left", "right", "top-left", "top-right", "bottom-left", "bottom-right"]), use: "The point of the picture that stays in frame when it is cropped.", default: "center" },
      frame: {
        spec: e(FRAMES, { none: "Square corners.", rounded: "The brand's card radius.", circle: "A circle (or an ellipse in a free ratio).", arch: "An arched top, like a window.", pill: "Fully rounded ends.", cut: "Two opposite corners cut on the diagonal." }),
        use: "The picture's silhouette.",
        default: "none",
      },
      motion: {
        spec: e(MEDIA_MOTION, { none: "Still.", reveal: "Uncovered from the top as it scrolls in.", parallax: "Moves a little slower than the page.", drift: "Settles from a slight zoom as it passes." }),
        use: "The picture's scroll motion; none under reduced motion.",
        default: "none",
      },
    },
  },
  shape: {
    tier: "atom",
    doc: "A decorative form drawn as SVG in the brand's colours, always hidden from screen readers. Never a filled square standing in.",
    use: "A mark of the idea: a ring, a wave, a dot grid, an arch behind a picture.",
    holds: "leaf",
    props: {
      form: { spec: e(SHAPES), use: "The form. blob is shaped by its seed.", default: "circle" },
      size: { spec: e(["s", "m", "l", "xl"]), use: "48, 96, 180 or 300px across (never wider than its place).", default: "m" },
      fill: { spec: e(["accent", "surface", "ink", "hero-gradient"], { "hero-gradient": "The primary flowing into the accent." }), use: "Its colour.", default: "accent" },
      seed: { spec: { kind: "int", min: 0, max: 999 }, use: "Varies a blob's outline (the same seed, the same blob).", default: 1 },
    },
  },
  rule: {
    tier: "atom",
    doc: "A divider.",
    use: "A hairline between entries, or a strong line under a heading.",
    holds: "leaf",
    props: {
      orientation: { spec: e(["horizontal", "vertical"]), use: "Across or down its place.", default: "horizontal" },
      weight: { spec: e(["hairline", "strong"], { hairline: "1px at the border's emphasis.", strong: "2px in the ink." }), use: "Its weight.", default: "hairline" },
    },
  },
  mark: {
    tier: "atom",
    doc: "The wordmark or logo.",
    use: "The brand's name in its nav, or its logo.",
    holds: "leaf",
    props: {
      text: { spec: { kind: "text", max: 40 }, use: "The wordmark, set in the display face." },
      src: { spec: { kind: "media" }, use: "The logo file; the text is its alt." },
      href: { spec: { kind: "href" }, use: "Where it links (the top of the page by default inside a nav).", default: "#top" },
    },
  },
  icon: {
    tier: "atom",
    doc: "A glyph from Feather's icon set, decorative.",
    use: "A small sign beside words: an arrow, a plus, a check.",
    holds: "leaf",
    props: {
      name: { spec: e(["arrow-right", "arrow-up-right", "arrow-down", "plus", "check", "star", "circle", "dot", "sparkle", "play", "pause", "globe", "sound"]), use: "Which glyph.", default: "dot" },
      size: { spec: e(["s", "m", "l"]), use: "16, 24 or 32px.", default: "m" },
    },
  },
  control: {
    tier: "atom",
    doc: "Anything pressed. Every target is 44px or more; one primary action a section.",
    use: "A link to act (action), a question for the page's agent (ask), the hero's input (composer), the sound toggle (sound), another language (language).",
    holds: "leaf",
    props: {
      type: {
        spec: e(["action", "ask", "composer", "sound", "language"], {
          action: "A link: needs href.",
          ask: "Asks the page's agent its label (shown only where the page has a living layer).",
          composer: "The visitor's own question, in an input (shown only where the page has a living layer).",
          sound: "Turns the page's ambient bed on and off (shown only where the page has sound).",
          language: "A link to this page in another language: needs href and lang.",
        }),
        use: "What pressing it does.",
        default: "action",
      },
      emphasis: { spec: e(["primary", "secondary", "text"], { primary: "Filled: the one act of the section.", secondary: "Outlined.", text: "An underlined link." }), use: "Its weight.", default: "secondary" },
      label: { spec: { kind: "text", max: 60 }, use: "Its words (the question, for ask; the placeholder, for composer)." },
      href: { spec: { kind: "href" }, use: "Where an action or language link goes: #id for a section, a path or a URL." },
      lang: { spec: { kind: "text", max: 16 }, use: "The language of a language link (BCP 47, e.g. fr)." },
    },
  },
  art: {
    tier: "atom",
    doc: "A drawing made for this brand as inline SVG, coloured only with currentColor or the theme's variables, sanitised to shapes, paths and text before it is drawn.",
    use: "The signature object the idea names (a dial, a ruler, a map) when there is no picture of it.",
    holds: "leaf",
    props: {
      svg: { spec: { kind: "svg" }, use: "One <svg> with a viewBox: shapes, paths and text, coloured with currentColor or var(--ink), var(--accent), var(--primary), var(--muted), var(--surface), var(--bg)." },
      alt: { spec: { kind: "text", max: 300 }, use: "What the drawing shows. Required unless decorative." },
      decorative: { spec: { kind: "bool" }, use: "Hidden from screen readers.", default: false },
      ratio: { spec: e(RATIOS), use: "The drawing's frame; free keeps the viewBox's shape.", default: "free" },
    },
  },
  scene: {
    tier: "atom",
    doc: "A feather-scene field (wave 4): a shader, particles or a model. Decoration over a poster in the theme's colours; it runs only at loudness 3, with WebGL, without reduced motion or a data saver, and the poster is what every other device keeps.",
    use: "The cinematic first screen: a living field behind the hero's words (in layers), or a product to turn.",
    holds: "leaf",
    props: {
      type: { spec: e(SCENE_KINDS, { shader: "A full-screen field (raw WebGL, small).", particles: "Points that drift or yield to the pointer (Three.js, loaded only where it runs).", model: "A GLB product to turn (Three.js)." }), use: "What the scene is.", default: "shader" },
      preset: { spec: e([...SCENE_PRESETS.shader, ...SCENE_PRESETS.particles]), use: "The shader's or particles' preset.", default: "gradient-noise" },
      model: { spec: { kind: "media" }, use: "The model scene's GLB." },
      poster: { spec: { kind: "media" }, use: "The still every device keeps; the theme's field when not set." },
      label: { spec: { kind: "text", max: 120 }, use: "What the scene shows (the model's stage name).", default: "The scene" },
      quality: { spec: e(["auto", "high", "medium", "low", "poster"]), use: "A ceiling under what the device allows; poster shows the still everywhere.", default: "auto" },
      ratio: { spec: e(RATIOS), use: "The stage's ratio; free fills its place (behind words in layers).", default: "free" },
    },
  },
  film: {
    tier: "atom",
    doc: "A looping film with a poster and a pause button. Muted, never autoplayed under reduced motion or without script (the poster stays), and paused with one press.",
    use: "Motion footage as the hero's picture, or a moment of the product working.",
    holds: "leaf",
    props: {
      src: { spec: { kind: "media" }, use: "The film (MP4 or WebM), or {hero_video}." },
      poster: { spec: { kind: "media" }, use: "The still shown first and kept under reduced motion." },
      alt: { spec: { kind: "text", max: 300 }, use: "What the film shows. Required unless decorative." },
      decorative: { spec: { kind: "bool" }, use: "Hidden from screen readers.", default: false },
      ratio: { spec: e(RATIOS), use: "The frame's aspect ratio.", default: "16:9" },
      frame: { spec: e(FRAMES), use: "The film's silhouette.", default: "none" },
      focal: { spec: e(["center", "top", "bottom", "left", "right"]), use: "The point that stays in frame.", default: "center" },
    },
  },
  // ---- molecules --------------------------------------------------------------------------------------------------
  layout: {
    tier: "molecule",
    doc: "The writer's own field: 12 columns (4 on a phone) whose children are places, each put exactly where the idea needs it. It never collapses below min(100%, 280px); on a phone its places stack in reading order.",
    use: "Every section's arrangement: overlap, offset, turn, poster type, empty space on purpose.",
    holds: "places",
    min: 2,
    props: {
      height: { spec: e(HEIGHTS, { auto: "As tall as its content.", half: "At least half the screen.", "three-quarter": "At least three quarters of the screen.", screen: "At least the whole screen (the first screen)." }), use: "Its least height.", default: "auto" },
      rows: { spec: { kind: "rows" }, use: "How many rows the places' row spans count on (or auto).", default: "auto" },
      gap: { spec: e(SPACE), use: "The gutter between columns and rows.", default: "m" },
      align: { spec: e(ALIGN), use: "Where places sit in their rows.", default: "start" },
    },
  },
  place: {
    tier: "molecule",
    doc: "One piece of a layout, put on its columns and rows. Words always sit above the pictures and shapes they overlap, keep at least 3 of the 12 columns, and at least 3 of a phone's 4 (else its whole width).",
    use: "Where a piece goes: its columns, rows, layer, turn and entrance.",
    holds: "any",
    min: 1,
    props: {
      col: { spec: { kind: "span" }, use: `Its columns, ${SPAN_USE}. Required.` },
      row: { spec: { kind: "span" }, use: `Its rows, ${SPAN_USE.replace("12 columns", "layout's rows")}; omit to flow.` },
      phone: { spec: { kind: "span" }, use: 'Its columns on a phone\'s 4 ("1/-1" for the whole width).', default: "1/-1" },
      z: { spec: { kind: "int", min: 0, max: 5 }, use: "Its layer for a deliberate overlap (words are always lifted above pictures and shapes).", default: 0 },
      rotate: { spec: e(ROTATE, { "-90": "Words set vertically, reading up.", "90": "Words set vertically, reading down." }), use: "A turn for the one deliberate break; turned pieces never widen the page, and stand straight on a phone.", default: 0 },
      nudge: { spec: e(NUDGE), use: "A small shift up or down off the grid (24, 48 or 96px).", default: "none" },
      align: { spec: e(ALIGN), use: "Where it sits in its rows.", default: "stretch" },
      justify: { spec: e(ALIGN), use: "Where it sits in its columns; anything but stretch sizes it to its content.", default: "stretch" },
      motion: {
        spec: e(PLACE_MOTION, { none: "It is simply there.", rise: "Rises in as it enters.", fade: "Fades in.", mask: "Uncovered from the bottom up.", scale: "Grows in slightly.", slide: "Slides in from the start side.", parallax: "Moves a little slower than the page.", sticky: "Holds in view while the rest of its section scrolls." }),
        use: "Its entrance or scroll behaviour: scroll-driven CSS that finishes within the entry, absent under reduced motion.",
        default: "none",
      },
    },
  },
  stack: {
    tier: "molecule",
    doc: "A vertical flow.",
    use: "Small things one under the other inside a place.",
    holds: "any",
    min: 1,
    props: { gap: { spec: e(SPACE), use: "The space between.", default: "m" }, align: { spec: e(ALIGN), use: "Their alignment across.", default: "start" } },
  },
  cluster: {
    tier: "molecule",
    doc: "A wrapping row.",
    use: "Tags, buttons or asks in a row that wraps.",
    holds: "any",
    min: 1,
    props: { gap: { spec: e(SPACE), use: "The space between.", default: "s" }, justify: { spec: e(["start", "center", "end", "between"]), use: "Their distribution along the row.", default: "start" } },
  },
  split: {
    tier: "molecule",
    doc: "Two parts side by side that stack on a phone.",
    use: "A small pairing inside a place: a figure beside its note.",
    holds: "any",
    min: 2,
    props: {
      ratio: { spec: { kind: "ratio" }, use: 'The parts\' widths, "5:7".', default: "1:1" },
      valign: { spec: e(["start", "center", "end"]), use: "Their vertical alignment.", default: "start" },
      phone: { spec: e(["stack", "stack-reverse"], { stack: "The first part on top.", "stack-reverse": "The second part on top." }), use: "How it recomposes on a phone.", default: "stack" },
      gap: { spec: e(SPACE), use: "The space between.", default: "m" },
    },
  },
  grid: {
    tier: "molecule",
    doc: "Even columns per breakpoint.",
    use: "A set of like things (a component used several times).",
    holds: "any",
    min: 1,
    props: {
      columns: { spec: { kind: "columns" }, use: 'Columns: a count, a fraction ("1:2"), or { phone, tablet, desktop }; one on a phone unless said.', default: 3 },
      gap: { spec: e(SPACE), use: "The gutter.", default: "m" },
      dense: { spec: { kind: "bool" }, use: "Fill holes with later items.", default: false },
    },
  },
  offset: {
    tier: "molecule",
    doc: "A broken-grid placement inside a grid.",
    use: "One item of a grid set off its line.",
    holds: "any",
    min: 1,
    props: {
      start: { spec: { kind: "int", min: 1, max: 12 }, use: "The grid line it starts on." },
      span: { spec: { kind: "int", min: 1, max: 12 }, use: "How many columns it spans.", default: 1 },
      shift: { spec: e(NUDGE), use: "A shift up or down.", default: "none" },
    },
  },
  frame: {
    tier: "molecule",
    doc: "A surface around content. Its words take the surface's own ink.",
    use: "A panel, a label, a ticket: content on a ground of its own.",
    holds: "any",
    min: 1,
    props: {
      pad: { spec: e(SPACE), use: "Its inner space.", default: "none" },
      surface: { spec: e(SURFACES, { none: "No ground.", surface: "The brand's surface.", accent: "The brand's accent block, with its ink.", ink: "The ink as ground, the page's ground as ink.", inverse: "As ink.", glass: "A frosted surface over what is behind." }), use: "Its ground.", default: "none" },
      radius: { spec: e(RADIUS), use: "Its corners, from the brand's radius tiers.", default: "none" },
      border: { spec: e(["none", "hairline"]), use: "A 1px edge.", default: "none" },
      height: { spec: e(HEIGHTS), use: "Its least height.", default: "auto" },
    },
  },
  layers: {
    tier: "molecule",
    doc: "Content over a picture or a scene, in depth order: the first child is the back. A scrim is added automatically under the words, and words always sit on top.",
    use: "Words over a full picture, a film or a scene: the cinematic first screen.",
    holds: "any",
    min: 1,
    props: { scrim: { spec: { kind: "bool" }, use: "Ask for the scrim even when no picture is behind (it is always added over a picture, film or scene).", default: false } },
  },
  bleed: {
    tier: "molecule",
    doc: "Escapes the section's margins to the full width.",
    use: "A picture or a band that runs edge to edge.",
    holds: "any",
    min: 1,
    props: {},
  },
  pin: {
    tier: "molecule",
    doc: "Held in view (sticky) while the rest of its layout scrolls past.",
    use: "A heading or picture held beside a scrolling list.",
    holds: "any",
    min: 1,
    props: { side: { spec: e(["start", "end"]), use: "Which side it holds on (for the writer; the place decides the columns).", default: "start" }, until: { spec: e(["section", "next"]), use: "How long it holds: to its section's end.", default: "section" } },
  },
  scroller: {
    tier: "molecule",
    doc: "A horizontal track the visitor swipes, scrolls or tabs through, with snap points. Focusable, and named for screen readers.",
    use: "A row of like things wider than the screen.",
    holds: "any",
    min: 1,
    props: {
      peek: { spec: e(["none", "s", "m"], { none: "Each item a full width.", s: "The next item peeks in (80%).", m: "More of the next item shows (66%)." }), use: "How much of the next item shows.", default: "s" },
      snap: { spec: e(["start", "center"]), use: "Where items settle.", default: "start" },
      label: { spec: { kind: "text", max: 80 }, use: "Its name for screen readers.", default: "More, scroll sideways" },
    },
  },
  marquee: {
    tier: "molecule",
    doc: "An endless row that pauses on hover, focus and its own pause button, and stands still under reduced motion.",
    use: "Names, words or marks running past: a band of energy, never the only place information lives.",
    holds: "any",
    min: 1,
    props: { speed: { spec: e(["slow", "medium"]), use: "40 or 70px a second.", default: "slow" } },
  },
  list: {
    tier: "molecule",
    doc: "A semantic list: each child an item.",
    use: "Entries in order: steps, readings, names.",
    holds: "any",
    min: 1,
    props: { marker: { spec: e(["number", "rule", "dot", "none"], { number: "An ordered list, numbered.", rule: "A hairline between items.", dot: "A dot before each.", none: "No marker." }), use: "How items are marked.", default: "rule" } },
  },
  disclosure: {
    tier: "molecule",
    doc: "A real <details>: the first child is the summary the visitor opens, the rest is what it shows.",
    use: "A question and its answer; detail the visitor asks for.",
    holds: "any",
    min: 2,
    props: { open: { spec: { kind: "bool" }, use: "Open at first.", default: false } },
  },
  reveal: {
    tier: "molecule",
    doc: "Its children enter in turn as the section scrolls in; every entrance finishes within the entry, and nothing is hidden without it.",
    use: "Several pieces that should arrive in sequence.",
    holds: "any",
    min: 1,
    props: { enter: { spec: e(["rise", "fade", "mask", "scale"]), use: "How each child enters.", default: "rise" }, stagger: { spec: e(["none", "s", "m"]), use: "The step between children.", default: "s" } },
  },
  nav: {
    tier: "molecule",
    doc: "The direction's own navigation: its action controls link #id to sections, the one in view is marked, and it replaces the page header. A fixed nav keeps its own space, so it never covers the hero.",
    use: "How people move on this brand's page: first after the hero or before it, the brand's mark first.",
    holds: "any",
    min: 1,
    props: {
      position: { spec: e(["top", "side", "floating", "inline"], { top: "A bar fixed across the top.", side: "A column fixed at the side on wide screens (a bar on smaller ones).", floating: "A pill fixed at the top corner (a bar on a phone).", inline: "In the flow, where it is written." }), use: "Where it sits.", default: "top" },
      style: { spec: e(["bar", "index", "pill", "rail", "numbers"], { bar: "Links in a row.", index: "Links in a column, like a contents page.", pill: "Links in a rounded capsule.", rail: "Small capitals with a dot each.", numbers: "Each link numbered 01, 02…" }), use: "How its links look.", default: "bar" },
      label: { spec: { kind: "text", max: 40 }, use: "Its name for screen readers.", default: "Sections" },
    },
  },
  tabs: {
    tier: "molecule",
    doc: "A real ARIA tabs pattern of panes: arrow keys, Home and End move between tabs. Without script every pane shows, in order.",
    use: "Comparing or choosing: plans, ages, recipes, the same thing seen three ways.",
    holds: "panes",
    min: 2,
    props: { style: { spec: e(["underline", "pill", "numbers"]), use: "How its tabs look.", default: "underline" }, label: { spec: { kind: "text", max: 60 }, use: "The tab list's name for screen readers." } },
  },
  pane: {
    tier: "molecule",
    doc: "One pane of tabs; its label is its tab.",
    use: "Inside tabs only.",
    holds: "any",
    min: 1,
    props: { label: { spec: { kind: "text", max: 40 }, use: "Its tab's words. Required." } },
  },
}

/** `use`: a brand component placed, its slots filled. */
export const USE_KIND: KindSpec = {
  tier: "molecule",
  doc: "A brand component (page.components), placed with every slot filled.",
  use: "Anything the brand repeats: define it once with slots, use it everywhere.",
  holds: "leaf",
  props: {
    component: { spec: { kind: "component" }, use: "The component's name in page.components." },
    with: { spec: { kind: "slots" }, use: "Every slot, filled with real words (or a media path for a media slot)." },
  },
}

export const KIND_NAMES = [...Object.keys(KINDS), "use"]
export const ATOMS = Object.keys(KINDS).filter((k) => KINDS[k].tier === "atom")
export const MOLECULES = Object.keys(KINDS).filter((k) => KINDS[k].tier === "molecule")

/** The section purposes with a meaning; any other short word is the writer's own name for a section. */
export const PURPOSES: Record<string, string> = {
  hero: "The first screen: its display is the page's h1.",
  nav: "Holds the direction's own nav; it takes no section padding.",
  proof: "What can be checked.",
  offer: "What can be bought or booked.",
  story: "The idea told in order.",
  process: "How it is done.",
  voices: "Other people's words.",
  act: "The visitor's way to start; the page's last section.",
  signature: "The moment only this brand has.",
  footer: "The direction's own footer; it replaces the page footer.",
}

/** The fields of a composed block and of a page component. */
export const COMPOSED_BLOCK = {
  doc: "A section composed from Feather's atoms and molecules (feather.compose/0): the writer's own layout, rendered on the brand's tokens with the floors kept.",
  use: "Any section a library block cannot say in this brand's own form: the hero, the signature moments, the brand's own navigation.",
}
export const FOUNDATION_BLOCK = {
  doc: "The brand foundation on a pilot sheet: the palette with roles, the type pair speaking the page's own headline, the brand's components shown with their real words, and its motion and navigation.",
  use: "The last section of a pilot sheet, so a direction is judged with its system beside it.",
}

/** The theme variables a drawing (art) may colour with, and what each maps to. */
export const ART_COLORS: Record<string, string> = {
  "--ink": "var(--text-primary)",
  "--accent": "var(--accent-strong)",
  "--primary": "var(--primary)",
  "--muted": "var(--text-secondary)",
  "--surface": "var(--card)",
  "--bg": "var(--background)",
}
