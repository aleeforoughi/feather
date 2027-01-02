// Feather theme engine.
// Turns brand tokens (feather-tokens/4, /3 or /2, or qooe-tokens/1 through migrateTokens) into the theme CSS every Feather
// component reads, plus the font imports the brand needs. Deterministic: no network, no dependencies, no Node
// built-ins, so it runs the same in Node (the feather-brand CLI) and in the browser (Storybook, the playground).
import { applyMindset, HOUSE_RESETS, INK_CHARTS, SHADES } from "./mindset.mjs"
import { migrateTokens, KNOWN_SCHEMAS, LATEST_SCHEMA, TOKEN_SCHEMA } from "./schema.mjs"
import { expressionTheme } from "./expression.mjs"
import { applyPersonality, checkLoudness, rangeTheme } from "./range.mjs"
import { FOUNDATION_FALLBACKS } from "./fallbacks.mjs"

/** The heading weights a brand may pick (section 2). */
export const HEADING_WEIGHTS = [400, 500, 600, 700]
/** How the very large titles are drawn: plain ink, or the brand's gradient in brushed metal (section 4a). */
export const DISPLAY_FINISHES = ["plain", "metal"]
/** The metal, top to bottom of a line: how much of the ink shows over the page. Its darkest band keeps 3:1 in both
 * modes, and it ends where it began, so a letter that hangs into the next line shows no seam. */
const METAL = { dark: [[0, 56], [16, 92], [34, 74], [56, 74], [80, 66], [100, 56]], light: [[0, 70], [18, 60], [40, 76], [60, 84], [82, 90], [100, 70]] }
/** The light on the metal: the first three colours of the brand's gradient, there and back, in a soft band on a layer three titles
 * wide. */
