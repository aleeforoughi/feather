# The visual system (milestone V1: visual hygiene)

Every pixel, gap, radius, type size, border, shadow, duration and curve in Feather comes from a finite system. An
arbitrary value is a defect unless it is a documented optical exception. This page is the law. Tokens implement
it, components consume it, and three gates enforce it (§12).

The layers, from bottom to top:

```text
PRIMITIVES     space, type, radius, border, elevation, motion, icon, control, optical   (fixed by Feather)
SEMANTICS      density, emphasis (text/icon/border), surface, typography roles, motion roles, focus
CONSISTENCY    the control frame, icon slots, optical correction, equal-role-equal-geometry
COMPONENTS     button, input, card, dialog, organisms… consume semantics, almost never primitives
BRAND THEMES   a brand picks values *inside* the system: colors, fonts, shape, density, elevation, motion
PRINCIPLES     the review layer: hierarchy, balance, rhythm, optical balance… (§13)
```

**The default theme.** With no brand, Feather is `themes/feather.json`, with `themes/feather-dark.json` under
`.dark`. The rules for it:
- The primary is ink (black in light, near-white in dark).
- There is no accent; color appears only where it means something (status, errors, the destructive act).
- Outfit for headings and text, one strong weight (500), and JetBrains Mono for code.
- Every other axis comes from Feather's dials in [the Craxive Mindset](mindset.md): soft light on the primary, glass
  overlays, metal on the very large titles, eased motion. All of it in pure greys.
- Eleven shades (`shade-50` to `shade-950`) run evenly from the page to the ink, for artwork, charts and blends.
  Components read roles, never shades.
- The fallback blocks in foundation.css are generated from those two files (`pnpm --filter
  @aleeforoughi/feather-tokens theme:default`), and a test fails if they drift.

Decided with the owner (docs/PLAN.md section 12, decision 7):
- The rules are the frame that brand themes live inside. A brand axis selects among compliant value sets and
  can never produce a non-compliant one.
- The default control height is 48px.
- V1 lands before L5.

**Hygiene normalizes; it never redesigns.** A component keeps its purpose, anatomy and behaviour. Only its
values move onto the system.

## 1. Laws

1. Use a token wherever one expresses the intent. Never use a raw number.
2. Every measurement is in rem, in steps of **0.5rem** (8px at the 16px default): space, padding, margin, height, width,
   icons and line heights. There is no half step. Text sizes are in rem and letter spacing in em; hairlines (1px
   borders, the 2px focus line) are not spacing.
3. Equal roles get equal geometry. Every control in a row shares one height, one border width and one radius
   tier.
4. Hierarchy comes from emphasis (color and contrast), never from ad-hoc thickness, size or opacity.
5. Border width is 1px everywhere. Focus is a separate 2px ring that never changes geometry.
6. Every perceivable state change in product UI interpolates on the single canonical curve, with an approved
   duration and distance. Nothing teleports, nothing bounces, and nothing animates layout properties when a
   transform can do it. Website expression (§14) is the one place a brand's signature curve shows; a form, a
   dialog and a menu feel the same in every brand.
7. Reduced motion is built in, not added later.
8. Geometry rests on whole pixels: borders, icons, dividers, small text and control boundaries.
9. Perceptual consistency beats mathematical consistency, inside the optical budget (§9).
10. Density is semantic: tight, default or spacious. Default is generous.

## 2. Primitives

**Space.** One grid of 0.5rem. The Tailwind numbering stays (`--spacing` is 0.25rem), so only its even steps exist:

| step | 0 | 2 | 4 | 6 | 8 | 10 | 12 | 16 | 20 | 24 | 32 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| rem | 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 4 | 5 | 6 | 8 |
| px | 0 | 8 | 16 | 24 | 32 | 40 | 48 | 64 | 80 | 96 | 128 |

Every other step fails `pnpm hygiene`, and no exception can be listed for one.

The relationships: 8 tightly related, 16 normal, 24 a group boundary, 32 a strong group, 48 a section, and 64 or more a
major section. Things that belong together sit closer than things that do not (proximity), and siblings share one gap.

**Type scale.** The root is 16px, and sizes are in rem: 0.75, 0.875, 1, 1.125, 1.25, 1.5, 1.75, 2, 2.5, 3 and
4rem (12, 14, 16, 18, 20, 24, 28, 32, 40, 48 and 64px).
- The Tailwind scale is redefined to match. `text-xs` through `text-2xl` are already 12 to 24px. `3xl` becomes
  28px, `4xl` 32px, `5xl` 40px, `6xl` 48px and `7xl` 64px.
- Every line height lands on the 0.5rem grid (§4), so text lines up with the controls and icons beside it.
- The weights are 400, 500, 600 and 700. `typography.headingWeight` is limited to these four (it previously
  allowed 100 to 900).
- `typography.strongWeight` (feather-tokens/4) makes everything strong one weight: titles, headings, buttons, labels and
  `font-medium`, `font-semibold` and `font-bold`. Text for reading stays 400. Never write a weight as a number in a page.

**Radius.** The values are 0, 0.25, 0.5, 0.75 and 1rem (4, 8, 12, 16px) and full, one for each layer (§7).

**Border.** Width is 1px. Focus is 2px. Nothing else exists.

**Elevation.** Four levels: 0 (flat), 1 (subtle separation), 2 (floating: popover, menu, dropdown) and 3 (modal:
dialog, sheet). A brand's elevation axis picks the values (§8). Components never write their own shadow.

**Motion.** One curve, `--ease-standard: cubic-bezier(0.4, 0, 0.2, 1)`. Six durations (§10). Six distances: 1, 2,
4, 8, 16 and 24px.

**Icon.** Sizes are 1, 1.5 and 2rem (16, 24 and 32px). The icon-to-label gap is 8px.

## 3. Density and the control frame

A brand's `density` axis keeps its names for schema compatibility (feather-tokens/2). Each name maps onto one
semantic density:

| brand density → | `compact` → **tight** | `comfortable` → **default** | `spacious` → **spacious** |
|---|---|---|---|
| control height | 40px | **48px** | 56px |
| control padding (y × x) | 8 × 16 | 8 × 16 | 16 × 24 |
| icon slot in a control | 16px | 24px | 24px |
| container padding (y × x) | 8 × 16 | 16 × 24 | 24 × 32 |
| element gap | 8px | 16px | 24px |
| group gap | 16px | 24px | 32px |

How density is applied:
- The theme's density sets these as CSS variables on `:root`: `--control-height`, `--control-px`,
  `--control-py`, `--icon-slot`, `--pad-x`, `--pad-y`, `--card-pad`, `--dialog-pad`, `--gap` and `--group-gap`.
- Any element with `data-density="tight|default|spacious"` overrides them for its subtree. The web manifestation
  sets it from `plan.density`, which maps compact→tight, comfortable→default and spacious→spacious.
- Density changes spacing and size only. It never changes hierarchy, border language, the type roles, the icon
  language or state semantics.

**The control frame.** These components share one outer frame:
- Button, IconButton (Button with an icon size), Input, Select trigger, Combobox, Toggle and ToggleGroup items;
- Tabs triggers when they stand as controls;
- the date and search controls.

