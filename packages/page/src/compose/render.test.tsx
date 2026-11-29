// The composed section's renderer and its floors: what the page keeps whatever the writer wrote (one h1, one primary
// action a section, words above pictures and over three columns, 44px controls, nothing printed from an unfilled slot,
// no link to nowhere, real tabs and disclosures), by rendering whole pages through FeatherPage.
import fs from "node:fs"
import path from "node:path"
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { FeatherPage } from "../render"
import { validatePage } from "../core/validate"
import type { PageDocument } from "../core/types"
import type { ComposeNode } from "./types"
import { fill, h1Owner, phoneCols, resolveMedia, spanOf, wordsCols } from "./render"

const BRAND = { colors: { background: "#F1F3EF", surface: "#E3E8E4", text: "#14221F", primary: "#0F6B73", primaryText: "#FFFFFF", accent: "#D75E32", mutedForeground: "#546263", destructive: "#972112" }, name: "Fernbank", typography: { fontFamily: { display: "Geist", body: "Geist" } } }
type Json = Record<string, unknown>

const text = (words: string, role = "body", extra: Json = {}): Json => ({ kind: "text", role, text: words, ...extra })
const place = (col: string, children: Json | Json[], extra: Json = {}): Json => ({ kind: "place", col, children: Array.isArray(children) ? children : [children], ...extra })
const layout = (...places: Json[]): Json => ({ kind: "layout", children: places })
const stack = (...children: Json[]): Json => ({ kind: "stack", children })
const action = (label: string, href: string, extra: Json = {}): Json => ({ kind: "control", type: "action", label, href, ...extra })
const composed = (tree: Json, extra: Json = {}): Json => ({ block: "composed", tree, ...extra })
const doc = (sections: Json[], extra: Json = {}): PageDocument => ({ schema: "feather.page/1", brand: BRAND, sections, ...extra }) as unknown as PageDocument

/** Validated (the page must be ok), then rendered on the server. */
function html(sections: Json[], extra: Json = {}): string {
  const page = doc(sections, extra)
  const r = validatePage(page)
  if (!r.ok) throw new Error(`invalid page:\n${r.issues.map((i) => `${i.code} ${i.path}`).join("\n")}`)
  return renderToStaticMarkup(<FeatherPage page={page} />)
}
/** Rendered as written, with no validation: what the floors do with what a validator would have refused. */
const raw = (sections: Json[], extra: Json = {}) => renderToStaticMarkup(<FeatherPage page={doc(sections, extra)} />)
const dom = (markup: string): HTMLElement => {
  const d = document.createElement("div")
  d.innerHTML = markup
  return d
}
const at = (root: ParentNode, pointer: string) => root.querySelector(`[data-cx="${pointer}"]`) as HTMLElement | null
const cssVar = (el: Element | null, name: string) => new RegExp(`${name.replace(/[-]/g, "\\-")}:\\s*([^;]+)`).exec(el?.getAttribute("style") ?? "")?.[1].trim()
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length
const heading = (root: ParentNode, pointer: string) => at(root, pointer)?.tagName.toLowerCase()

const HERO = (extra: Json = {}): Json => composed(layout(place("1/9", stack(text("Low tide, every morning", "display"), text("Swim with us.", "lede"))), place("9/13", text("Since 2009", "label"))), { purpose: "hero", ...extra })

describe("headings: one h1 a page, derived", () => {
  it("the composed hero's display is the page's only h1", () => {
    const out = html([HERO(), composed(layout(place("1/7", text("Our story", "title")), place("7/13", text("Told slowly"))))])
    expect(count(out, /<h1\b/g)).toBe(1)
    const root = dom(out)
    expect(root.querySelector("h1")?.textContent).toBe("Low tide, every morning")
    expect(heading(root, "/sections/0/tree/children/0/children/0/children/0")).toBe("h1")
  })
  it("a later display or title is h2, the next in the same section h3", () => {
    const out = html([HERO(), composed(stack(text("Our story", "display"), text("A second heading", "title")), { purpose: "story" })])
    const root = dom(out)
    expect(heading(root, "/sections/1/tree/children/0")).toBe("h2")
    expect(heading(root, "/sections/1/tree/children/1")).toBe("h3")
    expect(count(out, /<h1\b/g)).toBe(1)
  })
  it("the hero's second heading is h3, never a second h1", () => {
    const out = html([composed(stack(text("The headline", "display"), text("A title", "title")), { purpose: "hero" })])
    const root = dom(out)
    expect(heading(root, "/sections/0/tree/children/0")).toBe("h1")
    expect(heading(root, "/sections/0/tree/children/1")).toBe("h3")
  })
  it("a section that is not the hero owns the h1 when the hero has no display", () => {
    const out = html([composed(stack(text("Just a line"), action("Go", "#top")), { purpose: "hero" }), composed(stack(text("The idea", "display")), { purpose: "story" })])
    expect(count(out, /<h1\b/g)).toBe(1)
    expect(heading(dom(out), "/sections/1/tree/children/0")).toBe("h1")
  })
  it("the hero's display wins over an earlier section's display", () => {
    const out = html([composed(stack(text("Earlier", "display")), { purpose: "story" }), HERO()])
    const root = dom(out)
    expect(root.querySelector("h1")?.textContent).toBe("Low tide, every morning")
    expect(heading(root, "/sections/0/tree/children/0")).toBe("h2")
  })
  it("with no display anywhere, the first title is the h1", () => {
    const out = html([composed(stack(text("Only a title", "title"), text("Another", "title")))])
    const root = dom(out)
    expect(heading(root, "/sections/0/tree/children/0")).toBe("h1")
    expect(heading(root, "/sections/0/tree/children/1")).toBe("h3")
  })
  it("a library hero writes the h1, so no composed display is one", () => {
    const out = html([{ block: "hero", title: "Fernbank, a studio" }, composed(stack(text("A display of ours", "display"), text("More", "title")), { purpose: "story" })])
    expect(count(out, /<h1\b/g)).toBe(1)
    expect(out).toMatch(/<h1\b[^>]*>[^<]*Fernbank, a studio/)
    expect(heading(dom(out), "/sections/1/tree/children/0")).toBe("h2")
    expect(heading(dom(out), "/sections/1/tree/children/1")).toBe("h3")
  })
  it("a page of composed sections with no heading writes no h1 and no heading from body words", () => {
    const out = html([composed(stack(text("Words only"), text("A note", "caption")))])
    expect(count(out, /<h[1-6]\b/g)).toBe(0)
  })
  it("a heading inside a component takes its place in the section's order", () => {
    const comps = { Card: { slots: ["head"], tree: stack(text("{head}", "title")) } }
    const out = html([composed(stack(text("Lead", "display"), { kind: "use", component: "Card", with: { head: "Inside" } }), { purpose: "hero" })], { components: comps })
    const root = dom(out)
    expect(root.querySelector("h1")?.textContent).toBe("Lead")
    expect(count(out, /<h1\b/g)).toBe(1)
    expect(root.querySelector('[data-component="Card"] h3')?.textContent).toBe("Inside")
  })
  it("h1Owner: none when a library hero exists, else the hero's display, else the first display, else the first title", () => {
    const hero = { block: "composed", purpose: "hero", tree: text("H", "display") }
    const story = { block: "composed", purpose: "story", tree: text("S", "display") }
    const titled = { block: "composed", purpose: "story", tree: text("T", "title") }
    expect(h1Owner([{ block: "hero" }, hero])).toBeNull()
    expect(h1Owner([story, hero])).toBe(hero)
    expect(h1Owner([titled, story])).toBe(story)
    expect(h1Owner([titled])).toBe(titled)
    expect(h1Owner([{ block: "composed", tree: text("b") }])).toBeNull()
    expect(h1Owner([{ block: "statement" }])).toBeNull()
  })
  it("h1Owner reads a display that a component's slot fills", () => {
    const comps = { Head: { tree: text("{t}", "display") as unknown as ComposeNode } }
    const s = { block: "composed", purpose: "hero", tree: { kind: "use", component: "Head", with: { t: "Filled" } } }
    expect(h1Owner([s], comps)).toBe(s)
    expect(h1Owner([{ ...s, tree: { kind: "use", component: "Head", with: {} } }], comps)).toBeNull()
  })
})

