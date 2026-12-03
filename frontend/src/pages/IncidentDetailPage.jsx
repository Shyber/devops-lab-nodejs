import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useResource } from '../hooks/useResource.js'
import { useIncident } from '../hooks/useIncident.js'
import { EmptyState, ErrorMessage, Loading, PageHeader, StatusBadge } from '../components/Feedback.jsx'

const transitions = { REPORTED: ['REJECTED'], ASSIGNED: ['IN_PROGRESS', 'REJECTED'], IN_PROGRESS: ['RESOLVED', 'REJECTED'], RESOLVED: ['CLOSED'], CLOSED: [], REJECTED: [] }
const readable = value => String(value).replaceAll('_', ' ').toLowerCase()
const date = value => value ? new Date(value).toLocaleString() : '—'
const historyValue = value => value === null || value === undefined ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value)

function EditIncidentForm ({ incident, categories, busy, onSave, onCancel }) {
  const [title, setTitle] = useState(incident.title)
  const [description, setDescription] = useState(incident.description)
  const [categoryId, setCategoryId] = useState(String(incident.categoryId))
  const currentCategoryListed = categories.some(category => category.id === incident.categoryId)
  return <form className='stack' onSubmit={async event => {
    event.preventDefault()
    const values = { title: title.trim(), description: description.trim() }
    if (Number(categoryId) !== incident.categoryId) values.categoryId = Number(categoryId)
    await onSave(values)
  }}>
    <label className='field'>Incident title<input required minLength={5} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} disabled={busy} /></label>
    <label className='field'>Description<textarea required minLength={20} maxLength={5000} rows={5} value={description} onChange={event => setDescription(event.target.value)} disabled={busy} /></label>
    <label className='field'>Category<select required value={categoryId} onChange={event => setCategoryId(event.target.value)} disabled={busy}>
      {!currentCategoryListed && <option value={incident.categoryId}>Current category #{incident.categoryId}</option>}
      {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
    </select></label>
    <div className='toolbar'><button className='button' disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button><button type='button' className='button secondary' onClick={onCancel} disabled={busy}>Cancel editing</button></div>
  </form>
}

function WorkflowControls ({ incident, analysts, busy, mutate }) {
  const [analystId, setAnalystId] = useState(incident.assignedAnalystId ? String(incident.assignedAnalystId) : '')
  const [priority, setPriority] = useState(incident.priority)
  const [nextStatus, setNextStatus] = useState('')
  const [reason, setReason] = useState('')
  const statuses = transitions[incident.status] || []
  const needsReason = ['RESOLVED', 'REJECTED'].includes(nextStatus)
  return <section className='panel stack' aria-labelledby='workflow-title'>
    <h2 id='workflow-title'>Incident workflow</h2>
    <form className='stack' onSubmit={async event => { event.preventDefault(); await mutate('/api/assignments', { method: 'POST', body: { incidentId: incident.id, analystId: Number(analystId) } }) }}>
      <label className='field'>Analyst<select required value={analystId} onChange={event => setAnalystId(event.target.value)} disabled={busy || !analysts.length}>
        <option value=''>Select an analyst</option>{analysts.map(analyst => <option key={analyst.id} value={analyst.id}>{analyst.name}</option>)}
      </select></label>
      {!analysts.length && <p className='muted'>An administrator must create an active analyst account before assignment.</p>}
      <button className='button secondary' disabled={busy || !analystId || Number(analystId) === incident.assignedAnalystId}>Assign analyst</button>
    </form>
    <form className='stack' onSubmit={async event => { event.preventDefault(); await mutate(`/api/incidents/${incident.id}/priority`, { method: 'PATCH', body: { priority } }) }}>
      <label className='field'>Priority<select value={priority} onChange={event => setPriority(event.target.value)} disabled={busy}>{['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map(value => <option key={value} value={value}>{readable(value)}</option>)}</select></label>
      <button className='button secondary' disabled={busy || priority === incident.priority}>Update priority</button>
    </form>
    {statuses.length > 0 && <form className='stack' onSubmit={async event => { event.preventDefault(); const body = { status: nextStatus }; if (needsReason) body.reason = reason.trim(); if (await mutate(`/api/incidents/${incident.id}/status`, { method: 'PATCH', body })) { setNextStatus(''); setReason('') } }}>
      <label className='field'>Next status<select required value={nextStatus} onChange={event => setNextStatus(event.target.value)} disabled={busy}><option value=''>Choose a transition</option>{statuses.map(value => <option key={value} value={value}>{readable(value)}</option>)}</select></label>
      {needsReason && <label className='field'>Reason<textarea required maxLength={2000} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} /><span className='muted'>This explanation will be visible to the reporter.</span></label>}
      <button className='button' disabled={busy || !nextStatus}>Update status</button>
    </form>}
  </section>
}

export default function IncidentDetailPage () {
  const { id } = useParams()
  const { isIT } = useAuth()
  const { incident, comments, history, loading, error, busy, mutationError, reload, mutate } = useIncident(id)
  const categories = useResource('/api/categories')
  const analysts = useResource(isIT ? '/api/analysts' : null)
  const [editing, setEditing] = useState(false)
  const [comment, setComment] = useState('')
  const [internal, setInternal] = useState(false)
  const final = incident && ['CLOSED', 'REJECTED'].includes(incident.status)

  if (loading) return <Loading />
  if (error) return <div className='stack'><ErrorMessage message={error} /><button className='button secondary' onClick={reload}>Retry incident</button><Link to='/incidents'>Back to incidents</Link></div>
  if (!incident) return <EmptyState>Incident not found.</EmptyState>
  const categoryName = categories.data?.find(category => category.id === incident.categoryId)?.name || `Category #${incident.categoryId}`
  const analystName = analysts.data?.find(analyst => analyst.id === incident.assignedAnalystId)?.name || (incident.assignedAnalystId ? `Analyst #${incident.assignedAnalystId}` : 'Unassigned')

  return <div className='stack'>
    <PageHeader eyebrow={`Incident #${incident.id}`} title={incident.title}><div className='toolbar'><StatusBadge value={incident.status} /><StatusBadge value={incident.priority} /><Link to='/incidents'>Back to incidents</Link></div></PageHeader>
    <ErrorMessage message={mutationError} />
    {final && <p className='notice' role='status'>This incident is {readable(incident.status)} and is read-only.</p>}
    <div className='split'>
      <section className='panel stack' aria-labelledby='report-title'>
        <div className='toolbar'><h2 id='report-title'>Report details</h2><button className='button secondary' onClick={reload} disabled={busy}>Refresh incident</button></div>
        {editing && !final ? <><ErrorMessage message={categories.error} /><EditIncidentForm key={incident.id} incident={incident} categories={categories.data || []} busy={busy || categories.loading} onCancel={() => setEditing(false)} onSave={async values => { if (await mutate(`/api/incidents/${incident.id}`, { method: 'PUT', body: values })) setEditing(false) }} /></> : <>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{incident.description}</p>
          <dl><dt>Category</dt><dd>{categoryName}</dd><dt>Assigned to</dt><dd>{analystName}</dd><dt>Reporter</dt><dd>Account #{incident.reporterId}</dd><dt>Created</dt><dd>{date(incident.createdAt)}</dd><dt>Last updated</dt><dd>{date(incident.updatedAt)}</dd></dl>
          {!final && <button className='button secondary' disabled={busy} onClick={() => setEditing(true)}>Edit incident</button>}
        </>}
      </section>
      {isIT && !final && <div className='stack'><ErrorMessage message={analysts.error} />{analysts.loading ? <Loading /> : <WorkflowControls key={`${incident.id}-${incident.status}-${incident.assignedAnalystId}-${incident.priority}`} incident={incident} analysts={analysts.data || []} busy={busy} mutate={mutate} />}</div>}
    </div>
    <section className='panel stack' aria-labelledby='comments-title'>
      <h2 id='comments-title'>Comments</h2>
      {!comments.length && <EmptyState>No comments yet.</EmptyState>}
      {comments.map(item => <article key={item.id} className='panel stack'><p className='muted'>Account #{item.authorId} · {date(item.createdAt)}{item.isInternal ? ' · Internal note' : ' · Public comment'}</p><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.text}</p></article>)}
      {!final && <form className='stack' onSubmit={async event => { event.preventDefault(); if (await mutate(`/api/incidents/${incident.id}/comments`, { method: 'POST', body: { text: comment.trim(), isInternal: isIT && internal } })) { setComment(''); setInternal(false) } }}>
        <label className='field'>Comment<textarea required maxLength={2000} rows={3} value={comment} onChange={event => setComment(event.target.value)} disabled={busy} /></label>
        {isIT && <label><input type='checkbox' checked={internal} onChange={event => setInternal(event.target.checked)} disabled={busy} /> Internal note (IT only)</label>}
        <button className='button' disabled={busy || !comment.trim()}>Add comment</button>
      </form>}
    </section>
    <section className='panel stack' aria-labelledby='history-title'>
      <h2 id='history-title'>Change history</h2>
      {!history.length && <EmptyState>No changes recorded.</EmptyState>}
      {history.length > 0 && <div className='table-wrap'><table className='data-table'><thead><tr><th>When</th><th>Action</th><th>Actor</th><th>Previous value</th><th>New value</th></tr></thead><tbody>{history.map((item, index) => <tr key={`${item.at}-${index}`}><td>{date(item.at)}</td><td>{readable(item.action)}</td><td>#{item.actorId}</td><td style={{ overflowWrap: 'anywhere' }}>{historyValue(item.oldValue)}</td><td style={{ overflowWrap: 'anywhere' }}>{historyValue(item.newValue)}</td></tr>)}</tbody></table></div>}
    </section>
  </div>
}
