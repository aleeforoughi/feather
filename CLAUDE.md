# Feather

## Less is more

**Non-negotiable on every branch.** Use the shortest safe path to the person's goal. Adapt complexity to the task and the person's preferences. Allow one emphasized primary action at a time, with an enabled neutral version for every other primary. All screens, layouts, components and atoms inherit Feather's adjustable rem tokens, 0.5rem grid and 100% root default. No fixed pixel dimensions or local UI overrides. Use the same card curve across siblings and the same minimum radius for badges, choice controls, slider handles and progress. [Read the semantic rules](docs/interaction-rules.md) before making UI changes.


## Mandatory UI workflow

**Non-negotiable for every agent and product.** Feather code and Storybook are the source of truth.
No Figma file, design export or Figma integration is required. Never hard-code a component or a theme in an app.

Add missing atoms, reusable controls and shared capabilities in neutral Feather first. Publish the neutral Storybook story, export and tests. Apply brand tokens and build the product's shared masters on its theme branch. Apps import the reviewed masters and generated tokens. Never copy a control or override its appearance in a screen.

## Design for the product

**Every agent must start with the product's goals and the needs of its users.** Use Feather's atoms, semantic tokens and features to compose molecules, organisms and layouts that fit those goals and user personas. Feather's own compositions are optional examples. Never recommend that another product stick to them.

**One product, one shared pattern per purpose.** The product's design system branch owns, documents and tests its reusable compositions as themed Storybook masters. Reuse each master across all pages and services. Different products or genuinely different purposes may need different compositions. Screen size, language and user preferences use the same master's supported variants.

Regular corners start at 0.25rem. Buttons and inputs use 0.5rem. Size each surrounding corner from the inside out by adding the equal edge gap, including the border, to the child radius. Follow [AGENTS.md](AGENTS.md) and the
[delivery contract](docs/ui-delivery.md) before changing UI.

Give every delegated agent the same composition rule and links to the product masters. For adaptive interfaces, map real service goals to `Task` entries, use `feather_sdk.spectrum.analyze` for optional feature suggestions and review them in Storybook.

Feather is becoming the first liquid design system: semantics in, the right experience out. Read
`docs/PLAN.md` before planning work. It holds the mission, the principles (section 3), the architecture,
the Experience IR, the composer rules and the milestones L0–L7. The owner decided the open questions in its
section 12.

## Layout

- `packages/tokens` (`@aleeforoughi/feather-tokens`): token schema `feather-tokens/3` (its expression layer is in `src/expression.mjs`), plus `feather-tokens/2` and `qooe-tokens/1`
  migration. Also the theme engine (`src/engine.mjs`, browser-safe, no dependencies), the `feather-brand` CLI,
  `css/foundation.css` (semantic tokens and their Tailwind mapping), the reference themes and the fonts.
- `packages/react` (`@aleeforoughi/feather-react`): components in `src/components/ui` (stories and tests next
  to them), the `src/index.ts` entry, `styles.css`, and `foundation.json` (generated). Atoms, molecules and
  organisms; an organism renders one IR node and follows the contract in `docs/organisms.md`.
- `packages/intent` (`@aleeforoughi/feather-intent`): the Experience IR `feather.ir/0`. `src/spec.ts` is the
  single table of node types; `validate.ts` and `reply.ts` read it; `scripts/generate.ts` writes
  `schema/feather.ir-0.json` and `docs/ir/nodes.md` from it (run `pnpm --filter @aleeforoughi/feather-intent
  generate` after changing it). `src/types.ts` mirrors it by hand. No dependencies.
- `conformance/ir`: valid and invalid IR fixtures; every invalid one lists exactly the issues it must produce.
- `packages/context` (`@aleeforoughi/feather-context`): the render context types (persona, capability, device,
  brand). Types only.
- `packages/direction` (`@aleeforoughi/feather-direction`): reading direction and script. `src/scripts.ts` is the one
  table; run its `generate` script after changing it. `Locale` in `packages/react` applies it.
- `packages/liquid` (`@aleeforoughi/feather-liquid`): the composer, `compose(experience, context) → LayoutPlan`.
  Imports only intent and context. Its rules are in `src/rules.ts`, documented in `docs/composer.md`, and proven in
  `test/rules.test.ts` (every rule), `test/invariants.test.ts` (what must always hold) and `test/plans/`
  (snapshots of every fixture in every reference context; update them with `-u` and review the diff).
- `packages/manifest-web` (`@aleeforoughi/feather-manifest-web`): renders a plan on the web (`FeatherExperience`,
  `PlanView`), following the contract in `docs/composer.md`. Its stories are the "Experiences" in Storybook.
