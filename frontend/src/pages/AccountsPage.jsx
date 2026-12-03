import { useRef, useState } from 'react'
import { api } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useResource } from '../hooks/useResource.js'
import AccountForm from '../components/AccountForm.jsx'
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/Feedback.jsx'

export default function AccountsPage () {
  const { user, isAdmin, refresh } = useAuth()
  const { data, loading, error, reload } = useResource(isAdmin ? '/api/users' : null)
  const [editing, setEditing] = useState(null)
  const [formKey, setFormKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const actionLock = useRef(false)

  async function save (values, account = editing) {
    if (actionLock.current) return
    actionLock.current = true
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await api(account ? `/api/users/${account.id}` : '/api/users', { method: account ? 'PUT' : 'POST', body: values })
      if (account?.id === user.id) {
        // Refresh the role before reloading an administrator-only resource.
        const current = await refresh()
        if (current.role !== 'ADMIN') return
      }
      setEditing(null)
      setFormKey(value => value + 1)
      setNotice(account ? 'Account updated.' : 'Account created.')
      reload()
    } catch (error) { setActionError(error.message) } finally { actionLock.current = false; setBusy(false) }
  }

  if (!isAdmin) return <ErrorMessage message='Administrator access is required.' />
  return (
    <div className='stack'>
      <PageHeader eyebrow='Administration' title='Accounts'><p className='muted'>Manage access without deleting incident and comment ownership.</p></PageHeader>
      <section className='panel stack' aria-labelledby='account-form-title'>
        <h2 id='account-form-title'>{editing ? `Edit account #${editing.id}` : 'Create an account'}</h2>
        <ErrorMessage message={actionError} />
        {notice && <p className='notice' role='status'>{notice}</p>}
        <AccountForm key={`${editing?.id || 'new'}-${formKey}`} account={editing} busy={busy} onSubmit={values => save(values)} onCancel={editing ? () => { setEditing(null); setActionError('') } : undefined} />
      </section>
      <section className='panel stack' aria-labelledby='accounts-title'>
        <div className='toolbar'><h2 id='accounts-title'>Team accounts</h2><button className='button secondary' onClick={reload} disabled={loading || busy}>Refresh accounts</button></div>
        {loading && <Loading />}
        <ErrorMessage message={error} />
        {!loading && !error && !data?.length && <EmptyState>No accounts to display.</EmptyState>}
        {!loading && !error && Boolean(data?.length) && <div className='table-wrap'><table className='data-table'>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{data.map(account => <tr key={account.id}>
            <td>{account.name}</td><td>{account.email}</td><td>{account.role}</td><td>{account.active ? 'Active' : 'Inactive'}</td>
            <td><div className='toolbar'><button className='button secondary' disabled={busy} onClick={() => { setEditing(account); setActionError(''); setNotice('') }} aria-label={`Edit ${account.name}`}>Edit</button>
              <button className='button secondary' disabled={busy} onClick={() => {
                if (window.confirm(`${account.active ? 'Deactivate' : 'Activate'} the account for ${account.name}?`)) save({ active: !account.active }, account)
              }} aria-label={`${account.active ? 'Deactivate' : 'Activate'} ${account.name}`}>{account.active ? 'Deactivate' : 'Activate'}</button></div></td>
          </tr>)}</tbody>
        </table></div>}
      </section>
    </div>
  )
}
