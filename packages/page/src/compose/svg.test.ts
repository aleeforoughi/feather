// The art atom's sanitiser: only a drawing gets through, rebuilt from what was parsed. A tag or attribute that is not
// on the lists, a script, a style, an outside link or a stray byte makes the whole drawing "" (the validator then asks
// for another); an attribute off the list is dropped and the rest stays.
import { describe, expect, it } from "vitest"
import { cleanSvg, faint, marks, rawColors } from "./svg"
import { ART_COLORS } from "./spec"

const wrap = (inner: string, attrs = ""): string => `<svg viewBox="0 0 100 100"${attrs}>${inner}</svg>`
const DOT = '<circle cx="5" cy="5" r="4"/>'

describe("cleanSvg: a drawing", () => {
  it("keeps one svg with a viewBox and its shapes, rebuilt", () => {
    expect(cleanSvg(wrap(DOT))).toBe(wrap(DOT))
  })
  it("keeps every allowed tag", () => {
    const inner =
      '<title>T</title><desc>D</desc><defs><linearGradient id="g" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/></linearGradient><radialGradient id="r"><stop offset="1"/></radialGradient>' +
      '<clipPath id="c"><rect x="0" y="0" width="5" height="5"/></clipPath><mask id="m"><rect width="5" height="5"/></mask><pattern id="p" patternUnits="userSpaceOnUse"><circle r="1"/></pattern><symbol id="s"><path d="M0 0"/></symbol></defs>' +
      '<g transform="translate(1 1)"><path d="M0 0L5 5"/><circle r="2"/><ellipse rx="2" ry="1"/><line x1="0" y1="0" x2="5" y2="5"/><polyline points="0,0 1,1"/><polygon points="0,0 1,1 2,0"/><rect width="3" height="3"/>' +
      '<text x="1" y="2"><tspan dx="1">Hi</tspan></text><use href="#s"/></g>'
    const out = cleanSvg(wrap(inner))
    for (const tag of ["title", "desc", "defs", "linearGradient", "radialGradient", "stop", "clipPath", "mask", "pattern", "symbol", "g", "path", "circle", "ellipse", "line", "polyline", "polygon", "rect", "text", "tspan", "use"]) {
      expect(out, tag).toContain(`<${tag}`)
    }
    expect(out).toContain('gradientUnits="userSpaceOnUse"')
    expect(out).toContain('patternUnits="userSpaceOnUse"')
  })
  it("keeps the allowed attributes and writes SVG's casing", () => {
    const out = cleanSvg('<svg viewBox="0 0 10 10" preserveAspectRatio="xMidYMid" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false"><path d="M0 0" pathLength="1" stroke-width="2" stroke-linecap="round" fill-rule="evenodd" opacity=".5"/></svg>')
    expect(out).toContain('viewBox="0 0 10 10"')
    expect(out).toContain('preserveAspectRatio="xMidYMid"')
    expect(out).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(out).toContain('pathLength="1"')
    expect(out).toContain('stroke-linecap="round"')
    expect(out).toContain('fill-rule="evenodd"')
    expect(out).toContain('aria-hidden="true"')
  })
  it("accepts single quotes, mixed case and comments, and writes plain output", () => {
    const out = cleanSvg("<SVG VIEWBOX='0 0 10 10'><!-- a comment --><CIRCLE CX='5' CY='5' R='4'/></SVG>")
    expect(out).toBe('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>')
  })
  it("trims the whitespace around the drawing", () => {
    expect(cleanSvg(`\n  ${wrap(DOT)}  \n`)).toBe(wrap(DOT))
  })
  it("keeps an in-drawing reference (#id) in href and xlink:href, and url(#id) in a value", () => {
    const out = cleanSvg(wrap('<defs><path id="a" d="M0 0"/></defs><use href="#a"/><use xlink:href="#a"/><rect fill="url(#g)" width="1" height="1"/>', ' xmlns:xlink="http://www.w3.org/1999/xlink"'))
    expect(out).toContain('href="#a"')
    expect(out).toContain('xlink:href="#a"')
    expect(out).toContain('fill="url(#g)"')
  })
  it("is deterministic", () => {
    const input = wrap(`${DOT}<text>a &amp; b</text>`)
    expect(cleanSvg(input)).toBe(cleanSvg(input))
  })
})

