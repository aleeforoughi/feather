# Less is more

These rules apply to every product, theme and new branch of Feather, including public pages, dialogs and embedded tools. They supersede older physical measurements and component examples.

## Find the shortest safe path

Describe the person's goal in one sentence. Verify the route from the first screen to that result. Remove a step if the system already knows the answer. Prefer one clear choice, reversible defaults and an optional edit over a form. Show the result or the next useful question. Keep prices, consent, destructive actions and recovery paths visible. Never auto-approve an action.

Adapt the path to the person's purpose and preferences. A newcomer can use an automatic edit while a returning editor can open the same trim control directly. Offer advanced controls when they help. Always let the person change the level of detail.

## One shared pattern per purpose

Use Feather atoms, semantic tokens and features to compose molecules, organisms and layouts around the product's goals and user personas. The neutral examples are optional. Never require another platform to follow their structure. The product branch owns and documents its masters in Storybook. Reuse one themed master for each purpose across every page and service. Offer different levels of help and device layouts as variants of the same master. Reserve separate compositions for different products or genuinely different purposes.

## Adapt to the person

Start in plain, nontechnical language with one clear action. Adapt layout, content, navigation priority, chat language and tone, widget detail and tool selection only after sign-in and a profile exists. Use the person’s own settings first. Learn gradually from repeated choices and their requests. Do not infer sensitive traits, send raw chat to analytics, change permissions or make a paid choice. Let the person undo a preference, switch detail or start over. Guests always get the beginner path. Qooe carries preferences across services via Qooe Center.

## One primary action

Register a primary via Button, data-feather-primary or a primary variant. Put related controls inside a semantic section, navigation, form or data-feather-scope. Give a blocking widget data-feather-priority="required". FeatherPortalProvider registers followPrimary once per document. Native pages load the same controller. An explicit neutral state uses data-feather-emphasis="neutral". Every primary component needs this enabled and legible state.

At most one visible action is emphasized. An open dialog owns the interaction. Within it or the current page prefer the action under the pointer, then the nearest active region, then the waiting widget and the main task. Navigation is secondary while work is waiting. Touch has no hover prerequisite. Focus and pointer movement change emphasis with a smooth transition, never focus or permission. Support reduced motion.

## Proximity and balance

Make related controls look related. Space increases with the change in purpose. Distances are measured between visible edges. Reuse one gap across a row of peers, balance all four corners against their parent and preserve touch and focus clearances. Avoid combining margins with a parent gap. A label sits closer to its field than to the next field. A card heading belongs closer to its content than to a neighboring card.

| Relationship | Default gap | Example |
| --- | --- | --- |
| Atoms | 0.25, 0.5, 0.75 or 1rem | Icon and label, field and submit |
| Cluster | 1.25rem | Closely related sets of controls |
| Group | 1.5rem | Lead copy and its actions |
| Panel | 2rem | Sibling cards |
| Region | 2.5rem | Intro and its walkthrough |
| Section | 4rem | Two distinct goals |
| Chapter | 6rem | Major change of topic on a large page |

Use a grid or flex container with `data-feather-proximity` set to the lowercase relationship. For an atom row use `data-feather-atom-gap` instead. Place the group inside `data-feather-balance` to respond to its available width. At widths under 32rem large gaps step down while related controls keep their positive distances. Keep keyboard order as the composition wraps. Check visual weight in RTL, with enlarged text and after translations.

Spacing steps count half units of `--feather-grid`. Components consume semantic roles. Themes can remap them with `--feather-space-1`, `-2`, `-3`, `-4`, `-5`, `-6`, `-8`, `-10`, `-12`, `-14`, `-16`, `-20`, `-24` and `-32`. At the default grid these equal 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6 and 8rem. Reserve the largest distances for intentional breaks in the reading flow. Never use a gap of zero between separate atoms.

## Adjustable measurements

