import { useEffect, useRef } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useChat } from './useChat.js'
import Avatar from './components/Avatar.jsx'
import ConnectionBadge from './components/ConnectionBadge.jsx'
import ConversationSidebar from './components/ConversationSidebar.jsx'
import MessageComposer from './components/MessageComposer.jsx'
import MessageList from './components/MessageList.jsx'

export default function ChatPage({ session, onSignOut }) {
  const { user } = session
  const {
    searchPeople, conversations, selected, chat, draft, sending, listError, sendError, refreshing, status,
    messages, loadingHistory, historyError, retryHistory, refresh,
    selectConversation, createConversation, changeDraft, sendMessage,
  } = useChat(session, onSignOut)
  const title = useRef(null)
  const sidebarHeading = useRef(null)

  useEffect(() => {
    if (selected && window.matchMedia('(max-width: 45rem)').matches) {
      title.current?.focus({ preventScroll: true })
    }
  }, [selected])

  return (
    <main className="chat-shell" data-active={Boolean(chat)}>
      <ConversationSidebar user={user} onSignOut={onSignOut} searchPeople={searchPeople} conversations={conversations}
        headingRef={sidebarHeading} selected={selected} onSelect={id => { if (selected !== id) selectConversation(id) }}
        onCreate={createConversation} onRefresh={refresh} refreshing={refreshing} blocked={sending}
        error={listError} />
      <section className="chat-panel" aria-labelledby="conversation-title">
        <header className="chat-header">
          {chat && <button className="icon-button mobile-back" type="button" disabled={sending}
            aria-label="Volver a conversaciones" onClick={() => {
              selectConversation('')
              requestAnimationFrame(() => sidebarHeading.current?.focus({ preventScroll: true }))
            }}><ArrowLeft size={20} /></button>}
          {chat ? <Avatar name={chat.label} id={chat.avatarId} /> : null}
          <div className="chat-heading">
            <h2 id="conversation-title" tabIndex={-1} ref={title}>{chat?.label || 'Chat'}</h2>
            {chat && <p>{chat.detail}</p>}
          </div>
          <ConnectionBadge status={status} />
        </header>
        {chat ? (
          <>
            <MessageList key={chat.id} messages={messages} userId={user.id}
              loading={loadingHistory} historyError={historyError}
              retry={retryHistory} />
            <MessageComposer key={chat.id} draft={draft} onChange={changeDraft} onSend={sendMessage}
              sending={sending} connected={status === 'connected'} error={sendError} />
          </>
        ) : (
          <div className="chat-empty">
            <p className="empty-state">Selecciona una conversación.</p>
          </div>
        )}
      </section>
    </main>
  )
}
