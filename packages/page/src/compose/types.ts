// feather.compose/0 as TypeScript. spec.ts is the table; the validator is the authority.
import type { Media } from "../core/types"

/** One node of a composed tree: an atom, a molecule or a use of a brand component. */
export interface ComposeNode {
  kind: string
  children?: ComposeNode[]
  [prop: string]: unknown
}

/** A section composed from atoms and molecules (feather.page/1). */
export interface ComposedBlock {
  block: "composed"
  id?: string
  /** What the section is for: hero and nav have a meaning (spec.ts PURPOSES); any other short word is the writer's. */
  purpose?: string
  /** The section's own heading for the index and the Living Page, when its tree has none. */
  title?: string
  tree: ComposeNode
}

/** The brand foundation block of a pilot sheet. */
export interface FoundationBlock {
  block: "foundation"
  id?: string
  title?: string
  /** A line under the heading (the brand's name by default). */
  note?: string
}

/** A brand component: defined once with slots, used with `{ kind: "use", component, with }`. */
export interface PageComponent {
  /** The slots its tree names as {slot}; every use fills each one. */
  slots?: string[]
  tree: ComposeNode
  /** One line on what the component is in the brand's world (shown on the foundation sheet). */
  about?: string
}

/** A named picture or film of the page, referenced from a tree as {name} (Qooler's {hero_image}). */
export type PageAsset = Media | { src: string; alt?: string; poster?: string; film?: string; decorative?: boolean; sources?: { src: string; type: string }[] }
