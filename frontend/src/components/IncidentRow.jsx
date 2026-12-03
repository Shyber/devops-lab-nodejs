import { Link } from 'react-router-dom'
import { StatusBadge } from './Feedback.jsx'

function displayDate (value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  }).format(date)
}

/** The API exposes numeric id, not MongoDB's internal _id. */
export default function IncidentRow ({ incident, categoryName, canDelete, busy, onDelete, showIT = false }) {
  return (
    <tr>
      <td><span className='muted'>#{incident.id}</span></td>
      <td><Link className='incident-title' to={`/incidents/${incident.id}`}>{incident.title}</Link></td>
      <td>{categoryName || `Category #${incident.categoryId}`}</td>
      <td><StatusBadge value={incident.status} /></td>
      <td><StatusBadge value={incident.priority} /></td>
      {showIT && <><td>Account #{incident.reporterId}</td><td>{incident.assignedAnalystId == null ? 'Unassigned' : `Analyst #${incident.assignedAnalystId}`}</td></>}
      <td><time dateTime={incident.createdAt}>{displayDate(incident.createdAt)}</time></td>
      <td>
        <div className='toolbar'>
          <Link className='button secondary' to={`/incidents/${incident.id}`} aria-label={`View incident ${incident.id}`}>View</Link>
          {canDelete && (
            <button type='button' className='button danger' disabled={busy} onClick={() => onDelete(incident)} aria-label={`Delete incident ${incident.id}`}>
              {busy ? 'Please wait…' : 'Delete'}
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
