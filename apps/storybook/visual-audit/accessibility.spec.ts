import { readFileSync, readdirSync } from "node:fs"
import { createRequire, stripTypeScriptTypes } from "node:module"
import path from "node:path"
import { buildTheme, contrastRatio } from "@aleeforoughi/feather-tokens"
import { expect, test } from "@playwright/test"
import { compile } from "tailwindcss"
import { REPO } from "./expected"

// Colours come from the browser, including the rendered gradient stops, colour
// mixes and placeholder pseudo-element. Use the same classes as the atoms.
const controls = `
  <main class="bg-card">
    <button data-slot="button" data-variant="secondary" class="border border-line-secondary focus-control">Edit</button>
    <button data-slot="button" data-variant="outline" class="border border-line-primary focus-control">Back</button>
    <button data-slot="button" data-feather-emphasis="neutral" class="border border-transparent bg-primary text-primary-foreground">Later</button>
    <button data-slot="button" data-feather-emphasis="primary" class="border border-transparent bg-primary text-primary-foreground"
      style="--fill-x:1;--fill-y:1">Save</button>
    <button data-slot="select-trigger" class="border border-line-primary" data-placeholder>Pick an option</button>
    <label>Email<input data-slot="input" class="border border-line-primary focus-field placeholder:text-fg-tertiary" placeholder="name@example.com"></label>
    <label>Notes<textarea data-slot="textarea" class="border border-line-primary placeholder:text-fg-tertiary" placeholder="Optional"></textarea></label>
    <div class="bg-surface-subtle"><span class="text-fg-tertiary">Your settings apply to all projects.</span></div>
  </main>`

async function foundation() {
  const tailwind = readFileSync(createRequire(import.meta.url).resolve("tailwindcss/index.css"), "utf8")
  const css = readFileSync(path.join(REPO, "packages/tokens/css/foundation.css"), "utf8").replace(/^@import .*$/gm, "")
  const compiler = await compile(tailwind + "\n" + css)
  return compiler.build(["bg-surface-base", ...Array.from(controls.matchAll(/class="([^"]+)"/g), m => m[1]).join(" ").split(" ")])
}

test("every reference theme keeps text, active boundaries and focus legible", async ({ page }) => {
  const css = await foundation()
  const themes = path.join(REPO, "packages/tokens/themes")
  const files = readdirSync(themes).filter(file => file.endsWith(".json"))
  expect(files.length).toBeGreaterThan(0)
  await page.emulateMedia({ reducedMotion: "reduce" })
  for (const file of files) {
    const theme = buildTheme(JSON.parse(readFileSync(path.join(themes, file), "utf8")).tokens)
    if (!theme.ok) throw new Error("Invalid reference theme " + file)
    await page.setContent(`<!doctype html><style>${css}\n${theme.css}</style><body class="bg-surface-base">${controls}</body>`)
    await page.keyboard.press("Tab")
    await expect(page.getByRole("button", { name: "Edit" })).toBeFocused()
    const palette = await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const ctx = document.createElement("canvas").getContext("2d")!
      const hex = (color: string) => {
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
        const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data
        return alpha === 255 ? "#" + [r, g, b].map(c => c.toString(16).padStart(2, "0")).join("") : "transparent"
      }
      const style = (q: string, pseudo?: string) => getComputedStyle(document.querySelector(q)!, pseudo)
      const primary = style('[data-feather-emphasis="primary"]')
      const quiet = style('[data-feather-emphasis="neutral"]')
      const stops = primary.backgroundImage.match(/rgba?\([^)]+\)/g) ?? [primary.backgroundColor]
      const edges = [...document.querySelectorAll('[data-slot]:not([data-feather-emphasis="primary"])')].map(el => {
        const s = getComputedStyle(el)
        const name = el.getAttribute("data-variant") ?? el.getAttribute("data-slot")
        return { name, color: hex(s.borderTopColor), width: parseFloat(s.borderTopWidth) }
      })
      return {
        edges, backgrounds: [hex(style("body").backgroundColor), hex(style("main").backgroundColor)],
        focus: hex(style(":focus").outlineColor), focusStyle: style(":focus").outlineStyle,
        primary: hex(primary.color), stops: stops.map(hex), quiet: hex(quiet.color), wash: hex(quiet.backgroundColor),
        hint: hex(style("span").color), tinted: hex(style(".bg-surface-subtle").backgroundColor),
        placeholders: [hex(style("input", "::placeholder").color), hex(style("textarea", "::placeholder").color), hex(style("[data-placeholder]").color)],
      }
    })
    const check = (ink: string, bg: string, target: number, label: string) =>
      expect(contrastRatio(ink, bg) ?? 0, `${file} ${label} ${ink} against ${bg}`).toBeGreaterThanOrEqual(target)
    expect(palette.focusStyle).toBe("solid")
    for (const bg of palette.backgrounds) {
      for (const edge of palette.edges) {
        expect(edge.width).toBeGreaterThan(0)
        check(edge.color, bg, 3, edge.name ?? "edge")
      }
      check(palette.focus, bg, 3, "focus")
      for (const ink of palette.placeholders) check(ink, bg, 4.5, "placeholder")
    }
    check(palette.hint, palette.tinted, 4.5, "helper")
    check(palette.quiet, palette.wash, 4.5, "quiet action")
    for (const stop of palette.stops) check(palette.primary, stop, 4.5, "primary action")
  }
})

