// The two blocks of feather.compose/0 in a page's sections: `composed` (a tree) and `foundation` (the pilot sheet's
// brand foundation). Fields beside `block`, `id` and (for composed) `tree`, in the page validator's shape.
import type { Fields } from "../core/spec"
import { COMPOSED_BLOCK, FOUNDATION_BLOCK } from "./spec"

export const COMPOSE_BLOCKS: Record<string, { doc: string; use: string; fields: Fields }> = {
  composed: {
    ...COMPOSED_BLOCK,
    fields: {
      purpose: { kind: "text", max: 32 },
      title: { kind: "text", max: 120 },
      loudness: { kind: "number", min: 0, max: 3, integer: true },
    },
  },
  foundation: {
    ...FOUNDATION_BLOCK,
    fields: { title: { kind: "text", max: 120 }, note: { kind: "text", max: 160 } },
  },
}
