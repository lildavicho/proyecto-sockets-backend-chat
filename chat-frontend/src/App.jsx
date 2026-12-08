import { lazy, Suspense, useCallback, useState } from 'react'
import AuthForm from './features/auth/AuthForm.jsx'

const Chat = lazy(() => import('./features/chat/ChatPage.jsx'))
const sessionKey = 'enlace.session.v1'

function readSession() {
  try {
    const value = JSON.parse(sessionStorage.getItem(sessionKey))
    return value?.user?.id && value.token ? value : null
  } catch {
    return null
  }
}

export default function App() {
  const [session, setSession] = useState(readSession)
  const [notice, setNotice] = useState('')

  function signIn(value) {
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(value))
    } catch {
      // The active session still works if storage is unavailable.
    }
    setNotice('')
    setSession(value)
  }

  const signOut = useCallback((expired = false) => {
    try {
      sessionStorage.removeItem(sessionKey)
    } catch {
      // Closing the in-memory session does not depend on browser storage.
    }
    setNotice(expired ? 'Tu sesión venció. Inicia sesión de nuevo.' : '')
    setSession(null)
  }, [])

  if (!session) return <AuthForm onSession={signIn} notice={notice} />

  return (
    <Suspense fallback={<p className="screen-loading" role="status">Abriendo Enlace…</p>}>
      <Chat key={session.user.id} session={session} onSignOut={signOut} />
    </Suspense>
  )
}
