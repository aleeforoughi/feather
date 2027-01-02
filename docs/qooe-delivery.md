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
| Waiting for an answer | Badge, attention variant | Badge inset, vertical padding, widget inset and extra small radius |
| Navigation identity | Brand mark artwork and service name | Logo, descriptor ratio, small and responsive measurements |

Qooe's visual contract makes the work easy to understand. Describe the current task in everyday language. Keep controls in one place, show what changed and give people a clear way to correct it.

## Type

Import `@aleeforoughi/feather-tokens/fonts/qooe.css` after the generated brand styles in the Qooe Chat template. It supplies IBM Plex Sans Arabic for joining scripts. The generated fonts supply Schibsted Grotesk for text and Familjen Grotesk at 500 for titles. Preserve casing, avoid outlines and embossing, and keep joining scripts at normal letter spacing. The token tests check both themes against this one stylesheet.