The frame is:
- height `--control-height`, `box-sizing: border-box`, with the border inside the height;
- the same radius tier (`--radius-control`);
- the same 1px border when a border exists;
- the same icon slot, and the same 8px icon gap;
- the same type role (`label` on buttons, `body` in fields);
- the same focus ring and the same motion roles.

A row `[Input][Select][Button]` is one continuous band. An icon-only control is square, `--control-height` ×
`--control-height`.

**Existing size props stay, and resolve onto the three heights:**
- `xs` and `sm` → tight;
- `default` → default;
- `lg` → spacious;
- `icon-xs`, `icon-sm`, `icon` and `icon-lg` → square frames of the same three heights.

No fourth height exists.

**Targets.** Every interactive element has a hit area of at least 48 × 48px.
- A text-entry field (input, textarea, contenteditable) is its own target. It cannot carry an extended hit area,
  so its height is the density's control height, 40px at tight density. Tight density is opt-in for pointer-heavy
  utility surfaces; the composer routes low motor precision to spacious.
- Stacked choice rows (checkbox, radio, menu items) therefore sit on a 48px pitch.
- **A list item is a control row.** Select, dropdown-menu and navigation items are `min-h-control`: the control height
  of the density, growing only if the label wraps. A select's items use the trigger's type role (`type-body`), so
  the chosen value reads the same open and closed, and its list is at least as wide as the trigger and grows to fit its
  longest option. The list insets its items by one step (8px), so item text lines up with the trigger's text at
  default density, and the list's corner is one step larger than the items' (section 7).
- A control whose label wraps grows by its extra lines instead of clipping: its control height is then a minimum
  (`min-h-(--control-height)`), never a cap.
- The nearest `data-density` governs. A plan's own density (set by the web manifestation from `plan.density`)
  overrides the page's.
- `default` and `icon` sizes follow the surrounding density; only `xs`, `sm` and `lg` (and their `icon-` twins)
  pin a height. A tight 40px control and a 16px
checkbox reach it through an invisible extended hit area (`::after` inset), never by growing visually.

## 3a. Regions: who owns the space

Spacing comes from the **role of each region**, never mechanically from the parent or the neighbours. A
container divided into semantic regions has **no padding of its own**: the shell gives structure, and every
region owns its inset.

```text
Dialog (shell: padding 0)
├── header   inset-header    directional: 24 above, 16 below, 32 at the sides
├── content  inset-content   axis: 24 block, 32 inline
└── action   inset-action    axis: 24 block, 32 inline
               └── buttons   gap-action 8
                     └── a button keeps its own control padding
```

**Four kinds of spacing.** Never collapse them into one value:

| kind | owned by | tokens |
|---|---|---|
| component padding | the component (a button, an input) | `px-control`, `py-control` |
| region inset | the region, by role | `inset-content`, `inset-header`, `inset-action`, `inset-utility`, `inset-display` |
| inter-element gap | the parent of siblings | `gap-action` (button↔button), `gap-label` (label↔input), `gap-element` (heading↔body), `gap-field` (field↔field), `gap-group` |
| region separation | the boundary | a divider, a surface change or a strong space. It starts a new spacing context. |

**Region roles.** Mark each region with `data-region`; that tells the audit its pattern:

| `data-region` | for | pattern | tight | default | spacious |
|---|---|---|---|---|---|
| `content` | body, forms, information, settings | **axis**: T = B, L = R, inline ≥ block | 16 / 24 | 24 / 32 | 32 / 40 |
| `header` | a heading attached to what follows | **directional**: L = R, top > bottom | 24 · 24 · 8 | 24 · 32 · 16 | 32 · 40 · 24 |
| `action` | footers, action bars, decisions | **axis**: the content's sides, so buttons start on the text's edge | 16 / 24 | 24 / 32 | 32 / 40 |
| `utility` | toolbars, filters, metadata | **axis** | 8 / 16 | 8 / 16 | 16 / 24 |
| `display` | empty states, presentation, centered panels | **perimeter** | 24 | 32 | 48 |

Axis values are given as block / inline. Header values are top · sides · bottom. Gaps per density: action 8 · 8
· 16, label 8 · 8 · 8, field 16 · 24 · 32, group 24 · 32 · 40, and heading↔body is the element gap (8 · 16 · 24).

**Proximity.** Distance says what belongs together, so each level is at least twice the one inside it: a label, its field
and its tip are 8 apart; the next field is 24 away; the next group of fields 32. A button that sends one field is 16 from
it. The rendered audit fails when a field's own parts are not clearly closer than the next field (`spacing.proximity`).

**Rules.**
1. **Same role, same inset.** A dialog footer, a card's action area and a sheet footer all use `inset-action`.
2. **One edge.** Every region of a surface starts and ends on the same line: a header's title, the body's text and the
   footer's first button share it. A quiet button with no edge of its own is pulled out by its padding, so its words do.
3. **Equivalent edges match.** A perimeter region has all four sides equal, and an axis region has
   top = bottom and left = right. Only a header is directional, and its asymmetry ties it to the content below.
4. **A header attaches to the content below it.** When content follows a header directly with no boundary,
   the content's top inset collapses to 0, and the header's bottom inset (16 by default) alone sets the
   heading-to-body distance. A divider or surface change between them is a boundary (`data-boundary` on the
   content region), and both insets stay. Actions attach the same way to the text or fields they act on, unless a
   divider or surface change (a card's or dialog's footer) sets them apart.
5. **A single-region surface** (a card that is only content) puts the region on the surface itself
   (`data-region="content"` with `inset-content`). A surface with several regions keeps padding 0.
6. **Ownership nests.** The shell owns structure, a region its inset, a group its gap, and a control its padding.
7. **Optical correction comes last**, inside the §9 budget, only after the structural spacing is right.

`p-card` and `p-dialog` are retired: a surface's spacing is always a region's. The rendered audit checks every
`data-region` against its pattern and density values, and checks that a shell holding regions has no padding.
Static hygiene checks that each region uses its inset utility.

## 4. Typography roles

Components use roles, not sizes. Each role is a `type-<role>` utility.

| role | size / line | weight | tracking |
|---|---|---|---|
| display | 48 / 56 | 700 | −0.025em |
| heading-1 | 40 / 48 | 700 | −0.02em |
| heading-2 | 32 / 40 | 600 | −0.015em |
| heading-3 | 24 / 32 | 600 | −0.01em |
| title | 20 / 24 | 600 | 0 |
| body-lg | 18 / 32 | 400 | 0 |
| body | 16 / 24 | 400 | 0 |
| body-sm | 14 / 24 | 400 | 0 |
| label | 14 / 24 | 500 | 0.005em |
| caption | 12 / 16 | 400 | 0.005em |
| caps (eyebrow) | 12 / 16 | 500 | 0.06em, uppercase |

How the roles apply:
- Line heights are tokens (`--line-<role>`) in rem on the 0.5rem grid (for example 3.5rem for display), never as unitless ratios that
  resolve to fractions.
