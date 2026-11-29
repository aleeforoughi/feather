// feather-page manifest: everything a page can be composed from, generated from the tables the validator reads, so it
// is never out of date: every block, variant, knob, edge, atom, molecule, prop, enum, token and face, each with one
// "use when" line. A writer (a person or a program) reads it instead of the source.
import { FONT_FACES } from "@aleeforoughi/feather-tokens"
import { BLOCK_RANGE, BLOCKS, EDGES, KNOB_FIELDS, PAGE_KNOBS, PAGE_SCHEMA, PAGE_SCHEMAS, ROUTE_VARIANTS, SCENE_KINDS as BLOCK_SCENE_KINDS, type FieldSpec } from "../core/spec"
import { COMPOSE_BLOCKS } from "./blocks"
import { COMPOSE_SCHEMA, KINDS, LIMITS, PURPOSES, ROLE_MAX, SPACE, SPACE_STEPS, USE_KIND, type PropSpec } from "./spec"

/** When to pick each library block's variant. */
export const VARIANT_USE: Record<string, Record<string, string>> = {
  hero: {
    stacked: "The default: the title, the lede, the starters, then the picture.",
    "giant-type": "The words are the image: a short title set as large as the screen allows.",
    split: "A picture as strong as the words, side by side.",
    film: "Motion footage behind the title (a looping film with its poster).",
    product: "One object to show, centred under the title.",
    index: "A contents page: the title over links to the page's sections.",
    interactive: "A living scene (feather-scene) behind the title; needs loudness 3.",
  },
  statement: { plain: "One idea, set large.", centred: "One idea at the page's centre line.", offset: "One idea set off-axis.", marquee: "One line running past.", fill: "Words that fill in as they are read.", swap: "One phrase with words that change in turn (words)." },
  work: { grid: "Pieces of work as a grid of pictures.", "hover-list": "A list of names; the picture shows on hover.", stack: "Pictures stacked as the page scrolls.", rail: "A sideways rail of pieces." },
  case: { editorial: "One piece told: words beside its picture and facts.", scale: "The picture grows to fill the screen as it scrolls." },
  numbers: { counter: "Figures counted in.", plain: "Figures set still.", lead: "One figure led large, the rest beside it." },
  timeline: { list: "Moments down the page.", horizontal: "Moments along a line." },
  process: { list: "Steps in order.", pinned: "A step held in view as each is read.", rows: "Steps as full-width rows." },
  logos: { grid: "Names and marks as a grid.", marquee: "Names and marks running past." },
  quote: { large: "One quote, large.", rail: "Several quotes to swipe through (items).", pull: "A quote pulled into the margin." },
  offer: { cards: "What can be bought, as cards.", table: "What can be bought, compared in a table." },
  faq: { list: "Questions that open to their answers." },
  contact: { plain: "The one way to reach the real person." },
}

/** When to set each knob's value. */
export const KNOB_USE: Record<string, Record<string, string>> = {
  tone: { base: "The page's ground.", subtle: "A quieter ground.", raised: "The card ground.", inverse: "Ink and ground swapped.", "block-1": "The brand's first colour block (primary).", "block-2": "Its second (accent).", "block-3": "Its third (a light tint).", "block-4": "Its fourth (ink)." },
  space: { s: "Tight vertical rhythm.", m: "The default.", l: "Generous.", xl: "A pause on the page." },
  scale: { s: "A small title.", m: "A medium title.", l: "A large title (the default).", xl: "The largest title." },
  crop: { none: "Media inside the grid, rounded.", edge: "Media runs off one side.", bleed: "Media edge to edge." },
  align: { start: "On the grid's start.", center: "Centred.", offset: "Set off-axis, from column 4.", split: "The title beside the content." },
  enter: { none: "It is simply there.", fade: "Fades in.", rise: "The house reveal.", mask: "Title uncovered (kinetic, loudness 2).", skew: "Title skews in (kinetic).", oval: "Title through an oval (kinetic).", blink: "Title blinks on (kinetic).", scramble: "Title letters settle (kinetic)." },
  direction: { up: "A reveal travelling up.", down: "Travelling down.", left: "A marquee running left.", right: "Running right." },
  stagger: { none: "All at once.", tight: "Close together.", default: "The house step.", loose: "Spread out." },
  pattern: { reveal: "Rises in.", parallax: "Moves slower than the page (loudness 2).", stack: "Cards stack as it scrolls.", horizontal: "Scrolls sideways while pinned.", scale: "Grows while pinned.", pin: "Held while its steps change." },
  loudness: { "0": "Quiet: nothing moves.", "1": "Composed: reveals.", "2": "Expressive: kinetic type and scroll moves.", "3": "Spectacle: scenes." },
}

