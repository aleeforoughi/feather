import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"
import { ChatComposer } from "../organisms/chat-composer"
import { ChatMessage } from "../organisms/chat-message"
import { ChatColumn, ChatLayout, ChatRail } from "./chat-layout"

const threads = [
  { id: "a", title: "Bakery landing page", at: Date.now() - 120000, busy: true },
  { id: "b", title: "Spring menu", at: Date.now() - 86400000 * 2 },
  { id: "c", title: "Logo ideas", at: Date.now() - 86400000 * 9 },
]

const meta = {
  title: "Chat/Layouts/ChatLayout",
  component: ChatLayout,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen", docs: { description: { component: "The chat's page: the rail, the conversation and the work panel side by side on a wide screen; on a phone the rail is a drawer and every target takes the spacious density on touch." } } },
  args: {
    rail: <ChatRail threads={threads} active="a" onPick={fn()} onNew={fn()} />,
    children: (
      <ChatColumn composer={<ChatComposer value="" onChange={fn()} onSend={fn()} />}>
        <ChatMessage from="person" text="Make me a landing page for my bakery." />
        <ChatMessage from="agent" text="Here it is: a header, a hero and one button to order." />
      </ChatColumn>
    ),
  },
  decorators: [(Story) => <div className="h-dvh min-h-96">{Story()}</div>],
} satisfies Meta<typeof ChatLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Column: Story = {}
export const WithPanel: Story = { args: { panel: <div className="flex size-full items-center justify-center bg-chat-canvas type-body-sm text-fg-secondary">The live work</div> } }
export const Rail: Story = { render: () => <div className="h-96 w-72"><ChatRail threads={threads} active="a" onPick={fn()} onNew={fn()} /></div> }
