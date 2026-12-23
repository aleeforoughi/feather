// What each script needs from the type system. This table is the one place it is written: scripts/generate.ts writes
// css/scripts.css from it. Direction and script are separate facts: Hebrew runs right to left, but its letters do not join.

export type Direction = "ltr" | "rtl"
export type Script = "latin" | "arabic" | "hebrew"

/** A type role whose line height a script may change (docs/visual-system.md section 4). */
export type LineRole = "caption" | "label" | "body-sm" | "body" | "body-lg" | "title" | "heading-3" | "heading-2" | "heading-1" | "display"

export type ScriptType = {
  /** The languages written in it, as BCP 47 primary subtags. */
  languages: readonly string[]
  direction: Direction
  /** How much of a role's letter spacing it takes: 1 as designed, 0 none. Letters that join break apart at any other. */
  tracking: 0 | 1
  /** Line heights in rem, on the 0.5rem grid, where it needs other than the Latin ones. */
  lines: Partial<Record<LineRole, number>>
  /** The least line height of display type, as a ratio. */
  displayLeading: number
  /** How far the script's text sits under the middle of its line, in em, in the face Feather ships for it. */
  lift: number
  /** The face Feather ships for it, put before the brand's own, which has none of its letters. */
  face?: string
}

export const LATIN_LINES: Record<LineRole, number> = { caption: 1, label: 1.5, "body-sm": 1.5, body: 1.5, "body-lg": 2, title: 1.5, "heading-3": 2, "heading-2": 2.5, "heading-1": 3, display: 3.5 }

export const SCRIPTS: Record<Exclude<Script, "latin">, ScriptType> = {
  // Joined letters with marks above and below: no letter spacing, and taller lines than Latin at the same size.
  arabic: {
    languages: ["ar", "fa", "ur", "ps", "sd", "ug", "ckb"],
    direction: "rtl",
    tracking: 0,
    lines: { caption: 1.5, body: 2, title: 2, "heading-3": 2.5, "heading-2": 3.5, "heading-1": 4, display: 5 },
    displayLeading: 1.4,
    // Measured: the ink of common button words centres within 0.004em of where Inter's does.
    lift: 0,
    face: "Vazirmatn Variable",
  },
  hebrew: { languages: ["he", "yi"], direction: "rtl", tracking: 1, lines: {}, displayLeading: 1.1, lift: 0 },
}
