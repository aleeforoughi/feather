# Starter prompts for Feather

Copy a brief and fill in its bracketed fields. Supply the relevant repository, existing Storybook and target branch. Keep credentials, private account data and customer assets out of the prompt. Use only the release targets and access already authorized for the task.

Every brief assumes the repository [agent instructions](../AGENTS.md), [adoption guide](adoption.md), [interaction rules](interaction-rules.md) and [delivery contract](ui-delivery.md). The neutral code and Storybook master come first. Each product owns its themed compositions. Applications import the reviewed versions.

## Adopt Feather

> Integrate Feather into [product] for [people and task]. Inspect its services, goals, accessibility needs and current design system. Document the shortest safe journey and required decision points. Match existing components by purpose. Add missing reusable capabilities in neutral Feather with tests and stories. Build the product's own shared layouts from the atoms and tokens on [theme branch]. Keep the same purpose consistent across [consumer list]. Integrate one complete journey, verify the actual package and theme versions, and report remaining migrations and risks.

## Add or extend a component

> In [workflow], users need to [goal]. Search Storybook for an existing master before building anything. Extend a supported variant if it serves the same purpose. For a new building block, define its neutral API, semantic roles, keyboard behavior, touch alternatives and public export. Add stories and tests for loading, content, errors, recovery and completion as relevant. Verify both reading directions, narrow screens, enlarged text, contrast and reduced motion. Map through [theme], regenerate its artifacts, then replace local copies in [consumers]. List changed stories and evidence of reuse.

## Audit and redesign a journey

> Audit [routes] from [starting state] to [result]. Record each unnecessary decision, competing primary action, missing state, local UI override, focus loss or layout failure. Include desktop, phone, keyboard, long copy, both themes and continuous resizing. Prioritize issues by the user task they block. Fix them in the responsible shared source, regenerate the theme and verify the same path in all affected services. For each issue provide reproduction steps, cause, fix, before and after evidence and any remaining gap.

## Change a theme

> Update [product theme] for [brand requirement]. Identify the semantic mappings and affected component states before editing. Keep neutral defaults intact. Review light, dark, forced colors and high contrast. Verify type calibration, rem scaling, nested radii, icon strokes, focus, small gradients and motion preferences. Regenerate distributed artifacts from source. Run token, component, Storybook and consumer checks. Report the source revision, package pins, visual differences and measurements. Do not edit generated CSS directly.

## Personalize a product

> Map [services] to user goals, available inputs and reviewed Storybook masters. Describe a beginner path and optional detail for [relevant tasks]. Use the Spectrum analyzer to propose starting layouts. Validate suggestions against actual service capabilities and review them in Storybook. Keep mandatory workflow steps, approvals, safety, costs and permissions fixed. Use plain defaults for guests. For consented profiles, allow domain-specific preferences, correction and reset. Test a manual choice overriding the saved default. Document what is stored and what happens after consent is withdrawn.

## Verify accessibility and gestures

> Test [journey] with keyboard, screen readers, mouse, touch and enlarged text. Measure contrast against the rendered backgrounds. Verify the useful task remains possible without hover, dragging, device tilt or vibration. Test the first scroll guide on desktop and phone, three smooth gesture pulses, early dismissal, a return visit, reduced motion, safe positioning and blocked storage. Confirm the ordinary pointer returns and guidance cannot obscure controls. Fix issues in the shared master, repeat the tests and separate browser simulations from physical devices and assistive technology actually tested.
