# Feather UI rules

## Less is more

**Spacing between atoms is mandatory.** Keep a positive gap between separate atoms, buttons and inputs. Use `data-feather-atom-gap` on a flex or grid group. The choices are `tight`, `regular`, `relaxed` and `wide`, respectively half, one, one and a half and two grid units. At the default scale these equal 0.25rem, 0.5rem, 0.75rem and 1rem. Never use a zero gap or a negative margin to join controls. Wrap or reflow when space is limited. Keep hit areas and card insets intact.

**Choose gaps by proximity and visual balance.** Use the smallest gap within a task, a larger gap between related groups and the largest gap at a change of subject. Align peer groups and balance the outer insets. Remove empty space by reflowing items before adding a larger gap. Use [Feather spacing roles](docs/interaction-rules.md#proximity-and-balance) and verify narrow, wide and zoomed layouts.

**Non-negotiable on every branch.** Use the shortest safe path to the person's goal. Adapt complexity to the task and the person's preferences. Allow one emphasized primary action at a time, with an enabled neutral version for every other primary. All screens, layouts, components and atoms inherit Feather's adjustable rem tokens, 0.5rem grid and 100% root default. No fixed pixel dimensions or local UI overrides. Use the same card curve across siblings and the same minimum radius for badges, choice controls, slider handles and progress. [Read the semantic rules](docs/interaction-rules.md) before making UI changes.


**Non-negotiable for every agent and product.** Feather code and Storybook are the source of truth.
No Figma file, design export or Figma integration is required. Never hard-code a component or a theme in an app.

These rules apply to every agent, every product, and every theme. Read this file and the README before changing any UI.

## Design for the product

**Every agent must start with the product's goals and the needs of its users.** Use Feather's atoms, semantic tokens and features to compose molecules, organisms and layouts that fit those goals and user personas. Feather's own compositions are optional examples. Never recommend that another product stick to them.

**One product, one shared pattern per purpose.** The product's design system branch owns, documents and tests its reusable compositions as themed Storybook masters. Reuse each master across all pages and services. Different products or genuinely different purposes may need different compositions. Screen size, language and user preferences use the same master's supported variants.

## Required handoff for every change

Read the [adoption guide](docs/adoption.md) and the target branch instructions. Use the [starter prompts](docs/agent-prompts.md) for a focused brief. Record the goal, the shortest safe path, protected decisions, affected consumers, existing Storybook master and missing capabilities before editing. Give any delegated agent the same requirements.

For interaction changes, read the [gesture guide contract](docs/interaction-rules.md#gesture-guides). Use the shared observer and semantic roles. Never introduce another cursor, a recurring scroll prompt, an app-local animation, or a hover-only way to finish a task. Test guidance with mouse, keyboard, touch, reduced motion and after navigation.

Before handoff, publish the story and its supported states with the shared source. Follow the [verification checklist](docs/adoption.md#verify-the-release). Report neutral and themed revisions, consumer pins, regeneration commands, the stories reviewed, tests run, known failures and unverified devices. Separate branch publication from package release and staging verification. Never approve changed snapshots solely to clear CI.

## Before changing a screen

1. **Find the master for this purpose.** Read the product's branch instructions and Storybook first. If the pattern exists, import it. If it needs a new state, extend it for every consumer. For a new purpose, compose and document a shared master on the product branch before using it in the app. Add any missing atom, reusable control or shared capability in neutral Feather first, with accessible semantics, interaction states, tests, a public export and a Storybook story. Keep product logic, copy, data and permissions in the app.
2. **All appearance comes through tokens.** Define neutral defaults, then map semantic roles in the product theme. A brand may change tokens, density, direction, contrast, motion and preferences. Keep neutral behavior intact when composing product masters. No app-local copies, visual literals, ad hoc CSS fixes, or edits to generated CSS. A runtime measurement such as playhead time is data.
3. **Keep corners balanced.** At each corner the two adjacent gaps must be equal. Regular corners start at 0.25rem. Buttons and inputs use 0.5rem. Size each surrounding corner from the inside out by adding the equal edge gap, including the border, to the child radius. Verify all four corners, both reading directions, compact and spacious layouts and keyboard focus.
4. **Qooe inherits Feather.** Merge neutral component work into the Qooe theme branch. Maintain shared Qooe masters and both light and dark mappings there. Regenerate the distributed theme and update consumers from the same revision. Qooe Chat is the shared application template. Storybook and the Feather source are the component authority.
5. **Enforce the handoff.** Run type checks, component and token tests, Storybook build and visual checks. Confirm consumers are using the new artifacts. Report any gap. Never ship a one-off substitute while waiting for a component.

Pass the [UI delivery contract](docs/ui-delivery.md) and the product's Storybook references to any agent you delegate to. For Storybook access through MCP, read **Foundations → Introduction** and **Foundations → Adaptive experiences**.

Before designing an adaptive experience, map real services and user goals to `Task` entries and reviewed masters. Run `feather_sdk.spectrum.analyze` and review its starting layouts in Storybook. These suggestions rank available optional features. The product owns the composition. Block missing masters and keep every mandatory step outside personalizable slots. See [interaction rules](docs/interaction-rules.md).

## Qooe branch

Treat Qooe as one product. This branch owns Qooe's shared molecules, organisms, layouts and both theme mappings. Before adding a pattern, search Storybook across all Qooe pages and services. Echo and Cut, for example, must use the same Qooe trim master for selecting a time range. Extend that shared master when another state is needed. Keep app code free of one-off components and styling. Every agent must follow [Qooe delivery](docs/qooe-delivery.md).

### Required for every theme and branch

[Accessibility and adaptive layout](docs/interaction-rules.md#non-negotiable-accessibility-and-layout-rules) are release requirements for every Feather consumer. Check screen-reader and keyboard operation, contrast, readable type, safe equal insets, balanced responsive space, continuous resizing and reduced motion. Build in Storybook from semantic roles. Fix failures in the shared component or product theme.


## Required light and dark mode behavior

Pair each surface with its foreground from the active Feather palette. In light mode, dark panels, floating layers, guides, navigation and blurred backdrops become light. White labels and icons become dark. Reverse those roles in dark mode. Follow the user's selected mode, with the system preference as the default. Never force a dark class on a feature or invert the pixels of photos, video or art. Use the shared glass surface, ink, tint and veil roles and currentColor for icons. Keep the browser chrome, forms and shadow roots in sync.

Check the rendered result in both modes, including live switches with dialogs open. Require WCAG AA contrast of 4.5 to 1 for body text, 3 to 1 for large text and meaningful graphics, controls and focus indicators. Measure translucent surfaces over both bright and dark content. Support forced colors, increased contrast, reduced transparency and reduced motion. Apply this rule to every derived theme and review it in Storybook.
