import { useCallback, useEffect, useRef, useState } from 'react'
import { loadConversations, loadHistory, searchUsers, startConversation } from './chat-api.js'
import { describeConversation as describe, mergeMessages } from './chat-model.js'
import { useChatSocket } from './useChatSocket.js'

const emptyMessages = []

export function useChat(session, onSignOut) {
  const { user, token } = session
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState('')
  const [messagesByChat, setMessagesByChat] = useState({})
  const [drafts, setDrafts] = useState({})
  const [sending, setSending] = useState(false)
  const [listError, setListError] = useState('')
  const [sendError, setSendError] = useState('')
  const [refreshing, setRefreshing] = useState(true)
  const [history, setHistory] = useState(null)
  const [retryCount, setRetryCount] = useState(0)
  const listRequest = useRef(null)
  const knownChats = useRef(new Set())

  const report = useCallback((error, setError) => {
    if (error.status === 401) onSignOut(true)
    else setError(error.message)
  }, [onSignOut])

  const refreshLists = useCallback(() => {
    listRequest.current?.abort()
    const controller = new AbortController()
    listRequest.current = controller
    const options = { token, signal: controller.signal }
    return loadConversations(options)
      .then(({ conversations: chats }) => {
        if (controller.signal.aborted) return
        knownChats.current = new Set(chats.map(chat => chat.id))
        setListError('')
        setConversations(chats.map(chat => describe(chat, user.id)))
      })
      .catch(error => {
        if (!controller.signal.aborted) report(error, setListError)
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false)
      })
  }, [token, user.id, report])

  const searchPeople = useCallback(async (query, signal) => {
    try {
      const { users } = await searchUsers(query, { token, signal })
      return users
    } catch (error) {
      if (!signal.aborted && error.status === 401) onSignOut(true)
      throw error
    }
  }, [token, onSignOut])

  const addMessages = useCallback((id, incoming) => {
    if (!incoming.length) return
    setMessagesByChat(previous => {
      const old = previous[id] || emptyMessages
      return { ...previous, [id]: mergeMessages(old, incoming) }
    })
  }, [])

  const receiveMessage = useCallback(message => {
    addMessages(message.conversationId, [message])
    if (!knownChats.current.has(message.conversationId)) void refreshLists()
  }, [addMessages, refreshLists])

  const { status, connectionCount, send } = useChatSocket(token, receiveMessage, onSignOut)

  useEffect(() => {
    void refreshLists()
    return () => listRequest.current?.abort()
  }, [refreshLists])

  useEffect(() => {
    if (connectionCount > 1) void refreshLists()
  }, [connectionCount, refreshLists])

  useEffect(() => {
    if (!selected) return
    const controller = new AbortController()
    const request = { selected, connectionCount, retryCount }
    loadHistory(selected, { token, signal: controller.signal }).then(data => {
      if (controller.signal.aborted) return
      addMessages(selected, data.messages)
      setHistory({ ...request, error: '' })
    }).catch(error => {
      if (!controller.signal.aborted) report(error, message => setHistory({ ...request, error: message }))
    })
    return () => controller.abort()
  }, [selected, connectionCount, retryCount, token, addMessages, report])

  function selectConversation(id) {
    setSelected(id)
    setHistory(null)
    setSendError('')
  }

  async function createConversation(person) {
    const existing = conversations.find(chat =>
      chat.members.length === 2 && chat.members.some(member => member.id === person.id),
    )
    if (existing) {
      if (existing.id !== selected) selectConversation(existing.id)
      return
    }
    try {
      const { conversation: chat } = await startConversation(person.id, token)
      knownChats.current.add(chat.id)
      setConversations(previous => [describe(chat, user.id), ...previous.filter(item => item.id !== chat.id)])
      selectConversation(chat.id)
      void refreshLists()
    } catch (error) {
      if (error.status === 401) onSignOut(true)
      throw error
    }
  }

  const chat = conversations.find(item => item.id === selected)
  const draft = drafts[selected] || ''
  const historyIsCurrent = history?.selected === selected &&
    history?.connectionCount === connectionCount && history?.retryCount === retryCount

  function changeDraft(value) {
    setDrafts(previous => ({ ...previous, [selected]: value }))
  }

  async function sendMessage() {
    const content = draft.trim()
    if (!chat || !content || sending || status !== 'connected') return
    setSending(true)
    setSendError('')
    try {
      const message = await send(chat.id, content)
      addMessages(message.conversationId, [message])
      changeDraft('')
    } catch (error) {
      setSendError(error.message)
      setRetryCount(count => count + 1)
    } finally {
      setSending(false)
    }
  }

  return {
    searchPeople, conversations, selected, chat, draft, sending, listError, sendError, refreshing, status,
    messages: messagesByChat[selected] || emptyMessages,
    loadingHistory: !historyIsCurrent,
    historyError: historyIsCurrent ? history.error : '',
    retryHistory: () => setRetryCount(count => count + 1),
    refresh: () => {
      setRefreshing(true)
      void refreshLists()
    },
    selectConversation, createConversation, changeDraft, sendMessage,
  }
}
