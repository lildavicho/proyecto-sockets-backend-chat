export function describeConversation(chat, userId) {
  const others = chat.members.filter(member => member.id !== userId)
  const direct = others.length === 1
  return {
    ...chat,
    label: chat.title || others.map(member => member.name).join(', ') || 'Conversación',
    detail: direct ? 'Mensaje directo' : chat.members.length + ' participantes',
    avatarId: direct ? others[0].id : chat.id,
  }
}

export function mergeMessages(previous, incoming) {
  const messages = new Map(previous.map(message => [message.id, message]))
  for (const message of incoming) messages.set(message.id, message)
  return [...messages.values()].sort((a, b) =>
    Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id),
  )
}
