import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useResource } from '../hooks/useResource.js'
import { api } from '../lib/api.js'
import { ErrorMessage, Loading } from '../components/Feedback.jsx'

export default function LoginPage () {
  const { user, login, sessionMessage } = useAuth()
  const setup = useResource('/api/setup/status')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [setupComplete, setSetupComplete] = useState(false)
  if (user) return <Navigate to="/" replace />
  const firstRun = !setupComplete && Boolean(setup.data?.required)
  async function submit (event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      if (firstRun) {
        try {
          await api('/api/setup', { method: 'POST', body: { name, email, password } })
        } catch (error) {
          if (error.status === 409 && error.code === 'SETUP_COMPLETE') {
            setSetupComplete(true)
            setup.reload()
            setError('Initial setup is already complete. Sign in with an existing account.')
            return
          }
          throw error
        }
        // The account now exists even when the following automatic login fails.
        setSetupComplete(true)
        setup.reload()
      }
      await login(email, password)
      setPassword('')
    } catch (error) { setError(error.message) } finally { setBusy(false) }
  }
  return <main className="auth-page"><section className="auth-story"><div className="brand"><span className="brand-mark">◒</span> cirs<span className="brand-dot">.</span></div><div><p className="eyebrow">CAMPUS INCIDENT RESPONSE</p><h1>A clearer path<br />from report<br />to resolution<span>.</span></h1><p>One workspace to report incidents,<br />coordinate a response and follow progress.</p></div><p className="auth-footnote">Cyber Incident Reporting System</p></section><section className="auth-form"><div className="auth-card"><p className="eyebrow">{firstRun ? 'FIRST INSTALLATION' : 'WELCOME BACK'}</p><h2>{firstRun ? 'Create your administrator' : 'Sign in to your workspace'}</h2><p className="muted">{firstRun ? 'Set up the first administrator to start using CIRS.' : 'Use the account provided by your administrator.'}</p>{sessionMessage && <p className="notice" role="status">{sessionMessage}</p>}{!setupComplete && setup.loading ? <Loading /> : !setupComplete && setup.error ? <><ErrorMessage message={setup.error} /><button className="button secondary" onClick={setup.reload}>Retry connection</button></> : <form onSubmit={submit} className="stack">
      {firstRun && <label className="field">Name<input required minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)} autoComplete="name" /></label>}
      <label className="field">Email<input type="email" required autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="field">Password<input type="password" required minLength={firstRun ? 12 : undefined} autoComplete={firstRun ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} /></label>
      {firstRun && <p className="field-hint">Use at least 12 characters. Passwords are stored as hashes.</p>}
      <ErrorMessage message={error} /><button className="button full-width" disabled={busy}>{busy ? 'Please wait…' : firstRun ? 'Create administrator' : 'Sign in'}</button>
    </form>}</div></section></main>
}
