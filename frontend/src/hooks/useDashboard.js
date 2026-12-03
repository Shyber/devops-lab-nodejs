import { useCallback, useEffect, useState } from 'react'
import { api, apiAll } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function useDashboard () {
  const { user, isIT } = useAuth()
  const accountId = user?.id
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState({ incidents: [], analysts: [], metrics: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const reload = useCallback(() => setRevision(value => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    async function load () {
      setLoading(true)
      setError('')
      try {
        const options = { signal: controller.signal }
        const [incidents, metrics, analysts] = isIT
          ? await Promise.all([apiAll('/api/incidents', options), api('/api/metrics', options), api('/api/analysts', options)])
          : [await apiAll('/api/incidents/my', options), null, []]
        if (active) setResult({ incidents, metrics, analysts })
      } catch (failure) {
        if (active && failure.name !== 'AbortError') setError(failure.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    if (accountId) load()
    return () => { active = false; controller.abort() }
  }, [accountId, isIT, revision])

  return { ...result, loading, error, reload }
}