test("contrast and motion preferences preserve focus without resting outlines or moving fills", async ({ page }) => {
  await page.emulateMedia({ contrast: "more", reducedMotion: "reduce" })
  await page.setContent(`<!doctype html><style>${await foundation()}</style>${controls}`)
  const edit = page.getByRole("button", { name: "Edit" })
  const save = page.getByRole("button", { name: "Save" })
  await page.keyboard.press("Tab")
  await expect(edit).toBeFocused()
  await expect(edit).toHaveCSS("outline-width", "3px")
  await expect(edit).toHaveCSS("border-top-color", await edit.evaluate(el => getComputedStyle(el).color))
  await expect(save).toHaveCSS("background-position", "50% 50%")
  await page.locator("main").evaluate(el => el.setAttribute("data-motion", "reduced"))
  await page.emulateMedia({ contrast: "no-preference", forcedColors: "active", reducedMotion: "no-preference" })
  await expect(save).toHaveCSS("background-position", "50% 50%")
  await expect(save).toHaveCSS("outline-style", "none")
  await expect(edit).toHaveCSS("outline-style", "solid")
  await page.keyboard.press("Tab")
  await expect(edit).toHaveCSS("outline-style", "none")
  await expect(page.getByRole("button", { name: "Back" })).toHaveCSS("outline-style", "solid")
})

// Exercise the actual components, including icon-only actions and labels
// provided by an adjacent element rather than the aria-label attribute.
test("Storybook controls expose names and work from the keyboard", async ({ page }) => {
  for (const [id, role, name] of [
    ["button--icon-only", "button", "Send email"],
    ["input--with-label", "textbox", "Email"],
    ["checkbox--with-label", "checkbox", "Accept terms and conditions"],
    ["switch--default", "switch", "Toggle"],
  ] as const) {
    await page.goto("/iframe.html?id=atoms-" + id + "&viewMode=story")
    const control = page.locator("#storybook-root").getByRole(role, { name, exact: true })
    await expect(control).toHaveAccessibleName(name)
    await page.keyboard.press("Tab")
    await expect(control).toBeFocused()
    if (role === "checkbox" || role === "switch") {
      await page.keyboard.press("Space")
      await expect(control).toBeChecked()
      await page.keyboard.press("Space")
      await expect(control).not.toBeChecked()
    } else if (role === "textbox") {
      await page.keyboard.type("name@example.com")
      await expect(control).toHaveValue("name@example.com")
    } else {
      await control.evaluate(el => el.addEventListener("click", () => el.setAttribute("data-activated", "true")))
      await page.keyboard.press("Enter")
      await expect(control).toHaveAttribute("data-activated", "true")
    }
  }
})

test("tilt follows a trusted opt-in, rotates with the screen, and stops when hidden or reduced", async ({ page }) => {
  await page.setContent('<button data-feather-tilt>Tilt light</button>')
  const source = readFileSync(path.join(REPO, "packages/react/src/lib/tilt.ts"), "utf8")
  await page.addScriptTag({ content: `
    let requests = 0
    window.DeviceOrientationEvent = { requestPermission: async () => ++requests === 1 ? "denied" : "granted" }
    ${stripTypeScriptTypes(source).replace("export function observeTilt", "function observeTilt")}
    const first = observeTilt(document)
    const last = observeTilt(document)
    window.endTilt = () => { first(); last() }
    window.requestCount = () => requests
    document.querySelector("button").click()
  ` })
  const tilt = page.getByRole("button", { name: "Tilt light" })
  const requests = () => page.evaluate("requestCount()")
  const xy = () => page.evaluate(() => ["--fill-x", "--fill-y"].map(name => document.documentElement.style.getPropertyValue(name)))
  const move = (beta: number, gamma: number) => page.evaluate(([beta, gamma]) => {
    window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta, gamma }))
  }, [beta, gamma])
  await move(15, 8)
  expect(await requests()).toBe(0)
  expect(await xy()).toEqual(["", ""])
  await tilt.click()
  await expect(tilt).toHaveAttribute("data-feather-tilt-state", "denied")
  await tilt.click()
  await expect(tilt).toHaveAttribute("aria-pressed", "true")
  expect(await requests()).toBe(2)
  await move(15, 8)
  await move(15, 50)
  await expect.poll(xy).toEqual(["1.000", "0.000"])
  await page.evaluate(() => {
    Object.defineProperty(screen.orientation, "angle", { value: 90 })
    screen.orientation.dispatchEvent(new Event("change"))
  })
  await move(15, 8)
  await move(60, 8)
  await expect.poll(xy).toEqual(["1.000", "0.000"])
  const hide = (value: boolean) => page.evaluate(hidden => {
    Object.defineProperty(document, "hidden", { value: hidden, configurable: true })
    document.dispatchEvent(new Event("visibilitychange"))
  }, value)
  await hide(true)
  await move(8, 36)
  await move(8, 70)
  expect(await xy()).toEqual(["", ""])
  await hide(false)
  await move(8, 36)
  await move(8, 70)
  await expect.poll(xy).toEqual(["0.000", "-1.000"])
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(tilt).toHaveAttribute("aria-pressed", "false")
  await tilt.click()
  expect(await requests()).toBe(2)
  expect(await xy()).toEqual(["", ""])
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await tilt.click()
  await expect(tilt).toHaveAttribute("aria-pressed", "true")
  await tilt.click()
  await expect(tilt).toHaveAttribute("aria-pressed", "false")
  await page.evaluate("endTilt()")
  await tilt.click()
  expect(await requests()).toBe(3)
})
