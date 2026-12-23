import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ArrowRightIcon, CheckIcon, ChevronDownIcon } from "lucide-react"
import { Icon } from "./icon"
import { Locale } from "./locale"

describe("Locale", () => {
  it("writes the language, the direction and the script", () => {
    const html = renderToStaticMarkup(createElement(Locale, { locale: "fa-IR" }, "سلام"))
    expect(html).toContain('lang="fa-IR"')
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('data-script="arabic"')
  })

  it("turns only the icons that point along the line", () => {
    expect(renderToStaticMarkup(createElement(Icon, { icon: ArrowRightIcon }))).toContain("rtl:-scale-x-100")
    expect(renderToStaticMarkup(createElement(Icon, { icon: CheckIcon }))).not.toContain("rtl:")
    expect(renderToStaticMarkup(createElement(Icon, { icon: ChevronDownIcon }))).not.toContain("rtl:")
  })
})
