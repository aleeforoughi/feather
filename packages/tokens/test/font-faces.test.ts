// FONT_FACES describes every foundation family, and every family builds a theme.
import { describe, expect, it } from "vitest"
import { buildTheme, FONT_FACES, FONTS, fontFamilyName } from "../src/index.mjs"

const base = { colors: { primary: "#336699", background: "#ffffff", surface: "#f5f5f5", text: "#111111" } }
const CATEGORIES = ["serif", "grotesk", "sans", "mono", "display", "rounded"]

describe("FONT_FACES", () => {
  it("has an entry for every FONTS family and no others", () => {
    expect(Object.keys(FONT_FACES).sort()).toEqual(Object.keys(FONTS).sort())
  })
  it("describes each family completely", () => {
    for (const [family, face] of Object.entries(FONT_FACES)) {
      expect(CATEGORIES, family).toContain(face.category)
      expect(face.license, family).toMatch(/^[A-Za-z0-9.-]+$/)
      expect(face.designer.length, family).toBeGreaterThan(2)
      expect(face.use.length, family).toBeGreaterThan(30)
      expect(face.use.includes("\n"), family).toBe(false)
      expect(Array.isArray(face.axes), family).toBe(true)
    }
  })
  it("names mono families mono", () => {
    for (const family of Object.keys(FONTS)) expect(/\bMono\b/.test(family), family).toBe(FONT_FACES[family].category === "mono")
  })
  it("builds a theme for every family, with the right family name and generic fallback", () => {
    for (const family of Object.keys(FONTS)) {
      const r = buildTheme({ ...base, typography: { fontFamily: { display: family, body: "Inter" } } }) as { ok: boolean; problems?: string[]; css?: string }
      expect(r.problems ?? [], family).toEqual([])
      expect(r.ok, family).toBe(true)
      const generic = FONT_FACES[family].category === "mono" ? "monospace" : FONT_FACES[family].category === "serif" ? "serif" : "sans-serif"
      expect(r.css, family).toContain(`--brand-font-display: "${fontFamilyName(family)}", ${generic};`)
    }
  })
})
