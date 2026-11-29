// The manifest is written from the tables the validator reads, so a writer never reads the source. These tests hold it
// to that: every block, kind, prop and value has a place in it, with a "use" line wherever the table gives one.
import { describe, expect, it } from "vitest"
import { FONT_FACES } from "@aleeforoughi/feather-tokens"
import { BLOCK_RANGE, BLOCKS } from "../core/spec"
import { KINDS, USE_KIND, COMPOSE_SCHEMA, LIMITS, PURPOSES, ROLE_MAX } from "./spec"
import { COMPOSE_BLOCKS } from "./blocks"
import { VARIANT_USE, manifest, manifestText } from "./manifest"

type Enum = { type: "enum"; values: (string | number)[]; use?: Record<string, string> }
type Kind = { tier: string; doc: string; use: string; holds: string; min?: number; props: Record<string, { type: string; use: string; values?: (string | number)[]; default?: unknown } & Partial<Enum>> }

const m = manifest()
const kinds = (m.compose as { kinds: Record<string, Kind> }).kinds
const blocks = m.blocks as Record<string, { use: string; doc: string; variants?: Record<string, string> | string; schema?: string }>
const everyKind = [...Object.entries(KINDS), ["use", USE_KIND] as const]

describe("manifest: blocks", () => {
  it("holds every library block and both compose blocks", () => {
    for (const name of [...Object.keys(BLOCKS), ...Object.keys(COMPOSE_BLOCKS)]) expect(blocks[name], name).toBeTruthy()
    expect(Object.keys(blocks).sort()).toEqual([...Object.keys(BLOCKS), ...Object.keys(COMPOSE_BLOCKS)].sort())
  })
  it("every block says what it is and when to use it", () => {
    for (const [name, b] of Object.entries(blocks)) {
      expect(b.doc.length, name).toBeGreaterThan(0)
      expect(b.use.length, name).toBeGreaterThan(0)
    }
  })
  it("the compose blocks name the grammar's schema", () => {
    expect(blocks.composed.schema).toBe(COMPOSE_SCHEMA)
    expect(blocks.foundation.schema).toBe(COMPOSE_SCHEMA)
  })
  it("the composed block's tree is required", () => {
    expect((blocks.composed as unknown as { fields: Record<string, { required?: boolean }> }).fields.tree.required).toBe(true)
  })
  it("every variant of every library block has a non-empty use line", () => {
    const missing: string[] = []
    for (const [name, range] of Object.entries(BLOCK_RANGE)) {
      if (!range.variants) continue
      const v = blocks[name].variants
      for (const variant of range.variants) {
        const line = typeof v === "object" ? v[variant] : undefined
        if (!line || !line.trim()) missing.push(`${name}.${variant}`)
      }
    }
    expect(missing, `variants with no use line in manifest.ts VARIANT_USE: ${missing.join(", ")}`).toEqual([])
  })
  it("VARIANT_USE names no block or variant that does not exist", () => {
    for (const [name, lines] of Object.entries(VARIANT_USE)) {
      expect(BLOCK_RANGE[name], name).toBeTruthy()
      for (const variant of Object.keys(lines)) expect(BLOCK_RANGE[name].variants as readonly string[], `${name}.${variant}`).toContain(variant)
    }
  })
})