describe("one primary action a section", () => {
  it("a second primary in a section is drawn secondary", () => {
    const out = html([composed(stack(action("Book", "/book", { emphasis: "primary" }), action("Call", "/call", { emphasis: "primary" }), action("Read", "/read", { emphasis: "primary" })))])
    const root = dom(out)
    expect(at(root, "/sections/0/tree/children/0")?.getAttribute("data-emphasis")).toBe("primary")
    expect(at(root, "/sections/0/tree/children/1")?.getAttribute("data-emphasis")).toBe("secondary")
    expect(at(root, "/sections/0/tree/children/2")?.getAttribute("data-emphasis")).toBe("secondary")
    expect(root.querySelectorAll('[data-emphasis="primary"]')).toHaveLength(1)
  })
  it("the count crosses frames, clusters and components of the section", () => {
    const comps = { Cta: { tree: action("In a part", "/x", { emphasis: "primary" }) } }
    const out = html([composed(stack(action("First", "/a", { emphasis: "primary" }), { kind: "frame", children: [{ kind: "cluster", children: [action("Second", "/b", { emphasis: "primary" })] }] }, { kind: "use", component: "Cta" }))], { components: comps })
    expect(dom(out).querySelectorAll('[data-emphasis="primary"]')).toHaveLength(1)
  })
  it("each section has one of its own", () => {
    const out = html([composed(stack(action("A", "/a", { emphasis: "primary" }))), composed(stack(action("B", "/b", { emphasis: "primary" })))])
    expect(dom(out).querySelectorAll('[data-emphasis="primary"]')).toHaveLength(2)
  })
  it("secondary and text actions never count against the one", () => {
    const out = html([composed(stack(action("A", "/a", { emphasis: "secondary" }), action("B", "/b", { emphasis: "text" }), action("C", "/c", { emphasis: "primary" })))])
    expect(dom(out).querySelectorAll('[data-emphasis="primary"]')).toHaveLength(1)
  })
  it("an action with no emphasis is secondary", () => {
    expect(dom(html([composed(stack(action("A", "/a")))])).querySelector(".cx-control")?.getAttribute("data-emphasis")).toBe("secondary")
  })
  it("an action's words are its label, and an outside link takes the arrow glyph", () => {
    const out = dom(html([composed(stack(action("Read more", "https://example.com/a"), action("Stay", "/a")))]))
    expect(out.querySelectorAll(".cx-control")[0].querySelector("svg")).toBeTruthy()
    expect(out.querySelectorAll(".cx-control")[1].querySelector("svg")).toBeNull()
    expect(out.querySelector(".cx-control span")?.textContent).toBe("Read more")
  })
})

describe("words keep their columns", () => {
  const col = (n: number, spec: string, children: Json | Json[] = text("Words"), extra: Json = {}) => {
    const out = dom(raw([composed(layout(place(spec, children, extra), place("7/13", text("Other"))))]))
    return at(out, `/sections/0/tree/children/${n}`)
  }
  it("a place with words on one column renders with at least three", () => {
    expect(cssVar(col(0, "2/3"), "--cx-col")).toBe("2 / 5")
    expect(cssVar(col(0, "1/2"), "--cx-col")).toBe("1 / 4")
    expect(cssVar(col(0, "3/span 1"), "--cx-col")).toBe("3 / 6")
  })
  it("two columns become three", () => {
    expect(cssVar(col(0, "4/6"), "--cx-col")).toBe("4 / 7")
  })
  it("at the right edge the three columns end at the last line", () => {
    expect(cssVar(col(0, "12/13"), "--cx-col")).toBe("10 / 13")
    expect(cssVar(col(0, "11/13"), "--cx-col")).toBe("10 / 13")
  })
  it("three or more are kept as written", () => {
    expect(cssVar(col(0, "2/5"), "--cx-col")).toBe("2 / 5")
    expect(cssVar(col(0, "1/-1"), "--cx-col")).toBe("1 / 13")
    expect(cssVar(col(0, "3/span 6"), "--cx-col")).toBe("3 / 9")
  })
  it("a place with a shape or a picture only is left as narrow as written", () => {
    expect(cssVar(col(0, "2/3", { kind: "shape", form: "ring" }), "--cx-col")).toBe("2 / 3")
    expect(cssVar(col(0, "2/3", { kind: "media", src: "/a.jpg", alt: "A" }), "--cx-col")).toBe("2 / 3")
  })
  it("a control or a mark are words too", () => {
    expect(cssVar(col(0, "2/3", action("Go", "/go")), "--cx-col")).toBe("2 / 5")
    expect(cssVar(col(0, "2/3", { kind: "mark", text: "Fern" }), "--cx-col")).toBe("2 / 5")
  })
  it("words found through a nested stack and a component count", () => {
    const comps = { Line: { tree: text("{w}") } }
    const out = dom(raw([composed(layout(place("2/3", stack({ kind: "use", component: "Line", with: { w: "x" } })), place("7/13", text("o"))))], { components: comps }))
    expect(cssVar(at(out, "/sections/0/tree/children/0"), "--cx-col")).toBe("2 / 5")
  })
  it("on a phone, words take at least three of four columns, else the whole width", () => {
    expect(cssVar(col(0, "1/7", text("W"), { phone: "1/2" }), "--cx-pcol")).toBe("1 / 5")
    expect(cssVar(col(0, "1/7", text("W"), { phone: "2/4" }), "--cx-pcol")).toBe("1 / 5")
    expect(cssVar(col(0, "1/7", text("W"), { phone: "1/4" }), "--cx-pcol")).toBe("1 / 4")
    expect(cssVar(col(0, "1/7", text("W"), { phone: "2/span 3" }), "--cx-pcol")).toBe("2 / 5")
    expect(cssVar(col(0, "1/7", text("W"), { phone: "1/-1" }), "--cx-pcol")).toBe("1 / 5")
  })
  it("a phone span defaults to the whole width", () => {
    expect(cssVar(col(0, "1/7"), "--cx-pcol")).toBe("1 / 5")
  })
  it("a picture alone keeps a narrow phone span", () => {
    expect(cssVar(col(0, "1/7", { kind: "media", src: "/a.jpg", alt: "A" }, { phone: "1/2" }), "--cx-pcol")).toBe("1 / 2")
  })
  it("wordsCols, phoneCols and spanOf, directly", () => {
    expect(wordsCols([2, 3], true)).toEqual([2, 5])
    expect(wordsCols([2, 3], false)).toEqual([2, 3])
    expect(wordsCols([11, 12], true)).toEqual([10, 13])
    expect(phoneCols("1/2", true)).toEqual([1, 5])
    expect(phoneCols("1/2", false)).toEqual([1, 2])
    expect(phoneCols(undefined, true)).toEqual([1, 5])
    expect(spanOf("2/9")).toEqual([2, 9])
    expect(spanOf("1/-1")).toEqual([1, 13])
    expect(spanOf("3/span 4")).toEqual([3, 7])
    expect(spanOf("1/-1", 4)).toEqual([1, 5])
    expect(spanOf("0/3")).toBeNull()
    expect(spanOf("9/3")).toBeNull()
    expect(spanOf("14/15")).toBeNull()
    expect(spanOf("2-9")).toBeNull()
    expect(spanOf(undefined)).toBeNull()
  })
  it("a place with words is lifted above a picture; a picture's place is not", () => {
    const out = dom(raw([composed(layout(place("1/7", { kind: "media", src: "/a.jpg", alt: "A" }, { z: 5 }), place("1/7", text("Over it"), { z: 0 })))]))
    expect(Number(cssVar(at(out, "/sections/0/tree/children/1"), "--cx-z"))).toBeGreaterThan(Number(cssVar(at(out, "/sections/0/tree/children/0"), "--cx-z")))
    expect(at(out, "/sections/0/tree/children/1")?.hasAttribute("data-words")).toBe(true)
    expect(at(out, "/sections/0/tree/children/0")?.hasAttribute("data-words")).toBe(false)
  })
  it("a turned place of ±90 sets its words vertically and a smaller turn is a rotation", () => {
    const vertical = col(0, "1/4", text("Side"), { rotate: -90 })
    expect(vertical?.getAttribute("data-vertical")).toBe("up")
    expect(col(0, "1/4", text("Side"), { rotate: 90 })?.getAttribute("data-vertical")).toBe("down")
    const turned = col(0, "1/4", text("Tilt"), { rotate: -6 })
    expect(turned?.hasAttribute("data-turned")).toBe(true)
    expect(cssVar(turned, "--cx-rot")).toBe("-6deg")
    expect(cssVar(col(0, "1/4", text("Flat")), "--cx-rot")).toBeUndefined()
  })
  it("a rotate that is not on the list is ignored", () => {
    expect(col(0, "1/4", text("x"), { rotate: 45 })?.hasAttribute("data-turned")).toBe(false)
  })
})