- The heading roles use the brand's display font and the brand's `headingWeight` when it sets one (400 to 700).
- Prose is at most 70ch wide. Body text is never `line-height: 1`.

**Rendering**, in foundation.css:
- `-webkit-text-size-adjust: 100%`, `text-rendering: optimizeLegibility`, `font-synthesis: none` and
  `font-optical-sizing: auto`;
- `-webkit-font-smoothing: antialiased` and `-moz-osx-font-smoothing: grayscale`, as progressive enhancement;
- never `scale()` on a container of persistent text, never CSS `zoom`, and never a fractional font size.

**Metal titles.** With `typography.displayFinish: "metal"` (feather-tokens/4) the very large titles are brushed metal:
the page's own ink shaded line by line, the first colours of the brand's gradient as a band of light that follows the pointer, a
light rim above and a light side below for depth, never a dark line. It is for `type-display`, `type-display-xl`, `-l` and `-m` only; `text-metal` gives it to another title of
3rem or more. Headings, controls and running text never wear it. The darkest band keeps 3:1 on the page, forced colors draw
the words in the system's ink, and the words stay real text.

## 4a. Direction and script

Two facts, both from the language, both in `@aleeforoughi/feather-direction`. **Direction** is which way a line runs.
**Script** is what its letters need. They are separate: Hebrew runs right to left, but its letters do not join.

`<Locale locale="fa-IR">` sets both for what is inside; `localeAttributes(locale)` gives the same attributes to any
element. A passage in another language gets its own `Locale`, so English inside Persian is set as English.

**Direction.** Components name sides by the reading direction: `ps-4`, `me-2`, `text-start`, `rounded-e-dialog`, `end-4`.
A fixed side (`pl-4`, `text-left`) fails `pnpm hygiene`. Alignment, padding, menus, sheets, switches and progress turn
together. `Icon` turns the glyphs that point along the line (arrows, chevrons, reply, undo) and no others.

**Script.** One table, `src/scripts.ts`, from which `css/scripts.css` is generated.

| | Latin | Persian, Arabic, Urdu… | Hebrew |
|---|---|---|---|
| direction | left to right | right to left | right to left |
| letter spacing | the role's | **none**: the letters join, and any spacing breaks a word apart | the role's |
| caption, title | 16, 24 | 24, 32 | 16, 24 |
| body | 24 | 32 | 24 |
| heading 3, 2, 1, display | 32, 40, 48, 56 | 40, 56, 64, 80 | as Latin |
| face | the brand's | Vazirmatn, then the brand's | the brand's |

**Optical centre.** A font's own ascent and descent can hold its letters off the middle of the line. `text-lift.mjs`
measures every font Feather ships; the theme writes the offset as `--text-lift` (in em, so it grows with the text), and
`label-centred` takes it back on buttons, badges and fields without moving their icons. It moves padding from one side to the other and
never adds any, so the control keeps its height on the grid. Most fonts need none.

## 5. Emphasis: one hierarchy for text, icons and borders

A single scale runs from primary through secondary, tertiary and disabled to inverse. It applies to text, icons
and borders alike. The theme engine derives every color from the brand's own colors, and checks each against its
surface:

| token | derived from | contrast floor (vs `--card` and `--background`) |
|---|---|---|
| `--text-primary` | the brand's text | 7:1 |
| `--text-secondary` | the brand's `mutedForeground`, or the lightest mix of text into background that reaches the floor | 4.5:1 (body text stays readable) |
| `--text-tertiary` | the lightest mix reaching the floor | 4.5:1 (metadata is still text) |
| `--text-disabled` | mix of text into background at 38% | none (WCAG exempts disabled controls) |
| icons | the `--text-*` scale itself (`text-fg-*`, `currentColor`) | 3:1 minimum for meaningful icons |
| `--border-primary` | the lightest mix reaching the floor | **3:1**: the boundary that identifies a control (inputs, selects, outline buttons) |
| `--border-secondary` | mix of text into surface at 16% (today's `--border`) | none: cards, panels, popover edges |
| `--border-tertiary` | mix at 10% | none: dividers, table rows, internal sections. Never the only boundary of a control. |
| `--border-disabled` | mix at 8% | none |
| `--destructive` | the brand's `destructive`, or a default red per side (`#b42318` light, `#ff6b62` dark) | 4.5:1, also on both of its own tints: see **Status colors** below. A brand red that misses it at rest is refused. |

Further rules:
- **Utilities.** Text and icons use `text-fg-primary`, `text-fg-secondary`, `text-fg-tertiary`, `text-fg-disabled`
  and `text-fg-inverse` (icons take `currentColor`). Borders use `border-line-primary`, `border-line-secondary`,
  `border-line-tertiary` and `border-line-disabled`. Surfaces use `bg-surface-*`. `text-primary`, `bg-secondary`
  and similar keep their meaning as the brand's fills.
- The existing names stay as aliases. `--foreground` is `--text-primary`, `--muted-foreground` is
  `--text-secondary`, `--border` is `--border-secondary`, and `--input` is `--border-primary`.
- A label and its icon share one emphasis level.

**A gradient primary.** A brand may draw its primary as a gradient (`colors.primaryFill`, feather-tokens/4). Then everything
that is `bg-primary` takes it, with no work in the component or the product:

| part | utility | from | holds |
|---|---|---|---|
| a surface with words on it: a button, a badge, a ticked box | `bg-primary` | `stops` | 4.5:1 under `--primary-foreground` on every stop |
| a thin mark on the page: a progress bar, a caret, a dot | `bg-primary-ink` | `ink` | 3:1 on `--background` and `--card` |
| a logotype or one short headline | `text-primary-ink` | `ink` | 3:1 on `--background` and `--card` |
| words, links, borders and the focus ring | `text-primary`, `--ring` | `primary`, a solid | as any brand |

One light moves every fill together: `fillGlide` follows the pointer with the `ambient` glide (§14.2) and a button starts it by
itself. Hover eases the light further along with the control's own motion. Touch, reduced motion and a brand without a
gradient keep it still. Never write a gradient on a control by hand.
- No arbitrary opacity is allowed (`opacity-60`, `text-foreground/70`). The only opacities are 0 and 100 (for
  transitions) and `--opacity-disabled` (0.5), where a component cannot express disabled through color.

**Status colors** (destructive, success, warning, info) follow the same idea. Each has a strong role (a fill, or
a 3:1 border) and a muted role (`--<status>-muted`, a tint for surfaces). The destructive color stays off text
(docs/organisms.md).

A destructive button or badge is the one place `--destructive` is text: it sits on its own tint, never on an
opacity of the fill (`bg-destructive/10` is an arbitrary opacity). The engine derives both tints and checks the red
against them:

| token | derived from | contrast floor of `--destructive` on it |
|---|---|---|
| `--destructive` | the brand's `destructive`, or the reference red (`#b42318` light, `#ff6b62` dark) | 4.5:1 on `--background` and `--card` |
| `--destructive-muted` (`bg-destructive-muted`, at rest) | 12% of the red mixed into `--card` | 4.5:1, laid on `--background` and on `--card` |
| `--destructive-muted-hover` (`bg-destructive-muted-hover`) | the strongest mix from 20% down to 14% that holds the floor | 4.5:1, laid on `--background` and on `--card` |

A red that misses the floor at rest is refused. A red that holds it at rest but not at 20% hovers one step lighter
instead: rich-brand's `#B91C1C` reaches 4.49:1 at 20% on `#FAF7F2`, so it hovers at 19%. The floor is
`CONTRAST_FLOORS.destructive`; the percentages are `DESTRUCTIVE_TINTS` in `packages/tokens/src/engine.mjs`.

**AAA contrast** (composer rule 10). A plan for low vision sets `data-contrast="AAA"` on the experience's root, and
every theme ships a block for it (`AAA_FLOORS` in the engine; generated into `foundation.css` for the default theme):

- secondary and tertiary text become one level, the lightest mix of text into the background that reaches 7:1;
- the destructive red and the primary each move toward the brand's text by the smallest whole percentage that
  reaches 7:1 where they are text: on `--background` and `--card`, the red also on both of its tints, the primary
  also under its own label;
- a color that already reaches 7:1 is left alone, and every alias of a changed variable is redeclared in the block.

The a11y suite runs axe's `color-contrast-enhanced` rule on every story that renders an AAA plan.

## 6. Surfaces

The surface tokens are:
- `--surface-base` (the background);
- `--surface-subtle` (text into background at 4%);
- `--surface-raised` (the card);
- `--surface-overlay` (the popover);
- `--surface-hover` (text into the surface at 6%);
- `--surface-pressed` (10%);
- `--surface-selected` (the primary into the surface at 12%);
- `--surface-disabled` (6%);
- `--surface-inverse`.

`--scrim` dims the page behind a dialog or sheet (`bg-scrim`). A component never invents its own gray. **Depth order:** surface tone first, then a border, then overlap, and
only then a shadow.

## 7. Radius and shape: a hierarchy

A corner follows the layer, so a curve inside a curve is always tighter:

| layer | token | size |
|---|---|---|
| a small mark: a checkbox, a key cap, a badge that is not a pill | `--radius-xs` | 0.25rem (4px) |
| **primary**, a control: button, field, menu item | `--radius-control` | 0.5rem (8px) |
| **secondary**, the container of controls: card, menu, chat box | `--radius-card` | 0.75rem (12px) |
| **tertiary**, a container of containers: dialog, sheet, a card holding cards | `--radius-dialog` | 1rem (16px), the largest |

A brand's `shape` picks `sharp` (every corner 0), `soft` or `rounded` (the sizes above), or `pill` (controls full, the
rest above). `soft` and `rounded` are now the same. Nothing else exists: any other corner fails `pnpm hygiene`.

