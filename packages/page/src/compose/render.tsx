// The composed section: a feather.compose/0 tree drawn on the brand's tokens, with the floors kept by the renderer
// itself (docs/compose.md section 4), never by a retry:
// - tokens only: every value is a token or a listed word, mapped here to Feather's variables;
// - heading levels are derived: the page's one h1 (FeatherPage decides which section owns it), each section's first
//   heading an h2, later ones h3;
// - contrast: a surface gives its words its own ink; small muted or accent words are mixed toward that ink; words over
//   a picture, film or scene get the media scrim and the ink measured on it;
// - targets are 44px or more; one primary action a section (a later primary is drawn secondary);
// - words always sit above the pictures and shapes they overlap, keep at least 3 of 12 columns and, on a phone, 3 of 4
//   (else the whole width); places stack in reading order on a phone; turned pieces never widen the page;
// - motion is scroll-driven CSS inside prefers-reduced-motion: no-preference and @supports (animation-timeline), and
//   every entrance finishes within its entry, so without it content is simply there.
// The pass is a pure function of the tree (one walk per section), so the server and the browser write the same DOM;
// the parts that respond to the visitor (tabs, film, nav, asks) are small components of their own.
import * as React from "react"
import { Marquee, SoundToggle } from "@aleeforoughi/feather-expression"
import { useLivingAsk } from "@aleeforoughi/feather-living"
import type { BlockScene, Media } from "../core/types"
import { SceneLayer } from "../blocks/scene"
import { ART_COLORS, LARGE_ROLES, ROLE_MAX, ROTATE, SPACE, type TextRole } from "./spec"
import { cleanSvg } from "./svg"
import { slotOf, SLOT } from "./validate"
import type { ComposeNode, ComposedBlock, PageAsset, PageComponent } from "./types"

// ---- the page's compose context ------------------------------------------------------------------------------------

export interface ComposeRuntime {
  components: Record<string, PageComponent>
  assets: Record<string, PageAsset>
  /** The composed block that owns the page's one h1 (FeatherPage decides), or null. */
  h1: object | null
  /** The ambient bed (page.sound), for a sound control. */
  sound?: string
  /** The brand's tokens (the foundation block reads its palette and faces). */
  tokens?: unknown
  /** The page's sections (the foundation block reads its hero, its components' first uses and its motion). */
  sections?: readonly unknown[]
  /** The ids on the page: an in-page link to any other is not drawn. Unknown (every link drawn) when not given. */
  ids?: ReadonlySet<string>
}
export const ComposeContext = React.createContext<ComposeRuntime>({ components: {}, assets: {}, h1: null })
export const useCompose = () => React.useContext(ComposeContext)

const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v)
const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : fallback)
const pick = <T extends string | number>(v: unknown, list: readonly T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback)

// ---- the walk's state ----------------------------------------------------------------------------------------------

/** What the walk of one section knows. Mutable, local to one render of one section. */
interface Walk {
  ctx: ComposeRuntime
  /** This section may write the page's h1 (its first display or, without one, its first title). */
  ownsH1: boolean
  h1Done: boolean
  headings: number
  primaries: number
  /** The first picture of the page's LCP section loads eagerly. */
  eager: boolean
  /** The ground the words sit on: decides the ink of muted and accent words. */
  ground: "page" | "surface" | "accent" | "ink" | "media"
  /** A specimen (the foundation sheet): its headings are samples, not the document's outline. */
  plain?: boolean
  /** Inside a component's instance: its name and the use's pointer (for measure). */
  component?: { name: string; use: string }
}

/** The props every rendered node carries: its JSON pointer (for `feather-page measure`), and its kind. */
const at = (w: Walk, ptr: string, kind: string): Record<string, string> => ({ "data-cx": w.component ? `${w.component.use}#/components/${w.component.name}/tree${ptr}` : ptr, "data-kind": kind })

// ---- spans and the floors of a place --------------------------------------------------------------------------------

/** A span on `lines` columns: [start, end) as numbers, end exclusive. */
export function spanOf(v: unknown, columns = 12): [number, number] | null {
  const m = /^\s*(\d+)\s*\/\s*(?:(-?\d+)|span\s+(\d+))\s*$/.exec(str(v))
  if (!m) return null
  const a = Number(m[1])
  const b = m[3] ? a + Number(m[3]) : Number(m[2]) === -1 ? columns + 1 : Number(m[2])
  if (a < 1 || a > columns || b <= a) return null
  return [a, Math.min(b, columns + 1)]
}
const spanCss = ([a, b]: [number, number]) => `${a} / ${b}`

/** Whether a node carries words or controls (through a component too). */
function hasWords(n: unknown, comps: Record<string, PageComponent>, depth = 0): boolean {
  if (!isObject(n) || depth > 12) return false
  if (n.kind === "text" || n.kind === "control" || n.kind === "mark") return true
  if (n.kind === "use") return hasWords(comps[str(n.component)]?.tree, comps, depth + 1)
  return Array.isArray(n.children) && n.children.some((c) => hasWords(c, comps, depth + 1))
}

/** Words keep at least 3 of the 12 columns (Qooler's retest, 2026-11-29: titles in one column broke mid-word). */
export function wordsCols(span: [number, number], words: boolean): [number, number] {
  if (!words || span[1] - span[0] >= 3) return span
  const a = Math.min(span[0], 10)
  return [a, a + 3]
}
/** On a phone's 4 columns, words take at least 3, else the whole width. */
export function phoneCols(v: unknown, words: boolean): [number, number] {
  const s = spanOf(v ?? "1/-1", 4) ?? [1, 5]
  return words && s[1] - s[0] < 3 ? [1, 5] : s
}

const NUDGE: Record<string, number> = { "up-s": -6, "up-m": -12, "up-l": -24, "down-s": 6, "down-m": 12, "down-l": 24 }
/** The space tokens as Feather's 4px unit (spec.ts SPACE_STEPS). */
const S: Record<string, number> = { none: 0, "2xs": 1, xs: 2, s: 3, m: 5, l: 8, xl: 12, "2xl": 24, "3xl": 32 }
const space = (v: unknown, fallback: string) => `var(--cx-s-${pick(v, SPACE, fallback as (typeof SPACE)[number])})`

// ---- slots ---------------------------------------------------------------------------------------------------------

