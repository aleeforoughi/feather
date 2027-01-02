import { describe, expect, it } from "vitest"
import { buildTheme, type BrandTokens } from "../src/index.mjs"
import light from "../themes/qooe.json"
import dark from "../themes/qooe-dark.json"

describe("Qooe derives both themes from the same controls", () => {
  it("uses identical geometry and neutral component slots in both modes", () => {
    expect(light.tokens.dimensions).toEqual(dark.tokens.dimensions)
    expect(light.tokens.components).toEqual(dark.tokens.components)
    for (const theme of [light, dark]) {
      const output = buildTheme(theme.tokens as BrandTokens)
      expect(output.ok).toBe(true)
      if (!output.ok) continue
      for (const key of Object.keys(light.tokens.dimensions)) expect(output.css).toContain("--" + key + ":")
      for (const slot of ["media-rail", "media-selection", "media-clip", "media-playhead", "badge"])
        expect(output.css).toContain('[data-slot="' + slot + '"]')
      expect(theme.tokens.dimensions["q-logo-descriptor"].value).toBeLessThan(1)
    }
  })
})
