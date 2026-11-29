// The composition grammar's validator, through validatePage (which wires it in): every error code with its exact JSON
// pointer, every note kind (a note never makes a page invalid), the limits, the components and the assets.
import { describe, expect, it } from "vitest"
import { validatePage } from "../core/validate"
import type { PageIssue } from "../core/types"
import { SPAN, safeHref, safeMedia, slotOf, slotsOf } from "./validate"
import { LIMITS, ROLE_MAX } from "./spec"

const BRAND = { colors: { primary: "#2f5d46", background: "#f3f0e8", surface: "#e9e5da", text: "#1d2420" } }
type Json = Record<string, unknown>

const text = (words: string, role = "body", extra: Json = {}): Json => ({ kind: "text", role, text: words, ...extra })
const place = (col: string, ...children: Json[]): Json => ({ kind: "place", col, children })
const layout = (...places: Json[]): Json => ({ kind: "layout", children: places })
/** A tree that is fine on its own. */
const fine = (): Json => layout(place("1/7", text("One")), place("7/13", text("Two")))
const doc = (sections: Json[], extra: Json = {}): Json => ({ schema: "feather.page/1", brand: BRAND, sections, ...extra })
const composed = (tree: unknown, extra: Json = {}): Json => ({ block: "composed", tree, ...extra })

/** A page with one composed section holding `tree`. */
const check = (tree: unknown, extra: Json = {}) => validatePage(doc([composed(tree)], extra))
const issuesOf = (r: ReturnType<typeof validatePage>): PageIssue[] => (r.ok ? [] : r.issues)
const pairs = (list: PageIssue[] | undefined) => (list ?? []).map((i) => `${i.code} ${i.path}`).sort()
const T = "/sections/0/tree"

/** A chain of `n` stacks ending in one text: the text sits at depth n + 1. */
const nest = (n: number): Json => {
  let tree: Json = text("deep")
  for (let i = 0; i < n; i++) tree = { kind: "stack", children: [tree] }
  return tree
}
const deepPath = (n: number) => T + "/children/0".repeat(n)

describe("compose validator: a tree that is fine", () => {
  it("is ok with no issue and no note", () => {
    const r = check(fine())
    expect(issuesOf(r)).toEqual([])
    expect(r.ok).toBe(true)
    expect(r.notes).toBeUndefined()
  })
})