/** A component's tree with its slots filled. A slot left unfilled is never shown as {name}: it is emptied. A slot that
 * is a whole value takes the value as given (a picture's path, a link). */
export function fill(tree: unknown, slots: Record<string, unknown>, assets: Record<string, unknown> = {}): unknown {
  if (typeof tree === "string") {
    const whole = slotOf(tree)
    if (whole && whole in assets && !(whole in slots)) return tree
    if (whole) return whole in slots ? str(slots[whole]) : ""
    return tree.replace(SLOT, (m, name: string) => (name in slots ? str(slots[name]) : name in assets ? m : ""))
  }
  if (Array.isArray(tree)) return tree.map((x) => fill(x, slots, assets))
  if (isObject(tree)) return Object.fromEntries(Object.entries(tree).map(([k, v]) => [k, fill(v, slots, assets)]))
  return tree
}

/** A media value resolved: a path or URL, or the page asset a {slot} names. */
export function resolveMedia(v: unknown, assets: Record<string, PageAsset>): { src: string; alt?: string; poster?: string; film?: string; decorative?: boolean } | null {
  const name = slotOf(v)
  if (name) {
    const a = assets[name]
    if (a === undefined) return null
    if (typeof a === "string") return { src: a }
    if (isObject(a) && typeof a.src === "string") return a as { src: string }
    return null
  }
  return typeof v === "string" && v ? { src: v } : null
}

// ---- the walk ------------------------------------------------------------------------------------------------------

type Out = React.ReactNode

function kids(n: ComposeNode, ptr: string, w: Walk): Out[] {
  return (n.children ?? []).map((c, i) => <React.Fragment key={i}>{node(c, `${ptr}/children/${i}`, w)}</React.Fragment>)
}

function node(n: ComposeNode, ptr: string, w: Walk): Out {
  if (!isObject(n)) return null
  switch (n.kind) {
    case "use":
      return instance(n, ptr, w)
    case "text":
      return text(n, ptr, w)
    case "media":
      return media(n, ptr, w)
    case "film":
      return film(n, ptr, w)
    case "shape":
      return shape(n, ptr, w)
    case "rule":
      return <hr className="cx-rule" data-orientation={pick(n.orientation, ["horizontal", "vertical"], "horizontal")} data-weight={pick(n.weight, ["hairline", "strong"], "hairline")} aria-orientation={n.orientation === "vertical" ? "vertical" : undefined} {...at(w, ptr, "rule")} />
    case "mark":
      return mark(n, ptr, w)
    case "icon":
      return <Glyph name={str(n.name, "dot")} size={pick(n.size, ["s", "m", "l"], "m")} extra={at(w, ptr, "icon")} />
    case "control":
      return control(n, ptr, w)
    case "art":
      return art(n, ptr, w)
    case "scene":
      return scene(n, ptr, w)
    case "layout":
      return layout(n, ptr, w)
    case "place":
      return place(n, ptr, w, null)
    case "stack":
      return (
        <div className="cx-stack" style={{ "--cx-gap": space(n.gap, "m") } as React.CSSProperties} data-align={pick(n.align, ["start", "center", "end", "stretch"], "start")} {...at(w, ptr, "stack")}>
          {kids(n, ptr, w)}
        </div>
      )
    case "cluster":
      return (
        <div className="cx-cluster" style={{ "--cx-gap": space(n.gap, "s") } as React.CSSProperties} data-justify={pick(n.justify, ["start", "center", "end", "between"], "start")} {...at(w, ptr, "cluster")}>
          {kids(n, ptr, w)}
        </div>
      )
    case "split":
      return split(n, ptr, w)
    case "grid":
      return grid(n, ptr, w)
    case "offset": {
      const start = typeof n.start === "number" ? n.start : undefined
      const span = typeof n.span === "number" ? n.span : 1
      return (
        <div className="cx-offset" style={{ ...(start ? { "--cx-col": `${start} / span ${span}` } : {}), "--cx-nudge": `calc(var(--spacing) * ${NUDGE[str(n.shift)] ?? 0})` } as React.CSSProperties} {...at(w, ptr, "offset")}>
          {kids(n, ptr, w)}
        </div>
      )
    }
    case "frame":
      return frame(n, ptr, w)
    case "layers":
      return layers(n, ptr, w)
    case "bleed":
      return (
        <div className="cx-bleed" {...at(w, ptr, "bleed")}>
          {kids(n, ptr, w)}
        </div>
      )
    case "pin":
      return (
        <div className="cx-pin" {...at(w, ptr, "pin")}>
          {kids(n, ptr, w)}
        </div>
      )
    case "scroller":
      return (
        <div className="cx-scroller" role="region" tabIndex={0} aria-label={str(n.label, "More, scroll sideways")} data-peek={pick(n.peek, ["none", "s", "m"], "s")} data-snap={pick(n.snap, ["start", "center"], "start")} {...at(w, ptr, "scroller")}>
          {(n.children ?? []).map((c, i) => (
            <div key={i} className="cx-scroller-item">
              {node(c, `${ptr}/children/${i}`, w)}
            </div>
          ))}
        </div>
      )
    case "marquee":
      return (
        <div className="cx-marquee" {...at(w, ptr, "marquee")}>
          <Marquee speed={n.speed === "medium" ? 70 : 40} pauseLabel="Pause the moving row" playLabel="Play the moving row">
            {kids(n, ptr, w)}
          </Marquee>
        </div>
      )
    case "list": {
      const marker = pick(n.marker, ["number", "rule", "dot", "none"], "rule")
      const items = (n.children ?? []).map((c, i) => (
        <li key={i} className="cx-list-item">
          {node(c, `${ptr}/children/${i}`, w)}
        </li>
      ))
      return marker === "number" ? (
        <ol className="cx-list" data-marker={marker} {...at(w, ptr, "list")}>
          {items}
        </ol>
      ) : (
        <ul className="cx-list" role="list" data-marker={marker} {...at(w, ptr, "list")}>
          {items}
        </ul>
      )
    }
    case "disclosure": {
      const [head, ...rest] = n.children ?? []
      return (
        <details className="cx-disclosure" open={n.open === true || undefined} {...at(w, ptr, "disclosure")}>
          <summary className="cx-summary">
            <span className="cx-summary-text">{head ? node(head, `${ptr}/children/0`, w) : null}</span>
            <span className="cx-chevron" aria-hidden="true" />
          </summary>
          <div className="cx-disclosure-body">{rest.map((c, i) => <React.Fragment key={i}>{node(c, `${ptr}/children/${i + 1}`, w)}</React.Fragment>)}</div>
        </details>
      )
    }
    case "reveal": {
      const list = n.children ?? []
      const step = { none: 0, s: 6, m: 10 }[pick(n.stagger, ["none", "s", "m"], "s")]
      return (
        <div className="cx-reveal" data-enter={pick(n.enter, ["rise", "fade", "mask", "scale"], "rise")} {...at(w, ptr, "reveal")}>
          {list.map((c, i) => (
            <div key={i} className="cx-reveal-item" style={range(i * step)}>
              {node(c, `${ptr}/children/${i}`, w)}
            </div>
          ))}
        </div>
      )
    }
    case "nav":
      return nav(n, ptr, w)
    case "tabs":
      return tabs(n, ptr, w)
    case "pane":
      return <>{kids(n, ptr, w)}</>
    default:
      return null
  }
}

