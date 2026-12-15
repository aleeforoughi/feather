# The chat experience: `@aleeforoughi/feather-chat`

An agent conversation for a person who has never used one: one thing at a time, never a silent stop, plain results first,
honest waiting, and the work itself visible while it happens. It is the chat experience of Qooe Chat and qooedesign, and
the live film board of Qooe Film, rebuilt clean-room as global parts: a product passes its events, its words and its
brand, and every colour, size and pace comes from Feather's tokens. Feather never calls a model: the host streams events.

```bash
npm install @aleeforoughi/feather-chat @aleeforoughi/feather-react @aleeforoughi/feather-tokens
```

```css
@import "tailwindcss";
@import "@aleeforoughi/feather-react/styles.css";
@import "@aleeforoughi/feather-chat/styles.css";
@import "./styles/brand.css";
```

```tsx
import { ChatProvider, ChatTemplate, useTurn } from "@aleeforoughi/feather-chat"

const turn = useTurn(events) // the TurnEvents your engine streamed for this turn
<ChatProvider words={myWords} timing={{ captionCps: 48 }}>
  <ChatTemplate messages={messages} turn={turn} onSend={send} onStop={stop} threads={threads} />
</ChatProvider>
```

`@aleeforoughi/feather-chat/core` is the same logic with no React: the turn reducer, activity cards, honest waiting, the
live view's fold, the camera, the board and its playback. Pure functions, tested on their own.

## The rules it keeps

| Rule | Where it lives |
|---|---|
| One thing at a time: one question, one approval, one next step | `QuestionCard`, `VersionApproval`, `NextStepCard`; `ChatTurn` shows only what needs the person while it waits |
| Never a silent stop | A stop says where it stopped and offers to carry on (`StopCard`); a failure is a plain line and Try again (`FailedCard`); the error itself stays in `TurnState.error` for the host |
| Plain results first | A reply may lead with one to three sentences, then a `---` line and the details, which fold under "Details" (`splitReply`, `ChatMessage`); what the agent did folds under "What I did · N steps" (`TurnRecord`) |
| Say what is happening now | `LiveCaption`: one line that types in, a light passing through it while the step runs, "Just did" under it, and "Still on it · 0:42" after `stillAfterS` |
| Honest waiting | A percentage that moves but never claims 100% before the work does, and a time left that turns into "taking a little longer than usual" past the estimate (`share`, `waitProgress`, `jobProgress`, `batchProgress`, `WaitMeter`, `WaitCard`, `MadeCard`). The host's own pastime goes in `WaitCard`'s `slot`, shown only while pictures or films are made |
| Show the work, not a spinner | The live view opens on real movement and folds to a still when nothing has moved for `foldIdleMs` (`foldStep`, `useLiveFold`, `LiveCard`); the agent's cursor goes where the latest real event points and never runs ahead (`AgentCursor`) |
| Buttons | Two side by side; with an odd count the main answer takes a whole row (`actionSpans`, `WidgetActions`); one column on a phone |
| Approve one exact version | Approving v3 never approves v4; a newer version replaces the card ("Replaced by v4"); the price, when there is one, is on Approve |
| Touch | On a touch-only screen Enter breaks the line and the button sends (`enterAction`); the layout takes Feather's spacious density, so every target is easy to hit |

## Atomic inventory

| Level | Parts |
|---|---|
| Tokens | `--chat-*` in `styles.css` (below) and their `@theme` mappings; `data-tone="1".."6"` → `--chat-id` |
| Atoms | `IconChip`, `NeedsBadge`, `StateMark`, `HonestPercent`, `GeneratingGlow`, `AgentCursor`, `SelectionFrame`, `ClickRipple`, `BoardPort`, `ToneMark` |
| Molecules | `WidgetCard`, `WidgetActions`, `TypeOut`, `LiveCaption`, `TurnProgress`, `TurnRecord`, `ActivityRow`, `SuggestionChips`, `MessageActions`, `MessageReactions`, `AttachmentCard`, `AttachmentTray`, `OwnAnswer`, `StageRail`, `StepChips`, `WaitMeter` |
| Organisms | `QuestionCard`, `VersionApproval`, `StopCard`, `FailedCard`, `NextStepCard`, `WaitCard`, `MadeCard`, `ChatMessage`, `ChatComposer`, `ChatEmpty`, `ChatTurn`, `LiveCard`, `LiveFullscreen`, `LiveWorkspace`, `CheckOverlay`, `LiveBoard`, `BoardCard` |
| Layouts | `ChatLayout` (rail, column, panel; drawer on a phone), `ChatRail`, `ChatColumn` (reading measure, kept at the newest, composer docked) |
| Templates | `ChatTemplate`: the whole experience from the parts above |
| Hooks and context | `ChatProvider`, `useChat`, `useTurn`, `useTyped`, `useElapsed`, `useNow`, `useLiveFold`, `useMedia`, `useSize`, `useMotion` |

Every visible part has a `data-slot` (`chat-…`), every variant or state a `data-variant`, so a brand restyles any of them
through component tokens. Stories: Storybook → Chat.

## The event contract

The host streams `TurnEvent`s; `useTurn(events)` (or `foldTurn`) folds them into one `TurnState` every part reads.

