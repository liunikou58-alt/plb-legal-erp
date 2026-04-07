import { useState, useEffect } from 'react'
import { useAuth } from '../App'
import { FileText, Plus, Wand2, Download, Copy, Edit3, Send, RefreshCw } from 'lucide-react'

const DOC_TYPES = ['民事起訴狀', '律師函', '法律意見書', '存證信函', '答辯狀', '上訴理由書', '合約書', '聲明書']

export default function DocumentEditor() {
  const { apiFetch } = useAuth()
  const [documents, setDocuments] = useState([])
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [docType, setDocType] = useState('民事起訴狀')
  const [instructions, setInstructions] = useState('')
  const [generatedContent, setGeneratedContent] = useState('')
  const [generating, setGenerating] = useState(false)
  const [editInstruction, setEditInstruction] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/documents').then(data => { setDocuments(data.documents); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const data = await apiFetch('/ai/generate-document', { method: 'POST', body: JSON.stringify({ doc_type: docType, instructions, language: 'zh-TW' }) })
      setGeneratedContent(data.content)
      setSelectedDoc({ id: data.id, title: `${docType} (AI 生成)`, content: data.content })
      // Refresh list
      const docs = await apiFetch('/documents')
      setDocuments(docs.documents)
    } catch (e) { console.error(e) }
    setGenerating(false)
  }

  const handleRefine = async () => {
    if (!editInstruction) return
    // Simulate AI refinement
    setGenerating(true)
    setTimeout(() => {
      setGeneratedContent(prev => prev + `\n\n【AI 修改 - 依指令「${editInstruction}」修訂】\n（此處為 AI 根據您的指令修改後的內容）`)
      setEditInstruction('')
      setGenerating(false)
    }, 1500)
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedContent)
  }

  return (
    <>
      <div className="main-header">
        <h1>AI 智慧文書生成</h1>
        <div className="header-actions">
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Powered by AI · 50+ 法律文書模板</span>
        </div>
      </div>

      <div className="page-content">
        <div className="doc-editor">
          {/* Left Panel - Controls */}
          <div className="doc-sidebar">
            {/* Generate Card */}
            <div className="card">
              <div className="card-header"><h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Wand2 size={16} color="var(--accent-primary)" /> AI 生成</h3></div>
              <div className="card-body">
                <div className="form-group">
                  <label>文書類型</label>
                  <select className="form-input" value={docType} onChange={e => setDocType(e.target.value)}>
                    {DOC_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>案件指示</label>
                  <textarea className="form-input" rows={4} placeholder="請輸入案件事實與要求，例如：&#10;「針對被告違約部分，請求損害賠償新臺幣500萬元...」" value={instructions} onChange={e => setInstructions(e.target.value)} />
                </div>
                <button className="btn btn-primary btn-full" onClick={handleGenerate} disabled={generating}>
                  {generating ? <><RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> 生成中...</> : <><Wand2 size={16} /> 生成文書初稿</>}
                </button>
              </div>
            </div>

            {/* AI Refinement */}
            {generatedContent && (
              <div className="card animate-in">
                <div className="card-header"><h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Edit3 size={16} color="var(--accent-gold)" /> 對話式修改</h3></div>
                <div className="card-body">
                  <div className="form-group">
                    <label>修改指令</label>
                    <textarea className="form-input" rows={3} placeholder="例如：&#10;「第三段加強損害論述」&#10;「語氣再正式一些」&#10;「增加引用民法 §184」" value={editInstruction} onChange={e => setEditInstruction(e.target.value)} />
                  </div>
                  <button className="btn btn-secondary btn-full" onClick={handleRefine} disabled={generating}>
                    <Send size={14} /> 送出修改指令
                  </button>
                </div>
              </div>
            )}

            {/* Recent Documents */}
            <div className="card">
              <div className="card-header"><h3>最近文書</h3></div>
              <div className="card-body" style={{ padding: 0, maxHeight: 300, overflowY: 'auto' }}>
                {documents.slice(0, 10).map(doc => (
                  <div key={doc.id} className="sidebar-link" onClick={() => { setSelectedDoc(doc); setGeneratedContent(doc.content) }} style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)' }}>
                    <FileText size={14} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="truncate" style={{ fontSize: 13, fontWeight: 500 }}>{doc.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{doc.doc_type} · {doc.language}</div>
                    </div>
                  </div>
                ))}
                {documents.length === 0 && (
                  <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>尚無文書</div>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel - Editor */}
          <div className="doc-main">
            <div className="doc-toolbar">
              <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>
                {selectedDoc ? selectedDoc.title : '請選擇文書類型並生成'}
              </span>
              {generatedContent && (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={copyToClipboard}><Copy size={14} /> 複製</button>
                  <button className="btn btn-ghost btn-sm"><Download size={14} /> 匯出 DOCX</button>
                  <button className="btn btn-ghost btn-sm"><Download size={14} /> 匯出 PDF</button>
                </>
              )}
            </div>
            <div className="doc-content">
              {generatedContent ? (
                <textarea value={generatedContent} onChange={e => setGeneratedContent(e.target.value)} style={{ fontFamily: 'var(--font-primary)' }} />
              ) : (
                <div className="empty-state" style={{ paddingTop: 100 }}>
                  <Wand2 size={64} color="var(--accent-primary)" style={{ opacity: 0.3 }} />
                  <h3 style={{ marginTop: 16 }}>AI 法律文書生成器</h3>
                  <p>選擇文書類型、輸入案件指示，AI 將為您生成專業法律文書初稿。支援對話式修改指令，持續優化文書內容。</p>
                  <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                    {DOC_TYPES.map(t => (
                      <button key={t} className="btn btn-secondary btn-sm" onClick={() => setDocType(t)}>{t}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
