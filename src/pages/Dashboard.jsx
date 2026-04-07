import { useState, useEffect } from 'react'
import { useAuth } from '../App'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts'
import { Briefcase, AlertTriangle, FileText, FolderOpen, Bell, Clock, ArrowUpRight, Calendar, Scale, TrendingUp, Users } from 'lucide-react'

export default function Dashboard() {
  const { apiFetch } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/dashboard/stats').then(data => { setStats(data); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-content"><div className="loading-spinner" style={{ display: 'flex', justifyContent: 'center', padding: 60 }} /></div>

  const statusColors = { '立案中': '#667eea', '調查中': '#4fd1c5', '審理中': '#f6ad55', '調解中': '#ed8936', '訴願中': '#9f7aea', '進行中': '#48bb78', '已結案': '#718096', '已撤回': '#a0aec0' }
  const pieData = stats?.casesByType?.map(c => ({ name: c.case_type, value: c.count })) || []
  const pieColors = ['#667eea', '#764ba2', '#4fd1c5', '#f6ad55', '#48bb78', '#f56565']

  const getDaysUntil = (date) => {
    const d = Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24))
    return d
  }

  const getAlertClass = (date) => {
    const days = getDaysUntil(date)
    if (days <= 3) return 'status-danger'
    if (days <= 7) return 'status-warning'
    if (days <= 14) return 'status-info'
    return 'status-active'
  }

  return (
    <>
      <div className="main-header">
        <div>
          <h1>儀表板</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>普立邦國際法律事務所 · 營運總覽</p>
        </div>
        <div className="header-actions">
          <div className="sync-indicator synced"><div className="sync-dot synced" /> 系統正常</div>
        </div>
      </div>

      <div className="page-content">
        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><Briefcase size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats?.totalCases || 0}</div>
              <div className="stat-label">總案件數</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><Scale size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats?.activeCases || 0}</div>
              <div className="stat-label">進行中案件</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red"><AlertTriangle size={24} /></div>
            <div className="stat-content">
              <div className="stat-value" style={{ color: stats?.urgentDeadlines > 0 ? 'var(--status-danger)' : 'inherit' }}>{stats?.urgentDeadlines || 0}</div>
              <div className="stat-label">7日內到期時效</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple"><FileText size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats?.totalDocs || 0}</div>
              <div className="stat-label">法律文書</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan"><FolderOpen size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats?.totalFiles || 0}</div>
              <div className="stat-label">歸檔文件</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber"><Bell size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats?.unreadNotifs || 0}</div>
              <div className="stat-label">未讀通知</div>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid-2 mb-6">
          {/* Case Status Distribution */}
          <div className="card animate-in">
            <div className="card-header">
              <h3>案件狀態分佈</h3>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats?.casesByStatus || []} barSize={32}>
                  <XAxis dataKey="status" axisLine={false} tickLine={false} tick={{ fill: '#a0aec0', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#718096', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 13 }} />
                  <Bar dataKey="count" name="案件數" radius={[6, 6, 0, 0]}>
                    {stats?.casesByStatus?.map((entry, i) => (
                      <Cell key={i} fill={statusColors[entry.status] || '#667eea'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Case Type Pie */}
          <div className="card animate-in" style={{ animationDelay: '0.1s' }}>
            <div className="card-header">
              <h3>案件類型分析</h3>
            </div>
            <div className="card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" label={({ name, value }) => `${name} (${value})`} labelLine={{ stroke: '#718096' }}>
                    {pieData.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Deadlines & Events */}
        <div className="grid-2">
          {/* Upcoming Deadlines */}
          <div className="card animate-in" style={{ animationDelay: '0.15s' }}>
            <div className="card-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} color="var(--status-warning)" /> 即將到期時效
              </h3>
              <Link to="/cases" className="btn btn-ghost btn-sm">查看全部 <ArrowUpRight size={14} /></Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>案號</th>
                    <th>時效項目</th>
                    <th>到期日</th>
                    <th>剩餘</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.upcomingDeadlines?.map(d => {
                    const days = getDaysUntil(d.deadline_date)
                    return (
                      <tr key={d.id}>
                        <td><Link to={`/cases/${d.case_id}`} style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>{d.case_number}</Link></td>
                        <td>{d.title}</td>
                        <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.deadline_date}</td>
                        <td><span className={`status-badge ${getAlertClass(d.deadline_date)}`}>
                          {days <= 0 ? '已到期！' : `${days} 天`}
                        </span></td>
                      </tr>
                    )
                  })}
                  {(!stats?.upcomingDeadlines || stats.upcomingDeadlines.length === 0) && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>暫無即將到期的時效</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Events */}
          <div className="card animate-in" style={{ animationDelay: '0.2s' }}>
            <div className="card-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={16} color="var(--accent-primary)" /> 最近動態
              </h3>
            </div>
            <div className="card-body">
              <div className="timeline">
                {stats?.recentEvents?.map((event, i) => (
                  <div className="timeline-item" key={event.id} style={{ animationDelay: `${i * 0.05}s` }}>
                    <div className="timeline-date">{event.event_date?.split('T')[0] || event.event_date} · {event.case_number}</div>
                    <div className="timeline-title">{event.title}</div>
                    <div className="timeline-desc">{event.description}</div>
                  </div>
                ))}
                {(!stats?.recentEvents || stats.recentEvents.length === 0) && (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>暫無最近動態</div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Lawyer Workload */}
        <div className="card animate-in mt-6" style={{ animationDelay: '0.25s' }}>
          <div className="card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={16} color="var(--accent-cyan)" /> 律師工作量分析
            </h3>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats?.casesByLawyer || []} layout="vertical" barSize={20}>
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#718096', fontSize: 12 }} />
                <YAxis dataKey="assigned_lawyer" type="category" width={80} axisLine={false} tickLine={false} tick={{ fill: '#a0aec0', fontSize: 13 }} />
                <Tooltip contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 13 }} />
                <Bar dataKey="count" name="案件數" fill="#667eea" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  )
}
