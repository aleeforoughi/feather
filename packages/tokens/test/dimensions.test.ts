import { describe, expect, it } from "vitest"
import { buildTheme, type BrandTokens } from "../src/index.mjs"
import theme from "../themes/feather.json"

const base = { ...theme.tokens, schema: "feather-tokens/4" } as BrandTokens
describe("component dimensions", () => {
  it("maps numeric lengths, proportions and fluid measurements", () => {
    const result = buildTheme({
      ...base,
      dimensions: {
        "brand-mark": { unit: "fluid", min: 1, vw: 2, max: 3 },
        "brand-ratio": { unit: "ratio", value: 0.75 },
        "brand-gap": { unit: "rem", value: 0.5 },
      },
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.css).toContain("--brand-mark: clamp(1rem, 2vw, 3rem);")
      expect(result.css).toContain("--brand-ratio: 0.75;")
      expect(result.css).toContain("--brand-gap: 0.5rem;")
    }
  })
  it("rejects invalid CSS and invalid sizes", () => {
    for (const [key, value] of [
      ["foo;}", 2],
      ["brand-height", -1],
      ["brand-x", "2rem; color:red"],
    ]) {
      expect(
        buildTheme({
          ...base,
          dimensions: { [key]: { unit: "rem", value } },
        } as BrandTokens).ok
      ).toBe(false)
    }
  })
})
