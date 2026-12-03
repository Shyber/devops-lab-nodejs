import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api.js'

export function useResource (path) {
  const [result, setResult] = useState({ key: '', data: null, error: '' })
  const [revision, setRevision] = useState(0)
  const key = path ? `${path}:${revision}` : ''
  const reload = useCallback(() => setRevision(value => value + 1), [])
  const setData = useCallback(value => setResult(previous => ({
    key, data: typeof value === 'function' ? value(previous.data) : value, error: ''
  })), [key])
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    let active = true
    api(path, { signal: controller.signal }).then(result => {
      if (active) setResult({ key, data: result, error: '' })
    }).catch(error => {
      if (active && error.name !== 'AbortError') setResult({ key, data: null, error: error.message })
    })
    return () => { active = false; controller.abort() }
  }, [path, key])
  const current = Boolean(path) && result.key === key
  return { data: current ? result.data : null, loading: Boolean(path) && !current, error: current ? result.error : '', reload, setData }
}
export default useResource