function metalLight(colors, vivid) {
  const [a, b = a, c = b] = colors
  const stops = [a, a, b, b, c, c, c, b, b, a, a]
  return `linear-gradient(105deg, transparent 38%, ${stops
    .map((hex, i) => {
      const at = 40 + (20 * i) / (stops.length - 1)
      const alpha = Math.round(86 * Math.exp(-10 * (6 * (at / 100 - 0.5)) ** 2))
      const [r, g, b] = [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16))
      const mean = (r + g + b) / 3
      const lit = [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, vivid ? v + (v - mean) * 0.58 : v))))
      return `rgb(${lit.join(" ")} / ${alpha}%) ${Math.round(at * 100) / 100}%`
    })
    .join(", ")}, transparent 62%)`
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

/** Fonts pre-installed with the foundation (works offline in the sandbox): variable unless listed below. */
export const FONTS = {
  Geist: "@fontsource-variable/geist",
  Inter: "@fontsource-variable/inter",
  Sora: "@fontsource-variable/sora",
  "Space Grotesk": "@fontsource-variable/space-grotesk",
  "DM Sans": "@fontsource-variable/dm-sans",
  "Plus Jakarta Sans": "@fontsource-variable/plus-jakarta-sans",
  Outfit: "@fontsource-variable/outfit",
  "Familjen Grotesk": "@fontsource-variable/familjen-grotesk",
  "Schibsted Grotesk": "@fontsource-variable/schibsted-grotesk",
  Fraunces: "@fontsource-variable/fraunces",
  Manrope: "@fontsource-variable/manrope",
  Nunito: "@fontsource-variable/nunito",
  "Playfair Display": "@fontsource-variable/playfair-display",
  "JetBrains Mono": "@fontsource-variable/jetbrains-mono",
  "Geist Mono": "@fontsource-variable/geist-mono",
  Figtree: "@fontsource-variable/figtree",
  Poppins: "@fontsource/poppins",
}

/** Fonts without a variable cut: the weights loaded (enough for body, UI and display). */
export const STATIC_FONT_WEIGHTS = { Poppins: [400, 500, 600, 700, 800] }

/** The CSS family name a font is registered under. */
export const fontFamilyName = (name) => (STATIC_FONT_WEIGHTS[name] ? name : `${name} Variable`)

/** The URL-safe file name of a font family: "Plus Jakarta Sans" → "plus-jakarta-sans". */
/** The generic family a font falls back to: monospace for the mono families, sans-serif otherwise. */
const fallback = (name) => (/\bMono\b/.test(name) ? "monospace" : "sans-serif")

export const fontSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-")

/** The Fontsource stylesheets a font needs. */
export const fontSources = (name) => (STATIC_FONT_WEIGHTS[name] ? STATIC_FONT_WEIGHTS[name].map((w) => `${FONTS[name]}/${w}.css`) : [FONTS[name]])

/**
 * The stylesheet a theme imports for a font: this package's own fonts/<slug>.css, which imports the Fontsource
 * package. Resolving through @aleeforoughi/feather-tokens means a product never installs the fonts itself.
 */
export const fontImports = (name) => [`@aleeforoughi/feather-tokens/fonts/${fontSlug(name)}.css`]

/** Historical /1–3 output is stable. The live foundation also guards legacy
 * themes so their sharp or pill presets cannot change control geometry. */
const LEGACY_RADIUS_TIERS = {
  sharp: { xs: "0px", control: "0px", card: "0px", dialog: "0px", step: "0px" },
  soft: { xs: "0.25rem", control: "0.5rem", card: "0.75rem", dialog: "1rem", step: "0.25rem" },
  rounded: { xs: "0.25rem", control: "0.5rem", card: "0.75rem", dialog: "1rem", step: "0.25rem" },
  pill: { xs: "0.25rem", control: "9999px", card: "0.75rem", dialog: "1rem", step: "0.25rem" },
}
/** The shape names remain valid on /4. The current scale follows the reader’s root font.
 * Shape presets live on the Feather root, independently of legacy schema names. */
export const RADIUS_TIERS = Object.fromEntries(Object.keys(LEGACY_RADIUS_TIERS).map(shape => [
  shape, { xs: "0.25rem", control: "0.5rem", card: "1.5rem", dialog: "1rem", step: "0.25rem" },
]))
/** The radius primitives (section 2): 0, 4 (small marks: badges, checkboxes, key caps), 8 (atoms), 12 (their container), 16 (a container of containers) and full. */
export const RADIUS_PRIMITIVES = { 0: "0px", 4: "0.25rem", 8: "0.5rem", 12: "0.75rem", 16: "1rem", full: "9999px" }
/** The card radius of each shape (the radius a surface gets): what `--radius` aliases. */
export const SHAPES = Object.fromEntries(Object.entries(RADIUS_TIERS).map(([shape, tiers]) => [shape, tiers.card]))

/**
 * Density (section 3). The brand's `density` axis keeps its schema names (compact, comfortable, spacious) and each maps
 * onto one semantic density. DENSITIES holds the variables each semantic density sets.
 */
export const DENSITY = { compact: "tight", comfortable: "default", spacious: "spacious" }
// Preserve the frozen /1–3 serialization. The current foundation maps even
// old themes onto the same perimeter utility via the unambiguous block token.
const LEGACY_DENSITIES = {
  tight: {
    "--control-height": "2.5rem",
    "--control-px": "1rem",
    "--control-py": "0.5rem",
    "--icon-slot": "1rem",
    "--pad-x": "1rem",
    "--pad-y": "0.5rem",
    "--card-pad": "1rem",
    "--dialog-pad": "1.5rem",
    "--gap": "0.5rem",
    "--group-gap": "1.5rem",
    "--inset-content-y": "1rem",
    "--inset-content-x": "1.5rem",
    "--inset-header-top": "1.5rem",
    "--inset-header-bottom": "0.5rem",
    "--inset-header-x": "1.5rem",
    "--inset-action-y": "1rem",
    "--inset-action-x": "1.5rem",
    "--inset-utility-y": "0.5rem",
    "--inset-utility-x": "1rem",
    "--inset-display": "1.5rem",
    "--gap-action": "0.5rem",
    "--gap-label": "0.5rem",
    "--gap-field": "1rem",
  },
  default: {
    "--control-height": "3rem",
    "--control-px": "1rem",
    "--control-py": "0.5rem",
    "--icon-slot": "1.5rem",
    "--pad-x": "1.5rem",
    "--pad-y": "1rem",
    "--card-pad": "1.5rem",
    "--dialog-pad": "2rem",
    "--gap": "1rem",
    "--group-gap": "2rem",
    "--inset-content-y": "1.5rem",
    "--inset-content-x": "2rem",
    "--inset-header-top": "1.5rem",
    "--inset-header-bottom": "1rem",
    "--inset-header-x": "2rem",
    "--inset-action-y": "1.5rem",
    "--inset-action-x": "2rem",
    "--inset-utility-y": "0.5rem",
    "--inset-utility-x": "1rem",
    "--inset-display": "2rem",
    "--gap-action": "0.5rem",
    "--gap-label": "0.5rem",
    "--gap-field": "1.5rem",
  },
  spacious: {
    "--control-height": "3.5rem",
    "--control-px": "1.5rem",
    "--control-py": "1rem",
    "--icon-slot": "1.5rem",
    "--pad-x": "2rem",
    "--pad-y": "1.5rem",
    "--card-pad": "2rem",
    "--dialog-pad": "2.5rem",
    "--gap": "1.5rem",
    "--group-gap": "2.5rem",
    "--inset-content-y": "2rem",
    "--inset-content-x": "2.5rem",
    "--inset-header-top": "2rem",
    "--inset-header-bottom": "1.5rem",
    "--inset-header-x": "2.5rem",
    "--inset-action-y": "2rem",
    "--inset-action-x": "2.5rem",
    "--inset-utility-y": "1rem",
    "--inset-utility-x": "1.5rem",
    "--inset-display": "3rem",
    "--gap-action": "1rem",
    "--gap-label": "0.5rem",
    "--gap-field": "2rem",
  },
}

// Every region has one perimeter. Keep both axis names for existing consumers.
export const DENSITIES = Object.fromEntries(Object.entries(LEGACY_DENSITIES).map(([name, d]) => {
  const inset = d["--inset-content-y"]
  return [name, {
    ...d,
    "--icon-slot": "1rem",
    "--control-px": d["--control-py"],
    "--pad-x": d["--pad-y"],
    "--inset-content-x": inset,
    "--inset-header-top": inset,
    "--inset-header-bottom": inset,
    "--inset-header-x": inset,
    "--inset-action-x": inset,
    "--inset-utility-x": d["--inset-utility-y"],
  }]
}))

/** Elevation levels 1 to 3 per brand axis (section 8). Level 0 is "none"; components use shadow-1, shadow-2, shadow-3. */
export const ELEVATION = {
  flat: { 1: "none", 2: "none", 3: "0 12px 32px rgb(0 0 0 / 0.12)" },
  soft: { 1: "0 1px 2px rgb(0 0 0 / 0.06)", 2: "0 4px 12px rgb(0 0 0 / 0.08)", 3: "0 12px 32px rgb(0 0 0 / 0.12)" },
  dramatic: { 1: "0 2px 4px rgb(0 0 0 / 0.18)", 2: "0 10px 24px -6px rgb(0 0 0 / 0.32)", 3: "0 20px 40px -10px rgb(0 0 0 / 0.4)" },
}
/** The Tailwind shadow scale, kept as aliases of the three levels (xs and sm are level 1, md level 2, lg and xl level 3). */
export const SHADOW_ALIASES = { xs: 1, sm: 1, md: 2, lg: 3, xl: 3 }

/** The six durations per motion axis, in milliseconds (section 10), and the one curve. */
export const DURATIONS = {
  calm: { micro: 100, fast: 140, base: 180, medium: 240, slow: 320, large: 420 },
  snappy: { micro: 80, fast: 100, base: 140, medium: 180, slow: 240, large: 320 },
}
export const MOTION = DURATIONS
/** What a brand may tune in its own motion (motionTuning), inside bounds that keep it quick, smooth and readable. */
export const MOTION_TUNING = { speed: [0.75, 1.5], press: [0.95, 1] }
/** Named curves. Each eases in and out of its movement: nothing starts or stops dead, and nothing overshoots. */
export const EASES = { standard: [0.4, 0, 0.2, 1], soft: [0.45, 0, 0.35, 1], crisp: [0.2, 0, 0, 1], glide: [0.16, 1, 0.3, 1] }

/** The brand's own durations, curve and press, from its motion axis and motionTuning. */
function tunedMotion(axis, tuning, problems) {
  const base = DURATIONS[axis] ?? DURATIONS.calm
  const plain = { durations: base, ease: EASE_STANDARD, press: 0.985 }
  if (tuning === undefined) return plain
  if (tuning === null || typeof tuning !== "object" || Array.isArray(tuning)) return problems.push("motionTuning must be an object with speed, ease or press"), plain
  for (const key of Object.keys(tuning)) if (!["speed", "ease", "press"].includes(key)) problems.push(`motionTuning.${key} is not a setting; use speed, ease or press`)
  const within = (key, fallback) => {
    const value = tuning[key]
    if (value === undefined) return fallback
    const [min, max] = MOTION_TUNING[key]
    if (typeof value === "number" && value >= min && value <= max) return value
    problems.push(`motionTuning.${key} must be a number from ${min} to ${max}`)
    return fallback
  }
  const speed = within("speed", 1)
  const press = within("press", 0.985)
  let points = EASES.standard
  if (typeof tuning.ease === "string" && Object.hasOwn(EASES, tuning.ease)) points = EASES[tuning.ease]
  else if (Array.isArray(tuning.ease) && tuning.ease.length === 4 && tuning.ease.every((n) => typeof n === "number" && n >= 0 && n <= 1) && !(tuning.ease[0] === tuning.ease[1] && tuning.ease[2] === tuning.ease[3])) points = tuning.ease
  else if (tuning.ease !== undefined) problems.push(`motionTuning.ease must be one of ${Object.keys(EASES).join(", ")}, or four numbers from 0 to 1 that are not a straight line`)
  return { durations: Object.fromEntries(Object.entries(base).map(([name, ms]) => [name, Math.round((ms * speed) / 10) * 10])), ease: `cubic-bezier(${points.join(", ")})`, press }
}
/**
 * How far each shipped font's capitals sit under the middle of its line, in em, from its own ascent, descent and cap
 * height (scripts/text-lift.mjs measures them and checks this table). Under 0.01em is nothing at any size a label has.
 */
export const TEXT_LIFT = { "Familjen Grotesk": 0.075, "Fraunces": 0.012, "Manrope": 0.023, "Nunito": -0.023, "Outfit": 0.032, "Playfair Display": 0.062, "Plus Jakarta Sans": 0.036, "Sora": -0.025 }
export const EASE_STANDARD = "cubic-bezier(0.4, 0, 0.2, 1)"

/** The contrast floors the engine derives colors to (section 5), against both `--background` and `--card`. */
export const CONTRAST_FLOORS = {
  textPrimary: 7,
  textSecondary: 4.5,
  textTertiary: 4.5,
  /** A meaningful icon. Icons share the text scale, so they meet the text floors; this is the minimum. */
  icon: 3,
  /** The border that identifies a control (inputs, selects, outline buttons). */
  borderPrimary: 3,
  /** Primary text on a tinted surface (hover, pressed, selected, a status tint). */
  onTint: 4.5,
  /** `--destructive` as text: on `--background`, `--card` and both destructive tints (rest and hover) laid on either. */
  destructive: 4.5,
}

/** WCAG 2.2 AAA (1.4.6): the floors under [data-contrast="AAA"], which a plan sets for low vision (composer rule 10).
 * Text reaches 7:1 on --background and --card; the destructive red also on both of its tints, and the primary as text
 * and under its own label. */
export const AAA_FLOORS = { text: 7 }

/** The destructive tints (section 5): the rest tint, and the strongest hover tint, stepping down to the weakest, that
 * keeps `--destructive` at its floor. */
export const DESTRUCTIVE_TINTS = { rest: 12, hover: { strongest: 20, weakest: 14 } }

function expand(hex) {
  const h = hex.toLowerCase()
  return h.length === 4 ? `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}` : h
}

function luminance(hex) {
  const v = expand(hex).slice(1)
  const c = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

/** WCAG contrast of two hex colors; null when either is not a plain hex (e.g. a color-mix). */
export function contrastRatio(a, b) {
  return typeof a === "string" && typeof b === "string" && HEX.test(a) && HEX.test(b) ? contrast(a, b) : null
}

const toLinear = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
const fromLinear = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)

function toOklab(hex) {
  const v = expand(hex).slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => toLinear(parseInt(v.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
  return `#${rgb.map((x) => Math.round(Math.min(1, Math.max(0, fromLinear(x))) * 255).toString(16).padStart(2, "0")).join("")}`
}

/** `pct`% of `a` mixed into `b` in oklab, as a hex color: the same mix CSS `color-mix(in oklab, a pct%, b)` makes. */
export function oklabMix(a, b, pct) {
  const [x, y] = [toOklab(a), toOklab(b)]
  return fromOklab(x.map((v, i) => (v * pct) / 100 + (y[i] * (100 - pct)) / 100))
}

/**
 * The lightest mix of `fg` into `base` (the smallest whole percentage of `fg`) that reaches `min` contrast against every
 * color in `against`. Returns { pct, hex }, or null when even `fg` itself cannot reach it.
 */
function lightestMix(fg, base, against, min) {
  for (let pct = 1; pct <= 100; pct++) {
    const hex = oklabMix(fg, base, pct)
    if (against.every((surface) => contrast(hex, surface) >= min)) return { pct, hex }
  }
  return null
}

/** Text color for a fill: whichever of the brand's text/background reads better, else black/white. */
function onColor(fill, text, background) {
  const candidates = [text, background, "#000000", "#ffffff"].filter(Boolean)
  return candidates.reduce((best, c) => (contrast(fill, c) > contrast(fill, best) ? c : best), candidates[0])
}

/**
 * Component tokens (Amplify-style third tier): per-component overrides applied to the component's
 * data-slot, so a brand can reshape one component without touching its code. Generated rules are
 * un-layered CSS, which wins over Tailwind's layered utilities. Only these properties are allowed.
 */
const COMPONENT_PROPS = {
  // A radius tier (xs, control, card, dialog) or one of the radius primitives (0, 4, 8, 12, 16, full): never a free value.
  radius: (v) => (["xs", "control", "card", "dialog"].includes(v) ? `border-radius: var(--radius-${v})` : String(v) in RADIUS_PRIMITIVES ? `border-radius: ${RADIUS_PRIMITIVES[v]}` : null),
  // Borders are 1px or none (docs/visual-system.md section 8).
  borderWidth: (v) => (v === "0px" || v === "1px" ? `border-width: ${v}` : null),
  shadow: (v) => (v === "none" ? "box-shadow: none" : [1, 2, 3].includes(Number(v)) ? `box-shadow: var(--elevation-${v})` : v in SHADOW_ALIASES ? `box-shadow: var(--elevation-${SHADOW_ALIASES[v]})` : null),
  fontWeight: (v) => (/^[1-9]00$/.test(String(v)) ? `font-weight: ${v}` : null),
  letterSpacing: (v) => (/^-?\d+(\.\d+)?em$/.test(v) ? `letter-spacing: ${v}` : null),
  textTransform: (v) => (["none", "uppercase", "lowercase", "capitalize"].includes(v) ? `text-transform: ${v}` : null),
  fontFamily: (v) => (v === "display" ? "font-family: var(--brand-font-display)" : v === "body" ? "font-family: var(--brand-font-body)" : null),
  paddingX: (v) => (Number.isFinite(v) && v % 2 === 0 && v >= 0 && v <= 16 ? `padding-inline: calc(var(--spacing) * ${v})` : null),
  height: (v) => (Number.isFinite(v) && v % 2 === 0 && v >= 4 && v <= 24 ? `height: calc(var(--spacing) * ${v})` : null),
  background: (v) => colorValue(v, "background"),
  foreground: (v) => colorValue(v, "color"),
  borderColor: (v) => colorValue(v, "border-color"),
}
/** The most stops a gradient primary may have. */
const FILL_STOPS = 16
const ROLES = { primary: "--primary", background: "--background", surface: "--card", text: "--text-primary", accent: "--accent", muted: "--muted", border: "--border-secondary", destructive: "--destructive" }
function colorValue(v, prop) {
  if (typeof v !== "string") return null
  if (ROLES[v]) return `${prop}: var(${ROLES[v]})`
  return HEX.test(v) ? `${prop}: ${expand(v)}` : null
}

function componentRules(components, problems, v4) {
  const rules = []
  // "slot" themes every variant of a component; "slot.variant" (e.g. "button.outline") themes one variant
  // and wins over the slot's own tokens (more specific selector, emitted after).
  const entries = Object.entries(components ?? {}).sort(([a], [b]) => Number(a.includes(".")) - Number(b.includes(".")))
  for (const [key, props] of entries) {
    const m = /^([a-z][a-z-]{1,40})(?:\.([a-z][a-z0-9-]{0,30}))?$/.exec(key)
    if (!m) {
      problems.push(`components.${key} is not a component slot name (use "slot" or "slot.variant")`)
      continue
    }
    const [, slot, variant] = m
    const decls = []
    for (const [prop, value] of Object.entries(props ?? {})) {
      const make = COMPONENT_PROPS[prop]
      const decl = make ? make(value) : null
      if (!decl) problems.push(`components.${key}.${prop} = ${JSON.stringify(value)} is not an allowed component token`)
      else if (v4 && prop === "radius" && ["button", "input", "textarea", "select-trigger"].includes(slot)) {
        decls.push("  border-radius: var(--radius-control);")
      } else decls.push(`  ${decl};`)
    }
    const selector = variant ? `[data-slot="${slot}"][data-variant="${variant}"]` : `[data-slot="${slot}"]`
    if (decls.length > 0) rules.push(`${selector} {\n${decls.join("\n")}\n}`)
  }
  return rules
}

export function buildTheme(input) {
  const migrated = migrateTokens(input)
  if (!migrated.ok) return { ok: false, problems: migrated.problems }
  const level = KNOWN_SCHEMAS.indexOf(migrated.from)
  // feather-tokens/3 adds open font objects, a mono slot, a voice face and the expression layer; /4 adds the range
  // layer (loudness, colour blocks, the media scrim, the motion personality). Older documents keep their rules.
  const v3 = level >= KNOWN_SCHEMAS.indexOf(TOKEN_SCHEMA)
  const v4 = level >= KNOWN_SCHEMAS.indexOf(LATEST_SCHEMA)
  const problems = []
  // A /4 personality fills pace, signature and overshoot where the brand left them out.
  // The Craxive Mindset first: its dials fill every axis the brand left out, and an older document has no dials.
  const minded = v4 ? applyMindset(migrated.tokens, problems) : { tokens: migrated.tokens, mindset: undefined }
  const persona = v4 ? applyPersonality(minded.tokens, problems) : { tokens: migrated.tokens, personality: undefined }
  const tokens = persona.tokens
  const c = tokens.colors ?? {}
  for (const role of ["primary", "background", "surface", "text"]) {
    if (typeof c[role] !== "string" || !HEX.test(c[role])) problems.push(`colors.${role} must be a hex color`)
  }
  for (const [role, value] of Object.entries(c)) {
    if (typeof value === "string" && !HEX.test(value)) problems.push(`colors.${role} must be a hex color, got ${value}`)
  }
  // Optional decorative gradients. Custom hex roles are already legal in the colour schema.
  // Keep these separate from foregrounds, controls and the contrast-tested semantic inks.
  const statusFills = {}
  const names = Object.keys(c).filter((key) => key.startsWith("q-status-"))
  const groups = new Set()
  for (const name of names) {
    const match = /^(q-status-[a-z]+(?:-[a-z]+)*)-[123]$/.exec(name)
    if (match) groups.add(match[1])
    else problems.push("Expected colors.q-status-<role>-1, -2 and -3")
  }
  for (const group of groups) {
    const stops = [1, 2, 3].map((n) => c[`${group}-${n}`])
    if (!stops.every((value) => typeof value === "string" && HEX.test(value))) {
      problems.push(`colors.${group} needs three hex colors (-1, -2 and -3)`)
      continue
    }
    const [a, b, d] = stops.map(expand)
    const key = `--${group}`
    statusFills[key] = `linear-gradient(${c.primaryFill?.angle ?? 90}deg, ${a} 0% 40%, ${b} 73%, ${d} 100%)`
    stops.forEach((stop, i) => { statusFills[`${key}-${i + 1}`] = expand(stop) })
  }
  const fill = c.primaryFill
  if (fill !== undefined) {
    const hexes = (list) => Array.isArray(list) && list.length >= 2 && list.length <= FILL_STOPS && list.every((stop) => typeof stop === "string" && HEX.test(stop))
    if (!hexes(fill?.stops)) problems.push(`colors.primaryFill.stops must be 2 to ${FILL_STOPS} hex colors`)
    if (fill?.ink !== undefined && !hexes(fill.ink)) problems.push(`colors.primaryFill.ink must be 2 to ${FILL_STOPS} hex colors`)
    if (fill?.angle !== undefined && !(Number.isFinite(fill.angle) && fill.angle >= 0 && fill.angle <= 360)) problems.push("colors.primaryFill.angle must be 0 to 360 degrees")
  }
  const fonts = tokens.typography?.fontFamily ?? {}
  const display = fonts.display ?? fonts.body
  const body = fonts.body ?? fonts.display
  for (const [slot, family] of [["display", display], ["body", body]]) {
    if (!family) problems.push(`typography.fontFamily.${slot} is required`)
    else if (v3 && typeof family === "object") continue
    else if (!FONTS[family]) problems.push(`typography.fontFamily.${slot} "${family}" is not in the foundation font set: ${Object.keys(FONTS).join(", ")}`)
  }
  if (!v3 && (fonts.mono !== undefined || tokens.typography?.voiceFace !== undefined)) problems.push(`typography.fontFamily.mono and typography.voiceFace need "schema": "${TOKEN_SCHEMA}"`)
  if (!v4) {
    const range = [["loudness", tokens.loudness], ["colors.blocks", c.blocks], ["colors.primaryFill", c.primaryFill], ["colors.mediaScrim", c.mediaScrim], ["colors.inkOnMedia", c.inkOnMedia], ["personality", tokens.personality], ["mindset", tokens.mindset], ["typography.strongWeight", tokens.typography?.strongWeight], ["typography.displayFinish", tokens.typography?.displayFinish]]
    for (const [field, value] of range) if (value !== undefined) problems.push(`${field} needs "schema": "${LATEST_SCHEMA}"`)
  }
  const headingWeight = tokens.typography?.headingWeight
  if (headingWeight !== undefined && !HEADING_WEIGHTS.includes(headingWeight)) {
    problems.push(`typography.headingWeight must be one of ${HEADING_WEIGHTS.join(", ")}`)
  }
  const strongWeight = tokens.typography?.strongWeight
  if (strongWeight !== undefined && !HEADING_WEIGHTS.includes(strongWeight)) {
    problems.push(`typography.strongWeight must be one of ${HEADING_WEIGHTS.join(", ")}`)
  }
  if (strongWeight !== undefined && headingWeight !== undefined) problems.push("typography.strongWeight sets every strong weight, headings included: remove typography.headingWeight")
  const displayFinish = tokens.typography?.displayFinish ?? "plain"
  if (!DISPLAY_FINISHES.includes(displayFinish)) problems.push(`typography.displayFinish must be one of ${DISPLAY_FINISHES.join(", ")}`)
  else if (displayFinish === "metal" && !c.primaryFill) problems.push('typography.displayFinish "metal" is lit by the brand\'s gradient: it needs colors.primaryFill')
  const shape = tokens.shape ?? "rounded"
  const density = tokens.density ?? "comfortable"
  const elevation = tokens.elevation ?? "soft"
  const pace = tokens.pace ?? "calm"
  // Product UI durations follow `motion`; a /3 brand may give only `pace`, and cinematic runs product UI calm.
  const motion = tokens.motion ?? (pace === "snappy" ? "snappy" : "calm")
  // The check reads the pace the brand wrote: a personality's pace never overrules an explicit motion.
  const writtenPace = migrated.tokens.pace
  if (v3 && tokens.motion !== undefined && writtenPace !== undefined && writtenPace !== "cinematic" && writtenPace !== tokens.motion) problems.push(`motion (${tokens.motion}) and pace (${writtenPace}) disagree; a feather-tokens/3 brand sets pace`)
  if (!RADIUS_TIERS[shape]) problems.push(`shape must be one of ${Object.keys(RADIUS_TIERS).join(", ")}`)
  if (!DENSITY[density]) problems.push(`density must be one of ${Object.keys(DENSITY).join(", ")}`)
  if (v4) checkLoudness(tokens, problems)
  if (!ELEVATION[elevation]) problems.push(`elevation must be one of ${Object.keys(ELEVATION).join(", ")}`)
  if (!DURATIONS[motion] && !(v4 && typeof motion === "object")) problems.push(`motion must be one of ${Object.keys(DURATIONS).join(", ")}`)
  const tuned = tunedMotion(typeof motion === "string" ? motion : "calm", tokens.motionTuning, problems)
  const dimensions = {}
  // An extension is always namespaced and numeric. Raw CSS and base token overrides are disallowed.
  if (tokens.dimensions !== undefined) {
    if (!v4 || !tokens.dimensions || Array.isArray(tokens.dimensions) || typeof tokens.dimensions !== "object") {
      problems.push("dimensions must be a feather-tokens/4 map")
    } else for (const [name, dim] of Object.entries(tokens.dimensions)) {
      const valid = (v) => Number.isFinite(v) && v >= 0 && v <= 4096
      if (!/^[a-z][a-z0-9]{0,14}-[a-z][a-z0-9-]{0,48}$/.test(name) || !dim || typeof dim !== "object") {
        problems.push("Invalid dimension name or type")
      } else if (["rem", "px", "ratio"].includes(dim.unit) && valid(dim.value)) {
        dimensions["--" + name] = dim.unit === "px" ? String(dim.value / 16) + "rem" : String(dim.value) + (dim.unit === "ratio" ? "" : dim.unit)
      } else if (dim.unit === "fluid" && valid(dim.min) && valid(dim.vw) && valid(dim.max) && dim.min <= dim.max) {
        dimensions["--" + name] = `clamp(${dim.min}rem, ${dim.vw}vw, ${dim.max}rem)`
      } else problems.push("Invalid dimension " + name)
    }
  }
  const rules = componentRules(tokens.components, problems, v4)
  if (problems.length > 0) return { ok: false, problems }
  const familyStack = (name) => (typeof name === "string" ? `"${fontFamilyName(name)}", ${fallback(name)}` : "sans-serif")

  const bg = expand(c.background)
  const text = expand(c.text)
  const surface = expand(c.surface)
  const primary = expand(c.primary)
  const accent = expand(c.accent ?? c.primary)
  // The gradient primary (section 5): the fill sits under --primary-foreground, the ink is a thin mark on the page.
  const primaryText = expand(c.primaryText ?? onColor(primary, text, bg))
  const gradient = (stops) => `linear-gradient(${fill.angle ?? 90}deg, ${stops.map(expand).join(", ")})`
  // Status colors: the brand's own when it names them, otherwise defaults tuned for a light or a dark background.
  const darkBg = luminance(bg) < 0.2
  // The default red is the reference themes' own (themes/feather*.json): it reads as text on both tints.
  const destructive = expand(c.destructive ?? (darkBg ? "#ff6b62" : "#b42318"))
  const status = (name, light, dark) => {
    const color = expand(c[name] ?? (darkBg ? dark : light))
    return [color, expand(c[`${name}Text`] ?? onColor(color, text, bg))]
  }
  const [success, successText] = status("success", "#2f9e5c", "#4cc27d")
  const [warning, warningText] = status("warning", "#e8a215", "#f0b84a")
  const [info, infoText] = status("info", "#2f78c4", "#5aa0e6")
  const mix = (a, b, pct) => `color-mix(in oklab, ${a} ${pct}%, ${b})`

  // ── Emphasis (section 5): derived from the brand's own colors, each checked against --card and --background. ──
  const on = [bg, surface]
  const worst = (color) => Math.min(...on.map((s) => contrast(color, s)))
  const ratio = (color) => `${worst(color).toFixed(2)}:1`
  const secondaryGiven = c.mutedForeground ? expand(c.mutedForeground) : null
  if (worst(text) < CONTRAST_FLOORS.textPrimary) problems.push(`colors.text reaches ${ratio(text)} on colors.background and colors.surface; --text-primary needs ${CONTRAST_FLOORS.textPrimary}:1`)
  if (secondaryGiven && worst(secondaryGiven) < CONTRAST_FLOORS.textSecondary) problems.push(`colors.mutedForeground reaches ${ratio(secondaryGiven)} on colors.background and colors.surface; --text-secondary needs ${CONTRAST_FLOORS.textSecondary}:1`)
  const lowest = (stops, against) => Math.min(...stops.flatMap((stop) => against.map((s) => contrast(expand(stop), s))))
  if (fill && lowest(fill.stops, [primaryText]) < CONTRAST_FLOORS.onTint) problems.push(`colors.primaryText reaches ${lowest(fill.stops, [primaryText]).toFixed(2)}:1 on colors.primaryFill; every stop needs ${CONTRAST_FLOORS.onTint}:1`)
  if (fill && lowest(fill.ink ?? fill.stops, on) < CONTRAST_FLOORS.borderPrimary) problems.push(`colors.primaryFill.ink reaches ${lowest(fill.ink ?? fill.stops, on).toFixed(2)}:1 on colors.background and colors.surface; a thin mark needs ${CONTRAST_FLOORS.borderPrimary}:1`)
  const tertiary = lightestMix(text, bg, on, CONTRAST_FLOORS.textTertiary)
  if (!tertiary) problems.push(`no mix of colors.text into colors.background reaches ${CONTRAST_FLOORS.textTertiary}:1 for --text-tertiary`)
  const borderPrimary = lightestMix(text, bg, on, CONTRAST_FLOORS.borderPrimary)
  if (!borderPrimary) problems.push(`no mix of colors.text into colors.background reaches ${CONTRAST_FLOORS.borderPrimary}:1 for --border-primary`)
  if (problems.length > 0) return { ok: false, problems }
  // Secondary sits between primary and tertiary: the brand's mutedForeground, or the mix halfway from the floor to full text.
  const halfway = oklabMix(text, bg, Math.ceil((tertiary.pct + 100) / 2))
  const textSecondary = secondaryGiven ?? (worst(halfway) >= CONTRAST_FLOORS.textSecondary ? halfway : tertiary.hex)
  const derived = { textPrimary: text, textSecondary, textTertiary: tertiary.hex, borderPrimary: borderPrimary.hex }

  // Text on every tint the system lays under it must stay readable.
  const tints = {
    "--surface-hover": 6,
    "--surface-pressed": 10,
  }
  const onTint = (name, tint) => {
    const r = contrast(text, tint)
    if (r < CONTRAST_FLOORS.onTint) problems.push(`${name} leaves --text-primary at ${r.toFixed(2)}:1; text on a tint needs ${CONTRAST_FLOORS.onTint}:1`)
  }
  for (const [name, pct] of Object.entries(tints)) onTint(name, oklabMix(text, surface, pct))
  onTint("--surface-selected", oklabMix(primary, surface, 12))
  for (const [name, color] of [["--destructive-muted", destructive], ["--success-muted", success], ["--warning-muted", warning], ["--info-muted", info]]) onTint(name, oklabMix(color, surface, 12))
  // Destructive text (a destructive button or badge) sits on --background, --card, and its tint laid on either.
  const destructiveWorst = (pct) => Math.min(...on.flatMap((s) => [contrast(destructive, s), contrast(destructive, oklabMix(destructive, s, pct))]))
  const { rest, hover } = DESTRUCTIVE_TINTS
  let hoverPct = null
  if (destructiveWorst(rest) < CONTRAST_FLOORS.destructive) {
    problems.push(`colors.destructive reaches ${destructiveWorst(rest).toFixed(2)}:1 on colors.background, colors.surface and --destructive-muted; --destructive needs ${CONTRAST_FLOORS.destructive}:1`)
  } else {
    for (let pct = hover.strongest; pct >= hover.weakest && hoverPct === null; pct--) if (destructiveWorst(pct) >= CONTRAST_FLOORS.destructive) hoverPct = pct
    if (hoverPct === null) problems.push(`colors.destructive reaches ${destructiveWorst(hover.weakest).toFixed(2)}:1 on a ${hover.weakest}% hover tint; --destructive needs ${CONTRAST_FLOORS.destructive}:1`)
    else onTint("--destructive-muted-hover", oklabMix(destructive, surface, hoverPct))
  }
  // ── AAA (composer rule 10): each color that misses 7:1 moves toward the brand's text, by the smallest whole
  // percentage that reaches it. Secondary and tertiary text become one level: legibility over hierarchy. ──
  const aaaFloor = AAA_FLOORS.text
  const towardText = (color, ok) => {
    for (let pct = 0; pct <= 100; pct++) {
      const mixed = pct === 0 ? color : oklabMix(text, color, pct)
      if (ok(mixed)) return mixed
    }
    return null
  }
  const aaaSecondary = lightestMix(text, bg, on, aaaFloor)
  const aaaDestructive = hoverPct === null ? null : towardText(destructive, (red) => Math.min(...on.flatMap((s) => [contrast(red, s), contrast(red, oklabMix(red, s, rest)), contrast(red, oklabMix(red, s, hoverPct))])) >= aaaFloor)
  const aaaPrimary = towardText(primary, (fill) => worst(fill) >= aaaFloor && contrast(fill, onColor(fill, text, bg)) >= aaaFloor)
  if (!aaaSecondary || !aaaDestructive || !aaaPrimary) problems.push(`no mix toward colors.text reaches ${aaaFloor}:1 for the AAA contrast block`)
  // ── Expression (feather-tokens/3, section 14): only for a document written as /3. ──
  const expression = v3
    ? expressionTheme(
        tokens,
        { fonts: { display, body, mono: fonts.mono, voice: tokens.typography?.voiceFace }, foundation: FONTS, familyName: fontFamilyName, generic: fallback, accent, primary, on, contrast, fallbacks: v4 ? FOUNDATION_FALLBACKS : undefined },
        problems
      )
    : null
  // ── Range (feather-tokens/4, section 14.5): only for a document written as /4. ──
  const range = v4
    ? rangeTheme(tokens, { colors: c, primary, primaryText: c.primaryText ? expand(c.primaryText) : null, accent, accentGiven: c.accent !== undefined, text, bg, contrast, mix: oklabMix, onColor, expand, isHex: (v) => typeof v === "string" && HEX.test(v) }, problems)
    : null
  if (problems.length > 0) return { ok: false, problems }

  const shadows = ELEVATION[elevation]
  const { durations } = tuned
  const tiers = (v4 ? RADIUS_TIERS : LEGACY_RADIUS_TIERS)[shape]
  const semanticDensity = DENSITY[density]
  const densityTable = v4 ? DENSITIES : LEGACY_DENSITIES
  const shades = Object.fromEntries(Object.entries(SHADES).map(([name, pct]) => [`--shade-${name}`, oklabMix(text, bg, pct)]))
  const vars = {
    ...dimensions,
    "--background": bg,
    "--foreground": "var(--text-primary)",
    "--card": surface,
    "--card-foreground": "var(--text-primary)",
    "--popover": surface,
    "--popover-foreground": "var(--text-primary)",
    "--primary": primary,
    "--primary-foreground": primaryText,
    ...(fill ? { "--primary-fill": gradient(fill.stops), "--primary-ink": gradient(fill.ink ?? fill.stops) } : {}),
    ...statusFills,
    "--secondary": mix(text, surface, 10),
    "--secondary-foreground": "var(--text-primary)",
    "--muted": mix(text, bg, 8),
    "--muted-foreground": "var(--text-secondary)",
    "--accent": mix(accent, bg, 18),
    "--accent-foreground": "var(--text-primary)",
    "--destructive": destructive,
    "--destructive-muted": mix("var(--destructive)", "var(--card)", rest),
    "--destructive-muted-hover": mix("var(--destructive)", "var(--card)", hoverPct),
    "--success": success,
    "--success-foreground": successText,
    "--success-muted": mix("var(--success)", "var(--card)", 12),
    "--warning": warning,
    "--warning-foreground": warningText,
    "--warning-muted": mix("var(--warning)", "var(--card)", 12),
    "--info": info,
    "--info-foreground": infoText,
    "--info-muted": mix("var(--info)", "var(--card)", 12),
    // Emphasis: text, icons and borders share one scale.
    "--text-primary": text,
    "--text-secondary": textSecondary,
    "--text-tertiary": tertiary.hex,
    "--text-disabled": mix(text, bg, 38),
    "--text-inverse": bg,
    "--border-primary": borderPrimary.hex,
    "--border-secondary": c.border ? expand(c.border) : mix(text, bg, 16),
    "--border-tertiary": mix(text, bg, 10),
    "--border-disabled": mix(text, bg, 8),
    "--border-inverse": mix(bg, text, 24),
    "--border": "var(--border-secondary)",
    "--input": "var(--border-primary)",
    // Surfaces (section 6).
    "--surface-base": "var(--background)",
    "--surface-subtle": mix(text, bg, 4),
    "--surface-raised": "var(--card)",
    "--surface-overlay": "var(--popover)",
    "--surface-hover": mix(text, "var(--card)", 6),
    "--surface-pressed": mix(text, "var(--card)", 10),
    "--surface-selected": mix(primary, "var(--card)", 12),
    "--surface-disabled": mix(text, "var(--card)", 6),
    "--surface-inverse": text,
    // The scrim behind a dialog or sheet: it dims the page without hiding it; a dark theme needs more to read.
    "--scrim": darkBg ? "rgb(0 0 0 / 0.5)" : "rgb(0 0 0 / 0.1)",
    // Focus: one ring, three variants.
    "--ring": primary,
    "--ring-danger": "var(--destructive)",
    "--ring-inverse": "var(--text-inverse)",
    "--chart-1": primary,
    "--chart-2": accent,
    "--chart-3": mix(primary, text, 55),
    "--chart-4": mix(accent, bg, 60),
    "--chart-5": mix(text, bg, 45),
    "--radius-xs": tiers.xs,
    "--radius-control": tiers.control,
    "--radius-card": tiers.card,
    "--radius-step": tiers.step,
    "--radius-dialog": tiers.dialog,
    "--radius": "var(--radius-card)",
    "--sidebar": surface,
    "--sidebar-foreground": "var(--text-primary)",
    "--sidebar-primary": primary,
    "--sidebar-primary-foreground": primaryText,
    "--sidebar-accent": mix(accent, surface, 18),
    "--sidebar-accent-foreground": "var(--text-primary)",
    "--sidebar-border": mix(text, surface, 16),
    "--sidebar-ring": primary,
    "--brand-font-body": familyStack(body),
    "--brand-font-display": familyStack(display),
    // The unit is fixed; density sets sizes and gaps through its own variables.
    "--spacing": "0.25rem",
    ...densityTable[semanticDensity],
    "--opacity-disabled": "0.5",
    // Levels 1 to 3 (components use shadow-1, shadow-2, shadow-3, which read these); the Tailwind scale aliases them.
    "--elevation-1": shadows[1],
    "--elevation-2": shadows[2],
    "--elevation-3": shadows[3],
    ...Object.fromEntries(Object.entries(SHADOW_ALIASES).map(([name, level]) => [`--shadow-${name}`, `var(--elevation-${level})`])),
    ...Object.fromEntries(Object.entries(durations).map(([name, ms]) => [`--duration-${name}`, `${ms}ms`])),
    "--ease-standard": tuned.ease,
    "--press-scale": String(tuned.press),
    "--text-lift": `${(typeof body === "string" ? TEXT_LIFT[body] : undefined) ?? 0}em`,
    "--motion-duration": "var(--duration-base)",
    "--motion-ease": "var(--ease-standard)",
    ...(headingWeight !== undefined ? { "--heading-weight": String(headingWeight) } : {}),
    ...(expression?.vars ?? {}),
    ...(range?.vars ?? {}),
    // Every shade from the page to the ink, and, for a brand of pure ink, five charts told apart by lightness alone.
    ...(v4 ? shades : {}),
    ...(v4 && primary === text && accent === text ? Object.fromEntries(INK_CHARTS.map((pct, i) => [`--chart-${i + 1}`, oklabMix(text, bg, pct)])) : {}),
    // One weight for everything strong: titles, headings, buttons, labels and Tailwind's medium, semibold and bold.
    ...(strongWeight !== undefined ? { "--strong-weight": String(strongWeight), "--heading-weight": "var(--strong-weight)", "--display-weight": "var(--strong-weight)", "--label-weight": "var(--strong-weight)" } : {}),
    ...(displayFinish === "metal" && fill
      ? {
          "--display-metal": `linear-gradient(${METAL[darkBg ? "dark" : "light"].map(([at, ink]) => `${mix(text, bg, ink)} ${at}%`).join(", ")})`,
          "--display-metal-light": metalLight((fill.ink ?? fill.stops).map(expand), darkBg),
          // Both edges catch the light on any page, never a dark line; on a dark page a shadow lies under them.
          "--display-metal-side": darkBg ? mix(text, expand(fill.stops[0]), 55) : mix(expand(fill.stops[0]), bg, 45),
          "--display-metal-fill": "transparent",
          "--display-metal-tail": "0.2em",
          "--display-metal-depth": darkBg
            ? `drop-shadow(0 -0.01em 0 var(--foreground)) drop-shadow(0 0.012em 0 var(--display-metal-side)) drop-shadow(0 0.02em 0.01em ${mix(expand(fill.stops[0]), bg, 30)})`
            : `drop-shadow(0 -0.014em 0 var(--background)) drop-shadow(0 0.016em 0 var(--display-metal-side)) drop-shadow(0 0.03em 0.035em ${mix(text, "transparent", 18)})`,
        }
      : {}),
  }
  // The AAA block redeclares every variable it changes, and every variable that refers to one of them: a custom
  // property is resolved where it is declared, so an alias set on :root would keep the AA value in the subtree.
  // On a gradient the words sit on its stops, not on the solid primary.
  const primaryFg = fill ? (lowest(fill.stops, [primaryText]) >= aaaFloor ? primaryText : onColor(expand(fill.stops[0]), text, bg)) : c.primaryText && contrast(primary, expand(c.primaryText)) >= aaaFloor && aaaPrimary === primary ? expand(c.primaryText) : onColor(aaaPrimary, text, bg)
  const aaaChanged = Object.fromEntries(
    Object.entries({ "--text-secondary": aaaSecondary.hex, "--text-tertiary": aaaSecondary.hex, "--destructive": aaaDestructive, "--primary": aaaPrimary, "--primary-foreground": primaryFg }).filter(([k, v]) => vars[k] !== v)
  )
  const aaaVars = { ...aaaChanged }
  for (let grew = true; grew; ) {
    grew = false
    for (const [k, v] of Object.entries(vars)) {
      if (k in aaaVars || !Object.keys(aaaVars).some((changed) => String(v).includes(`var(${changed})`))) continue
      aaaVars[k] = v
      grew = true
    }
  }
  const aaaBlock = Object.keys(aaaChanged).length === 0 ? "" : `\n/* Contrast: a plan that asks for AAA (low vision) sets data-contrast="AAA" on its root. */\n[data-contrast="AAA"],\n:root:root[data-contrast="AAA"] {\n${Object.entries(aaaVars).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}\n`
  const densityBlocks = Object.entries(densityTable)
    .map(([name, set]) => `[data-density="${name}"],\n:root:root[data-density="${name}"] {\n${Object.entries(set).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}`)
    .join("\n\n")
  const css = `/* Generated by feather-brand (@aleeforoughi/feather-tokens) from the brand tokens — do not edit by hand. */\n:root:root {\n${Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n  color-scheme: ${darkBg ? "dark" : "light"};\n}\n\n/* Density: any element with data-density overrides the density variables for its subtree. */\n${densityBlocks}\n${aaaBlock}${(headingWeight ?? strongWeight) !== undefined ? `\n/* Heading weight (typography.${strongWeight !== undefined ? "strongWeight" : "headingWeight"}) — component tokens below may still override one component. */\n.font-heading {\n  font-weight: ${strongWeight !== undefined ? "var(--strong-weight)" : headingWeight};\n}\n` : ""}${rules.length > 0 ? `\n/* Component tokens */\n${rules.join("\n\n")}\n` : ""}`
  // The default theme has a gradient, glass, metal and one weight. What this brand did not write goes back to plain, in
  // a block of its own, so an older document's theme above it stays byte for byte.
  const resets = Object.entries({ ...HOUSE_RESETS, ...shades }).filter(([name]) => !(name in vars))
  const resetBlock = resets.length === 0 ? "" : `\n/* Plain where the default theme is not: this brand did not ask for these. */\n:root:root {\n${resets.map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}\n`
  const named = [display, body, fonts.mono, tokens.typography?.voiceFace].filter((f) => typeof f === "string")
  const imports = [...new Set(named.flatMap(fontImports))].map((pkg) => `@import "${pkg}";`).join("\n")
  const faces = expression?.faces.length ? `\n/* Open fonts (self-hosted WOFF2), each with a metric-matched fallback so the swap does not shift the layout. */\n${expression.faces.join("\n")}\n` : ""
  const label = (f) => (typeof f === "string" ? f : f.family)
  return {
    ok: true,
    // Normalize legacy length inputs at the boundary of the current schema.
    // Frozen /1–3 documents must still round-trip exactly.
    css: v4 ? (css + resetBlock).replace(/(?<![\w.])(-?(?:\d*\.)?\d+)px\b/g, (_, value) => String(Number(value) / 16) + "rem") : css + resetBlock,
    fonts: `/* Generated by feather-brand (@aleeforoughi/feather-tokens) — brand fonts. */\n${imports}\n${faces}`,
    derived,
    preload: expression?.preload ?? [],
    summary: { shape, density, elevation, motion, display: label(display), body: label(body), ...(expression ? expression.summary : {}), ...(range ? range.summary : {}), ...(persona.personality ? { personality: persona.personality } : {}), ...(minded.mindset ? { mindset: minded.mindset } : {}) },
  }
}
