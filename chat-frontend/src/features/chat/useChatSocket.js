import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { BACKEND_URL } from '../../shared/api.js'

export function useChatSocket(token, onMessage, onUnauthorized) {
  const socketRef = useRef(null)
  const [status, setStatus] = useState('connecting')
  const [connectionCount, setConnectionCount] = useState(0)

  useEffect(() => {
    const socket = io(BACKEND_URL, { auth: { token }, autoConnect: false })
    socketRef.current = socket

    function onConnect() {
      setStatus('connected')
      setConnectionCount(count => count + 1)
    }

    function onDisconnect(reason) {
      if (reason === 'io server disconnect') onUnauthorized(true)
      else setStatus('offline')
    }

    function onError(error) {
      if (error.message === 'Autenticación inválida') onUnauthorized(true)
      else setStatus('offline')
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('connect_error', onError)
    socket.on('message:new', onMessage)
    socket.connect()

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('connect_error', onError)
      socket.off('message:new', onMessage)
      socket.disconnect()
      socketRef.current = null
    }
  }, [token, onMessage, onUnauthorized])

  async function send(conversationId, content) {
    const socket = socketRef.current
    if (!socket?.connected) throw new Error('El chat está desconectado.')
    let result
    try {
      result = await socket.timeout(5000).emitWithAck('message:send', { conversationId, content })
    } catch {
      throw new Error('No llegó la confirmación. Revisa el historial antes de reenviar.')
    }
    if (!result?.ok || !result.message) {
      throw new Error(result?.error || 'El servidor rechazó el mensaje.')
    }
    return result.message
  }

  return { status, connectionCount, send }
}