/** The brand tokens a brand file sets, and when to set each. */
export const TOKEN_USE: Record<string, { use: string; values?: Record<string, string> }> = {
  name: { use: "The brand's name (the foundation sheet shows it)." },
  colors: { use: "The palette by role: primary, background, surface, text, accent, border, destructive (and primaryText). Every pair is held to its contrast floor." },
  typography: { use: "The faces (fontFamily.display, .body, .mono from the fonts below), headingWeight, the display steps (display.xl|l|m with size, leading, tracking) and features." },
  shape: { use: "Corner radius tiers.", values: { sharp: "Square corners.", soft: "Small radii.", rounded: "Card radii.", pill: "Controls fully rounded." } },
  density: { use: "Control heights and paddings.", values: { compact: "Dense product UI.", comfortable: "The default.", spacious: "Generous, for a quiet brand." } },
  elevation: { use: "Shadows.", values: { flat: "None.", soft: "Gentle.", dramatic: "Deep." } },
  motion: { use: "Product UI transitions.", values: { calm: "Slower, eased.", snappy: "Quick." } },
  pace: { use: "Website motion's tempo.", values: { calm: "Slow reveals.", snappy: "Quick reveals.", cinematic: "Long, filmic." } },
  signature: { use: "The brand's signature curve (a named ease)." },
  contrast: { use: "How hard the inks are.", values: { quiet: "Soft secondary inks.", bold: "Strong inks." } },
  surface: { use: "The material of the ground.", values: { flat: "Plain.", paper: "Paper grain.", glass: "Frosted overlays.", film: "Film grain." } },
  grain: { use: "Grain strength, 0 to 1." },
  focus: { use: "The focus ring's colour.", values: { accent: "The accent.", primary: "The primary." } },
  loudness: { use: "How loud the brand's website patterns may get.", values: { "0": "Quiet.", "1": "Composed.", "2": "Expressive.", "3": "Spectacle (scenes run)." } },
  personality: { use: "Sets pace and signature together.", values: { calm: "Calm and slow.", precise: "Exact and quick.", playful: "Bouncy (overshoot on).", cinematic: "Filmic." } },
}

const fieldType = (f: FieldSpec & { required?: boolean }): Record<string, unknown> => {
  const out: Record<string, unknown> = { type: f.kind, ...(f.required ? { required: true } : {}) }
  if (f.kind === "text" && f.max) out.max = f.max
  if (f.kind === "number") Object.assign(out, { min: f.min, max: f.max, integer: f.integer })
  if (f.kind === "enum") out.values = f.values
  if (f.kind === "list" || f.kind === "refs") Object.assign(out, { min: f.min, max: f.max, of: Object.fromEntries(Object.entries(f.of).map(([k, v]) => [k, fieldType(v)])) })
  if (f.kind === "object") out.of = Object.fromEntries(Object.entries(f.of).map(([k, v]) => [k, fieldType(v)]))
  return out
}

const propType = (p: PropSpec): Record<string, unknown> => {
  switch (p.kind) {
    case "enum":
      return { type: "enum", values: p.values, ...(p.use && Object.keys(p.use).length ? { valueUse: p.use } : {}) }
    case "text":
      return { type: "text", ...(p.max ? { max: p.max } : {}) }
    case "int":
      return { type: "int", min: p.min, max: p.max }
    default:
      return { type: p.kind }
  }
}

export interface Manifest {
  schema: "feather.manifest/0"
  page: Record<string, unknown>
  blocks: Record<string, unknown>
  knobs: Record<string, unknown>
  edges: Record<string, unknown>
  compose: Record<string, unknown>
  tokens: Record<string, unknown>
  fonts: Record<string, unknown>
}