describe("compose validator: every error code, by its exact pointer", () => {
  const cases: [string, unknown, Json | undefined, string[]][] = [
    ["unknown-kind", { kind: "carousel" }, undefined, [`unknown-kind ${T}/kind`]],
    ["unknown-kind (no kind at all)", { role: "body" }, undefined, [`unknown-kind ${T}/kind`]],
    ["unknown-field on a text", text("Hello", "body", { colour: "red" }), undefined, [`unknown-field ${T}/colour`]],
    ["unknown-field names the props in the message, not a pointer escape", { kind: "stack", children: [text("a")], wobble: 1 }, undefined, [`unknown-field ${T}/wobble`]],
    ["type: a role that is not one", text("Hello", "shout"), undefined, [`type ${T}/role`]],
    ["type: text is not a string (and so missing)", { kind: "text", role: "body", text: 5 }, undefined, [`missing ${T}/text`, `type ${T}/text`]],
    ["type: a node that is not an object", { kind: "stack", children: ["words"] }, undefined, [`type ${T}/children/0`]],
    ["type: children is not a list", { kind: "stack", children: "x" }, undefined, [`type ${T}/children`]],
    ["type: a number out of range", { kind: "shape", seed: 1000 }, undefined, [`type ${T}/seed`]],
    ["type: a bool that is text", { kind: "disclosure", open: "yes", children: [text("Q"), text("A")] }, undefined, [`type ${T}/open`]],
    ["type: a ratio that is not two numbers", { kind: "split", ratio: "wide", children: [text("a"), text("b")] }, undefined, [`type ${T}/ratio`]],
    ["type: columns out of range", { kind: "grid", columns: 9, children: [text("a")] }, undefined, [`type ${T}/columns`]],
    ["type: an unknown breakpoint in columns", { kind: "grid", columns: { watch: 1 }, children: [text("a")] }, undefined, [`unknown-field ${T}/columns/watch`]],
    ["type: rows out of range", { kind: "layout", rows: 13, children: [place("1/7", text("a")), place("7/13", text("b"))] }, undefined, [`type ${T}/rows`]],
    ["type: with is not an object of slots", { kind: "use", component: "Card", with: "x" }, { components: { Card: { slots: [], tree: text("a") } } }, [`type ${T}/with`]],
    ["type: components is not an object", fine(), { components: [] }, ["type /components"]],
    ["type: a component name that is not PascalCase", fine(), { components: { card: { tree: text("a") } } }, ["type /components/card"]],
    ["type: a component that is not an object", fine(), { components: { Card: "x" } }, ["type /components/Card"]],
    ["type: slots that are not names", fine(), { components: { Card: { slots: ["a b"], tree: text("a") } } }, ["type /components/Card/slots"]],
    ["unknown-field on a component", fine(), { components: { Card: { tree: text("a"), colour: 1 } } }, ["unknown-field /components/Card/colour"]],
    ["missing: text without words", { kind: "text", role: "body" }, undefined, [`missing ${T}/text`]],
    ["missing: empty text", text("   "), undefined, [`missing ${T}/text`]],
    ["missing: a place without columns", layout({ kind: "place", children: [text("a")] }, place("7/13", text("b"))), undefined, [`missing ${T}/children/0/col`]],
    ["missing: a pane without its label", { kind: "tabs", children: [{ kind: "pane", children: [text("a")] }, { kind: "pane", label: "B", children: [text("b")] }] }, undefined, [`missing ${T}/children/0/label`]],
    ["missing: media without alt", { kind: "media", src: "/a.jpg" }, undefined, [`missing ${T}/alt`]],
    ["missing: media without a source", { kind: "media", alt: "A harbour" }, undefined, [`missing ${T}`]],
    ["missing: film without alt", { kind: "film", src: "/a.mp4" }, undefined, [`missing ${T}/alt`]],
    ["missing: art without alt", { kind: "art", svg: ART }, undefined, [`missing ${T}/alt`]],
    ["missing: an action without href", { kind: "control", type: "action", label: "Go" }, undefined, [`missing ${T}/href`]],
    ["missing: an action without words", { kind: "control", type: "action", href: "/go" }, undefined, [`missing ${T}/label`]],
    ["missing: a language link without lang", { kind: "control", type: "language", label: "Francais", href: "/fr" }, undefined, [`missing ${T}/lang`]],
    ["missing: a mark with neither text nor src", { kind: "mark" }, undefined, [`missing ${T}`]],
    ["missing: a model scene without its model", { kind: "scene", type: "model" }, undefined, [`missing ${T}/model`]],
    ["missing: a component without its tree", fine(), { components: { Card: { slots: [] } } }, ["missing /components/Card/tree"]],
    ["missing: a composed block without its tree", undefined, undefined, ["missing /sections/0/tree"]],
    ["too-long: a prop over its maximum", { kind: "media", src: "/a.jpg", alt: "x".repeat(301) }, undefined, [`too-long ${T}/alt`]],
    ["too-long: a mark's text", { kind: "mark", text: "x".repeat(41) }, undefined, [`too-long ${T}/text`]],
    ["too-many: components", fine(), { components: Object.fromEntries(Array.from({ length: LIMITS.components + 1 }, (_, i) => [`Comp${i + 1}`, { tree: text("a") }])) }, ["too-many /components"]],
    ["too-many: slots", fine(), { components: { Card: { slots: Array.from({ length: LIMITS.slots + 1 }, (_, i) => `s${i}`), tree: text("a") } } }, ["too-many /components/Card/slots"]],
    ["too-deep: eight levels", nest(7), undefined, [`too-deep ${deepPath(7)}`]],
    ["raw-value: a pixel gap", { kind: "stack", gap: "12px", children: [text("a")] }, undefined, [`raw-value ${T}/gap`]],
    ["raw-value: a hex colour in an enum", text("a", "body", { tone: "#ff0000" }), undefined, [`raw-value ${T}/tone`]],
    ["raw-value: a pixel measurement as a span", layout(place("10px", text("a")), place("7/13", text("b"))), undefined, [`raw-value ${T}/children/0/col`]],
    ["raw-value: a rem gap", { kind: "stack", gap: "2rem", children: [text("a")] }, undefined, [`raw-value ${T}/gap`]],
    ["bad-span: zero start", layout(place("0/3", text("a")), place("7/13", text("b"))), undefined, [`bad-span ${T}/children/0/col`]],
    ["bad-span: a dash", layout(place("2-9", text("a")), place("7/13", text("b"))), undefined, [`bad-span ${T}/children/0/col`]],
    ["bad-span: beyond the 13th line", layout(place("14/15", text("a")), place("7/13", text("b"))), undefined, [`bad-span ${T}/children/0/col`]],
    ["bad-span: a number, not a string", layout({ kind: "place", col: 3, children: [text("a")] }, place("7/13", text("b"))), undefined, [`bad-span ${T}/children/0/col`]],
    ["bad-span: on a phone", layout({ kind: "place", col: "1/7", phone: "x", children: [text("a")] }, place("7/13", text("b"))), undefined, [`bad-span ${T}/children/0/phone`]],
    ["bad-svg: a script", { kind: "art", decorative: true, svg: '<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>' }, undefined, [`bad-svg ${T}/svg`]],
    ["bad-svg: not an svg at all", { kind: "art", decorative: true, svg: "<div>hi</div>" }, undefined, [`bad-svg ${T}/svg`]],
    ["bad-svg: almost empty (one mark)", { kind: "art", decorative: true, svg: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>' }, undefined, [`bad-svg ${T}/svg`]],
    ["bad-svg: faint hairlines on a wide viewBox", { kind: "art", decorative: true, svg: faintSvg() }, undefined, [`bad-svg ${T}/svg`]],
    ["raw-value: art with raw hex colours", { kind: "art", decorative: true, svg: ART.replace('stroke="currentColor"', 'stroke="#ff0000"') }, undefined, [`raw-value ${T}/svg`]],
    ["bad-href: javascript:", { kind: "control", label: "Go", href: "javascript:alert(1)" }, undefined, [`bad-href ${T}/href`]],
    ["bad-href: a protocol-relative URL", { kind: "control", label: "Go", href: "//evil.example" }, undefined, [`bad-href ${T}/href`]],
    ["bad-href: a mark's href", { kind: "mark", text: "Brand", href: "data:text/html,x" }, undefined, [`bad-href ${T}/href`]],
    ["bad-media: a data URL", { kind: "media", alt: "A", src: "data:image/png;base64,AAAA" }, undefined, [`bad-media ${T}/src`]],
    ["bad-media: javascript: as a picture", { kind: "media", alt: "A", src: "javascript:alert(1)" }, undefined, [`bad-media ${T}/src`]],
    ["bad-media: a model that is not a GLB", { kind: "scene", type: "model", model: "/m.png" }, undefined, [`bad-media ${T}/model`]],
    ["bad-media: a bad asset", fine(), { assets: { hero: "javascript:x" } }, ["bad-media /assets/hero"]],
    ["bad-media: a bad asset src", fine(), { assets: { hero: { src: "data:image/png;base64,AA" } } }, ["bad-media /assets/hero/src"]],
    ["bad-media: an asset whose film is unsafe", fine(), { assets: { hero: { src: "/a.jpg", film: "data:video/mp4;base64,AA" } } }, ["bad-media /assets/hero/film"]],
    ["placeholder: a {name} in the words", text("Hello {name}"), undefined, [`placeholder ${T}/text`]],
    ["placeholder: a [Client Name] in the words", text("Built for [Client Name]"), undefined, [`placeholder ${T}/text`]],
    ["placeholder: in a control's label", { kind: "control", label: "Join {brand}", href: "/join" }, undefined, [`placeholder ${T}/label`]],
    ["placeholder: in the alt text", { kind: "media", src: "/a.jpg", alt: "[Photo Description]" }, undefined, [`placeholder ${T}/alt`]],
    ["unknown-component: a use of a component the page lacks", { kind: "use", component: "Nope", with: {} }, undefined, [`unknown-component ${T}/component`]],
    ["unknown-asset: a media slot the page lacks", { kind: "media", alt: "A", src: "{hero_image}" }, undefined, [`unknown-asset ${T}/src`]],
    ["unknown-asset: a double-braced slot", { kind: "media", alt: "A", src: "{{hero_image}}" }, undefined, [`unknown-asset ${T}/src`]],
    ["unknown-asset: a film's poster", { kind: "film", alt: "A", src: "/a.mp4", poster: "{nope}" }, undefined, [`unknown-asset ${T}/poster`]],
    ["unknown-asset: a scene's poster", { kind: "scene", poster: "{nope}" }, undefined, [`unknown-asset ${T}/poster`]],
    ["unknown-asset: a mark's logo", { kind: "mark", text: "B", src: "{logo}" }, undefined, [`unknown-asset ${T}/src`]],
    ["misplaced: a child of a layout that is not a place", layout(text("a"), place("7/13", text("b"))), undefined, [`misplaced ${T}/children/0`]],
    ["misplaced: a place outside a layout", { kind: "stack", children: [place("1/7", text("a"))] }, undefined, [`misplaced ${T}/children/0`]],
    ["misplaced: a pane outside tabs", { kind: "stack", children: [{ kind: "pane", label: "A", children: [text("a")] }] }, undefined, [`misplaced ${T}/children/0`]],
    ["misplaced: a child of tabs that is not a pane", { kind: "tabs", children: [text("a"), { kind: "pane", label: "B", children: [text("b")] }] }, undefined, [`misplaced ${T}/children/0`]],
    ["misplaced: a place as the root", place("1/7", text("a")), undefined, [`misplaced ${T}`]],
    ["unsupported: a leaf with children", { kind: "text", role: "body", text: "a", children: [text("b")] }, undefined, [`unsupported ${T}/children`]],
    ["unsupported: a scene preset of the wrong type", { kind: "scene", type: "particles", preset: "aurora" }, undefined, [`unsupported ${T}/preset`]],
    ["unsupported: a model scene takes no presets", { kind: "scene", type: "model", model: "/m.glb", preset: "dust" }, undefined, [`unsupported ${T}/preset`]],
    ["unsupported: model on a shader scene", { kind: "scene", type: "shader", model: "/m.glb" }, undefined, [`unsupported ${T}/model`]],
    [
      "cycle: a component that uses itself",
      fine(),
      { components: { Loop: { tree: { kind: "stack", children: [{ kind: "use", component: "Loop", with: {} }] } } } },
      ["cycle /components/Loop/tree"],
    ],
    [
      "cycle: two components that use each other",
      fine(),
      {
        components: {
          A: { tree: { kind: "stack", children: [{ kind: "use", component: "B" }] } },
          B: { tree: { kind: "stack", children: [{ kind: "use", component: "A" }] } },
        },
      },
      ["cycle /components/A/tree", "cycle /components/B/tree"],
    ],
    [
      "cycle: through three components",
      fine(),
      {
        components: {
          A: { tree: { kind: "stack", children: [{ kind: "use", component: "B" }] } },
          B: { tree: { kind: "stack", children: [{ kind: "use", component: "C" }] } },
          C: { tree: { kind: "stack", children: [{ kind: "use", component: "A" }] } },
        },
      },
      ["cycle /components/A/tree", "cycle /components/B/tree", "cycle /components/C/tree"],
    ],
    ["unknown-component: inside a component's own tree", fine(), { components: { Card: { tree: { kind: "stack", children: [{ kind: "use", component: "Missing" }] } } } }, ["unknown-component /components/Card/tree/children/0/component"]],
    ["unknown-field on a use", { kind: "use", component: "Card", with: {}, extra: 1 }, { components: { Card: { tree: text("a") } } }, [`unknown-field ${T}/extra`]],
  ]
  it.each(cases)("%s", (_name, tree, extra, expected) => {
    const r = tree === undefined ? validatePage(doc([{ block: "composed" }], extra)) : check(tree, extra)
    expect(r.ok).toBe(false)
    expect(pairs(issuesOf(r))).toEqual([...expected].sort())
  })

  it("covers every code of ComposeIssueCode that the grammar reports as an error", () => {
    const seen = new Set(cases.flatMap(([, , , e]) => e.map((x) => x.split(" ")[0])))
    // too-few, unfilled-slot and unknown-anchor are notes (below); the rest are errors.
    const errors = ["unknown-kind", "unknown-field", "type", "missing", "too-long", "too-many", "too-deep", "raw-value", "bad-span", "bad-svg", "bad-href", "bad-media", "placeholder", "unknown-component", "unknown-asset", "misplaced", "unsupported", "cycle"]
    for (const code of errors) expect(seen.has(code), code).toBe(true)
  })

  it("reports a mark's own wordmark text only once for an unknown asset", () => {
    expect(pairs(issuesOf(check({ kind: "mark", text: "B", src: "{logo}" })))).toEqual([`unknown-asset ${T}/src`])
  })

  it("escapes ~ and / in a prop or component name in the pointer", () => {
    const r = check(fine(), { components: { "A/B": { tree: text("a") } } })
    expect(pairs(issuesOf(r))).toEqual(["type /components/A~1B"])
  })
})

describe("compose validator: notes never make a page invalid", () => {
  const cases: [string, unknown, Json | undefined, string[]][] = [
    ["too-few: an empty stack draws nothing", { kind: "stack" }, undefined, [`too-few ${T}`]],
    ["too-few: a layout with one place", layout(place("1/13", text("alone"))), undefined, [`too-few ${T}/children`]],
    ["too-few: a disclosure with only its summary", { kind: "disclosure", children: [text("Q")] }, undefined, [`too-few ${T}/children`]],
    ["too-long: text over its role's length", text("x".repeat(ROLE_MAX.display + 1), "display"), undefined, [`too-long ${T}/text`]],
    ["too-long: a lede over its length", text("x".repeat(ROLE_MAX.lede + 1), "lede"), undefined, [`too-long ${T}/text`]],
    ["unsupported: capitals on a body", text("shout", "body", { case: "upper" }), undefined, [`unsupported ${T}/case`]],
    ["unsupported: capitals on a display", text("shout", "display", { case: "upper" }), undefined, [`unsupported ${T}/case`]],
    ["unsupported: huge on a body", text("big", "body", { scale: "huge" }), undefined, [`unsupported ${T}/scale`]],
    ["unsupported: poster on an eyebrow", text("big", "eyebrow", { scale: "poster" }), undefined, [`unsupported ${T}/scale`]],
    ["too-many: several displays", { kind: "stack", children: [text("One", "display"), text("Two", "display")] }, undefined, [`too-many ${T}`]],
    ["unknown-anchor: an in-page link to nothing", { kind: "control", label: "Go", href: "#missing" }, undefined, [`unknown-anchor ${T}/href`]],
    [
      "unfilled-slot: a use that leaves a slot empty",
      { kind: "use", component: "Card", with: { heading: "Hi" } },
      { components: { Card: { slots: ["heading", "note"], tree: { kind: "stack", children: [text("{heading}", "title"), text("{note}")] } } } },
      [`unfilled-slot ${T}/with`],
    ],
    [
      "unfilled-slot: a use with no with at all",
      { kind: "use", component: "Card" },
      { components: { Card: { slots: ["heading"], tree: text("{heading}", "title") } } },
      [`unfilled-slot ${T}/with`],
    ],
    [
      "too-long: a slot filled over the role it lands in",
      { kind: "use", component: "Card", with: { heading: "x".repeat(ROLE_MAX.title + 1) } },
      { components: { Card: { slots: ["heading"], tree: text("{heading}", "title") } } },
      [`too-long ${T}/with/heading`],
    ],
    [
      "unknown-anchor: a slot that fills a link to nothing",
      { kind: "use", component: "Btn", with: { url: "#nowhere" } },
      { components: { Btn: { slots: ["url"], tree: { kind: "control", label: "Go", href: "{url}" } } } },
      [`unknown-anchor ${T}/with/url`],
    ],
  ]
  it.each(cases)("%s", (_name, tree, extra, expected) => {
    const r = check(tree, extra)
    expect(issuesOf(r)).toEqual([])
    expect(r.ok).toBe(true)
    expect(pairs(r.notes)).toEqual([...expected].sort())
  })

  it("a long text inside a component's own tree is a note, a slot there is not held to a length", () => {
    const r = check(fine(), { components: { Card: { slots: ["a"], tree: text("{a}", "display") } } })
    expect(r.ok).toBe(true)
    expect(r.notes).toBeUndefined()
  })

  it("words around a slot are the component's: only a whole-text slot is held to the role", () => {
    const r = check(
      { kind: "use", component: "Card", with: { who: "x".repeat(ROLE_MAX.eyebrow + 5) } },
      { components: { Card: { slots: ["who"], tree: text("Made by {who}", "eyebrow") } } },
    )
    expect(r.ok).toBe(true)
    expect(r.notes).toBeUndefined()
  })

  it("a slot filled with an asset slot is fine when the asset exists", () => {
    const r = check(
      { kind: "use", component: "Pic", with: { pic: "{hero}" } },
      { assets: { hero: "/h.jpg" }, components: { Pic: { slots: ["pic"], tree: { kind: "media", alt: "A", src: "{pic}" } } } },
    )
    expect(issuesOf(r)).toEqual([])
  })
})

describe("compose validator: the schema gate", () => {
  it("needs-schema-1: a composed block on a feather.page/0 page", () => {
    const r = validatePage({ ...doc([composed(fine())]), schema: "feather.page/0" })
    expect(r.ok).toBe(false)
    expect(pairs(issuesOf(r))).toEqual(["needs-schema-1 /sections/0/block"])
  })
  it("needs-schema-1: a foundation block on a feather.page/0 page", () => {
    const r = validatePage({ ...doc([{ block: "foundation" }]), schema: "feather.page/0" })
    expect(pairs(issuesOf(r))).toEqual(["needs-schema-1 /sections/0/block"])
  })
  it("needs-schema-1: components and assets are page edges of /1", () => {
    const r = validatePage({ ...doc([{ block: "statement", title: "Hello there" }]), schema: "feather.page/0", components: {}, assets: {} })
    expect(pairs(issuesOf(r))).toEqual(["needs-schema-1 /assets", "needs-schema-1 /components"])
  })
  it("a feather.page/1 page takes a composed block and a foundation", () => {
    const r = validatePage(doc([composed(fine()), { block: "foundation" }]))
    expect(issuesOf(r)).toEqual([])
    expect(r.ok).toBe(true)
  })
  it("one foundation a page", () => {
    const r = validatePage(doc([composed(fine()), { block: "foundation" }, { block: "foundation" }]))
    expect(pairs(issuesOf(r))).toEqual(["too-many /sections"])
  })
  it("a composed block takes only its own fields", () => {
    const r = validatePage(doc([composed(fine(), { wobble: 1 })]))
    expect(pairs(issuesOf(r))).toEqual(["unknown-field /sections/0/wobble"])
  })
  it("a composed block's purpose, title and loudness are checked", () => {
    expect(issuesOf(validatePage(doc([composed(fine(), { purpose: "hero", title: "Top", loudness: 2 })])))).toEqual([])
    expect(pairs(issuesOf(validatePage(doc([composed(fine(), { loudness: 4 })]))))).toEqual(["out-of-range /sections/0/loudness"])
  })
})

describe("compose validator: limits", () => {
  it("depth: seven levels is fine, the eighth is too-deep", () => {
    expect(issuesOf(check(nest(6)))).toEqual([]) // text at depth 7
    const r = check(nest(7)) // text at depth 8
    expect(pairs(issuesOf(r))).toEqual([`too-deep ${deepPath(7)}`])
  })
  it("depth: reports the first node too deep, never every level below it", () => {
    const r = check(nest(7))
    expect(issuesOf(r).filter((i) => i.code === "too-deep")).toHaveLength(1)
  })
  it("nodes: 48 is fine, 49 is too-many", () => {
    const many = (n: number): Json => ({ kind: "stack", children: Array.from({ length: n - 1 }, (_, i) => text(`line ${i}`)) })
    expect(LIMITS.nodes).toBe(48)
    expect(issuesOf(check(many(48)))).toEqual([])
    expect(pairs(issuesOf(check(many(49))))).toEqual([`too-many ${T}`])
  })
  it("nodes: counted over the whole tree, not a level", () => {
    const row = (): Json => ({ kind: "stack", children: [text("a"), text("b"), text("c"), text("d"), text("e")] }) // 6 nodes
    const r = check({ kind: "stack", children: Array.from({ length: 8 }, row) }) // 1 + 8 * 6 = 49
    expect(pairs(issuesOf(r))).toEqual([`too-many ${T}`])
  })
  it("nodes: each section has its own count", () => {
    const stack = (n: number): Json => ({ kind: "stack", children: Array.from({ length: n - 1 }, (_, i) => text(`l${i}`)) })
    expect(issuesOf(validatePage(doc([composed(stack(48)), composed(stack(48))])))).toEqual([])
  })
  it("components: twelve is fine, thirteen is too-many", () => {
    const comps = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`Comp${i + 1}`, { tree: text("a") }]))
    expect(issuesOf(check(fine(), { components: comps(12) }))).toEqual([])
    expect(pairs(issuesOf(check(fine(), { components: comps(13) })))).toEqual(["too-many /components"])
  })
  it("slots: twelve is fine", () => {
    const slots = Array.from({ length: 12 }, (_, i) => `s${i}`)
    expect(issuesOf(check(fine(), { components: { Card: { slots, tree: text("a") } } }))).toEqual([])
  })
  it("a component's tree is held to the node and depth limits too", () => {
    const r = check(fine(), { components: { Deep: { tree: nest(7) } } })
    expect(pairs(issuesOf(r))).toEqual([`too-deep /components/Deep/tree${"/children/0".repeat(7)}`])
  })
})

