// The Craxive Mindset, Feather's core (docs/mindset.md). mindset/craxive-mindset.json is the source; this module turns a
// theme's dials into the axes the engine already has. A theme names the brand it comes from and inherits every dial, so
// one change there reaches every theme and branch below it. What a theme writes itself always wins over a dial.
// Deterministic, browser-safe, no dependencies.
import { MINDSET_DATA } from "./mindset-data.mjs"

const { dials: DIALS, scale, movement, rules, brands } = MINDSET_DATA
export const MINDSET_VERSION = MINDSET_DATA.version
/** The brands a theme can come from. */
export const MINDSET_BRANDS = Object.keys(brands)
/** The brand every theme without its own mindset inherits. */
export const MINDSET_DEFAULT = "feather"

const GROUPS = ["signature", "core", "flex"]
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v)
const flat = (b) => ({ ...b.flex, ...b.core, ...b.signature })
const groupOf = (b, dial) => GROUPS.find((g) => dial in b[g])

/** Each combination rule of the Mindset, checked on a full set of dials. Returns the sentences that explain a break. */
export function checkCombinations(dials) {
  const broken = []
  const holds = (limits) => Object.entries(limits).every(([dial, { min = -Infinity, max = Infinity }]) => dials[dial] >= min && dials[dial] <= max)
  const values = Object.values(dials)
  for (const rule of rules) {
    let ok
    if ("dialsAtOrAbove" in rule.if) ok = values.filter((v) => v >= rule.if.dialsAtOrAbove).length <= rule.then.maxCount
    else if ("eachDialAtOrAbove" in rule.if) ok = !values.some((v) => v >= rule.if.eachDialAtOrAbove) || values.some((v) => v <= rule.then.pairWithAnotherDialAtOrBelow)
    else ok = !holds(rule.if) || holds(rule.then)
    if (!ok) broken.push(`${rule.id}: ${rule.why}`)
  }
  return broken
}

/**
 * A theme's `mindset` (feather-tokens/4): `{ from }` inherits a brand and may move its dials within the allowed movement;
 * without `from` the theme is its own brand and names exactly three signature dials. Dials it leaves out are Feather's.
 * Returns { from, dials } and pushes problems.
 */
export function resolveMindset(input, problems) {
  if (input === undefined) return { from: MINDSET_DEFAULT, dials: flat(brands[MINDSET_DEFAULT]) }
  if (!isObject(input)) return problems.push("mindset must be an object with from, signature, core or flex"), null
  const before = problems.length
  for (const key of Object.keys(input)) if (key !== "from" && !GROUPS.includes(key)) problems.push(`mindset.${key} is not a setting; use from, ${GROUPS.join(", ")}`)
  if (input.from !== undefined && !Object.hasOwn(brands, String(input.from))) problems.push(`mindset.from must be one of ${MINDSET_BRANDS.join(", ")}`)
  const written = {}
  for (const group of GROUPS) {
    const set = input[group]
    if (set === undefined) continue
    if (!isObject(set)) { problems.push(`mindset.${group} must be an object of dials`); continue }
    for (const [dial, value] of Object.entries(set)) {
      if (!DIALS.includes(dial)) problems.push(`mindset.${group}.${dial} is not a dial (${DIALS.join(", ")})`)
      else if (dial in written) problems.push(`mindset.${dial} is written twice; a dial has one place`)
      else if (!Number.isInteger(value) || value < scale.min || value > scale.max) problems.push(`mindset.${group}.${dial} must be a whole number from ${scale.min} to ${scale.max}`)
      else written[dial] = value
    }
  }
  if (problems.length > before) return null
  const base = brands[input.from ?? MINDSET_DEFAULT]
  if (input.from !== undefined) {
    for (const [dial, value] of Object.entries(written)) {
      const group = groupOf(base, dial)
      const home = base[group][dial]
      if (Math.abs(value - home) > movement[group]) problems.push(`mindset.${dial} moves ${home} to ${value}: a theme from ${input.from} may move a ${group} dial by ${movement[group]} at most`)
    }
  } else if (Object.keys(input.signature ?? {}).length !== 3) problems.push("mindset.signature must name exactly three dials: they are how people recognise the brand")
  const dials = { ...flat(base), ...written }
  for (const why of checkCombinations(dials)) problems.push(`mindset breaks ${why}`)
  return problems.length > before ? null : { from: input.from ?? "own", dials }
}

