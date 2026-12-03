import { NavLink } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { ErrorMessage } from './Feedback.jsx'

export default function Header () {
  const { user, isIT, isAdmin, logout } = useAuth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function signOut () {
    setBusy(true); setError('')
    try { await logout() } catch (error) { setError(error.message) } finally { setBusy(false) }
  }
  return <aside className="sidebar">
    <NavLink className="brand" to="/" aria-label="CIRS home"><span className="brand-mark" aria-hidden="true">◒</span> cirs<span className="brand-dot">.</span></NavLink>
    <div><p className="nav-caption">WORKSPACE</p><nav aria-label="Main navigation">
      <NavLink to="/" end><span aria-hidden="true">▦</span> Overview</NavLink>
      <NavLink to="/incidents"><span aria-hidden="true">▤</span> {isIT ? 'Incidents' : 'My incidents'}</NavLink>
      {user.role === 'USER' && <NavLink to="/incidents/new"><span aria-hidden="true">＋</span> Report an incident</NavLink>}
      {isAdmin && <><NavLink to="/accounts"><span aria-hidden="true">♧</span> Team & accounts</NavLink><NavLink to="/categories"><span aria-hidden="true">◇</span> Categories</NavLink></>}
      <NavLink to="/connection"><span aria-hidden="true">⌁</span> Connection</NavLink>
    </nav></div>
    <div className="sidebar-bottom"><span className="workspace-label"><i /> Campus workspace</span><div className="identity"><span className="avatar">{user.name.slice(0, 1)}</span><div><strong>{user.name}</strong><small>{user.role}</small></div></div><ErrorMessage message={error} /><button className="button secondary full-width" disabled={busy} onClick={signOut}>{busy ? 'Signing out…' : 'Sign out'}</button></div>
  </aside>
}