/** The manifest, as data. */
export function manifest(): Manifest {
  const enumUse = (values: readonly (string | number)[], use: Record<string, string>) => Object.fromEntries(values.map((v) => [String(v), use[String(v)] ?? ""]))
  const blocks: Record<string, unknown> = {}
  for (const [name, spec] of Object.entries(BLOCKS)) {
    const range = BLOCK_RANGE[name]
    blocks[name] = {
      doc: spec.doc,
      use: spec.doc,
      fields: Object.fromEntries(Object.entries({ ...spec.fields, ...range.fields }).map(([k, v]) => [k, fieldType(v)])),
      variants: range.variants ? enumUse(range.variants, VARIANT_USE[name] ?? {}) : "free text: the brand's own signature renderer",
      aligns: range.aligns,
      scroll: range.scroll,
      ...(range.needsMedia ? { needsMedia: range.needsMedia } : {}),
      ...(["hero", "case", "signature"].includes(name) ? { scene: BLOCK_SCENE_KINDS } : {}),
    }
  }
  for (const [name, spec] of Object.entries(COMPOSE_BLOCKS)) {
    blocks[name] = { doc: spec.doc, use: spec.use, fields: { ...(name === "composed" ? { tree: { type: "node", required: true } } : {}), ...Object.fromEntries(Object.entries(spec.fields).map(([k, v]) => [k, fieldType(v)])) }, schema: COMPOSE_SCHEMA }
  }
  const knobs = Object.fromEntries(
    Object.entries({ ...KNOB_FIELDS }).map(([k, v]) => [k, { ...fieldType(v), ...(KNOB_USE[k] ? { use: KNOB_USE[k] } : {}), ...(v.kind === "object" ? { of: Object.fromEntries(Object.entries(v.of).map(([kk, vv]) => [kk, { ...fieldType(vv), ...(KNOB_USE[kk] ? { use: KNOB_USE[kk] } : {}) }])) } : {}) }]),
  )
  const kinds: Record<string, unknown> = {}
  for (const [name, k] of [...Object.entries(KINDS), ["use", USE_KIND] as const]) {
    kinds[name] = {
      tier: k.tier,
      doc: k.doc,
      use: k.use,
      holds: k.holds,
      ...(k.min ? { min: k.min } : {}),
      props: Object.fromEntries(Object.entries(k.props).map(([p, spec]) => [p, { ...propType(spec.spec), use: spec.use, ...(spec.default !== undefined ? { default: spec.default } : {}) }])),
    }
  }
  return {
    schema: "feather.manifest/0",
    page: {
      schema: PAGE_SCHEMA,
      schemas: PAGE_SCHEMAS,
      use: "A website as data: brand, sections (library blocks and composed sections), the Living Page and the edges.",
      fields: {
        brand: { type: "path | tokens", use: "The brand's feather-tokens file, or the tokens inline; restyles everything." },
        sections: { type: "list", max: 40, use: "The page, top to bottom: library blocks, composed sections, and (on a pilot sheet) one foundation." },
        components: { type: "object", max: LIMITS.components, use: "The brand's own components (feather.compose/0): defined once with slots, used in composed trees." },
        assets: { type: "object", use: "The page's named pictures and films, referenced from composed trees as {name} (src, alt, poster, film)." },
        scenes: { type: "object", use: "Prepared answers of the Living Page, each a route of its own." },
        living: { type: "object", use: "The Living Page: the conversation that grows the page in place." },
        speaker: { type: "object", use: "Who says I or we (required with living)." },
        transition: { type: "enum", values: ROUTE_VARIANTS, use: "How a route arrives." },
        ...Object.fromEntries(Object.entries(PAGE_KNOBS).map(([k, v]) => [k, { ...fieldType(v), use: k === "loudness" ? "The page's loudness: a ceiling every block inherits." : k === "cursor" ? "The pointer: native, or a follower that labels what it is over." : "Defaults a block takes when it sets none." }])),
      },
    },
    blocks,
    knobs,
    edges: Object.fromEntries(Object.entries(EDGES).map(([k, v]) => [k, { doc: v.doc, use: v.doc, fields: Object.fromEntries(Object.entries(v.fields).map(([f, s]) => [f, fieldType(s)])) }])),
    compose: {
      schema: COMPOSE_SCHEMA,
      use: "A section written as a tree of atoms and molecules: { kind, ...props, children }. Every value is a token or a listed word.",
      limits: { ...LIMITS, use: "Depth of a tree, nodes a section, components a page, slots a component." },
      space: { values: SPACE, px: Object.fromEntries(SPACE.map((s) => [s, SPACE_STEPS[s] * 4])), use: "The gap and padding tokens." },
      roles: { max: ROLE_MAX, use: "Text roles and the characters each reads best within." },
      purposes: { ...PURPOSES, other: "Any other short word is the writer's own name for a section." },
      kinds,
    },
    tokens: { schema: "feather-tokens/4", fields: TOKEN_USE },
    fonts: FONT_FACES as unknown as Record<string, unknown>,
  }
}

/** The manifest as plain text: one line per thing. */
export function manifestText(m: Manifest = manifest()): string {
  const lines: string[] = [`Feather manifest (${m.page.schema}, ${(m.compose as { schema: string }).schema})`, "", "BLOCKS"]
  for (const [name, b] of Object.entries(m.blocks) as [string, { use: string; variants?: unknown }][]) {
    lines.push(`  ${name}: ${b.use}`)
    if (b.variants && typeof b.variants === "object") for (const [v, u] of Object.entries(b.variants as Record<string, string>)) lines.push(`    variant ${v}: ${u}`)
  }
  lines.push("", "COMPOSE KINDS")
  for (const [name, k] of Object.entries((m.compose as { kinds: Record<string, { tier: string; use: string; props: Record<string, { type: string; values?: unknown[]; use: string; valueUse?: Record<string, string> }> }> }).kinds)) {
    lines.push(`  ${name} (${k.tier}): ${k.use}`)
    for (const [p, s] of Object.entries(k.props)) {
      lines.push(`    ${p}${s.values ? ` = ${s.values.join(" | ")}` : ` (${s.type})`}: ${s.use}`)
      for (const [v, u] of Object.entries(s.valueUse ?? {})) if (u) lines.push(`      ${v}: ${u}`)
    }
  }
  lines.push("", "FONTS")
  for (const [name, f] of Object.entries(m.fonts) as [string, { category: string; use: string }][]) lines.push(`  ${name} (${f.category}): ${f.use}`)
  return lines.join("\n")
}
