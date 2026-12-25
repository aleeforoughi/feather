import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const root = path.resolve(import.meta.dirname, "../../..")
const read = (name: string) => fs.readFileSync(path.join(root, "packages/tokens/brand", name), "utf8")
const shapes = (svg: string) => [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1])

describe("Feather's logo", () => {
  it("is one colour that follows the text, and named for a screen reader", () => {
    for (const name of ["feather-symbol.svg", "feather-logo.svg"]) {
      expect(read(name)).toContain('fill="currentColor" role="img" aria-label="Feather"')
      expect(read(name).match(/fill=/g)).toHaveLength(1)
    }
  })

  it("has the same shapes in every file", () => {
    expect(shapes(read("feather-symbol.svg"))).toHaveLength(2)
    expect(shapes(read("feather-icon.svg"))).toEqual(shapes(read("feather-symbol.svg")))
    expect(shapes(read("feather-logo.svg"))).toHaveLength(9)
    expect(shapes(read("feather-logo-on-dark.svg"))).toEqual(shapes(read("feather-logo.svg")))
    expect(fs.readFileSync(path.join(root, "apps/showcase/public/feather-icon.svg"), "utf8")).toBe(read("feather-icon.svg"))
  })
})
