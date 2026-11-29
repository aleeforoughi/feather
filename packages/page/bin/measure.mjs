// feather-page measure: a page rendered headless at each width (390 and 1440 by default) and measured where it is
// drawn, with every finding by JSON pointer (each composed node carries its pointer in data-cx):
//   contrast    every text node's ink against the ground it is painted on (over a picture: the scrim's worst case)
//   overflow    text cut by its box, anything outside the screen, a page wider than the screen
//   covered     words another piece sits on
//   fold        the first screen's media share and its actions
//   type        the display-to-body ratio, and body lines longer than 80 characters or shorter than 20
//   targets     anything pressed smaller than 44 by 44 px
//   actions     filled (primary) actions per section
//   motion      moving pieces per section, against the budget
// Needs a Chromium through Playwright (playwright, playwright-core or @playwright/test installed beside it, or
// FEATHER_PLAYWRIGHT naming the module). Deterministic for a page, a brand and a browser.
import fs from "node:fs"
import path from "node:path"

/** Moving pieces a section may hold before its motion is a noise (the house budget). */
export const MOTION_BUDGET = 12
export const TARGET = 44

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".woff2": "font/woff2", ".woff": "font/woff", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml", ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm", ".glb": "model/gltf-binary" }

export async function browserModule() {
  const names = [process.env.FEATHER_PLAYWRIGHT, "playwright", "playwright-core", "@playwright/test"].filter(Boolean)
  for (const name of names) {
    try {
      const mod = await import(name)
      if (mod.chromium) return mod
    } catch {
      // try the next
    }
  }
  throw new Error("feather-page measure needs a Chromium through Playwright: install playwright (npm i -D playwright && npx playwright install chromium), or set FEATHER_PLAYWRIGHT")
}

/**
 * Measures `html` (a page built with its stylesheet at /__feather/feather-page.css and, optionally, its runtime at
 * /__feather/feather-page-runtime.js). `dir` is the page file's folder (relative media resolve from it); `assets` is
 * the folder holding feather-page.css, the runtime and fonts/.
 */
