import { useState, useEffect } from 'react'
import { useAuth } from '../App'
import { Link } from 'react-router-dom'
import { Briefcase, Plus, Search, Filter, AlertTriangle, Clock, ChevronRight, Calendar, Scale, Users, ArrowUpRight } from 'lucide-react'

const STATUS_COLUMNS = ['立案中', '調查中', '審理中', '調解中', '訴願中', '進行中', '已結案']
const STATUS_COLORS = { '立案中': '#667eea', '調查中': '#4fd1c5', '審理中': '#f6ad55', '調解中': '#ed8936', '訴願中': '#9f7aea', '進行中': '#48bb78', '已結案': '#718096', '已撤回': '#a0aec0' }
const PRIORITY_LABELS = { critical: '緊急', high: '高', medium: '中', low: '低' }

export default function CaseControl() {
  const { apiFetch } = useAuth()
  const [cases, setCases] = useState([])
  const [deadlines, setDeadlines] = useState([])
  const [view, setView] = useState('kanban') // kanban | table
  const [search, setSearch] = useState('')
  const [showNewCase, setShowNewCase] = useState(false)
  const [newCase, setNewCase] = useState({ case_number: '', title: '', case_type: '民事', court: '', priority: 'medium', client_name: '', opponent_name: '', assigned_lawyer: '', description: '' })
  const [loading, setLoading] = useState(true)

  const loadCases = () => {
    apiFetch('/cases').then(data => { setCases(data.cases); setDeadlines(data.deadlines); setLoading(false) }).catch(() => setLoading(false))
  }

  useEffect(() => { loadCases() }, [])

  const filteredCases = cases.filter(c =>
    c.title.includes(search) || c.case_number.includes(search) || c.client_name.includes(search) || c.assigned_lawyer.includes(search)
  )

  const handleCreateCase = async () => {
    if (!newCase.case_number || !newCase.title) return
    await apiFetch('/cases', { method: 'POST', body: JSON.stringify(newCase) })
    setShowNewCase(false)
    setNewCase({ case_number: '', title: '', case_type: '民事', court: '', priority: 'medium', client_name: '', opponent_name: '', assigned_lawyer: '', description: '' })
    loadCases()
  }

  const handleStatusChange = async (id, status) => {
    await apiFetch(`/cases/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) })
    loadCases()
  }

  const getDaysUntil = (date) => Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24))

  const caseDeadlines = (caseId) => deadlines.filter(d => d.case_id === caseId)

  if (loading) return <div className="page-content"><div className="loading-spinner" style={{ display: 'flex', justifyContent: 'center', padding: 60 }} /></div>

  return (
    <>
      <div className="main-header">
        <h1>案件總管制表</h1>
        <div className="header-actions">
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="form-input" style={{ paddingLeft: 36, width: 250, height: 38, fontSize: 13 }} placeholder="搜尋案件..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="lang-switcher">
            <button className={`lang-btn ${view === 'kanban' ? 'active' : ''}`} onClick={() => setView('kanban')}>看板</button>
            <button className={`lang-btn ${view === 'table' ? 'active' : ''}`} onClick={() => setView('table')}>列表</button>
          </div>
          <button className="btn btn-primary" onClick={() => setShowNewCase(true)}>
            <Plus size={16} /> 新增案件
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Urgent Deadline Alert */}
        {deadlines.filter(d => getDaysUntil(d.deadline_date) <= 7).length > 0 && (
          <div className="card mb-4 animate-in" style={{ borderColor: 'rgba(245, 101, 101, 0.3)', background: 'rgba(245, 101, 101, 0.05)' }}>
            <div className="card-body" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertTriangle size={20} color="var(--status-danger)" style={{ animation: 'blink-urgent 1.5s infinite' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--status-danger)' }}>⚠️ 時效警告</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                  有 {deadlines.filter(d => getDaysUntil(d.deadline_date) <= 7).length} 個時效項目將在 7 天內到期，請立即處理！
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {deadlines.filter(d => getDaysUntil(d.deadline_date) <= 7).map(d => (
                  <span key={d.id} className="status-badge status-danger" style={{ fontSize: 11 }}>
                    {d.title}: {getDaysUntil(d.deadline_date)}天
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Kanban View */}
        {view === 'kanban' && (
          <div className="kanban-board">
            {STATUS_COLUMNS.map(status => {
              const columnCases = filteredCases.filter(c => c.status === status)
              return (
                <div className="kanban-column" key={status}>
                  <div className="kanban-column-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_COLORS[status] }} />
                      {status}
                    </div>
                    <span className="count">{columnCases.length}</span>
                  </div>
                  <div className="kanban-column-body">
                    {columnCases.map(c => {
                      const cDeadlines = caseDeadlines(c.id)
                      const urgentDeadline = cDeadlines.find(d => getDaysUntil(d.deadline_date) <= 7)
                      return (
                        <Link to={`/cases/${c.id}`} key={c.id} className="kanban-card" style={{ textDecoration: 'none', color: 'inherit', borderColor: urgentDeadline ? 'rgba(245, 101, 101, 0.3)' : undefined }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{c.case_number}</span>
                            <span className={`priority-badge priority-${c.priority}`}>{PRIORITY_LABELS[c.priority]}</span>
                          </div>
                          <div className="kanban-card-title">{c.title}</div>
                          <div className="kanban-card-meta">
                            <span>{c.assigned_lawyer}</span>
                            <span>{c.court}</span>
                          </div>
                          {urgentDeadline && (
                            <div style={{ marginTop: 8, padding: '4px 8px', background: 'rgba(245,101,101,0.1)', borderRadius: 6, fontSize: 11, color: 'var(--status-danger)', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={12} /> {urgentDeadline.title}：{getDaysUntil(urgentDeadline.deadline_date)}天後到期
                            </div>
                          )}
                          {cDeadlines.length > 0 && !urgentDeadline && (
                            <div style={{ marginTop: 8, padding: '4px 8px', background: 'rgba(66,153,225,0.1)', borderRadius: 6, fontSize: 11, color: 'var(--status-info)', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Calendar size={12} /> {cDeadlines.length} 個待辦時效
                            </div>
                          )}
                        </Link>
                      )
                    })}
                    {columnCases.length === 0 && (
                      <div style={{ padding: '20px 0', textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>暫無案件</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Table View */}
        {view === 'table' && (
          <div className="card animate-in">
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>案號</th>
                    <th>案件名稱</th>
                    <th>類型</th>
                    <th>法院</th>
                    <th>狀態</th>
                    <th>優先級</th>
                    <th>承辦律師</th>
                    <th>最近時效</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCases.map(c => {
                    const cDeadlines = caseDeadlines(c.id)
                    const nextDeadline = cDeadlines[0]
                    return (
                      <tr key={c.id}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-primary)' }}>{c.case_number}</td>
                        <td style={{ fontWeight: 600 }}>{c.title}</td>
                        <td><span className="status-badge status-info">{c.case_type}</span></td>
                        <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.court || '—'}</td>
                        <td>
                          <select className="form-input" style={{ padding: '4px 8px', fontSize: 12, width: 'auto', background: 'transparent' }} value={c.status} onChange={e => handleStatusChange(c.id, e.target.value)}>
                            {STATUS_COLUMNS.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                        <td><span className={`priority-badge priority-${c.priority}`}>{PRIORITY_LABELS[c.priority]}</span></td>
                        <td>{c.assigned_lawyer}</td>
                        <td>
                          {nextDeadline ? (
                            <span className={`status-badge ${getDaysUntil(nextDeadline.deadline_date) <= 3 ? 'status-danger' : getDaysUntil(nextDeadline.deadline_date) <= 7 ? 'status-warning' : 'status-info'}`}>
                              {nextDeadline.title}: {getDaysUntil(nextDeadline.deadline_date)}天
                            </span>
                          ) : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                        </td>
                        <td><Link to={`/cases/${c.id}`} className="btn btn-ghost btn-sm"><ChevronRight size={16} /></Link></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* New Case Modal */}
      {showNewCase && (
        <div className="modal-backdrop" onClick={() => setShowNewCase(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>新增案件</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowNewCase(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="form-group">
                  <label>案件編號 *</label>
                  <input className="form-input" placeholder="例：2026-C009" value={newCase.case_number} onChange={e => setNewCase({...newCase, case_number: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>案件名稱 *</label>
                  <input className="form-input" placeholder="請輸入案件名稱" value={newCase.title} onChange={e => setNewCase({...newCase, title: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>案件類型</label>
                  <select className="form-input" value={newCase.case_type} onChange={e => setNewCase({...newCase, case_type: e.target.value})}>
                    {['民事', '刑事', '行政', '勞動', '非訟', '智財'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>法院</label>
                  <input className="form-input" placeholder="例：臺北地方法院" value={newCase.court} onChange={e => setNewCase({...newCase, court: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>當事人（原告/委託人）</label>
                  <input className="form-input" placeholder="委託人名稱" value={newCase.client_name} onChange={e => setNewCase({...newCase, client_name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>對造</label>
                  <input className="form-input" placeholder="對造名稱" value={newCase.opponent_name} onChange={e => setNewCase({...newCase, opponent_name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>承辦律師</label>
                  <input className="form-input" placeholder="承辦律師" value={newCase.assigned_lawyer} onChange={e => setNewCase({...newCase, assigned_lawyer: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>優先級</label>
                  <select className="form-input" value={newCase.priority} onChange={e => setNewCase({...newCase, priority: e.target.value})}>
                    {[['critical','緊急'],['high','高'],['medium','中'],['low','低']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>案件描述</label>
                <textarea className="form-input" rows={3} placeholder="案件簡述..." value={newCase.description} onChange={e => setNewCase({...newCase, description: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowNewCase(false)}>取消</button>
              <button className="btn btn-primary" onClick={handleCreateCase}>建立案件</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