/** An entrance's range: it starts `start`% into the entry and always finishes within it (never past 100%), so
 * nothing is left faded where the page ends. */
/** An in-page link whose target is not on the page. */
const deadAnchor = (href: string, w: Walk) => !!w.ctx.ids && /^#[\w-]+$/.test(href) && href !== "#top" && !w.ctx.ids.has(href.slice(1))

function range(start: number): React.CSSProperties {
  const a = Math.min(start, 40)
  return { "--cx-r0": `${a}%`, "--cx-r1": `${Math.min(100, a + 60)}%` } as React.CSSProperties
}

function instance(n: ComposeNode, ptr: string, w: Walk): Out {
  const name = str(n.component)
  const comp = w.ctx.components[name]
  if (!comp || !isObject(comp.tree)) return null
  if (w.component && w.component.name === name) return null // never itself
  const filled = fill(comp.tree, isObject(n.with) ? n.with : {}, w.ctx.assets) as ComposeNode
  // The instance shares the section's counters (headings, primaries): they are copied back after.
  const inner: Walk = { ...w, component: { name, use: w.component?.use ?? ptr } }
  const out = (
    <div className="cx-use" data-component={name} data-cx-use={ptr}>
      {node(filled, "", inner)}
    </div>
  )
  sync(w, inner)
  return out
}

// ---- atoms ---------------------------------------------------------------------------------------------------------

const HEADING_ROLES = new Set(["display", "title"])

/** The longest word of a text: what a large role is sized so it fits (never cut mid-word). */
const longest = (t: string) => Math.max(3, ...t.split(/\s+/).map((x) => [...x].length))

function text(n: ComposeNode, ptr: string, w: Walk): Out {
  const role = pick(n.role, Object.keys(ROLE_MAX) as TextRole[], "body")
  const words = str(n.text)
  if (!words.trim()) return null
  const scale = LARGE_ROLES.includes(role) ? pick(n.scale, ["normal", "huge", "poster"], "normal") : "normal"
  let effect = pick(n.effect, ["none", "words", "highlight", "outline"], "none")
  if (effect === "outline" && scale === "normal") effect = "none" // outline type only where it is large enough to read
  let Tag: "h1" | "h2" | "h3" | "p" | "blockquote" = role === "quote" ? "blockquote" : "p"
  if (HEADING_ROLES.has(role) && !w.plain) {
    if (w.ownsH1 && !w.h1Done && (role === "display" || !w.headings)) {
      Tag = "h1"
      w.h1Done = true
    } else Tag = w.headings === 0 ? "h2" : "h3"
    w.headings += 1
  }
  const isWord = role === "figure" && /[^\W\d_]{5,}/u.test(words) // a word set as a figure is sized to fit whole
  const tone = pick(n.tone, ["ink", "muted", "accent", "inverse"], "ink")
  const body =
    effect === "words" ? (
      words.split(/\s+/).map((x, i, all) => (
        <React.Fragment key={i}>
          <span className="cx-w" style={range(Math.min(i, 12) * 3)}>
            {x}
          </span>
          {i < all.length - 1 ? " " : null}
        </React.Fragment>
      ))
    ) : effect === "highlight" ? (
      <span className="cx-hl">{words}</span>
    ) : (
      words
    )
  return (
    <Tag
      className="cx-text"
      data-role={role}
      data-tone={tone === "inverse" ? "ink" : tone}
      data-measure={pick(n.measure, ["narrow", "text", "wide"], "wide")}
      data-weight={n.weight === "medium" || n.weight === "bold" ? n.weight : undefined}
      data-case={n.case === "upper" && (role === "eyebrow" || role === "label") ? "upper" : undefined}
      data-align={n.align === "center" || n.align === "end" ? n.align : undefined}
      data-scale={scale === "normal" ? undefined : scale}
      data-effect={effect === "none" ? undefined : effect}
      data-word={isWord ? "" : undefined}
      style={{ "--cx-chars": longest(words) } as React.CSSProperties}
      {...at(w, ptr, "text")}
    >
      {body}
    </Tag>
  )
}

const RATIO_CSS: Record<string, string> = { "1:1": "1 / 1", "4:5": "4 / 5", "3:2": "3 / 2", "16:9": "16 / 9", "21:9": "21 / 9", "3:1": "3 / 1" }
const FOCAL: Record<string, string> = { center: "50% 50%", top: "50% 0%", bottom: "50% 100%", left: "0% 50%", right: "100% 50%", "top-left": "0% 0%", "top-right": "100% 0%", "bottom-left": "0% 100%", "bottom-right": "100% 100%" }

