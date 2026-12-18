import { useContext, useLayoutEffect } from 'react'
import { MyContext } from './MyContext'
import Chat from './Chat'
import Icon from './Icon'
import './ChatWindow.css'

const starters = [
  [
    'code',
    'Code',
    'Debug a Python function',
    'Help me debug this Python function. Explain the issue and suggest a fix:\n\n',
  ],
  [
    'write',
    'Write',
    'Draft a cover letter',
    'Draft a concise cover letter for a software engineering internship. Ask about my experience first.',
  ],
  [
    'bulb',
    'Brainstorm',
    'Find project ideas',
    'Suggest five original portfolio projects using React, Python and MySQL.',
  ],
  [
    'book',
    'Learn',
    'Explain a concept',
    'Explain how neural networks learn, using a simple everyday example.',
  ],
]

function Welcome() {
  const { setDraft, input, busy } = useContext(MyContext)
  return (
    <div className="starters">
      {starters.map(([icon, title, subtitle, prompt]) => (
        <button
          key={title}
          disabled={!!busy}
          onClick={() => {
            setDraft(prompt)
            input.current?.focus()
          }}
        >
          <span className={icon}>
            <Icon name={icon} size={18} />
          </span>
          <Icon name="arrow" size={16} />
          <strong>{title}</strong>
          <small>{subtitle}</small>
        </button>
      ))}
    </div>
  )
}

export default function ChatWindow() {
  const {
    theme,
    toggleTheme,
    open,
    setOpen,
    threads,
    id,
    messages,
    busy,
    error,
    setError,
    draft,
    setDraft,
    send,
    input,
    select,
  } = useContext(MyContext)
  const empty = !messages.length
  const title =
    threads.find((t) => t.threadId === id)?.title || messages[0]?.content
  useLayoutEffect(() => {
    const el = input.current
    el.style.height = 'auto'
    el.style.height = el.scrollHeight + 'px'
  }, [draft, input, empty])
  function download() {
    const text = messages
      .map((m) => (m.role === 'user' ? 'You' : 'SnehGPT') + '\n' + m.content)
      .join('\n\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = 'SnehGPT-chat.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <main>
      <header>
        {!open && (
          <button
            className="icon"
            aria-label="Open sidebar"
            onClick={() => setOpen(true)}
          >
            <Icon name="panel" />
          </button>
        )}
        <div className="heading">
          {title || (
            <span className={'word ' + (open ? 'hide' : '')}>SnehGPT</span>
          )}
        </div>
        {!empty && (
          <button
            className="icon"
            disabled={!!busy}
            aria-label="Download chat"
            title="Download chat"
            onClick={download}
          >
            <Icon name="download" />
          </button>
        )}
        <button
          className="icon mobile"
          aria-label="New conversation"
          disabled={!!busy}
          onClick={() => select()}
        >
          <Icon name="plus" />
        </button>
        <button
          className="icon theme"
          aria-label={
            'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' mode'
          }
          title="Switch theme"
          onClick={toggleTheme}
        >
          <Icon name={theme === 'light' ? 'moon' : 'sun'} />
        </button>
      </header>
      <div className={empty ? 'stage empty' : 'stage'}>
        {!empty && <Chat />}
        <div className="compose">
          {empty && (
            <div className="welcome">
              <img src="/bloom.svg" alt="" />
              <h1>How can I help today?</h1>
            </div>
          )}
          {error && (
            <div role="alert">
              {error}
              <button
                className="icon"
                aria-label="Dismiss error"
                onClick={() => setError('')}
              >
                <Icon name="close" />
              </button>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <textarea
              aria-label="Message SnehGPT"
              ref={input}
              rows={1}
              maxLength={32000}
              placeholder="Ask SnehGPT anything…"
              value={draft}
              readOnly={!!busy}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault()
                  send()
                }
              }}
            />
            <div className="tools">
              <Icon name="spark" size={17} />
              Gemini
              <button
                type="submit"
                aria-label="Send message"
                disabled={!draft.trim() || !!busy}
              >
                <Icon name="up" size={22} />
              </button>
            </div>
          </form>
          {empty && <Welcome />}
        </div>
      </div>
      <footer>
        {busy === 'loading'
          ? 'Opening chat…'
          : 'SnehGPT can make mistakes. Check important information.'}
      </footer>
    </main>
  )
}
