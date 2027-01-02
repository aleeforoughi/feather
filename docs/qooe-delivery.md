# Qooe delivery contract

The only supported order is **neutral Feather → Qooe branch → generated app theme and shared components → service**.

1. Check the neutral Storybook first. Implement a missing component, state or variant in Feather with tests and documentation. Merge neutral changes into this branch. Keep app logic in the app.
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

Keep the profile on the server. Begin with the guided layout. Only adapt optional hints and feature priorities after explicit opt-in. The product defines the allowed steps, availability and mandatory confirmations. The current request overrides a saved preference. Offer an optional choice when the two conflict. Never learn off-product characteristics. No preference can grant a permission, authorize spending or submit a form. Allow withdrawal and clearing in Qooe Center.

## Type

Import `@aleeforoughi/feather-tokens/fonts/qooe.css` after the generated brand styles in the Qooe Chat template. It supplies IBM Plex Sans Arabic for joining scripts. The generated fonts supply Schibsted Grotesk for text and Familjen Grotesk at 500 for titles. Preserve casing, avoid outlines and embossing, and keep joining scripts at normal letter spacing. The token tests check both themes against this one stylesheet.
