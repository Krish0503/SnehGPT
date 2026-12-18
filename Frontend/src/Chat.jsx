import { useContext, useEffect, useRef, useState } from 'react'
import { MyContext } from './MyContext'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import Icon from './Icon'
import './Chat.css'

function Copy({ text }) {
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (status) {
      const timer = setTimeout(() => setStatus(''), 2000)
      return () => clearTimeout(timer)
    }
  }, [status])
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Copied')
    } catch {
      setStatus('Select text to copy')
    }
  }
  return (
    <button className="copy" aria-label="Copy text" onClick={copy}>
      <Icon name={status === 'Copied' ? 'check' : 'copy'} size={15} />
      {status}
    </button>
  )
}

function Code({ children }) {
  const ref = useRef(null)
  const [text, setText] = useState('')
  useEffect(() => {
    setText(ref.current.textContent)
  }, [children])
  return (
    <div className="snippet">
      <Copy text={text} />
      <pre ref={ref}>{children}</pre>
    </div>
  )
}
const components = { pre: Code, img: ({ alt }) => <span>{alt}</span> }
export default function Chat() {
  const { messages, busy, id } = useContext(MyContext)
  const feed = useRef(null)
  useEffect(() => {
    const el = feed.current
    const last = el.lastElementChild
    el.scrollTop =
      last?.offsetHeight > el.clientHeight ? last.offsetTop : el.scrollHeight
  }, [messages, busy, id])
  return (
    <section
      className="feed"
      ref={feed}
      aria-label="Messages"
      aria-live="polite"
    >
      {messages.map((m, i) =>
        m.role === 'user' ? (
          <article className="user" key={i}>
            <div>{m.content}</div>
          </article>
        ) : (
          <article key={i}>
            <strong>
              <img src="/mark.svg" alt="" />
              SnehGPT
            </strong>
            <ReactMarkdown
              rehypePlugins={[rehypeHighlight]}
              components={components}
            >
              {m.content}
            </ReactMarkdown>
            <Copy text={m.content} />
          </article>
        ),
      )}
      {busy === 'sending' && (
        <article className="thinking">
          <Icon name="spark" />
          Thinking…
        </article>
      )}
    </section>
  )
}