function media(n: ComposeNode, ptr: string, w: Walk): Out {
  const m = resolveMedia(n.src, w.ctx.assets)
  if (!m) return null // no picture: nothing is drawn, never an empty frame
  if (m.film) return film({ ...n, kind: "film", src: m.film, poster: m.poster ?? m.src, alt: str(n.alt) || m.alt }, ptr, w)
  const decorative = n.decorative === true || m.decorative === true
  const alt = decorative ? "" : str(n.alt) || str(m.alt)
  const eager = w.eager
  w.eager = false
  const ratio = str(n.ratio, "free")
  return (
    <div className="cx-media" data-frame={str(n.frame, "none")} data-ratio={ratio === "free" ? "free" : undefined} data-motion={n.motion && n.motion !== "none" ? str(n.motion) : undefined} style={RATIO_CSS[ratio] ? ({ "--cx-ratio": RATIO_CSS[ratio] } as React.CSSProperties) : undefined} {...at(w, ptr, "media")}>
      <img
        src={m.src}
        alt={alt}
        decoding="async"
        {...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : { loading: "lazy" as const })}
        style={{ objectFit: n.fit === "contain" ? "contain" : "cover", objectPosition: FOCAL[str(n.focal)] ?? FOCAL.center }}
      />
    </div>
  )
}

function film(n: ComposeNode, ptr: string, w: Walk): Out {
  const src = resolveMedia(n.src, w.ctx.assets)
  if (!src) return null
  const poster = resolveMedia(n.poster, w.ctx.assets)?.src ?? src.poster
  const ratio = str(n.ratio, "16:9")
  const decorative = n.decorative === true
  w.eager = false
  return <Film src={src.film ?? src.src} poster={poster} label={decorative ? undefined : str(n.alt) || src.alt || "Film"} frame={str(n.frame, "none")} ratio={RATIO_CSS[ratio]} focal={FOCAL[str(n.focal)] ?? FOCAL.center} extra={at(w, ptr, "film")} />
}

/** A looping film: muted, its poster first; it plays only with script and without reduced motion, and one press
 * pauses it (WCAG 2.2.2). */
function Film({ src, poster, label, frame, ratio, focal, extra }: { src: string; poster?: string; label?: string; frame: string; ratio?: string; focal: string; extra: Record<string, string> }) {
  const ref = React.useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = React.useState(true)
  React.useEffect(() => {
    const v = ref.current
    if (!v || typeof window.matchMedia !== "function") return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => {
      if (reduce.matches) {
        v.pause()
        setPaused(true)
      } else {
        v.play()?.then(() => setPaused(false), () => setPaused(true))
      }
    }
    apply()
    reduce.addEventListener?.("change", apply)
    return () => reduce.removeEventListener?.("change", apply)
  }, [])
  const toggle = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) v.play()?.then(() => setPaused(false), () => setPaused(true))
    else {
      v.pause()
      setPaused(true)
    }
  }
  return (
    <div className="cx-media cx-film" data-frame={frame} data-ratio={ratio ? undefined : "free"} style={ratio ? ({ "--cx-ratio": ratio } as React.CSSProperties) : undefined} {...extra}>
      <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} aria-hidden={label ? undefined : true} style={{ objectPosition: focal }} />
      <button type="button" className="cx-film-toggle" data-state={paused ? "paused" : "playing"} aria-pressed={paused} aria-label={paused ? "Play the film" : "Pause the film"} onClick={toggle}>
        <Glyph name={paused ? "play" : "pause"} size="s" />
      </button>
    </div>
  )
}

/** A seeded blob: eight points around the centre, smoothed (the same seed, the same blob). */
function blob(seed: number): string {
  let s = (seed * 9301 + 49297) % 233280 || 1
  const rnd = () => ((s = (s * 9301 + 49297) % 233280), s / 233280)
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2
    const r = 34 + rnd() * 14
    return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]
  })
  const f = (x: number) => Math.round(x * 10) / 10
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < 8; i++) {
    const p0 = pts[(i + 7) % 8]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % 8]
    const p3 = pts[(i + 2) % 8]
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return `${d}Z`
}

const SHAPE: Record<string, { box: string; wide?: number; body: (seed: number, paint: string) => React.ReactNode }> = {
  circle: { box: "0 0 100 100", body: (_, p) => <circle cx="50" cy="50" r="50" fill={p} /> },
  ring: { box: "0 0 100 100", body: (_, p) => <circle cx="50" cy="50" r="44" fill="none" stroke={p} strokeWidth="8" /> },
  pill: { box: "0 0 200 100", wide: 2, body: (_, p) => <rect width="200" height="100" rx="50" fill={p} /> },
  arch: { box: "0 0 100 120", body: (_, p) => <path d="M0 120V50a50 50 0 0 1 100 0v70Z" fill={p} /> },
  line: { box: "0 0 300 4", wide: 3, body: (_, p) => <rect width="300" height="4" fill={p} /> },
  dots: { box: "0 0 100 100", body: (_, p) => Array.from({ length: 25 }, (_, i) => <circle key={i} cx={10 + 20 * (i % 5)} cy={10 + 20 * Math.floor(i / 5)} r="3.5" fill={p} />) },
  wave: { box: "0 0 300 100", wide: 3, body: (_, p) => <path d="M0 50C37.5 10 62.5 10 100 50S162.5 90 200 50 262.5 10 300 50" fill="none" stroke={p} strokeWidth="6" strokeLinecap="round" /> },
  blob: { box: "0 0 100 100", body: (seed, p) => <path d={blob(seed)} fill={p} /> },
  star: { box: "0 0 100 100", body: (_, p) => <path d="M50 4 61 38h35L68 59l11 35-29-22-29 22 11-35L4 38h35Z" fill={p} /> },
}

function shape(n: ComposeNode, ptr: string, w: Walk): Out {
  const form = pick(n.form, Object.keys(SHAPE), "circle")
  const spec = SHAPE[form]
  const fillName = pick(n.fill, ["accent", "surface", "ink", "hero-gradient"], "accent")
  const seed = typeof n.seed === "number" ? n.seed : 1
  // A gradient's id is the node's pointer: stable on the server and in the browser.
  const id = `cx-g${(w.component?.use ?? "") + ptr}`.replace(/[^\w-]/g, "-")
  const paint = fillName === "hero-gradient" ? `url(#${id})` : "currentColor"
  const [vw, vh] = spec.box.split(" ").slice(2).map(Number)
  return (
    <svg className="cx-shape" data-form={form} data-size={pick(n.size, ["s", "m", "l", "xl"], "m")} data-fill={fillName} data-wide={spec.wide ?? 1} viewBox={spec.box} preserveAspectRatio={form === "line" ? "none" : undefined} style={{ aspectRatio: `${vw} / ${vh}` }} aria-hidden="true" focusable="false" {...at(w, ptr, "shape")}>
      {fillName === "hero-gradient" ? (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--primary)" />
            <stop offset="1" stopColor="var(--accent-strong)" />
          </linearGradient>
        </defs>
      ) : null}
      {spec.body(seed, paint)}
    </svg>
  )
}

