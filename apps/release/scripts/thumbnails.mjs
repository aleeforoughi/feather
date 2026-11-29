#!/usr/bin/env node
// The release's thumbnails: one picture per composition-grammar kind and per variant that changes how it looks, and
// one per library block variant, so a writer (a person, or a program that reads pictures) can see the options before
// choosing. Each is a small page rendered by Feather itself, captured at 960 by 600 in Chromium.
//
//   node scripts/thumbnails.mjs [<out dir>]     default dist/thumbnails; writes <name>.png and index.json
//   node scripts/thumbnails.mjs zip [<out.zip>] the folder as feather-thumbnails-<version>.zip
//
// Needs the build (dist/feather-page.css) and a Chromium through Playwright (FEATHER_PLAYWRIGHT, playwright,
// playwright-core or @playwright/test). Deterministic for a version and a browser.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"

const root = path.resolve(import.meta.dirname, "../../..")
const dist = path.join(import.meta.dirname, "../dist")
const version = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "../package.json"), "utf8")).version
const lib = await import(path.join(root, "packages/page/dist/index.js"))
const { browserModule } = await import(path.join(root, "packages/page/bin/measure.mjs"))

const PICTURE = "../assets/sheet-halcyon-a-hero.jpg"
const ASSETS = path.join(root, "conformance/compose/valid")
const BRAND = {
  schema: "feather-tokens/4",
  name: "Thumbnail",
  colors: { background: "#F3F0E8", surface: "#E9E5DA", text: "#1D2420", primary: "#2F5D46", primaryText: "#FFFFFF", accent: "#BB712B", mutedForeground: "#54635C", destructive: "#972112" },
  loudness: 1,
  typography: { fontFamily: { display: "Bricolage Grotesque", body: "Inter" }, headingWeight: 500 },
  shape: "rounded",
}

// ---- the compose thumbnails ----------------------------------------------------------------------------------------
const T = (role, text, extra = {}) => ({ kind: "text", role, text, ...extra })
const P = (col, children, extra = {}) => ({ kind: "place", col, phone: "1/-1", ...extra, children })
const words = { title: "Fired slowly", body: "Fourteen hours in the kiln, glazed by hand, made to be used every day." }
const art = "<svg viewBox='0 0 300 200' xmlns='http://www.w3.org/2000/svg'><circle cx='150' cy='100' r='80' fill='none' stroke='currentColor' stroke-width='6'/><path d='M150 100 L210 60' stroke='var(--accent)' stroke-width='8' stroke-linecap='round'/><circle cx='150' cy='100' r='10' fill='var(--accent)'/><text x='150' y='190' text-anchor='middle' font-size='18' fill='currentColor'>00:42</text></svg>"
const card = (name) => ({ kind: "frame", pad: "m", surface: "surface", radius: "m", children: [T("title", name), T("caption", "A short note", { tone: "muted" })] })

