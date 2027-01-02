# Adopt Feather in a product

This guide is for teams starting a product, agents extending a theme and developers upgrading an existing application. Read the [interaction rules](interaction-rules.md) and [delivery contract](ui-delivery.md) with it. For task briefs you can give an agent, use the [starter prompts](agent-prompts.md).

## Start with a real task

Write down the person's starting material, intended result, one thing to preserve and the action that finishes the task. List the indispensable steps, permissions and decisions. Remove redundant setup. Start a new conversation immediately when a name can come from its first message. Keep an optional rename action. Keep a required review before committing a paid change.

Search the product's Storybook by purpose and by the inputs a control accepts. Check another service in the same product before adding a variation. Record the existing story and export, or explain the missing capability.

| What you found | Where to work | What to deliver |
| --- | --- | --- |
| The right themed pattern already exists | Consumer | Import it and bind product data, labels, legal decisions and callbacks |
| The same task needs a smaller screen, more detail, another language or another state | Existing master | Add a documented variant and check every existing caller |
| A product needs a new arrangement of existing controls | Product design system branch | Compose reviewed atoms into a reusable, exported layout or widget with stories |
| Multiple products need the same missing primitive or interaction | Neutral Feather | Build the general capability, public API, semantic roles, tests and Storybook examples first |
| A brand changes a color, font, motion curve or density | Product theme | Change the semantic mapping and regenerate all affected themes and packages |

A missing atom or shared behavior always starts in neutral Feather, even if only one product needs it today. A service must never fork a component to meet a deadline. Keep the examples in Feather available as references. Each product is free to design its own compositions. Within that product, every service reuses the same master for the same purpose.

## Run the catalog

Use Node 24 and the pnpm version in the root package manifest. From a current checkout with the lockfile intact, run the following commands.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm build
pnpm storybook
```

Open the local address printed by Storybook. The default port is 6006. Check **Foundations → Introduction**, **Foundations → Adaptive experiences** and **Foundations → Accessible reflow**. Use the toolbar to try a light and a dark theme. Resize continuously with a control focused. Inspect the rendered accessibility tree and tab through the example. Compare the same story in your product branch. A branch push, an installed package, a built catalog and a running application are separate milestones.

For an installed product, follow [installation and theming](getting-started.md). Keep registry credentials in the environment. Pin matching versions of React components and tokens, load the generated theme and base styles once, and ensure Tailwind scans the package as described there. If a branch supplies archives, verify the lockfile resolves to those exact archives. Record the source revision and package versions. Do not assume that a change on a branch has reached the registry.

## Build reusable components

1. Define a single purpose, typed input and output, and which events reflect explicit user decisions. A preview must never trigger a purchase.
2. Define the neutral visual roles in [the foundation](../packages/tokens/css/foundation.css) or the applicable token source. Reuse roles for spacing, radius, surface, type, icon, focus, contrast and motion. The product maps semantic roles to its brand. Reserve runtime coordinates for measured data such as media time, pointer position or a painted border.
3. For React controls, inspect [the UI sources](../packages/react/src/components/ui) and [public exports](../packages/react/src/index.ts). Add the story beside its master or in the shared foundations stories. Export the supported API. Avoid importing library internals into a product.
4. Document empty, loading, ready, selected, disabled, error, recovery and completion states where applicable. Use synthetic fixtures and long translations. Include pointer, keyboard, touch, screen-reader and reduced-motion behavior. Give each control a meaningful name and keyboard route.
5. Merge the neutral change forward into the product design system branch. Add product compositions and light and dark mappings. Verify generated files from source before updating consumers. In Qooe this branch is `qooe`. Regenerate its native adapter with `node scripts/qooe-controls.mjs` and check it with `node scripts/qooe-controls.mjs --check` on that branch.
6. Integrate the themed release in each consuming app. Verify the loaded version, actual rendered controls and full user task. Fix any drift at its owner and repeat the generation step. Never patch a generated bundle.

### Example of a selection widget

A musician wants to use the chorus of an uploaded track. Inspect **Molecules → MediaTrim** and the [media selection source](../packages/react/src/components/ui/media-trim.tsx). The shared control owns range selection, constraints and keyboard manipulation. The product's selection widget combines the file icon and format, player, waveform, selection, replacement and confirmation. The service supplies the authorized file, real waveform data, duration, chosen bounds, retry state and downstream operation. Confirm the selected interval reaches the service. A correct-looking highlight alone proves only the UI.

Use the same range interaction for video where appropriate. Use frames as the visual track. Expose time fields or step controls alongside drag. Preserve the selection when the screen turns or controls wrap. If the user only wants to replace a file, avoid forcing a trim decision.

## Connect interaction behavior

Use `FeatherProvider` at the React root. It includes the portal provider that attaches the document observers. A host that already supplies its own theme can use the portal provider with the appropriate container. For a non-React host, use your generated product adapter or install the exported observers once and call their returned cleanup functions when unmounting. Keep portal content in the same theme scope as its trigger.

Use the following declarations on the existing themed layout. Choose a genuinely scrollable surface with more content. The labels are supplementary to visible content and native navigation.

```tsx
<section
  aria-labelledby="examples-heading"
  data-feather-cursor="scroll"
  data-feather-guide="Scroll to continue"
  data-feather-guide-touch="Swipe to continue"
  data-feather-gesture="swipe"
