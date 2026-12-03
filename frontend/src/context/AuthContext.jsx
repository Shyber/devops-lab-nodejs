import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, setToken } from '../lib/api.js'

const AuthContext = createContext(null)
export function AuthProvider ({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [sessionMessage, setSessionMessage] = useState('')
  useEffect(() => {
    let active = true
    const onExpired = () => {
      setUser(null)
      setSessionMessage('Your session has ended. Please sign in again.')
    }
    window.addEventListener('cirs:unauthorized', onExpired)
    const restore = async () => {
      if (getToken()) {
        try {
          const current = await api('/api/auth/me')
          if (active) setUser(current.user || current)
        } catch { if (active) setUser(null) }
      }
      if (active) setReady(true)
    }
    restore()
    return () => { active = false; window.removeEventListener('cirs:unauthorized', onExpired) }
  }, [])
  const login = useCallback(async (email, password) => {
    const result = await api('/api/auth/login', { method: 'POST', body: { email, password } })
    setToken(result.token)
    setUser(result.user)
    setSessionMessage('')
    return result.user
  }, [])
  const logout = useCallback(async () => {
    // Keep the session until the server confirms revocation, so failure is visible.
    await api('/api/auth/logout', { method: 'POST' })
    setToken(null)
    setUser(null)
    setSessionMessage('')
  }, [])
  const refresh = useCallback(async () => {
    const current = await api('/api/auth/me')
    const account = current.user || current
    setUser(account)
    return account
  }, [])
  const value = useMemo(() => ({
    user, ready, login, logout, refresh, sessionMessage,
    isIT: ['ANALYST', 'ADMIN'].includes(user?.role), isAdmin: user?.role === 'ADMIN'
  }), [user, ready, login, logout, refresh, sessionMessage])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth () {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth requires AuthProvider')
  return context
}