describe("compose validator: components", () => {
  const card = { slots: ["heading", "body"], tree: { kind: "stack", children: [text("{heading}", "title"), text("{body}")] } }
  it("a component used with every slot filled is fine", () => {
    const r = check({ kind: "use", component: "Card", with: { heading: "Tide", body: "Reading at six." } }, { components: { Card: card } })
    expect(issuesOf(r)).toEqual([])
    expect(r.notes).toBeUndefined()
  })
  it("a component may use another, in a line", () => {
    const comps = { Outer: { tree: { kind: "stack", children: [{ kind: "use", component: "Inner" }] } }, Inner: { tree: text("in") } }
    expect(issuesOf(check(fine(), { components: comps }))).toEqual([])
  })
  it("a component's about is a short line", () => {
    expect(pairs(issuesOf(check(fine(), { components: { Card: { ...card, about: "x".repeat(201) } } })))).toEqual(["type /components/Card/about"])
  })
  it("a placeholder in a slot's fill is an error at the slot", () => {
    const r = check({ kind: "use", component: "Card", with: { heading: "[Client Name]", body: "ok" } }, { components: { Card: card } })
    expect(pairs(issuesOf(r))).toEqual([`placeholder ${T}/with/heading`])
  })
  it("a slot that fills a picture takes a path, an https URL or an asset", () => {
    const pic = { slots: ["pic"], tree: { kind: "media", alt: "A", src: "{pic}" } }
    expect(pairs(issuesOf(check({ kind: "use", component: "Pic", with: { pic: "data:x" } }, { components: { Pic: pic } })))).toEqual([`bad-media ${T}/with/pic`])
    expect(pairs(issuesOf(check({ kind: "use", component: "Pic", with: { pic: "{nope}" } }, { components: { Pic: pic } })))).toEqual([`unknown-asset ${T}/with/pic`])
    expect(issuesOf(check({ kind: "use", component: "Pic", with: { pic: "/a.jpg" } }, { components: { Pic: pic } }))).toEqual([])
  })
  it("a slot that fills a link takes a safe href", () => {
    const btn = { slots: ["url"], tree: { kind: "control", label: "Go", href: "{url}" } }
    expect(pairs(issuesOf(check({ kind: "use", component: "Btn", with: { url: "javascript:alert(1)" } }, { components: { Btn: btn } })))).toEqual([`bad-href ${T}/with/url`])
  })
  it("a slot is filled with text or a number, nothing else", () => {
    const r = check({ kind: "use", component: "Card", with: { heading: { x: 1 }, body: 3 } }, { components: { Card: card } })
    expect(pairs(issuesOf(r))).toEqual([`type ${T}/with/heading`])
  })
  it("the slots of a tree are the {names} in any string, once, in order", () => {
    expect(slotsOf({ a: "{one} and {{two}}", b: [{ c: "{one}" }, "{three}"] })).toEqual(["one", "two", "three"])
  })
})

