import { Navigate, Route, Routes, Link } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import Header from './components/Header.jsx'
import { Loading } from './components/Feedback.jsx'
import LoginPage from './pages/LoginPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import IncidentsPage from './pages/IncidentsPage.jsx'
import NewIncidentPage from './pages/NewIncidentPage.jsx'
import IncidentDetailPage from './pages/IncidentDetailPage.jsx'
import AccountsPage from './pages/AccountsPage.jsx'
import CategoriesPage from './pages/CategoriesPage.jsx'
import ConnectionPage from './pages/ConnectionPage.jsx'

function AdminOnly ({ children }) {
  return useAuth().isAdmin ? children : <Navigate to="/" replace />
}
export default function App () {
  const { user, ready } = useAuth()
  if (!ready) return <div className="startup"><Loading /></div>
  if (!user) return <LoginPage />
  return <div className="app-shell"><Header /><div className="workspace"><header className="topbar"><span>Incident response <span className="muted">/ Campus</span></span><span className="topbar-user">{user.role.replace('_', ' ')}<span className="avatar small">{user.name.slice(0, 1)}</span></span></header><main className="page" id="main-content"><Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/login" element={<Navigate to="/" replace />} />
    <Route path="/incidents" element={<IncidentsPage />} />
    <Route path="/incidents/new" element={user.role === 'USER' ? <NewIncidentPage /> : <Navigate to="/incidents" replace />} />
    <Route path="/incidents/:id" element={<IncidentDetailPage />} />
    <Route path="/accounts" element={<AdminOnly><AccountsPage /></AdminOnly>} />
    <Route path="/categories" element={<AdminOnly><CategoriesPage /></AdminOnly>} />
    <Route path="/connection" element={<ConnectionPage />} />
    <Route path="*" element={<section className="panel"><p className="eyebrow">404</p><h1>Page not found</h1><Link to="/">Back to overview</Link></section>} />
  </Routes></main><footer className="page-footer"><span>CIRS · Campus incident response</span><span>Report. Respond. Resolve.</span></footer></div></div>
}
