// The JSON Schema of feather.page/0, built from spec.ts (for editors and other languages). The validator stays the
// authority: it also checks references, scenes and the honesty floor, which a schema cannot.
import { ANCHORS, BLOCK_RANGE, BLOCKS, EDGES, PAGE_KNOBS, ROUTE_VARIANTS, SPEAKER_KINDS, blockFields, type FieldSpec, type Fields } from "../src/core/spec.ts"
import { COMPOSED_BLOCK, FOUNDATION_BLOCK, KINDS, LIMITS, USE_KIND, type KindSpec, type PropSpec } from "../src/compose/spec.ts"

type Json = Record<string, unknown>

function field(spec: FieldSpec): Json {
  switch (spec.kind) {
    case "text":
      return { type: "string", ...(spec.max ? { maxLength: spec.max } : {}) }
    case "number":
      return { type: spec.integer ? "integer" : "number", ...(spec.min !== undefined ? { minimum: spec.min } : {}), ...(spec.max !== undefined ? { maximum: spec.max } : {}) }
    case "boolean":
      return { type: "boolean" }
    case "enum":
      return { enum: [...spec.values] }
    case "object":
      return object(spec.of)
    case "href":
      return { type: "string", not: { pattern: "^\\s*(javascript|data|vbscript):" } }
    case "media":
      return { $ref: "#/$defs/media" }
    case "texts":
      return { type: "array", items: { type: "string" }, ...(spec.min !== undefined ? { minItems: spec.min } : {}), ...(spec.max !== undefined ? { maxItems: spec.max } : {}) }
    case "vector":
      return { type: "array", minItems: spec.length, maxItems: spec.length, items: { type: "number", ...(spec.min !== undefined ? { minimum: spec.min } : {}), ...(spec.max !== undefined ? { maximum: spec.max } : {}) } }
    case "map":
      return { type: "object", minProperties: 1, ...(spec.max !== undefined ? { maxProperties: spec.max } : {}), additionalProperties: { type: "string", ...(spec.value ? { maxLength: spec.value } : {}) } }
    case "list":
    case "refs": {
      const item = object(spec.of)
      return { type: "array", items: spec.kind === "refs" ? { anyOf: [{ type: "string" }, item] } : item, ...(spec.min !== undefined ? { minItems: spec.min } : {}), ...(spec.max !== undefined ? { maxItems: spec.max } : {}) }
    }
  }
}

function object(fields: Fields, extra: Json = {}, required: string[] = []): Json {
  const req = [...required, ...Object.entries(fields).filter(([, f]) => f.required).map(([k]) => k)]
  return { type: "object", additionalProperties: false, properties: { ...extra, ...Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, field(f)])) }, ...(req.length ? { required: req } : {}) }
}

/** One prop of feather.compose/0. Spans, ratios and slots are checked by the validator; here they are text. */
function prop(spec: PropSpec): Json {
  switch (spec.kind) {
    case "enum":
      return { enum: [...spec.values] }
    case "text":
      return { type: "string", ...(spec.max ? { maxLength: spec.max } : {}) }
    case "int":
      return { type: "integer", minimum: spec.min, maximum: spec.max }
    case "bool":
      return { type: "boolean" }
    case "rows":
      return { anyOf: [{ const: "auto" }, { type: "integer", minimum: 1, maximum: 12 }] }
    case "columns": {
      const one = { anyOf: [{ type: "integer", minimum: 1, maximum: 6 }, { type: "string", pattern: "^\\s*\\d{1,2}(\\s*:\\s*\\d{1,2}){0,5}\\s*$" }] }
      return { anyOf: [...one.anyOf, { type: "object", additionalProperties: false, properties: { phone: one, tablet: one, desktop: one } }] }
    }
    case "slots":
      return { type: "object", additionalProperties: { type: ["string", "number"] } }
    default:
      return { type: "string" }
  }
}

/** A node of a composed tree: one shape per kind, children by reference. */
function composeNode(): Json {
  const kinds = [...Object.entries(KINDS), ["use", USE_KIND] as [string, KindSpec]]
  return {
    description: `A node of feather.compose/0: an atom, a molecule or a use of a brand component. At most ${LIMITS.depth} levels and ${LIMITS.nodes} nodes a section.`,
    oneOf: kinds.map(([name, k]) => ({
      description: `${k.doc} Use: ${k.use}`,
      type: "object",
      additionalProperties: false,
      required: ["kind"],
      properties: {
        kind: { const: name },
        ...Object.fromEntries(Object.entries(k.props).map(([p, { spec, use }]) => [p, { description: use, ...prop(spec) }])),
        ...(k.holds === "leaf" ? {} : { children: { type: "array", items: { $ref: "#/$defs/node" } } }),
      },
    })),
  }
}

