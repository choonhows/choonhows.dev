import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUp, RotateCcw } from 'lucide-react'

type Turn = { role: 'user' | 'assistant'; content: string }
type Status = 'idle' | 'answering' | 'error'

const CHAT_URL: string | undefined = import.meta.env.VITE_CHAT_API_URL
const MAX_CHARS = 500
const MAX_TURNS_SENT = 11

const exampleQuestions = [
  'What has Chrislyr built with AI?',
  'Which project shows his backend skills?',
  'Is he available for part-time work?',
  'What did he test at HagWOW?',
]

// Split the model's trailing "Sources: a; b" line off the answer.
function splitSources(text: string): { body: string; sources: string[] } {
  const match = text.match(/\n?\s*Sources:\s*(.*)\s*$/i)
  if (!match || match.index === undefined) return { body: text.trimEnd(), sources: [] }
  const sources = match[1]
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s && s.toLowerCase() !== 'none')
  return { body: text.slice(0, match.index).trimEnd(), sources }
}

// While streaming, hide a half-written "Sources:" line instead of flashing it.
function visibleWhileStreaming(text: string) {
  const at = text.search(/\n\s*S(o(u(r(c(e(s(:.*)?)?)?)?)?)?)?\s*$/i)
  return at === -1 ? text : text.slice(0, at)
}

type Props = {
  avatarSrc: string
  sourceTargets: string[]
  onOpenSource: (source: string) => void
}

export function AskSection({ avatarSrc, sourceTargets, onOpenSource }: Props) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorText, setErrorText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const threadRef = useRef<HTMLOListElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  useEffect(() => {
    const thread = threadRef.current
    if (thread) thread.scrollTop = thread.scrollHeight
  }, [turns, status])

  const ask = async (question: string, history: Turn[] = turns) => {
    const text = question.trim()
    if (!text || status === 'answering') return
    if (!CHAT_URL) {
      setStatus('error')
      setErrorText('The assistant is offline right now. Email me at cjtan2406@gmail.com instead.')
      return
    }

    const sent: Turn[] = [...history, { role: 'user' as const, content: text }].slice(-MAX_TURNS_SENT)
    if (sent[0].role !== 'user') sent.shift()
    setTurns([...history, { role: 'user' as const, content: text }, { role: 'assistant' as const, content: '' }])
    setDraft('')
    setStatus('answering')
    setErrorText('')

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: sent }),
        signal: controller.signal,
      })

      if (!response.ok || !response.body) {
        throw new Error(response.status === 429 ? 'rate_limited' : 'failed')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let answer = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        answer += decoder.decode(value, { stream: true })
        if (answer.includes('[[error]]')) throw new Error('failed')
        setTurns((current) => [...current.slice(0, -1), { role: 'assistant', content: answer }])
      }
      if (!answer.trim()) throw new Error('failed')
      setStatus('idle')
    } catch (error) {
      if (controller.signal.aborted) return
      setTurns((current) => (current.at(-1)?.role === 'assistant' ? current.slice(0, -1) : current))
      setStatus('error')
      setErrorText(
        error instanceof Error && error.message === 'rate_limited'
          ? 'That was a lot of questions in a row. Wait a minute, then try again.'
          : "I couldn't get an answer just now. Try again, or email cjtan2406@gmail.com.",
      )
    }
  }

  const retry = () => {
    const lastQuestion = turns.at(-1)
    if (lastQuestion?.role !== 'user') return
    void ask(lastQuestion.content, turns.slice(0, -1))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void ask(draft)
  }

  const reset = () => {
    abortRef.current?.abort()
    setTurns([])
    setStatus('idle')
    setErrorText('')
    inputRef.current?.focus()
  }

  const hasThread = turns.length > 0
  const lastIndex = turns.length - 1

  return (
    <div className="ask-panel reveal">
      <div className="ask-intro">
        <img className="ask-avatar" src={avatarSrc} alt="" width={40} height={40} />
        <p>
          Ask anything about my projects, skills or experience. Answers come only from my CV and the work on this page.
        </p>
      </div>

      {!hasThread && (
        <div className="ask-examples">
          <span className="ask-examples-label" id="ask-examples-label">Try asking</span>
          <ul aria-labelledby="ask-examples-label">
            {exampleQuestions.map((question) => (
              <li key={question}>
                <button type="button" onClick={() => void ask(question)}>{question}</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasThread && (
        <ol className="ask-thread" ref={threadRef} aria-live="polite" aria-busy={status === 'answering'}>
          {turns.map((turn, index) => {
            if (turn.role === 'user') {
              return (
                <li className="ask-question" key={index}>
                  <p>{turn.content}</p>
                </li>
              )
            }

            const streaming = status === 'answering' && index === lastIndex
            if (streaming && !turn.content) {
              return (
                <li className="ask-answer is-thinking" key={index}>
                  <img className="ask-avatar" src={avatarSrc} alt="" width={32} height={32} />
                  <div>
                    <p className="ask-thinking"><span className="ask-spinner" aria-hidden="true" />Thinking…</p>
                    <span className="ask-skeleton" aria-hidden="true" />
                    <span className="ask-skeleton is-short" aria-hidden="true" />
                  </div>
                </li>
              )
            }

            const { body, sources } = streaming
              ? { body: visibleWhileStreaming(turn.content), sources: [] }
              : splitSources(turn.content)
            return (
              <li className="ask-answer" key={index}>
                <img className="ask-avatar" src={avatarSrc} alt="" width={32} height={32} />
                <div>
                  <p className="ask-answer-text">{body}</p>
                  {sources.length > 0 && (
                    <div className="ask-sources">
                      <span>Sources</span>
                      <ul>
                        {sources.map((source) =>
                          sourceTargets.includes(source) ? (
                            <li key={source}>
                              <button type="button" onClick={() => onOpenSource(source)}>{source}</button>
                            </li>
                          ) : (
                            <li key={source}><span>{source}</span></li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {status === 'error' && (
        <div className="ask-error" role="alert">
          <p>{errorText}</p>
          {turns.at(-1)?.role === 'user' && CHAT_URL && (
            <button type="button" onClick={retry}>Try again</button>
          )}
        </div>
      )}

      <form className="ask-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="ask-input">Your question</label>
        <input
          id="ask-input"
          ref={inputRef}
          type="text"
          value={draft}
          maxLength={MAX_CHARS}
          autoComplete="off"
          enterKeyHint="send"
          placeholder={hasThread ? 'Ask a follow-up' : 'Ask about my work'}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button className="ask-send" type="submit" aria-label="Send question" disabled={!draft.trim() || status === 'answering'}>
          <ArrowUp size={18} />
        </button>
      </form>

      <div className="ask-footer">
        <span>Answers by Claude. They can be wrong; the CV is the source of truth.</span>
        {hasThread && (
          <button type="button" onClick={reset}><RotateCcw size={14} /> New conversation</button>
        )}
      </div>
    </div>
  )
}
