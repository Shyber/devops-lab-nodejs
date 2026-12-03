import { useRef, useState } from 'react'
import { api } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useResource } from '../hooks/useResource.js'
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/Feedback.jsx'

export default function CategoriesPage () {
  const { isAdmin } = useAuth()
  const { data, loading, error, reload } = useResource(isAdmin ? '/api/categories?active=all' : null)
  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const actionLock = useRef(false)

  async function save (values, category = editing) {
    if (actionLock.current) return
    actionLock.current = true
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await api(category ? `/api/categories/${category.id}` : '/api/categories', { method: category ? 'PUT' : 'POST', body: values })
      setName('')
      setEditing(null)
      setNotice(category ? 'Category updated.' : 'Category created.')
      reload()
    } catch (error) { setActionError(error.message) } finally { actionLock.current = false; setBusy(false) }
  }

  if (!isAdmin) return <ErrorMessage message='Administrator access is required.' />
  return (
    <div className='stack'>
      <PageHeader eyebrow='Administration' title='Categories'><p className='muted'>Keep incident classification consistent. Retire a category instead of erasing its history.</p></PageHeader>
      <section className='panel stack' aria-labelledby='category-form-title'>
        <h2 id='category-form-title'>{editing ? `Edit category #${editing.id}` : 'Create a category'}</h2>
        <ErrorMessage message={actionError} />
        {notice && <p className='notice' role='status'>{notice}</p>}
        <form className='stack' onSubmit={event => { event.preventDefault(); save({ name: name.trim() }) }}>
          <label className='field'>Category name<input required maxLength={100} value={name} onChange={event => setName(event.target.value)} disabled={busy} /></label>
          <div className='toolbar'><button className='button' disabled={busy}>{busy ? 'Saving…' : editing ? 'Save category' : 'Create category'}</button>{editing && <button type='button' className='button secondary' disabled={busy} onClick={() => { setEditing(null); setName(''); setActionError('') }}>Cancel</button>}</div>
        </form>
      </section>
      <section className='panel stack' aria-labelledby='categories-title'>
        <div className='toolbar'><h2 id='categories-title'>Classification library</h2><button className='button secondary' onClick={reload} disabled={loading || busy}>Refresh categories</button></div>
        {loading && <Loading />}
        <ErrorMessage message={error} />
        {!loading && !error && !data?.length && <EmptyState>No categories to display.</EmptyState>}
        {!loading && !error && Boolean(data?.length) && <div className='table-wrap'><table className='data-table'>
          <thead><tr><th>Name</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{data.map(category => <tr key={category.id}><td>{category.name}</td><td>{category.active ? 'Active' : 'Inactive'}</td><td><div className='toolbar'>
            <button className='button secondary' disabled={busy} onClick={() => { setEditing(category); setName(category.name); setActionError(''); setNotice('') }} aria-label={`Edit ${category.name}`}>Edit</button>
            <button className='button secondary' disabled={busy} onClick={() => save({ active: !category.active }, category)} aria-label={`${category.active ? 'Deactivate' : 'Activate'} ${category.name}`}>{category.active ? 'Deactivate' : 'Activate'}</button>
          </div></td></tr>)}</tbody>
        </table></div>}
      </section>
    </div>
  )
}
