import * as React from "react"
import { mergeTiming, type ChatTiming } from "./core/timing"
import { mergeWords, type ChatWords, type DeepPartial } from "./core/words"

type ChatContextValue = { words: ChatWords; timing: ChatTiming }

const ChatContext = React.createContext<ChatContextValue>({ words: mergeWords(), timing: mergeTiming() })

export interface ChatProviderProps {
  /** The host's words over the defaults (a language, a product's voice). */
  words?: DeepPartial<ChatWords>
  /** The host's pacing over the defaults. */
  timing?: Partial<ChatTiming>
  children: React.ReactNode
}

/** Gives every chat part below it the host's words and pacing. Optional: without it the defaults apply. */
export function ChatProvider({ words, timing, children }: ChatProviderProps) {
  const value = React.useMemo(() => ({ words: mergeWords(words), timing: mergeTiming(timing) }), [words, timing])
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

/** The chat's words and pacing, from the nearest ChatProvider (or the defaults). */
export function useChat(): ChatContextValue {
  return React.useContext(ChatContext)
}
