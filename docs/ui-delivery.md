# Component delivery contract

## Less is more

**Non-negotiable on every branch.** Use the shortest safe path to the person's goal. Adapt complexity to the task and the person's preferences. Allow one emphasized primary action at a time, with an enabled neutral version for every other primary. All screens, layouts, components and atoms inherit Feather's adjustable rem tokens, 0.5rem grid and 100% root default. No fixed pixel dimensions or local UI overrides. Use the same card curve across siblings and the same minimum radius for badges, choice controls, slider handles and progress. [Read the semantic rules](interaction-rules.md) before making UI changes.


**Non-negotiable for every agent and product.** Feather code and Storybook are the source of truth.
No Figma file, design export or Figma integration is required. Never hard-code a component or a theme in an app.

| Owner | What changes here | Review evidence |
| --- | --- | --- |
| Feather core | Reusable behavior, accessibility, neutral styles and semantic slots | Exported component, unit tests and Storybook states |
| Product theme | Token values, approved theme mappings, density and motion | Generated light and dark styles and contrast checks |
| Product | Task flow, data, copy, callbacks and layout composition | Import from Feather, generated theme check and journey test |

The order in this table is mandatory. Start from current Feather, review the neutral change, merge it forward into the product theme, generate assets, then consume the same revision everywhere. Apply fixes upstream and regenerate. Avoid editing compiled files or copying a component to patch one app.

## Review before merging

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