describe("compose validator: assets", () => {
  it("a media slot that the page's assets hold is fine, single or double braced", () => {
    const tree = layout(place("1/7", { kind: "media", alt: "A", src: "{hero_image}" }), place("7/13", { kind: "media", alt: "B", src: "{{hero_image}}" }))
    expect(issuesOf(check(tree, { assets: { hero_image: { src: "/h.jpg", alt: "A harbour" } } }))).toEqual([])
  })
  it("an asset is a path, an https URL or { src, alt, poster, film }", () => {
    expect(issuesOf(check(fine(), { assets: { a: "/a.jpg", b: "https://x.example/b.jpg", c: { src: "/c.jpg", alt: "C", poster: "/p.jpg", film: "/c.mp4", decorative: true, sources: [] } } }))).toEqual([])
  })
  it("an asset's name is a word", () => {
    expect(pairs(issuesOf(check(fine(), { assets: { "1bad": "/a.jpg" } })))).toEqual(["type /assets/1bad"])
  })
  it("an asset that is itself a {slot} is refused", () => {
    expect(pairs(issuesOf(check(fine(), { assets: { a: "{b}" } })))).toEqual(["bad-media /assets/a"])
  })
  it("an asset with an unknown field or a non-text alt", () => {
    expect(pairs(issuesOf(check(fine(), { assets: { a: { src: "/a.jpg", colour: "red", alt: 3 } } })))).toEqual(["type /assets/a/alt", "unknown-field /assets/a/colour"])
  })
  it("assets is an object", () => {
    expect(pairs(issuesOf(check(fine(), { assets: [] })))).toEqual(["type /assets"])
  })
  it("an asset used by a film's poster and a scene's poster and model resolves", () => {
    const tree = layout(place("1/7", { kind: "film", alt: "F", src: "{reel}", poster: "{still}" }), place("7/13", { kind: "scene", type: "model", model: "{glb}", poster: "{still}" }))
    expect(issuesOf(check(tree, { assets: { reel: "/r.mp4", still: "/s.jpg", glb: "/m.glb" } }))).toEqual([])
  })
})

