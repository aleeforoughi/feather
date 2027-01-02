# Component delivery contract

## Less is more

**Non-negotiable on every branch.** Use the shortest safe path to the person's goal. Adapt complexity to the task and the person's preferences. Allow one emphasized primary action at a time, with an enabled neutral version for every other primary. All screens, layouts, components and atoms inherit Feather's adjustable rem tokens, 0.5rem grid and 100% root default. No fixed pixel dimensions or local UI overrides. Use the same card curve across siblings and the same minimum radius for badges, choice controls, slider handles and progress. [Read the semantic rules](interaction-rules.md) before making UI changes.


**Non-negotiable for every agent and product.** Feather code and Storybook are the source of truth.
No Figma file, design export or Figma integration is required. Never hard-code a component or a theme in an app.

## From a user goal to a shared pattern

1. Identify what the person wants to achieve, the expected level of help, and which steps are required. Start with the product's real workflows and user personas.
2. Search the product's Storybook by purpose across all pages and services. Reuse the existing master, including its responsive and accessible variants. If the purpose is different, explain the difference before adding a master.
3. Compose the best fitting molecules, organisms and layouts from Feather atoms, semantic tokens and features. The neutral catalog offers examples. Never direct another product to follow its compositions. Use an example only when it serves the product's own needs.
4. For adaptive interfaces, map optional features to approved masters and service goals to `Task` entries. Run `feather_sdk.spectrum.analyze(tasks, masters)`. Review the order with users in Storybook. Keep required steps, costs, permissions and confirmations outside personalization.
5. Document the shared master on the product theme branch. Include its purpose, inputs, states, variants, accessibility behavior, semantic roles and example journeys. Publish and test it before integrating it anywhere.

A music editor and a booking app may use the same buttons and different layouts. Within the music editor, choosing a clip on a phone and choosing a clip on a desktop share one trim master. Showing extra timing controls for an experienced editor is a variant of that master.

## Ownership

| Owner | What changes here | Review evidence |
| --- | --- | --- |
| Feather core | Reusable behavior, accessibility, neutral styles and semantic slots | Exported component, unit tests and Storybook states |
| Product theme branch | Token mappings, density, motion and the product's reusable molecules, organisms and layouts | One exported Storybook master per purpose, tested variants, generated themes and contrast checks |
| Product application | Task flow, data, copy, callbacks and permissions | Imports from the shared themed library, generated theme check and journey test |

The order in this table is mandatory. Start from current Feather, review the neutral change, merge it forward into the product theme, generate assets, then consume the same revision everywhere. Apply fixes upstream and regenerate. Avoid editing compiled files or copying a component to patch one app.

## Review before merging

- Verify the same purpose uses one shared themed master across all pages and services. Record any distinct purpose and the user need it serves.
- Find each new visual control in Storybook. If missing, add it and document the keyboard, touch, focus, disabled, loading and failure states where relevant.
- Theme through semantic variables. Use shared spacing, color, type, surface, shape and motion roles. Keep media offsets, clipping and measurements as runtime data.
- Check each corner of each nested surface. Top equals start at the top start corner, top equals end at top end, bottom equals start at bottom start, and bottom equals end at bottom end. Regular corners start at 0.25rem. Buttons and inputs use 0.5rem. Size each surrounding corner from the inside out by adding the equal edge gap, including the border, to the child radius. Add the border to the padding before computing the surrounding curve. Repeat at every level.
- Check neutral, product light and dark, narrow and wide layouts, right-to-left, reduced motion and keyboard operation. Keep tap targets reachable.
- Record the Feather revision and the generated theme revision with each product release. Reject a change when its master or token mapping is missing.

## Local checks

Use the package manager pinned in package.json. Run the following from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --filter @aleeforoughi/feather-tokens test
pnpm --filter @aleeforoughi/feather-react... build
pnpm --filter @aleeforoughi/feather-react typecheck
pnpm --filter @aleeforoughi/feather-react test
pnpm build-storybook
pnpm test:audit
```
