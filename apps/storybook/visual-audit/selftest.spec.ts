// The proof that the gate is not vacuous. Each fixture is a small page rendered with setContent and run through the
// same runAudit as a story: one fixture per rule that violates it (and, where it matters, a way of faking compliance
// that must still be caught), and clean fixtures that must pass every rule.
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { expect, test } from "@playwright/test"
import { compile } from "tailwindcss"
import { DURATIONS, RADIUS_TIERS, REPO } from "./expected"
import type { Density, ThemeSpec } from "./expected"
import { runAudit } from "./run"

const sharp: ThemeSpec = { name: "paper-sharp", shape: "sharp", motion: "calm", radii: RADIUS_TIERS.sharp, step: 4, durations: DURATIONS.calm }
const pill: ThemeSpec = { name: "void-pill", shape: "pill", motion: "snappy", radii: RADIUS_TIERS.pill, step: 4, durations: DURATIONS.snappy }
const rounded: ThemeSpec = { name: "feather", shape: "rounded", motion: "calm", radii: RADIUS_TIERS.rounded, step: 4, durations: DURATIONS.calm }

const CSS = `
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0}
body{font:400 16px/24px Arial,sans-serif;background:#fff;color:#111}
.row{display:flex;align-items:center;gap:16px;padding:16px}
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;height:48px;padding:8px;border:1px solid #767676;border-radius:8px;background:#fff;color:#111;font:500 14px/24px Arial,sans-serif;transition:background-color 180ms cubic-bezier(0.4,0,0.2,1)}
.btn:hover{background:#eee;transform:translateY(-1px)}
.sq{width:48px;padding:0}
.fld{width:160px}
.cb{position:relative;display:block;width:16px;height:16px;border:1px solid #767676}
.cb::after{content:"";position:absolute;inset:-17px}
svg{display:block}
:focus-visible{outline:2px solid #06f;outline-offset:2px}
@media (prefers-reduced-motion: reduce){*,*::before,*::after{transition-duration:.01ms!important;animation-duration:.01ms!important}}
`
const ICON = '<svg class="lucide" width="24" height="24" viewBox="0 0 24 24"></svg>'
const CLEAN_ROW = `<div class="row">
  <button class="btn" data-slot="button">Save</button>
  <button class="btn" data-slot="button">Cancel</button>
  <button class="btn sq" data-slot="button" aria-label="Close">${ICON}</button>
  <input class="btn fld" data-slot="input" value="">
  <span class="cb" role="checkbox" tabindex="0" aria-checked="false" data-slot="checkbox"></span>
</div><p>Body text on the grid.</p>`
const TIGHT_ROW = `<div class="row">
  <button class="btn t" data-slot="button">Save</button>
  <button class="btn t" data-slot="button">Cancel</button>
  <button class="btn t sq" data-slot="button" aria-label="Close">${ICON}</button>
</div>`
const TIGHT_CSS = ".t{height:40px}.t::after{content:'';position:absolute;inset:-5px}.sq.t{width:40px}"

interface Case {
  name: string
  body: string
  css?: string
  theme?: ThemeSpec
  densities?: Density[]
  /** Rules the fixture must trigger. */
  fires?: string[]
  /** If set, the fixture must trigger exactly these rules and no others. */
  only?: string[]
}