describe("phone reading order", () => {
  const order = (places: Json[]) => {
    const out = dom(raw([composed(layout(...places))]))
    return places.map((_, i) => cssVar(at(out, `/sections/0/tree/children/${i}`), "--cx-order"))
  }
  it("sorts by row, then by column", () => {
    // written: A (row 3), B (row 1, col 7), C (row 1, col 1), D (row 2)
    const ranks = order([place("1/7", text("A"), { row: "3/4" }), place("7/13", text("B"), { row: "1/2" }), place("1/7", text("C"), { row: "1/2" }), place("1/13", text("D"), { row: "2/3" })])
    expect(ranks).toEqual(["3", "1", "0", "2"])
  })
  it("ties keep the order as written", () => {
    expect(order([place("1/7", text("A"), { row: "1/2" }), place("1/7", text("B"), { row: "1/2" })])).toEqual(["0", "1"])
  })
  it("with no row on some place, the order is as written", () => {
    expect(order([place("7/13", text("A"), { row: "2/3" }), place("1/7", text("B")), place("1/7", text("C"), { row: "1/2" })])).toEqual(["0", "1", "2"])
  })
  it("a row given as span is read by its start", () => {
    expect(order([place("1/7", text("A"), { row: "2/span 2" }), place("1/7", text("B"), { row: "1/span 1" })])).toEqual(["1", "0"])
  })
})

describe("layers: words over a picture", () => {
  const layers = (children: Json[], extra: Json = {}) => dom(html([composed({ kind: "layers", ...extra, children })])).querySelector(".cx-layers") as HTMLElement
  it("get a scrim, and the words' layer is marked", () => {
    const el = layers([{ kind: "media", src: "/a.jpg", alt: "A harbour" }, stack(text("Over the water", "display"))])
    expect(el.hasAttribute("data-scrim")).toBe(true)
    expect(el.querySelector(".cx-scrim")?.getAttribute("aria-hidden")).toBe("true")
    const layer = el.querySelectorAll(".cx-layer")
    expect(layer[0].hasAttribute("data-words")).toBe(false)
    expect(layer[0].hasAttribute("data-back")).toBe(true)
    expect(layer[1].hasAttribute("data-words")).toBe(true)
  })
  it("a film or a scene behind words gets the scrim too", () => {
    for (const back of [{ kind: "film", src: "/f.mp4", alt: "A film" }, { kind: "scene" }]) {
      const el = layers([back, text("Words")])
      expect(el.hasAttribute("data-scrim"), String(back.kind)).toBe(true)
    }
  })
  it("a picture inside a frame or a bleed behind words counts", () => {
    const el = layers([{ kind: "bleed", children: [{ kind: "media", src: "/a.jpg", alt: "A" }] }, text("Words")])
    expect(el.hasAttribute("data-scrim")).toBe(true)
  })
  it("a picture inside a component counts", () => {
    const comps = { Pic: { tree: { kind: "media", src: "/a.jpg", alt: "A" } } }
    const el = dom(html([composed({ kind: "layers", children: [{ kind: "use", component: "Pic" }, text("Words")] })], { components: comps })).querySelector(".cx-layers") as HTMLElement
    expect(el.hasAttribute("data-scrim")).toBe(true)
  })
  it("no picture behind, no scrim", () => {
    const el = layers([{ kind: "shape", form: "ring" }, text("Words")])
    expect(el.hasAttribute("data-scrim")).toBe(false)
    expect(el.querySelector(".cx-scrim")).toBeNull()
  })
  it("a scrim can be asked for with no picture", () => {
    const el = layers([{ kind: "shape", form: "ring" }, text("Words")], { scrim: true })
    expect(el.hasAttribute("data-scrim")).toBe(true)
    expect(el.querySelector(".cx-scrim")).toBeTruthy()
  })
  it("a drawing behind is not a picture", () => {
    const art = { kind: "art", decorative: true, svg: ART }
    expect(layers([art, text("Words")]).hasAttribute("data-scrim")).toBe(false)
  })
})

describe("slots: an unfilled one leaves its text out", () => {
  const comps = { Card: { slots: ["heading", "note"], tree: stack(text("{heading}", "title"), text("{note}"), action("{label}", "/go")) } }
  it("never prints {slot}, single or double braced", () => {
    const out = raw([composed({ kind: "use", component: "Card", with: { heading: "Hi" } })], { components: comps })
    expect(out).not.toMatch(/\{\{?\s*[A-Za-z_][\w-]*\s*\}?\}/)
    expect(out).toContain("Hi")
  })
  it("the part an unfilled slot fills is left out, not drawn empty", () => {
    const root = dom(raw([composed({ kind: "use", component: "Card", with: { heading: "Hi" } })], { components: comps }))
    expect(root.querySelectorAll('[data-component="Card"] .cx-text')).toHaveLength(1)
    expect(root.querySelector(".cx-text")?.textContent).toBe("Hi")
  })
  it("words around a slot are kept and the slot is emptied", () => {
    const c = { Price: { tree: text("From {price} a month") } }
    const root = dom(raw([composed({ kind: "use", component: "Price", with: {} })], { components: c }))
    expect(root.textContent).toContain("From  a month")
    expect(root.textContent).not.toContain("{price}")
  })
  it("a number fills a slot as its digits", () => {
    const c = { Fig: { tree: text("{n}", "figure") } }
    expect(raw([composed({ kind: "use", component: "Fig", with: { n: 42 } })], { components: c })).toContain(">42<")
  })
  it("a slot that holds a page asset's name is left for the asset", () => {
    expect(fill("{hero}", {}, { hero: "/h.jpg" })).toBe("{hero}")
    expect(fill("{hero}", { hero: "/other.jpg" }, { hero: "/h.jpg" })).toBe("/other.jpg")
    expect(fill("a {x} b {hero}", { x: "1" }, { hero: "/h.jpg" })).toBe("a 1 b {hero}")
    expect(fill("{gone}", {})).toBe("")
  })
  it("a use of a component the page does not hold draws nothing, and a component never draws itself", () => {
    expect(dom(raw([composed(stack(text("Only"), { kind: "use", component: "Nope" }))])).querySelectorAll(".cx-use")).toHaveLength(0)
    const loop = { Loop: { tree: stack(text("Once"), { kind: "use", component: "Loop" }) } }
    const root = dom(raw([composed({ kind: "use", component: "Loop" })], { components: loop }))
    expect(root.querySelectorAll(".cx-text")).toHaveLength(1)
  })
})

