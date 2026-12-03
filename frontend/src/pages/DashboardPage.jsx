import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import useDashboard from '../hooks/useDashboard.js'
import { EmptyState, ErrorMessage, Loading, PageHeader, StatusBadge } from '../components/Feedback.jsx'

const finalStates = new Set(['CLOSED', 'REJECTED'])
const stateNames = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED']
const pretty = value => value.replaceAll('_', ' ').toLowerCase()
const dateLabel = value => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date(value))

export default function DashboardPage () {
  const { user, isIT } = useAuth()
  const { incidents, metrics, analysts, loading, error, reload } = useDashboard()
  const open = incidents.filter(item => !finalStates.has(item.status))
  const critical = open.filter(item => item.priority === 'CRITICAL')
  const recent = [...incidents].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5)
  const states = stateNames.map(status => ({ status, count: incidents.filter(item => item.status === status).length }))
  const maximum = Math.max(1, ...states.map(item => item.count))

  return (
    <div className='stack'>
      <PageHeader eyebrow='CIRS / OVERVIEW' title={isIT ? 'Security overview' : 'My overview'}>
        <button className='button secondary' onClick={reload} disabled={loading}>Refresh dashboard</button>
        {!isIT && <Link className='button' to='/incidents/new'>Report an incident</Link>}
      </PageHeader>
      <p className='muted'>Welcome back, {user.name}. {isIT ? 'Monitor the campus incident response.' : 'Track the incidents you have reported.'}</p>
      {loading && <Loading />}
      {error && <ErrorMessage message={error} />}
      {!loading && !error && (
        <>
          <div className='metric-grid'>
            <section className='metric-card panel' aria-label='Open incidents'>
              <span className='muted'>Open incidents</span><strong>{isIT ? metrics.activeIncidents : open.length}</strong><span>Awaiting final closure</span>
            </section>
            <section className='metric-card panel' aria-label='Critical alerts'>
              <span className='muted'>Critical alerts</span><strong>{isIT ? metrics.criticalAlerts : critical.length}</strong><span>Open and critical priority</span>
            </section>
            <section className='metric-card panel' aria-label={isIT ? 'Online analysts' : 'Total reports'}>
              <span className='muted'>{isIT ? 'Online analysts' : 'Total reports'}</span><strong>{isIT ? metrics.onlineAnalysts : incidents.length}</strong><span>{isIT ? 'Active signed-in analysts' : 'Submitted from your account'}</span>
            </section>
          </div>
          <div className='split'>
            <section className='panel stack' aria-labelledby='incident-status-heading'>
              <div><p className='eyebrow'>WORKLOAD</p><h2 id='incident-status-heading'>Incidents by status</h2></div>
              {incidents.length === 0
                ? <EmptyState>No incidents yet. New reports will appear here.</EmptyState>
                : <div className='stack status-chart'>{states.map(({ status, count }) => (
                    <div className='chart-row' key={status}>
                      <span>{pretty(status)}</span>
                      <div className='chart-track' aria-hidden='true'><div className='chart-bar' style={{ width: `${count / maximum * 100}%` }} /></div>
                      <strong>{count}</strong>
                    </div>
                  ))}</div>}
            </section>
            <section className='panel stack' aria-labelledby='workspace-heading'>
              <div><p className='eyebrow'>WORKSPACE</p><h2 id='workspace-heading'>Your next action</h2></div>
              <p>{isIT ? `${open.length} open incident${open.length === 1 ? '' : 's'} across the campus. Review the queue to assign or continue treatment.` : 'A suspicious email, unexpected access or device issue? Share the facts with the IT team.'}</p>
              <Link className='button secondary' to={isIT ? '/incidents' : '/incidents/new'}>{isIT ? 'Open incident queue' : 'Create a report'}</Link>
              {isIT && <p className='muted'>{analysts.length} active analyst profile{analysts.length === 1 ? '' : 's'} available for assignment. Online status is calculated from valid sessions.</p>}
            </section>
          </div>
          <section className='panel stack' aria-labelledby='recent-incidents-heading'>
            <div className='toolbar'><div><p className='eyebrow'>LATEST ACTIVITY</p><h2 id='recent-incidents-heading'>Recently updated incidents</h2></div><Link to='/incidents'>View all incidents</Link></div>
            {recent.length === 0
              ? <EmptyState>Your incident activity will appear here.</EmptyState>
              : <div className='table-wrap'><table className='data-table'>
                  <thead><tr><th>Incident</th><th>Status</th><th>Priority</th><th>Updated</th></tr></thead>
                  <tbody>{recent.map(item => <tr key={item.id}>
                    <td><Link to={`/incidents/${item.id}`}>#{item.id} · {item.title}</Link></td>
                    <td><StatusBadge value={item.status} /></td><td><StatusBadge value={item.priority} /></td>
                    <td><time dateTime={item.updatedAt}>{dateLabel(item.updatedAt)}</time></td>
                  </tr>)}</tbody>
                </table></div>}
          </section>
        </>
      )}
    </div>
  )
}