const step = (value, ...stops) => stops.find(([max]) => value <= max)[1]

/** The axes a full set of dials stands for. One table: change it here and every theme follows. */
export function axesOf(d) {
  return {
    shape: step(d.corners, [2, "sharp"], [7, "rounded"], [10, "pill"]),
    density: step(d.density, [3, "spacious"], [6, "comfortable"], [10, "compact"]),
    elevation: step(d.depth, [2, "flat"], [8, "soft"], [10, "dramatic"]),
    loudness: step(d.energy, [1, 0], [4, 1], [7, 2], [10, 3]),
    contrast: d.scaleContrast >= 8 ? "bold" : "quiet",
    surface: d.texture >= 5 ? "film" : step(d.material, [3, "flat"], [6, "paper"], [10, "glass"]),
    displayFinish: d.material >= 7 ? "metal" : "plain",
    motion: d.motionSpeed >= 6 ? "snappy" : "calm",
    ease: step(d.motionCharacter, [4, "soft"], [6, "standard"], [10, "crisp"]),
    personality: step(d.motionCharacter, [4, "calm"], [7, "precise"], [10, "playful"]),
  }
}

/** A /4 document with every axis it left out filled from its dials. Returns { tokens, mindset } and pushes problems. */
export function applyMindset(tokens, problems) {
  const mindset = resolveMindset(tokens.mindset, problems)
  if (!mindset) return { tokens, mindset: undefined }
  const { displayFinish, motion, ease, personality, ...axes } = axesOf(mindset.dials)
  const typography = isObject(tokens.typography) ? tokens.typography : {}
  const paced = ["motion", "pace", "signature", "overshoot", "personality"].some((k) => tokens[k] !== undefined)
  const tuning = tokens.motionTuning
  return {
    tokens: {
      ...axes,
      ...(paced ? {} : { motion, personality }),
      ...tokens,
      // blur belongs to glass and grain to film: writing one names the surface.
      ...(tokens.surface === undefined && tokens.blur !== undefined ? { surface: "glass" } : tokens.surface === undefined && tokens.grain !== undefined ? { surface: "film" } : {}),
      // Metal is lit by the primary's gradient; without one a title stays plain.
      typography: { ...(isObject(tokens.colors) && tokens.colors.primaryFill ? { displayFinish } : {}), ...typography },
      // A brand that chose its own pace keeps the curve that goes with it.
      ...(paced ? {} : tuning === undefined ? { motionTuning: { ease } } : isObject(tuning) && tuning.ease === undefined ? { motionTuning: { ...tuning, ease } } : {}),
    },
    mindset,
  }
}

/** Eleven even shades from the page to the ink (feather-tokens/4): percent of the text colour, mixed in OKLab. */
export const SHADES = { 50: 3, 100: 6, 200: 11, 300: 18, 400: 30, 500: 44, 600: 58, 700: 70, 800: 81, 900: 91, 950: 100 }

/** The five chart inks of a brand with no hue, neighbours far apart, each at least 3:1 on the page. */
export const INK_CHARTS = [100, 50, 78, 60, 89]

/**
 * What Feather's own theme sets that an older brand never writes. Each brand without them writes these, so the default
 * theme's gradient, glass, metal and weights can never show through another brand.
 */
export const HOUSE_RESETS = {
  "--primary-fill": "none",
  "--primary-ink": "none",
  "--display-metal": "none",
  "--display-metal-light": "none",
  "--display-metal-side": "transparent",
  "--display-metal-fill": "currentcolor",
  "--display-metal-tail": "0em",
  "--display-metal-depth": "none",
  "--overlay-blur": "0px",
  "--overlay-fill": "var(--popover)",
  "--strong-weight": "initial",
  "--heading-weight": "initial",
  "--label-weight": "500",
  "--display-weight": "500",
}
