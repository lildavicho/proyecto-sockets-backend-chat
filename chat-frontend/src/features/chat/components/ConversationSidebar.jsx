import { useState } from 'react'
import { LogOut, RefreshCw, Search } from 'lucide-react'
import Avatar from './Avatar.jsx'
import Brand from '../../../shared/components/Brand.jsx'
import NewConversation from './NewConversation.jsx'

export default function ConversationSidebar({
  user, onSignOut, searchPeople, conversations, selected, onSelect, onCreate, onRefresh, refreshing, blocked, error, headingRef,
}) {
  const [query, setQuery] = useState('')
  const search = query.trim().toLocaleLowerCase()
  const matches = conversations.filter(chat => chat.label.toLocaleLowerCase().includes(search))

  return (
    <aside className="sidebar" aria-label="Panel de conversaciones">
      <header className="sidebar-brand"><Brand /></header>
      <div className="sidebar-controls">
        <div className="sidebar-title">
          <h1 ref={headingRef} tabIndex={-1}>Conversaciones</h1>
          <NewConversation searchPeople={searchPeople} onCreate={onCreate} disabled={blocked} />
        </div>
        <div className="sidebar-tools">
          <label className="search-field sidebar-search">
            <Search size={17} aria-hidden="true" />
            <input aria-label="Buscar conversaciones" placeholder="Buscar conversaciones" value={query} inputMode="search"
              onChange={event => setQuery(event.target.value)} />
          </label>
          <button className="icon-button refresh" type="button" aria-label="Actualizar lista" title="Actualizar lista"
            disabled={refreshing} onClick={onRefresh}><RefreshCw size={18} /></button>
        </div>
      </div>
      {error && <p className="error sidebar-error" role="alert">{error}</p>}
      <nav className="conversation-nav" aria-label="Conversaciones">
        {matches.map(chat => (
          <button key={chat.id} type="button" className="conversation-row"
            aria-current={selected === chat.id ? 'true' : undefined} disabled={blocked}
            onClick={() => onSelect(chat.id)}>
            <Avatar name={chat.label} id={chat.avatarId} />
            <span><strong>{chat.label}</strong><small>{chat.detail}</small></span>
          </button>
        ))}
        {!matches.length && (
          <p className="sidebar-empty" role="status">
            {refreshing ? 'Actualizando…' : search ? 'Sin resultados' : 'Sin conversaciones'}
          </p>
        )}
      </nav>
      <footer className="profile">
        <Avatar name={user.name} id={user.id} size="avatar-small" />
        <span className="profile-name"><strong>{user.name}</strong></span>
        <button className="icon-button profile-logout" type="button" title="Cerrar sesión" aria-label="Cerrar sesión"
          onClick={() => onSignOut()}><LogOut size={18} /></button>
      </footer>
    </aside>
  )
}