describe("links to nowhere are not drawn", () => {
  it("a control linking #missing is not drawn", () => {
    const out = dom(raw([composed(stack(action("Gone", "#missing"), action("Here", "/here")))]))
    expect(out.textContent).not.toContain("Gone")
    expect(out.textContent).toContain("Here")
    expect(out.querySelector('a[href="#missing"]')).toBeNull()
  })
  it("a link to a section that has the id is drawn, and #top always is", () => {
    const out = dom(raw([composed(stack(action("About", "#about"), action("Top", "#top"))), composed(text("About us"), { id: "about" })]))
    expect(out.querySelector('a[href="#about"]')).toBeTruthy()
    expect(out.querySelector('a[href="#top"]')).toBeTruthy()
  })
  it("a link to a prepared scene's block id is drawn", () => {
    const scenes = { more: { ask: "More?", line: "Here.", blocks: [{ block: "statement", id: "inside", title: "In a scene" }] } }
    const out = dom(raw([composed(stack(action("Inside", "#inside")))], { scenes }))
    expect(out.querySelector('a[href="#inside"]')).toBeTruthy()
  })
  it("an outside link or a path is never judged an anchor", () => {
    const out = dom(raw([composed(stack(action("Out", "https://example.com/#nope"), action("Path", "/a#nope")))]))
    expect(out.querySelectorAll("a.cx-control")).toHaveLength(2)
  })
  it("a dead link does not use up the section's primary", () => {
    const out = dom(raw([composed(stack(action("Dead", "#gone", { emphasis: "primary" }), action("Live", "/live", { emphasis: "primary" })))]))
    expect(out.querySelector('[data-emphasis="primary"]')?.textContent).toContain("Live")
  })
})

describe("nav", () => {
  const link = (label: string, id: string): Json => ({ kind: "control", type: "action", label, href: `#${id}` })
  const navPage = (nav: Json, extra: Json = {}) => [composed(nav, { purpose: "nav" }), HERO({ id: "start" }), composed(text("About"), { id: "about" }), composed(text("Visit"), { id: "visit" })].map((b, i) => (i === 0 ? b : b)).concat(extra.sections as Json[] ?? [])
  it("numbers style numbers the links 01, 02 and skips a dead one", () => {
    const nav = { kind: "nav", style: "numbers", children: [link("Start", "start"), link("Gone", "gone"), link("About", "about"), link("Visit", "visit")] }
    const out = dom(raw(navPage(nav)))
    const nums = [...out.querySelectorAll(".cx-nav-num")].map((n) => n.textContent)
    expect(nums).toEqual(["01", "02", "03"])
    const labels = [...out.querySelectorAll(".cx-nav-link span:not(.cx-nav-num)")].map((n) => n.textContent)
    expect(labels).toEqual(["Start", "About", "Visit"])
  })
  it("other styles do not number", () => {
    const out = dom(raw(navPage({ kind: "nav", style: "bar", children: [link("About", "about"), link("Visit", "visit")] })))
    expect(out.querySelectorAll(".cx-nav-num")).toHaveLength(0)
    expect(out.querySelector("nav")?.getAttribute("data-style")).toBe("bar")
  })
  it("is a named navigation landmark with a list of links", () => {
    const out = dom(raw(navPage({ kind: "nav", label: "Main", children: [link("About", "about"), link("Visit", "visit")] })))
    const nav = out.querySelector("nav")!
    expect(nav.getAttribute("aria-label")).toBe("Main")
    expect(nav.querySelectorAll("li a")).toHaveLength(2)
    expect(dom(raw(navPage({ kind: "nav", children: [link("About", "about")] }))).querySelector("nav")?.getAttribute("aria-label")).toBe("Sections")
  })
  it("keeps what is not a section link (a mark) beside the links", () => {
    const out = dom(raw(navPage({ kind: "nav", children: [{ kind: "mark", text: "Fernbank" }, link("About", "about")] })))
    expect(out.querySelector(".cx-nav-extra")?.textContent).toBe("Fernbank")
  })
  it("a fixed nav's section comes first, wherever it was written", () => {
    const sections = [HERO({ id: "start" }), composed(text("About"), { id: "about" }), composed({ kind: "nav", position: "top", children: [{ kind: "mark", text: "Fernbank" }, link("About", "about")] }, { purpose: "nav" })]
    const out = html(sections)
    expect(out.indexOf("<nav")).toBeGreaterThan(-1)
    expect(out.indexOf("<nav")).toBeLessThan(out.indexOf("<h1"))
    // The ids and the pointers still refer to the page as written.
    expect(at(dom(out), "/sections/2/tree/children/0")?.tagName.toLowerCase()).toBe("a")
  })
  it.each(["top", "side", "floating"])("a %s nav keeps its own space: its section is marked", (position) => {
    const out = dom(html([HERO(), composed({ kind: "nav", position, children: [link("Top", "top")] }, { purpose: "nav" })]))
    expect(out.querySelector('section[data-nav]')?.getAttribute("data-nav")).toBe(position)
  })
  it("an inline nav stays where it is written, and keeps no fixed space", () => {
    const sections = [HERO(), composed({ kind: "nav", position: "inline", children: [link("Top", "top")] }, { purpose: "nav" })]
    const out = html(sections)
    expect(out.indexOf("<nav")).toBeGreaterThan(out.indexOf("<h1"))
    expect(dom(out).querySelector("section[data-nav]")).toBeNull()
  })
  it("the page's overlay menu is rendered with no own nav, and not rendered with a fixed one", () => {
    const edge = { nav: { brand: "Fernbank", items: [{ label: "About", href: "#about" }] } }
    const without = html([HERO(), composed(text("About"), { id: "about" })], edge)
    expect(without).toContain('data-slot="page-brand"')
    const withNav = html([HERO(), composed({ kind: "nav", children: [{ kind: "mark", text: "Fernbank" }, link("Top", "top")] }, { purpose: "nav" })], edge)
    expect(withNav).not.toContain('data-slot="page-brand"')
    expect(withNav).toContain('class="cx-nav"')
  })
  // spec.ts says a mark's href defaults to #top inside a nav; the renderer draws a bare paragraph instead.
  it("a mark in a nav with no href links to the top of the page", () => {
    const out = dom(html([HERO(), composed({ kind: "nav", children: [{ kind: "mark", text: "Fernbank" }, link("Top", "top")] }, { purpose: "nav" })]))
    expect(out.querySelector("nav a.cx-mark")?.getAttribute("href")).toBe("#top")
  })
  it("an inline own nav leaves the overlay menu where it was", () => {
    const edge = { nav: { brand: "Fernbank", items: [{ label: "About", href: "#about" }] } }
    const out = html([HERO(), composed({ kind: "nav", position: "inline", children: [link("Top", "top")] }, { purpose: "nav" }), composed(text("About"), { id: "about" })], edge)
    expect(out).toContain('data-slot="page-brand"')
  })
  it("marks the link of the section in view (aria-current) once the page scrolls to it", async () => {
    const seen: IntersectionObserverCallback[] = []
    const real = globalThis.IntersectionObserver
    globalThis.IntersectionObserver = class {
      constructor(cb: IntersectionObserverCallback) {
        seen.push(cb)
      }
      observe() {}
      disconnect() {}
      unobserve() {}
      takeRecords() {
        return []
      }
    } as unknown as typeof IntersectionObserver
    try {
      const sections = [composed({ kind: "nav", children: [link("About", "about"), link("Visit", "visit")] }, { purpose: "nav" }), composed(text("About"), { id: "about" }), composed(text("Visit"), { id: "visit" })]
      const { container } = render(<FeatherPage page={doc(sections)} />)
      expect(container.querySelector("[aria-current]")).toBeNull()
      act(() => seen[0]([{ isIntersecting: true, target: container.querySelector("#visit")! } as unknown as IntersectionObserverEntry], {} as IntersectionObserver))
      expect(container.querySelector("[aria-current]")?.getAttribute("href")).toBe("#visit")
    } finally {
      globalThis.IntersectionObserver = real
    }
  })
})