/** [name, tree, extra page fields]: what each thumbnail shows. */
function composeCases() {
  const out = []
  const add = (name, tree, extra = {}) => out.push({ name: `compose-${name}`, tree, extra })
  // Atoms.
  for (const role of Object.keys(lib.ROLE_MAX)) add(`text-role-${role}`, { kind: "stack", gap: "s", children: [T(role, role === "figure" ? "42" : role === "eyebrow" || role === "label" ? "Stoneware" : role === "display" ? "Fired slowly." : role === "quote" ? "It holds the heat like a stone in the sun." : words.body, role === "eyebrow" || role === "label" ? { case: "upper" } : {})] })
  for (const scale of ["normal", "huge", "poster"]) add(`text-scale-${scale}`, T("display", "Slowly", { scale }))
  for (const effect of ["none", "words", "highlight", "outline"]) add(`text-effect-${effect}`, T("display", "Fired slowly", { effect, scale: effect === "outline" ? "huge" : "normal" }))
  for (const tone of ["ink", "muted", "accent"]) add(`text-tone-${tone}`, { kind: "stack", gap: "s", children: [T("title", words.title, { tone }), T("body", words.body, { tone })] })
  for (const frame of ["none", "rounded", "circle", "arch", "pill", "cut"]) add(`media-frame-${frame}`, { kind: "layout", children: [P("4/10", [{ kind: "media", src: PICTURE, alt: "Still water", ratio: frame === "pill" ? "21:9" : "1:1", frame }]), P("1/4", [T("caption", frame)])] })
  for (const ratio of ["1:1", "4:5", "3:2", "16:9", "21:9"]) add(`media-ratio-${ratio.replace(":", "x")}`, { kind: "layout", children: [P("3/11", [{ kind: "media", src: PICTURE, alt: "Still water", ratio }]), P("1/3", [T("caption", ratio)])] })
  for (const form of ["circle", "pill", "arch", "ring", "line", "dots", "wave", "blob", "star"]) add(`shape-${form}`, { kind: "cluster", gap: "l", justify: "center", children: ["accent", "ink", "hero-gradient"].map((fill) => ({ kind: "shape", form, size: "l", fill, seed: 7 })) })
  add("rule", { kind: "stack", gap: "l", children: [T("title", words.title), { kind: "rule" }, T("body", words.body), { kind: "rule", weight: "strong" }] })
  add("mark", { kind: "mark", text: "Kiln & Co" })
  add("icon", { kind: "cluster", gap: "m", children: ["arrow-right", "arrow-up-right", "plus", "check", "star", "sparkle", "play", "globe", "sound"].map((name) => ({ kind: "icon", name, size: "l" })) })
  add("control-action", { kind: "cluster", gap: "s", children: ["primary", "secondary", "text"].map((emphasis) => ({ kind: "control", type: "action", emphasis, label: `${emphasis[0].toUpperCase()}${emphasis.slice(1)} action`, href: "#top" })) })
  add("control-ask-composer", { kind: "stack", gap: "s", children: [{ kind: "control", type: "composer", label: "Ask about a piece" }, { kind: "cluster", gap: "xs", children: [{ kind: "control", type: "ask", label: "How long does it take?" }, { kind: "control", type: "ask", label: "Can I visit?" }] }] }, { speaker: { kind: "company", name: "Kiln & Co" }, living: {} })
  add("control-language", { kind: "cluster", gap: "s", children: [{ kind: "control", type: "language", label: "Português", href: "/pt/", lang: "pt" }, { kind: "control", type: "language", label: "Français", href: "/fr/", lang: "fr" }] })
  add("art", { kind: "layout", children: [P("4/10", [{ kind: "art", svg: art, alt: "A dial at 42 seconds", ratio: "3:2" }])] })
  add("scene-poster", { kind: "layers", children: [{ kind: "scene", type: "shader", preset: "aurora", quality: "poster" }, { kind: "layout", height: "half", align: "end", children: [P("1/8", [T("display", "Fired slowly.")]), P("8/13", [T("body", words.body)])] }] })
  add("film", { kind: "layout", children: [P("3/11", [{ kind: "film", src: "../assets/kiln-film.mp4", poster: "../assets/kiln-film-poster.jpg", alt: "Glaze dripping", ratio: "16:9", frame: "rounded" }])] })
  // Molecules.
  add("layout-place", { kind: "layout", rows: 3, gap: "m", children: [P("1/8", [T("display", "Fired slowly.", { scale: "huge" })], { row: "1/3" }), P("7/13", [{ kind: "media", src: PICTURE, alt: "Still water", ratio: "4:5", frame: "rounded" }], { row: "1/4", z: 1 }), P("1/6", [T("body", words.body)], { row: "3/4" })] })
  for (const rotate of [-90, -12, -3, 6, 90]) add(`place-rotate-${rotate}`, { kind: "layout", children: [P("1/9", [T("display", "Fired slowly.")]), P("10/13", [T("figure", "1280°C", { tone: "accent" })], { rotate, justify: "start" })] })
  add("stack", { kind: "stack", gap: "m", children: [T("eyebrow", "Stoneware", { case: "upper" }), T("title", words.title), T("body", words.body)] })
  add("cluster", { kind: "cluster", gap: "s", children: ["Bowls", "Cups", "Plates", "Jugs", "Vases"].map((x) => ({ kind: "frame", pad: "xs", surface: "surface", radius: "pill", children: [T("label", x)] })) })
  add("split", { kind: "split", ratio: "5:7", valign: "center", children: [T("title", words.title), T("body", words.body)] })
  add("grid", { kind: "grid", columns: { phone: 1, desktop: 3 }, gap: "m", children: ["Bowl", "Cup", "Plate"].map(card) })
  add("offset", { kind: "grid", columns: 3, children: [card("Bowl"), { kind: "offset", start: 2, span: 1, shift: "down-m", children: [card("Cup")] }, card("Plate")] })
  for (const surface of ["none", "surface", "accent", "ink", "glass"]) add(`frame-${surface}`, { kind: "layers", children: [{ kind: "media", src: PICTURE, alt: "", decorative: true }, { kind: "layout", height: "half", align: "center", children: [P("3/11", [{ kind: "frame", pad: "l", surface, radius: "m", border: "hairline", children: [T("title", words.title), T("body", words.body)] }])] }] })
  add("layers", { kind: "layers", children: [{ kind: "media", src: PICTURE, alt: "Still water" }, { kind: "layout", height: "half", align: "end", children: [P("1/9", [T("display", "Fired slowly.")])] }] })
  add("bleed", { kind: "stack", gap: "m", children: [T("title", words.title), { kind: "bleed", children: [{ kind: "media", src: PICTURE, alt: "Still water", ratio: "21:9" }] }] })
  add("pin", { kind: "layout", children: [P("1/5", [{ kind: "pin", children: [T("title", "Held in view")] }]), P("6/13", [{ kind: "list", marker: "rule", children: ["One", "Two", "Three"].map((x) => T("body", `${x}: ${words.body}`)) }])] })
  for (const peek of ["none", "s", "m"]) add(`scroller-${peek}`, { kind: "scroller", peek, children: ["Bowl", "Cup", "Plate", "Jug"].map(card) })
  add("marquee", { kind: "marquee", children: ["Thrown by hand", "Fired for fourteen hours", "Made in Lisbon"].map((x) => T("title", x)) })
  for (const marker of ["number", "rule", "dot", "none"]) add(`list-${marker}`, { kind: "list", marker, children: ["Bisque at 950°C", "Glaze by hand", "Fire to 1280°C"].map((x) => T("body", x)) })
  add("disclosure", { kind: "stack", gap: "none", children: [{ kind: "disclosure", open: true, children: [T("title", "Is it safe in the dishwasher?"), T("body", "Yes: stoneware fired to 1280°C is dense enough.")] }, { kind: "disclosure", children: [T("title", "Can I visit?"), T("body", "On Saturday mornings.")] }] })
  add("reveal", { kind: "reveal", enter: "rise", children: [T("title", "Arrives"), T("title", "in turn"), T("title", "as you scroll")] })
  for (const style of ["underline", "pill", "numbers"]) add(`tabs-${style}`, { kind: "tabs", style, label: "Glazes", children: ["Ember", "Salt", "Ink"].map((label) => ({ kind: "pane", label, children: [T("body", `${label}: ${words.body}`)] })) })
  const links = ["Fire", "Glaze", "Pieces", "Ask"].map((label) => ({ kind: "control", type: "action", label, href: "#top" }))
  for (const position of ["top", "side", "floating", "inline"]) add(`nav-${position}`, { kind: "nav", position, style: "bar", children: [{ kind: "mark", text: "Kiln & Co", href: "#top" }, ...links] })
  for (const style of ["bar", "index", "pill", "rail", "numbers"]) add(`nav-style-${style}`, { kind: "nav", position: "inline", style, children: [{ kind: "mark", text: "Kiln & Co", href: "#top" }, ...links] })
  return out
}

