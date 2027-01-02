import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { MediaClip } from "./media-clip"

const clip = {
  label: "Scene 3", onSelect: () => {},
  edges: {
    start: { label: "Start", value: 5, min: 0, max: 12, valueText: "5 frames" },
    end: { label: "End", value: 13, min: 6, max: 40 },
    onChange: () => {},
  },
}

describe("MediaClip", () => {
  it("exposes the selected state and two named keyboard handles", () => {
    const html = renderToStaticMarkup(createElement(MediaClip, { ...clip, selected: true }, "thumbnails"))
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('aria-label="Scene 3"')
    expect(html).toContain('aria-label="Start"')
    expect(html).toContain('aria-label="End"')
    expect(html).toContain('aria-valuetext="5 frames"')
    expect(html.match(/role="slider"/g)).toHaveLength(2)
    expect(html).toContain("thumbnails")
  })
  it("allows a selectable clip without edge controls", () => {
    const html = renderToStaticMarkup(createElement(MediaClip, { ...clip, edges: undefined }))
    expect(html).toContain('aria-pressed="false"')
    expect(html).not.toContain('role="slider"')
  })
  it("removes disabled handles from the keyboard sequence", () => {
    const html = renderToStaticMarkup(createElement(MediaClip, { ...clip, disabled: true }))
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(2)
    expect(html.match(/tabindex="-1"/gi)).toHaveLength(2)
  })
})
