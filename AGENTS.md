# Feather UI rules

**Non-negotiable for every agent and product.** Feather code and Storybook are the source of truth.
No Figma file, design export or Figma integration is required. Never hard-code a component or a theme in an app.

These rules apply to every agent, every product, and every theme. Read this file and the README before changing any UI.

1. **Feather owns every reusable component.** Search the React exports and Storybook first. Compose existing components. When a component or variant is missing, implement it here in neutral Feather with accessible semantics, interaction states, tests, a public export, and a Storybook story. Do this before integrating it in a product. Keep product logic, copy, data, and permissions in the product.
2. **All appearance comes through tokens.** Define neutral defaults, then map semantic roles in the product theme. A brand may change tokens, density, direction, contrast, motion and preferences. A brand must not fork component implementations. No product-local copies, visual literals, ad hoc CSS fixes, or edits to generated CSS. A runtime measurement such as playhead time is data.
3. **Keep corners balanced.** At each corner the two adjacent gaps must be equal. Rounded corners have a 4px minimum. Buttons and inputs always use 8px. Size each surrounding corner from the inside out by adding the equal edge gap, including the border, to the child radius. Verify all four corners, both reading directions, compact and spacious layouts and keyboard focus.
4. **Qooe inherits Feather.** Merge neutral component work into the Qooe theme branch, then change the Qooe light and dark tokens there. Regenerate the distributed theme and update consumers from the same revision. Qooe Chat is the shared application template. Storybook and the Feather source are the component authority.
5. **Enforce the handoff.** Run type checks, component and token tests, Storybook build and visual checks. Confirm consumers are using the new artifacts. Report any gap. Never ship a one-off substitute while waiting for a component.

See [the UI delivery contract](docs/ui-delivery.md) for the checks and ownership boundaries.

## Qooe branch

This branch is the Qooe theme source. Bring component behavior and geometry forward from neutral Feather before mapping both Qooe themes. Keep the theme independent of any product. Every app, including Qooe Cut, uses the same component contracts. No local styling exceptions. See [Qooe delivery](docs/qooe-delivery.md).
