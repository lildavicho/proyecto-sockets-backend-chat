import { useLayoutEffect, useRef } from 'react'

const timeFormat = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit' })
const dayFormat = new Intl.DateTimeFormat('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export default function MessageList({ messages, userId, loading, historyError, retry }) {
  const feed = useRef(null)
  const last = messages.at(-1)
  const shouldFollow = useRef(true)

  useLayoutEffect(() => {
    const element = feed.current
    if (element && (shouldFollow.current || last?.sender?.id === userId)) {
      element.scrollTop = element.scrollHeight
    }
  }, [last?.id, last?.sender?.id, userId])

  return (
    <div className="message-feed" ref={feed} onScroll={event => {
      const panel = event.currentTarget
      shouldFollow.current = panel.scrollHeight - panel.scrollTop - panel.clientHeight < 80
    }}>
      {loading && <p className="feed-notice" role="status">Cargando historial…</p>}
      {historyError && <p className="feed-notice error" role="alert">
        {historyError} <button className="text-button" onClick={retry}>Reintentar</button>
      </p>}
      {!loading && !historyError && !messages.length && (
        <p className="empty-state">Aún no hay mensajes.</p>
      )}
      <ol className="message-list" aria-label="Historial de mensajes" aria-live="polite">
        {messages.map((message, index) => {
          const date = new Date(message.createdAt)
          const day = dayFormat.format(date)
          const showDay = index === 0 || day !== dayFormat.format(new Date(messages[index - 1].createdAt))
          const mine = message.sender?.id === userId
          return (
            <li className={mine ? 'message-own' : 'message-other'} key={message.id}>
              {showDay && <div className="day-divider">{day}</div>}
              <article className="message-bubble">
                <strong>{mine ? 'Tú' : message.sender?.name || 'Usuario'}</strong>
                <p>{message.content}</p>
                <time dateTime={message.createdAt}>{timeFormat.format(date)}</time>
              </article>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