describe("cleanSvg: what is not a drawing is empty", () => {
  it.each([
    ["an empty string", ""],
    ["no viewBox", '<svg><circle r="1"/></svg>'],
    ["not an svg", "<div>hi</div>"],
    ["text before the svg", `hello ${wrap(DOT)}`],
    ["text after the svg", `${wrap(DOT)} tail`],
    ["a tag after the svg", `${wrap(DOT)}<p>x</p>`],
    ["an unclosed svg", '<svg viewBox="0 0 1 1"><circle r="1"/>'],
    ["unbalanced tags (g never closed)", wrap("<g><circle/>")],
    ["crossed tags", wrap("<g><text></g></text>")],
    ["a stray close", wrap("</g>")],
    ["an unquoted attribute", '<svg viewBox="0 0 1 1"><circle r=4/></svg>'],
    ["an unquoted viewBox", "<svg viewBox=0><circle/></svg>"],
    ["a stray <", wrap("<text>a < b</text>")],
    ["a CDATA section", wrap("<text><![CDATA[x]]></text>")],
    ["a DOCTYPE", `<!DOCTYPE svg>${wrap(DOT)}`],
    ["an entity declaration", wrap("<!ENTITY a 'b'>")],
    ["a processing instruction", `<?xml version="1.0"?>${wrap(DOT)}`],
    ["a second svg beside the first", `${wrap(DOT)}${wrap(DOT)}`],
    ["a nested svg", wrap(`<svg viewBox="0 0 1 1">${DOT}</svg>`)],
    ["a script", wrap("<script>alert(1)</script>")],
    ["a self-closed script", wrap("<script/>")],
    ["a style element", wrap("<style>circle{fill:red}</style>")],
    ["a foreignObject", wrap("<foreignObject><div>x</div></foreignObject>")],
    ["an image", wrap('<image href="https://evil.example/a.png"/>')],
    ["an anchor", wrap('<a href="https://evil.example"><text>x</text></a>')],
    ["an iframe", wrap("<iframe src='x'></iframe>")],
    ["an animation (set)", wrap('<set attributeName="href" to="javascript:alert(1)"/>')],
    ["an animate", wrap('<animate attributeName="x"/>')],
    ["a filter", wrap("<filter id='f'/>")],
    ["too big", wrap(`<text>${"a".repeat(61000)}</text>`)],
  ])("%s", (_name, input) => {
    expect(cleanSvg(input)).toBe("")
  })
  it("tolerates a missing argument", () => {
    expect(cleanSvg(undefined as unknown as string)).toBe("")
  })
})

