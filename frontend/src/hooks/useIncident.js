import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'

export function useIncident (id) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState({ key: null, incident: null, comments: [], history: [], error: '' })
  const [busy, setBusy] = useState(false)
  const [mutationError, setMutationError] = useState(null)
  const mutationLock = useRef(false)
  const currentId = useRef(id)
  const requestedKey = `${id}:${version}`
  const reload = useCallback(() => setVersion(value => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    currentId.current = id
    Promise.all([
      api(`/api/incidents/${id}`, { signal: controller.signal }),
      api(`/api/incidents/${id}/comments`, { signal: controller.signal }),
      api(`/api/incidents/${id}/history`, { signal: controller.signal })
    ]).then(([incident, comments, history]) => {
      if (!controller.signal.aborted) setState({ key: requestedKey, incident, comments, history, error: '' })
    }).catch(error => {
      if (!controller.signal.aborted) setState({ key: requestedKey, incident: null, comments: [], history: [], error: error.message })
    })
    return () => { controller.abort(); currentId.current = null }
  }, [id, requestedKey])

  const mutate = useCallback(async (path, options) => {
    if (mutationLock.current) return false
    mutationLock.current = true
    setBusy(true)
    setMutationError(null)
    try {
      await api(path, options)
      if (currentId.current === id) reload()
      return true
    } catch (error) {
      if (currentId.current === id) setMutationError({ id, message: error.message })
      return false
    } finally {
      mutationLock.current = false
      setBusy(false)
    }
  }, [id, reload])

  const loading = state.key !== requestedKey
  const result = loading ? { incident: null, comments: [], history: [], error: '' } : state
  return { ...result, loading, busy, mutationError: mutationError?.id === id ? mutationError.message : '', reload, mutate }
}
