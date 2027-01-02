# Qooe delivery contract

The only supported order is **neutral Feather → Qooe branch → generated app theme and shared components → service**.

## Choose the pattern by purpose

**Every agent must treat Qooe as one product.** Begin with the feature, the user's goal and the level of help they expect. Use Feather atoms, semantic tokens and features to design the molecules, organisms and layouts that fit Qooe's workflows and user personas. Feather's neutral compositions are optional examples. Never prescribe them to another platform.

The `qooe` branch owns, exports, tests and documents these shared product masters in Storybook. Reuse one themed master per purpose across all pages and services, including Qooe Chat. For example, Echo and Cut use the same pattern to select a time range. The file, labels and available actions can change. A narrow viewport or an expert's extra controls use supported variants. A genuinely different purpose, such as reviewing lyrics, can justify a different master.

## Delivery checks

1. Search the Qooe Storybook by purpose. Reuse or extend its master. If a required atom, shared control or capability is missing, implement it in neutral Feather with tests and a story first. Merge the neutral change into this branch. Document any new Qooe composition here with its states, semantic mappings, accessibility behavior and example workflows. Keep app logic in the app.
2. Map the light and dark files in `packages/tokens/themes` together. Run both themes in Storybook, check all four corner gaps, motion preferences, direction and contrast. Run `pnpm --filter @aleeforoughi/feather-tokens test`. Never hand-edit an app's generated theme.
3. Build the React package from the same revision. Pin the reviewed React and token artifacts together. Never embed a local copy of a control.
4. Regenerate the chat template with the theme engine. Use `npm run brand` in consumers with a brand script. Use `node theme/build.mjs /path/to/feather --check` in 360 and Account after regenerating without the check flag. Tune consumes the generated 360 theme via `npm run theme`. Update the Qooe Chat manifest after reviewing shared changes and verify every service's declared differences.
5. Keep the service pull requests together. Block release if visual controls are missing a master, a branch diverges, token output differs, or the experience fails keyboard or mobile checks.

| UI | Feather source | Qooe mapping |
| --- | --- | --- |
| Song preview | AudioPlayer | Text, control, primary fill and playback labels |
| Music and video timing | MediaTrim, MediaWaveform | Media rail, selection, playhead and track height |
| Timeline video action | MediaClip | Control radius, primary and surface contrast |
| Waiting for an answer | Badge, attention variant | Badge inset, vertical padding, widget inset and minimum radius |
| Navigation identity | Brand mark artwork and service name | Logo, descriptor ratio, small and responsive measurements |

Qooe's visual contract makes the work easy to understand. Describe the current task in everyday language. Keep controls in one place, show what changed and give people a clear way to correct it.

## Corners

Use `@aleeforoughi/feather-tokens/qooe-geometry.css` once in the shared chat template. For standalone pages, the theme build includes `qooe-controls.css`. Keep these mappings here. Leave product styles free of geometry overrides.

The [Feather interaction rules](interaction-rules.md) apply to all products and landing pages. Regular uses a 0.25rem floor, 0.5rem controls, 1.5rem cards and a 0.5rem grid at 100% browser text scale. Keep corner gaps equal including the border. Use the minimum radius for badges. Run `node scripts/qooe-controls.mjs` with Node 24 and copy the generated qooe-fill.js, qooe-icons.svg and Lucide license to the native host. Native pages load the shared script once. React uses the portal provider. Use `--check` to detect drift.

## Product guidance

Map the service's real goals, required steps and optional features to `Task` entries and reviewed masters. Run `feather_sdk.spectrum.analyze` to propose an initial priority order and review the results in Storybook. Keep the profile on the server. Begin with the guided layout. Only adapt optional hints and feature priorities after explicit opt-in. The product defines the allowed steps, availability and mandatory confirmations. The current request overrides a saved preference. Offer an optional choice when the two conflict. Never learn off-product characteristics. No preference can grant a permission, authorize spending or submit a form. Allow withdrawal and clearing in Qooe Center.

## Type

Import `@aleeforoughi/feather-tokens/fonts/qooe.css` after the generated brand styles in the Qooe Chat template. It supplies IBM Plex Sans Arabic for joining scripts. The generated fonts supply Schibsted Grotesk for text and Familjen Grotesk at 500 for titles. Preserve casing, avoid outlines and embossing, and keep joining scripts at normal letter spacing. The token tests check both themes against this one stylesheet.

## Media choices in One

Use the Qooe Media choices Storybook masters for a model, size, prompt, saved asset filter, finish or voice setting. Import only the fields needed for the task. The label, selected value, optional note and prompt use Feather Label, Select and Textarea. Control radius, label text, secondary text and spacing come from the active theme. Keep a single action for the current decision. A model or prompt change requires a fresh price and approval.

Compose a file picker from the shared Insert menu. Match its options to the current service's accepted inputs. Use a Feather dialog with its own label, body and footer for the asset library, local finish or voice review. Use a checked permission field for a face and voice. Use Progress for measured work. Show the original when a copy fails. Handle cancellation and reduced motion. Close back to the original control. Never start paid work on file selection.

## Service names

Use the **Qooe / Service names** Storybook master. Keep the full product name in text, app menus, links, metadata and accessible labels. Use the full Qooe wordmark followed by the service descriptor in navigation. Where space is limited, replace only the wordmark with the Q symbol. Keep the descriptor in full, with its original capitalization. Never hide it, crop it, shorten it or scale it down to fit a particular service. Use the same `q-logo`, `q-logo-mobile`, `q-logo-small` and `q-logo-ratio` theme tokens for every product. Use `--q-service-name`, `--q-service-leading` and `--q-service-gap` for the descriptor. These keep the text on a shared half-grid step while the wordmark scales independently. Qookie stands alone and names the guide only.

Use this order for the public directory and the service menu. **Qooe One, Qooe Avatar, Qooe Film, Qooe Echo, Qooe Tune, Qooe Design, Qooe 360, Qookie**. The guide has no music video model. Internal engine and repository names stay out of product copy.

## Qookie launchers and guidance

Keep chat closed until the user asks for help. Use the **Qooe / Qookie launcher** Storybook master and the standard Button and Icon. On a phone, put `data-qookie-launcher="mobile"` on the question-mark control in the top navigation. Give it the accessible name “Open Qookie”. Put `data-qookie-launcher="menu"` on a compact avatar opening at the bottom of the menu. Show the question-mark icon with no visible label. Give it the accessible name “Open Qookie”. Keep “Here to help!” on desktop only. Leave the composer at full width. Both open one conversation and return focus when dismissed.

On desktop the shared runtime owns the inlaid character and `data-qookie-caption` in the same `data-qookie-launcher="desktop"` surface. Keep equal outer insets and give the caption one extra wide atom gap on its reading side. Reuse the gesture guide’s borderless, feathered glass behind the launcher. Keep the character and medium weight label sharp. Only the holographic ink moves, slowly and continuously. Respect motion, contrast and transparency preferences and retain a visible focus indicator. Avoid overlapping the composer. Test focus, drag, return, muted speech, keyboard, right-to-left languages and both color modes. Keep profile-based guidance optional, service-specific and subject to current permissions. Do not infer skill from appearance or speak private profile data. Visit [the starter prompts](agent-prompts.md) and [the interaction contract](interaction-rules.md) before adding another entry point.