- **It is automatic.** `rounded-card` and `rounded-dialog` compute their radius from their content (`:has()`),
  so no component needs to know where it is placed. A card holding a card takes the dialog's corner, and none goes past it. The extra step lives in `--surface-extra`, a property that
  does not inherit, so a container's nesting never leaks into the surfaces inside it. The tokens are
  `--radius-xs`, `--radius-control`, `--radius-card`, `--radius-dialog` and `--radius-step`.
- **Marks that sit inside a control's curve** (a tooltip's arrow, a key cap in a tooltip) use `rounded-inset`: 4px, and
  square where the control is square.
- **Flush children match.** A child flush with its container on two sides (a clipped image, a header band) takes
  the container's corner, never a larger one.
- **The audit checks it** (`radius.nesting`). A rounded surface inside a rounded surface must be at least one step
  smaller, unless it is flush.
- **Full radius** is a shape, not a level. Avatars, status dots, pill badges, switch tracks and thumbs, and the
  `pill` shape's controls use it, and it is never a decorative default.
- `rounded-sm`, `rounded-md`, `rounded-lg` and `rounded-xl` never appear in components; the semantic tiers replace
  them.

## 8. Borders, focus and elevation

**Borders.**
- 1px solid, always inside the box.
- Hierarchy comes through the emphasis colors (§5).
- Selected, error and success states change the border's color, not its width.

**Indicators.** A selection indicator (the active tab line, a selected rail) is 2px, the weight of the focus
ring, drawn with `h-indicator` or `w-indicator`. It is never a border.

**Focus.** One clear 2px line (`--ring-width`), on one element: the outer edge of what is focused. It eases in and out over
`--focus-duration`, never changes a box, and is never colour or glow alone. Each component names the mode that suits how
it is used; `pnpm hygiene` fails on a focusable one without a mode.

| mode | for | what shows |
|---|---|---|
| `focus-field` | something you type or choose in | the line on the field's own edge, and a soft glow around it (`--focus-glow-*`) |
| `field-shell` + `focus-none` | a container drawn as a field, such as a chat box | the same, on the container, while its text is edited. A button inside it shows its own and leaves the container alone. |
| `focus-control` | something you press | the line, 2px outside, for the keyboard only |
| `focus-item` | a row in a menu or list | the line inside its edge, over a gentle highlight |
| `focus-surface` | a card or a picture | the line outside, and the glow |

`focus-within` is not used: it lights a container for anything inside it. The colour is `--ring`, `--ring-danger` (a field in
error) or `--ring-inverse` (on inverse surfaces).

**Elevation axis.**

| elevation | level 1 | level 2 | level 3 |
|---|---|---|---|
| `flat` | none (border) | none (border and surface) | `0 12px 32px rgb(0 0 0 / 0.12)` (a dialog still floats) |
| `soft` | `0 1px 2px rgb(0 0 0 / .06)` | `0 4px 12px rgb(0 0 0 / .08)` | `0 12px 32px rgb(0 0 0 / .12)` |
| `dramatic` | `0 2px 4px rgb(0 0 0 / .18)` | `0 10px 24px -6px rgb(0 0 0 / .32)` | `0 20px 40px -10px rgb(0 0 0 / .4)` |

Components use `shadow-1`, `shadow-2` and `shadow-3` only. Cards default to level 0 (a border) or level 1.

## 9. Icons and optical balance

**Slots.** An icon sits in a square slot (`--icon-slot` inside controls; 16px inline with body-sm and label
text). The slot is pixel-aligned. The glyph inside it may be calibrated.

**Optical registry.** `packages/react/src/lib/optical.ts` maps each icon that needs it to `{ scale, dx, dy }`.
- Budget: scale 0.94 to 1.06; dx and dy at most ±1px at the rendered size, applied inside the SVG as a transform
  (never a fractional CSS position).
- It starts with the asymmetric glyphs Feather uses (play and other triangles, single chevrons, carets, heavy
  filled glyphs) and grows when review finds one.
- A correction beyond the budget means the source glyph needs fixing.

**One icon family.** Lucide, outline, with one stroke width. Icons in components render through `Icon` (it sets
the slot size and applies the registry), never as a bare lucide component with its own size classes.

**Baseline before box.** Icon plus label aligns to the label's glyphs, not only to the line box. A ±1px y offset
in the registry is allowed for that.