const violating: Case[] = [
  { name: "regions.inset: a header with too much padding", body: '<div class="row"><div data-region="header" style="padding:32px">Title</div></div>', only: ["regions.inset"], fires: ["regions.inset"] },
  { name: "regions.inset: actions miss the content edge", body: '<div class="row"><div data-region="action" style="padding:16px;width:300px"><button class="btn" data-slot="button">Save</button></div></div>', only: ["regions.inset"], fires: ["regions.inset"] },
  { name: "regions.inset: a region cannot drop its top gap", body: '<div class="row"><div data-region="content" style="padding:0 24px 24px">Body</div></div>', only: ["regions.inset","corners.gap"], fires: ["regions.inset","corners.gap"] },
  { name: "regions.shell: a dialog shell padded around its regions", body: '<div class="row"><div style="padding:24px;width:360px"><div data-region="content" style="padding:24px">Body</div><div data-region="action" data-boundary style="padding:24px"><button class="btn" data-slot="button">Save</button></div></div></div>', only: ["regions.shell"], fires: ["regions.shell"] },
  ...["8px 8px 8px 16px","8px 16px 8px 8px","16px 8px 8px 8px","8px 8px 16px 8px"].map(padding => ({
    name: "corners.gap: detects unequal gaps on every side " + padding,
    body: `<div class="row"><div style="background:#fff;border-radius:12px;padding:${padding};width:240px"><div style="background:#eee;height:48px"></div></div></div>`,
    theme: rounded, fires: ["corners.gap"],
  })),
  { name: "corners.gap: a badge with only horizontal space", body: '<div class="row"><span data-slot="badge" style="padding:0 8px">New</span></div>', only: ["corners.gap"], fires: ["corners.gap"] },
  { name: "radius.control: pill buttons cannot override the fixed curve", body: '<div class="row"><button class="btn" style="border-radius:9999px">Save</button></div>', theme: pill, only: ["radius.control"], fires: ["radius.control"] },
  { name: "radius.control: a 4px input is still wrong", body: '<div class="row"><input class="btn fld" style="border-radius:4px"></div>', only: ["radius.control"], fires: ["radius.control"] },
  { name: "radius.nesting: even a valid 8px control requires the parent to grow", body: '<div class="row"><div class="rounded-card" style="background:#fff;border-radius:12px;padding:16px"><button class="btn" style="width:64px">Play</button></div></div>', only: ["radius.nesting"], fires: ["radius.nesting"] },
  { name: "radius.nesting: a transparent header still needs the parent curve", body: '<div class="row"><div class="rounded-card" style="border-radius:16px;width:200px"><div class="rounded-t-card" style="border-radius:12px 12px 0 0;height:64px">Title</div><div style="height:48px">Body</div></div></div>', only: ["radius.nesting"], fires: ["radius.nesting"] },
  { name: "radius.nesting: a straight internal seam may not curve around a button", body: '<div class="row"><div class="rounded-b-card" style="background:#eee;padding:8px;border-radius:8px 8px 16px 16px"><button class="btn">Cancel</button></div></div>', only: ["radius.nesting"], fires: ["radius.nesting"] },
  { name: "radius.nesting: a single wrong bottom corner among three correct ones", body: '<div class="row"><div style="background:#fff;border-radius:12px;padding:8px;width:200px"><div style="background:#eee;border-radius:4px 4px 8px 4px;height:40px"></div></div></div>', theme: rounded, only: ["radius.nesting"], fires: ["radius.nesting"] },
  { name: "radius.nesting: a grandchild must use its direct parent", body: '<div class="row"><div style="background:#fff;border-radius:16px;padding:8px;width:200px"><div style="background:#eee;border-radius:8px;padding:8px"><div style="background:#ddd;border-radius:8px;height:40px"></div></div></div></div>', theme: rounded, only: ["radius.nesting"], fires: ["radius.nesting"] },
  { name: "radius.nesting: a 12px card inside a 12px card (no step between the curves)", body: '<div class="row"><div style="border:1px solid #767676;border-radius:12px;padding:24px;width:240px"><div style="border:1px solid #767676;border-radius:12px;padding:24px">Inner</div></div></div>', theme: rounded, only: ["radius.nesting"], fires: ["radius.nesting"] },
  { name: "radius.nesting: an 8px item inset in an 8px list", body: '<div class="row"><div style="border:1px solid #767676;border-radius:8px;padding:8px;width:200px"><div style="background:#eee;border-radius:8px;height:40px"></div></div></div>', theme: rounded, only: ["radius.nesting"], fires: ["radius.nesting"] },
  { name: "targets.size: a small control next to (not behind) a modal is still a target", body: '<div class="row"><span class="cb nofx" role="checkbox" tabindex="0" aria-checked="false"></span></div><div role="dialog" aria-modal="false" style="position:absolute;left:200px;top:0;width:100px;height:40px">Panel</div>', css: ".nofx::after{content:none}", fires: ["targets.size"] },
  { name: "controls.height: a wrapped label below the control height", body: '<div class="row"><button class="btn" data-slot="button" style="height:40px;width:90px;white-space:normal;line-height:16px;font-size:14px">Launch the recommended test</button></div>', only: ["controls.height", "targets.size"], fires: ["controls.height"] },
  { name: "controls.height: a nearer data-density still decides", body: '<div class="row" data-density="tight"><button class="btn" data-slot="button">Save</button></div>', fires: ["controls.height"] },
  { name: "controls.height: 40px button", body: '<div class="row"><button class="btn" data-slot="button" style="height:40px;width:60px">X</button></div>', fires: ["controls.height"] },
  { name: "controls.height: 48px button in the tight density", body: CLEAN_ROW, densities: ["tight"], fires: ["controls.height"] },
  { name: "controls.height: size attribute pins the height", body: '<div class="row"><button class="btn" data-slot="button" data-size="lg" style="height:48px;width:60px">X</button></div>', only: ["controls.height"], fires: ["controls.height"] },
  { name: "controls.height: a native button without a data-slot is still a control", body: '<div class="row"><button class="btn" style="height:40px;width:60px">X</button></div>', fires: ["controls.height"] },
  { name: "controls.square: icon-only 60 x 48", body: `<div class="row"><button class="btn" data-slot="button" aria-label="x" style="width:60px;padding:0">${ICON}</button></div>`, only: ["controls.square"], fires: ["controls.square"] },
  { name: "controls.row: 40px next to 48px", body: '<div class="row"><button class="btn" data-slot="button" data-size="sm" style="height:40px">A</button><button class="btn" data-slot="button">B</button></div>', fires: ["controls.row"] },
  { name: "targets.size: 16px checkbox with no extended area", body: '<div class="row"><span class="cb nofx" role="checkbox" tabindex="0" aria-checked="false"></span></div>', css: ".nofx::after{content:none}", only: ["targets.size"], fires: ["targets.size"] },
  { name: "targets.size: extension with pointer-events none", body: '<div class="row"><span class="cb" role="checkbox" tabindex="0" aria-checked="false"></span></div>', css: ".cb::after{pointer-events:none}", only: ["targets.size"], fires: ["targets.size"] },
  { name: "targets.size: extension clipped by overflow hidden", body: '<div class="row"><span class="cb" role="checkbox" tabindex="0" aria-checked="false" style="overflow:hidden"></span></div>', only: ["targets.size"], fires: ["targets.size"] },
  { name: "targets.size: extension covered by another element", body: '<div class="row"><span class="cb" role="checkbox" tabindex="0" aria-checked="false"></span></div><div style="position:absolute;z-index:9;left:0;top:0;width:100%;height:100%"></div>', fires: ["targets.size"] },
  { name: "targets.size: 40px button, extension too small", body: TIGHT_ROW, css: TIGHT_CSS + ".t::after{inset:-2px}", densities: ["tight"], fires: ["targets.size"] },
  { name: "targets.size: a text field below the density's control height", body: '<div class="row"><input class="btn fld" data-slot="input" style="height:32px" value=""></div>', densities: ["tight"], only: ["targets.size", "controls.height"], fires: ["targets.size"] },
  { name: "borders.width: 2px border", body: '<div class="row"><div style="border:2px solid #111;width:40px;height:40px"></div></div>', only: ["borders.width"], fires: ["borders.width"] },
  { name: "focus.ring: 1px outline", body: CLEAN_ROW, css: ":focus-visible{outline-width:1px}", fires: ["focus.ring"] },
  { name: "focus.ring: 3px ring in box-shadow", body: CLEAN_ROW, css: ":focus-visible{outline:none;box-shadow:0 0 0 3px #06f}", fires: ["focus.ring"] },
  { name: "focus.ring: outline offset 0", body: CLEAN_ROW, css: ":focus-visible{outline-offset:0}", fires: ["focus.ring"] },
  { name: "focus.ring: no ring at all", body: CLEAN_ROW, css: ":focus-visible{outline:none}", fires: ["focus.ring"] },
  { name: "shift.hover: padding grows on hover", body: CLEAN_ROW, css: ".btn:hover{padding:0 24px}", fires: ["shift.hover"] },
  { name: "shift.focus: margin appears on focus", body: CLEAN_ROW, css: ".btn:focus-visible{margin-right:8px}", fires: ["shift.focus"] },
  { name: "type.size: 13px", body: '<p style="margin:0;font-size:13px;line-height:24px">Text</p>', only: ["type.size"], fires: ["type.size"] },
  { name: "type.weight: 300", body: '<p style="font-weight:300">Text</p>', only: ["type.weight"], fires: ["type.weight"] },
  { name: "type.line-height: 22px", body: '<p style="line-height:22px">Text</p>', only: ["type.line-height"], fires: ["type.line-height"] },
  { name: "type.line-height: normal on text", body: '<p style="line-height:normal">Text</p>', fires: ["type.line-height"] },
  { name: "spacing.proximity: fields as close as their parts", body: '<div style="display:flex;flex-direction:column;gap:8px;width:200px"><div data-slot="field"><p style="margin:0;height:24px">Name</p><p style="margin:8px 0 0;height:24px">Field</p></div><div data-slot="field"><p style="margin:0;height:24px">Name</p><p style="margin:8px 0 0;height:24px">Field</p></div></div>', only: ["spacing.proximity"], fires: ["spacing.proximity"] },
  { name: "spacing.proximity: a tip far from its field", body: '<div style="display:flex;flex-direction:column;gap:48px;width:200px"><div data-slot="field"><p style="margin:0;height:24px">Name</p><p style="margin:24px 0 0;height:24px">Field</p></div><div data-slot="field"><p style="margin:0;height:24px">Name</p><p style="margin:24px 0 0;height:24px">Field</p></div></div>', only: ["spacing.proximity"], fires: ["spacing.proximity"] },
  { name: "align.choice: a box below its words", body: '<div style="display:flex;gap:8px;line-height:24px"><span id="q" class="cb" role="checkbox" tabindex="0" aria-checked="false" style="margin-top:16px"></span><label for="q">Agree</label></div>', only: ["align.choice"], fires: ["align.choice"] },
  { name: "align.icon: an icon above its words", body: '<div style="display:flex;align-items:flex-start;gap:8px;line-height:32px"><svg class="lucide" width="16" height="16" viewBox="0 0 24 24"></svg><span>Text</span></div>', only: ["align.icon"], fires: ["align.icon"] },
  { name: "type.tip: a tip as large as the text", body: '<p data-slot="x-tip" style="margin:0;font-size:14px;line-height:24px">Tip</p>', only: ["type.tip"], fires: ["type.tip"] },
  { name: "spacing.grid: relaxed atoms need a half step", body: '<div class="row" data-feather-atom-gap="relaxed" style="gap:8px">A</div>', only: ["spacing.grid"], fires: ["spacing.grid"] },
  { name: "spacing.grid: atoms cannot touch", body: '<div class="row" data-feather-atom-gap="tight" style="gap:0">A</div>', only: ["spacing.grid"], fires: ["spacing.grid"] },
  { name: "regions.inset: a card stroke counts once", body: '<div data-slot="card" style="border:1px solid"><div data-region="header" style="padding:16px">Title</div></div>', only: ["regions.inset"], fires: ["regions.inset"] },
  { name: "corners.gap: actions need wide balanced sides", body: '<div class="row"><button data-slot="tabs-trigger" class="btn">Overview</button></div>', only: ["corners.gap"], fires: ["corners.gap"] },
  { name: "spacing.grid: 12px padding", body: '<div class="row"><div style="padding:12px;width:200px">Text</div></div>', only: ["spacing.grid"], fires: ["spacing.grid"] },
  { name: "focus.single: a field and its container both ringed", body: '<div class="row"><form class="shell"><input class="btn fld" data-slot="input" value=""></form></div>', css: ".shell:focus-within{outline:2px solid #111;outline-offset:2px}", only: ["focus.single"], fires: ["focus.single"] },
  { name: "focus.single: a ring at offset 0 and a lit container", body: '<div class="row"><form class="shell"><input class="btn fld" data-slot="input" value=""></form></div>', css: ".shell:focus-within{outline:2px solid #111;outline-offset:2px} .fld:focus-visible{outline-offset:0}", only: ["focus.single"], fires: ["focus.single"] },
  { name: "focus.single: a container lit by its border", body: '<div class="row"><form class="shell"><input class="btn fld" data-slot="input" value=""></form></div>', css: ".shell{border:1px solid #ccc} .shell:focus-within{border-color:#111}", only: ["focus.single"], fires: ["focus.single"] },
  { name: "radius.tier: 6px in a sharp theme", body: '<div class="row"><div style="border:1px solid #111;border-radius:6px;width:40px;height:40px"></div></div>', only: ["radius.tier"], fires: ["radius.tier"] },
  { name: "radius.minimum: 3px is too small", body: '<div class="row"><div style="border:1px solid #111;border-radius:3px;width:40px;height:40px"></div></div>', only: ["radius.minimum","radius.tier"], fires: ["radius.minimum","radius.tier"] },
  { name: "radius.tier: 10px in a pill theme", body: '<div class="row"><div style="border:1px solid #111;border-radius:10px;width:40px;height:40px"></div></div>', theme: pill, only: ["radius.tier"], fires: ["radius.tier"] },
  { name: "radius.nesting: 16px child flush in a 4px parent", body: '<div class="row"><div style="border:1px solid #111;border-radius:4px;width:100px;height:100px"><div style="width:100%;height:100%;border-radius:16px;background:#ddd"></div></div></div>', theme: pill, only: ["radius.nesting"], fires: ["radius.nesting"] },
  { name: "icons.size: 18px icon", body: '<div class="row"><svg class="lucide" width="18" height="18" viewBox="0 0 24 24"></svg></div>', only: ["icons.size"], fires: ["icons.size"] },
  { name: "icons.size: data-slot=icon at 22px", body: '<div class="row"><svg data-slot="icon" width="22" height="22" viewBox="0 0 24 24"></svg></div>', only: ["icons.size"], fires: ["icons.size"] },
  { name: "pixels.whole: bordered box at x 10.5", body: '<div style="position:absolute;left:10.5px;top:10px;width:40px;height:40px;border:1px solid #111"></div>', only: ["pixels.whole"], fires: ["pixels.whole"] },
  { name: "pixels.whole: bordered box with height 40.5", body: '<div style="margin:16px;width:40px;height:40.5px;border:1px solid #111"></div>', only: ["pixels.whole"], fires: ["pixels.whole"] },
  { name: "motion.all: transition all", body: CLEAN_ROW, css: ".btn{transition:all 180ms cubic-bezier(0.4,0,0.2,1)}", fires: ["motion.all"] },
  { name: "motion.curve: ease", body: CLEAN_ROW, css: ".btn{transition:background-color 180ms ease}", fires: ["motion.curve"] },
  { name: "motion.duration: 200ms", body: CLEAN_ROW, css: ".btn{transition:background-color 200ms cubic-bezier(0.4,0,0.2,1)}", fires: ["motion.duration"] },
  { name: "motion.duration: 420ms is calm only", body: CLEAN_ROW, css: ".btn{transition:background-color 420ms cubic-bezier(0.4,0,0.2,1)}", theme: pill, fires: ["motion.duration"] },
  { name: "motion.duration: a pseudo-element transition", body: CLEAN_ROW, css: ".cb::after{transition:opacity 333ms cubic-bezier(0.4,0,0.2,1)}", fires: ["motion.duration"] },
  { name: "motion.reduced: no reduced-motion override", body: CLEAN_ROW, css: "@media (prefers-reduced-motion: reduce){*,*::before,*::after{transition-duration:180ms!important}}", fires: ["motion.reduced"] },
  { name: "motion.reduced: an animation survives", body: CLEAN_ROW, css: "@keyframes k{from{opacity:.9}to{opacity:1}}.btn{animation:k 1s}@media (prefers-reduced-motion: reduce){.btn{animation-duration:1s!important}}", fires: ["motion.reduced"] },
]

