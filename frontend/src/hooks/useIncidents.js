import { useCallback, useEffect, useRef, useState } from 'react'
import { api, apiPage } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'

/** Load the real, role-appropriate list and keep successful deletions in React state. */
export default function useIncidents (filters = {}) {
  const { user, isIT, ready } = useAuth()
  const [result, setResult] = useState({ key: '', incidents: [], pagination: null, error: '' })
  const [action, setAction] = useState({ key: '', error: '' })
  const [deletingId, setDeletingId] = useState(null)
  const [revision, setRevision] = useState(0)
  const activeRequest = useRef(0)
  const deletionInFlight = useRef(false)
  const [pageSize, setPageSize] = useState(20)
  const [selection, setSelection] = useState({ scope: '', page: 1 })
  const accountId = user?.id
  const filterScope = JSON.stringify([accountId, isIT, isIT ? filters.status || '' : '', isIT ? filters.priority || '' : '', isIT ? filters.categoryId || '' : ''])
  const page = selection.scope === filterScope ? selection.page : 1
  const setPage = useCallback(next => setSelection({ scope: filterScope, page: next }), [filterScope])
  const changePageSize = useCallback(next => {
    setPageSize(next)
    setSelection({ scope: filterScope, page: 1 })
  }, [filterScope])
  const query = new URLSearchParams(Object.entries({
    status: isIT ? filters.status : undefined,
    priority: isIT ? filters.priority : undefined,
    categoryId: isIT ? filters.categoryId : undefined,
    page,
    pageSize
  }).filter(([, value]) => value !== undefined && value !== '')).toString()
  const endpoint = `${isIT ? '/api/incidents' : '/api/incidents/my'}?${query}`
  const enabled = ready && Boolean(accountId)
  const requestKey = `${ready}:${accountId || ''}:${endpoint}:${revision}`

  const reload = useCallback(() => setRevision(value => value + 1), [])

  useEffect(() => {
    const requestId = ++activeRequest.current
    const controller = new AbortController()
    if (!enabled) return () => controller.abort()
    apiPage(endpoint, { signal: controller.signal })
      .then(({ items, pagination }) => {
        if (controller.signal.aborted || requestId !== activeRequest.current) return
        if (page > Math.max(1, pagination.totalPages)) {
          setPage(Math.max(1, pagination.totalPages))
          return
        }
        setResult({ key: requestKey, incidents: items, pagination, error: '' })
      })
      .catch(cause => {
        if (!controller.signal.aborted && requestId === activeRequest.current) {
          setResult({ key: requestKey, incidents: [], pagination: null, error: cause.message || 'Incidents could not be loaded.' })
        }
      })
    return () => controller.abort()
  }, [enabled, endpoint, requestKey, page, setPage])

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
        if (result.key === requestKey && result.incidents.length === 1 && page > 1) setPage(page - 1)
      }
      // Recount after deletion, including when a filter/refresh raced the request.
      setRevision(value => value + 1)
      return true
    } catch (cause) {
      if (requestId === activeRequest.current) setAction({ key: requestKey, error: cause.message || 'The incident could not be deleted.' })
      return false
    } finally {
      deletionInFlight.current = false
      setDeletingId(null)
    }
  }, [requestKey, page, result, setPage])

  const settled = enabled && result.key === requestKey
  return {
    incidents: settled ? result.incidents : [],
    loading: !ready || (enabled && !settled),
    error: settled ? result.error : '',
    actionError: action.key === requestKey ? action.error : '',
    deletingId,
    pagination: settled ? result.pagination : null,
    page,
    pageSize,
    setPage,
    setPageSize: changePageSize,
    reload,
    deleteIncident
  }
}