function mark(n: ComposeNode, ptr: string, w: Walk): Out {
  const words = str(n.text)
  const logo = resolveMedia(n.src, w.ctx.assets)
  const inner = logo ? <img src={logo.src} alt={words} className="cx-mark-logo" /> : words
  const href = typeof n.href === "string" ? n.href : undefined
  return href ? (
    <a className="cx-mark" href={href} {...at(w, ptr, "mark")}>
      {inner}
    </a>
  ) : (
    <p className="cx-mark" {...at(w, ptr, "mark")}>
      {inner}
    </p>
  )
}

function control(n: ComposeNode, ptr: string, w: Walk): Out {
  const type = pick(n.type, ["action", "ask", "composer", "sound", "language"], "action")
  const label = str(n.label).trim()
  if (deadAnchor(str(n.href), w)) return null // a link to a section that is not there is not drawn
  let emphasis = pick(n.emphasis, ["primary", "secondary", "text"], "secondary")
  if (emphasis === "primary" && (type === "action" || type === "ask")) {
    // One primary action a section: a later one is drawn secondary.
    if (w.primaries > 0) emphasis = "secondary"
    w.primaries += 1
  }
  const extra = at(w, ptr, "control")
  switch (type) {
    case "action":
      return (
        <a className="cx-control" data-type="action" data-emphasis={emphasis} href={str(n.href, "#")} {...extra}>
          <span>{label}</span>
          {emphasis === "text" ? null : /^https?:/.test(str(n.href)) ? <Glyph name="arrow-up-right" size="s" /> : null}
        </a>
      )
    case "language":
      return (
        <a className="cx-control" data-type="language" data-emphasis={emphasis} href={str(n.href, "#")} hrefLang={str(n.lang) || undefined} lang={str(n.lang) || undefined} {...extra}>
          <Glyph name="globe" size="s" />
          <span>{label}</span>
        </a>
      )
    case "ask":
      return <Ask label={label} emphasis={emphasis} extra={extra} />
    case "composer":
      return <ComposerField label={label} extra={extra} />
    case "sound":
      return w.ctx.sound ? (
        <span className="cx-sound" {...extra}>
          <SoundToggle src={w.ctx.sound} label={label || undefined} />
        </span>
      ) : null
  }
}

/** An ask: a question handed to the page's agent. Only where a conversation exists (the model-off page shows none). */
function Ask({ label, emphasis, extra }: { label: string; emphasis: string; extra: Record<string, string> }) {
  const ask = useLivingAsk()
  if (!ask || !label) return null
  return (
    <button type="button" className="cx-control" data-type="ask" data-emphasis={emphasis} onClick={() => ask(label)} {...extra}>
      {label}
    </button>
  )
}

/** The hero's input: the visitor's own question, for the page's agent. */
function ComposerField({ label, extra }: { label: string; extra: Record<string, string> }) {
  const ask = useLivingAsk()
  const id = React.useId()
  const [value, setValue] = React.useState("")
  if (!ask) return null
  const placeholder = label || "Ask anything"
  return (
    <form
      className="cx-composer"
      onSubmit={(e) => {
        e.preventDefault()
        const q = value.trim()
        if (!q) return
        ask(q)
        setValue("")
      }}
      {...extra}
    >
      <label className="cx-sr" htmlFor={id}>
        {placeholder}
      </label>
      <input id={id} name="q" autoComplete="off" placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} />
      <button type="submit" aria-label="Send">
        <Glyph name="arrow-right" size="s" />
      </button>
    </form>
  )
}

function art(n: ComposeNode, ptr: string, w: Walk): Out {
  const svg = cleanSvg(str(n.svg), ART_COLORS)
  if (!svg) return null
  const decorative = n.decorative === true || !str(n.alt).trim()
  const ratio = RATIO_CSS[str(n.ratio)]
  return (
    <figure
      className="cx-art"
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": str(n.alt) })}
      style={ratio ? ({ "--cx-ratio": ratio } as React.CSSProperties) : undefined}
      data-ratio={ratio ? undefined : "free"}
      dangerouslySetInnerHTML={{ __html: svg }}
      {...at(w, ptr, "art")}
    />
  )
}

function scene(n: ComposeNode, ptr: string, w: Walk): Out {
  const type = pick(n.type, ["shader", "particles", "model"], "shader")
  const poster = resolveMedia(n.poster, w.ctx.assets)
  const model = resolveMedia(n.model, w.ctx.assets)
  const preset = typeof n.preset === "string" ? n.preset : undefined
  const sceneSpec = { kind: type, ...(preset ? { preset } : {}), ...(typeof n.quality === "string" ? { quality: n.quality } : {}), ...(model ? { model: model.src } : {}) } as BlockScene
  const ratio = RATIO_CSS[str(n.ratio)]
  const eager = w.eager
  w.eager = false
  return (
    <div className="cx-scene" data-ratio={ratio ? undefined : "free"} style={ratio ? ({ "--cx-ratio": ratio } as React.CSSProperties) : undefined} {...at(w, ptr, "scene")}>
      <SceneLayer scene={sceneSpec} media={poster ? ({ src: poster.src, alt: "" } as Media) : undefined} label={str(n.label, "The scene")} placement={type === "model" ? "frame" : "behind"} aspect="16/9" priority={eager} />
    </div>
  )
}

// ---- molecules -----------------------------------------------------------------------------------------------------