// ---- the library thumbnails ----------------------------------------------------------------------------------------
function libraryCases() {
  const file = path.join(root, "packages/page/examples/studio-of-one-loud.page.json")
  const page = JSON.parse(fs.readFileSync(file, "utf8"))
  const out = []
  for (const [kind, range] of Object.entries(lib.BLOCK_RANGE)) {
    const base = page.sections.find((b) => b.block === kind)
    if (!base || !range.variants) continue
    for (const variant of range.variants) {
      if (range.needsMedia?.includes(variant) && !base.media) continue
      if (variant === "interactive" || (kind === "statement" && variant === "swap") || (kind === "quote" && variant === "rail")) continue
      // The block's content only (no knobs): each thumbnail shows the variant itself.
      const keep = new Set(["block", ...Object.keys(lib.blockFields(kind, 0)), ...Object.keys(range.fields ?? {})])
      const plain = Object.fromEntries(Object.entries(base).filter(([k]) => keep.has(k)))
      out.push({ name: `block-${kind}-${variant}`, block: { ...plain, variant, id: "top" }, library: page.library, brand: path.join(root, "packages/tokens/themes/studio.json") })
    }
  }
  return out
}

function documentOf(c) {
  const tokens = c.brand ? (() => { const b = JSON.parse(fs.readFileSync(c.brand, "utf8")); return b.tokens ?? b })() : BRAND
  const sections = c.tree ? [{ block: "composed", id: "top", purpose: "other", tree: c.tree }] : [c.block]
  const page = { schema: "feather.page/1", brand: tokens, title: c.name, sections, ...(c.library ? { library: c.library } : {}), ...(c.extra ?? {}) }
  let r = lib.validatePage(page)
  // A library block's field that belongs to another variant (a quote's items are the rail's) is left out.
  if (!r.ok && c.block) {
    for (const i of r.issues) if (i.code === "contradiction") delete page.sections[0][i.path.split("/")[3]]
    r = lib.validatePage(page)
  }
  if (!r.ok) throw new Error(`${c.name}: ${r.issues.map((i) => `${i.path} ${i.code}: ${i.message}`).join("; ")}`)
  const body = renderToStaticMarkup(React.createElement(lib.FeatherPage, { page: r.page, tokens }))
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/__feather/feather-page.css"><title>${c.name}</title></head><body>${body}</body></html>`
}

