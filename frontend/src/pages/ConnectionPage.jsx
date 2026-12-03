import { useResource } from '../hooks/useResource.js'
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/Feedback.jsx'

export default function ConnectionPage () {
  const { data, loading, error, reload } = useResource('/api')
  return <div className="stack"><PageHeader eyebrow="SERVICE CONNECTION" title="Connected workspace"><button className="button secondary" onClick={reload}>Check again</button></PageHeader><section className="panel"><h2>Backend connection</h2><p className="muted">This response comes directly from the CIRS API.</p>{loading ? <Loading /> : error ? <ErrorMessage message={error} /> : data ? <><p className="connection-message">{data.message}</p><span className="status-badge status-resolved">API reachable</span></> : <EmptyState>No response received.</EmptyState>}</section></div>
}
