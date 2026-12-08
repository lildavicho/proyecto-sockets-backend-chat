import { useEffect, useRef, useState } from 'react'
import * as Dialog from '@animate-ui/react/primitives/radix-ui/dialog'
import { useReducedMotion } from 'motion/react'
import { Plus, Search, X } from 'lucide-react'
import Avatar from './Avatar.jsx'

const easing = [0.23, 1, 0.32, 1]
const enter = { type: 'tween', duration: 0.16, ease: easing, transform: { duration: 0 }, filter: { duration: 0 } }
const exit = { ...enter, duration: 0.10 }
const instant = { type: 'tween', duration: 0 }

export default function NewConversation({ searchPeople, onCreate, disabled }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [pointerAction, setPointerAction] = useState(false)
  const reducedMotion = useReducedMotion()
  const animate = pointerAction && !reducedMotion
  const searchInput = useRef(null)
  const [directory, setDirectory] = useState(null)
  const search = query.trim()
  const current = directory?.query === search ? directory : null
  const matches = current?.users || []

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      searchPeople(search, controller.signal).then(users => {
        if (!controller.signal.aborted) setDirectory({ query: search, users })
      }).catch(error => {
        if (!controller.signal.aborted) setDirectory({ query: search, error: error.message })
      })
    }, search ? 180 : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [open, search, searchPeople])

  function changeOpen(value) {
    if (creating) return
    setOpen(value)
    if (value) {
      setQuery('')
      setError('')
      setDirectory(null)
    }
  }

  async function create(person) {
    if (creating) return
    setCreating(true)
    setError('')
    try {
      await onCreate(person)
      setOpen(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>
        <button className="primary-button new-chat" type="button" disabled={disabled}
          onClick={event => setPointerAction(event.detail > 0)}
          aria-label="Nueva conversación" title="Nueva conversación"><Plus size={20} aria-hidden="true" /></button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" transition={animate ? enter : instant} exitTransition={animate ? exit : instant} />
        <div className="dialog-position">
          <Dialog.Content className="dialog-panel" aria-describedby={undefined}
            transition={animate ? enter : instant} exitTransition={animate ? exit : instant}
            onEscapeKeyDown={() => { if (!creating) setPointerAction(false) }}
            onOpenAutoFocus={event => {
              event.preventDefault()
              searchInput.current?.focus({ preventScroll: true })
            }}>
            <header className="dialog-header">
              <Dialog.Title className="dialog-title">Nueva conversación</Dialog.Title>
              <Dialog.Close asChild>
                <button className="icon-button" type="button" disabled={creating}
                  onClick={event => setPointerAction(event.detail > 0)} aria-label="Cerrar"><X size={19} aria-hidden="true" /></button>
              </Dialog.Close>
            </header>
            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <input ref={searchInput} value={query} inputMode="search" maxLength={254} onChange={event => setQuery(event.target.value)}
                aria-label="Buscar personas" placeholder="Buscar por nombre o correo" />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <ul className="people-list" aria-label="Personas">
              {matches.map(person => (
                <li key={person.id}>
                  <button className="person-row" type="button" disabled={creating} onClick={event => {
                    setPointerAction(event.detail > 0)
                    void create(person)
                  }}>
                    <Avatar name={person.name} id={person.id} />
                    <span className="person-name">{person.name}<small>{person.email}</small></span>
                  </button>
                </li>
              ))}
            </ul>
            {!current && <p className="muted dialog-empty" role="status">Buscando personas…</p>}
            {current?.error && <p className="error" role="alert">{current.error}</p>}
            {current && !current.error && !matches.length && (
              <p className="muted dialog-empty" role="status">
                {search ? 'No encontramos personas con esa búsqueda.' : 'Aún no hay otras cuentas registradas.'}
              </p>
            )}
            {creating && <p className="muted" role="status">Abriendo conversación…</p>}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