const clean: Case[] = [
  { name: "clean: relaxed atom gap and card edge including its stroke", body: '<div data-slot="card" style="border:1px solid"><div data-region="header" data-feather-atom-gap="relaxed" style="display:flex;gap:12px;padding:15px"><span>First</span><span>Second</span></div></div>' },
  { name: "clean: a 13px parent hugs a fixed button and its 4px gap plus border", body: '<div class="row"><div class="rounded-card" style="display:flex;border:1px solid #222;border-radius:13px;padding:4px"><button class="btn" style="width:64px">Play</button></div></div>' },
  { name: "clean: transparent header and a square inner seam between two bands", body: '<div class="row"><div class="rounded-card" style="border-radius:24px;width:240px"><div class="rounded-t-card" style="border-radius:24px 24px 0 0;height:64px">Title</div><div class="rounded-b-card" style="display:flex;background:#eee;padding:16px;border-radius:0 0 24px 24px"><button class="btn">Cancel</button></div></div></div>' },
  { name: "clean: a header and content both own a complete perimeter", body: '<div class="row"><div style="padding:0;width:400px;border:1px solid #767676"><div data-region="header" style="padding:24px">Title</div><div data-region="content" style="padding:24px">Body</div></div></div>' },
  { name: "clean: a dialog with header, content and action regions owning their insets", body: '<div class="row"><div style="padding:0;width:400px;border:1px solid #767676"><div data-region="header" style="padding:24px">Title</div><div data-region="content" style="padding:24px">Body</div><div data-region="action" data-boundary style="padding:24px;display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-slot="button">Cancel</button><button class="btn" data-slot="button">Save</button></div></div></div>' },
  { name: "clean: 20px, 12px and 4px across three layers", body: '<div class="row" dir="rtl"><div style="background:#fff;border-radius:20px;padding:8px;width:280px"><div style="background:#eee;border-radius:12px;padding:8px"><div style="background:#ddd;border-radius:4px;height:48px"></div></div></div></div>', theme: rounded },
  { name: "clean: a 4px item inset 8px in a 12px list is concentric", body: '<div class="row"><div style="background:#fff;border-radius:12px;padding:8px;width:200px"><div style="background:#eee;border-radius:4px;height:40px"></div></div></div>', theme: rounded },
  { name: "clean: the stroke counts inside the inset", body: '<div class="row"><div style="border:1px solid #767676;border-radius:12px;overflow:hidden;width:200px"><div style="background:#eee;border-radius:11px;height:80px"></div></div></div>', theme: rounded },
  { name: "clean: a flush child matches its parent", body: '<div class="row"><div style="background:#fff;border-radius:12px;overflow:hidden;width:200px"><div style="background:#eee;border-radius:12px;height:80px"></div></div></div>', theme: rounded },
  { name: "clean: a badge has equal gaps around its caption", body: '<div class="row"><span data-slot="badge" style="font:12px/16px Arial;padding:3px;border:1px solid #777">New</span></div>' },
  { name: "clean: a fixed-position element in a scrolled story is not a hover shift", body: '<div class="row"><button class="btn" data-slot="button">Save</button></div><div style="height:1400px"></div><input type="radio" aria-hidden="true" tabindex="-1" style="position:fixed;top:0;left:0;width:20px;height:20px;opacity:0;pointer-events:none"><div class="row"><button class="btn" data-slot="button">Lower</button></div>' },
  { name: "clean: a small control behind an open modal dialog is not a target", body: '<div class="row"><span class="cb nofx" role="checkbox" tabindex="-1" aria-checked="false"></span></div><div role="dialog" aria-modal="true" style="position:absolute;inset:40px;background:#fff"><p>Dialog</p></div>', css: ".nofx::after{content:none}" },
  { name: "clean: a box inside a hidden ancestor never counts as a hover shift", body: '<div class="row"><button class="btn" data-slot="button">Save</button></div><div style="height:1400px"></div><div style="display:none"><div class="sb-loader" style="height:20px"></div></div>' },
  { name: "clean: a wrapped label grows the control instead of clipping", body: '<div class="row"><button class="btn" data-slot="button" style="height:64px;width:120px;white-space:normal">Launch the recommended test now</button></div>' },
  { name: "clean: a plan's own data-density overrides the page's", body: '<div class="row" data-density="default"><button class="btn" data-slot="button">Save</button></div>', densities: ["tight"] },
  { name: "clean: a display:none element is not a shift, even after scroll", body: '<div class="row"><button class="btn" data-slot="button">Save</button></div><div style="height:1400px"></div><div style="display:none" class="sb-preparing-story"></div>' },
  { name: "clean: every control, default density, sharp theme", body: CLEAN_ROW },
  { name: "clean: every control, default density, pill theme (snappy)", body: CLEAN_ROW, theme: pill, css: ".btn{border-radius:8px;padding:8px}.sq{padding:0}" },
  { name: "clean: 40px controls with a 4px extended hit area, tight density", body: TIGHT_ROW, css: TIGHT_CSS, densities: ["tight"] },
  { name: "clean: a 40px text field is its own target at tight density", body: '<div class="row"><input class="btn fld t" data-slot="input" value=""></div>', css: TIGHT_CSS, densities: ["tight"] },
  { name: "clean: 56px controls, spacious density", body: CLEAN_ROW.replaceAll('class="btn', 'class="btn s').replace('class="cb', 'class="cb'), css: ".s{height:56px}.sq.s{width:56px}", densities: ["spacious"] },
  { name: "clean: a 2px box-shadow ring is an equivalent focus ring", body: CLEAN_ROW, css: ":focus-visible{outline:none;box-shadow:0 0 0 2px #06f}" },
  { name: "clean: a gapped ring (2px gap, 2px ring) is equivalent", body: CLEAN_ROW, css: ":focus-visible{outline:none;box-shadow:0 0 0 2px #fff,0 0 0 4px #06f}" },
  { name: "clean: nested radius includes a 1px stroke in a 16px parent (pill)", body: '<div class="row"><div style="border:1px solid #111;border-radius:16px;width:100px;height:100px"><div style="width:100%;height:100%;border-radius:15px;background:#ddd"></div></div></div>', theme: pill },
  { name: "clean: full radius is allowed everywhere", body: '<div class="row"><div style="border:1px solid #111;border-radius:9999px;width:40px;height:40px"></div><div style="border:1px solid #111;border-radius:50%;width:40px;height:40px"></div></div>' },
]