>
  <h2 id="examples-heading">{heading}</h2>
  {examples}
</section>
```

Supply localized strings for both devices. See [gesture guidance](interaction-rules.md#gesture-guides) for the appearance, repeat policy and dismissal. In **Foundations → Accessible reflow → Input Methods**, check a fresh browser context for the first appearance. Use that same context to verify dismissal and a return visit. A successfully placed scroll introduction records a single browser-local flag called `feather.guide.scroll.v1`. A fresh isolated test context lets you repeat first-visit checks without clearing anyone’s site data. Add `data-feather-reserve` to persistent content a guide must avoid. Keep the keyboard, composer, fixed actions and safe insets clear. Native input, selection, dialogs, editing and precision tools must remain usable with guidance off.

## Adapt without changing the task

Map every service to real tasks and optional features. Use the server-side [Spectrum module](../packages/python/feather_sdk/spectrum.py) to propose ordering. A template represents a pattern of needs, never a diagnosis or an entitlement. Test the example below with the Python package importable.

```python
from feather_sdk.spectrum import Task, analyze

tasks = [
    Task("editor", "Choose a clip", "guided", ("listen", "range"), ("confirm",)),
    Task("editor", "Adjust clip timing", "detailed", ("range", "listen"), ("confirm",)),
]
masters = {"listen": "AudioPlayer", "range": "MediaTrim"}
print(analyze(tasks, masters))
```

Validate export names and product availability separately. The analyzer ranks supplied choices. The product must render mandatory steps and enforce access. Review both orders with someone performing the task. For a guest use simple language and an easily reversible recommendation. A signed-in person who opts in may prefer more precise controls in one domain while keeping guidance in another. Match language to the current task. Allow correction, withdrawal and reset. Preserve safety, permissions, prices, validation and workflow order across all variants.

## Verify the release

Run the [local checks](ui-delivery.md#local-checks) and repository CI gates. To repeat the targeted accessibility suite after building Storybook, run the following from the repository root.

```sh
pnpm --filter @feather-apps/storybook exec playwright test -c visual-audit/playwright.config.ts --project=selftest accessibility.spec.ts --workers=1
```

| Check | What to observe |
| --- | --- |
| Layout | Narrow phone through wide desktop, landscape, continuous resize, enlarged text, RTL and long words. No hidden actions, clipped content, focus jumps or unintended horizontal scrolling. |
| Visual balance | Equal adjoining gaps at each corner including borders, matching sibling cards, safe insets, aligned first lines and optically balanced icons. |
| Interaction | One relevant primary at most, enabled quiet alternatives, keyboard and touch equivalents, clear recovery and no surprise actions. |
| Guidance | First visit, three pulses, early gesture, scroll back, navigation and reload. Try enlarged text, reserved controls, denied storage, reduced motion and a physical phone. |
| Accessibility | Measure text and boundaries on the actual rendered surface, including the brightest image behind translucent UI. Test forced colors, zoom, keyboard, VoiceOver and NVDA. |
| Delivery | Compare the imported release and generated assets in each consumer against the source revisions. Verify staging independently of a local build. |

Record the goal, affected consumers, story names, semantic roles, revisions, device and theme matrix, test outcomes, unresolved issues and verification links. Identify simulated flows explicitly. Review visual differences before updating a baseline. A release report must distinguish verified results from unsupported devices, missing access and unfinished checks.

## Atom spacing

**Spacing between atoms is mandatory.** Keep a positive gap between separate atoms, buttons and inputs. Use `data-feather-atom-gap` on a flex or grid group. The choices are `tight`, `regular`, `relaxed` and `wide`, respectively half, one, one and a half and two grid units. At the default scale these equal 0.25rem, 0.5rem, 0.75rem and 1rem. Never use a zero gap or a negative margin to join controls. Wrap or reflow when space is limited. Keep hit areas and card insets intact.

**Choose gaps by proximity and visual balance.** Use the smallest gap within a task, a larger gap between related groups and the largest gap at a change of subject. Align peer groups and balance the outer insets. Remove empty space by reflowing items before adding a larger gap. Use [Feather spacing roles](interaction-rules.md#proximity-and-balance) and verify narrow, wide and zoomed layouts.
