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

const guideFixture = `
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    main { height: 100dvh; }
    #near { display: block; padding: 1rem; }
    footer { position: fixed; inset: auto 0 0; height: 5rem; }
  </style>
  <main data-feather-cursor="scroll" data-feather-guide="Scroll" data-feather-guide-touch="Swipe to continue">
    <button id="near" data-feather-guide="Next action">Continue</button>
    <div data-feather-hold>
      <a href="#project" id="project">New project</a>
      <span data-feather-peek>More details</span>
      <button data-feather-options aria-haspopup="menu">Options</button>
    </div>
    <footer><input aria-label="Notes"></footer>
  </main>`

const guideCode = () => ["cursor-guide", "gestures"].map(file => stripTypeScriptTypes(
  readFileSync(path.join(REPO, "packages/react/src/lib", file + ".ts"), "utf8")
).replaceAll("export function ", "function ")).join("\n") + `
  const stopCursor = observeCursor(document)
  const stopGestures = observeGestures(document)
  let opened = 0
  document.querySelector('[data-feather-options]').onclick = () => document.body.dataset.opened = String(++opened)
  window.releaseGuides = () => { stopGestures(); stopCursor() }
`

test("cursor eases between solid surfaces and transparent gradient actions with permanent edges", async ({ page }) => {
  await page.setContent(`<!doctype html><style>${await foundation()}
    body { margin: 0; background: #111; min-height: 100vh }
    button { color: #111; background: linear-gradient(90deg, #cff, #fff); padding: 2rem }
    .reverse button { color: white; background: linear-gradient(90deg, #111, #222) }
  </style><button><span>Start</span></button><button data-feather-options>More</button>`)
  await page.addScriptTag({ content: guideCode() })
  const ring = page.locator("[data-feather-ring]")
  await page.mouse.move(300, 300)
  await expect(ring).toHaveAttribute("data-surface", "dark")
  const edge = () => ring.evaluate(el => {
    const style = getComputedStyle(el, "::before")
    return [style.borderTopColor, style.boxShadow]
  })
  const [bright, outline] = await edge()
  expect(outline).not.toBe("none")
  await page.locator("button span").hover()
  await expect(ring).toHaveAttribute("data-surface", "light")
  await expect.poll(edge).toEqual(["rgb(17, 17, 20)", outline])
  await page.evaluate(() => document.documentElement.classList.add("reverse"))
  await expect(ring).toHaveAttribute("data-surface", "dark")
  await expect.poll(edge).toEqual([bright, outline])
  const timing = await ring.evaluate(el => getComputedStyle(el, "::before").transitionDuration)
  expect(parseFloat(timing)).toBeGreaterThan(0)
  await page.evaluate("releaseGuides()")
})

test("cursor stays at the hit point through press and release, preserving native input and contrast preferences", async ({ page }) => {
  await page.setContent(`<!doctype html><style>${await foundation()}</style>${guideFixture}`)
  await page.addScriptTag({ content: guideCode() })
  const ring = page.locator("[data-feather-ring]")
  const hint = page.locator("[data-feather-hint]")
  const button = page.getByRole("button", { name: "Continue" })
  await page.mouse.move(16, 16)
  await expect(ring).toHaveAttribute("data-intent", "action")
  await expect(ring).toHaveCSS("pointer-events", "none")
  await expect(ring).toHaveAttribute("aria-hidden", "true")
  await expect(hint).toHaveText("Next action")
  await expect(button).toHaveCSS("cursor", "none")
  const box = (await ring.boundingBox())!
  expect([box.x + box.width / 2, box.y + box.height / 2]).toEqual([16, 16])
  await page.mouse.down()
  await expect(ring).toHaveAttribute("data-pressed", "")
  await expect(hint).toBeHidden()
  await page.mouse.up()
  await expect(ring).not.toHaveAttribute("data-pressed")
  await page.getByRole("textbox").hover()
  await expect(ring).toBeHidden()
  await page.mouse.move(200, 300)
  await expect(ring).toHaveAttribute("data-intent", "scroll")
  await expect(hint).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(hint).toBeHidden()
  await expect(ring).toBeHidden()
  await page.mouse.move(240, 280)
  await expect(ring).toBeVisible()
  await page.evaluate(() => {
    const dialog = document.createElement("dialog")
    dialog.innerHTML = "<button>Close</button>"
    document.body.appendChild(dialog)
    dialog.showModal()
  })
  await page.getByRole("button", { name: "Close" }).hover()
  await expect(ring).toBeHidden()
  await page.keyboard.press("Escape")
  for (const media of [
    { contrast: "more" },
    { contrast: "no-preference", forcedColors: "active" },
    { forcedColors: "none", reducedMotion: "reduce" },
  ] as const) {
    await page.emulateMedia(media)
    await page.mouse.move(20, 16)
    await expect(ring).toBeHidden()
    await expect(button).not.toHaveCSS("cursor", "none")
  }
  await page.evaluate("releaseGuides()")
  await expect(ring).toHaveCount(0)
  await expect(hint).toHaveCount(0)
})