describe("compose validator: in-page anchors", () => {
  const link = (href: string): Json => ({ kind: "control", label: "Go", href })
  const two = (id?: string) => validatePage(doc([composed(link("#about")), composed(fine(), id ? { id } : {})]))
  it("a link to a block that is there is fine, wherever the block sits", () => {
    const r = two("about")
    expect(issuesOf(r)).toEqual([])
    expect(r.notes).toBeUndefined()
  })
  it("a link to a missing id is a note, and the page stays ok", () => {
    const r = two()
    expect(r.ok).toBe(true)
    expect(pairs(r.notes)).toEqual(["unknown-anchor /sections/0/tree/href"])
  })
  it("#top is always fine, with or without an id of that name", () => {
    expect(validatePage(doc([composed(link("#top"))])).notes).toBeUndefined()
    expect(validatePage(doc([composed(link("#top"), { id: "top" })])).notes).toBeUndefined()
  })
  it("a bare # is fine", () => {
    expect(validatePage(doc([composed(link("#"))])).notes).toBeUndefined()
  })
  it("a link to a library block's id is fine", () => {
    const r = validatePage(doc([composed(link("#work")), { block: "statement", id: "work", title: "Selected things" }]))
    expect(r.notes).toBeUndefined()
  })
  it("a link in a nav's children is checked as any other", () => {
    const r = check({ kind: "nav", children: [link("#a"), link("#b")] })
    expect(pairs(r.notes)).toEqual([`unknown-anchor ${T}/children/0/href`, `unknown-anchor ${T}/children/1/href`])
  })
  it("a link out of the page is never an anchor note", () => {
    expect(check(link("/about")).notes).toBeUndefined()
    expect(check(link("https://example.com/#x")).notes).toBeUndefined()
  })
})

