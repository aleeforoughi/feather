# Feather

## Start here

For a first integration, follow the [product adoption guide](docs/adoption.md). For an existing product, find its themed master in Storybook and check the [interaction rules](docs/interaction-rules.md) before editing. Agents must also read [AGENTS.md](AGENTS.md). Use the [copyable task prompts](docs/agent-prompts.md) to brief an agent on adoption, component work, audits, theming, personalization or accessibility.

Open Storybook with `pnpm storybook` after [setting up the repository](docs/adoption.md#run-the-catalog). Start at **Foundations → Accessible reflow** to test resizing and input methods. For the one-time swipe and scroll cues, see [gesture guides](docs/interaction-rules.md#gesture-guides). The [verification checklist](docs/adoption.md#verify-the-release) covers the shared package, product theme and consumer.

## Less is more

**Spacing between atoms is mandatory.** Keep a positive gap between separate atoms, buttons and inputs. Use `data-feather-atom-gap` on a flex or grid group. The choices are `tight`, `regular`, `relaxed` and `wide`, respectively half, one, one and a half and two grid units. At the default scale these equal 0.25rem, 0.5rem, 0.75rem and 1rem. Never use a zero gap or a negative margin to join controls. Wrap or reflow when space is limited. Keep hit areas and card insets intact.

**Choose gaps by proximity and visual balance.** Use the smallest gap within a task, a larger gap between related groups and the largest gap at a change of subject. Align peer groups and balance the outer insets. Remove empty space by reflowing items before adding a larger gap. Use [Feather spacing roles](docs/interaction-rules.md#proximity-and-balance) and verify narrow, wide and zoomed layouts.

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

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="packages/tokens/brand/feather-logo-on-dark.svg">
  <img src="packages/tokens/brand/feather-logo.svg" alt="Feather" height="48">
</picture>

**Feather is a design system that products install as packages and reshape with one brand file.** It renders the next
necessary human interaction, shaped to this person, on this device, and the websites around it, from the same tokens:
change the brand and everything restyles, with accessibility and reduced-motion paths built in.

Before designing an adaptive layout, map the service goals and available features to reviewed masters. Use `feather_sdk.spectrum.analyze` to suggest an order for optional features, then review the result in Storybook. See [the product workflow](docs/ui-delivery.md).

## Three ways in

| You are building | Start here |
|---|---|
| **Product UI**: an app, a dashboard, a tool | `@aleeforoughi/feather-react` and `@aleeforoughi/feather-tokens`: themed atoms, optional compositions and accessible interactions on Base UI and Tailwind CSS v4 |
| **A website**: a studio, a portfolio, a launch | `@aleeforoughi/feather-page`: one `feather.page/1` JSON document and a brand file give a complete, themeable site, with the [Living Page](docs/living.md) layered on |
| **A caller**: a service that decides what a person must do | The [Experience IR](docs/ir/README.md) and `feather-sdk` for Python, or `@aleeforoughi/feather-embed` for any page: send meaning, get the person's checked reply |

```bash
npm install @aleeforoughi/feather-react @aleeforoughi/feather-tokens   # after pointing @aleeforoughi at GitHub Packages
npx feather-brand                                                      # brand/tokens.json -> a theme
```

## Read next

| | |
|---|---|
| [Getting started](docs/getting-started.md) | Install, theme, a first page, a first product screen, a Python caller |
| [The package map](docs/packages.md) | Every package, its entry points, who depends on whom |
| [Theming](docs/theming.md) | The brand file from primitives to component tokens, loudness, and what the engine refuses |
| [Patterns built](docs/patterns.md) | The award patterns Feather has, by release, and what is planned |
| [The Craxive Mindset](docs/mindset.md) | The design core every theme inherits: dials, limits and what each dial sets |
| [The visual system](docs/visual-system.md) | Every value, with its reason, and the gates that enforce it |
| [Changelog](CHANGELOG.md) | Release by release |
| Storybook (`pnpm storybook`) | Every component in the available reference themes, the Foundations pages, and a theme builder |

## What it holds

- **Static foundation:** themeable React components, a token-driven theme engine (`feather-tokens/4`), and the gates that
  keep them clean.
- **The liquid core:** the [Experience IR](docs/ir/README.md), [ten organisms](docs/organisms.md) that each render one node,
  and [`compose(experience, context)`](docs/composer.md), which turns an experience and who it is for into a layout plan by
  named rules with a trace.
- **More than one body:** the same experience as [web, switch scanning, voice and plain text](docs/manifestations.md); a
  conformance suite proves every act reaches the same reply in all four.
- **The website layer:** [primitives for award-grade sites](docs/expression.md) (type, media, scroll, routes, scenes), the
  [Living Page](docs/living.md), and [pages from a schema](docs/page.md).
- **Callers:** a Python SDK and a one-import browser bundle ([callers](docs/callers.md)).

Feather never calls a model, stores a person, or imports a product. What earns a component its place, and how it is
versioned, is in [`FEATHER.md`](FEATHER.md).

## Develop

Node 24 (22.22.2 or later works) and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm storybook             # every component; switch the reference themes in the toolbar
pnpm build                 # build the packages
pnpm lint && pnpm typecheck && pnpm test
pnpm hygiene               # the release gate
pnpm manifest              # rebuild Storybook and regenerate packages/react/foundation.json
pnpm test:a11y             # axe on every story (FEATHER_THEME=feather|feather-dark|paper-sharp|void-pill)
pnpm test:visual           # every story in all four reference themes against visual/__screenshots__
pnpm --filter @feather-apps/playground dev   # the playground
node packages/manifest-text/dist/cli.js conformance/ir/valid/ad-campaign-launch.json   # an experience in the terminal
pnpm test:playground       # build the playground and run its end-to-end tests (CHROMIUM_PATH to reuse a browser)
pnpm test:python           # the Python SDK, including parity with the TypeScript validators
pnpm test:embed            # the embed inside a foreign page (Godpip's own stylesheet)
pnpm build:wheel           # the feather-sdk wheel, with the browser bundle inside
pnpm test:caller           # the Python reference caller, end to end (feather-sdk importable by python3)
```

The visual baselines are recorded in CI's Playwright container (the *Record visual baselines* workflow), so a
local run only matches pixel for pixel inside `mcr.microsoft.com/playwright:v1.63.0-noble`.

### Gates

Run the CI gates for each change. These include lint, types, unit tests, package and Storybook builds, hygiene, axe across the reference matrix, rendered audits, visual regression and playground end-to-end tests. What earns a
component its place, and how it is versioned, is in [`FEATHER.md`](FEATHER.md).

### Release

All packages share one version. To release, bump it in every `package.json`, add the `CHANGELOG.md` entry,
run `pnpm manifest`, and merge to `main`. The *Publish* workflow sees a version with no `v<version>` tag, checks
every gate again, publishes to GitHub Packages, then creates the tag and a GitHub release from the changelog
entry. A push to `main` with an unchanged version publishes nothing.

## History

Feather was built inside QOOE (`qooe-core/qooe/feather`) from 1.0.0 to 1.7.0, 2026-10-01 to 2026-10-03. The
first commit here imports that release unchanged; `git log --follow` traces every file back to it. The QOOE
handoff and its file manifest are in [`docs/history`](docs/history).

Proprietary; see [`LICENSE`](LICENSE).

## Qooe design system

The `qooe` branch owns the shared Qooe molecules, organisms and layouts composed from Feather atoms, tokens and features. It maps both themes, documents each master in Storybook and supplies one pattern per purpose to all Qooe pages and services. Read the [Qooe delivery contract](docs/qooe-delivery.md) before changing a theme or consuming it in an app.

[Adaptive experiences](packages/python/README.md#adaptive-interfaces) use the server-side Spectrum module and the product's own templates. The Storybook guide is under Foundations. Keep workflow and access checks independent.

### Required for every theme and branch

[Accessibility and adaptive layout](docs/interaction-rules.md#non-negotiable-accessibility-and-layout-rules) are release requirements for every Feather consumer. Check screen-reader and keyboard operation, contrast, readable type, safe equal insets, balanced responsive space, continuous resizing and reduced motion. Build in Storybook from semantic roles. Fix failures in the shared component or product theme.


## Required light and dark mode behavior

Pair each surface with its foreground from the active Feather palette. In light mode, dark panels, floating layers, guides, navigation and blurred backdrops become light. White labels and icons become dark. Reverse those roles in dark mode. Follow the user's selected mode, with the system preference as the default. Never force a dark class on a feature or invert the pixels of photos, video or art. Use the shared glass surface, ink, tint and veil roles and currentColor for icons. Keep the browser chrome, forms and shadow roots in sync.

Check the rendered result in both modes, including live switches with dialogs open. Require WCAG AA contrast of 4.5 to 1 for body text, 3 to 1 for large text and meaningful graphics, controls and focus indicators. Measure translucent surfaces over both bright and dark content. Support forced colors, increased contrast, reduced transparency and reduced motion. Apply this rule to every derived theme and review it in Storybook.
