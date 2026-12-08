import { ArrowUp } from 'lucide-react'

export default function MessageComposer({ draft, onChange, onSend, connected, sending, error }) {
  const canSend = connected && !sending && Boolean(draft.trim())
  const status = sending ? 'Enviando…' : connected ? '' : 'Podrás enviar al volver a conectarte.'

  function submit(event) {
    event.preventDefault()
    if (canSend) onSend()
  }

  return (
    <form className="composer" onSubmit={submit}>
      <div className="composer-inner">
        {error && <p className="error composer-error" role="alert">{error}</p>}
        <div className="composer-field">
          <textarea rows={2} value={draft} maxLength={4000} readOnly={sending} aria-label="Mensaje"
            placeholder="Escribe un mensaje…" onChange={event => onChange(event.target.value)}
            onKeyDown={event => {
              if (event.key !== 'Enter' || event.shiftKey) return
              const { isComposing, keyCode } = event.nativeEvent
              // Some WebKit versions report the final IME keystroke only as code 229.
              if (isComposing || keyCode === 229) return
              event.preventDefault()
              event.currentTarget.form.requestSubmit()
            }} />
          <button className="primary-button send-button" aria-label="Enviar mensaje" title="Enviar mensaje"
            disabled={!canSend}><ArrowUp size={19} aria-hidden="true" /></button>
        </div>
        <div className="composer-meta">
          <span role="status">{status}</span>
          {draft.length >= 3600 && <span>{draft.length} / 4000</span>}
        </div>
      </div>
    </form>
  )
}
