// The brand foundation of a pilot sheet (Qooler's `foundation()`, owner 2026-11-29: "a pilot which includes the hero
// section and creative highlights of the idea brief with brand foundation in a sheet"): drawn from what the page
// already holds, so it costs the writer nothing. Its palette with roles (each chip painted with the theme's own
// variable), its type pair speaking the page's own headline, its components shown with their real words (a component
// no section uses is not shown: its words would be placeholders), and its motion and navigation. Nothing is invented.
import * as React from "react"
import type { FoundationBlock, ComposeNode } from "./types"
import { ComposedSection, textsOf, useCompose } from "./render"

const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v)
const HEX = /^#[0-9a-fA-F]{3,8}$/

/** The palette's roles: the token in the brand file, its role's name, and the theme variable that paints it. */
const ROLES: [string, string, string][] = [
  ["background", "Ground", "var(--background)"],
  ["surface", "Surface", "var(--card)"],
  ["text", "Ink", "var(--text-primary)"],
  ["primary", "Primary", "var(--primary)"],
  ["accent", "Accent", "var(--accent-strong)"],
  ["mutedForeground", "Muted", "var(--text-secondary)"],
]

const spaced = (name: string) => name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, " ")

/** The first use of a component on the page, with its real words. */
function firstUse(sections: readonly unknown[], name: string): ComposeNode | null {
  let hit: ComposeNode | null = null
  const walk = (n: unknown) => {
    if (!isObject(n) || hit) return
    if (n.kind === "use" && n.component === name && isObject(n.with)) hit = n as ComposeNode
    if (Array.isArray(n.children)) n.children.forEach(walk)
  }
  for (const s of sections) if (isObject(s) && s.block === "composed") walk(s.tree)
  return hit
}

/** The motion, type effects and navigation a page's trees use, as plain words. */
export function signatureOf(sections: readonly unknown[]): { motion: string[]; effects: string[]; nav: string[] } {
  const motion = new Set<string>()
  const effects = new Set<string>()
  const nav = new Set<string>()
  const walk = (n: unknown) => {
    if (!isObject(n)) return
    if (typeof n.motion === "string" && n.motion !== "none") motion.add(n.motion)
    if (n.kind === "reveal") motion.add(`reveal (${typeof n.enter === "string" ? n.enter : "rise"})`)
    if (n.kind === "marquee") motion.add("marquee")
    if (typeof n.effect === "string" && n.effect !== "none") effects.add(n.effect)
    if (n.kind === "nav") nav.add(`${typeof n.position === "string" ? n.position : "top"}, ${typeof n.style === "string" ? n.style : "bar"}`)
    if (Array.isArray(n.children)) n.children.forEach(walk)
  }
  for (const s of sections) if (isObject(s) && s.block === "composed") walk(s.tree)
  return { motion: [...motion].sort(), effects: [...effects].sort(), nav: [...nav] }
}

export function FoundationSection({ block }: { block: FoundationBlock }) {
  const ctx = useCompose()
  const tokens = (ctx.tokens ?? {}) as { name?: string; colors?: Record<string, unknown>; typography?: { fontFamily?: { display?: string; body?: string } } }
  const sections = ctx.sections ?? []
  const colors = tokens.colors ?? {}
  const hero = sections.find((s) => isObject(s) && s.block === "composed" && s.purpose === "hero") ?? sections.find((s) => isObject(s) && s.block === "composed")
  const heroTree = isObject(hero) ? hero.tree : undefined
  const line = textsOf(heroTree, "display", ctx.components)[0] ?? textsOf(heroTree, "title", ctx.components)[0]
  const lede = textsOf(heroTree, "lede", ctx.components)[0]
  const display = tokens.typography?.fontFamily?.display
  const body = tokens.typography?.fontFamily?.body
  const comps = Object.entries(ctx.components).flatMap(([name, c]) => {
    const use = firstUse(sections, name)
    return use ? [{ name, about: c.about, use }] : []
  })
  const sig = signatureOf(sections)
  const tags = [...sig.motion, ...sig.effects.map((e) => `type: ${e}`), ...sig.nav.map((n) => `navigation: ${n}`)]
  const swatches = ROLES.filter(([k]) => typeof colors[k] === "string" && HEX.test(colors[k] as string))
  return (
    <section className="cx-section cx-foundation" data-slot="foundation" id={block.id}>
      <div className="cx-inner">
        <header className="cx-fd-head">
          <h2 className="cx-text" data-role="eyebrow" data-case="upper">
            {block.title ?? "Brand foundation"}
          </h2>
          {block.note ?? tokens.name ? (
            <p className="cx-text" data-role="caption" data-tone="muted">
              {block.note ?? tokens.name}
            </p>
          ) : null}
        </header>
        {swatches.length ? (
          <div className="cx-fd-row">
            <h3 className="cx-text cx-fd-label" data-role="eyebrow" data-tone="muted">
              Palette
            </h3>
            <ul className="cx-fd-swatches" role="list">
              {swatches.map(([k, role, paint]) => (
                <li key={k} className="cx-fd-swatch">
                  <span className="cx-fd-chip" style={{ background: paint }} aria-hidden="true" />
                  <span className="cx-text" data-role="label">
                    {role}
                  </span>
                  <span className="cx-text" data-role="caption" data-tone="muted">
                    {String(colors[k]).toUpperCase()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="cx-fd-row">
          <h3 className="cx-text cx-fd-label" data-role="eyebrow" data-tone="muted">
            Type
          </h3>
          <div className="cx-fd-type">
            <p className="cx-fd-aa" aria-hidden="true">
              Aa
            </p>
            {line ? (
              <p className="cx-text" data-role="title" style={{ "--cx-chars": 12 } as React.CSSProperties}>
                {line}
              </p>
            ) : null}
            {lede ? (
              <p className="cx-text" data-role="body" data-measure="text">
                {lede}
              </p>
            ) : null}
            {display ? (
              <p className="cx-text" data-role="caption" data-tone="muted">
                {display}
                {body && body !== display ? ` · ${body}` : ""}
              </p>
            ) : null}
          </div>
        </div>
        {comps.length ? (
          <div className="cx-fd-row">
            <h3 className="cx-text cx-fd-label" data-role="eyebrow" data-tone="muted">
              Components
            </h3>
            <ul className="cx-fd-comps" role="list">
              {comps.map((c) => (
                <li key={c.name} className="cx-fd-comp">
                  <p className="cx-text" data-role="label" data-tone="muted">
                    {spaced(c.name)}
                  </p>
                  {c.about ? (
                    <p className="cx-text" data-role="caption" data-tone="muted">
                      {c.about}
                    </p>
                  ) : null}
                  <ComposedSection block={{ block: "composed", purpose: "specimen", tree: c.use }} embedded />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {tags.length ? (
          <div className="cx-fd-row">
            <h3 className="cx-text cx-fd-label" data-role="eyebrow" data-tone="muted">
              Motion
            </h3>
            <ul className="cx-fd-tags" role="list">
              {tags.map((t) => (
                <li key={t} className="cx-fd-tag">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  )
}