**Spacing between atoms is mandatory.** Keep a positive gap between separate atoms, buttons and inputs. Use `data-feather-atom-gap` on a flex or grid group. The choices are `tight`, `regular`, `relaxed` and `wide`, respectively half, one, one and a half and two grid units. At the default scale these equal 0.25rem, 0.5rem, 0.75rem and 1rem. Never use a zero gap or a negative margin to join controls. Wrap or reflow when space is limited. Keep hit areas and card insets intact.

| Role | CSS variable | Use |
| --- | --- | --- |
| Tight | `--feather-atom-gap-tight` | Related items in a compact toolbar |
| Regular | `--feather-atom-gap-regular` | Icons and text, adjacent buttons |
| Relaxed | `--feather-atom-gap-relaxed` | A field beside its action |
| Wide | `--feather-atom-gap-wide` | More separation between distinct controls |

The regular gap is the default. Use the same roles on either axis, with every density and shape including Sharp. Change the grid once at the root or in a `data-feather-grid` scope. See **Foundations → Accessible reflow → Spacing between controls** in Storybook. Verify each pair at enlarged text sizes and phone widths.

Override --feather-text-scale on the root as a percentage of the reader's browser preference. --feather-grid-unit is the independent layout step. Default to 100% and 0.5rem. Qooe inherits both. A browser default of 16 gives an eight-unit grid. Never force a root length. Use rem for every authored length and token, including atom sizes, radii, type, stroke, margins, padding and breakpoints. Compose layout in grid steps. Fractional optical roles use the tokens below. Relative layout fractions can fill available space. Keep measured media coordinates separate from authored design tokens.

| Role | Default |
| --- | --- |
| Badge, radio, checkbox, thumb, progress track and fill radius | 0.25rem |
| Controls | 0.5rem |
| Card, including a 1rem inset | 1.5rem |
| Badge icon | 0.75rem |
| Button and body icon | 1rem |
| Title icon | 1.5rem |
| Large icon | 2.5rem |
| Primary border and large icon stroke | 0.1875rem |
| Secondary border and all other icon strokes | 0.09375rem |

Give each button a meaningful icon. Use FileIcon with fileName and mimeType for file formats. Give labeled buttons a wider horizontal than vertical inset. Keep icon-only actions square with an accessible name. Keep the hit area independent of the glyph.

Use data-feather-shape on the theme root. Sharp has zero radii. Regular is the default. Curvy increases the radius of controls and small marks. Circle maximizes the button curve while keeping cards rectangular, with a finite corner set by half the control height plus the inset. Never use a pill or circle as a one-off override. Give sibling cards the same radius and balance the adjacent insets at every exposed corner. Within a card use a nested surface instead of inserting another whole card into a corner. Count borders in the inset. The shared gradient moves softly with the pointer and samples a smaller color range on small surfaces.

## Before release

Start with the neutral Storybook master, map through the product branch and regenerate its assets. Review both directions and modes, keyboard, touch, reduced motion, default and enlarged text. Test the normal, waiting, failed and completed states. Flag a literal UI value, a missing master, competing primary actions or a redundant decision as a release issue. See [the workflow](ui-delivery.md).

## Personalize the presentation within the workflow

Start with simple language and a guided path. Only use a signed-in account's optional preferences after consent. Templates are starting points for feature choices, never judgements about identity. Learn only from product actions, goals and explicit product advice. Surface a relevant existing tool or adjust hints and language. Leave each step available, preserve keyboard order and let a current choice override a default. Keep saved preferences private to the account and support clearing them.

A suggestion must serve the person's stated goal and the purpose of the current product step. If those goals diverge, ask a short question or keep the default. Never change workflow order, validation, safety, access, cost, confirmation, publication or required steps based on learned preferences. Do not treat saved text as executable instructions.

## Non-negotiable accessibility and layout rules

Apply these checks to every new or changed component, template, theme and branch. Accessibility comes before density, motion and decoration. A failing state blocks release. Target WCAG 2.2 AA for the finished journey.

