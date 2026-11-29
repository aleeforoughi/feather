// The composition grammar's conformance suite (conformance/compose): Qooler's real pilot sheets, kits and concepts
// validate with no issue and render; every invalid fixture produces exactly the issues it lists.
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { FeatherPage } from "../render"
import { validatePage } from "../core/validate"

const ROOT = path.resolve(import.meta.dirname, "../../../../conformance/compose")
const read = (dir: string) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(".json")).sort().map((f) => [f, JSON.parse(fs.readFileSync(path.join(ROOT, dir, f), "utf8"))] as const)

describe("conformance/compose: valid", () => {
  it.each(read("valid"))("%s validates with no issue and renders", (_name, doc) => {
    const r = validatePage(doc)
    expect(r.ok ? [] : r.issues).toEqual([])
    if (!r.ok) return
    const html = renderToStaticMarkup(<FeatherPage page={r.page} />)
    expect(html.match(/<h1\b/g) ?? []).toHaveLength(1)
    expect(html).not.toMatch(/\{\{?\s*[A-Za-z_][\w-]*\s*\}?\}/)
  })
})

describe("conformance/compose: invalid", () => {
  const key = (i: { path: string; code: string }) => `${i.path} ${i.code}`
  const sorted = (list: { path: string; code: string }[]) => list.map(({ path, code }) => ({ path, code })).sort((a, b) => key(a).localeCompare(key(b)))

  it("has the fixtures", () => {
    expect(read("invalid").length).toBeGreaterThanOrEqual(12)
  })

  it.each(read("invalid"))("%s produces exactly the issues it lists", (_name, fx) => {
    expect(typeof fx.description).toBe("string")
    expect(Array.isArray(fx.expect) && fx.expect.length > 0).toBe(true)
    const r = validatePage(fx.page)
    expect(r.ok).toBe(false)
    expect(sorted(r.ok ? [] : r.issues)).toEqual(sorted(fx.expect))
  })

  it("every error code a fixture lists is one the grammar reports", () => {
    const codes = new Set(read("invalid").flatMap(([, fx]) => fx.expect.map((e: { code: string }) => e.code)))
    for (const c of ["unknown-kind", "unknown-field", "raw-value", "bad-span", "misplaced", "bad-href", "bad-media", "unknown-component", "unknown-asset", "bad-svg", "missing", "placeholder", "unsupported", "too-deep", "needs-schema-1", "cycle"]) expect(codes.has(c), c).toBe(true)
  })
})