describe("cleanSvg: attributes that are dropped, the drawing kept", () => {
  it("drops event handlers", () => {
    const out = cleanSvg(`<svg viewBox="0 0 1 1" onload="alert(1)"><circle onclick="x()" onmouseover="y()" ONERROR="z()" r="1"/></svg>`)
    expect(out).toBe('<svg viewBox="0 0 1 1"><circle r="1"/></svg>')
  })
  it("drops style, class, data attributes and anything off the list", () => {
    const out = cleanSvg(wrap('<circle style="fill:red" class="x" data-x="1" tabindex="0" r="1"/>'))
    expect(out).toBe(wrap('<circle r="1"/>'))
  })
  it("drops an href that leaves the drawing, keeps the element", () => {
    for (const href of ["https://evil.example/x", "http://evil.example", "//evil.example", "/path", "javascript:alert(1)", "data:image/svg+xml,x", "#", "#a b"]) {
      const out = cleanSvg(wrap(`<use href="${href}"/>`))
      expect(out, href).toBe(wrap("<use/>"))
    }
  })
  it("drops xlink:href that runs code", () => {
    expect(cleanSvg(wrap('<use xlink:href="javascript:alert(1)"/>'))).toBe(wrap("<use/>"))
  })
  it("drops values that run code or reach out", () => {
    for (const v of ["javascript:alert(1)", "data:text/html,x", "url(https://evil.example/a.png)", "url('http://evil.example')", "expression(alert(1))", "@import 'x'", "a<b", "a>b"]) {
      const out = cleanSvg(wrap(`<circle fill="${v}" r="1"/>`))
      expect(out, v).toBe(wrap('<circle r="1"/>'))
    }
  })
  it("sees through entity-encoded unsafe values", () => {
    expect(cleanSvg(wrap('<use href="&#106;avascript:alert(1)"/>'))).toBe(wrap("<use/>"))
    expect(cleanSvg(wrap('<circle fill="java&#x73;cript:alert(1)" r="1"/>'))).toBe(wrap('<circle r="1"/>'))
    expect(cleanSvg(wrap('<circle fill="&lt;script&gt;" r="1"/>'))).toBe(wrap('<circle r="1"/>'))
  })
  it("keeps xmlns only when it is the SVG namespace", () => {
    expect(cleanSvg('<svg viewBox="0 0 1 1" xmlns="http://evil.example/ns"><circle r="1"/></svg>')).not.toContain("xmlns")
    expect(cleanSvg('<svg viewBox="0 0 1 1" xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>')).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(cleanSvg('<svg viewBox="0 0 1 1" xmlns:xlink="http://evil.example"><circle r="1"/></svg>')).not.toContain("xmlns:xlink")
  })
  it("escapes a quote that an entity brought into a value", () => {
    const out = cleanSvg(wrap('<circle fill="a&quot;b" r="1"/>'))
    expect(out).toContain('fill="a&quot;b"')
    expect(out).not.toContain('"a"b"')
  })
})

describe("cleanSvg: colours", () => {
  it("rewrites the theme's variables with the map it is given", () => {
    const out = cleanSvg(wrap('<path d="M0 0" stroke="var(--ink)" fill="var(--accent)"/><circle r="1" fill="var(--muted)" stroke="var(--surface)"/><rect fill="var(--bg)" stroke="var(--primary)"/>'), ART_COLORS)
    expect(out).toContain('stroke="var(--text-primary)"')
    expect(out).toContain('fill="var(--accent-strong)"')
    expect(out).toContain('fill="var(--text-secondary)"')
    expect(out).toContain('stroke="var(--card)"')
    expect(out).toContain('fill="var(--background)"')
    expect(out).toContain('stroke="var(--primary)"')
  })
  it("rewrites with spaces inside var( )", () => {
    expect(cleanSvg(wrap('<path d="M0 0" stroke="var( --ink )"/>'), ART_COLORS)).toContain('stroke="var(--text-primary)"')
  })
  it("rewrites gradient stops too", () => {
    const out = cleanSvg(wrap('<defs><linearGradient id="g"><stop offset="0" stop-color="var(--primary)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs>'), ART_COLORS)
    expect(out).toContain('stop-color="var(--primary)"')
    expect(out).toContain('stop-color="var(--accent-strong)"')
  })
  it("leaves a variable the map does not name, and every variable when no map is passed", () => {
    expect(cleanSvg(wrap('<path stroke="var(--other)"/>'), ART_COLORS)).toContain('stroke="var(--other)"')
    expect(cleanSvg(wrap('<path stroke="var(--ink)"/>'))).toContain('stroke="var(--ink)"')
  })
  it("keeps currentColor", () => {
    expect(cleanSvg(wrap('<path stroke="currentColor"/>'), ART_COLORS)).toContain('stroke="currentColor"')
  })
})

