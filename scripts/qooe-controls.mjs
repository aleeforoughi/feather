/** Generate the native adapter from the same semantic CSS and Lucide catalog as React. */
import { stripTypeScriptTypes } from "node:module"
import { opticalFor, opticalViewBox } from "../packages/react/src/lib/optical.ts"
import fs from "node:fs"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
const require = createRequire(new URL("../packages/react/package.json", import.meta.url))
const { createElement } = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const lucide = require("lucide-react")
const css = new URL("../packages/tokens/css/", import.meta.url)
const read = name => fs.readFileSync(new URL(name, css), "utf8")
const roles = read("foundation.css").split("/* Feather semantic geometry.")[1]
if (!roles) throw new Error("Missing Feather geometry")
const names = `arrow-right arrow-left arrow-up arrow-down x check plus minus search link log-in log-out copy link-2 share-2 trash-2 rotate-ccw refresh-cw pencil save upload download play pause square heart file file-text file-image file-video file-audio file-archive music image film mic camera sparkles settings circle-help circle-check circle-alert info user-round users shield-check key-round book-open mail send eye eye-off compass globe move maximize expand list list-filter ellipsis menu more-horizontal wallet coins credit-card badge-check clock calendar monitor folder-open image-plus message-circle headphones languages volume-2 volume-x wand-sparkles sun moon external-link chevron-down chevron-up chevron-left chevron-right ban flag bot repeat lock bell timer archive undo-2 redo-2 hand lightbulb history phone video mouse-pointer-2 chevrons-left-right sliders-horizontal scissors crop palette gauge map-pin cloud-sun file-spreadsheet file-box file-code file-type file-chart-column arrow-up-right circle-play circle-pause`.split(" ")
const aliases = { "more-horizontal": "Ellipsis", "file-video":"FileVideo", "file-audio":"FileAudio" }
const symbols = []
const masks = names.map(name => {
  const key = aliases[name] ?? name.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase())
  const Glyph = lucide[key]
  if (!Glyph) throw new Error("Unknown glyph " + name)
  const viewBox = opticalViewBox(opticalFor(name, 16))
  const svg = renderToStaticMarkup(createElement(Glyph, { size: 16, viewBox, absoluteStrokeWidth: true, strokeWidth: 1.5 }))
  const body = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"))
  symbols.push(`<symbol id="${name}" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${body}</symbol>`)
  const url = encodeURIComponent(svg.replace(/ (width|height|class)="[^"]*"/g,"")).replace(/'/g, "%27")
  return `[data-feather-icon="${name}"] { --feather-mask: url("data:image/svg+xml,${url}"); }`
})
const sprite = '<svg xmlns="http://www.w3.org/2000/svg">\n' + symbols.join("\n") + '\n</svg>\n'
const output = '/* Generated from Feather by scripts/qooe-controls.mjs. */\n/* Feather semantic geometry.' + roles.replace(":root:root:root, :host, [data-feather-grid]", "[data-feather-grid]") + "\n" + read("qooe-native.css") + "\n" + masks.join("\n") + "\n"
const primary = fs.readFileSync(new URL("../packages/react/src/lib/primary-action.ts", import.meta.url), "utf8")
const effects = fs.readFileSync(new URL("./qooe-light.js", import.meta.url), "utf8").trimEnd()
const observers = [["text-rows", "observeTextRows"], ["adaptive-layout", "observeLayout"], ["gestures", "observeGestures"], ["tilt","observeTilt"], ["cursor-guide","observeCursor"]].map(([file, init]) => {
  const source = fs.readFileSync(new URL("../packages/react/src/lib/" + file + ".ts", import.meta.url), "utf8")
  const code = stripTypeScriptTypes(source).replace(/ +$/gm, "").replace("export function " + init, "function " + init)
  return "\n;(() => {\n" + code + "\n  " + init + "(document)\n})()\n"
}).join("")
const runtime = effects + observers + "\n;(() => {\n  if (window.qooePrimary) return\n" +
  stripTypeScriptTypes(primary).replace(/ +$/gm, "").replace("export function followPrimary", "function followPrimary") +
  "  window.qooePrimary = followPrimary(document)\n})()\n"
for (const [name, content] of [["qooe-controls.css", output], ["qooe-icons.svg", sprite], ["qooe-fill.js", runtime]]) {
  if (process.argv.includes("--check")) {
    if (read(name) !== content) throw new Error("Stale " + name)
  } else fs.writeFileSync(fileURLToPath(new URL(name, css)), content)
}