| Event | Effect |
|---|---|
| `{ type: "stage", stage }` | A new stage starts (reading, planning, building, checking, or the host's own); its live line becomes the caption |
| `{ type: "step", step }` | A step of the current stage; folded into activity cards (a failed step that was retried is dropped, repeats fold) |
| `{ type: "note", lines, stage?, kind? }` | Story or fact lines for a stage: they cycle under it every `liveLineMs` |
| `{ type: "say", text }` | What the agent says; its first sentence becomes the caption |
| `{ type: "caption", text, target? }` | What it does right now |
| `{ type: "question", question, choices?, recommended?, lead? }` | One question, at most three one-tap answers |
| `{ type: "suggest", choices }` | What the person might say next, at the end |
| `{ type: "approval", request }` | Approve one exact version |
| `{ type: "wait", label, estimate }` / `{ type: "wait-done" }` | A long step with its measured estimate |
| `{ type: "eta", started, phases }` / `{ type: "eta-phase", id, at }` | A job in phases (times in epoch seconds, estimates in seconds) |
| `{ type: "media", job }` | A picture or film being made (`progress` 0 to 100) |
| `{ type: "movement" }` | The live surface visibly moved: the live view opens |
| `{ type: "result", text }` | The answer |
| `{ type: "stopped", text, resume? }` / `{ type: "error", text }` / `{ type: "end", status }` | How the turn ended |

The live board takes the stored `BoardData` and, optionally, the `BoardWrite`s as they streamed; playback walks the shown
board toward the stored one a person's step at a time (`nextPlayStep`, `playTiming`), faster when far behind, and never ahead.

## Tokens

Every chat token aliases a Feather semantic token, so a brand reaches the chat through its theme. A brand may set any
`--chat-*` itself. `pnpm hygiene` checks that each is defined once, reads only tokens that exist, and is used.

| Token | Default | Role |
|---|---|---|
| `--chat-column`, `--chat-rail`, `--chat-bubble` | `--surface-base`, `--surface-subtle`, `--surface-subtle` | The conversation, the rail, the person's bubble |
| `--chat-widget`, `--chat-widget-control`, `--chat-widget-control-hover` | `--surface-subtle`, `--surface-hover`, `--surface-pressed` | A widget card, and its own secondary buttons and badges (so they stand out from it) |
| `--chat-canvas`, `--chat-canvas-dot` | `--surface-subtle`, `--border-secondary` | The canvas behind artboards and boards, and its dot grid |
| `--chat-artboard`, `--chat-node`, `--chat-node-inset`, `--chat-group`, `--chat-link` | base, raised, subtle, hover surfaces; `--border-primary` | Artboards, board cards, their fields, groups, curves |
| `--chat-agent`, `--chat-agent-ink`, `--chat-agent-soft` | `--primary`, `--primary-foreground`, `--surface-selected` | The agent's marks: cursor tag, selection, click, rings, attention |
| `--chat-person`, `--chat-person-ink`, `--chat-person-soft` | `--info`, `--info-foreground`, `--info-muted` | The person's marks |
| `--chat-cursor-fill`, `--chat-cursor-edge` | `--surface-base`, `--text-primary` | The pointer, readable on any ground |
| `--chat-caption-ink`, `--chat-caption-glint` | `--primary`, a mix toward the background | The live caption and the light passing through it |
| `--chat-state-done` … `--chat-state-skip` | success, primary, tertiary text, destructive, secondary border | Where a step stands |
| `--chat-tone-1` … `--chat-tone-6` | `--chart-1` … `--chart-5`, `--info` | Identity tones on the board |
| `--chat-glow`, `--chat-watch`, `--chat-watch-hint`, `--chat-watch-hint-ink` | primary; inverse surface and text | Work being made; the hint over a watched surface |
| `--chat-media`, `--chat-media-scrim`, `--chat-media-ink` | `--surface-inverse`, `--media-scrim`, `--ink-on-media` | Letterbox, scrim and words on pictures and films |
| `--chat-loop-caret`, `-glint`, `-glow`, `-scan`, `-scan-slow` | multiples of `--duration-large` / `--duration-slow` | The only durations outside the six: loading loops (visual system §10), so the brand's pace reaches them |
| `--chat-column-max`, `--chat-widget-max`, `--chat-rail-width`, `--chat-panel-width`, `--chat-composer-max`, `--chat-still-max`, `--chat-tag-max`, `--chat-attachment-width`, `--chat-board-card`, `--chat-live-height`, `--chat-media-tile`, `--chat-dot-gap`, `--chat-dot-size` | rem or spacing steps | The measures of the layout |

Words and pacing are the host's too: `ChatProvider words` (every string, `ChatWords`; a language or a product's voice)
and `timing` (`ChatTiming`: caption and board typing speed, the reply's typing limit, "still on it", the live line's
cycle, the fold's idle time, when a wait shows, how long Copied shows).

## Where it meets the rest of Feather

- It is built on `feather-react`: `Button`, `Badge`, `Input`, `Textarea`, `Progress`, `Dialog`, `Sheet`, `Tooltip`,
  `WhyDisclosure`, `Icon` and `themeMotion`. Nothing is duplicated; the chat adds only what Feather lacked.
- `VersionApproval` is not Feather's `Approval`: that organism renders an IR approval node (approve or reject a decision);
  this one is the chat's version-exact gate with a preview and a price. Use `Approval` when a caller sends IR.
- `ChatComposer` is not the Living Page's `Composer`: that one is a website's single input with its required AI disclosure;
  this one is a product's chat input with attachments, the host's controls and Stop.
- `feather-living`'s `TurnEvent` is the Living Page's word-by-word stream; the chat's is a working agent's stages and steps.

## Left out on purpose

Product parts stay in the products: the waiting game itself (the chat gives it a slot), voice mode, the language and
string overlays, media, zip and code viewers, comment pins, the brand hub, pilot and billing cards, and every model,
storage and network call.
