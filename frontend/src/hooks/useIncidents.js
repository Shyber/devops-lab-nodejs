import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'

/** Load the real, role-appropriate list and keep successful deletions in React state. */
export default function useIncidents (filters = {}) {
  const { user, isIT, ready } = useAuth()
  const [result, setResult] = useState({ key: '', incidents: [], error: '' })
  const [action, setAction] = useState({ key: '', error: '' })
  const [deletingId, setDeletingId] = useState(null)
  const [revision, setRevision] = useState(0)
  const activeRequest = useRef(0)
  const deletionInFlight = useRef(false)
  const query = new URLSearchParams(Object.entries({
    status: filters.status,
    priority: filters.priority,
    categoryId: filters.categoryId
  }).filter(([, value]) => value !== undefined && value !== '')).toString()
  const accountId = user?.id
  const endpoint = isIT ? `/api/incidents${query ? `?${query}` : ''}` : '/api/incidents/my'
  const enabled = ready && Boolean(accountId)
  const requestKey = `${ready}:${accountId || ''}:${endpoint}:${revision}`

  const reload = useCallback(() => setRevision(value => value + 1), [])

  useEffect(() => {
    const requestId = ++activeRequest.current
    const controller = new AbortController()
    if (!enabled) return () => controller.abort()
    api(endpoint, { signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted || requestId !== activeRequest.current) return
        if (!Array.isArray(data)) throw new Error('The server returned an invalid incident list.')
        setResult({ key: requestKey, incidents: data, error: '' })
      })
      .catch(cause => {
        if (!controller.signal.aborted && requestId === activeRequest.current) {
          setResult({ key: requestKey, incidents: [], error: cause.message || 'Incidents could not be loaded.' })
        }
      })
    return () => controller.abort()
  }, [enabled, endpoint, requestKey])

  const deleteIncident = useCallback(async incidentId => {
    if (deletionInFlight.current) return false
    deletionInFlight.current = true
    const requestId = activeRequest.current
    setDeletingId(incidentId)
    setAction({ key: requestKey, error: '' })
    try {
      await api(`/api/incidents/${incidentId}`, { method: 'DELETE' })
      if (requestId === activeRequest.current) {
        setResult(previous => previous.key === requestKey
          ? { ...previous, incidents: previous.incidents.filter(incident => incident.id !== incidentId) }
          : previous)
      } else {
        // A refresh/filter change raced the DELETE; fetch once more after it succeeds.
        setRevision(value => value + 1)
      }
      return true
    } catch (cause) {
      if (requestId === activeRequest.current) setAction({ key: requestKey, error: cause.message || 'The incident could not be deleted.' })
      return false
    } finally {
      deletionInFlight.current = false
      setDeletingId(null)
    }
  }, [requestKey])

  const settled = enabled && result.key === requestKey
  return {
    incidents: settled ? result.incidents : [],
    loading: !ready || (enabled && !settled),
    error: settled ? result.error : '',
    actionError: action.key === requestKey ? action.error : '',
    deletingId,
    reload,
    deleteIncident
  }
}