function layout(n: ComposeNode, ptr: string, w: Walk): Out {
  const list = (n.children ?? []).filter(isObject)
  const rows = typeof n.rows === "number" && n.rows >= 1 && n.rows <= 12 ? n.rows : null
  // On a phone the places stack in reading order: by their rows, then their columns, then as written.
  const keyed = list.map((c, i) => ({ i, row: spanOf(c.row, 13)?.[0] ?? null, col: spanOf(c.col)?.[0] ?? 1 }))
  const order = keyed.every((k) => k.row !== null) ? [...keyed].sort((a, b) => a.row! - b.row! || a.col - b.col || a.i - b.i).map((k) => k.i) : keyed.map((k) => k.i)
  const rank = new Map(order.map((i, r) => [i, r]))
  return (
    <div className="cx-layout" data-height={pick(n.height, ["auto", "half", "three-quarter", "screen"], "auto")} {...at(w, ptr, "layout")}>
      <div className="cx-field" data-align={pick(n.align, ["start", "center", "end", "stretch"], "start")} style={{ "--cx-gap": space(n.gap, "m"), ...(rows ? { "--cx-rows": rows } : {}) } as React.CSSProperties} data-rows={rows ? "" : undefined}>
        {(n.children ?? []).map((c, i) => (
          <React.Fragment key={i}>{isObject(c) && c.kind === "place" ? place(c as ComposeNode, `${ptr}/children/${i}`, w, rank.get(i) ?? i) : node(c, `${ptr}/children/${i}`, w)}</React.Fragment>
        ))}
      </div>
    </div>
  )
}

function place(n: ComposeNode, ptr: string, w: Walk, order: number | null): Out {
  const words = hasWords(n, w.ctx.components)
  const col = wordsCols(spanOf(n.col) ?? [1, 13], words)
  const row = spanOf(n.row, 13)
  const ph = phoneCols(n.phone, words)
  const rot = pick(n.rotate as number, ROTATE, 0)
  const vertical = Math.abs(rot) === 90
  // Words are lifted above every piece without them: a picture or a shape never covers them.
  const z = Math.max(0, Math.min(typeof n.z === "number" ? n.z : 0, 5)) + (words ? 6 : 0)
  const justify = pick(n.justify, ["start", "center", "end", "stretch"], "stretch")
  const motion = pick(n.motion, ["none", "rise", "fade", "mask", "scale", "slide", "parallax", "sticky"], "none")
  const style: Record<string, string | number> = {
    "--cx-col": spanCss(col),
    "--cx-pcol": spanCss(ph),
    "--cx-z": z,
    ...(row ? { "--cx-row": spanCss(row) } : {}),
    ...(order !== null ? { "--cx-order": order } : {}),
    ...(rot && !vertical ? { "--cx-rot": `${rot}deg` } : {}),
    ...(NUDGE[str(n.nudge)] ? { "--cx-nudge": `calc(var(--spacing) * ${NUDGE[str(n.nudge)]})` } : {}),
    ...range(0),
  }
  return (
    <div
      className="cx-place"
      data-align={pick(n.align, ["start", "center", "end", "stretch"], "stretch")}
      data-justify={justify}
      data-vertical={vertical ? (rot < 0 ? "up" : "down") : undefined}
      data-turned={rot && !vertical ? "" : undefined}
      data-motion={motion === "none" ? undefined : motion}
      data-words={words ? "" : undefined}
      style={style as React.CSSProperties}
      {...at(w, ptr, "place")}
    >
      {kids(n, ptr, w)}
    </div>
  )
}

/** "5:7" as grid tracks; anything else is two even parts. */
const tracks = (v: unknown, fallback: string) => {
  const s = str(v).replace(/\s/g, "")
  return /^\d{1,2}(:\d{1,2}){1,5}$/.test(s) ? s.split(":").map((x) => `minmax(0, ${Math.max(1, Number(x))}fr)`).join(" ") : /^[1-6]$/.test(s) ? `repeat(${s}, minmax(0, 1fr))` : fallback
}

function split(n: ComposeNode, ptr: string, w: Walk): Out {
  return (
    <div className="cx-split" data-phone={pick(n.phone, ["stack", "stack-reverse"], "stack")} {...at(w, ptr, "split")}>
      <div className="cx-split-field" data-valign={pick(n.valign, ["start", "center", "end"], "start")} style={{ "--cx-tracks": tracks(n.ratio ?? "1:1", "minmax(0, 1fr) minmax(0, 1fr)"), "--cx-gap": space(n.gap, "m") } as React.CSSProperties}>
        {kids(n, ptr, w)}
      </div>
    </div>
  )
}

function grid(n: ComposeNode, ptr: string, w: Walk): Out {
  const c = n.columns
  const of = (v: unknown, fallback: string) => (typeof v === "number" ? `repeat(${Math.max(1, Math.min(6, v))}, minmax(0, 1fr))` : tracks(v, fallback))
  const desktop = isObject(c) ? of(c.desktop ?? c.tablet ?? 3, "repeat(3, minmax(0, 1fr))") : of(c ?? 3, "repeat(3, minmax(0, 1fr))")
  const tablet = isObject(c) ? of(c.tablet ?? c.desktop ?? 2, desktop) : desktop
  const phone = isObject(c) && c.phone !== undefined ? of(c.phone, "minmax(0, 1fr)") : "minmax(0, 1fr)"
  return (
    <div className="cx-grid" {...at(w, ptr, "grid")}>
      <div className="cx-grid-field" data-dense={n.dense === true ? "" : undefined} style={{ "--cx-cols": desktop, "--cx-cols-t": tablet, "--cx-cols-p": phone, "--cx-gap": space(n.gap, "m") } as React.CSSProperties}>
        {kids(n, ptr, w)}
      </div>
    </div>
  )
}

function frame(n: ComposeNode, ptr: string, w: Walk): Out {
  const surface = pick(n.surface, ["none", "surface", "accent", "ink", "inverse", "glass"], "none")
  const ground = surface === "ink" || surface === "inverse" ? "ink" : surface === "accent" ? "accent" : surface === "surface" ? "surface" : w.ground
  const inner: Walk = { ...w, ground }
  const out = (
    <div className="cx-frame" data-surface={surface === "inverse" ? "ink" : surface} data-radius={pick(n.radius, ["none", "s", "m", "l", "pill"], "none")} data-border={n.border === "hairline" ? "hairline" : undefined} data-height={pick(n.height, ["auto", "half", "three-quarter", "screen"], "auto")} style={{ "--cx-pad": space(n.pad, "none") } as React.CSSProperties} {...at(w, ptr, "frame")}>
      {kids(n, ptr, inner)}
    </div>
  )
  sync(w, inner)
  return out
}