describe("manifest: compose kinds", () => {
  it("holds every kind of the grammar and the use of a component, nothing more", () => {
    expect(Object.keys(kinds).sort()).toEqual([...Object.keys(KINDS), "use"].sort())
  })
  it("every kind has its tier, doc, use, holds and min", () => {
    for (const [name, k] of everyKind) {
      const out = kinds[name]
      expect(out.tier, name).toBe(k.tier)
      expect(out.doc, name).toBe(k.doc)
      expect(out.use.trim().length, name).toBeGreaterThan(0)
      expect(out.holds, name).toBe(k.holds)
      expect(out.min, name).toBe(k.min)
    }
  })
  it("every prop of every kind is there, with its use line", () => {
    for (const [name, k] of everyKind) {
      expect(Object.keys(kinds[name].props).sort(), name).toEqual(Object.keys(k.props).sort())
      for (const [prop, spec] of Object.entries(k.props)) {
        const out = kinds[name].props[prop]
        expect(out.use.trim().length, `${name}.${prop}`).toBeGreaterThan(0)
        expect(out.type, `${name}.${prop}`).toBe(spec.spec.kind)
        if (spec.default !== undefined) expect(out.default, `${name}.${prop}`).toBe(spec.default)
      }
    }
  })
  it("every enum prop lists every value, in the table's order", () => {
    for (const [name, k] of everyKind) {
      for (const [prop, spec] of Object.entries(k.props)) {
        if (spec.spec.kind !== "enum") continue
        expect(kinds[name].props[prop].values, `${name}.${prop}`).toEqual([...spec.spec.values])
      }
    }
  })
  it("every per-value use line in spec.ts is non-empty and for a value the enum has", () => {
    for (const [name, k] of everyKind) {
      for (const [prop, spec] of Object.entries(k.props)) {
        if (spec.spec.kind !== "enum") continue
        const values = spec.spec.values.map(String)
        for (const [value, line] of Object.entries(spec.spec.use ?? {})) {
          expect(values, `${name}.${prop}=${value}`).toContain(value)
          expect(line.trim().length, `${name}.${prop}=${value}`).toBeGreaterThan(0)
        }
      }
    }
  })
  it("every enum value that spec.ts gives a use line is described in the manifest's data", () => {
    const missing: string[] = []
    for (const [name, k] of everyKind) {
      for (const [prop, spec] of Object.entries(k.props)) {
        if (spec.spec.kind !== "enum") continue
        const carried = JSON.stringify(kinds[name].props[prop])
        for (const [value, line] of Object.entries(spec.spec.use ?? {})) if (!carried.includes(JSON.stringify(line).slice(1, -1))) missing.push(`${name}.${prop}=${value}`)
      }
    }
    expect(missing).toEqual([])
  })
  it("compose carries its schema, limits, roles and purposes", () => {
    const c = m.compose as { schema: string; limits: Record<string, unknown>; roles: { max: unknown }; purposes: Record<string, string> }
    expect(c.schema).toBe(COMPOSE_SCHEMA)
    expect(c.limits).toMatchObject(LIMITS)
    expect(c.roles.max).toEqual(ROLE_MAX)
    for (const p of Object.keys(PURPOSES)) expect(c.purposes[p], p).toBeTruthy()
  })
})

describe("manifest: fonts and the rest", () => {
  it("holds every font of FONT_FACES with its category and use", () => {
    expect(Object.keys(m.fonts).sort()).toEqual(Object.keys(FONT_FACES).sort())
    for (const [name, f] of Object.entries(m.fonts) as [string, { category: string; use: string }][]) {
      expect(f.category, name).toBeTruthy()
      expect(f.use, name).toBeTruthy()
    }
  })
  it("is deterministic and serialisable", () => {
    expect(JSON.parse(JSON.stringify(manifest()))).toEqual(JSON.parse(JSON.stringify(manifest())))
  })
})

describe("manifestText", () => {
  const text = manifestText()
  it("mentions every kind, with its tier and use", () => {
    for (const [name, k] of everyKind) expect(text, name).toContain(`  ${name} (${k.tier}): ${k.use}`)
  })
  it("mentions every prop of every kind", () => {
    for (const [name, k] of everyKind) for (const prop of Object.keys(k.props)) expect(text, `${name}.${prop}`).toContain(`    ${prop}`)
  })
  it("lists every enum value of every prop", () => {
    for (const [name, k] of everyKind) {
      for (const [prop, spec] of Object.entries(k.props)) {
        if (spec.spec.kind !== "enum") continue
        const line = text.split("\n").find((l) => l.startsWith(`    ${prop} = `))
        expect(line, `${name}.${prop}`).toBeTruthy()
      }
    }
  })
  it("mentions every block, every variant and every font", () => {
    for (const name of Object.keys(blocks)) expect(text, name).toContain(`  ${name}: `)
    for (const [name, range] of Object.entries(BLOCK_RANGE)) for (const v of range.variants ?? []) expect(text, `${name}.${v}`).toContain(`variant ${v}: `)
    for (const f of Object.keys(FONT_FACES)) expect(text, f).toContain(`  ${f} (`)
  })
  it("has a heading for blocks, compose kinds and fonts", () => {
    for (const h of ["BLOCKS", "COMPOSE KINDS", "FONTS"]) expect(text).toContain(h)
  })
})