export async function measure({ html, dir, assets, widths = [390, 1440], shots, executablePath = process.env.CHROMIUM_PATH }) {
  const { chromium } = await browserModule()
  const browser = await chromium.launch(executablePath ? { executablePath } : {})
  const origin = "http://feather.measure"
  const base = `${origin}${path.resolve(dir).split(path.sep).map(encodeURIComponent).join("/")}/`
  const results = {}
  const problems = []
  try {
    for (const width of widths) {
      const height = width < 600 ? 844 : 900
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "no-preference" })
      const page = await context.newPage()
      await page.route(`${origin}/**`, async (route) => {
        const url = new URL(route.request().url())
        const p = decodeURIComponent(url.pathname)
        if (p === `${new URL(base).pathname}index.html`) return route.fulfill({ status: 200, contentType: "text/html", body: html })
        const file = p.startsWith("/__feather/") ? path.join(assets, p.slice("/__feather/".length)) : p
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: "" })
        return route.fulfill({ status: 200, contentType: TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream", body: fs.readFileSync(file) })
      })
      await page.goto(`${base}index.html`, { waitUntil: "load" })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(400)
      const r = await page.evaluate(inPage, { TARGET, MOTION_BUDGET })
      results[width] = r.summary
      for (const p of r.problems) problems.push({ width, ...p })
      if (shots) {
        fs.mkdirSync(shots, { recursive: true })
        await page.screenshot({ path: path.join(shots, `${width}.png`), fullPage: true })
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
  return { widths: results, problems }
}

/** Runs in the page. Returns { summary, problems }. Kept self-contained (it is serialised into the browser). */
async function inPage({ TARGET, MOTION_BUDGET }) {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  const vw = window.innerWidth
  const vh = window.innerHeight
  const problems = []
  const ptr = (el) => el.closest("[data-cx]")?.getAttribute("data-cx") ?? sectionPtr(el)
  const sectionPtr = (el) => {
    const s = el.closest("section")
    const all = [...document.querySelectorAll("main section")]
    return s ? `section ${all.indexOf(s)}${s.id ? ` #${s.id}` : ""}` : el.tagName.toLowerCase()
  }
  const add = (el, code, message, value) => problems.push({ pointer: typeof el === "string" ? el : ptr(el), code, message, ...(value !== undefined ? { value } : {}) })
  const visible = (el) => {
    const cs = getComputedStyle(el)
    if (cs.display === "none" || cs.visibility === "hidden" || el.closest("[hidden],[aria-hidden=true],[inert]")) return false
    const closed = el.closest("details:not([open])")
    if (closed && !el.closest("summary")) return false
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }
  const scrollable = (el) => el.closest(".cx-scroller,.cx-marquee,[data-slot=marquee],.cx-nav-list,[data-slot=marquee-viewport]")

  // ---- colour ----
  const ctx = document.createElement("canvas").getContext("2d")
  const rgba = (c) => {
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = "#000"
    ctx.fillStyle = c
    ctx.fillRect(0, 0, 1, 1)
    const d = ctx.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2], d[3] / 255]
  }
  const over = (top, bottom) => {
    const a = top[3] + bottom[3] * (1 - top[3])
    if (a === 0) return [0, 0, 0, 0]
    return [0, 1, 2].map((i) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a).concat(a)
  }
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }
  /** The grounds a text is painted on: the stack of backgrounds under it, and whether a picture sits beneath. */
  const grounds = (el) => {
    let color = [0, 0, 0, 0]
    let media = false
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n)
      if (n.classList.contains("cx-layers") && n.hasAttribute("data-scrim")) {
        // Words over a picture: the scrim over the worst picture (black and white both tried).
        const scrim = rgba(getComputedStyle(n.querySelector(":scope > .cx-scrim") ?? n).backgroundColor)
        media = true
        return { media, options: [over(color, over(scrim, [255, 255, 255, 1])), over(color, over(scrim, [0, 0, 0, 1]))] }
      }
      const bg = rgba(cs.backgroundColor)
      if (bg[3] > 0) color = over(color, bg)
      if (color[3] >= 0.99) return { media, options: [color] }
    }
    return { media, options: [over(color, rgba(getComputedStyle(document.body).backgroundColor || "#fff"))].map((c) => (c[3] < 1 ? over(c, [255, 255, 255, 1]) : c)) }
  }

  // ---- text nodes ----
  const texts = [...document.querySelectorAll("[data-kind=text], .cx-control, .cx-nav-link, .cx-mark")].filter(visible)
  let display = 0
  let body = 0
  let lowest = Infinity
  for (const el of texts) {
    const cs = getComputedStyle(el)
    const size = parseFloat(cs.fontSize)
    const weight = Number(cs.fontWeight) || 400
    const role = el.getAttribute("data-role")
    if (role === "display") display = Math.max(display, size)
    if (role === "body" && !body) body = size
    // Contrast.
    if (cs.color && !/transparent/.test(cs.color)) {
      const ink = rgba(cs.color)
      if (ink[3] > 0) {
        const { options } = grounds(el)
        const worst = Math.min(...options.map((g) => ratio(over(ink, g), g)))
        lowest = Math.min(lowest, worst)
        const large = size >= 24 || (size >= 18.66 && weight >= 700)
        const floor = large ? 3 : 4.5
        if (worst < floor) add(el, "contrast", `${worst.toFixed(2)}:1 for ${large ? "large" : "small"} text (needs ${floor}:1)`, Math.round(worst * 100) / 100)
      }
    }
    // Cut or outside the screen.
    const r = el.getBoundingClientRect()
    if (!scrollable(el)) {
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== "visible") add(el, "overflow", "the words are cut by their box")
      if (r.right > vw + 1 || r.left < -1) add(el, "overflow", `outside the screen (${Math.round(r.left)} to ${Math.round(r.right)} of ${vw})`)
      // Words wider than their box overflow it visibly: a word that does not fit its column.
      if (!cs.writingMode.startsWith("vertical") && el.scrollWidth > el.clientWidth + 2 && cs.overflowX === "visible" && el.clientWidth > 0) add(el, "overflow", `a word is wider than its column (${el.scrollWidth} in ${el.clientWidth})`)
    }
    // Body line length.
    if (role === "body" || role === "lede") {
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const per = ctx.measureText("the quick brown fox jumps over a lazy dog ").width / 42
      const chars = Math.round(el.clientWidth / per)
      if (chars > 80) add(el, "line-length", `about ${chars} characters a line (at most 80 reads well)`, chars)
      else if (chars < 20 && el.textContent.trim().length > 40) add(el, "line-length", `about ${chars} characters a line (at least 20 reads well)`, chars)
    }
  }
  // Covered words: each text, brought into view, must be what is under each of its lines.
  const y0 = scrollY
  // Measured at rest: the page turns entrances on at its first scroll (a scroll event comes a frame later), so they
  // are held off while the words are brought into view one by one.
  const still = document.createElement("style")
  still.textContent = "*,*::before,*::after{animation:none!important}"
  document.head.append(still)
  for (const el of texts.filter((x) => x.matches("[data-kind=text]") && !scrollable(x))) {
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" })
    // The page turns its entrances on at the first scroll; measured as drawn at rest, they stay off here.
    document.documentElement.removeAttribute("data-cx-motion")
    await frame()
    const range = document.createRange()
    range.selectNodeContents(el)
    for (const rect of [...range.getClientRects()].slice(0, 6)) {
      if (rect.width < 2 || rect.height < 2) continue
      const x = Math.min(vw - 1, Math.max(0, rect.left + rect.width / 2))
      const y = Math.min(vh - 1, Math.max(0, rect.top + rect.height / 2))
      const hit = document.elementFromPoint(x, y)
      const h = hit?.getBoundingClientRect()
      // Only a piece whose box holds the point covers the words (a tight display line's ascent is hit-tested beyond
      // its box, where it paints nothing).
      const holds = h && x >= h.left && x <= h.right && y >= h.top && y <= h.bottom
      if (hit && holds && hit !== el && !el.contains(hit) && !hit.contains(el)) {
        add(el, "covered", `covered by ${hit.closest("[data-cx]")?.getAttribute("data-cx") ?? hit.tagName.toLowerCase()}`, { at: [Math.round(x), Math.round(y)], words: [Math.round(rect.top), Math.round(rect.bottom)], over: [Math.round(h.top), Math.round(h.bottom)] })
        break
      }
    }
  }
  // Every control is reachable: brought into view, what is under its centre is the control itself.
  for (const el of document.querySelectorAll("main a[href], main button, main input, main summary, main [role=tab]")) {
    if (!visible(el) || scrollable(el) || el.closest(".cx-nav, [data-slot=marquee-copy]")) continue
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" })
    document.documentElement.removeAttribute("data-cx-motion")
    await frame()
    const r = el.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    if (x < 0 || x >= vw || y < 0 || y >= vh) continue
    const hit = document.elementFromPoint(x, y)
    if (hit && hit !== el && !el.contains(hit)) add(el, "covered", `the control is under ${hit.closest("[data-cx]")?.getAttribute("data-cx") ?? hit.closest("[data-slot]")?.getAttribute("data-slot") ?? hit.tagName.toLowerCase()}`)
  }
  scrollTo({ top: y0, behavior: "instant" })
  await frame()
  still.remove()
  // The page never runs wider than the screen.
  const wide = document.scrollingElement.scrollWidth
  if (wide > vw + 1) add("/", "overflow", `the page is ${wide}px wide on a ${vw}px screen`, wide)
  // Pieces outside the screen (turned pieces, bleeds).
  for (const el of document.querySelectorAll("[data-cx]")) {
    if (!visible(el) || scrollable(el) || el.closest(".cx-nav")) continue
    const r = el.getBoundingClientRect()
    if (r.right > vw + 2 || r.left < -2) {
      add(el, "overflow", `runs off the screen (${Math.round(r.left)} to ${Math.round(r.right)} of ${vw})`)
    }
  }
  // Targets.
  for (const el of document.querySelectorAll("main a[href], main button, main input, main summary, main [role=tab]")) {
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    const inline = getComputedStyle(el).display === "inline" && el.closest("p, li")
    // A hit area (Feather's hit-area: an absolutely placed ::after) counts as the target.
    const after = getComputedStyle(el, "::after")
    const hw = after.position === "absolute" ? parseFloat(after.width) || 0 : 0
    const hh = after.position === "absolute" ? parseFloat(after.height) || 0 : 0
    if (!inline && (Math.max(r.width, hw) < TARGET - 0.5 || Math.max(r.height, hh) < TARGET - 0.5)) add(el, "target", `${Math.round(r.width)} by ${Math.round(r.height)} px (needs ${TARGET} by ${TARGET})`)
  }
  // Filled actions and motion per section.
  const sections = [...document.querySelectorAll("main section")]
  // Motion as a visitor meets it: entrances attach on the first scroll.
  document.documentElement.setAttribute("data-cx-motion", "")
  await frame()
  const anims = document.getAnimations ? document.getAnimations() : []
  const perSection = sections.map((s, i) => {
    const primaries = s.querySelectorAll("[data-emphasis=primary]").length
    if (primaries > 1) add(`section ${i}${s.id ? ` #${s.id}` : ""}`, "actions", `${primaries} filled actions (one a section)`, primaries)
    const moving = new Set(anims.map((a) => a.effect?.target).filter((t) => t && s.contains(t))).size
    if (moving > MOTION_BUDGET) add(`section ${i}${s.id ? ` #${s.id}` : ""}`, "motion", `${moving} moving pieces (budget ${MOTION_BUDGET})`, moving)
    return { id: s.id || null, primaries, moving }
  })
  // The fold.
  let mediaArea = 0
  for (const el of document.querySelectorAll("[data-kind=media],[data-kind=film],[data-kind=scene],[data-kind=art],[data-slot=hero-media]")) {
    const r = el.getBoundingClientRect()
    const w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0))
    const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0))
    mediaArea += w * h
  }
  // Back at rest for the screenshot: every piece where it is drawn, no entrance pending.
  document.documentElement.removeAttribute("data-cx-motion")
  await frame()
  const foldActions = [...document.querySelectorAll("main a[href], main button, main input")].filter((el) => {
    if (!visible(el)) return false
    const r = el.getBoundingClientRect()
    return r.top < vh && r.bottom > 0
  }).length
  return {
    problems,
    summary: {
      width: vw,
      pageWidth: wide,
      fold: { mediaShare: Math.round((Math.min(mediaArea, vw * vh) / (vw * vh)) * 100) / 100, actions: foldActions },
      type: { display: Math.round(display), body: Math.round(body || 16), ratio: Math.round((display / (body || 16)) * 100) / 100 },
      lowestContrast: Number.isFinite(lowest) ? Math.round(lowest * 100) / 100 : null,
      texts: texts.length,
      sections: perSection,
    },
  }
}