**Exceptions.** Any other optical value lives in `packages/react/optical-exceptions.json`, with the file, the
value, the reason and the reviewer. Static hygiene accepts a 0.5 step or a ±1/±2px nudge only when it is listed
there. A repeated exception gets promoted into the system.

## 9a. Fields: label, example, tip

Every field people type in has three parts. `TextField` requires all three, so use it first.
- **Label**, above. It names the field and never disappears. A placeholder never replaces it.
- **Example**, the placeholder. A realistic answer (`you@example.com`) or a few words on what goes there, in
  `text-fg-tertiary`. Never the only place for a rule, because it goes as soon as the person types.
- **Tip**, below. One short sentence: what is accepted, or why it is asked. Always 12px and grey:
  `type-tip text-fg-tertiary`, which stays readable in every theme (§5). It stays when an error shows, and is
  connected with `aria-describedby`.

A form built from the IR gets an example and a tip for each kind of question. A caller of `FormGroup` can replace
them with `placeholder` and `tip`. Menus need a label and a tip. Checkboxes, switches and sliders have nothing to
type, so they need only a label. `pnpm hygiene` fails on a component that renders a text field without both.

**A tick box, radio or switch beside its words** goes in a `choice-row`: the mark is centred on the first line of the words,
also when they wrap or the script has taller lines. A tip for it sits 8 below its words. Plain rows in a list
sit 24 apart, so their 48px touch areas never overlap. The audit fails when the two
centres are more than 1px apart (`align.choice`), and the same for an icon beside text (`align.icon`).

## 10. Motion

**One curve**, `--ease-standard`, for every UI transition.

**A brand's own motion.** `motionTuning` changes it in one place, for every component, inside bounds that keep it smooth:

| setting | values | default |
|---|---|---|
| `speed` | 0.75 (quicker) to 1.5 (calmer), over every duration | 1 |
| `ease` | `standard`, `soft`, `crisp`, `glide`, or four numbers from 0 to 1 that are not a straight line | `standard` |
| `press` | how far a held control gives, 0.95 to 1 | 0.985 |

**Every button moves the same way.** `Button` has the shared motion built in; a button drawn any other way takes
`button-motion`. `pnpm hygiene` fails on one without it. Disabled and busy buttons do not move.

**Six durations.** The brand's `motion` axis scales them:

| primitive | `calm` (default) | `snappy` |
|---|---|---|
| micro | 100ms | 80ms |
| fast | 140ms | 100ms |
| base | 180ms | 140ms |
| medium | 240ms | 180ms |
| slow | 320ms | 240ms |
| large | 420ms | 320ms |

**Roles.** A component chooses a role, never milliseconds. The roles are rounded onto the six primitives, so the
system has six durations, not eleven. The source spec's 120, 200, 220, 280 and 360ms values each become their
nearest primitive.

| role | primitive | distance | use |
|---|---|---|---|
| `press` | micro | scale `--press-scale` | active and press feedback |
| `focus` | medium | none | the focus line and glow, easing in and out (`--focus-duration`) |
| `hover` | base | 0 to 1px (cards 2px) | surface, border, color, icon on hover |
| `state` | base | none | color and state changes, errors, success, selection, checkbox and radio marks |
| `switch` | medium | thumb travel | switch thumb and track |
| `tooltip` | base | 4px | enter. Exit uses `fast`. |
| `popover` | medium | 8px, scale 0.99→1 | menus, popovers, dropdowns, selects |
| `panel` | medium | none (clip and opacity) | accordion, collapsible |
| `dialog` | slow | 16px, scale 0.985→1 | dialog and sheet. Backdrop opacity uses the same role. |
| `toast` | medium | 8px | enter. Exit uses `base`, 4px. |
| `page` | large | 24px | route and workflow transitions |

Rules for motion:
- Each role is a `motion-<role>` utility. It sets `transition-duration` and `transition-timing-function`, and
  lists the properties to transition.
- **Distance and duration scale together:** 1 to 2px at 100 to 180ms, 4 to 8px at 180 to 240ms, 16 to 24px at
  240 to 420ms.
- **Allowed transition properties:** transform, opacity, color, background-color, border-color, outline-color,
  box-shadow and filter. Never `all`. Never width, height, margin, padding, top or left when a transform can do
  it. The one exception is the `panel` role: accordions and collapsibles animate a `clip-path` or a
  `grid-template-rows` track, never raw height.
- **Interaction grammar:**
  - rest → hover: surface or border emphasis, optional 1px lift;
  - pressed: stronger tone, scale `--press-scale`;
  - focus-visible: the ring;
  - selected: semantic surface or border color, and a moving indicator where one exists (tabs, segmented
    control);
  - disabled: no hover or press motion;
  - loading: geometry preserved.
- No bounce, overshoot or elastic motion, with one exception: a switch thumb springs with a slight overshoot
  when the brand turns `overshoot` on (micro-motion, below). Drag tracks the pointer directly. Only pickup, drop
  and settle are eased.
- **Reduced motion** is in foundation.css: under `prefers-reduced-motion: reduce`, and wherever
  `data-motion="reduced"` is set (`plan.motion`):
  - every transition and animation goes to 0.01ms and one iteration;
  - `scroll-behavior` is `auto`.

  `html { scroll-behavior: smooth }` applies only outside that. `useThemeMotion` reads the same tokens.
- Interaction never waits for motion, and focus and errors never wait at all.
- Resting positions are whole pixels.

### Micro-motion: every interactive atom, by default

Every interactive atom answers the person within one frame and never moves another box (proposal 2026-11-24
§5 A). It is built from the roles above, so a brand's `motion` axis reaches every atom; product UI never reads
the expression roles, except for the switch's overshoot below. The resting appearance is the same as without it.

