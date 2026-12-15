import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"
import { approvalRequest } from "../../test/fixtures"
import { NextStepCard } from "./next-step-card"
import { QuestionCard } from "./question-card"
import { FailedCard, StopCard } from "./stop-card"
import { VersionApproval } from "./version-approval"
import { MadeCard, WaitCard } from "./wait-card"

const meta = {
  title: "Chat/Organisms/QuestionCard",
  component: QuestionCard,
  tags: ["autodocs"],
  parameters: { docs: { description: { component: "The agent asks one thing it cannot decide alone: one plain question, one-tap answers with the recommended one first, and the person's own words below. Answered, it shrinks to the answer." } } },
  args: {
    question: "Should the page feel warm or cool?",
    lead: "Your logo works with both.",
    choices: [{ label: "Warm", send: "warm" }, { label: "Cool", send: "cool" }, { label: "Let me see both", send: "both" }],
    recommended: "warm",
    onAnswer: fn(),
  },
} satisfies Meta<typeof QuestionCard>

export default meta
type Story = StoryObj<typeof meta>

export const Asking: Story = {}
export const Answered: Story = { args: { answered: "warm" } }

/** Approve exactly this version: the preview, what it makes final, and the price on Approve. */
export const Approval: Story = { render: () => <VersionApproval request={approvalRequest} onApprove={fn()} onChanges={fn()} /> }
export const Approved: Story = { render: () => <VersionApproval request={approvalRequest} state="approved" /> }
export const Superseded: Story = { render: () => <VersionApproval request={approvalRequest} state="superseded" supersededBy="v4" /> }

export const Stopped: Story = { render: () => <StopCard text="I stopped after the header. The hero is next." onResume={fn()} /> }
export const Failed: Story = { render: () => <FailedCard onRetry={fn()} /> }

/** One thing at a time, in a guided flow. */
export const NextText: Story = { render: () => <NextStepCard step={2} of={5} kind="text" title="What is the business called?" lead="It goes in the header and the page title." onSave={fn()} onSkip={fn()} onSuggest={fn()} /> }
export const NextChoices: Story = { render: () => <NextStepCard step={3} of={5} kind="choices" title="Who is it for?" choices={[{ label: "Families", send: "families" }, { label: "Students", send: "students" }, { label: "Companies", send: "companies" }]} onSave={fn()} onSkip={fn()} /> }
export const NextImage: Story = { render: () => <NextStepCard step={4} of={5} kind="image" title="Add your logo" onFile={fn()} onSkip={fn()} /> }
export const NextApprove: Story = { render: () => <NextStepCard step={5} of={5} kind="approve" title="Use this summary for the page?" lead="You can change it later." onSave={fn()} onSkip={fn()} /> }

/** Waiting honestly on a long step, a phased job, and a batch being made (with room for the host's own pastime). */
export const Waiting: Story = { render: () => <WaitCard wait={{ label: "Rendering the page", estimate: 60, seq: 1 }} /> }
/** A job in phases, 20 seconds into its second phase (at a fixed time, so the picture holds still). */
export const WaitingPhases: Story = {
  render: () => <WaitCard now={50000} eta={{ started: 0, phases: [{ id: "a", label: "Writing the script", estimate: 30 }, { id: "b", label: "Recording the voice", estimate: 60 }], at: { a: 0, b: 30 } }} />,
}
export const WaitingMedia: Story = {
  render: () => (
    <WaitCard
      media={{ a: { id: "a", kind: "image", state: "making", progress: 40 }, b: { id: "b", kind: "image", state: "queued" } }}
      slot={<div className="flex h-24 items-center justify-center bg-surface-hover type-caption text-fg-secondary">The host's game or tips go here</div>}
    />
  ),
}
export const Made: Story = {
  render: () => <MadeCard jobs={[{ id: "a", kind: "image", state: "making", progress: 62 }, { id: "b", kind: "image", state: "queued" }, { id: "c", kind: "image", state: "failed" }]} />,
}
export const MadeDone: Story = { render: () => <MadeCard jobs={[{ id: "a", kind: "image", state: "done" }, { id: "b", kind: "image", state: "done" }]} onContinue={fn()} /> }
