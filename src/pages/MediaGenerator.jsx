import { useState, useEffect } from 'react'
import { useAuth } from '../App'
import { Film, FileText, Presentation, Music, BarChart3, Plus, Download, RefreshCw, CheckCircle } from 'lucide-react'

const ASSET_TYPES = [
  { value: 'ppt', label: 'PPT 簡報', icon: Presentation, color: '#f6ad55', desc: 'AI 自動排版專業簡報' },
  { value: 'pdf', label: 'PDF 報告', icon: FileText, color: '#667eea', desc: '專業格式法律報告' },
  { value: 'video', label: '短影音', icon: Film, color: '#f56565', desc: '60-180 秒法律短片' },
  { value: 'infographic', label: '資訊圖表', icon: BarChart3, color: '#48bb78', desc: '數據視覺化圖表' },
  { value: 'podcast', label: 'Podcast', icon: Music, color: '#9f7aea', desc: '文字轉語音節目' },
]

export default function MediaGenerator() {
  const { apiFetch } = useAuth()
  const [assets, setAssets] = useState([])
  const [selectedType, setSelectedType] = useState('ppt')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/media/assets').then(data => { setAssets(data.assets); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const handleGenerate = async () => {
    if (!title) return
    setGenerating(true)
    try {
      await apiFetch('/media/generate', { method: 'POST', body: JSON.stringify({ title, asset_type: selectedType, content }) })
      const data = await apiFetch('/media/assets')
      setAssets(data.assets)
      setTitle('')
      setContent('')
    } catch (e) { console.error(e) }
    setGenerating(false)
  }

  const typeInfo = ASSET_TYPES.find(t => t.value === selectedType)

  return (
    <>
      <div className="main-header">
        <h1>多媒體檔案生成</h1>
        <div className="header-actions">
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>PPT · PDF · 短影音 · 圖表 · Podcast</span>
        </div>
      </div>

      <div className="page-content">
        {/* Asset Type Grid */}
        <div className="stats-grid mb-6">
          {ASSET_TYPES.map(type => (
            <div key={type.value} className="stat-card" style={{ cursor: 'pointer', borderColor: selectedType === type.value ? `${type.color}40` : undefined, background: selectedType === type.value ? `${type.color}08` : undefined }} onClick={() => setSelectedType(type.value)}>
              <div className="stat-icon" style={{ background: `${type.color}15`, color: type.color }}>
                <type.icon size={24} />
              </div>
              <div className="stat-content">
                <div style={{ fontSize: 15, fontWeight: 700 }}>{type.label}</div>
                <div className="stat-label">{type.desc}</div>
              </div>
              {selectedType === type.value && <CheckCircle size={18} color={type.color} />}
            </div>
          ))}
        </div>

        <div className="grid-2">
          {/* Generation Form */}
          <div className="card animate-in">
            <div className="card-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {typeInfo && <typeInfo.icon size={18} color={typeInfo.color} />}
                生成 {typeInfo?.label}
              </h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label>標題 *</label>
                <input className="form-input" placeholder="例如：股東會決議瑕疵類型分析" value={title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div className="form-group">
                <label>內容 / 素材</label>
                <textarea className="form-input" rows={6} placeholder="請輸入要轉換為多媒體的法律內容、圖表數據或重點摘要..." value={content} onChange={e => setContent(e.target.value)} />
              </div>
              <div className="form-group">
                <label>附加選項</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {selectedType === 'ppt' && ['深色主題', '淺色主題', '含圖表', '含案例', '雙語版'].map(opt => (
                    <button key={opt} className="btn btn-secondary btn-sm">{opt}</button>
                  ))}
                  {selectedType === 'video' && ['60秒', '120秒', '180秒', '含字幕', '含配樂'].map(opt => (
                    <button key={opt} className="btn btn-secondary btn-sm">{opt}</button>
                  ))}
                  {selectedType === 'pdf' && ['含封面', '含目錄', '法院格式', '雙語版'].map(opt => (
                    <button key={opt} className="btn btn-secondary btn-sm">{opt}</button>
                  ))}
                  {selectedType === 'infographic' && ['長條圖', '圓餅圖', '時間軸', '流程圖'].map(opt => (
                    <button key={opt} className="btn btn-secondary btn-sm">{opt}</button>
                  ))}
                  {selectedType === 'podcast' && ['女聲', '男聲', '雙人對話', '含背景音'].map(opt => (
                    <button key={opt} className="btn btn-secondary btn-sm">{opt}</button>
                  ))}
                </div>
              </div>
              <button className="btn btn-primary btn-full" onClick={handleGenerate} disabled={generating || !title}>
                {generating ? <><RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> 生成中...</> : <><Plus size={16} /> 開始生成</>}
              </button>
            </div>
          </div>

          {/* Generated Assets List */}
          <div className="card animate-in" style={{ animationDelay: '0.1s' }}>
            <div className="card-header">
              <h3>已生成資產</h3>
              <span className="status-badge status-info">{assets.length} 個檔案</span>
            </div>
            <div className="card-body" style={{ padding: 0, maxHeight: 500, overflowY: 'auto' }}>
              {assets.map(asset => {
                const typeData = ASSET_TYPES.find(t => t.value === asset.asset_type)
                return (
                  <div key={asset.id} style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 8, background: `${typeData?.color || '#667eea'}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {typeData && <typeData.icon size={18} color={typeData.color} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="truncate" style={{ fontWeight: 600, fontSize: 13 }}>{asset.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>{typeData?.label}</span>
                        <span>·</span>
                        <span>{asset.created_at?.split('T')[0] || asset.created_at}</span>
                      </div>
                    </div>
                    <span className={`status-badge ${asset.status === 'completed' ? 'status-active' : 'status-warning'}`}>
                      {asset.status === 'completed' ? '完成' : '處理中'}
                    </span>
                    <button className="btn btn-ghost btn-sm btn-icon"><Download size={16} /></button>
                  </div>
                )
              })}
              {assets.length === 0 && (
                <div className="empty-state">
                  <Film size={48} />
                  <h3>尚未生成任何媒體</h3>
                  <p>選擇類型並填寫內容開始生成</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