/** A nested walk (a new ground) shares the section's counters. */
function sync(w: Walk, inner: Walk) {
  w.headings = inner.headings
  w.primaries = inner.primaries
  w.h1Done = inner.h1Done
  w.eager = inner.eager
}

const VISUAL = new Set(["media", "film", "scene", "art"])
const isVisual = (c: unknown, comps: Record<string, PageComponent>): boolean => {
  if (!isObject(c)) return false
  if (VISUAL.has(str(c.kind)) && c.kind !== "art") return true
  if (c.kind === "bleed" || c.kind === "frame") return (Array.isArray(c.children) ? c.children : []).some((x) => isVisual(x, comps))
  if (c.kind === "use") return isVisual(comps[str(c.component)]?.tree, comps)
  return false
}

function layers(n: ComposeNode, ptr: string, w: Walk): Out {
  const list = n.children ?? []
  const behind = list.some((c) => isVisual(c, w.ctx.components))
  const scrim = behind || n.scrim === true
  const inner: Walk = { ...w, ground: scrim ? "media" : w.ground }
  const out = (
    <div className="cx-layers" data-scrim={scrim ? "" : undefined} data-bare={list.some((c) => hasWords(c, w.ctx.components)) ? undefined : ""} {...at(w, ptr, "layers")}>
      {list.map((c, i) => {
        const words = hasWords(c, w.ctx.components)
        return (
          <div key={i} className="cx-layer" data-back={i === 0 && !words ? "" : undefined} data-words={words ? "" : undefined}>
            {node(c, `${ptr}/children/${i}`, words ? inner : w)}
          </div>
        )
      })}
      {scrim ? <div className="cx-scrim" aria-hidden="true" /> : null}
    </div>
  )
  sync(w, inner)
  return out
}

function nav(n: ComposeNode, ptr: string, w: Walk): Out {
  const position = pick(n.position, ["top", "side", "floating", "inline"], "top")
  const style = pick(n.style, ["bar", "index", "pill", "rail", "numbers"], "bar")
  let k = 0
  const items = (n.children ?? []).map((c, i) => {
    const href = isObject(c) ? str(c.href) : ""
    if (isObject(c) && c.kind === "control" && /^#[\w-]+$/.test(href)) {
      if (deadAnchor(href, w)) return null
      k += 1
      return { href, label: str(c.label), num: k, ptr: `${ptr}/children/${i}` }
    }
    // The brand's mark in its own nav links to the top of the page unless it says otherwise.
    const item = isObject(c) && c.kind === "mark" && c.href === undefined ? ({ ...c, href: "#top" } as ComposeNode) : c
    return { node: node(item, `${ptr}/children/${i}`, w) }
  })
  return <ComposedNav label={str(n.label, "Sections")} position={position} styleName={style} items={items.filter((x): x is NavItem => x !== null)} extra={at(w, ptr, "nav")} />
}

type NavItem = { href: string; label: string; num: number; ptr: string } | { node: React.ReactNode }

/** The direction's own navigation: the link to the section in view is marked (aria-current). */
function ComposedNav({ label, position, styleName, items, extra }: { label: string; position: string; styleName: string; items: NavItem[]; extra: Record<string, string> }) {
  const [current, setCurrent] = React.useState<string | null>(null)
  const ids = items.flatMap((x) => ("href" in x ? [x.href.slice(1)] : []))
  const key = ids.join(" ")
  React.useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return
    const targets = key
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((x): x is HTMLElement => !!x)
    if (!targets.length) return
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)), { rootMargin: "-45% 0px -50% 0px" })
    targets.forEach((t) => io.observe(t))
    return () => io.disconnect()
  }, [key])
  return (
    <nav className="cx-nav" aria-label={label} data-position={position} data-style={styleName} {...extra}>
      <ul className="cx-nav-list" role="list">
        {items.map((x, i) =>
          "href" in x ? (
            <li key={i} className="cx-nav-item">
              <a href={x.href} className="cx-nav-link" aria-current={current === x.href.slice(1) ? "location" : undefined} data-cx={x.ptr}>
                {styleName === "numbers" ? <span className="cx-nav-num">{String(x.num).padStart(2, "0")}</span> : null}
                <span>{x.label}</span>
              </a>
            </li>
          ) : (
            <li key={i} className="cx-nav-extra">
              {x.node}
            </li>
          ),
        )}
      </ul>
    </nav>
  )
}

function tabs(n: ComposeNode, ptr: string, w: Walk): Out {
  const panes = (n.children ?? []).map((c, i) => ({ c, i })).filter(({ c }) => isObject(c) && c.kind === "pane")
  return (
    <ComposedTabs
      label={str(n.label) || undefined}
      styleName={pick(n.style, ["underline", "pill", "numbers"], "underline")}
      extra={at(w, ptr, "tabs")}
      panes={panes.map(({ c, i }) => ({ label: str(c.label, `Part ${i + 1}`), body: kids(c, `${ptr}/children/${i}`, w) }))}
    />
  )
}

const noSubscribe = () => () => {}

/** A real ARIA tabs pattern (automatic activation): arrow keys, Home and End. Without script every pane shows, each
 * under its own label, and the tab list is hidden (compose.css, scripting: none). */
function ComposedTabs({ label, styleName, panes, extra }: { label?: string; styleName: string; panes: { label: string; body: React.ReactNode }[]; extra: Record<string, string> }) {
  const base = React.useId()
  const [selected, setSelected] = React.useState(0)
  // False on the server and while hydrating (every pane shows), true once the browser has taken over.
  const ready = React.useSyncExternalStore(noSubscribe, () => true, () => false)
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])
  const go = (i: number) => {
    const next = (i + panes.length) % panes.length
    setSelected(next)
    refs.current[next]?.focus()
  }
  return (
    <div className="cx-tabs" data-style={styleName} data-ready={ready ? "" : undefined} {...extra}>
      <div className="cx-tablist" role="tablist" aria-label={label}>
        {panes.map((p, i) => (
          <button
            key={i}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`${base}-t${i}`}
            aria-controls={`${base}-p${i}`}
            aria-selected={i === selected}
            tabIndex={i === selected ? 0 : -1}
            className="cx-tab"
            onClick={() => setSelected(i)}
            onKeyDown={(e) => {
              const k = e.key
              if (k === "ArrowRight" || k === "ArrowDown") go(selected + 1)
              else if (k === "ArrowLeft" || k === "ArrowUp") go(selected - 1)
              else if (k === "Home") go(0)
              else if (k === "End") go(panes.length - 1)
              else return
              e.preventDefault()
            }}
          >
            {styleName === "numbers" ? <span className="cx-tab-num">{String(i + 1).padStart(2, "0")}</span> : null}
            <span>{p.label}</span>
          </button>
        ))}
      </div>
      {panes.map((p, i) => (
        <div key={i} className="cx-pane" role="tabpanel" id={`${base}-p${i}`} aria-labelledby={`${base}-t${i}`} tabIndex={0} hidden={ready && i !== selected ? true : undefined}>
          <p className="cx-pane-label">{p.label}</p>
          {p.body}
        </div>
      ))}
    </div>
  )
}

