import * as React from "react"
import { cn } from "@aleeforoughi/feather-react"
import type { ActivityOptions } from "../../core/activity"
import type { TurnState } from "../../core/turn"
import { LiveCaption } from "../molecules/live-caption"
import { SuggestionChips } from "../molecules/suggestion-chips"
import { TurnProgress, TurnRecord, type KindIcons } from "../molecules/turn-progress"
import { ChatMessage } from "./chat-message"
import { QuestionCard } from "./question-card"
import { FailedCard, StopCard } from "./stop-card"
import { VersionApproval } from "./version-approval"
import { MadeCard, WaitCard } from "./wait-card"

export interface ChatTurnProps {
  /** The turn, folded from its events (useTurn). */
  turn: TurnState
  /** Labels for the host's stage ids. */
  stageLabel?: (stage: string) => string
  icons?: KindIcons
  options?: ActivityOptions
  /** The person answered a question, picked a suggestion or typed their own: send it as their message. */
  onSend?: (text: string) => void
  onApprove?: (version: string) => void
  onChanges?: () => void
  onResume?: () => void
  onRetry?: () => void
  /** Carry on once pictures and films are made. */
  onContinue?: () => void
  /** Something to do while pictures or films are made (WaitCard's slot). */
  waitSlot?: React.ReactNode
  /** The live view of the turn (a LiveCard), shown once the work really moves. */
  live?: React.ReactNode
  /** Type the result out (a new turn); false for history. */
  animate?: boolean
  /** Render the reply's words yourself (markdown). */
  render?: (text: string) => React.ReactNode
  className?: string
}

/**
 * The agent's whole turn, in the order a person needs it: while it runs, one live caption, the stage at work and the live
 * view; when it needs the person, the one question or approval; while it waits, an honest wait; and at the end the answer
 * first, what it did folded under it, and what to say next. Never a silent stop: a stop or a failure always says so.
 */
export function ChatTurn({ turn, stageLabel, icons, options, onSend, onApprove, onChanges, onResume, onRetry, onContinue, waitSlot, live, animate = true, render, className }: ChatTurnProps) {
  const running = !turn.end
  const jobs = Object.values(turn.media ?? {})
  const making = jobs.some((j) => j.state === "queued" || j.state === "making")
  return (
    <div data-slot="chat-turn" data-variant={turn.end ?? "running"} className={cn("flex min-w-0 flex-col gap-4", className)}>
      {running && turn.caption ? <LiveCaption text={turn.caption.text} seq={turn.caption.seq} prev={turn.prevCaption} running={!turn.question && !turn.approval} /> : null}
      {turn.live ? live : null}
      {running && !turn.question && !turn.approval ? <TurnProgress turn={turn} stageLabel={stageLabel} icons={icons} options={options} /> : null}
      {running && (turn.wait || turn.eta || making) ? <WaitCard wait={turn.wait} eta={turn.eta} media={making ? turn.media : undefined} slot={waitSlot} /> : null}
      {jobs.length && !making ? <MadeCard jobs={jobs} onContinue={running ? undefined : onContinue} /> : null}
      {turn.question ? <QuestionCard question={turn.question.question} lead={turn.question.lead} choices={turn.question.choices} recommended={turn.question.recommended} onAnswer={onSend} /> : null}
      {turn.approval ? <VersionApproval request={turn.approval} onApprove={onApprove} onChanges={onChanges} /> : null}
      {turn.result ? (
        <ChatMessage from="agent" text={turn.result.text} animate={animate} render={render}>
          <TurnRecord turn={turn} running={running} stageLabel={stageLabel} icons={icons} options={options} />
        </ChatMessage>
      ) : !running ? (
        <TurnRecord turn={turn} running={false} stageLabel={stageLabel} icons={icons} options={options} />
      ) : null}
      {turn.stopped || turn.end === "stopped" ? <StopCard text={turn.stopped?.text ?? ""} onResume={turn.stopped?.resume && onSend ? () => onSend(turn.stopped!.resume!) : onResume} /> : null}
      {turn.end === "failed" || turn.end === "lost" ? <FailedCard onRetry={onRetry} /> : null}
      {!running && turn.suggest?.length && onSend ? <SuggestionChips choices={turn.suggest} onPick={(c) => onSend(c.send)} /> : null}
    </div>
  )
}