| moment | what moves | how |
|---|---|---|
| press | controls (button, icon button, linked badge, checkbox, radio, switch, tab) scale 0.985 | `active:press` with `active:motion-press`: in over `micro`, released over the control's own role, so it reverses from where it is. Never on disabled, busy or popup triggers |
| press, rows | menu and select items, navigation triggers and links take the pressed surface | `active:bg-surface-pressed`; a full-width row never scales |
| hover | surface, border, text and icon colour | the control's role (`motion-hover`, `motion-state` or `motion-toggle`); links inside prose too |
| focus | the 2px ring, offset 2px | an outline, so it never changes the box; it eases in and out |
| toggle | checkbox and radio fill; the check draws on; the radio dot grows from half size; the switch thumb travels | `motion-toggle`, `motion-draw` with `data-starting-style:draw-start`; the thumb on `switch` (a spring with the brand's `--spring-bounce` when `--ease-overshoot` overshoots, else the one curve) |
| open, close | the accordion chevron turns 180° | `motion-state` |
| loading | a button keeps its size, its label fades out and a spinner fades in; `aria-busy`, still focusable, presses ignored | `Button loading`; the spinner is Tailwind's `animate-spin` (1s linear, loading only, like the 1600ms breath) |
| success | a check draws on beside the message, announced (`role="status"`) | `FieldSuccess`; the success toast's icon draws the same way |
| error | a 3px horizontal shake, once, as `aria-invalid` arrives; the message fades in and is announced (`role="alert"`) | `aria-invalid:motion-shake` on fields, selects and choice controls; `FieldError` |
| enter, leave | menus, selects, popovers, tooltips, dialogs, sheets, toasts, accordion panels | their roles above; a tooltip leaves over `fast` |

The micro-motion utilities ship in `@aleeforoughi/feather-react/styles.css`:

| utility | what it sets |
|---|---|
| `motion-toggle` | the `state` role's properties plus `scale`, over `base`, so a pressed toggle releases smoothly |
| `motion-switch-tone` | the switch role's colours only, over `medium`: the thumb, whose travel is a spring |
| `motion-draw` | `clip-path` and `opacity` over `medium`, resting at `clip-path: inset(0)` |
| `draw-start` | `clip-path: inset(0 100% 0 0)`: the mark before it draws (with `data-starting-style:` or `starting:`) |
| `motion-shake` | one 3px shake (0, −3, 3, −2, 2, 0px, on `transform`) over `slow` |

Reduced motion keeps the feedback and drops the movement: transitions end at once (above), so a press still
shows its scale, a toggle its colour, an error its colour and message, and the switch thumb moves without
travel. The shake and the draw do not play.

## 11. Layout grid

| | columns | gutter | margin | max content |
|---|---|---|---|---|
| mobile (< 640px) | 4 | 16 | 16 | 100% |
| tablet (≥ 640px) | 8 | 24 | 24 | 100% |
| desktop (≥ 1024px) | 12 | 24 | 32 | 1440px |
| large (≥ 1440px) | 12 | 24 | 48 | 1440px |

These are tokens (`--layout-margin`, `--layout-gutter`, `--layout-max`) plus a `feather-container` utility.

**Vertical rhythm:**
- label → control: 8;
- related controls: 8 to 16;
- control groups: 24;
- card sections: 24 to 32;
- major sections: 48 to 64;
- page sections: 64 to 96.

## 12. Enforcement: three gates

**Gate 1, static hygiene** (`pnpm hygiene`, every release). It scans the source of packages/react and every
`manifest-*` package, excluding stories and tests, and fails on:
- a spacing, size or inset step outside §2;
- an arbitrary value `-[...]` with px, rem, em, ms or %, unless it is listed in optical-exceptions.json. Viewport
  units (`vh`, `dvh`, `vw`) are allowed for the size caps of tall or wide containers, which the step scale cannot
  express and which never land on fractional pixels by themselves;
- `transition-all`, `transition: all`, a `duration-<number>`, or an `ease-*` other than `ease-standard`;
- `rounded-sm|md|lg|xl|2xl|3xl`;
- `border-2|4|8` or `border-[…]`;
- a `shadow-*` other than `shadow-none|1|2|3`;
- `font-thin|extralight|light|extrabold|black`;
- `opacity-<n>` other than 0, 100 or `opacity-disabled`;
- a slash-opacity on text, border or icon colors (`text-foreground/70`);
- a bare lucide icon with size classes outside `Icon`;
- the existing rules: no raw colors, `data-slot` and `data-variant` on every part, and `useThemeMotion`.

It also checks theme compliance:
- every reference theme compiles;
- every derived emphasis color meets its floor (§5) in both themes.

**Gate 2, rendered audit** (`apps/storybook/visual-audit`, CI). Every story, in both reference themes and in all
three densities, is rendered in the Playwright container and measured through computed styles and boxes:
- **Controls.** Every control-frame element is exactly 40, 48 or 56px tall, matching its density or size.
  Controls sharing a row share a height. Icon-only controls are square.
- **Targets.** Every interactive element's hit area reaches 48 × 48px.
- **Borders and focus.**
  - Border widths are 0 or 1px.
  - The focus line is 2px: 2px outside the element, or on its inner edge for fields and rows.
  - Focusing or hovering any control changes no element's box: there is no layout shift.
- **Type.**
  - `font-size` is on the scale.
  - `font-weight` is in {400, 500, 600, 700}.
  - `line-height` is a whole multiple of 8px.
- **Radius.** `border-radius` is in the theme's tier set. A flush-nested child's radius is at most its parent's.
- **Icons.** Icon boxes are 16, 24 or 32px.
- **Whole pixels.** Borders, icons and control edges sit on whole pixels at DPR 1: no fractional x, y, width or
  height.
- **Motion.**
  - `transition-property` never contains `all`.
  - Every non-zero `transition-timing-function` is the standard curve.
  - Every `transition-duration` is one of the theme's six.
  - Under emulated reduced motion, every duration is at most 0.01ms.

**Gate 3, principle review** (§13). It is a human or Opus review, recorded per release in the CHANGELOG entry.
Feather makes no model calls, so perceptual judgments stay with the reviewer, backed by the visual baselines.

Gates 1 and 2 are hard: they cannot ship red.

## 13. The principle layer (review)

The review asks one question at every scale: does this look undeniably right in context? The scales are glyph,
icon slot, control, group, component, composition, page and product. It walks the principles in this order,
which is also the order for resolving conflicts:

1. **Accessibility:** contrast, legibility, targets, visible focus, text scaling, reduced motion, and meaning
   that does not depend on color alone.
2. **Clarity and affordance:** buttons look actionable, inputs editable, disabled looks unavailable but stays
   legible, and states are recognisable without the component turning into another object.
3. **Hierarchy and emphasis:** one first thing, then a second and a third. If everything shouts, nothing is
   important.
4. **Consistency and repetition:** equal roles, equal geometry, equal emphasis and equal motion. Drift between
   pairs counts as a defect:
   - Button and Input, Input and Select, Button and IconButton;
   - Card and Panel, Dialog and Popover;
   - Menu item and Navigation item, Label and Icon, Heading and Body.
5. **Optical balance and visual weight:** equal perceived size, weight and center, inside the §9 budget.
6. **Proportion and scale:** icon to control, radius to height, heading to body, image to card, sidebar to
   viewport.
7. **Rhythm, proximity and negative space:** spacing communicates the information architecture, and whitespace
   is used deliberately.
8. **Alignment and grid:** invisible rails, baselines before box centers, and headings aligned with their
   content.
9. **Balance, contrast, Gestalt and depth:** intentional weight distribution and meaningful difference. Common
   region, similarity and continuity are deliberate. Depth comes from the least mechanism that works.
10. **Unity, variety, simplicity and shape language:** one visual universe, with controlled variation, and
    nothing that serves no purpose.

Every finding is fixed by normalizing (moving onto the system), never by redesigning.

## 13a. The centrepiece: one light, one form, one calm space

A landing page, header or empty state that carries artwork has one centrepiece. A brand chooses the form and the
colours; these rules stay (decided with the owner, 2026-12-25):

- **Light from within.** The form glows at its edges and the glow fades slowly into the background.
- **Colours melt.** Blends are wide and soft, with no visible step.
- **Forms flow.** Filled shapes on smooth paths, with a clean outline. No thin strokes.
- **Centred and symmetrical**, clear of the title and the actions.
- **Few large layers** make the depth, never many fine ones.
- **Slow, eased motion**, and none for reduced motion.
- **Empty space is deliberate.** One large form, and nothing that competes with it.

Three rules for what surrounds it:

- **Overlays are glass**: slightly see-through and blurred behind, with a clean edge. Only a sticky top bar has no
  edge; it fades out into the page. Reduced transparency and forced colors get a solid surface.
- **One filled action.** A secondary button has no fill at rest and fills on hover. Only a destructive act keeps its
  tint.
- **Inspired, never copied.** Another brand's logo or artwork is never the form.

Every overlay component wears `overlay-surface`, and `secondary` and `outline` buttons have no fill at rest. Where
these rules come from, and how a theme sets its own: [mindset.md](mindset.md).

## 14. Expression: the website layer (feather-tokens/3)

Feather 1.18 adds a layer for award-grade websites and the Living Page. It sits beside product UI, never inside
it: the expression packages (`@aleeforoughi/feather-expression`, `@aleeforoughi/feather-living`) read these
tokens; `packages/react` and the manifest bodies never do. The evidence for every value is Qooler's file 23 (award
craft), measured on 18 winners from 2025 and 2026. The engine is `packages/tokens/src/expression.mjs`; a brand
gets it by writing `"schema": "feather-tokens/3"`. A `/2` brand's theme CSS is unchanged byte for byte, and the
house defaults below live in foundation.css for it.

