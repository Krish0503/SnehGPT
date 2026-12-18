import { useState, useEffect, useRef, useCallback } from 'react'
import { v4 as uuid } from 'uuid'
import { MyContext } from './MyContext'
import Sidebar from './Sidebar'
import ChatWindow from './ChatWindow'
import './App.css'

const base = (import.meta.env.VITE_API_URL?.trim() || 'http://localhost:8080')
  .replace(/\/+$/, '')
  .replace(/\/api$/, '')
async function api(path, options) {
  let response
  try {
    response = await fetch(base + '/api/' + path, options)
  } catch {
    throw new Error(
      'Cannot reach SnehGPT. Check your connection and try again.',
    )
  }
  const data = await response.json()
  if (!response.ok)
    throw new Error(data.error || 'Request failed. Please try again.')
  return data
}

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('sneh-theme') || 'light',
  )
  const [open, setOpen] = useState(() => window.innerWidth > 800)
  const [threads, setThreads] = useState([])
  const [id, setId] = useState(() => uuid())
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [historyError, setHistoryError] = useState(false)
  const [loading, setLoading] = useState(true)
  const input = useRef(null)
  const revision = useRef(0)
  const refresh = useCallback(async () => {
    const current = ++revision.current
    try {
      const data = await api('thread')
      if (current === revision.current) {
        setThreads(data)
        setHistoryError(false)
      }
    } catch {
      if (current === revision.current) setHistoryError(true)
    } finally {
      if (current === revision.current) setLoading(false)
    }
  }, [])
  useEffect(() => {
    refresh()
  }, [refresh])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 800px)')
    const resize = () => setOpen(!media.matches)
    const escape = (e) => {
      if (e.key === 'Escape' && media.matches) setOpen(false)
    }
    media.addEventListener('change', resize)
    window.addEventListener('keydown', escape)
    return () => {
      media.removeEventListener('change', resize)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    localStorage.setItem('sneh-theme', next)
    setTheme(next)
  }
  async function select(next) {
    if (busy) return
    if (window.innerWidth <= 800) setOpen(false)
    setError('')
    if (next === id) return
    setBusy('loading')
    try {
      const rows = next ? await api('thread/' + encodeURIComponent(next)) : []
      setMessages(rows)
      setId(next || uuid())
      setDraft('')
      if (!next) requestAnimationFrame(() => input.current?.focus())
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  async function remove(target) {
    if (busy || !window.confirm('Delete this conversation permanently?')) return
    setBusy('deleting')
    setError('')
    try {
      await api('thread/' + encodeURIComponent(target), { method: 'DELETE' })
      if (target === id) {
        setId(uuid())
        setMessages([])
        setDraft('')
      }
      setThreads((list) => list.filter((t) => t.threadId !== target))
      refresh()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  async function send() {
    const text = draft.trim()
    if (!text || busy) return
    setError('')
    setBusy('sending')
    setDraft('')
    setMessages((list) => [...list, { role: 'user', content: text }])
    try {
      const data = await api('chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId: id, message: text }),
      })
      setMessages((list) => [
        ...list,
        { role: 'assistant', content: data.reply },
      ])
      refresh()
    } catch (e) {
      setMessages((list) => list.slice(0, -1))
      setDraft(text)
      setError(e.message)
    } finally {
      setBusy('')
      requestAnimationFrame(() => input.current?.focus())
    }
  }
  const state = {
    theme,
    toggleTheme,
    open,
    setOpen,
    threads,
    id,
    messages,
    draft,
    setDraft,
    busy,
    error,
    setError,
    historyError,
    refresh,
    loading,
    input,
    select,
    remove,
    send,
  }
  return (
    <MyContext.Provider value={state}>
      <div className="app" data-theme={theme}>
        {open && (
          <>
            <button
              className="shade"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            />
            <Sidebar />
          </>
        )}
        <ChatWindow />
      </div>
    </MyContext.Provider>
  )
}
