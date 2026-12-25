import fs from "node:fs"
import path from "node:path"
import { devices, test, type Browser } from "@playwright/test"

const budgets = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "budgets.json"), "utf8"))

export interface Vitals {
  lcp: number
  cls: number
  tbt: number
}

/** Three first visits on the throttled phone, each in a context of its own (a second load in one context is warm and
 * flatters the page), and the median of each vital: one load on a shared runner swings by tens of milliseconds. */
export async function medianVitals(browser: Browser, url: string): Promise<{ median: Vitals; loads: Vitals[] }> {
  const { baseURL } = test.info().project.use
  const { userAgent, viewport, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"]!
  const loads: Vitals[] = []
  for (let i = 0; i < 3; i++) {
    const context = await browser.newContext({ userAgent, viewport, deviceScaleFactor, isMobile, hasTouch, baseURL })
    const page = await context.newPage()
    await page.addInitScript(() => {
      const w = window as unknown as { __vitals: Vitals }
      w.__vitals = { lcp: 0, cls: 0, tbt: 0 }
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.__vitals.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true })
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.__vitals.cls += (e as unknown as { hadRecentInput: boolean; value: number }).hadRecentInput ? 0 : (e as unknown as { value: number }).value))).observe({ type: "layout-shift", buffered: true })
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.__vitals.tbt += Math.max(0, e.duration - 50)))).observe({ type: "longtask", buffered: true })
    })
    const cdp = await context.newCDPSession(page)
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: budgets.cpuThrottle })
    await page.goto(url, { waitUntil: "networkidle" })
    await page.waitForTimeout(1500)
    loads.push(await page.evaluate(() => (window as unknown as { __vitals: Vitals }).__vitals))
    await context.close()
  }
  const middle = (key: keyof Vitals) => loads.map((v) => v[key]).sort((a, b) => a - b)[1]!
  return { median: { lcp: middle("lcp"), cls: middle("cls"), tbt: middle("tbt") }, loads }
}