### 14.1 Type

- **Open fonts.** `fontFamily.display | body | mono` and `voiceFace` take a foundation family name or a font
  object: `{ family, files: [{ src, weight | [min, max], style }], fallback, preload, display, generic }`.
  - Self-hosted WOFF2 only: a relative or root-relative path, never another host.
  - `fallback` names a local face (Arial, Helvetica, Helvetica Neue, Times New Roman, Georgia or Courier New) with
    `sizeAdjust`, `ascentOverride`, `descentOverride` and `lineGapOverride`, so the swap shifts nothing.
  - Display and voice faces are `font-display: swap`; body and mono are `optional`.
  - Only display faces may be preloaded. `buildTheme().preload` lists them; `feather-brand` writes
    `brand-preload.html`.
- **The fluid display scale**, `type-display-xl | l | m | s`. Each step has a size and tracking at the 360px and
  1440px viewports and a leading, compiled to `clamp(min, a + b·vw, max)`. Tracking tightens as the type grows,
  exact at both ends. Bounds: size 1 to 14rem, tracking −0.08 to 0.02em, leading 0.72 to 1.15, and no step
  larger than the one above it.

  | step | size (rem) | tracking (em) | leading |
  |---|---|---|---|
  | xl | 3 → 9 | −0.02 → −0.05 | 0.9 |
  | l | 2.5 → 6 | −0.02 → −0.045 | 0.95 |
  | m | 2 → 4.5 | −0.015 → −0.035 | 1 |
  | s | 1.5 → 3 | −0.01 → −0.025 | 1.05 |

  Display leading is a ratio, not a 4px multiple: it is the one type exception, and only for `type-display-*`.
