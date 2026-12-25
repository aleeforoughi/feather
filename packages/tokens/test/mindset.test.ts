// The Craxive Mindset, Feather's core (docs/mindset.md).
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { MINDSET_BRANDS, SHADES, axesOf, buildTheme, checkCombinations, contrastRatio, resolveMindset, type BrandTokens, type ResolvedMindset } from "../src/index.mjs"
import { mindsetData } from "../scripts/mindset-data.mjs"

const here = import.meta.dirname
const read = (p: string) => fs.readFileSync(path.join(here, p), "utf8")
const json = (p: string) => JSON.parse(read(p))
const THEMES = fs.readdirSync(path.join(here, "../themes")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5))
const dials = (from: string) => (resolveMindset({ from }, []) as ResolvedMindset).dials
const built = (t: BrandTokens) => {
  const r = buildTheme(t)
  if (!r.ok) throw new Error(r.problems.join("\n"))
  return r
}
const problems = (mindset: unknown) => {
  const r = buildTheme({ ...plain(), mindset } as BrandTokens)
  return r.ok ? "" : r.problems.join("\n")
}
/** A new /4 brand that says nothing but its colours and font. */
const plain = (): BrandTokens => ({ schema: "feather-tokens/4", colors: { primary: "#1F3A5F", background: "#FFFFFF", surface: "#FFFFFF", text: "#111111" }, typography: { fontFamily: { body: "Inter" } } })
const vars = (css: string) => Object.fromEntries([...css.matchAll(/^\s*(--[a-z0-9-]+):\s*([^;]+);/gm)].reverse().map((m) => [m[1], m[2]]))

describe("the Mindset", () => {
  it("in src/mindset-data.mjs is exactly mindset/craxive-mindset.json", () => {
    expect(read("../src/mindset-data.mjs")).toBe(mindsetData())
  })

  it("gives every brand each dial once, three of them signature, and breaks no combination rule", () => {
    const file = json("../mindset/craxive-mindset.json")
    for (const id of MINDSET_BRANDS) {
      const b = file.brands[id]
      const written = [b.signature, b.core, b.flex].flatMap((g) => Object.keys(g))
      expect(Object.keys(b.signature), id).toHaveLength(3)
      expect([...written].sort(), id).toEqual(Object.keys(file.dials).sort())
      expect(checkCombinations(dials(id)), id).toEqual([])
    }
  })

  it("reaches every /4 theme: one that names no mindset inherits Feather's", () => {
    for (const name of THEMES) {
      const { tokens } = json(`../themes/${name}.json`)
      const { summary } = built(tokens)
      if (tokens.schema === "feather-tokens/4") expect(summary.mindset?.from, name).toBe(name.startsWith("qooe") ? "qooe" : "feather")
      else expect(summary.mindset, name).toBeUndefined()
    }
    const { summary } = built(plain())
    expect(summary).toMatchObject({ shape: "rounded", density: "comfortable", elevation: "soft", surface: "glass", personality: "calm", loudness: 1 })
  })

  it("never overrules what a theme writes itself", () => {
    const { summary } = built({ ...plain(), shape: "sharp", density: "compact", surface: "paper", personality: "precise", loudness: 3 })
    expect(summary).toMatchObject({ shape: "sharp", density: "compact", surface: "paper", personality: "precise", loudness: 3 })
  })

  it("lets a theme move a dial only as far as its group allows", () => {
    expect(problems({ from: "qooe" })).toBe("")
    expect(problems({ from: "feather", signature: { light: 6 } })).toMatch(/may move a signature dial by 0/)
    expect(problems({ from: "feather", core: { corners: 6 } })).toBe("")
    expect(problems({ from: "feather", core: { corners: 8 } })).toMatch(/may move a core dial by 1/)
    expect(problems({ from: "feather", flex: { form: 6 } })).toBe("")
    expect(problems({ from: "feather", flex: { form: 7 } })).toMatch(/may move a flex dial by 3/)
  })

  it("asks a brand of its own for exactly three signature dials, in range, and names a broken rule", () => {
    expect(problems({ signature: { corners: 1, energy: 2, light: 6 } })).toBe("")
    expect(built({ ...plain(), mindset: { signature: { corners: 1, energy: 2, light: 6 } } }).summary.shape).toBe("sharp")
    expect(problems({ signature: { corners: 1 } })).toMatch(/exactly three/)
    expect(problems({ from: "nobody" })).toMatch(/must be one of feather, qooe/)
    expect(problems({ from: "feather", core: { corner: 5 } })).toMatch(/is not a dial/)
    expect(problems({ from: "feather", core: { corners: 5.5 } })).toMatch(/whole number from 1 to 10/)
    expect(problems({ from: "feather", core: { corners: 5 }, flex: { corners: 5 } })).toMatch(/written twice/)
    expect(problems({ signature: { energy: 10, material: 10, light: 10 }, core: { corners: 10, depth: 10 } })).toMatch(/mindset breaks /)
  })

  it("needs /4, and an older document has none", () => {
    const r = buildTheme({ ...plain(), schema: "feather-tokens/3", mindset: { from: "qooe" } } as BrandTokens)
    expect(r.ok ? [] : r.problems).toContain('mindset needs "schema": "feather-tokens/4"')
  })

  it("offers an axis at every step of every dial", () => {
    for (let v = 1; v <= 10; v++) {
      const axes = axesOf(Object.fromEntries(Object.keys(dials("feather")).map((d) => [d, v])) as ResolvedMindset["dials"])
      for (const [axis, value] of Object.entries(axes)) expect(value, `${axis} at ${v}`).toBeDefined()
    }
  })
})

