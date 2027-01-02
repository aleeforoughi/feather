import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { buildTheme, type BrandTokens } from "../src/index.mjs"
import light from "../themes/qooe.json"
import dark from "../themes/qooe-dark.json"

describe("Qooe derives both themes from the same controls", () => {
  it("keeps the script-aware typography aligned to both generated themes", () => {
    const css = readFileSync(new URL("../fonts/qooe.css", import.meta.url), "utf8")
    for (const theme of [light, dark]) {
      const { fontFamily, display } = theme.tokens.typography
      for (const [role, family] of Object.entries(fontFamily)) {
        expect(css).toContain(`--brand-font-${role}: "IBM Plex Sans Arabic", "${family} Variable"`)
      }
      expect(css).toContain(`--q-title-tracking: ${String(display.xl.tracking.min).replace("-0.", "-.")}em`)
    }
    for (const weight of [300, 400, 500, 600, 700]) {
      const file = `plex-arabic-${weight}.woff2`
      expect(css).toContain(file)
      expect(readFileSync(new URL(`../fonts/plex/${file}`, import.meta.url)).toString("ascii", 0, 4)).toBe("wOF2")
    }
  })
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