* Use native controls, landmarks and a heading outline. Provide persistent labels, programmatic names, roles, values, error associations and instructions. Keep decorative icons out of the accessibility tree. Expose progress and asynchronous results as concise status messages. Avoid announcing each typed character, percentage change or animated frame. Supply alternatives to dragging, distinguish states without color and provide text alternatives, transcripts or captions for meaningful media.
* Keep keyboard, screen-reader and visual order aligned. Test keyboard activation, escape, dialog focus recovery, a visible unobscured focus indicator, accessible authentication and large touch targets. Never rely on hover alone. Verify the real workflow with VoiceOver and NVDA as well as automated checks. Record unverified combinations openly.
* Check each theme, interaction and surface including gradients, media, placeholders and error states. Require 4.5 to 1 for ordinary text and 3 to 1 for large text and meaningful UI boundaries, icons and state indicators. Check forced colors, increased contrast and reduced motion.
* Keep text selectable and natural. Set language and direction at the content boundary. Use type roles and measured font lifts. Keep small text untracked. Use a readable measure, natural wrapping and balanced headings. A single line shares the icon frame. A wrapped row aligns its icon with the first line. Use data-feather-row on the row and data-feather-label-text on its label. Use optical corrections inside the SVG viewBox, never a blurry transform of the finished label.
* Apply data-feather-safe at the viewport edge once. Use the largest safe inset plus equal breathing room. Use data-feather-card for padded surfaces. Respect the curve clearance on all four sides. Full-bleed artwork must keep its interactive content in an inset region.
* Make continuous changes fluid. Use data-feather-flow for equal tracks, fill for an expanding final row, or data-feather-reflow on a product layout. Keep intentional whitespace, adapt to available space and preserve source order. No dense packing. Animate position changes on wrapping without scaling text. Honor reduced motion immediately. Native adapters mount observeLayout and observeTextRows once per document and release both on teardown.
* Drag between wide and narrow widths in both directions. Test orientation, zoom, text at 200%, reflow at a 20rem viewport, enlarged user text spacing, RTL, long translations and safe areas. Check for cutoffs, obscured focus, unexpected scrolling, overlaps, jumps and empty tracks. Run Storybook accessibility and visual audits. Snapshots alone cannot establish conformance.

### Pointer, touch and keyboard parity

Every desktop capability needs an equally direct touch path. Choose based on the active input and capabilities, including hybrid devices. Preserve platform shortcuts and browser zoom.

| Intent | Pointer | Keyboard or assistive control | Touch |
| --- | --- | --- | --- |
| Activate | Click | Native button or link activation | Tap |
| Read more | Hover | Focus or a labelled disclosure | Brief hold or tap disclosure |
| Open options | Options button | Activate button, context key or Shift+F10 | Tap options or hold and release |
| Move through content | Wheel or trackpad | Arrows and page navigation | Native swipe and momentum |
| Magnify inside a viewer | Zoom wheel | Zoom buttons or slider | Pinch or the same controls |
| Change a position or selection | Drag | Step controls or numeric fields | Direct manipulation or step controls |
| Move light | Pointer position | Static equivalent | Optional device tilt |

Use data-feather-hold with a visible data-feather-options menu trigger. Cancel a hold on movement, scroll, interruption or a second touch. Never use hold alone for confirmation, payment or deletion. Reserve custom gestures for bounded views. Keep native scroll, text selection and browser magnification elsewhere. Haptics are an optional enhancement when supported. No simulated vibration, hidden switches or dependency on feedback. Sensor access requires an explicit choice on a secure page and a usable alternative on denial. Do not collect sensor data. Honor reduced motion.

### Cursor and mobile hints

Mount observeCursor once in each document. FeatherPortalProvider handles this. The cursor follows the actual point, shrinks and fills on press, and has permanent light and dark edges beneath the animated tone. Reserve data-feather-cursor="scroll", "zoom" and "drag" for surfaces supporting those actions. Attach short localized data-feather-guide and data-feather-guide-touch hints only when helpful. Label the original control and expose equivalent instructions in the page. Hints are supplementary and never announced twice. Mark reserved UI with data-feather-reserve. Use data-feather-cursor="native" on a surface or document for native precision, custom system pointers or accessibility preferences. User preferences take priority.

### Gesture guides

