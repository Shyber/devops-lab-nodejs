const tokenKey = 'cirs.token'
export const getToken = () => window.sessionStorage.getItem(tokenKey)
export function setToken (token) {
  if (token) window.sessionStorage.setItem(tokenKey, token)
  else window.sessionStorage.removeItem(tokenKey)
}

export class ApiError extends Error {
  constructor (message, status, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export async function api (path, options = {}) {
  if (!/^\/api(?:\/|$)/.test(path)) throw new Error('Expected a relative API path')
  const { body, ...rest } = options
  const headers = new Headers(options.headers)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  let response
  try {
    response = await fetch(path, { ...rest, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Cannot reach CIRS. Check that the backend is running and try again.', 0, 'NETWORK_ERROR')
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && token && getToken() === token && path !== '/api/auth/login') {
      setToken(null)
      window.dispatchEvent(new Event('cirs:unauthorized'))
    }
    throw new ApiError(data?.message || `Request failed (HTTP ${response.status}).`, response.status, data?.code)
  }
  return data
}