// ---- glyphs --------------------------------------------------------------------------------------------------------

const GLYPHS: Record<string, string> = {
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  "arrow-up-right": "M7 17 17 7M8 7h9v9",
  "arrow-down": "M12 5v14M6 13l6 6 6-6",
  plus: "M12 5v14M5 12h14",
  check: "M5 12.5 10 17 19 7",
  star: "M12 3.5l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6-4.5-4.1 6-.7Z",
  circle: "M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z",
  dot: "M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z",
  sparkle: "M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3",
  play: "M8 5.5v13l11-6.5Z",
  pause: "M8 5v14M16 5v14",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z",
  sound: "M4 9v6h4l5 4V5L8 9ZM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11",
}
/** A glyph of the compose icon set, decorative (its words, if any, are beside it). */
function Glyph({ name, size, extra }: { name: string; size: "s" | "m" | "l"; extra?: Record<string, string> }) {
  const d = GLYPHS[name] ?? GLYPHS.dot
  const filled = name === "play" || name === "dot" || name === "star"
  return (
    <svg className="cx-icon" data-size={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...extra}>
      <path d={d} fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ---- the section ---------------------------------------------------------------------------------------------------

/** Whether a tree holds a nav that is fixed (top, side or floating): its section keeps the nav's space. */
export function fixedNavOf(tree: unknown): string | null {
  let hit: string | null = null
  const walk = (n: unknown) => {
    if (!isObject(n) || hit) return
    if (n.kind === "nav") hit = pick(n.position, ["top", "side", "floating", "inline"], "top")
    if (Array.isArray(n.children)) n.children.forEach(walk)
  }
  walk(tree)
  return hit === "inline" ? null : hit
}

/** The fixed nav a section is for (its purpose is nav, or its tree is one): that section keeps the nav's space. */
export function navSectionOf(block: { purpose?: unknown; tree?: unknown }): string | null {
  const root = isObject(block.tree) ? block.tree : null
  return block.purpose === "nav" || root?.kind === "nav" ? fixedNavOf(block.tree) : null
}

export interface ComposedSectionProps {
  block: ComposedBlock & { loudness?: number }
  priority?: boolean
  /** A specimen inside another section (the foundation sheet): a div, its headings plain text. */
  embedded?: boolean
}

/** One composed section: its tree, on the page's grid, with its purpose as its variant. */
/** Entrances wait for the visitor's first scroll: until then (at load, in a capture, without script) every piece is
 * simply there. Sets data-cx-motion on the root once; the CSS keeps reduced motion and unsupported browsers still. */
function useMotionOnScroll() {
  React.useEffect(() => {
    const root = document.documentElement
    if (root.hasAttribute("data-cx-motion")) return
    const on = () => root.setAttribute("data-cx-motion", "")
    window.addEventListener("scroll", on, { once: true, passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
}

export function ComposedSection({ block, priority = false, embedded = false }: ComposedSectionProps) {
  const ctx = useCompose()
  useMotionOnScroll()
  const index = ctx.sections ? ctx.sections.indexOf(block) : -1
  const w: Walk = { ctx, ownsH1: !embedded && ctx.h1 === block, h1Done: false, headings: 0, primaries: 0, eager: priority && !embedded, ground: "page", plain: embedded }
  if (embedded) return <div className="cx-specimen">{isObject(block.tree) ? node(block.tree as ComposeNode, "", w) : null}</div>
  const purpose = /^[a-z][a-z0-9-]{0,31}$/.test(str(block.purpose)) ? str(block.purpose) : "other"
  const navAt = navSectionOf(block)
  const body = isObject(block.tree) ? node(block.tree as ComposeNode, index >= 0 ? `/sections/${index}/tree` : "/tree", w) : null
  return (
    <section
      className="cx-section"
      data-slot="composed"
      data-variant={purpose}
      data-nav={navAt ?? undefined}
      data-loudness={typeof block.loudness === "number" ? block.loudness : undefined}
      id={block.id}
    >
      <div className="cx-inner">{body}</div>
    </section>
  )
}

/** The words of every text of a role in a tree (components filled), in order. */
export function textsOf(tree: unknown, role: string, comps: Record<string, PageComponent> = {}): string[] {
  const out: string[] = []
  const walk = (n: unknown, depth: number) => {
    if (!isObject(n) || depth > 12) return
    if (n.kind === "text" && n.role === role && typeof n.text === "string" && n.text.trim() && !/\{\w+\}/.test(n.text)) out.push(n.text.trim())
    if (n.kind === "use") walk(fill(comps[str(n.component)]?.tree, isObject(n.with) ? n.with : {}), depth + 1)
    if (Array.isArray(n.children)) n.children.forEach((c) => walk(c, depth + 1))
  }
  walk(tree, 0)
  return out
}

/** The block that owns the page's one h1: none when a library hero writes it; else the first composed section
 * holding a display (a hero first), else the first holding a title. */
export function h1Owner(sections: readonly { block: string; purpose?: unknown; tree?: unknown }[], comps: Record<string, PageComponent> = {}): object | null {
  if (sections.some((s) => s.block === "hero")) return null
  const composed = sections.filter((s) => s.block === "composed")
  const has = (s: (typeof composed)[number], role: string) => textsOf(s.tree, role, comps).length > 0
  return composed.find((s) => s.purpose === "hero" && has(s, "display")) ?? composed.find((s) => has(s, "display")) ?? composed.find((s) => has(s, "title")) ?? null
}

export { S as SPACE_UNITS }
