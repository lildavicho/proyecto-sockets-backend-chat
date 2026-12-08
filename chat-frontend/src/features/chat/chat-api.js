import { api } from '../../shared/api.js'

export function loadConversations(options) {
  return api('/conversations', options)
}

export function searchUsers(query, options) {
  const params = new URLSearchParams({ q: query })
  return api('/users?' + params, options)
}

export function loadHistory(conversationId, options) {
  return api('/conversations/' + encodeURIComponent(conversationId) + '/messages?limit=30', options)
}

export function startConversation(personId, token) {
  return api('/conversations', { method: 'POST', token, body: { memberIds: [personId] } })
}
