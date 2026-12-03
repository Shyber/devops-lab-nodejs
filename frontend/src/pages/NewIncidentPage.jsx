import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import useResource from '../hooks/useResource.js'
import IncidentForm from '../components/IncidentForm.jsx'
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/Feedback.jsx'

export default function NewIncidentPage () {
  const { user, ready } = useAuth()
  const navigate = useNavigate()
  const { data: categories, loading, error, reload } = useResource(user?.role === 'USER' ? '/api/categories' : null)

  async function createIncident (values) {
    const incident = await api('/api/incidents', { method: 'POST', body: values })
    if (!Number.isSafeInteger(incident?.id)) throw new Error('The server did not return the created incident. Refresh your incident list before trying again.')
    navigate(`/incidents/${incident.id}`)
  }

  if (!ready) return <Loading />
  if (user?.role !== 'USER') {
    return <section className='stack'><PageHeader eyebrow='Incidents' title='Report an incident' /><p className='notice'>Sign in with a campus user account to submit an incident. IT accounts manage existing reports.</p><Link className='button secondary' to='/incidents'>Back to incidents</Link></section>
  }

  return (
    <section className='stack'>
      <PageHeader eyebrow='Campus support' title='Report an incident'>Describe the issue so the IT team can help.</PageHeader>
      {loading && <Loading />}
      {error && <div className='panel stack'><ErrorMessage message={error} /><button className='button secondary' type='button' onClick={reload}>Retry categories</button></div>}
      {!loading && !error && Array.isArray(categories) && categories.some(category => category.active !== false) && <IncidentForm categories={categories} onCreate={createIncident} />}
      {!loading && !error && Array.isArray(categories) && !categories.some(category => category.active !== false) && <EmptyState>No active categories are available. Ask an administrator to enable a category before submitting.</EmptyState>}
      {!loading && !error && !Array.isArray(categories) && <ErrorMessage message='Categories could not be read. Refresh this page to try again.' />}
    </section>
  )
}
