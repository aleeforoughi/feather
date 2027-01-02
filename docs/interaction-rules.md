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

## Adjustable measurements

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
