import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../App'
import { Upload, FolderOpen, Search, Tag, FileText, Image, File, Filter, Eye, Trash2, RefreshCw } from 'lucide-react'

export default function FileManager() {
  const { apiFetch, token } = useAuth()
  const [files, setFiles] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef()

  useEffect(() => {
    loadFiles()
  }, [])

  const loadFiles = () => {
    apiFetch('/files').then(data => { setFiles(data.files); setLoading(false) }).catch(() => setLoading(false))
  }

  const handleUpload = async (fileList) => {
    setUploading(true)
    for (const file of fileList) {
      const formData = new FormData()
      formData.append('file', file)
      try {
        const apiBase = import.meta.env.DEV ? 'http://localhost:3005/api' : '/api'
        await fetch(`${apiBase}/files/upload`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        })
      } catch (e) { console.error(e) }
    }
    setUploading(false)
    loadFiles()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    handleUpload(e.dataTransfer.files)
  }

  const filteredFiles = files.filter(f => f.original_name.toLowerCase().includes(search.toLowerCase()) || (f.auto_category || '').includes(search))

  const getFileIcon = (mimeType) => {
    if (mimeType?.includes('pdf')) return <FileText size={20} color="var(--status-danger)" />
    if (mimeType?.includes('image')) return <Image size={20} color="var(--accent-cyan)" />
    if (mimeType?.includes('word') || mimeType?.includes('document')) return <FileText size={20} color="var(--accent-primary)" />
    return <File size={20} color="var(--text-muted)" />
  }

  const categories = [...new Set(files.map(f => f.auto_category).filter(Boolean))]

  return (
    <>
      <div className="main-header">
        <h1>檔案掃描與自動歸檔</h1>
        <div className="header-actions">
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="form-input" style={{ paddingLeft: 36, width: 250, height: 38, fontSize: 13 }} placeholder="搜尋檔案..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
            <Upload size={16} /> 上傳檔案
          </button>
          <input ref={fileInputRef} type="file" multiple hidden onChange={e => handleUpload(e.target.files)} />
        </div>
      </div>

      <div className="page-content">
        {/* Upload Zone */}
        <div className={`card mb-6 animate-in`} style={{ borderStyle: 'dashed', borderColor: dragActive ? 'var(--accent-primary)' : undefined, background: dragActive ? 'rgba(102,126,234,0.05)' : undefined }} onDragOver={e => { e.preventDefault(); setDragActive(true) }} onDragLeave={() => setDragActive(false)} onDrop={handleDrop}>
          <div className="card-body" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <Upload size={48} color="var(--accent-primary)" style={{ opacity: 0.5, marginBottom: 16 }} />
            <h3 style={{ fontSize: 16, marginBottom: 8 }}>拖曳檔案至此或點擊上傳</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>支援 PDF、圖片（JPG/PNG/TIFF）、Word 文件等格式。上傳後 AI 自動進行 OCR 辨識、分類歸檔。</p>
            {uploading && (
              <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--accent-primary)' }}>
                <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> 上傳與辨識中...
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid mb-6">
          <div className="stat-card">
            <div className="stat-icon blue"><FolderOpen size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{files.length}</div>
              <div className="stat-label">歸檔文件總數</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><Tag size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{categories.length}</div>
              <div className="stat-label">自動分類類別</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple"><FileText size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{files.filter(f => f.ocr_text).length}</div>
              <div className="stat-label">OCR 已辨識</div>
            </div>
          </div>
        </div>

        {/* Category Filter */}
        {categories.length > 0 && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            <button className={`btn btn-sm ${search === '' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSearch('')}>全部</button>
            {categories.map(cat => (
              <button key={cat} className={`btn btn-sm ${search === cat ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSearch(cat)}>{cat}</button>
            ))}
          </div>
        )}

        {/* File List */}
        <div className="card animate-in">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th></th>
                  <th>檔案名稱</th>
                  <th>AI 自動分類</th>
                  <th>關聯案號</th>
                  <th>OCR 辨識</th>
                  <th>大小</th>
                  <th>上傳時間</th>
                </tr>
              </thead>
              <tbody>
                {filteredFiles.map(f => (
                  <tr key={f.id}>
                    <td>{getFileIcon(f.mime_type)}</td>
                    <td style={{ fontWeight: 500 }}>{f.original_name}</td>
                    <td><span className="status-badge status-info">{f.auto_category || '待分類'}</span></td>
                    <td style={{ fontSize: 12, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>{f.case_number || '—'}</td>
                    <td>
                      {f.ocr_text ? (
                        <span className="status-badge status-active">✓ 已辨識</span>
                      ) : (
                        <span className="status-badge status-muted">待處理</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{(f.file_size / 1024).toFixed(1)} KB</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{f.created_at?.split('T')[0] || f.created_at}</td>
                  </tr>
                ))}
                {filteredFiles.length === 0 && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
                    <FolderOpen size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                    <h3 style={{ fontSize: 16, marginBottom: 8, color: 'var(--text-secondary)' }}>暫無歸檔文件</h3>
                    <p style={{ fontSize: 13 }}>上傳文件後，AI 將自動進行 OCR 辨識與智慧分類歸檔</p>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}