- **Fit.** Display type never runs past its box, never meets the copy around it and never breaks inside a word that
  would fit (`apps/showcase/e2e/fit.spec.ts` proves it on every hero, numbers, statement, case and timeline variant).
  - Each display step is capped at what fits the box it sits in: the page's content width times the share of it the
    title's column takes (`--fit-share`), less the gutters it does not span (`--fit-gap`), an equal-columns grid's
    share (`--fit-cols`) and the column's padding (`--fit-pad`); a fixed card states its width (`--fit-box`).
    foundation.css declares the shares from the spans the blocks' columns already carry (`lg:col-span-5` is 5 of the
    grid's columns), so a split hero's title sizes against its half column and a number against its cell, never the
    viewport. Nothing is measured: a size container would cost a style pass per container on every layout, which a
    loud page's load cannot afford (the mobile TBT budget). The estimates err small.
  - What must fit is `--display-measure` characters (10) at `--display-advance` em each (0.62), or the text's longest
    unbreakable run when it is longer: `--fit-chars`, which DisplayTitle and the page blocks write only then
    (`fitStyle`, `FitText` in `feather-expression`), so ordinary text renders byte for byte as before. The heading
    roles take the cap only where a text writes `--fit-chars`.
  - The step's tracking is measured for its full size, so a capped title gives some of it back:
    `--display-fit-tracking` (0.1, the tightest tracking the bounds allow, in em) of each pixel under the step's
    size. A capped title is never tracked tighter than in proportion to its new size, and never looser than 0.
  - Nothing steps under `--display-fit-floor` (1.5rem). A run that cannot fit even there is a `fit-word`: it
    hyphenates (`hyphens: auto`, in the page's `lang`) and, as a last resort, breaks anywhere. An ordinary word is
    one unbreakable piece and moves to the next line whole.
  - A number keeps its unit on its line (a no-break space) while the pair fits the measure; a longer pair joins with
    a plain space, so the unit wraps under the number (`unitSpace`).
  - A display line set under 1 hangs its glyphs out of its box by `(--display-overhang em − 1lh) / 2` at each edge
    (1.3: the reference faces measure 1.25 to 1.29). The edges where a title meets other copy reserve it: below a
    hero's eyebrow, and above whatever follows the title (a lede, a body), so the gap is kept from the glyphs, not
    only from the box.
  - The copy in a narrow cell beside a title or a figure (a number's label, a fact) breaks a word too long for its
    line rather than overflow (`overflow-wrap: anywhere` on those slots alone).
  - Every rule is keyed on a class or a slot and sets its properties on the titles alone: nothing is inherited
    through a whole block, so the page keeps its shared styles (the loud page's mobile TBT budget).
- **Features**, all on by default: `tabularNums` (`numeric`), `balanceTitles` (`--title-wrap`) and `prettyBody`
  (`text-prose`).
- **`voiceFace`**: the speaker's face in a Living Page (`font-voice`), so you can see who is speaking.
- **`contrast`**: `quiet` sets display weight 500; `bold` sets 700 and runs the default tracking 25% tighter.

### 14.2 Motion

Product UI keeps §10. The expression roles use the brand's **signature** curve:

| signature | curve |
|---|---|
| `expo-out` (default) | `(.19, 1, .22, 1)` |
| `quint-out` | `(.23, 1, .32, 1)` |
| `sine-out` | `(.39, .575, .565, 1)` |
| `scout` | `(.38, .005, .215, 1)` |
| `sheet` | `(.32, .72, 0, 1)` |
| `standard` | `(.2, 0, 0, 1)` |

A custom `{ "cubicBezier": [x1, y1, x2, y2] }` keeps x in [0, 1], and y in [−0.6, 1.6]. Outside [0, 1] it
overshoots, and needs `overshoot: true`. `overshoot` also turns on `--ease-overshoot` `(.34, 1.56, .64, 1)` for
playful roles only.

`pace` is `calm | snappy | cinematic`. Calm and snappy also set product durations (§10). Cinematic stretches only
the expression roles, and product UI runs calm.

| role | utility | calm | snappy | cinematic | distance |
|---|---|---|---|---|---|
| reveal | `motion-reveal` | 700ms | 600ms | 900ms | 32 / 24 / 48px, or a mask |
| media | `motion-media` | 800ms | 700ms | 1000ms | scale 1.03 / 1.02 / 1.04 |
| scene | `motion-scene` | 900ms | 800ms | 1200ms | full |
| stagger | `--stagger-word`, `--stagger-block` | 40 / 100ms | 30 / 80ms | 60 / 120ms | — |
| hover-out | `motion-hover-out` | 280ms | 250ms | 320ms | — |
| spring | `--spring-bounce` | 0.1 | 0.2 | 0.1 | bounce 0 to 0.25, interruptible |

**Following.** Everything that follows the pointer glides (`createGlide`): it eases out of rest and into place, never
overshoots, and moves the same at any screen refresh rate. A follower names its kind, and the theme sets the time:

| kind | for | settles in |
|---|---|---|
| `ambient` | light, depth, tilt, fields: what reacts from a distance | `--duration-scene` |
| `attached` | the cursor label, a hover preview, a magnetic control: what must stay by the pointer | `--duration-large` |

At rest it sits exactly on its target: a light under a centred pointer is centred. `pnpm hygiene` fails on a
hand-written follow (`follow-glide`). Dragging is not following: a dragged thing tracks the pointer directly (§10).

Rules:
- Every sequence ends within 1.2s (`--sequence-cap`); a stagger compresses to fit.
- **Reduced motion.** foundation.css still ends every transition at once. The expression runtime maps each role:
  reveal, media and scene become a 150ms cross-fade (`--duration-reduced`); stagger, hover-out and spring become
  nothing. A brand may only make a role quieter (`reduced: { reveal: "none" }`).
- Never scale from 0, never `transition: all`, animate only transform, opacity, filter and clip-path, and
  anything that moves longer than 5s can be paused (§14.4).

### 14.3 Axes

- **`surface`**, one idea of light per brand:
  - `flat`: shadows from the elevation axis;
  - `paper`: no shadow, 1px hairline edges (`--expression-edge`);
  - `glass`: overlays only, `--overlay-blur` 8 to 30px (`blur`, default 16) over an 85% fill;
  - `film`: one grain texture, `--grain-opacity` 0.02 to 0.08 (`grain`, default 0.04).
- **`focus`**: the ring's color, `accent` (the default for /3) or `primary`, 2px with a 2px offset
  (`focus-ring`). The accent must reach 3:1 on the background and the surface. A migrated /2 brand keeps
  `primary`.

### 14.4 Gates

Gate 1 (`pnpm hygiene`) scans the expression packages too, and fails on:
- `transition: all` or `transition-all`;
- a scale from 0 (`scale(0)`, `scale: 0`, `scale-0`);
- a canvas whose device pixel ratio is not capped (`devicePixelRatio` read without `Math.min`);
- `requestAnimationFrame` anywhere but the one clock (`src/core/clock.ts`);
- an expression component without a reduced-motion path;
- a `focus:` style without `focus-visible`;
- `loading="lazy"` on a media frame marked as the LCP element.

CI adds Lighthouse mobile budgets on the showcase (LCP ≤ 2.5s, CLS ≤ 0.1, TBT < 200ms), axe on every story, and
a Playwright performance trace.

### 14.5 Range (feather-tokens/4)

`/4` is `/3` plus the range layer. The engine is `packages/tokens/src/range.mjs`; a brand gets it by writing
`"schema": "feather-tokens/4"`. A `/3` brand's theme CSS is unchanged byte for byte, and a `/4` theme is the same
theme plus exactly the variables below (the golden files in `packages/tokens/test/golden/` prove both). A `/3` file
moves to `/4` only on request: `feather-brand --migrate --to 4` sets the schema, and refuses, leaving the file as it
was, when the result would not theme. A plain `--migrate` still stops at `/3`, and a migration never goes down.

- **`loudness`**, 0 to 3, default 1: how loud the brand's website patterns may get (proposal 2026-11-24 §3.3).

  | | 0 quiet | 1 composed | 2 expressive | 3 spectacle |
  |---|---|---|---|---|
  | motion | micro-motion only | reveals | kinetic type, parallax, pinned scenes | full choreography |
  | example | a form, a docs page | a company site | an agency site | a launch, a world |

  The theme writes `--loudness` on the root, and `buildTheme().summary.loudness`. A block's `data-loudness` overrides
  it, and the device tier caps it. The finish is the same at every level. A `/2` or `/3` brand reads 1 (foundation.css).
- **Colour blocks**, `block-1` to `block-4` (`bg-block-1`, `text-block-1-ink`…), each a surface and its ink. By
  default they come from the palette:

  | block | surface | ink |
  |---|---|---|
  | 1 | the primary | `primaryText`, if it reads |
  | 2 | the accent, when it is not the primary; else the inverse surface | the most legible; the background |
  | 3 | the accent tint (the `--accent` mix, 18% into the background) | the text |
  | 4 | the inverse surface, when block 2 is the accent; else the muted ground (8%) | the background; the text |

  Every ink reaches 4.5:1 on its surface. A derived ink that does not, and an ink the table leaves open, is the most
  legible of the text, the background, black and white. A brand may write its own: `colors.blocks: [{ surface, ink }]`, up to four, which
  replace blocks 1, 2… in order. Leave out `ink` and the engine picks one that reads. An ink the brand wrote under
  4.5:1 is refused, never changed. A `/2` or `/3` brand gets role pairs that already meet their floors: primary on its
  foreground, the inverse surface, the accent tint under text, muted under text.
- **The media scrim** (`bg-media-scrim`) and **the ink on media** (`text-ink-on-media`): the overlay under text on
  photographs and film, and the text on it. The scrim is the inverse surface (or `colors.mediaScrim`) at 60%. The
  engine raises it in steps of 2%, up to 90%, until the ink reaches 4.5:1 over both a white and a black frame. The
  ink is the brand's background, or black or white, or `colors.inkOnMedia`. If no opacity up to 90% carries the ink,
  the brand is refused. `bg-scrim` stays the dialog scrim of §6 (`--scrim`), which product UI owns.
- **Layers**, one z-index scale for every brand (house constants, `z-layer-*`):

  | layer | base | raised | sticky | overlay | modal | toast | cursor |
  |---|---|---|---|---|---|---|---|
  | `--layer-*` | 0 | 10 | 20 | 40 | 50 | 60 | 70 |

- **Opacity roles**, house constants: `opacity-dim` 0.6, `opacity-muted` 0.72, `opacity-disabled` 0.5.
- **`personality`**: one word for pace and signature together. Anything the brand sets explicitly wins, and the
  summary records it. It sits at the top level beside `pace`, so `motion` stays the product durations axis.

  | personality | pace | signature |
  |---|---|---|
  | `calm` | calm | `expo-out` |
  | `precise` | snappy | `standard` |
  | `playful` | snappy | `quint-out`, with `overshoot` |
  | `cinematic` | cinematic | `expo-out` |

The reference brands are `/4`: `studio` (loudness 2, cinematic, its own `scout` signature), `portrait` (1, calm)
and `seed` (2, playful). The schema is `packages/tokens/schema/feather-tokens-4.json`.