for (const c of [...violating, ...clean]) {
  test(c.name, async ({ page }) => {
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${c.css ?? ""}</style></head><body><div id="storybook-root">${c.body}</div></body></html>`)
    const rows = await runAudit(page, { story: "selftest", theme: c.theme ?? sharp, densities: c.densities ?? ["default"], settleMs: 50 })
    const rules = [...new Set(rows.map((r) => r.rule))].sort()
    const detail = rows.map((r) => `${r.rule} ${r.slot} ${r.selector}: expected ${r.expected}, actual ${r.actual}`).join("\n")
    if (!c.fires) {
      expect(rows.length, `a clean fixture must pass every rule:\n${detail}`).toBe(0)
      return
    }
    for (const rule of c.fires) expect(rules, `rule ${rule} must fire:\n${detail}`).toContain(rule)
    if (c.only) expect(rules, `only ${c.only.join(", ")} may fire:\n${detail}`).toEqual([...c.only].sort())
  })
}

// Check the actual CSS too. The audit fixtures above deliberately supply their own styles.
test("Feather CSS keeps each nested frame concentric across density, direction and focus", async ({ page }) => {
  const require = createRequire(import.meta.url)
  const tailwind = readFileSync(require.resolve("tailwindcss/index.css"), "utf8")
  const foundation = readFileSync(path.join(REPO, "packages/tokens/css/foundation.css"), "utf8")
    .replace(/^@import .*$/gm, "") // Font files have no bearing on these frame measurements.
  const compiler = await compile(tailwind + "\n" + foundation)
  const css = compiler.build(["rounded-card", "rounded-control", "rounded-xs", "p-1", "p-2", "p-4", "border", "inset-content", "inset-action", "inset-header", "border-t", "relative", "absolute", "inset-0", "px-control", "h-control", "label-centred"])
  await page.setContent(`<!doctype html><style>${css}</style>
    <main>
      <div class="rounded-card p-2" id="top">
        <div class="rounded-card p-1 border"><div class="rounded-control p-1">
          <div class="rounded-xs">Finish</div>
        </div></div>
      </div>
      <div id="attention" class="relative rounded-card border inset-content">
        <div class="absolute inset-0 rounded-card" aria-hidden="true"></div>
        <div><button class="rounded-control">Approve</button></div>
      </div>
      <div id="card" class="rounded-card border">
        <div class="rounded-t-card inset-header" data-region="header">Title</div>
        <div class="rounded-b-card inset-action border-t" data-region="action" data-boundary>
          <button class="rounded-control">View details</button>
        </div>
      </div>
      <div class="rounded-card p-4" id="direct"><input class="rounded-control" data-slot="input"></div>
      <div class="rounded-card border" id="experience">
        <div class="inset-content"><div><section>
          <div class="rounded-card border"><div class="inset-action"><button class="rounded-control">Start</button></div></div>
        </section></div></div>
      </div>
      <div class="rounded-card p-2 border"><div class="rounded-control" id="inset">Music</div></div>
      <div class="rounded-card"><div data-region="content" class="inset-content">
        <button class="rounded-control border h-control px-control label-centred">Play</button>
      </div></div>
      <span data-slot="badge" class="border" style="display:inline-flex;line-height:var(--line-caption)">Draft</span>
    </main>`)
  for (const dir of ["ltr", "rtl"]) {
    for (const [density, gap] of [["tight", 8], ["default", 12], ["spacious", 16]] as const) {
      await page.locator("main").evaluate((el, attrs) => {
        el.setAttribute("dir", attrs.dir)
        el.setAttribute("data-density", attrs.density)
      }, { dir, density })
      await page.locator("button.h-control").focus()
      const actual = await page.evaluate(() => {
        const frames = [...document.querySelectorAll("#top, #top *, #direct, #direct input, #inset, button.h-control, #experience, #experience .rounded-card, #experience button")]
        const gaps = (selector: string) => {
          const s = getComputedStyle(document.querySelector(selector)!)
          return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(p => parseFloat(p) + parseFloat(s.borderTopWidth))
        }
        return {
          radii: frames.map(el => getComputedStyle(el).borderRadius),
          bands: [...document.querySelectorAll("#attention, #attention .absolute, #card, #card > div")].map(el => getComputedStyle(el).borderRadius),
          divider: getComputedStyle(document.querySelector("#card .border-t")!, "::before").borderTopWidth,
          footer: gaps("#card .border-t"),
          lineHeight: parseFloat(getComputedStyle(document.querySelector("button.h-control")!).lineHeight),
          height: document.querySelector("button.h-control")!.getBoundingClientRect().height,
          button: gaps("button.h-control"), badge: gaps("span"), badgeHeight: document.querySelector("span")!.getBoundingClientRect().height,
        }
      })
      const inset = gap * 2 + 1
      // Density sets frame height. The single-line label now shares the
      // 1rem icon frame, so its centered inset differs from the card gap.
      const height = { tight: 40, default: 48, spacious: 56 }[density]
      const vertical = (height - actual.lineHeight) / 2
      expect(actual, `${dir}, ${density}`).toEqual({
        radii: ["21px", "13px", "8px", "4px", "24px", "8px", `${8 + 2 * inset}px`, `${8 + inset}px`, "8px", "8px", "8px"],
        bands: [`${8 + inset}px`, `${7 + inset}px`, `${8 + inset}px`, `${7 + inset}px ${7 + inset}px 0px 0px`, `0px 0px ${7 + inset}px ${7 + inset}px`],
        divider: "1px", footer: Array(4).fill(inset - 1),
        lineHeight: 16, height,
        button: [vertical, vertical + 8, vertical, vertical + 8], badge: [4, 4, 4, 4], badgeHeight: 24,
      })
    }
  }
  // Corners scale with the root font, including controls.
  for (const size of ["12px", "20px"]) {
    const radii = await page.evaluate(size => {
      document.documentElement.style.fontSize = size
      return [...document.querySelectorAll("#direct input, .rounded-xs, button.h-control")].map(el => getComputedStyle(el).borderRadius)
    }, size)
    expect(radii).toEqual([0.25, 0.5, 0.5].map(factor => String(factor * parseFloat(size)) + "px"))
  }
})
