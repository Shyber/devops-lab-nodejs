import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import useResource from '../hooks/useResource.js'
import useIncidents from '../hooks/useIncidents.js'
import IncidentRow from '../components/IncidentRow.jsx'
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/Feedback.jsx'

const statuses = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED']
const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const label = value => value.replaceAll('_', ' ').toLowerCase().replace(/^./, first => first.toUpperCase())

export default function IncidentsPage () {
  const { user, isIT } = useAuth()
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const categoriesResource = useResource('/api/categories')
  const { incidents, loading, error, actionError, deletingId, reload, deleteIncident, pagination, page, pageSize, setPage, setPageSize } = useIncidents({ status, priority, categoryId })
  const categories = Array.isArray(categoriesResource.data) ? categoriesResource.data : []

  async function confirmDelete (incident) {
    if (window.confirm(`Delete incident #${incident.id}: ${incident.title}? This cannot be undone.`)) await deleteIncident(incident.id)
  }

  function clearFilters () {
    setPage(1)
    setStatus('')
    setPriority('')
    setCategoryId('')
  }

  return (
    <section className='stack'>
      <PageHeader eyebrow={isIT ? 'IT workspace' : 'Campus support'} title={isIT ? 'Incidents' : 'My incidents'}>
        {isIT ? 'Review incoming reports and follow their progress.' : 'Track the issues you have reported to the IT team.'}
      </PageHeader>
      <div className='toolbar'>
        {user?.role === 'USER' && <Link className='button' to='/incidents/new'>Report an incident</Link>}
        <button className='button secondary' type='button' onClick={reload} disabled={loading}>Refresh incidents</button>
      </div>
      {isIT && (
        <div className='panel field-grid' aria-label='Incident filters'>
          <label className='field' htmlFor='filter-status'>Status<select id='filter-status' value={status} onChange={event => { setPage(1); setStatus(event.target.value) }}><option value=''>All statuses</option>{statuses.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
          <label className='field' htmlFor='filter-priority'>Priority<select id='filter-priority' value={priority} onChange={event => { setPage(1); setPriority(event.target.value) }}><option value=''>All priorities</option>{priorities.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
          <label className='field' htmlFor='filter-category'>Category<select id='filter-category' value={categoryId} onChange={event => { setPage(1); setCategoryId(event.target.value) }}><option value=''>All categories</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <div className='toolbar'><button className='button secondary' type='button' onClick={clearFilters}>Clear filters</button></div>
        </div>
      )}
      {categoriesResource.error && <div className='notice'>Category names are unavailable. <button className='button secondary' type='button' onClick={categoriesResource.reload}>Retry categories</button></div>}
      <ErrorMessage message={actionError} />
      {loading && <Loading />}
      {error && <div className='panel stack'><ErrorMessage message={error} /><button className='button secondary' type='button' onClick={reload}>Retry incidents</button></div>}
      {!loading && !error && incidents.length === 0 && <EmptyState>{status || priority || categoryId ? 'No incidents match these filters.' : 'No incidents to show yet.'}</EmptyState>}
      {!loading && !error && incidents.length > 0 && (
        <div className='panel table-wrap'>
          <table className='data-table'>
            <caption className='sr-only'>{isIT ? 'Incident reports' : 'Your incident reports'}</caption>
            <thead><tr><th scope='col'>ID</th><th scope='col'>Incident</th><th scope='col'>Category</th><th scope='col'>Status</th><th scope='col'>Priority</th>{isIT && <><th scope='col'>Reporter</th><th scope='col'>Assigned analyst</th></>}<th scope='col'>Reported</th><th scope='col'>Actions</th></tr></thead>
            <tbody>{incidents.map(incident => (
              <IncidentRow key={incident.id} incident={incident} showIT={isIT} categoryName={categories.find(category => category.id === incident.categoryId)?.name} canDelete={incident.status === 'REPORTED' && incident.assignedAnalystId == null && (isIT || incident.reporterId === user?.id)} busy={deletingId !== null} onDelete={confirmDelete} />
            ))}</tbody>
          </table>
        </div>
      )}
      <nav className='panel toolbar' aria-label='Incident pagination'>
        <label className='field' htmlFor='incident-page-size'>Rows per page<select id='incident-page-size' value={pageSize} onChange={event => setPageSize(Number(event.target.value))} disabled={loading}><option value={20}>20</option><option value={50}>50</option></select></label>
        <button className='button secondary' type='button' onClick={() => setPage(page - 1)} disabled={loading || page <= 1 || !pagination?.total}>Previous page</button>
        <span className='muted' aria-live='polite'>{pagination ? `Page ${pagination.total ? pagination.page : 0} of ${pagination.totalPages} · ${pagination.total} incidents` : loading ? 'Loading page…' : 'Page unavailable'}</span>
        <button className='button secondary' type='button' onClick={() => setPage(page + 1)} disabled={loading || !pagination?.total || page >= pagination.totalPages}>Next page</button>
      </nav>
    </section>
  )
}
