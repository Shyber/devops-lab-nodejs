export function ErrorMessage ({ message }) {
  return message ? <div className="error" role="alert">{message}</div> : null
}
export function Loading () { return <p className="muted loading" role="status">Loading…</p> }
export function EmptyState ({ children }) { return <div className="empty-state">{children || 'Nothing here yet.'}</div> }
export function PageHeader ({ eyebrow, title, children }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow || 'CAMPUS WORKSPACE'}</p><h1>{title}</h1></div><div className="toolbar">{children}</div></div>
}
export function StatusBadge ({ value }) {
  return <span className={`status-badge status-${String(value).toLowerCase().replaceAll('_', '-')}`}>{String(value).replaceAll('_', ' ')}</span>
}
