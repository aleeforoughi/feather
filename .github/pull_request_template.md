## UI delivery

For a UI change, include the evidence below before merging. See the mandatory contract in `docs/ui-delivery.md`.

- [ ] Identify the user goal and the product's shared Storybook master. Show that all pages and services use one themed pattern per purpose. Explain any distinct purpose or persona variant.
- [ ] Link the neutral building blocks, public exports, tests and Storybook states. Feather compositions are optional examples.
- [ ] Link the theme branch and generated light and dark outputs. Confirm there are no app-local components, copied controls or hard-coded visual overrides.
- [ ] Check equal adjacent gaps, a 0.25rem minimum, 0.5rem buttons and inputs, and concentric radii including borders at each level.
- [ ] Report keyboard, reduced-motion, RTL, contrast, touch and narrow-screen results.
- [ ] List the consuming packages and revisions, or explain why this change has no UI impact.
