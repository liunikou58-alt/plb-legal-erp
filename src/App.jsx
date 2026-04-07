import { useState, useEffect, createContext, useContext } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router-dom'
import './index.css'

// Pages
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import CaseControl from './pages/CaseControl'
import CaseDetail from './pages/CaseDetail'
import DocumentEditor from './pages/DocumentEditor'
import FileManager from './pages/FileManager'
import Translator from './pages/Translator'
import MediaGenerator from './pages/MediaGenerator'
import SocialManager from './pages/SocialManager'
import LiveTranslator from './pages/LiveTranslator'
import LanguagePractice from './pages/LanguagePractice'
import FileSync from './pages/FileSync'

// Icons from Lucide
import { LayoutDashboard, Briefcase, FileText, FolderOpen, Languages, Film, Share2, Mic, GraduationCap, Cloud, Bell, LogOut, Menu, ChevronRight, AlertTriangle } from 'lucide-react'

// Auth Context
const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const API = import.meta.env.DEV ? 'http://localhost:3005/api' : '/api'

// Auth Provider
function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('cf_token'))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (token) {
      fetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.ok ? r.json() : Promise.reject())
        .then(data => { setUser(data.user); setLoading(false) })
        .catch(() => { setToken(null); localStorage.removeItem('cf_token'); setLoading(false) })
    } else {
      setLoading(false)
    }
  }, [token])

  const login = async (username, password) => {
    const res = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) })
    if (!res.ok) throw new Error('Login failed')
    const data = await res.json()
    setToken(data.token)
    setUser(data.user)
    localStorage.setItem('cf_token', data.token)
    return data
  }

  const logout = () => { setToken(null); setUser(null); localStorage.removeItem('cf_token') }

  const apiFetch = async (path, options = {}) => {
    const res = await fetch(`${API}${path}`, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } })
    if (!res.ok) throw new Error(`API Error: ${res.status}`)
    return res.json()
  }

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="loading-spinner" /></div>

  return <AuthContext.Provider value={{ user, token, login, logout, apiFetch }}>{children}</AuthContext.Provider>
}

// Sidebar Component
function Sidebar({ notifications }) {
  const location = useLocation()
  const { logout, user } = useAuth()
  const urgentCount = notifications?.filter(n => n.type === 'warning' && !n.is_read).length || 0

  const navItems = [
    { section: '核心業務', items: [
      { path: '/dashboard', label: '儀表板', icon: LayoutDashboard },
      { path: '/cases', label: '案件管制表', icon: Briefcase, badge: urgentCount > 0 ? urgentCount : null, badgeType: 'danger' },
      { path: '/documents', label: 'AI 文書生成', icon: FileText },
      { path: '/files', label: '檔案歸檔管理', icon: FolderOpen },
    ]},
    { section: 'AI 智慧工具', items: [
      { path: '/translator', label: '四語翻譯切換', icon: Languages },
      { path: '/media', label: '多媒體生成', icon: Film },
      { path: '/social', label: '社群自動發布', icon: Share2 },
      { path: '/live-translate', label: '視訊即時翻譯', icon: Mic },
      { path: '/language', label: 'AI 語言教練', icon: GraduationCap },
    ]},
    { section: '系統管理', items: [
      { path: '/sync', label: '雲端同步', icon: Cloud },
    ]},
  ]

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h2>ClientFlow</h2>
        <span>AI 法律事務所 ERP</span>
      </div>
      <nav className="sidebar-nav">
        {navItems.map(section => (
          <div className="sidebar-section" key={section.section}>
            <div className="sidebar-section-title">{section.section}</div>
            {section.items.map(item => (
              <Link to={item.path} key={item.path} className={`sidebar-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}>
                <item.icon size={18} />
                <span>{item.label}</span>
                {item.badge && <span className={`badge badge-${item.badgeType || 'info'}`}>{item.badge}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div style={{ padding: '16px', borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 700 }}>
            {user?.display_name?.[0] || 'A'}
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600 }}>{user?.display_name || 'Admin'}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{user?.role || 'admin'}</div>
          </div>
        </div>
        <button onClick={logout} className="btn btn-ghost btn-sm w-full" style={{ justifyContent: 'flex-start' }}>
          <LogOut size={14} /> 登出系統
        </button>
      </div>
    </aside>
  )
}

// Layout Component
function AdminLayout({ children }) {
  const [notifications, setNotifications] = useState([])
  const { apiFetch } = useAuth()

  useEffect(() => {
    apiFetch('/notifications').then(data => setNotifications(data.notifications)).catch(() => {})
  }, [])

  return (
    <div className="app-layout">
      <Sidebar notifications={notifications} />
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

// Protected Route
function ProtectedRoute({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <AdminLayout>{children}</AdminLayout>
}

// App Component
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/cases" element={<ProtectedRoute><CaseControl /></ProtectedRoute>} />
          <Route path="/cases/:id" element={<ProtectedRoute><CaseDetail /></ProtectedRoute>} />
          <Route path="/documents" element={<ProtectedRoute><DocumentEditor /></ProtectedRoute>} />
          <Route path="/files" element={<ProtectedRoute><FileManager /></ProtectedRoute>} />
          <Route path="/translator" element={<ProtectedRoute><Translator /></ProtectedRoute>} />
          <Route path="/media" element={<ProtectedRoute><MediaGenerator /></ProtectedRoute>} />
          <Route path="/social" element={<ProtectedRoute><SocialManager /></ProtectedRoute>} />
          <Route path="/live-translate" element={<ProtectedRoute><LiveTranslator /></ProtectedRoute>} />
          <Route path="/language" element={<ProtectedRoute><LanguagePractice /></ProtectedRoute>} />
          <Route path="/sync" element={<ProtectedRoute><FileSync /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
