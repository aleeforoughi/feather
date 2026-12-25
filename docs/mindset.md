# The Craxive Mindset: the core of every theme

`packages/tokens/mindset/craxive-mindset.json` is one way of designing anything, from a logo to a page. Feather owns the
file; Qooe Hero and Qooe Sentinel each keep a checked copy. A theme does not repeat it. It names the brand it comes from
and inherits the rest, so a change here reaches every theme and branch.

```json
{
  "schema": "feather-tokens/4",
  "mindset": { "from": "qooe", "core": { "density": 6 } },
  "colors": { "primary": "#2D90AC", "background": "#FFFFFF", "surface": "#F9F9FA", "text": "#111318" }
}
```

## How a theme inherits

- **No `mindset`:** the theme inherits Feather's dials.
- **`from`:** the theme is a branch of that brand. It may move a **signature** dial by 0, a **core** dial by 1 and a
  **flex** dial by 3.
- **No `from`:** the theme is a brand of its own. It names exactly three signature dials, and the dials it leaves out
  are Feather's.
- **What a theme writes itself always wins.** `"shape": "sharp"` beats the corners dial.
- The engine refuses a dial outside 1 to 10, a move that is too large, and a set that breaks one of the Mindset's
  combination rules. It says which one and why. The contrast floors hold whatever the dials say.

Files written as `/2` or `/3` have no dials. Their theme stays byte for byte, followed by one block that sets back what
only the default theme has.

## What each dial sets

| Dial | Sets | Steps |
|---|---|---|
| `corners` | `shape` | 1-2 sharp, 3-7 rounded, 8-10 pill |
| `density` | `density` | 1-3 spacious, 4-6 comfortable, 7-10 compact |
| `depth` | `elevation` | 1-2 flat, 3-8 soft, 9-10 dramatic |
| `material` | `surface` | 1-3 flat, 4-6 paper, 7-10 glass |
| `material` | `typography.displayFinish` | 7-10 metal, when the primary is a gradient |
| `texture` | `surface` | 5-10 film |
| `energy` | `loudness` | 1 is 0, 2-4 is 1, 5-7 is 2, 8-10 is 3 |
| `scaleContrast` | `contrast` | 1-7 quiet, 8-10 bold |
| `motionSpeed` | `motion` | 1-5 calm, 6-10 snappy |
| `motionCharacter` | `motionTuning.ease` | 1-4 soft, 5-6 standard, 7-10 crisp |
| `motionCharacter` | `personality` | 1-4 calm, 5-7 precise, 8-10 playful |

The motion dials step back when a theme writes any of `motion`, `pace`, `signature`, `overshoot` or `personality`. The
other dials (tone, realism, camera, sound and so on) guide artwork, words and film. No token stands for them.

## The two brands

| | Feather | Qooe |
|---|---|---|
| Colour | Black, grey and white. Colour only for status and errors | The holographic gradient, exactly as in the brand |
| Primary | Graphite in light, pearl in dark, lit at the centre | Holographic, lit under the pointer |
| Signature dials | saturation 1, material 7, light 5 | material 10, light 10, form 8 |

## Changing it

1. Edit `mindset/craxive-mindset.json` and raise its `version`.
2. Run `pnpm --filter @aleeforoughi/feather-tokens mindset`, then `theme:default`. The tests fail when either drifts.
3. Copy the file to Hero and Sentinel with its new hash.
