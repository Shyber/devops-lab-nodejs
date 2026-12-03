// A document reload creates a new module instance and requires another login.
let currentToken = null
export const getToken = () => currentToken
export function setToken (token) {
  currentToken = token || null
}

export class ApiError extends Error {
  constructor (message, status, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request (path, options = {}) {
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
  return { data, response }
}

export async function api (path, options = {}) {
  return (await request(path, options)).data
}

export async function apiPage (path, options = {}) {
  const { data: items, response } = await request(path, options)
  const readInteger = (name, minimum) => {
    const raw = response.headers.get(name)
    const value = Number(raw)
    if (raw === null || !/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < minimum) {
      throw new ApiError('The server returned invalid pagination metadata.', response.status, 'INVALID_RESPONSE')
    }
    return value
  }
  const pagination = {
    total: readInteger('X-Total-Count', 0),
    page: readInteger('X-Page', 1),
    pageSize: readInteger('X-Page-Size', 1),
    totalPages: readInteger('X-Total-Pages', 0)
  }
  if (!Array.isArray(items) || pagination.pageSize > 50 || items.length > pagination.pageSize ||
      pagination.totalPages !== Math.ceil(pagination.total / pagination.pageSize)) {
    throw new ApiError('The server returned an invalid incident page.', response.status, 'INVALID_RESPONSE')
  }
  return { items, pagination }
}

/** Load every page for views that calculate a summary over the complete list. */
export async function apiAll (path, options = {}) {
  const separator = path.indexOf('?')
  const pathname = separator < 0 ? path : path.slice(0, separator)
  const query = new URLSearchParams(separator < 0 ? '' : path.slice(separator + 1))
  query.set('pageSize', '50')
  query.set('page', '1')
  const first = await apiPage(`${pathname}?${query}`, options)
  const items = new Map(first.items.map(item => [item.id, item]))
  for (let page = 2; page <= first.pagination.totalPages; page++) {
    query.set('page', String(page))
    const result = await apiPage(`${pathname}?${query}`, options)
    for (const item of result.items) items.set(item.id, item)
  }
  return [...items.values()]
}