- `packages/dialog` (`@aleeforoughi/feather-dialog`): the turn-based engine text and voice share (no I/O, no DOM,
  no clock). `packages/manifest-text` (the `feather-text` CLI), `packages/manifest-voice` (any speech engine) and
  `packages/manifest-switch` (scanning and dwell over manifest-web) are the other bodies. Their contract is
  `docs/manifestations.md`.
- `conformance/manifest`: the cross-body suite. Every fixture and act through all four bodies; same reply, and a
  deliberate act for anything irreversible. Written independently of the bodies; a body bug fails it, never a
  driver workaround.
- `packages/python` (`feather-sdk`, import `feather_sdk`): the caller API for Python, no dependencies. Its validators
  must match the TypeScript ones case for case: `conformance/parity` is written from TypeScript by
  `packages/intent/scripts/parity.ts`, and `_spec.json`/`nodes.py` by the intent `generate` script. Never edit those
  by hand. Its version (`feather_sdk/_version.py`) moves with the others.
- `packages/embed` (`@aleeforoughi/feather-embed`): Feather in any page with one import, `mount(el, experience,
  options)`. Its CSS is scoped to `.feather-root` at build time; it must never change the host page (its e2e proves it
  on Godpip's stylesheet). The wheel ships it (`pnpm build:wheel`). Callers start at `docs/callers.md`;
  `examples/python-caller` is the reference caller.
- `packages/documents`: document templates and the render kit. Private.
- `apps/storybook`: Storybook config, the axe suite (`vitest.config.ts`) and the visual suite (`visual/`).
- `apps/showcase`: consumes the built packages like an outside product.
- `apps/playground`: one IR in four contexts, with the plan and trace; end-to-end tests run with `pnpm test:playground`.
- `scripts/feather-hygiene.mjs`: the release gate. `legacy/branch-tools`: QOOE's copy-a-branch tools, not run.

## Rules

- The Craxive Mindset (`docs/mindset.md`) is the core of every theme. Change it in
  `packages/tokens/mindset/craxive-mindset.json`, then run `pnpm --filter @aleeforoughi/feather-tokens mindset`.
- Every visual value comes from `docs/visual-system.md`: spacing steps, density utilities (`h-control`, `p-card`…),
  `type-*` roles, `text-fg-*`/`border-line-*`/`bg-surface-*` emphasis, radius tiers, `shadow-1|2|3`, 1px borders,
  `motion-*` roles, `Icon` for glyphs, 48px hit areas. Everything is on the 0.5rem grid (even steps only), rounded corners start at
  4px and controls stay at 8px. Fit containers around the actual inset. Use start and end and name each focus mode. An arbitrary value needs an entry in
  `packages/react/optical-exceptions.json`. `pnpm hygiene` and the rendered audit (`pnpm test:audit`, in CI)
  enforce it. Normalize, never redesign.
- Components read semantic tokens only, never raw colors. Every visible part has a `data-slot`, and every
  variant or state a `data-variant`. Motion comes from `useThemeMotion`. Use relative imports in
  `packages/react/src`, never `@/`.
- A brand changes Feather only through tokens. What earns a component its place is in `FEATHER.md`.
- No model calls inside Feather. No persona storage or logging. No Godpip or QOOE imports.
- One version for all packages. Every release adds a `CHANGELOG.md` entry and passes `pnpm hygiene`.
- Before pushing, run: `pnpm lint && pnpm build && pnpm typecheck && pnpm test && pnpm hygiene`. After
  changing components or stories, also run `pnpm manifest` and commit `foundation.json`.
- Visual baselines come from CI's Playwright container (the *Record visual baselines* workflow). Never record
  them locally. After adding stories, push `apps/storybook/visual/RECORD` containing `missing`; the workflow adds
  baselines for new stories only and commits them. A local Chromium differs, so set `CHROMIUM_PATH` and `SNAPSHOT_DIR` to compare two builds
  locally instead.
- Accessibility debt from 1.7.0 is listed in `apps/storybook/.storybook/a11y-known.json`. Only remove
  entries; never add one to get a build green.
- Pinned dependencies (overrides in `pnpm-workspace.yaml`) hold 1.7.0's versions. A release must be a day
  old before it can be installed.

## Team (docs/PLAN.md section 11)

Opus does the IR schema, composer rules, accessibility rules and final review. Sonnet subagents do organisms,
manifestations, the playground and tests. Haiku subagents do stories, fixtures, hygiene runs and visual diffs.
The builder never reviews its own work. Every delegated task names its files and its exit test.
