// @aleeforoughi/feather-direction: which way a language runs and what its script needs. Pure: no DOM, no I/O.
import { SCRIPTS, type Direction, type Script } from "./scripts.ts"

export { LATIN_LINES, SCRIPTS, type Direction, type LineRole, type Script, type ScriptType } from "./scripts.ts"

/** Right-to-left scripts by their ISO 15924 code, for a locale that names its script (az-Arab, ku-Arab). */
const SCRIPT_CODES: Record<string, Script | "rtl"> = { Arab: "arabic", Hebr: "hebrew", Thaa: "rtl", Syrc: "rtl", Nkoo: "rtl", Adlm: "rtl" }

function parse(locale: string): { language: string; script?: string } {
  try {
    const { language, script } = new Intl.Locale(locale).maximize()
    return { language, script }
  } catch {
    return { language: locale.split("-")[0]!.toLowerCase() }
  }
}

/** The script a BCP 47 locale is written in. Anything without its own entry is set as Latin. */
export function scriptOf(locale: string): Script {
  const { language, script } = parse(locale)
  const named = script === undefined ? undefined : SCRIPT_CODES[script]
  if (named === "arabic" || named === "hebrew") return named
  if (script !== undefined) return "latin"
  for (const [name, entry] of Object.entries(SCRIPTS)) if (entry.languages.includes(language)) return name as Script
  return "latin"
}

/** The writing direction of a BCP 47 locale. */
export function directionOf(locale: string): Direction {
  const { language, script } = parse(locale)
  if (script !== undefined) return SCRIPT_CODES[script] === undefined ? "ltr" : "rtl"
  return language === "dv" || Object.values(SCRIPTS).some((entry) => entry.direction === "rtl" && entry.languages.includes(language)) ? "rtl" : "ltr"
}

/** The attributes of an element that holds text in a locale. Both are needed: `dir` turns the layout, and `lang`, with
 * `data-script`, sets the letters. */
export function localeAttributes(locale: string): { lang: string; dir: Direction; "data-script": Script } {
  return { lang: locale, dir: directionOf(locale), "data-script": scriptOf(locale) }
}
