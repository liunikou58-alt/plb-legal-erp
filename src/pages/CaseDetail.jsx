import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../App'
import { ArrowLeft, Clock, FileText, Calendar, AlertTriangle, Plus, CheckCircle, Tag, Scale, Users, Edit } from 'lucide-react'

export default function CaseDetail() {
  const { id } = useParams()
  const { apiFetch } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')
  const [showAddDeadline, setShowAddDeadline] = useState(false)
  const [newDeadline, setNewDeadline] = useState({ title: '', deadline_date: '', deadline_type: '自訂', legal_basis: '', alert_level: 'normal' })

  const loadCase = () => {
    apiFetch(`/cases/${id}`).then(d => { setData(d); setLoading(false) }).catch(() => setLoading(false))
  }

  useEffect(() => { loadCase() }, [id])

  const getDaysUntil = (date) => Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24))

  const handleAddDeadline = async () => {
    if (!newDeadline.title || !newDeadline.deadline_date) return
    await apiFetch('/deadlines', { method: 'POST', body: JSON.stringify({ ...newDeadline, case_id: parseInt(id) }) })
    setShowAddDeadline(false)
    setNewDeadline({ title: '', deadline_date: '', deadline_type: '自訂', legal_basis: '', alert_level: 'normal' })
    loadCase()
  }

  const handleCompleteDeadline = async (deadlineId) => {
    await apiFetch(`/deadlines/${deadlineId}/complete`, { method: 'PUT' })
    loadCase()
  }

  if (loading) return <div className="page-content"><div className="loading-spinner" style={{ display: 'flex', justifyContent: 'center', padding: 60 }} /></div>
  if (!data) return <div className="page-content">案件不存在</div>

  const c = data.case
  const statusColor = { '立案中': '#667eea', '調查中': '#4fd1c5', '審理中': '#f6ad55', '調解中': '#ed8936', '訴願中': '#9f7aea', '進行中': '#48bb78', '已結案': '#718096' }

  return (
    <>
      <div className="main-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link to="/cases" className="btn btn-ghost btn-icon"><ArrowLeft size={18} /></Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <h1>{c.title}</h1>
              <span className={`priority-badge priority-${c.priority}`}>{c.priority === 'critical' ? '緊急' : c.priority === 'high' ? '高' : c.priority === 'medium' ? '中' : '低'}</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{c.case_number} · {c.court}</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="status-badge" style={{ background: `${statusColor[c.status]}20`, color: statusColor[c.status] }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusColor[c.status] }} />
            {c.status}
          </span>
        </div>
      </div>

      <div className="page-content">
        {/* Tabs */}
        <div className="tabs">
          {[['overview', '案件概覽'], ['deadlines', '時效管控'], ['timeline', '時間軸'], ['documents', '相關文書'], ['files', '歸檔文件']].map(([key, label]) => (
            <button key={key} className={`tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="grid-2 animate-in">
            <div className="card">
              <div className="card-header"><h3>案件資訊</h3></div>
              <div className="card-body">
                <table style={{ width: '100%' }}>
                  <tbody>
                    {[
                      ['案件編號', c.case_number],
                      ['案件類型', c.case_type],
                      ['管轄法院', c.court || '—'],
                      ['委託人/原告', c.client_name || '—'],
                      ['對造/被告', c.opponent_name || '—'],
                      ['承辦律師', c.assigned_lawyer || '—'],
                      ['訴訟標的金額', c.amount ? `NT$ ${c.amount.toLocaleString()}` : '—'],
                      ['立案日期', c.filing_date || '—'],
                      ['下次開庭', c.next_hearing_date || '未排定'],
                    ].map(([label, value]) => (
                      <tr key={label}>
                        <td style={{ padding: '10px 0', color: 'var(--text-muted)', fontSize: 13, width: '40%' }}>{label}</td>
                        <td style={{ padding: '10px 0', fontSize: 14, fontWeight: 500 }}>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <div className="card mb-4">
                <div className="card-header"><h3>案件描述</h3></div>
                <div className="card-body">
                  <p style={{ fontSize: 14, lineHeight: 1.8, color: 'var(--text-secondary)' }}>{c.description || '暫無描述'}</p>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><AlertTriangle size={16} color="var(--status-warning)" /> 近期時效</h3>
                </div>
                <div className="card-body">
                  {data.deadlines.filter(d => !d.is_completed).slice(0, 5).map(d => {
                    const days = getDaysUntil(d.deadline_date)
                    return (
                      <div key={d.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{d.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.deadline_type} · {d.legal_basis || '自訂'}</div>
                        </div>
                        <span className={`status-badge ${days <= 3 ? 'status-danger' : days <= 7 ? 'status-warning' : 'status-info'}`}>
                          {days <= 0 ? '已到期！' : `${days} 天`}
                        </span>
                      </div>
                    )
                  })}
                  {data.deadlines.filter(d => !d.is_completed).length === 0 && (
                    <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: 20 }}>暫無待處理時效</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Deadlines Tab */}
        {tab === 'deadlines' && (
          <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
              <button className="btn btn-primary" onClick={() => setShowAddDeadline(true)}><Plus size={16} /> 新增時效</button>
            </div>

            <div className="card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>狀態</th>
                      <th>時效項目</th>
                      <th>類型</th>
                      <th>法律依據</th>
                      <th>到期日</th>
                      <th>剩餘天數</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.deadlines.map(d => {
                      const days = getDaysUntil(d.deadline_date)
                      return (
                        <tr key={d.id} style={{ opacity: d.is_completed ? 0.5 : 1 }}>
                          <td>
                            {d.is_completed ? (
                              <CheckCircle size={18} color="var(--status-active)" />
                            ) : days <= 3 ? (
                              <AlertTriangle size={18} color="var(--status-danger)" style={{ animation: 'blink-urgent 1.5s infinite' }} />
                            ) : (
                              <Clock size={18} color="var(--status-info)" />
                            )}
                          </td>
                          <td style={{ fontWeight: 600 }}>{d.title}</td>
                          <td><span className="status-badge status-info">{d.deadline_type}</span></td>
                          <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{d.legal_basis || '—'}</td>
                          <td>{d.deadline_date}</td>
                          <td>
                            {d.is_completed ? (
                              <span className="status-badge status-active">✓ 已完成</span>
                            ) : (
                              <span className={`status-badge ${days <= 3 ? 'status-danger' : days <= 7 ? 'status-warning' : 'status-info'}`}>
                                {days <= 0 ? '⚠️ 已到期！' : `${days} 天`}
                              </span>
                            )}
                          </td>
                          <td>
                            {!d.is_completed && (
                              <button className="btn btn-success btn-sm" onClick={() => handleCompleteDeadline(d.id)}>
                                <CheckCircle size={14} /> 完成
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                    {data.deadlines.length === 0 && (
                      <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>尚未設定任何時效</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Preset Legal Deadlines */}
            <div className="card mt-6">
              <div className="card-header">
                <h3>📋 常用法定時效範本（快速新增）</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {[
                  { title: '民事上訴', days: 20, basis: '民事訴訟法 §440' },
                  { title: '刑事上訴', days: 20, basis: '刑事訴訟法 §349' },
                  { title: '行政訴訟上訴', days: 20, basis: '行政訴訟法 §241' },
                  { title: '支付命令異議', days: 20, basis: '民事訴訟法 §516' },
                  { title: '強制執行異議', days: 10, basis: '強制執行法 §12' },
                  { title: '本票裁定抗告', days: 10, basis: '非訟事件法 §41' },
                  { title: '勞動調解起訴', days: 30, basis: '勞動事件法 §16' },
                  { title: '再審之訴', days: 30, basis: '民事訴訟法 §500' },
                ].map(preset => (
                  <button key={preset.title} className="btn btn-secondary btn-sm" onClick={() => {
                    const deadline_date = new Date(Date.now() + preset.days * 86400000).toISOString().split('T')[0]
                    setNewDeadline({ title: preset.title, deadline_date, deadline_type: preset.title, legal_basis: preset.basis, alert_level: 'warning' })
                    setShowAddDeadline(true)
                  }}>
                    <Scale size={12} /> {preset.title} ({preset.days}日)
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Timeline Tab */}
        {tab === 'timeline' && (
          <div className="card animate-in">
            <div className="card-body">
              <div className="timeline">
                {data.events.map((event, i) => (
                  <div className={`timeline-item ${event.event_type === 'urgent' ? 'urgent' : ''}`} key={event.id} style={{ animationDelay: `${i * 0.05}s` }}>
                    <div className="timeline-date">{event.event_date?.split(' ')[0] || event.event_date}</div>
                    <div className="timeline-title">{event.title}</div>
                    <div className="timeline-desc">{event.description}</div>
                  </div>
                ))}
                {data.events.length === 0 && <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 40 }}>暫無事件紀錄</div>}
              </div>
            </div>
          </div>
        )}

        {/* Documents Tab */}
        {tab === 'documents' && (
          <div className="card animate-in">
            <div className="card-header">
              <h3>相關文書</h3>
              <Link to="/documents" className="btn btn-primary btn-sm"><Plus size={14} /> 生成文書</Link>
            </div>
            <div className="card-body">
              {data.documents.length > 0 ? (
                <div className="table-container">
                  <table>
                    <thead><tr><th>文書名稱</th><th>類型</th><th>語言</th><th>狀態</th><th>建立時間</th></tr></thead>
                    <tbody>
                      {data.documents.map(doc => (
                        <tr key={doc.id}>
                          <td style={{ fontWeight: 600 }}>{doc.title}</td>
                          <td><span className="status-badge status-info">{doc.doc_type}</span></td>
                          <td>{doc.language}</td>
                          <td><span className={`status-badge ${doc.status === 'final' ? 'status-active' : 'status-warning'}`}>{doc.status === 'final' ? '定稿' : '草稿'}</span></td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{doc.created_at}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state"><FileText size={48} /><h3>尚無相關文書</h3><p>可至「AI 文書生成」頁面建立新文書</p></div>
              )}
            </div>
          </div>
        )}

        {/* Files Tab */}
        {tab === 'files' && (
          <div className="card animate-in">
            <div className="card-header">
              <h3>歸檔文件</h3>
              <Link to="/files" className="btn btn-primary btn-sm"><Plus size={14} /> 上傳文件</Link>
            </div>
            <div className="card-body">
              {data.files.length > 0 ? (
                <div className="table-container">
                  <table>
                    <thead><tr><th>檔案名稱</th><th>自動分類</th><th>大小</th><th>上傳時間</th></tr></thead>
                    <tbody>
                      {data.files.map(f => (
                        <tr key={f.id}>
                          <td style={{ fontWeight: 500 }}>{f.original_name}</td>
                          <td><span className="status-badge status-info">{f.auto_category || '未分類'}</span></td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{(f.file_size / 1024).toFixed(1)} KB</td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{f.created_at}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state"><FileText size={48} /><h3>尚無歸檔文件</h3><p>可至「檔案歸檔管理」頁面上傳文件</p></div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Deadline Modal */}
      {showAddDeadline && (
        <div className="modal-backdrop" onClick={() => setShowAddDeadline(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>新增時效</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowAddDeadline(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>時效名稱 *</label>
                <input className="form-input" placeholder="例：上訴期限" value={newDeadline.title} onChange={e => setNewDeadline({...newDeadline, title: e.target.value})} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label>到期日 *</label>
                  <input type="date" className="form-input" value={newDeadline.deadline_date} onChange={e => setNewDeadline({...newDeadline, deadline_date: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>時效類型</label>
                  <select className="form-input" value={newDeadline.deadline_type} onChange={e => setNewDeadline({...newDeadline, deadline_type: e.target.value})}>
                    {['自訂', '民事上訴', '刑事上訴', '行政訴訟', '支付命令異議', '強制執行異議', '勞動調解'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>法律依據</label>
                <input className="form-input" placeholder="例：民事訴訟法 §440" value={newDeadline.legal_basis} onChange={e => setNewDeadline({...newDeadline, legal_basis: e.target.value})} />
              </div>
              <div className="form-group">
                <label>警示等級</label>
                <select className="form-input" value={newDeadline.alert_level} onChange={e => setNewDeadline({...newDeadline, alert_level: e.target.value})}>
                  <option value="normal">一般</option>
                  <option value="warning">警告（橙燈）</option>
                  <option value="critical">緊急（紅燈）</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddDeadline(false)}>取消</button>
              <button className="btn btn-primary" onClick={handleAddDeadline}>新增時效</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
