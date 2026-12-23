import fs from "node:fs"
import { describe, expect, it } from "vitest"
import { scriptsCss } from "../scripts/generate.ts"
import { LATIN_LINES, SCRIPTS, directionOf, localeAttributes, scriptOf } from "../src/index.ts"

describe("direction and script", () => {
  it.each([
    ["en-US", "ltr", "latin"], ["fa", "rtl", "arabic"], ["fa-IR", "rtl", "arabic"], ["ar-AE", "rtl", "arabic"], ["ur-PK", "rtl", "arabic"],
    ["he-IL", "rtl", "hebrew"], ["fa-Latn", "ltr", "latin"], ["ur-Latn-PK", "ltr", "latin"], ["az", "ltr", "latin"], ["az-Arab", "rtl", "arabic"], ["dv", "rtl", "latin"], ["ja-JP", "ltr", "latin"], ["not a locale", "ltr", "latin"],
  ])("reads %s as %s, %s", (locale, direction, script) => {
    expect(directionOf(locale)).toBe(direction)
    expect(scriptOf(locale)).toBe(script)
    expect(localeAttributes(locale)).toEqual({ lang: locale, dir: direction, "data-script": script })
  })

  it("gives joined letters no letter spacing, and Hebrew its own", () => {
    expect(SCRIPTS.arabic.tracking).toBe(0)
    expect(SCRIPTS.hebrew.tracking).toBe(1)
  })

  it("keeps every script's line heights on the 0.5rem grid and never under the Latin ones", () => {
    for (const script of Object.values(SCRIPTS))
      for (const [role, line] of Object.entries(script.lines)) {
        expect(Number.isInteger(line * 2), role).toBe(true)
        expect(line, role).toBeGreaterThanOrEqual(LATIN_LINES[role as keyof typeof LATIN_LINES])
      }
  })

  it("keeps the stylesheet in step with the table", () => {
    expect(fs.readFileSync(new URL("../css/scripts.css", import.meta.url), "utf8")).toBe(scriptsCss())
  })
})
