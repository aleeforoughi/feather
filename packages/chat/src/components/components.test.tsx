import * as React from "react"
import { describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { ChatProvider } from "../context"
import { foldTurn } from "../core/turn"
import { approvalRequest, board, turnEvents } from "../test/fixtures"
import { AgentCursor } from "./atoms/agent-cursor"
import { WidgetActions, WidgetCard } from "./molecules/widget-card"
import { LiveCaption } from "./molecules/live-caption"
import { TurnRecord } from "./molecules/turn-progress"
import { ChatComposer } from "./organisms/chat-composer"
import { ChatMessage } from "./organisms/chat-message"
import { ChatTurn } from "./organisms/chat-turn"
import { LiveBoard } from "./organisms/live-board"
import { QuestionCard } from "./organisms/question-card"
import { WaitCard } from "./organisms/wait-card"
import { VersionApproval } from "./organisms/version-approval"

describe("WidgetCard", () => {
  it("names itself by its title and says when it needs the person", () => {
    render(<WidgetCard title="Pick one" needs />)
    expect(screen.getByRole("region", { name: "Pick one" })).toBeTruthy()
    expect(screen.getByText("Needs your answer")).toBeTruthy()
  })

  it("gives the main answer a whole row when the count is odd", () => {
    const { container } = render(
      <WidgetActions>
        <button>A</button>
        <button>B</button>
        <button>C</button>
      </WidgetActions>
    )
    expect([...container.querySelectorAll('[data-slot="chat-widget-action"]')].map((e) => e.getAttribute("data-variant"))).toEqual(["wide", "half", "half"])
  })
})

describe("QuestionCard", () => {
  it("puts the recommended answer first and sends a choice", () => {
    const onAnswer = vi.fn()
    render(<QuestionCard question="Warm or cool?" choices={[{ label: "Cool", send: "cool" }, { label: "Warm", send: "warm" }]} recommended="warm" onAnswer={onAnswer} own={false} />)
    const buttons = screen.getAllByRole("button")
    expect(buttons[0]!.textContent).toContain("Warm")
    expect(buttons[0]!.textContent).toContain("Recommended")
    fireEvent.click(buttons[1]!)
    expect(onAnswer).toHaveBeenCalledWith("cool")
  })

  it("shrinks to the answer once answered", () => {
    render(<QuestionCard question="Warm or cool?" choices={[{ label: "Warm", send: "warm" }]} answered="warm" />)
    expect(screen.getByText("Answered: Warm")).toBeTruthy()
    expect(screen.queryByRole("button")).toBeNull()
  })
})

describe("VersionApproval", () => {
  it("approves exactly its version and shows the price on Approve", () => {
    const onApprove = vi.fn()
    render(<VersionApproval request={approvalRequest} onApprove={onApprove} />)
    const approve = screen.getByRole("button", { name: /Approve/ })
    expect(approve.textContent).toContain("$4.20")
    fireEvent.click(approve)
    expect(onApprove).toHaveBeenCalledWith("v3")
  })

  it("says it was replaced, and offers nothing to approve", () => {
    render(<VersionApproval request={approvalRequest} state="superseded" supersededBy="v4" />)
    expect(screen.getByText("Replaced by v4")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Approve/ })).toBeNull()
  })
})

describe("ChatMessage", () => {
  it("leads with the answer and folds the details", () => {
    render(<ChatMessage from="agent" text={"Done.\n\n---\n\nThe long story."} actions={false} />)
    const toggle = screen.getByRole("button", { name: /Details/ })
    expect(toggle.getAttribute("aria-expanded")).toBe("false")
    fireEvent.click(toggle)
    expect(toggle.getAttribute("aria-expanded")).toBe("true")
  })
})