describe("tabs", () => {
  const tabsTree = (extra: Json = {}): Json => ({
    kind: "tabs",
    label: "Plans",
    ...extra,
    children: [
      { kind: "pane", label: "Month", children: [text("Pay monthly")] },
      { kind: "pane", label: "Year", children: [text("Pay yearly")] },
      { kind: "pane", label: "Life", children: [text("Pay once")] },
    ],
  })
  it("in server markup every pane is present, shown, under its own label", () => {
    const out = html([composed(tabsTree())])
    const root = dom(out)
    expect(root.querySelector('[role="tablist"]')?.getAttribute("aria-label")).toBe("Plans")
    expect(root.querySelectorAll('[role="tab"]')).toHaveLength(3)
    const panes = root.querySelectorAll('[role="tabpanel"]')
    expect(panes).toHaveLength(3)
    for (const p of panes) expect(p.hasAttribute("hidden")).toBe(false)
    expect([...panes].map((p) => p.textContent)).toEqual(["MonthPay monthly", "YearPay yearly", "LifePay once"])
    expect(out).toContain("Pay once")
  })
  it("tabs and panes are tied together by id", () => {
    const root = dom(html([composed(tabsTree())]))
    const tabs = [...root.querySelectorAll('[role="tab"]')]
    const panes = [...root.querySelectorAll('[role="tabpanel"]')]
    tabs.forEach((t, i) => {
      expect(t.getAttribute("aria-controls")).toBe(panes[i].id)
      expect(panes[i].getAttribute("aria-labelledby")).toBe(t.id)
    })
    expect(new Set(tabs.map((t) => t.id)).size).toBe(3)
  })
  it("the first tab is selected, the only tab stop", () => {
    const tabs = [...dom(html([composed(tabsTree())])).querySelectorAll('[role="tab"]')]
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false"])
    expect(tabs.map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"])
  })
  it("numbers style numbers the tabs", () => {
    const root = dom(html([composed(tabsTree({ style: "numbers" }))]))
    expect([...root.querySelectorAll(".cx-tab-num")].map((n) => n.textContent)).toEqual(["01", "02", "03"])
  })
  it("with script only the selected pane shows, and a click moves the selection", async () => {
    render(<FeatherPage page={doc([composed(tabsTree())])} />)
    const tabs = screen.getAllByRole("tab")
    expect(screen.getAllByRole("tabpanel")).toHaveLength(1)
    expect(screen.getByRole("tabpanel").textContent).toContain("Pay monthly")
    await userEvent.click(tabs[2])
    expect(tabs[2].getAttribute("aria-selected")).toBe("true")
    expect(tabs[0].getAttribute("aria-selected")).toBe("false")
    expect(screen.getByRole("tabpanel").textContent).toContain("Pay once")
    expect(screen.getAllByRole("tabpanel", { hidden: true })).toHaveLength(3)
  })
  it("arrow keys, Home and End move the selection and the focus, and wrap", async () => {
    render(<FeatherPage page={doc([composed(tabsTree())])} />)
    const tabs = screen.getAllByRole("tab")
    const selected = () => tabs.findIndex((t) => t.getAttribute("aria-selected") === "true")
    tabs[0].focus()
    await userEvent.keyboard("{ArrowRight}")
    expect(selected()).toBe(1)
    expect(document.activeElement).toBe(tabs[1])
    await userEvent.keyboard("{ArrowDown}")
    expect(selected()).toBe(2)
    await userEvent.keyboard("{ArrowRight}")
    expect(selected()).toBe(0) // wraps
    await userEvent.keyboard("{ArrowLeft}")
    expect(selected()).toBe(2) // wraps back
    await userEvent.keyboard("{Home}")
    expect(selected()).toBe(0)
    expect(document.activeElement).toBe(tabs[0])
    await userEvent.keyboard("{End}")
    expect(selected()).toBe(2)
    expect(document.activeElement).toBe(tabs[2])
    await userEvent.keyboard("{ArrowUp}")
    expect(selected()).toBe(1)
    expect(screen.getByRole("tabpanel").textContent).toContain("Pay yearly")
  })
  it("a key that is not a tab key does nothing", async () => {
    render(<FeatherPage page={doc([composed(tabsTree())])} />)
    const tabs = screen.getAllByRole("tab")
    tabs[0].focus()
    await userEvent.keyboard("a")
    expect(tabs[0].getAttribute("aria-selected")).toBe("true")
  })
})

describe("disclosure, scroller, list, reveal", () => {
  it("a disclosure is a details whose first child is its summary, the rest its body", () => {
    const root = dom(html([composed({ kind: "disclosure", children: [text("Is it cold?", "title"), text("Yes, a little."), text("Bring a towel.")] })]))
    const d = root.querySelector("details")!
    expect(d.firstElementChild?.tagName.toLowerCase()).toBe("summary")
    expect(d.querySelector("summary")?.textContent).toContain("Is it cold?")
    expect(d.querySelector("summary")?.textContent).not.toContain("Yes, a little.")
    expect(d.querySelector(".cx-disclosure-body")?.textContent).toBe("Yes, a little.Bring a towel.")
    expect(d.hasAttribute("open")).toBe(false)
  })
  it("a disclosure can start open", () => {
    expect(dom(html([composed({ kind: "disclosure", open: true, children: [text("Q"), text("A")] })])).querySelector("details")?.hasAttribute("open")).toBe(true)
  })
  it("a disclosure's summary heading takes its place in the outline", () => {
    const root = dom(html([composed({ kind: "disclosure", children: [text("A question", "title"), text("An answer")] })]))
    expect(root.querySelector("summary h1, summary h2, summary h3, summary p")).toBeTruthy()
  })
  it("a scroller is a named, focusable region", () => {
    const root = dom(html([composed({ kind: "scroller", label: "Recent swims", children: [text("One"), text("Two")] })]))
    const r = root.querySelector('[role="region"]')!
    expect(r.getAttribute("aria-label")).toBe("Recent swims")
    expect(r.getAttribute("tabindex")).toBe("0")
    expect(r.querySelectorAll(".cx-scroller-item")).toHaveLength(2)
  })
  it("a scroller without a label says it scrolls sideways", () => {
    expect(dom(html([composed({ kind: "scroller", children: [text("One")] })])).querySelector('[role="region"]')?.getAttribute("aria-label")).toBe("More, scroll sideways")
  })
  it("a list with the number marker is an ordered list, the rest are lists with a role", () => {
    const numbered = dom(html([composed({ kind: "list", marker: "number", children: [text("a"), text("b")] })]))
    expect(numbered.querySelector("ol")?.querySelectorAll("li")).toHaveLength(2)
    const ruled = dom(html([composed({ kind: "list", children: [text("a"), text("b")] })]))
    expect(ruled.querySelector("ul")?.getAttribute("role")).toBe("list")
    expect(ruled.querySelector("ul")?.getAttribute("data-marker")).toBe("rule")
  })
  it("a reveal wraps each child, every one finishing inside its entry", () => {
    const root = dom(html([composed({ kind: "reveal", enter: "fade", stagger: "m", children: Array.from({ length: 12 }, (_, i) => text(`line ${i}`)) })]))
    const items = [...root.querySelectorAll(".cx-reveal-item")]
    expect(items).toHaveLength(12)
    for (const it of items) {
      const r0 = Number(/--cx-r0:\s*([\d.]+)%/.exec(it.getAttribute("style")!)![1])
      const r1 = Number(/--cx-r1:\s*([\d.]+)%/.exec(it.getAttribute("style")!)![1])
      expect(r1).toBeLessThanOrEqual(100)
      expect(r0).toBeLessThan(r1)
    }
    expect(root.querySelector(".cx-reveal")?.getAttribute("data-enter")).toBe("fade")
  })
})

describe("marquee", () => {
  it("uses the expression Marquee, which has its own pause button", () => {
    render(<FeatherPage page={doc([composed({ kind: "marquee", children: [text("Dawn"), text("Dusk")] })])} />)
    expect(screen.getByRole("button", { name: /pause the moving row/i })).toBeTruthy()
  })
  it("the words are in the markup for a reader without script", () => {
    expect(html([composed({ kind: "marquee", speed: "medium", children: [text("Dawn swims"), text("Dusk swims")] })])).toContain("Dawn swims")
  })
})

describe("film", () => {
  const film = (extra: Json = {}): Json => ({ kind: "film", src: "/reel.mp4", poster: "/reel.jpg", alt: "The club at dawn", ...extra })
  it("renders a muted, looping, inline video with its poster and no autoplay", () => {
    const out = html([composed(film())])
    const v = dom(out).querySelector("video")!
    expect(v.hasAttribute("muted") || /\bmuted\b/.test(out)).toBe(true)
    expect(out).toMatch(/<video[^>]*\bloop\b/)
    expect(out).toMatch(/<video[^>]*\bplaysinline\b/i)
    expect(out).not.toMatch(/autoplay/i)
    expect(v.getAttribute("poster")).toBe("/reel.jpg")
    expect(v.getAttribute("src")).toBe("/reel.mp4")
    expect(v.getAttribute("aria-label")).toBe("The club at dawn")
  })
  it("has a pause button that is 44px or more and says what it does", () => {
    const btn = dom(html([composed(film())])).querySelector("button.cx-film-toggle")!
    expect(btn.getAttribute("aria-label")).toMatch(/film/i)
    const css = fs.readFileSync(path.join(import.meta.dirname, "../../css/compose.css"), "utf8")
    const rule = /\.cx-film-toggle\s*\{([^}]*)\}/.exec(css)![1]
    expect(rule).toMatch(/width:\s*2\.75rem/)
    expect(rule).toMatch(/height:\s*2\.75rem/)
  })
  it("is paused with the poster until script runs", () => {
    const btn = dom(html([composed(film())])).querySelector("button.cx-film-toggle")!
    expect(btn.getAttribute("data-state")).toBe("paused")
    expect(btn.getAttribute("aria-label")).toBe("Play the film")
  })
  it("a decorative film is hidden from screen readers", () => {
    const { alt: _alt, ...bare } = film()
    void _alt
    const v = dom(html([composed({ ...bare, decorative: true })])).querySelector("video")!
    expect(v.getAttribute("aria-hidden")).toBe("true")
    expect(v.hasAttribute("aria-label")).toBe(false)
  })
  it("never plays under reduced motion", () => {
    const real = window.matchMedia
    let played = 0
    const proto = HTMLMediaElement.prototype
    const play = proto.play
    const pause = proto.pause
    proto.play = function () {
      played += 1
      return Promise.resolve()
    }
    proto.pause = () => {}
    window.matchMedia = ((q: string) => ({ matches: /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
    try {
      render(<FeatherPage page={doc([composed(film())])} />)
      expect(played).toBe(0)
      expect(document.querySelector("button.cx-film-toggle")?.getAttribute("data-state")).toBe("paused")
    } finally {
      window.matchMedia = real
      proto.play = play
      proto.pause = pause
    }
  })
  it("plays muted without reduced motion, and one press pauses it", async () => {
    const real = window.matchMedia
    const proto = HTMLMediaElement.prototype
    const play = proto.play
    const pause = proto.pause
    const state = { paused: true }
    Object.defineProperty(proto, "paused", { configurable: true, get: () => state.paused })
    proto.play = function () {
      state.paused = false
      return Promise.resolve()
    }
    proto.pause = function () {
      state.paused = true
    }
    window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
    try {
      render(<FeatherPage page={doc([composed(film())])} />)
      const btn = await screen.findByRole("button", { name: "Pause the film" })
      await userEvent.click(btn)
      expect(state.paused).toBe(true)
      expect(screen.getByRole("button", { name: "Play the film" })).toBeTruthy()
    } finally {
      window.matchMedia = real
      proto.play = play
      proto.pause = pause
      delete (proto as unknown as Json).paused
    }
  })
  it("a media atom whose asset has a film renders a film, its poster the asset's picture", () => {
    const out = dom(html([composed({ kind: "media", src: "{hero}", alt: "Dawn" })], { assets: { hero: { src: "/h.jpg", film: "/h.mp4", alt: "Dawn swim" } } }))
    const v = out.querySelector("video")!
    expect(v.getAttribute("src")).toBe("/h.mp4")
    expect(v.getAttribute("poster")).toBe("/h.jpg")
    expect(out.querySelector("img")).toBeNull()
  })
  it("a film with no resolvable source draws nothing", () => {
    expect(dom(raw([composed(film({ src: "{gone}" }))])).querySelector("video")).toBeNull()
  })
})

describe("scene, shape, art", () => {
  it("a scene atom renders the scene layer's poster", () => {
    const out = dom(html([composed({ kind: "scene", type: "shader", preset: "aurora", poster: "/poster.jpg" })]))
    expect(out.querySelector(".cx-scene")).toBeTruthy()
    expect(out.querySelector('.cx-scene img[src="/poster.jpg"]')).toBeTruthy()
  })
  it("a scene's poster can be a page asset", () => {
    const out = dom(html([composed({ kind: "scene", poster: "{still}" })], { assets: { still: "/still.jpg" } }))
    expect(out.querySelector('.cx-scene img[src="/still.jpg"]')).toBeTruthy()
  })
  it("a scene with no poster still draws its field, in the theme's colours", () => {
    expect(dom(html([composed({ kind: "scene" })])).querySelector(".cx-scene")).toBeTruthy()
  })
  it("shapes are svg hidden from screen readers, for every form", () => {
    const forms = ["circle", "pill", "arch", "ring", "line", "dots", "wave", "blob", "star"]
    const out = dom(html([composed({ kind: "grid", children: forms.map((form) => ({ kind: "shape", form })) })]))
    const shapes = [...out.querySelectorAll("svg.cx-shape")]
    expect(shapes).toHaveLength(forms.length)
    for (const s of shapes) {
      expect(s.getAttribute("aria-hidden")).toBe("true")
      expect(s.getAttribute("focusable")).toBe("false")
      expect(s.querySelector("title")).toBeNull()
    }
    expect(shapes.map((s) => s.getAttribute("data-form"))).toEqual(forms)
  })
  it("a blob with the same seed draws the same path, another seed another", () => {
    const d = (seed: number) => dom(html([composed({ kind: "shape", form: "blob", seed })])).querySelector("svg.cx-shape path")!.getAttribute("d")
    expect(d(7)).toBe(d(7))
    expect(d(7)).not.toBe(d(8))
    expect(d(7)!.startsWith("M")).toBe(true)
    expect(d(7)!.endsWith("Z")).toBe(true)
  })
  it("a gradient shape has a gradient with its own id that its paint refers to", () => {
    const svg = dom(html([composed({ kind: "shape", form: "circle", fill: "hero-gradient" })])).querySelector("svg.cx-shape")!
    const id = svg.querySelector("linearGradient")!.id
    expect(id).toBeTruthy()
    expect(svg.querySelector("circle")?.getAttribute("fill")).toBe(`url(#${id})`)
  })
  it("two gradient shapes never share an id", () => {
    const out = dom(html([composed({ kind: "stack", children: [{ kind: "shape", fill: "hero-gradient" }, { kind: "shape", fill: "hero-gradient" }] })]))
    const ids = [...out.querySelectorAll("linearGradient")].map((g) => g.id)
    expect(new Set(ids).size).toBe(2)
  })
  it("art renders the cleaned SVG as an image with its alt", () => {
    const fig = dom(html([composed({ kind: "art", alt: "A dial at six", svg: ART })])).querySelector("figure.cx-art")!
    expect(fig.getAttribute("role")).toBe("img")
    expect(fig.getAttribute("aria-label")).toBe("A dial at six")
    expect(fig.hasAttribute("aria-hidden")).toBe(false)
    expect(fig.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 100 100")
    expect(fig.querySelectorAll("circle, path, rect").length).toBeGreaterThanOrEqual(3)
  })
  it("art that is decorative is hidden from screen readers and has no role", () => {
    const fig = dom(html([composed({ kind: "art", decorative: true, svg: ART })])).querySelector("figure.cx-art")!
    expect(fig.getAttribute("aria-hidden")).toBe("true")
    expect(fig.hasAttribute("role")).toBe(false)
  })
  it("art takes the theme's variables for the names the writer uses", () => {
    const out = html([composed({ kind: "art", decorative: true, svg: ART.replace('stroke="currentColor"', 'stroke="var(--ink)"') })])
    expect(out).toContain("var(--text-primary)")
    expect(out).not.toContain("var(--ink)")
  })
  it("art with a script draws nothing, however it reached the renderer", () => {
    const out = raw([composed({ kind: "art", alt: "x", svg: '<svg viewBox="0 0 10 10"><script>alert(1)</script><circle r="1"/></svg>' })])
    expect(out).not.toContain("<script>alert")
    expect(dom(out).querySelector("figure.cx-art")).toBeNull()
  })
  it("art that says nothing of itself is hidden rather than an unnamed image", () => {
    const fig = dom(raw([composed({ kind: "art", svg: ART })])).querySelector("figure.cx-art")!
    expect(fig.getAttribute("aria-hidden")).toBe("true")
  })
})

describe("media and assets", () => {
  const assets = { hero_image: { src: "/hero.jpg", alt: "The pier at dawn" } }
  it("resolves {hero_image} and {{hero_image}} from the page's assets", () => {
    for (const slot of ["{hero_image}", "{{hero_image}}", "{{ hero_image }}"]) {
      const img = dom(html([composed({ kind: "media", src: slot, alt: "The pier" })], { assets })).querySelector("img")!
      expect(img.getAttribute("src"), slot).toBe("/hero.jpg")
      expect(img.getAttribute("alt"), slot).toBe("The pier")
    }
  })
  it("falls back to the asset's alt when the node has none", () => {
    expect(dom(raw([composed({ kind: "media", src: "{hero_image}" })], { assets })).querySelector("img")?.getAttribute("alt")).toBe("The pier at dawn")
  })
  it("an asset may be a bare path", () => {
    expect(dom(html([composed({ kind: "media", src: "{a}", alt: "A" })], { assets: { a: "/a.jpg" } })).querySelector("img")?.getAttribute("src")).toBe("/a.jpg")
  })
  it("a path or an https URL is used as written", () => {
    const out = dom(html([composed(stack({ kind: "media", src: "/a.jpg", alt: "A" }, { kind: "media", src: "https://cdn.example/b.jpg", alt: "B" }))]))
    expect([...out.querySelectorAll("img")].map((i) => i.getAttribute("src"))).toEqual(["/a.jpg", "https://cdn.example/b.jpg"])
  })
  it("a decorative picture has an empty alt", () => {
    expect(dom(html([composed({ kind: "media", src: "/a.jpg", decorative: true })])).querySelector("img")?.getAttribute("alt")).toBe("")
  })
  it("a decorative asset gives an empty alt too", () => {
    expect(dom(raw([composed({ kind: "media", src: "{a}" })], { assets: { a: { src: "/a.jpg", alt: "x", decorative: true } } })).querySelector("img")?.getAttribute("alt")).toBe("")
  })
  it("a media without a resolvable source draws nothing", () => {
    expect(dom(raw([composed({ kind: "media", src: "{missing}", alt: "A" })])).querySelector(".cx-media")).toBeNull()
    expect(dom(raw([composed({ kind: "media", alt: "A" })])).querySelector(".cx-media")).toBeNull()
    expect(dom(raw([composed({ kind: "media", src: "", alt: "A" })])).querySelector("img")).toBeNull()
  })
  it("the first picture of the page loads at once, the rest lazily", () => {
    const out = dom(html([composed(stack({ kind: "media", src: "/a.jpg", alt: "A" }, { kind: "media", src: "/b.jpg", alt: "B" }))]))
    const [a, b] = [...out.querySelectorAll("img")]
    expect(a.getAttribute("loading")).toBe("eager")
    expect(b.getAttribute("loading")).toBe("lazy")
  })
  it("fit and focal reach the picture", () => {
    const img = dom(html([composed({ kind: "media", src: "/a.jpg", alt: "A", fit: "contain", focal: "top-left" })])).querySelector("img")!
    expect(img.getAttribute("style")).toMatch(/object-fit:\s*contain/)
    expect(img.getAttribute("style")).toMatch(/object-position:\s*0% 0%/)
  })
  it("resolveMedia, directly", () => {
    expect(resolveMedia("{a}", { a: "/a.jpg" })).toEqual({ src: "/a.jpg" })
    expect(resolveMedia("{a}", {})).toBeNull()
    expect(resolveMedia("/p.jpg", {})).toEqual({ src: "/p.jpg" })
    expect(resolveMedia("", {})).toBeNull()
    expect(resolveMedia(undefined, {})).toBeNull()
  })
  it("a mark with a logo is an image whose alt is its text", () => {
    const img = dom(html([composed({ kind: "mark", text: "Fernbank", src: "/logo.svg" })])).querySelector("img.cx-mark-logo")!
    expect(img.getAttribute("alt")).toBe("Fernbank")
  })
})

describe("every composed node carries its JSON pointer", () => {
  it("data-cx is the pointer from the page's root", () => {
    const root = dom(html([composed(text("Skip")), composed(layout(place("1/7", stack(text("Deep one"), text("Deep two"))), place("7/13", text("Right"))))]))
    expect(at(root, "/sections/0/tree")?.textContent).toBe("Skip")
    expect(at(root, "/sections/1/tree")?.className).toContain("cx-layout")
    expect(at(root, "/sections/1/tree/children/0")?.className).toContain("cx-place")
    expect(at(root, "/sections/1/tree/children/0/children/0/children/1")?.textContent).toBe("Deep two")
    expect(at(root, "/sections/1/tree/children/1/children/0")?.textContent).toBe("Right")
  })
  it("every drawn node of the page has one, and the kinds are named", () => {
    const root = dom(html([HERO(), composed(layout(place("1/7", [{ kind: "shape", form: "ring" }, { kind: "rule" }, { kind: "icon", name: "check" }, { kind: "mark", text: "F" }, action("Go", "/go")]), place("7/13", { kind: "frame", surface: "surface", children: [text("In a frame")] })))]))
    const nodes = [...root.querySelectorAll("[data-cx]")]
    expect(nodes.length).toBeGreaterThan(10)
    for (const n of nodes) expect(n.getAttribute("data-cx"), n.outerHTML.slice(0, 80)).toMatch(/^\/sections\/\d+\/tree/)
    for (const kind of ["layout", "place", "stack", "text", "shape", "rule", "icon", "mark", "control", "frame"]) expect(root.querySelector(`[data-kind="${kind}"]`), kind).toBeTruthy()
  })
  it("the pointers follow the page as written, even when a fixed nav is drawn first", () => {
    const link: Json = { kind: "control", label: "Top", href: "#top" }
    const root = dom(html([HERO(), composed({ kind: "nav", children: [link] }, { purpose: "nav" })]))
    expect(at(root, "/sections/1/tree/children/0")?.getAttribute("data-cx")).toBe("/sections/1/tree/children/0")
    expect(at(root, "/sections/0/tree/children/0/children/0/children/0")?.textContent).toBe("Low tide, every morning")
  })
  it("inside a component the pointer is the use's, then the component's own", () => {
    const comps = { Card: { slots: ["t"], tree: stack(text("{t}", "title"), text("fixed words")) } }
    const root = dom(html([composed(stack(text("Before"), { kind: "use", component: "Card", with: { t: "Filled" } }))], { components: comps }))
    const use = "/sections/0/tree/children/1"
    expect(root.querySelector(`[data-cx-use="${use}"]`)?.getAttribute("data-component")).toBe("Card")
    expect(at(root, `${use}#/components/Card/tree`)?.className).toContain("cx-stack")
    expect(at(root, `${use}#/components/Card/tree/children/0`)?.textContent).toBe("Filled")
    expect(at(root, `${use}#/components/Card/tree/children/1`)?.textContent).toBe("fixed words")
  })
  it("a component used twice has a distinct set of pointers for each use", () => {
    const comps = { Tile: { slots: ["t"], tree: text("{t}") } }
    const root = dom(html([composed(stack({ kind: "use", component: "Tile", with: { t: "One" } }, { kind: "use", component: "Tile", with: { t: "Two" } }))], { components: comps }))
    expect(at(root, "/sections/0/tree/children/0#/components/Tile/tree")?.textContent).toBe("One")
    expect(at(root, "/sections/0/tree/children/1#/components/Tile/tree")?.textContent).toBe("Two")
  })
  it("a component inside a component keeps the outer use's pointer", () => {
    const comps = { Inner: { tree: text("deep") }, Outer: { tree: stack({ kind: "use", component: "Inner" }) } }
    const root = dom(html([composed({ kind: "use", component: "Outer" })], { components: comps }))
    expect(at(root, "/sections/0/tree#/components/Inner/tree")?.textContent).toBe("deep")
  })
})

describe("the foundation block", () => {
  const comps = {
    ProductTile: { about: "A thing we sell, with its price.", slots: ["name", "price"], tree: stack(text("{name}", "title"), text("{price}", "figure")) },
    LogLine: { slots: ["line"], tree: text("{line}") },
    Unused: { slots: ["x"], tree: text("{x}") },
  }
  const sections = (): Json[] => [
    composed(layout(place("1/9", stack(text("Low tide, every morning", "display", { effect: "words" }), text("Swim with us at dawn.", "lede"))), place("9/13", { kind: "use", component: "ProductTile", with: { name: "Dawn swim", price: "£5" } }, { motion: "rise" })), { purpose: "hero" }),
    composed(stack({ kind: "marquee", children: [text("Dawn")] }, { kind: "use", component: "ProductTile", with: { name: "Dusk swim", price: "£6" } }, { kind: "use", component: "LogLine", with: { line: "6.02 sea 11C" } }, { kind: "use", component: "ProductTile", with: { name: "Night swim", price: "£7" } }, { kind: "nav", children: [action("Top", "#top")] })),
    { block: "foundation" },
  ]
  const page = (): Json => ({ components: comps })
  const found = () => dom(html(sections(), page())).querySelector('[data-slot="foundation"]') as HTMLElement
  const row = (label: string) => [...found().querySelectorAll(".cx-fd-row")].find((r) => r.querySelector(".cx-fd-label")?.textContent === label) as HTMLElement

  it("is a section with the brand's name under its heading", () => {
    expect(found()).toBeTruthy()
    expect(found().querySelector(".cx-fd-head h2")?.textContent).toBe("Brand foundation")
    expect(found().querySelector(".cx-fd-head p")?.textContent).toBe("Fernbank")
  })
  it("takes its own title and note", () => {
    const f = dom(html([...sections().slice(0, 2), { block: "foundation", title: "Our system", note: "Version one" }], page())).querySelector('[data-slot="foundation"]')!
    expect(f.querySelector(".cx-fd-head h2")?.textContent).toBe("Our system")
    expect(f.querySelector(".cx-fd-head p")?.textContent).toBe("Version one")
  })
  it("shows the palette's roles with the brand's own colours", () => {
    const chips = [...row("Palette").querySelectorAll(".cx-fd-swatch")].map((s) => [...s.querySelectorAll(".cx-text")].map((t) => t.textContent))
    expect(chips).toEqual([
      ["Ground", "#F1F3EF"],
      ["Surface", "#E3E8E4"],
      ["Ink", "#14221F"],
      ["Primary", "#0F6B73"],
      ["Accent", "#D75E32"],
      ["Muted", "#546263"],
    ])
    const paints = [...row("Palette").querySelectorAll<HTMLElement>(".cx-fd-chip")].map((c) => c.getAttribute("style"))
    expect(paints[0]).toContain("var(--background)")
    expect(paints[3]).toContain("var(--primary)")
    for (const c of row("Palette").querySelectorAll(".cx-fd-chip")) expect(c.getAttribute("aria-hidden")).toBe("true")
  })
  it("leaves out a role the brand does not set", () => {
    const brand = { colors: { primary: "#0F6B73", primaryText: "#FFFFFF", background: "#F1F3EF", surface: "#E3E8E4", text: "#14221F", destructive: "#972112" }, name: "Fernbank", typography: { fontFamily: { display: "Geist", body: "Geist" } } }
    const out = dom(html(sections(), { ...page(), brand })).querySelector('[data-slot="foundation"]')!
    const roles = [...out.querySelectorAll(".cx-fd-swatch .cx-text[data-role='label']")].map((n) => n.textContent)
    expect(roles).toEqual(["Ground", "Surface", "Ink", "Primary"])
  })
  it("speaks the hero's own display line and lede, not an invented one", () => {
    const type = row("Type")
    expect(type.textContent).toContain("Low tide, every morning")
    expect(type.textContent).toContain("Swim with us at dawn.")
    expect(type.querySelector(".cx-fd-aa")?.getAttribute("aria-hidden")).toBe("true")
  })
  it("shows each used component once, with its real words and its about line, and never an unused one", () => {
    const comp = row("Components")
    const names = [...comp.querySelectorAll(".cx-fd-comp > .cx-text[data-role='label']")].map((n) => n.textContent)
    expect(names).toEqual(["Product Tile", "Log Line"])
    expect(comp.querySelectorAll('[data-component="ProductTile"]')).toHaveLength(1)
    expect(comp.querySelectorAll('[data-component="LogLine"]')).toHaveLength(1)
    expect(comp.querySelector('[data-component="Unused"]')).toBeNull()
    expect(comp.textContent).toContain("A thing we sell, with its price.")
    expect(comp.textContent).toContain("Dawn swim") // the first use's words, not the later ones
    expect(comp.textContent).not.toContain("Dusk swim")
    expect(comp.textContent).not.toContain("Night swim")
  })
  it("a specimen is plain: no heading and no h1 of its own", () => {
    const out = html(sections(), page())
    expect(count(out, /<h1\b/g)).toBe(1)
    expect(row("Components").querySelector(".cx-fd-comps h1, .cx-fd-comps h2, .cx-fd-comps h3")).toBeNull()
  })
  it("lists the motion, type effects and navigation the page uses as tags", () => {
    const tags = [...row("Motion").querySelectorAll(".cx-fd-tag")].map((t) => t.textContent)
    expect(tags).toEqual(expect.arrayContaining(["rise", "marquee", "type: words", "navigation: top, bar"]))
    expect(new Set(tags).size).toBe(tags.length)
  })
  it("has no motion row when the page has none", () => {
    const plain = [composed(layout(place("1/7", text("A", "display")), place("7/13", text("B"))), { purpose: "hero" }), { block: "foundation" }]
    expect([...dom(html(plain)).querySelectorAll('[data-slot="foundation"] .cx-fd-label')].map((l) => l.textContent)).toEqual(["Palette", "Type"])
  })
  it("its h1 is not taken: the hero still owns it", () => {
    expect(dom(html(sections(), page())).querySelector("h1")?.textContent).toBe("Low tide, every morning")
  })
})

// ---- fixtures -----------------------------------------------------------------------------------------------------

/** A drawing with three marks, coloured with currentColor. */
const ART = '<svg viewBox="0 0 100 100"><circle cx="30" cy="30" r="20" fill="none" stroke="currentColor" stroke-width="4"/><path d="M10 80 L90 80" stroke="currentColor" stroke-width="4"/><rect x="40" y="40" width="30" height="30" fill="none" stroke="currentColor" stroke-width="4"/></svg>'

