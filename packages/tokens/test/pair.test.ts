import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { buildTheme, buildThemePair } from "../src/index.mjs"

const light = { colors: { primary: "#336699", background: "#ffffff", surface: "#f5f5f5", text: "#111111" }, typography: { fontFamily: { display: "Inter", body: "Inter" } } }
const dark = { colors: { primary: "#7aa7d9", background: "#0f1115", surface: "#181b21", text: "#f2f2f2" }, typography: { fontFamily: { display: "Sora", body: "Inter" } } }

describe("buildThemePair", () => {
  it("keeps the light theme on :root and scopes the dark one to .dark", () => {
    const pair = buildThemePair(light, dark)
    expect(pair.ok).toBe(true)
    if (!pair.ok) return
    const single = buildTheme(light)
    expect(single.ok && pair.css.startsWith(single.css)).toBe(true)
    expect(pair.css).toContain(":root:root.dark,\n.dark.dark.dark {")
    const darkBlock = pair.css.slice(pair.css.indexOf(":root:root.dark"))
    expect(darkBlock).toContain("--background: #0f1115;")
    expect(darkBlock).toContain("color-scheme: dark;")
    expect(pair.fonts).toContain("fonts/sora.css")
    expect(pair.fonts).toContain("fonts/inter.css")
    expect(pair.fonts.match(/fonts\/inter\.css/g)).toHaveLength(1)
  })

  it("refuses a dark theme on a light ground, and says which side failed", () => {
    expect(buildThemePair(light, light)).toEqual({ ok: false, problems: [expect.stringMatching(/^dark: colors.background must be dark/)] })
    const broken = buildThemePair(light, { colors: { primary: "nope" } })
    expect(broken.ok).toBe(false)
    if (!broken.ok) expect(broken.problems.every((p) => p.startsWith("dark: "))).toBe(true)
  })
})

describe("feather-brand --dark", () => {
  it("writes both themes into brand.css", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "feather-brand-pair-"))
    fs.mkdirSync(path.join(dir, "brand"))
    fs.writeFileSync(path.join(dir, "brand/tokens.json"), JSON.stringify(light))
    fs.writeFileSync(path.join(dir, "brand/dark.json"), JSON.stringify(dark))
    const bin = path.resolve(import.meta.dirname, "../bin/feather-brand.mjs")
    expect(execFileSync(process.execPath, [bin, "--dark", "brand/dark.json"], { cwd: dir, encoding: "utf8" })).toContain("Brand theme applied")
    const css = fs.readFileSync(path.join(dir, "src/styles/brand.css"), "utf8")
    expect(css).toContain("--background: #ffffff;")
    expect(css).toContain(".dark.dark.dark {")
    fs.rmSync(dir, { recursive: true, force: true })
  })
})
