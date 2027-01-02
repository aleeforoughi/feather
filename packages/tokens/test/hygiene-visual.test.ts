import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { buildTheme } from "../src/engine.mjs"
import { LATEST_SCHEMA, migrateTokens } from "../src/index.mjs"
import { VISUAL_RULES, directionProblems, gridProblems, interactionProblems, hardCodedProblems, nameProblems, scanSource } from "../../../scripts/feather-hygiene.mjs"

// Gate 1 of the visual system (docs/visual-system.md section 12): every static rule catches a probe, and leaves the
// system's own values alone.

const FILE = "packages/react/src/components/ui/probe.tsx"
const rules = (source: string, exceptions: { file: string; value: string }[] = []) => [...new Set(scanSource(FILE, source, exceptions).map((f: { rule: string }) => f.rule))].sort()
const tsx = (className: string) => `export const P = () => <div data-slot="probe" className="${className}" />`

describe("scanSource: the rules", () => {
  it.each([
    ["spacing-step", "p-3.5"],
    ["spacing-step", "gap-1.5"],
    ["spacing-step", "h-9"],
    ["spacing-step", "size-7"],
    ["spacing-step", "-mt-2.5"],
    ["spacing-step", "hover:py-14"],
    ["spacing-step", "p-0.5"],
    ["spacing-step", "translate-y-px"],
    ["spacing-step", "-mt-px"],
    ["arbitrary-value", "min-h-[44px]"],
    ["arbitrary-value", "text-[0.8rem]"],
    ["arbitrary-value", "w-[calc(100%-2px)]"],
    ["arbitrary-value", "[&_svg]:size-[18px]"],
    ["arbitrary-value", "delay-[120ms]"],
    ["transition-all", "transition-all"],
    ["transition-all", "hover:transition-all"],
    ["duration", "duration-200"],
    ["duration", "duration-[300ms]"],
    ["ease", "ease-in-out"],
    ["ease", "ease-[cubic-bezier(0.22,1,0.36,1)]"],
    ["radius-tier", "rounded-lg"],
    ["radius-tier", "rounded-t-md"],
    ["radius-tier", "rounded-2xl"],
    ["border-width", "border-2"],
    ["border-width", "border-x-4"],
    ["border-width", "border-[3px]"],
    ["border-width", "border-[var(--x)]"],
    ["shadow", "shadow-sm"],
    ["shadow", "hover:shadow-xl"],
    ["shadow", "shadow-[0_0_0_1px_red]"],
    ["font-weight", "font-light"],
    ["font-weight", "font-black"],
    ["font-weight", "font-extrabold"],
    ["opacity", "opacity-60"],
    ["opacity", "disabled:opacity-50"],
    ["slash-opacity", "text-foreground/70"],
    ["slash-opacity", "border-border/50"],
    ["slash-opacity", "hover:text-muted-foreground/80"],
    ["slash-opacity", "stroke-primary/40"],
  ])("%s catches %s", (rule, className) => {
    expect(rules(tsx(className))).toContain(rule)
  })

  it("catches transition: all in a style or a stylesheet string", () => {
    expect(rules(`export const S = { transition: "all 150ms" }`)).toContain("transition-all")
    expect(rules("const css = `.x { transition: all 1s }`")).toContain("transition-all")
    expect(rules("const css = `.x { transition-property: all }`")).toContain("transition-all")
  })

  it.each([
    "p-0 p-2 p-4 p-6 p-8 p-10 p-12 p-16 p-20 p-24 p-32",
    "gap-element gap-group h-control size-control size-icon-slot px-control inset-content inset-action",
    "w-px h-px size-px w-full h-full min-h-0 top-1/2 inset-0 -translate-y-1/2",
    "rounded-xs rounded-control rounded-card rounded-dialog rounded-full rounded-none",
    "border border-t border-x border-line-primary border-transparent",
    "shadow-none shadow-1 shadow-2 shadow-3",
    "font-normal font-medium font-semibold font-bold",
    "opacity-0 opacity-100 opacity-disabled",
    "text-sm/6 text-fg-primary text-fg-secondary bg-primary/90 hover:bg-surface-hover",
    "motion-hover motion-state ease-standard type-label type-body",
    "text-xs text-sm text-base text-lg text-xl text-2xl text-3xl text-7xl",
  ])("accepts the system's own values: %s", (className) => {
    expect(rules(tsx(className))).toEqual([])
  })

  it("reads the utility under its variants, and ignores a variant's own brackets", () => {
    expect(rules(tsx("data-[state=open]:p-4 has-[>svg]:gap-2 [&_a:not(.x)]:h-control"))).toEqual([])
    expect(rules(tsx("data-[state=open]:p-3.5"))).toEqual(["spacing-step"])
    expect(rules(tsx("[&_button:not([role=radio])]:rounded-lg"))).toEqual(["radius-tier"])
  })

  it("accepts a listed optical exception for an arbitrary value, and never for the grid", () => {
    const exceptions = [{ file: FILE, value: "p-0.5" }, { file: FILE, value: "translate-y-px" }, { file: FILE, value: "after:-inset-[14px]" }]
    expect(rules(tsx("after:-inset-[14px]"), exceptions)).toEqual([])
    expect(rules(tsx("p-0.5"), exceptions)).toEqual(["spacing-step"])
    expect(rules(tsx("translate-y-px"), exceptions)).toEqual(["spacing-step"])
    // Another file is not covered.
    expect(rules(tsx("after:-inset-[14px]"), [{ file: "packages/react/src/other.tsx", value: "after:-inset-[14px]" }])).toEqual(["arbitrary-value"])
    expect(rules(tsx("rounded-lg"), [{ file: FILE, value: "rounded-lg" }])).toEqual(["radius-tier"])
  })

  it.each(["p-1", "gap-3", "px-3", "size-5", "h-11", "sm:mt-1"])("refuses a step off the 8px grid: %s", (className) => {
    expect(rules(tsx(className))).toEqual(["spacing-step"])
  })

  it("holds tokens to the grid, the corner scale and kebab-case", () => {
    expect(gridProblems("x.css", ":root { --control-height: 3rem; --radius-xs: 0.25rem; --radius-card: 1.5rem; --gap: 1rem; }")).toEqual([])
    expect(gridProblems("x.css", ":root { --radius-xs: 0.25rem; --radius-control: 0.5rem; }")).toEqual([])
    for (const css of ["--radius-xs: 3px", "--radius-card: 0px", "--radius-control: 4px", "--radius-control: 7px", "--radius-control: 0.75rem", "--radius-control: 9999px", "--control-height: 2.75rem", "--gap: 12px", "--radius-card: 0.625rem", "--text-sm--line-height: 1.25rem", "--myToken: 1", "padding: 20px", "line-height: 1.25rem"])
      expect(gridProblems("x.css", `:root { ${css}; }`), css).toHaveLength(1)
  })

  it("holds every reference theme to the same grid, corners and token names", () => {
    const dir = new URL("../themes/", import.meta.url)
    const known = new Set(["--spacing", ...(fs.readFileSync(new URL("../css/foundation.css", import.meta.url), "utf8").match(/--[\w-]+(?=[:,])/g) ?? [])])
    for (const file of fs.readdirSync(dir)) {
      const { tokens } = JSON.parse(fs.readFileSync(new URL(file, dir), "utf8"))
      // Keep the original /2 compatibility fixtures byte-stable. Check
      // every brand against the current schema used for new components.
      const current = migrateTokens(tokens, { to: LATEST_SCHEMA })
      expect(current.ok, file).toBe(true)
      if (!current.ok) continue
      const built = buildTheme(current.tokens)
      // Only custom stops explicitly provided by this theme can introduce status tokens.
      const allowed = new Set(known)
      // The engine validates component dimension names, units and bounds. Only declared roles may add variables.
      for (const name of Object.keys(tokens.dimensions ?? {})) allowed.add(`--${name}`)
      for (const key of Object.keys(tokens.colors)) {
        if (!/^q-status-[a-z]+(?:-[a-z]+)*-[123]$/.test(key)) continue
        allowed.add(`--${key}`)
        allowed.add(`--${key.slice(0, -2)}`)
      }
      expect(built.ok, file).toBe(true)
      if (!built.ok) continue
      expect(gridProblems(file, built.css), file).toEqual([])
      expect([...new Set((built.css ?? "").match(/--[\w-]+(?=:)/g))].filter((name) => !allowed.has(name) && name !== "--brand-font-mono"), file).toEqual([])
    }
  })

  it("keeps Qooe status gradients in sync with their WebGL stops", () => {
    const roles = {
      success: ["#35f48a", "#10d9bf", "#3395ff"],
      error: ["#ff343f", "#ff559d", "#ff8b32"],
      working: ["#178bff", "#8654ff", "#1937cc"],
      alert: ["#ffdf38", "#ffad1e", "#ff7417"],
      generating: ["#9435ff", "#e45cff", "#651aff"],
    }
    for (const name of ["qooe", "qooe-dark"]) {
      const { tokens } = JSON.parse(fs.readFileSync(new URL(`../themes/${name}.json`, import.meta.url), "utf8"))
      const built = buildTheme(tokens)
      if (!built.ok) throw new Error(built.problems?.join("; ") || `Could not build ${name}`)
      for (const [role, stops] of Object.entries(roles)) {
        const [a, b, c] = stops
        expect(built.css).toContain(`--q-status-${role}: linear-gradient(63.68deg, ${a} 0% 40%, ${b} 73%, ${c} 100%);`)
        stops.forEach((stop, i) => expect(built.css).toContain(`--q-status-${role}-${i + 1}: ${stop};`))
      }
      delete tokens.colors["q-status-success-2"]
      expect(buildTheme(tokens).ok).toBe(false)
    }
  })

  it("asks every focusable component for a focus mode, and every button for the shared motion", () => {
    expect(interactionProblems(FILE, '<button className="h-control">x</button>')).toHaveLength(2)
    // Another element in the file never excuses one, however its props are nested.
    expect(interactionProblems(FILE, '<div><Button /><summary className="hit-area">x</summary></div>')).toHaveLength(1)
    expect(interactionProblems(FILE, '<button className="focus-control" onClick={() => { if (a) { b({ c: { d: 1 } }) } }}>x</button>')).toHaveLength(1)
    expect(interactionProblems(FILE, "<button className={QUIET}>x</button>", 'export const QUIET = "focus-control button-motion"')).toEqual([])
    expect(interactionProblems(FILE, '<button className="focus-control button-motion">x</button>')).toEqual([])
    expect(interactionProblems(FILE, '<form className="focus-within:ring-2"><Button /></form>')).toHaveLength(1)
  })

  it("refuses fixed sides, and leaves a popup's own side and a centred mark alone", () => {
    for (const bad of ["pl-4", "text-left", "-right-2", "sm:ml-auto", "rounded-l-dialog", "pl-2!", "text-left!", "border-l-line-primary", "left-full", "rounded-tl-card"]) expect(directionProblems(FILE, tsx(bad)), bad).toHaveLength(1)
    for (const good of ["ps-4", "text-start", "data-[side=left]:-right-2", "left-1/2"]) expect(directionProblems(FILE, tsx(good)), good).toEqual([])
  })

  it("refuses hard-coded colours, offsets off the grid and names that break the convention", () => {
    expect(hardCodedProblems(FILE, 'const a = "#ff0000"')).toHaveLength(1)
    expect(hardCodedProblems(FILE, 'const a = `rgb(0 0 0 / 1)`')).toHaveLength(1)
    expect(hardCodedProblems(FILE, 'const a = "oklch(0.7 0.1 20)"')).toHaveLength(1)
    expect(hardCodedProblems(FILE, "sideOffset = 4")).toHaveLength(1)
    expect(hardCodedProblems(FILE, 'const a = "var(--primary)"; sideOffset = 8')).toEqual([])
    expect(nameProblems(FILE, '<i data-slot="myPart" />')).toHaveLength(1)
    expect(nameProblems(FILE, '<i data-slot="my-part" />')).toEqual([])
  })

  it("catches a bare lucide icon with size classes or a size prop, outside Icon", () => {
    const lucide = (props: string) => `import { CheckIcon } from "lucide-react"\nexport const P = () => <CheckIcon ${props} />`
    expect(rules(lucide('className="size-4"'))).toContain("bare-icon")
    expect(rules(lucide('className="h-4 w-4 text-fg-primary"'))).toContain("bare-icon")
    expect(rules(lucide("size={16}"))).toContain("bare-icon")
    expect(rules(lucide("width={16}"))).toContain("bare-icon")
    expect(rules(lucide('className={cn("size-4", x)}'))).toContain("bare-icon")
    expect(rules(lucide('className="text-fg-primary"'))).toEqual([])
    expect(rules(lucide("data-icon"))).toEqual([])
    expect(scanSource("packages/react/src/components/ui/icon.tsx", lucide('className="size-4"'))).toEqual([])
    const renamed = `import { CheckIcon as Tick } from "lucide-react"\nexport const P = () => <Tick className="size-4" />`
    expect(rules(renamed)).toContain("bare-icon")
  })

  it("catches a part without data-slot, in components only", () => {
    expect(rules(`export const P = () => <div className="p-4" />`)).toContain("data-slot")
    expect(rules(`export const P = () => <Dialog.Close className="p-4" />`)).toContain("data-slot")
    expect(rules(`export const P = () => <div data-slot="x" className="p-4" />`)).toEqual([])
    expect(rules(`export const P = () => <svg className="p-4"><path className="p-4" /></svg>`)).toEqual([])
    expect(scanSource("packages/react/src/lib/x.tsx", `export const P = () => <div className="p-4" />`)).toEqual([])
  })

  it("catches cva variants without data-variant", () => {
    const cvaWith = (attrs: string) => `const v = cva("x", { variants: { variant: { a: "p-4" } } })\nexport const P = ({ variant }) => <div data-slot="x" ${attrs} className={v({ variant })} />`
    expect(rules(cvaWith(""))).toContain("data-variant")
    expect(rules(cvaWith("data-variant={variant}"))).toEqual([])
  })

  it("catches an animated component that never reads the theme's motion", () => {
    expect(rules(`import { motion } from "motion/react"\nexport const P = () => <motion.div data-slot="x" />`)).toContain("theme-motion")
    expect(rules(`import { motion } from "motion/react"\nimport { useThemeMotion } from "../../lib/motion"\nexport const P = () => { useThemeMotion(); return <motion.div data-slot="x" /> }`)).toEqual([])
  })

  it("ignores comments", () => {
    expect(rules(`// p-3.5 rounded-lg transition-all\n/* shadow-sm font-light */\nexport const x = 1`)).toEqual([])
  })

  it("names every rule it reports", () => {
    expect(VISUAL_RULES).toEqual(["spacing-step", "arbitrary-value", "transition-all", "duration", "ease", "radius-tier", "border-width", "shadow", "font-weight", "opacity", "slash-opacity", "bare-icon", "data-slot", "data-variant", "theme-motion", "region", "scale-zero", "dpr-cap", "raf", "follow-glide", "reduced-motion", "focus-visible", "lcp-lazy"])
  })
})