/** The JSON Schema of one version: 0 (the sections, scenes and living layer) or 1 (also the page edges). */
export function pageJsonSchema(version: 0 | 1 = 1): Json {
  const blocks = Object.entries(BLOCKS).map(([name, { doc }]) => {
    const range = BLOCK_RANGE[name]
    const knobs = version === 1 ? ` Variants: ${range.variants ? range.variants.join(", ") : "the brand's own (free text)"}${range.variants ? ` (default ${range.variants[0]})` : ""}. Align: ${range.aligns.join(", ")}. Scroll: ${range.scroll.join(", ")}.` : ""
    return {
      description: `${doc}${knobs}`,
      ...object(blockFields(name, version), { block: { const: name }, id: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" } }, ["block"]),
    }
  })
  if (version === 1) {
    blocks.push(
      { description: `${COMPOSED_BLOCK.doc} Use: ${COMPOSED_BLOCK.use}`, ...object({ purpose: { kind: "text", max: 32 }, title: { kind: "text", max: 120 }, loudness: { kind: "number", min: 0, max: 3, integer: true } }, { block: { const: "composed" }, id: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" }, tree: { $ref: "#/$defs/node" } }, ["block", "tree"]) },
      { description: `${FOUNDATION_BLOCK.doc} Use: ${FOUNDATION_BLOCK.use}`, ...object({ title: { kind: "text", max: 120 }, note: { kind: "text", max: 160 } }, { block: { const: "foundation" }, id: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" } }, ["block"]) },
    )
  }
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: `https://github.com/aleeforoughi/feather/schema/feather.page-${version}.json`,
    title: `A Feather page (feather.page/${version})`,
    description: "A website as data: one document renders a complete, themeable site; changing brand restyles all of it. Generated from packages/page/src/core/spec.ts by scripts/generate.ts; validatePage is the authority.",
    type: "object",
    additionalProperties: false,
    required: ["schema", "brand", "sections"],
    properties: {
      schema: { const: `feather.page/${version}` },
      brand: { anyOf: [{ type: "string" }, { type: "object" }] },
      title: { type: "string" },
      description: { type: "string" },
      lang: { type: "string" },
      speaker: { type: "object", additionalProperties: false, required: ["kind", "name"], properties: { kind: { enum: [...SPEAKER_KINDS] }, name: { type: "string" }, voice: { type: "string" } } },
      library: { type: "object", properties: { work: { type: "object", additionalProperties: object(Object.fromEntries(Object.entries((BLOCKS.work.fields.items as { of: Fields }).of).filter(([k]) => k !== "id"))) } } },
      sections: { type: "array", minItems: 1, maxItems: 40, items: { $ref: "#/$defs/block" } },
      scenes: {
        type: "object",
        propertyNames: { pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
        additionalProperties: { type: "object", additionalProperties: false, required: ["ask", "line", "blocks"], properties: { ask: { type: "string" }, line: { type: "string" }, blocks: { type: "array", minItems: 1, maxItems: 3, items: { $ref: "#/$defs/block" } }, asks: { type: "array", maxItems: 3, items: { type: "string" } } } },
      },
      living: { type: "object", additionalProperties: false, properties: { anchor: { enum: [...ANCHORS] }, fold: { type: "boolean" }, prepared: { type: "array", items: { type: "string" } }, disclosure: { type: "string" } } },
      ...(version === 1
        ? {
            ...Object.fromEntries(Object.entries(EDGES).map(([k, { fields, doc }]) => [k, { description: doc, ...object(fields) }])),
            transition: { enum: [...ROUTE_VARIANTS] },
            ...Object.fromEntries(Object.entries(PAGE_KNOBS).map(([k, spec]) => [k, field(spec)])),
            components: {
              description: "The brand's own components (feather.compose/0): defined once with slots, used as { kind: use, component, with }.",
              type: "object",
              maxProperties: LIMITS.components,
              propertyNames: { pattern: "^[A-Z][A-Za-z0-9]{0,39}$" },
              additionalProperties: { type: "object", additionalProperties: false, required: ["tree"], properties: { slots: { type: "array", maxItems: LIMITS.slots, items: { type: "string" } }, about: { type: "string", maxLength: 200 }, tree: { $ref: "#/$defs/node" } } },
            },
            assets: {
              description: "The page's named pictures and films, referenced from composed trees as {name}.",
              type: "object",
              additionalProperties: { anyOf: [{ type: "string" }, { type: "object", required: ["src"], additionalProperties: false, properties: { src: { type: "string" }, alt: { type: "string" }, poster: { type: "string" }, film: { type: "string" }, decorative: { type: "boolean" }, sources: { type: "array" } } }] },
            },
          }
        : {}),
    },
    $defs: {
      media: {
        anyOf: [
          { type: "string" },
          { type: "object", required: ["src"], additionalProperties: false, properties: { src: { type: "string" }, alt: { type: "string" }, poster: { type: "string" }, decorative: { type: "boolean" }, sources: { type: "array", items: { type: "object", required: ["src", "type"], properties: { src: { type: "string" }, type: { type: "string" } } } } } },
        ],
      },
      block: { oneOf: blocks },
      ...(version === 1 ? { node: composeNode() } : {}),
    },
  }
}
