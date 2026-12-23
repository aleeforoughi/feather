import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ArrowRightIcon, CheckIcon, ChevronDownIcon } from "lucide-react"
import { Icon, POINTS } from "./icon"
import { Locale } from "./locale"

describe("Locale", () => {
  it("writes the language, the direction and the script", () => {
    const html = renderToStaticMarkup(createElement(Locale, { locale: "fa-IR" }, "سلام"))
    expect(html).toContain('lang="fa-IR"')
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('data-script="arabic"')
  })

  it("turns glyphs that point along the line, and never ones with figures, ticks or playback in them", () => {
    for (const name of ["arrow-right", "chevron-left", "chevrons-right", "square-arrow-out-up-right", "arrow-right-from-line", "corner-down-left", "panel-left-open", "panels-left-bottom", "reply", "message-square-reply", "undo-2", "log-out", "send", "send-horizontal", "list", "list-indent-increase", "text-quote"]) expect(POINTS.test(name), name).toBe(true)
    for (const name of ["list-ordered", "list-check", "list-checks", "list-todo", "list-music", "list-video", "text-search", "text-cursor", "step-forward", "play", "chevron-down", "check", "clock"]) expect(POINTS.test(name), name).toBe(false)
  })

  it("turns only the icons that point along the line", () => {
    expect(renderToStaticMarkup(createElement(Icon, { icon: ArrowRightIcon }))).toContain("rtl:-scale-x-100")
    expect(renderToStaticMarkup(createElement(Icon, { icon: CheckIcon }))).not.toContain("rtl:")
    expect(renderToStaticMarkup(createElement(Icon, { icon: ChevronDownIcon }))).not.toContain("rtl:")
  })
})
