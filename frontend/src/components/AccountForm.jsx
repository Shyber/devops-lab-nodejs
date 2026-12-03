import { useState } from 'react'

export default function AccountForm ({ account, busy, onSubmit, onCancel }) {
  const [name, setName] = useState(account?.name || '')
  const [email, setEmail] = useState(account?.email || '')
  const [role, setRole] = useState(account?.role || 'USER')
  const [active, setActive] = useState(account?.active ?? true)
  const [password, setPassword] = useState('')
  const [validationError, setValidationError] = useState('')

  async function submit (event) {
    event.preventDefault()
    setValidationError('')
    if (password && new TextEncoder().encode(password).length > 72) {
      setValidationError('The password must contain at most 72 UTF-8 bytes.')
      return
    }
    const values = { name: name.trim(), email: email.trim(), role, active }
    if (password) values.password = password
    await onSubmit(values)
  }

  return (
    <form className='stack' onSubmit={submit}>
      <div className='field-grid'>
        <label className='field'>Full name<input required minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)} autoComplete='name' disabled={busy} /></label>
        <label className='field'>Email<input required type='email' maxLength={254} value={email} onChange={event => setEmail(event.target.value)} autoComplete='email' disabled={busy} /></label>
        <label className='field'>Role<select value={role} onChange={event => setRole(event.target.value)} disabled={busy}>
          <option value='USER'>Campus user</option><option value='ANALYST'>Analyst</option><option value='ADMIN'>Administrator</option>
        </select></label>
        <label className='field'>{account ? 'New password (optional)' : 'Initial password'}<input required={!account} type='password' minLength={12} value={password} onChange={event => setPassword(event.target.value)} autoComplete='new-password' disabled={busy} /></label>
      </div>
      <p className='muted'>Passwords need at least 12 characters and at most 72 UTF-8 bytes. Leave the password blank when editing to keep it unchanged.</p>
      <label><input type='checkbox' checked={active} onChange={event => setActive(event.target.checked)} disabled={busy} /> Account active</label>
      {validationError && <p className='error' role='alert'>{validationError}</p>}
      <div className='toolbar'><button className='button' type='submit' disabled={busy}>{busy ? 'Saving…' : account ? 'Save account' : 'Create account'}</button>{onCancel && <button className='button secondary' type='button' onClick={onCancel} disabled={busy}>Cancel</button>}</div>
    </form>
  )
}
