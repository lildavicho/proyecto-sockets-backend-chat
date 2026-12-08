export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:3100')
  .replace(/\/+$/, '')

export async function api(path, { method = 'GET', token, body, signal } = {}) {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(BACKEND_URL + '/api' + path, {
      method, headers, signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('No se pudo conectar con el servidor. Inténtalo de nuevo.')
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw Object.assign(new Error(data?.details?.[0]?.message || data?.error || 'Error HTTP ' + response.status), {
      status: response.status,
    })
  }
  return data
}
