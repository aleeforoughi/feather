import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"
import { Check, FilePen, FileText, Lightbulb, Palette, Rocket, Search } from "lucide-react"
import { useTurn } from "../../hooks"
import type { TurnEvent } from "../../core/turn"
import { runningEvents, stageLabel, turnEvents } from "../../test/fixtures"
import { ChatComposer } from "./chat-composer"
import { ChatEmpty } from "./chat-empty"
import { ChatMessage } from "./chat-message"
import { ChatTurn } from "./chat-turn"

const icons = { read: FileText, search: Search, edit: FilePen, check: Check }

const meta = {
  title: "Chat/Organisms/ChatMessage",
  component: ChatMessage,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: "One message. The person's in a bubble at the end; the agent's in plain text at full measure, leading with the answer, its details folded under a line." } } },
  args: { from: "agent", text: "Your page is ready.\n\n---\n\nI used the two warm colours from the logo and kept one call to action." },
} satisfies Meta<typeof ChatMessage>

export default meta
type Story = StoryObj<typeof meta>

export const Agent: Story = {}
export const Person: Story = { args: { from: "person", text: "Make me a landing page for my bakery.", onRerun: fn(), attachments: [{ id: "1", name: "logo.png", kind: "image", size: "18 KB" }] } }
export const Typing: Story = { args: { animate: true } }
export const WithReactions: Story = { args: { reactions: [{ emoji: "❤️", by: "person" }], onReact: fn() } }

function Turn({ events }: { events: TurnEvent[] }) {
  const turn = useTurn(events)
  return <ChatTurn turn={turn} stageLabel={stageLabel} icons={icons} onSend={fn()} onApprove={fn()} onChanges={fn()} onRetry={fn()} />
}

/** A turn while it runs: the live caption, the stage at work, its steps. */
export const TurnRunning: Story = { render: () => <Turn events={runningEvents} /> }
/** The finished turn: the answer first, what it did folded under it, what to say next. */
export const TurnDone: Story = { render: () => <Turn events={turnEvents} /> }
/** The turn waits for the person. */
export const TurnQuestion: Story = {
  render: () => <Turn events={[...runningEvents, { type: "question", question: "Should the button say Order or Visit?", choices: [{ label: "Order", send: "Order" }, { label: "Visit", send: "Visit" }], recommended: "Order" }]} />,
}
export const TurnFailed: Story = { render: () => <Turn events={[...runningEvents, { type: "error", text: "upstream 502" }, { type: "end", status: "failed" }]} /> }
export const TurnStopped: Story = { render: () => <Turn events={[...runningEvents, { type: "stopped", text: "I stopped after the header.", resume: "Carry on with the hero" }, { type: "end", status: "stopped" }]} /> }

/** Replays the turn's events at a steady pace. */
export const TurnReplay: Story = {
  render: function Replay() {
    const [n, setN] = React.useState(1)
    React.useEffect(() => {
      if (n >= turnEvents.length) return
      const id = window.setTimeout(() => setN((x) => x + 1), 1400)
      return () => window.clearTimeout(id)
    }, [n])
    return <Turn events={turnEvents.slice(0, n)} />
  },
}

export const Composer: Story = {
  render: function Composer() {
    const [value, setValue] = React.useState("")
    return <ChatComposer value={value} onChange={setValue} onSend={() => setValue("")} onAttach={fn()} attachments={[{ id: "1", name: "brief.pdf", kind: "file", size: "240 KB" }]} onRemoveAttachment={fn()} maxAttachments={5} />
  },
}
export const ComposerRunning: Story = { render: () => <ChatComposer value="" onChange={fn()} onSend={fn()} running onStop={fn()} /> }

export const Empty: Story = {
  render: () => (
    <ChatEmpty
      onPick={fn()}
      starters={[
        { label: "A landing page", send: "Make a landing page", hint: "For a shop, a launch, an event", icon: Rocket },
        { label: "A brand", send: "Make a brand", hint: "Colours, type and a logo", icon: Palette },
        { label: "An idea", send: "Help me with an idea", icon: Lightbulb },
      ]}
    />
  ),
}