describe("cleanSvg: text, escaped exactly once", () => {
  const textOf = (inner: string) => cleanSvg(wrap(`<text>${inner}</text>`))
  it("keeps the words", () => {
    expect(textOf("Low tide")).toBe(wrap("<text>Low tide</text>"))
  })
  it("escapes a bare ampersand", () => {
    expect(textOf("a & b")).toBe(wrap("<text>a &amp; b</text>"))
  })
  it("an entity is decoded once and written once: &amp; stays &amp;", () => {
    expect(textOf("a &amp; b")).toBe(wrap("<text>a &amp; b</text>"))
  })
  it("never decodes twice: &amp;lt; stays &amp;lt;", () => {
    expect(textOf("&amp;lt;")).toBe(wrap("<text>&amp;lt;</text>"))
  })
  it("entity-encoded markup stays text", () => {
    expect(textOf("&lt;script&gt;alert(1)&lt;/script&gt;")).toBe(wrap("<text>&lt;script&gt;alert(1)&lt;/script&gt;</text>"))
    expect(textOf("&#60;script&#62;")).toBe(wrap("<text>&lt;script&gt;</text>"))
    expect(textOf("&#x3c;img onerror=x&#x3e;")).toBe(wrap("<text>&lt;img onerror=x&gt;</text>"))
  })
  it("decodes numeric references to their characters, and drops nonsense ones", () => {
    expect(textOf("caf&#233; &#x263A;")).toBe(wrap("<text>café ☺</text>"))
    expect(textOf("a&#0;b")).toBe(wrap("<text>ab</text>"))
    expect(textOf("a&#99999999;b")).toBe(wrap("<text>ab</text>"))
  })
  it("leaves an unknown entity as written (escaped)", () => {
    expect(textOf("a &copy; b")).toBe(wrap("<text>a &amp;copy; b</text>"))
  })
  it("whitespace inside text is kept", () => {
    expect(cleanSvg(wrap("<text> x </text>"))).toContain("<text> x </text>")
  })
  it("a raw tag in the words is not text: the drawing is refused", () => {
    expect(textOf("<script>alert(1)</script>")).toBe("")
    expect(textOf("<img src=x onerror=alert(1)>")).toBe("")
  })
})

describe("cleanSvg: hostile input", () => {
  it("a script nested in an svg inside an svg", () => {
    expect(cleanSvg('<svg viewBox="0 0 1 1"><svg><script>alert(1)</script></svg></svg>')).toBe("")
  })
  it("an anchor with a javascript xlink:href", () => {
    expect(cleanSvg('<svg viewBox="0 0 1 1" xmlns:xlink="http://www.w3.org/1999/xlink"><a xlink:href="javascript:alert(1)"><text>x</text></a></svg>')).toBe("")
  })
  it("a use pointing at an outside document", () => {
    expect(cleanSvg(wrap('<use href="https://evil.example/x.svg#a"/>'))).toBe(wrap("<use/>"))
  })
  it("a script hidden in an attribute value never survives", () => {
    const out = cleanSvg(wrap('<circle r="1" fill="x" data-a="<script>alert(1)</script>"/>'))
    expect(out).not.toMatch(/script/i)
  })
  it("a tag split by a newline or nested trick is still judged by its name", () => {
    expect(cleanSvg(wrap("<script\n>alert(1)</script\n>"))).toBe("")
    expect(cleanSvg(wrap("<scr<script>ipt>alert(1)</script>"))).toBe("")
  })
  it("a close tag that never opened", () => {
    expect(cleanSvg(`${wrap(DOT)}</svg>`)).toBe("")
  })
  it("output never holds an on* attribute, a script, a style or an outside URL", () => {
    const evil = wrap('<g onload="a()"><circle onclick="b()" r="1" fill="url(https://x.example/a)" style="x"/><path href="javascript:c()" d="M0 0"/></g><text onmouseover="d()">&lt;b onfocus=e()&gt;</text>')
    const out = cleanSvg(evil)
    expect(out).not.toMatch(/<[^>]*\son\w+\s*=/i)
    expect(out).not.toMatch(/<script|<style|javascript:|https?:/i)
    expect(out).toContain("&lt;b onfocus=e()&gt;")
  })
})