describe("ChatComposer", () => {
  it("sends on Enter and keeps Shift+Enter for a new line", () => {
    const onSend = vi.fn()
    render(<ChatComposer value="Hello" onChange={() => {}} onSend={onSend} />)
    const field = screen.getByRole("textbox")
    fireEvent.keyDown(field, { key: "Enter", shiftKey: true })
    expect(onSend).not.toHaveBeenCalled()
    fireEvent.keyDown(field, { key: "Enter" })
    expect(onSend).toHaveBeenCalledTimes(1)
  })

  it("turns Send into Stop while the agent works, and refuses an empty message", () => {
    const onStop = vi.fn()
    const { rerender } = render(<ChatComposer value="" onChange={() => {}} onSend={() => {}} />)
    expect((screen.getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(true)
    rerender(<ChatComposer value="" onChange={() => {}} onSend={() => {}} running onStop={onStop} />)
    fireEvent.click(screen.getByRole("button", { name: "Stop" }))
    expect(onStop).toHaveBeenCalled()
  })

  it("speaks the host's words", () => {
    render(
      <ChatProvider words={{ composer: { send: "Senden" } }}>
        <ChatComposer value="x" onChange={() => {}} onSend={() => {}} />
      </ChatProvider>
    )
    expect(screen.getByRole("button", { name: "Senden" })).toBeTruthy()
  })
})

describe("LiveCaption", () => {
  it("announces the whole line and says how long it has been on it", () => {
    vi.useFakeTimers()
    render(
      <ChatProvider timing={{ stillAfterS: 2 }}>
        <LiveCaption text="Drawing the header" seq={1} prev="Read the brief" />
      </ChatProvider>
    )
    expect(screen.getByText("Drawing the header")).toBeTruthy()
    expect(screen.getByText("Just did: Read the brief")).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByText(/Still on it · 0:0/)).toBeTruthy()
    vi.useRealTimers()
  })
})

describe("turns", () => {
  it("counts every step in the record", () => {
    render(<TurnRecord turn={foldTurn(turnEvents)} />)
    expect(screen.getByRole("button", { name: /What I did · 5 steps/ })).toBeTruthy()
  })

  it("shows the answer, its record and the next steps when the turn is done", () => {
    const onSend = vi.fn()
    render(<ChatTurn turn={foldTurn(turnEvents)} onSend={onSend} animate={false} />)
    expect(screen.getByText(/Your landing page is ready/)).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Make it darker" }))
    expect(onSend).toHaveBeenCalledWith("Make it darker")
  })

  it("never stops silently", () => {
    render(<ChatTurn turn={foldTurn([{ type: "stage", stage: "build" }, { type: "end", status: "failed" }])} onRetry={() => {}} />)
    expect(screen.getAllByText("I couldn't finish that one.").length).toBeGreaterThan(0)
    expect(screen.getByRole("button", { name: /Try again/ })).toBeTruthy()
  })
})

describe("LiveBoard", () => {
  it("shows the stored board at once when not playing, page by page", () => {
    render(<LiveBoard data={board} play={false} />)
    expect(screen.getByText("Mara")).toBeTruthy()
    expect(screen.getByText("Funny when tired")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: /Places/ }))
    expect(screen.getByText("The bakery")).toBeTruthy()
  })

  it("plays from an empty board toward the stored one", () => {
    vi.useFakeTimers()
    render(<LiveBoard data={board} />)
    expect(screen.queryByText("Mara")).toBeNull()
    for (let i = 0; i < 60; i++) {
      act(() => {
        vi.advanceTimersByTime(4000)
      })
    }
    expect(screen.getAllByText("Mara").length).toBeGreaterThan(0)
    vi.useRealTimers()
  })
})

describe("WaitCard", () => {
  it("follows a phased job in epoch seconds: the phase it is in, its share and the time left", () => {
    render(<WaitCard now={50000} eta={{ started: 0, phases: [{ id: "a", label: "Writing", estimate: 30 }, { id: "b", label: "Recording", estimate: 60 }], at: { a: 0, b: 30 } }} />)
    expect(screen.getAllByText("Recording").length).toBeGreaterThan(0)
    expect(screen.getByText("55.55%")).toBeTruthy()
    expect(screen.getByText("about 40 s left")).toBeTruthy()
  })
})

describe("React", () => {
  it("is the one React", () => {
    expect(React.version.startsWith("19")).toBe(true)
  })
})

describe("AgentCursor", () => {
  // jsdom has no layout: give the overlay and the tag their sizes by slot.
  const sized = (overlay: number, tagWidth: number) => {
    const slot = (el: HTMLElement) => el.getAttribute("data-slot")
    const cw = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
      return slot(this) === "chat-cursor-layer" ? overlay : 0
    })
    const sw = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(function (this: HTMLElement) {
      return slot(this) === "chat-cursor-tag" ? tagWidth : 0
    })
    return () => {
      cw.mockRestore()
      sw.mockRestore()
    }
  }
  const tagOf = (c: HTMLElement) => c.querySelector<HTMLElement>("[data-slot=chat-cursor-tag]")!

  it("keeps the tag after the pointer where it fits", () => {
    const restore = sized(300, 120)
    const { container } = render(<AgentCursor to={{ x: 40, y: 20 }} />)
    expect(tagOf(container).getAttribute("data-variant")).toBe("after")
    expect(tagOf(container).style.maxWidth).toBe("")
    restore()
  })

  it("flips the tag before the pointer near the end edge, so the frame never cuts it", () => {
    const restore = sized(300, 120)
    const { container } = render(<AgentCursor to={{ x: 250, y: 20 }} />)
    expect(tagOf(container).getAttribute("data-variant")).toBe("before")
    expect(tagOf(container).style.maxWidth).toBe("")
    restore()
  })

  it("truncates to the roomier side when neither fits", () => {
    const restore = sized(100, 300)
    const { container } = render(<AgentCursor to={{ x: 30, y: 20 }} />)
    expect(tagOf(container).getAttribute("data-variant")).toBe("after")
    expect(tagOf(container).style.maxWidth).toBe("min(var(--chat-tag-max), 54px)")
    restore()
  })
})