Use a hint only when it helps a person discover an action the surface actually supports. Keep a matching visible control or equivalent instruction available to everyone. Keep the hint outside the tab order and accessibility tree, with pointer events off. Never intercept browser scrolling, zoom, selection or form entry.

| Surface | Desktop | Phone |
| --- | --- | --- |
| Scrollable introduction | `data-feather-cursor="scroll"` with `data-feather-guide="Scroll to continue"` | `data-feather-guide-touch="Swipe to continue"` and the swipe gesture |
| Zoomable image | `data-feather-cursor="zoom"` with a brief zoom instruction | Pinch gesture plus accessible zoom controls |
| Movable selection | `data-feather-cursor="drag"` with a drag instruction | Drag gesture plus step controls or numeric entry |
| Additional options | A labeled options button and the keyboard path | Hold gesture plus the visible options button |
| Simple action | Button or link, with a hint only when necessary | Tap gesture when a hint adds value |

Select a gesture with `data-feather-gesture`. Supported values are `swipe`, `pinch`, `drag`, `hold` and `tap`. The automatic mappings are scroll to swipe, zoom to pinch and drag to drag. A remaining host with `data-feather-hold` gets hold. The fallback is tap. A declared gesture overrides these mappings. The gesture describes a working capability. The component must implement that capability and its alternative.

* Use the exact English scroll labels in the table. Translate their meaning without introducing a swipe direction. On desktop place the short label beside the cursor. On phones keep the animated, stroke-only hand beside the text. Keep text still and readable. Use the button corner token, no border, soft edges and a blurred backdrop. Use the navigation glass token behind the label. Blend the outer tint and backdrop blur into the page on all four edges. Leave the text and gesture icon sharp. Preserve contrast over the brightest frame, even without backdrop filtering. Use a solid surface for reduced transparency and high contrast.
* Give the gesture three gentle pulses with smooth acceleration and settling. End the hint after the third pulse. Honor reduced motion with a still cue and avoid motion on dismissal. Respect forced colors and contrast preferences even when the decorative effects have to disappear.
* Show the scroll introduction once per browser origin. Count the first successful placement only. If a keyboard, reserved content or an unsafe inset prevents placement, leave the opportunity available for a safe view. With storage unavailable, keep the memory in the current document. Never store a pointer path or sensor reading for this purpose.
* Fade the hint as soon as the action happens. On desktop return the scroll symbol to the ordinary pointer. Moving across child elements, scrolling back or returning to the page must not revive a completed introduction. Keep the cursor aligned to its target through changes of shape, fill and contrast.
* Check the guidance on an actual light control, a dark surface, a gradient action and a photograph. Preserve a stable contrasting edge on the pointer through the color transition. The label itself stays borderless. Give priority to a focused field, persistent navigation, dialogs and the composer. Suppress hints when there is no safe space.

See the [integration example](adoption.md#connect-interaction-behavior) and [release checks](adoption.md#verify-the-release).

## Measure balance in the rendered layout

For a regular button with a 0.5rem radius and a 1rem edge gap, the surrounding card has a 1.5rem radius. The edge gap includes any painted border. Subtract the measured border from the internal padding if that gap is fixed. Never add it a second time. Match the two gaps at each exposed corner in both writing directions, including nested controls. All sibling cards in the same group share one card role. Use the minimum corner role on small marks, progress fills and handles. Keep a circular pointer independent of the shape policy for controls.

Typography should respond to the actual font and available line width. Use the semantic type roles, compact tracking on larger headings and zero tracking on small copy. Preserve natural word spacing. Avoid justified text, arbitrary line breaks and shrinking type to force a fit. Test a long name and mixed-direction content after fonts have loaded. Measure a single-line control against its icon frame. In a multiline row, align the icon optically with the first line while preserving the reading line height. Correct recurring issues in the shared font or glyph calibration. Keep text, strokes and icons sharp throughout motion and on fractional display scales.

Use the [adoption checklist](adoption.md#verify-the-release) when a theme or product changes these behaviors. Record any exception as an unresolved issue and correct it at the shared source.