// The expression rules (docs/visual-system.md section 14.4): the website layer only.
describe("scanSource: the website rules", () => {
  const SITE = "packages/expression/src/components/probe.tsx"
  const site = (source: string, file = SITE) => [...new Set(scanSource(file, source, []).map((f: { rule: string }) => f.rule))].sort()

  it.each([
    ["scale-zero", `export const k = [{ transform: "scale(0)" }, { transform: "scale(1)" }]`],
    ["scale-zero", `export const k = { scale: 0 }`],
    ["scale-zero", `export const P = () => <div data-slot="p" className="scale-0 hover:scale-100" />`],
    ["raf", `export const loop = () => requestAnimationFrame(loop)`],
    ["follow-glide", `el.addEventListener("pointermove", move); const step = () => { x = x + (tx - x) * 0.16 }`],
    ["dpr-cap", `export const r = window.devicePixelRatio`],
    ["focus-visible", `export const P = () => <button data-slot="p" className="focus:ring-2" />`],
    ["focus-visible", `export const css = "a:focus { outline: none }"`],
    ["lcp-lazy", `export const P = () => <img data-slot="p" alt="" src="a.avif" fetchPriority="high" loading="lazy" />`],
    ["reduced-motion", `export const P = () => <div data-slot="p" className="motion-reveal" />`],
  ])("%s catches %s", (rule, source) => {
    expect(site(source)).toContain(rule)
  })

  it("leaves the system's own values alone", () => {
    expect(site(`export const k = [{ transform: "scale(0.95)" }, { scale: 1 }]`)).toEqual([])
    expect(site(`export const P = () => <button data-slot="p" className="focus-visible:ring-2 focus-ring" />`)).toEqual([])
    expect(site(`export const P = () => <img data-slot="p" alt="" src="a.avif" fetchPriority="high" loading="eager" />`)).toEqual([])
    expect(site(`import { useReveal } from "../hooks"\nexport const P = () => <div data-slot="p" className="motion-reveal" />`)).toEqual([])
    expect(site(`export const loop = () => requestAnimationFrame(loop)`, "packages/expression/src/core/clock.ts")).toEqual([])
    expect(site(`export const r = Math.min(devicePixelRatio, 2)`, "packages/expression/src/core/world.ts")).toEqual([])
  })

  it("applies only to the website layer", () => {
    expect(rules(`export const loop = () => requestAnimationFrame(loop)`)).toEqual([])
  })

  it("lists the website rules", () => {
    for (const rule of ["scale-zero", "dpr-cap", "raf", "reduced-motion", "focus-visible", "lcp-lazy"]) expect(VISUAL_RULES).toContain(rule)
  })
})