async function render(out) {
  const { chromium } = await browserModule()
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1, reducedMotion: "reduce" })
  const page = await context.newPage()
  const origin = "http://feather.thumbnail"
  const base = `${origin}${ASSETS.split(path.sep).map(encodeURIComponent).join("/")}/`
  let html = ""
  await page.route(`${origin}/**`, async (route) => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname)
    if (p.endsWith("/index.html")) return route.fulfill({ status: 200, contentType: "text/html", body: html })
    const file = p.startsWith("/__feather/") ? path.join(dist, p.slice(11)) : p
    if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: "" })
    const type = { ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4" }[path.extname(file)] ?? "application/octet-stream"
    return route.fulfill({ status: 200, contentType: type, body: fs.readFileSync(file) })
  })
  fs.mkdirSync(out, { recursive: true })
  const index = []
  const spec = lib.COMPOSE_KINDS
  for (const c of [...composeCases(), ...libraryCases()]) {
    html = documentOf(c)
    await page.goto(`${base}index.html`, { waitUntil: "load" })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(150)
    await page.screenshot({ path: path.join(out, `${c.name}.png`) })
    const kind = c.tree ? c.name.replace(/^compose-/, "").split("-")[0] : c.block.block
    index.push({ file: `${c.name}.png`, kind, ...(c.block ? { variant: c.block.variant } : {}), use: c.tree ? (spec[kind]?.use ?? "") : (lib.manifest().blocks[kind]?.variants?.[c.block.variant] ?? "") })
  }
  fs.writeFileSync(path.join(out, "index.json"), `${JSON.stringify({ version, thumbnails: index }, null, 2)}\n`)
  await browser.close()
  return index.length
}

const [cmd, arg] = process.argv.slice(2)
if (cmd === "zip") {
  const dir = path.join(dist, "thumbnails")
  const target = path.resolve(arg ?? path.join(dist, `feather-thumbnails-${version}.zip`))
  fs.rmSync(target, { force: true })
  execFileSync("zip", ["-qr", target, "."], { cwd: dir, stdio: "inherit" })
  console.log(`wrote ${target}`)
} else {
  const out = path.resolve(cmd ?? path.join(dist, "thumbnails"))
  console.log(`wrote ${await render(out)} thumbnails into ${out}`)
}