test("desktop scroll guidance fades once and returns to a normal pointer", async ({ page }) => {
  await page.setContent(`<!doctype html><style>${await foundation()}</style>${guideFixture}`)
  await page.addScriptTag({ content: guideCode() })
  const hint = page.locator("[data-feather-hint]")
  const ring = page.locator("[data-feather-ring]")
  await page.mouse.move(200, 300)
  await expect(hint).toHaveText("Scroll")
  await expect(ring).toHaveAttribute("data-intent", "scroll")
  await expect(hint).toHaveCSS("border-top-width", "0px")
  await page.evaluate(() => window.dispatchEvent(new Event("load")))
  await expect(hint).toBeVisible()
  await page.mouse.wheel(0, 100)
  await expect(ring).toHaveAttribute("data-intent", "rest")
  await expect(hint).toBeHidden()
  await page.mouse.move(40, 20)
  await page.mouse.move(250, 310)
  await expect(ring).toHaveAttribute("data-intent", "rest")
  await expect(hint).toBeHidden()
})

test.describe("touch and keyboard alternatives", () => {
  test.use({ viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true })

  test("phone demonstrates a swipe three times then dismisses across pages", async ({ page }) => {
    await page.route("https://feather.test/**", route => route.fulfill({ contentType:"text/html", body: "<!doctype html>" }))
    await page.goto("https://feather.test/")
    const ui = `<!doctype html><style>${await foundation()}</style>${guideFixture}`
    await page.setContent(ui)
    await page.addScriptTag({ content: guideCode() })
    const hint = page.locator("[data-feather-hint]")
    await expect(hint).toHaveText("Swipe to continue")
    await expect(hint).toHaveCSS("border-top-width", "0px")
    await expect(hint).toHaveCSS("border-radius", "8px")
    const hand = hint.locator('[data-feather-gesture="swipe"] path').last()
    await expect(hand).toHaveCSS("animation-iteration-count", "3")
    await expect(hand).toHaveCSS("animation-timing-function", "ease-in-out")
    const glass = await hint.evaluate(el => {
      const layer = getComputedStyle(el, "::before")
      return { blur: layer.backdropFilter, mask: layer.maskImage, edge: parseFloat(layer.left),
        text: getComputedStyle(el).filter, icon: getComputedStyle(el.querySelector("svg")!).filter }
    })
    expect(glass.blur).toContain("blur(")
    expect(glass.mask.match(/linear-gradient/g)).toHaveLength(2)
    expect(glass.edge).toBeLessThan(0)
    expect([glass.text, glass.icon]).toEqual(["none", "none"])
    const exit = await page.evaluate(() => {
      const node = document.querySelector("[data-feather-hint]")!
      document.dispatchEvent(new Event("scroll"))
      return node.getAnimations().map(a => a instanceof CSSAnimation && a.animationName)
    })
    expect(exit).toContain("feather-guide-exit")
    await expect(hint).toBeHidden()
    await page.goto("https://feather.test/another")
    await page.setContent(ui)
    await page.addScriptTag({ content: guideCode() })
    await expect(hint).toBeHidden()
  })

  test("a dynamically mounted touch guide stays still with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setContent(`<!doctype html><style>${await foundation()}</style>${guideFixture.replace("data-feather-guide-touch", "data-placeholder-touch")}`)
    await page.addScriptTag({ content: guideCode() })
    const hint = page.locator("[data-feather-hint]")
    await expect(hint).toBeHidden()
    await page.evaluate(() => {
      const host = document.querySelector("main")!
      host.dataset.featherGuideTouch = "Pinch to zoom"
      host.dataset.featherCursor = "zoom"
      document.body.append(host)
    })
    await expect(hint).toBeVisible()
    await expect(hint.locator('[data-feather-gesture="pinch"] path').last()).toHaveCSS("animation-name", "none")
  })

  test("touch hint avoids the composer, upcoming keyboard and reserved space", async ({ page }) => {
    await page.setContent(`<!doctype html><style>${await foundation()}</style>${guideFixture}`)
    await page.addScriptTag({ content: guideCode() })
    const hint = page.locator("[data-feather-hint]")
    await expect(hint).toBeVisible()
    await expect(hint).toHaveText("Swipe to continue")
    const box = (await hint.boundingBox())!
    const footer = (await page.locator("footer").boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(footer.y)
    expect(box.x).toBeGreaterThan(0)
    expect(box.x + box.width).toBeLessThan(390)
    await page.evaluate(() => {
      document.querySelector("main")!.insertAdjacentHTML("beforeend",
        '<nav inert style="position:fixed;inset:0"><a href="#more">More</a></nav>' +
        '<nav style="visibility:hidden;position:fixed;inset:0"></nav>' +
        '<div role="banner" style="position:fixed;inset:0 0 auto;height:84px"></div>' +
        '<div data-feather-reserve style="position:fixed;inset:160px 0 0"></div>')
      window.dispatchEvent(new Event("resize"))
    })
    await expect(hint).toBeVisible()
    const free = (await hint.boundingBox())!
    expect(free.y).toBeGreaterThanOrEqual(84)
    expect(free.y + free.height).toBeLessThanOrEqual(160)
    await page.getByRole("textbox").focus()
    await expect(hint).toBeHidden({ timeout: 500 })
    await page.setViewportSize({ width: 390, height: 340 })
    await expect(hint).toBeHidden()
    await page.evaluate(() => {
      document.querySelector("input")!.blur()
      document.querySelector("main")!.setAttribute("data-feather-reserve", "")
      window.dispatchEvent(new Event("resize"))
    })
    await expect(hint).toBeHidden()
  })

  test("tap follows the link, hold previews then opens on release, movement and scroll cancel", async ({ page }) => {
    await page.setContent(`<!doctype html><style>${await foundation()}</style>${guideFixture}`)
    await page.addScriptTag({ content: guideCode() })
    const link = page.getByRole("link")
    const row = page.locator("[data-feather-hold]")
    const peek = page.locator("[data-feather-peek]")
    const options = page.getByRole("button", { name: "Options" })
    const body = page.locator("body")
    await link.tap()
    await expect(page).toHaveURL(/#project$/)
    await expect(body).not.toHaveAttribute("data-opened")
    await expect(page.locator("[data-feather-ring]")).toBeHidden()
    await link.blur()
    await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") })
    await page.clock.pauseAt(new Date("2026-01-01T00:00:10Z"))
    const touch = (event: string, x = 12) => link.dispatchEvent(event, {
      pointerId: 1, pointerType: "touch", isPrimary: true, clientX: x, clientY: 64,
    })
    await touch("pointerdown")
    await page.clock.runFor(180)
    await expect(row).toHaveAttribute("data-feather-held", "peek")
    await expect(peek).toBeVisible()
    await touch("pointerup")
    await expect(peek).toBeHidden()
    await expect(body).not.toHaveAttribute("data-opened")
    for (const cancel of ["pointermove", "pointercancel", "scroll"]) {
      await touch("pointerdown")
      await page.clock.runFor(200)
      await touch(cancel, 64)
      await page.clock.runFor(300)
      await touch("pointerup")
      await expect(row).not.toHaveAttribute("data-feather-held")
      await expect(body).not.toHaveAttribute("data-opened")
    }
    await options.evaluate(el => el.setAttribute("hidden", ""))
    await touch("pointerdown")
    await page.clock.runFor(425)
    await expect(row).not.toHaveAttribute("data-feather-held")
    await touch("pointerup")
    await expect(body).not.toHaveAttribute("data-opened")
    await page.locator("[data-feather-options]").evaluate(el => el.removeAttribute("hidden"))
    await touch("pointerdown")
    await page.clock.runFor(425)
    await expect(row).toHaveAttribute("data-feather-held", "ready")
    await expect(body).not.toHaveAttribute("data-opened")
    await touch("pointerup")
    await expect(body).toHaveAttribute("data-opened", "1")
    await expect(options).toBeFocused()
    await link.focus()
    await page.keyboard.press("Shift+F10")
    await expect(body).toHaveAttribute("data-opened", "2")
    await link.focus()
    await page.keyboard.press("ContextMenu")
    await expect(body).toHaveAttribute("data-opened", "3")
    await expect(options).toBeFocused()
    await page.evaluate("releaseGuides()")
  })
})

test("safe spacing, first-line alignment and source order survive resizing and enlarged text", async ({ page }) => {
  await page.setContent(`<!doctype html><style>${await foundation()}</style>
    <main data-feather-safe style="--feather-safe-left:1rem">
      <section data-feather-flow="fill">
        <article data-feather-card class="border" style="border-style:solid">
          <div data-feather-row><svg data-slot="icon" aria-hidden="true"></svg><span data-feather-label-text>Review the selected scene</span></div>
        </article>
        <article data-feather-card dir="rtl" lang="fa">زمان شروع را انتخاب کنید</article>
      </section>
    </main>`)
  const observers = ["text-rows", "adaptive-layout"].map(file => stripTypeScriptTypes(
    readFileSync(path.join(REPO, "packages/react/src/lib", file + ".ts"), "utf8")
  ).replaceAll("export function ", "function ")).join("\n")
  await page.addScriptTag({ content: observers + "\nobserveTextRows(document);observeLayout(document)" })
  await page.emulateMedia({ reducedMotion: "reduce" })
  for (const width of [1040, 320, 690, 375, 1280]) {
    await page.setViewportSize({ width, height: 840 })
    await page.evaluate(large => document.documentElement.style.setProperty("--feather-text-scale", large ? "200%" : "100%"), width < 700)
    const row = page.locator("[data-feather-row]")
    // Border calibration and the row reader run in separate observers.
    // Check the applied padding, actual stroke and root scale in one layout
    // snapshot. A correct root token alone can precede the card's reflow.
    await expect(async () => {
      const state = await row.evaluate(el => {
        const root = getComputedStyle(document.documentElement)
        const painted = parseFloat(root.getPropertyValue("--feather-painted-stroke"))
        const actual = parseFloat(getComputedStyle(el.parentElement!).borderInlineStartWidth)
        const box = el.parentElement!.getBoundingClientRect()
        const face = el.getBoundingClientRect()
        const icon = el.firstElementChild!.getBoundingClientRect()
        const label = el.lastElementChild!.getBoundingClientRect()
        const size = parseFloat(root.fontSize)
        const outer = getComputedStyle(document.querySelector("main")!)
        return {
          size, lines: el.getAttribute("data-feather-lines"), strokeError: painted * size - actual,
          overflow: document.documentElement.scrollWidth > innerWidth,
          // Account for the measured font lift. Compare the icon to the
          // first line frame, including its optical correction.
          centre: icon.top + icon.height / 2 - label.top + parseFloat(getComputedStyle(el.lastElementChild!).marginBlockStart) - parseFloat(getComputedStyle(el).lineHeight) / 2,
          inner: [face.left - box.left, box.right - face.right, face.top - box.top].map(v => v / size),
          edges: [outer.paddingTop, outer.paddingRight, outer.paddingBottom, outer.paddingLeft].map(v => parseFloat(v) / size),
          moves: document.getAnimations().filter(a => Number(a.effect?.getComputedTiming().activeDuration ?? 0) > 0.01).length,
        }
      })
      expect(state.size).toBe(width < 700 ? 32 : 16)
      expect(state.lines).toBe(width < 400 ? "many" : "one")
      expect(state.strokeError).toBeCloseTo(0, 3)
      expect(state.overflow).toBe(false)
      expect(state.moves).toBe(0)
      expect(Math.abs(state.centre)).toBeLessThan(1)
      for (const gap of state.inner) expect(gap).toBeCloseTo(1, 2)
      expect(state.edges).toEqual([2,2,2,2])
    }).toPass({ timeout: 3000, intervals: [50, 100, 250] })
  }
})

test("adjacent atoms keep four positive distances with a custom grid and larger type", async ({ page }) => {
  const roles = ["tight", "regular", "relaxed", "wide", "0"]
  const rows = roles.map(role =>
    `<div style="display:flex" data-feather-atom-gap="${role}"><button>Back</button><input aria-label="Name" /></div>`
  )
  await page.setContent(`<!doctype html><style>${await foundation()}</style><main data-feather-grid>${rows.join("")}</main>`)
  const distances = () => page.locator("main > div").evaluateAll(nodes => nodes.map(node =>
    node.children[1].getBoundingClientRect().left - node.children[0].getBoundingClientRect().right
  ))
  expect(await distances()).toEqual([4, 8, 12, 16, 8])
  await page.evaluate(() => document.documentElement.style.fontSize = "200%")
  expect(await distances()).toEqual([8, 16, 24, 32, 16])
  await page.locator("main").evaluate(el => el.style.setProperty("--feather-grid-unit", "0.375rem"))
  expect(await distances()).toEqual([6, 12, 18, 24, 12])
})

test("spacing follows proximity inside narrow and wide containers", async ({ page }) => {
  const roles = ["cluster", "group", "panel", "region", "section", "chapter"]
  await page.setContent(`<!doctype html><style>${await foundation()}</style>
    <main data-feather-balance style="inline-size:48rem">${roles.map(role =>
      `<div data-feather-proximity="${role}" style="display:grid"><div>A</div><div>B</div></div>`
    ).join("")}</main>`)
  const gaps = () => page.locator("main > div").evaluateAll(nodes =>
    nodes.map(node => parseFloat(getComputedStyle(node).rowGap)))
  expect(await gaps()).toEqual([20, 24, 32, 40, 64, 96])
  await page.locator("main").evaluate(el => el.style.inlineSize = "20rem")
  expect(await gaps()).toEqual([20, 24, 24, 32, 40, 64])
  await page.locator("main").evaluate(el => el.style.inlineSize = "48rem")
  expect(await gaps()).toEqual([20, 24, 32, 40, 64, 96])
})

test("Qookie keeps the moving caption above the glass and preserves contrast preferences", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "none", contrast: "no-preference" })
  await page.setContent(`<!doctype html><style>${await foundation()}</style>
    <div data-qookie-launcher="desktop"><span data-qookie-caption>Here to help!</span><button data-qookie-opening data-dock>?</button></div>
    <button data-feather-example data-qookie-launcher="menu" aria-label="Open Qookie"><svg aria-hidden="true"></svg></button>
    <button data-feather-example data-qookie-launcher="mobile">?</button>`)
  const menu = page.locator('[data-qookie-launcher="menu"]')
  await expect(menu).toHaveAccessibleName("Open Qookie")
  await expect(menu).toHaveText("")
  const labels = page.locator("[data-qookie-caption]")
  await expect(labels.first()).toHaveCSS("padding-inline-start", "16px")
  for (const control of await page.locator("[data-qookie-launcher]").all()) {
    await expect(control).toHaveCSS("border-top-width", "0px")
    await expect(control).toHaveCSS("box-shadow", "none")
    const layer = await control.evaluate(el => {
      const s = getComputedStyle(el, "::after")
      return [s.backdropFilter, s.maskImage, s.pointerEvents]
    })
    expect(layer[0]).toContain("blur(")
    expect(layer[1].match(/linear-gradient/g)).toHaveLength(2)
    expect(layer[2]).toBe("none")
  }
  for (const label of await labels.all()) {
    await expect(label).toHaveCSS("font-weight", "500")
    await expect(label).toHaveCSS("background-clip", "text")
    await expect(label).toHaveCSS("animation-name", "q-help-shimmer")
    await expect(label).toHaveCSS("animation-iteration-count", "infinite")
  }
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(labels.first()).toHaveCSS("animation-name", "none")
  await page.emulateMedia({ forcedColors: "active" })
  await expect(labels.last()).toHaveCSS("background-image", "none")
  await expect(page.locator('[data-qookie-launcher="menu"]')).toHaveCSS("outline-style", "solid")
})

test("guide ink and glass follow light and dark palette changes", async ({ page }) => {
  await page.setContent(`<!doctype html><style>${await foundation()}</style><span data-feather-hint>Swipe</span>`)
  for (const mode of ["light", "dark", "light"]) {
    const result = await page.evaluate(mode => {
      document.documentElement.className = mode
      const hint = document.querySelector("[data-feather-hint]")!
      const layer = getComputedStyle(hint, "::before")
      const ctx = document.createElement("canvas").getContext("2d")!
      const sample = (color: string, base: string) => {
        ctx.fillStyle = base
        ctx.fillRect(0, 0, 1, 1)
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
        return ctx.getImageData(0, 0, 1, 1).data[0]
      }
      return { ink: sample(getComputedStyle(hint).color, "white"), min: sample(layer.backgroundColor, "black"), max: sample(layer.backgroundColor, "white") }
    }, mode)
    if (mode === "light") expect(result.min - result.ink).toBeGreaterThan(140)
    else expect(result.ink - result.max).toBeGreaterThan(140)
  }
})