describe("marks", () => {
  it("counts shapes, paths, text and uses", () => {
    expect(marks(wrap("<path/><circle/><ellipse/><line/><polyline/><polygon/><text>a</text><rect/><use/>"))).toBe(9)
  })
  it("does not count containers", () => {
    expect(marks(wrap("<g><defs></defs><title>t</title></g>"))).toBe(0)
  })
  it("counts a tag however it is cased", () => {
    expect(marks("<PATH/><Circle/>")).toBe(2)
  })
})

describe("rawColors", () => {
  it("finds hex and functional colours, once each", () => {
    expect(rawColors(wrap('<path fill="#fff" stroke="#fff"/><circle fill="#a1b2c3"/><rect fill="rgb(1,2,3)"/><rect fill="rgba(1,2,3,.5)"/><rect fill="hsl(1,2%,3%)"/><rect fill="oklch(0.5 0.1 100)"/>'))).toEqual(["#fff", "#a1b2c3", "rgb(", "rgba(", "hsl(", "oklch("])
  })
  it("finds none in a drawing coloured with currentColor and the theme's variables", () => {
    expect(rawColors(wrap('<path stroke="currentColor" fill="var(--accent)"/><circle fill="none"/>'))).toEqual([])
  })
  it("does not take an id like #a for a colour", () => {
    expect(rawColors(wrap('<use href="#a"/><path id="a" fill="url(#g)"/>'))).toEqual([])
  })
})

describe("faint", () => {
  const line = (w: number) => `<path d="M0 0L9 9" fill="none" stroke="currentColor" stroke-width="${w}"/>`
  const box = (w: number, inner: string) => `<svg viewBox="0 0 ${w} 1000">${inner}</svg>`
  it("a wide viewBox of hairlines vanishes when scaled to the page", () => {
    expect(faint(box(2100, line(1) + line(1) + line(1) + line(1)))).toBe(true)
  })
  it("the same lines on a viewBox that is not scaled down hold", () => {
    expect(faint(box(1000, line(2)))).toBe(false)
  })
  it("a thick enough stroke holds at 1280 wide", () => {
    expect(faint(box(2100, line(4)))).toBe(false)
  })
  it("the page's width can be told", () => {
    expect(faint(box(1000, line(2)), 1000)).toBe(false)
    expect(faint(box(1000, line(2)), 400)).toBe(true)
  })
  it("three filled marks hold the drawing even with hairlines", () => {
    expect(faint(box(2100, `${line(1)}<circle r="9"/><circle r="9"/><circle r="9"/>`))).toBe(false)
  })
  it("a ground rect does not count as a mark", () => {
    const ground = '<rect width="2100" height="1000" fill="#eee"/>'
    expect(faint(box(2100, `${ground}${line(1)}<circle r="9"/><circle r="9"/>`))).toBe(true)
  })
  it("a rect that is not the ground counts", () => {
    expect(faint(box(2100, `${line(1)}<rect width="200" height="200"/><rect width="200" height="200"/><rect width="200" height="200"/>`))).toBe(false)
  })
  it("filled shapes with fill=none do not count", () => {
    expect(faint(box(2100, '<circle fill="none" r="9"/><circle fill="none" r="9"/><circle fill="none" r="9"/>'))).toBe(true)
  })
  it("a drawing with no stroke widths and no filled marks is faint", () => {
    expect(faint(box(2100, '<text x="1">a</text>'))).toBe(true)
  })
  it("no viewBox: not judged", () => {
    expect(faint("<svg><path/></svg>")).toBe(false)
  })
})
