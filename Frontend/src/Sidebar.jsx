import { useContext, useState } from 'react'
import { MyContext } from './MyContext'
import Icon from './Icon'
import './Sidebar.css'

export default function Sidebar() {
  const {
    setOpen,
    threads,
    select,
    remove,
    busy,
    id,
    loading,
    historyError,
    refresh,
  } = useContext(MyContext)
  const [query, setQuery] = useState('')
  const matches = threads.filter((t) =>
    t.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <aside>
      <div className="brand">
        <img src="/mark.svg" alt="" />
        SnehGPT
        <button
          aria-label="Collapse sidebar"
          className="icon"
          onClick={() => setOpen(false)}
        >
          <Icon name="panel" />
        </button>
      </div>
      <button
        className="new"
        disabled={!!busy}
        onClick={() => {
          setQuery('')
          select()
        }}
      >
        <Icon name="plus" />
        New chat
      </button>
      <label className="search">
        <Icon name="search" size={18} />
        <input
          type="search"
          placeholder="Search chats"
          aria-label="Search chats"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <h2>{query ? 'Search results' : 'Recent chats'}</h2>
      <nav aria-label="Conversation history">
        {loading ? (
          <p>Loading chats…</p>
        ) : historyError ? (
          <p>
            History unavailable. <button onClick={refresh}>Retry</button>
          </p>
        ) : !matches.length ? (
          <p>
            {query
              ? 'No matching chats.'
              : 'Your conversations will appear here.'}
          </p>
        ) : (
          matches.map((t) => (
            <div
              key={t.threadId}
              className={'thread ' + (id === t.threadId ? 'active' : '')}
            >
              <button
                disabled={!!busy}
                title={t.title}
                onClick={() => select(t.threadId)}
              >
                <Icon name="chat" size={17} />
                <span>{t.title}</span>
              </button>
              <button
                className="icon"
                disabled={!!busy}
                aria-label={'Delete ' + t.title}
                onClick={() => remove(t.threadId)}
              >
                <Icon name="bin" size={16} />
              </button>
            </div>
          ))
        )}
      </nav>
      <div className="credit">
        <b>NC</b>
        <div>
          <small>Built by</small>Nirvana Coders
        </div>
      </div>
    </aside>
  )
}