describe("the shades", () => {
  it.each(["feather", "feather-dark"])("of %s are pure greys that step one way from the page to the ink", (name) => {
    const { tokens } = json(`../themes/${name}.json`)
    const v = vars(built(tokens).css)
    const steps = Object.keys(SHADES).map((s) => v[`--shade-${s}`])
    for (const hex of steps) expect(hex).toMatch(/^#(..)\1\1$/)
    const from = steps.map((hex) => contrastRatio(hex, tokens.colors.background) ?? 0)
    for (let i = 1; i < from.length; i++) expect(from[i], `step ${i}`).toBeGreaterThan(from[i - 1]!)
    expect(steps.at(-1)).toBe(tokens.colors.text.toLowerCase())
  })

  it("tell the five charts of a brand with no hue apart, each at 3:1 on the page", () => {
    for (const name of ["feather", "feather-dark"]) {
      const { tokens } = json(`../themes/${name}.json`)
      const v = vars(built(tokens).css)
      const charts = [1, 2, 3, 4, 5].map((i) => v[`--chart-${i}`])
      expect(new Set(charts).size).toBe(5)
      for (const hex of charts) expect(contrastRatio(hex, tokens.colors.background), `${name} ${hex}`).toBeGreaterThanOrEqual(3)
    }
  })
})

describe("the default theme's gradient, glass, metal and weights", () => {
  it("never show through another brand: it writes every one of them or sets it back to plain", () => {
    const css = read("../css/foundation.css")
    const light = css.slice(css.indexOf("\n:root {", css.indexOf("default-theme:start")), css.indexOf("\n}", css.indexOf("\n:root {", css.indexOf("default-theme:start"))))
    const written = Object.keys(vars(light))
    expect(written).toContain("--primary-fill")
    const brands: [string, BrandTokens][] = [...THEMES.map((n): [string, BrandTokens] => [n, json(`../themes/${n}.json`).tokens]), ["rich-brand", json("golden/rich-brand.json")], ["plain /2", json("golden/plain-feather.json").tokens]]
    for (const [name, tokens] of brands) {
      const own = vars(built(tokens).css)
      for (const k of written) expect(own[k], `${name} ${k}`).toBeDefined()
    }
  })
})