describe("compose validator: the span grammar", () => {
  const withCol = (col: string) => issuesOf(check(layout(place(col, text("a")), place("7/13", text("b")))))
  it.each(["2/9", "1/-1", "3/span 4", "1/13", " 2 / 9 ", "12/span 1", "5/5", "13/1"])("%s is valid", (v) => {
    expect(withCol(v)).toEqual([])
    expect(SPAN.test(v)).toBe(true)
  })
  it.each(["0/3", "2-9", "14/15", "3/span 13", "3/span 0", "", "a/b", "2/", "/9", "2/9/3", "-1/3", "span 3", "1/-2", "2 9"])("%s is invalid", (v) => {
    expect(pairs(withCol(v))).toEqual([`bad-span ${T}/children/0/col`])
    expect(SPAN.test(v)).toBe(false)
  })
  it("a row takes the same grammar", () => {
    const r = check(layout({ kind: "place", col: "1/7", row: "0/2", children: [text("a")] }, place("7/13", text("b"))))
    expect(pairs(issuesOf(r))).toEqual([`bad-span ${T}/children/0/row`])
  })
})

describe("compose validator: helpers", () => {
  it("safeHref allows the page's links and never a script", () => {
    for (const v of ["https://a.example", "http://a.example", "mailto:a@b.c", "tel:+4412345", "#x", "/path", "./a", "../a", "about"]) expect(safeHref(v), v).toBe(true)
    for (const v of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "vbscript:x", "//evil.example", ""]) expect(safeHref(v), v).toBe(false)
  })
  it("safeMedia allows paths, https URLs and slots, never a script or data URL", () => {
    for (const v of ["/a.jpg", "./a.jpg", "a.jpg", "https://a.example/a.jpg", "{hero}", "{{hero}}"]) expect(safeMedia(v), v).toBe(true)
    for (const v of ["data:image/png;base64,AA", "javascript:x", "//evil/a.jpg"]) expect(safeMedia(v), v).toBe(false)
  })
  it("safeMedia refuses a plain http URL (media is a path or https)", () => {
    expect(safeMedia("http://a.example/a.jpg")).toBe(false)
  })
  it("safeMedia refuses other schemes (ftp:, blob:, file:)", () => {
    for (const v of ["ftp://a.example/a.jpg", "blob:https://a.example/x", "file:///etc/passwd"]) expect(safeMedia(v), v).toBe(false)
  })
  it("a media src over plain http is bad-media", () => {
    expect(pairs(issuesOf(check({ kind: "media", alt: "A", src: "http://example.com/a.jpg" })))).toEqual([`bad-media ${T}/src`])
  })
  it("a percentage is a raw value", () => {
    expect(pairs(issuesOf(check({ kind: "stack", gap: "50%", children: [text("a")] })))).toEqual([`raw-value ${T}/gap`])
  })
  it("slotOf names the slot of a value that is only a slot", () => {
    expect(slotOf("{hero_image}")).toBe("hero_image")
    expect(slotOf("{{ hero_image }}")).toBe("hero_image")
    expect(slotOf("a {hero_image}")).toBeNull()
    expect(slotOf(3)).toBeNull()
  })
})

// ---- fixtures -----------------------------------------------------------------------------------------------------

/** A drawing with three marks, coloured with currentColor. */
const ART = '<svg viewBox="0 0 100 100"><circle cx="30" cy="30" r="20" fill="none" stroke="currentColor" stroke-width="4"/><path d="M10 80 L90 80" stroke="currentColor" stroke-width="4"/><rect x="40" y="40" width="30" height="30" fill="none" stroke="currentColor" stroke-width="4"/></svg>'

/** Hairlines on a 2100-wide viewBox: they vanish once scaled down. */
function faintSvg(): string {
  return '<svg viewBox="0 0 2100 1000"><path d="M0 0 L2100 1000" stroke="currentColor" stroke-width="1" fill="none"/><path d="M0 500 L2100 500" stroke="currentColor" stroke-width="1" fill="none"/><line x1="0" y1="900" x2="2100" y2="900" stroke="currentColor" stroke-width="1"/></svg>'
}
