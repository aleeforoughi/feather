#!/usr/bin/env node
// Measures how far each shipped font's capitals sit under the middle of its line, from its head, hhea and OS/2 tables:
// ((ascent - descent) - cap height) / 2, in em. The engine's TEXT_LIFT holds the ones that show; the package tests compare.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { tablesOf } from "../src/fontmetrics.mjs"

const modules = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../node_modules")

/** The lift of one font file, in em. */
export function textLift(file) {
  const tables = tablesOf(file)
  const os2 = tables["OS/2"]
  const typo = (os2.readUInt16BE(62) & 128) !== 0
  const ascent = typo ? os2.readInt16BE(68) : tables.hhea.readInt16BE(4)
  const descent = -(typo ? os2.readInt16BE(70) : tables.hhea.readInt16BE(6))
  return (ascent - descent - os2.readInt16BE(88)) / 2 / tables.head.readUInt16BE(18)
}

/** Every shipped font by its package's folder name. */
export function shippedLifts() {
  const lifts = {}
  for (const scope of ["@fontsource-variable", "@fontsource"]) {
    for (const font of fs.readdirSync(path.join(modules, scope))) {
      const dir = path.join(modules, scope, font, "files")
      const file = fs.readdirSync(dir).find((name) => /-latin-(wght|400)-normal\.woff2$/.test(name))
      if (file) lifts[font] = Math.round(textLift(fs.readFileSync(path.join(dir, file))) * 1000) / 1000
    }
  }
  return lifts
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(shippedLifts())
