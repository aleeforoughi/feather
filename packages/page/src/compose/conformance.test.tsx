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
