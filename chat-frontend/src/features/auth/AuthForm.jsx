import { useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import Brand from '../../shared/components/Brand.jsx'
import { api } from '../../shared/api.js'

const localLogin = import.meta.env.DEV && import.meta.env.VITE_LOCAL_LOGIN === 'true'

export default function AuthForm({ onSession, notice }) {
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = useRef(null)
  const acceptsUsername = localLogin && !register

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const body = Object.fromEntries(new FormData(event.currentTarget))
    if (acceptsUsername && !body.email.includes('@')) {
      body.username = body.email.trim()
      delete body.email
    }
    if (register && body.name.trim().length < 2) {
      setError('Escribe un nombre de al menos dos caracteres.')
      return
    }
    if (register && new TextEncoder().encode(body.password).length > 72) {
      setError('La contraseña supera el límite de 72 bytes.')
      return
    }

    setBusy(true)
    setError('')
    try {
      const result = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body })
      onSession(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function changeMode() {
    setRegister(!register)
    setVisible(false)
    setError('')
    title.current?.focus()
  }

  return (
    <main className="auth-page">
      <section className="auth-panel" aria-labelledby="auth-title">
        <Brand />
        <h1 id="auth-title" tabIndex={-1} ref={title}>{register ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
        {notice && <p className="notice" role="status">{notice}</p>}
        <form className="auth-form" onSubmit={submit} aria-busy={busy}>
          {register && (
            <div className="field">
              <label htmlFor="name">Nombre</label>
              <input id="name" name="name" autoComplete="name" minLength={2} maxLength={100} required />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">{acceptsUsername ? 'Usuario o correo electrónico' : 'Correo electrónico'}</label>
            <input id="email" name="email" type={acceptsUsername ? 'text' : 'email'} autoComplete="username"
              autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
          </div>
          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <div className="password-field">
              <input key={register} id="password" name="password" type={visible ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                autoCapitalize="none" autoCorrect="off" spellCheck={false}
                minLength={register ? 8 : 1} aria-describedby={register ? 'password-hint' : undefined} required />
              <button className="icon-button password-toggle" type="button"
                aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
            {register && <span id="password-hint" className="field-hint">Mínimo 8 caracteres.</span>}
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" disabled={busy}>
            {busy ? (register ? 'Creando cuenta…' : 'Iniciando sesión…') : register ? 'Crear cuenta' : 'Iniciar sesión'}
          </button>
        </form>
        <p className="auth-switch">
          {register ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'}{' '}
          <button className="text-button" type="button" disabled={busy} onClick={changeMode}>
            {register ? 'Inicia sesión' : 'Crea una cuenta'}
          </button>
        </p>
      </section>
    </main>
  )
}
