import { useState, useEffect } from 'react'
import { useAuth } from '../App'
import { Share2, Plus, Send, Clock, CheckCircle, Eye, ThumbsUp, MessageCircle, Repeat, Calendar, Wand2, RefreshCw } from 'lucide-react'

const PLATFORMS = [
  { value: 'facebook', label: 'Facebook', icon: '📘', color: '#1877F2' },
  { value: 'youtube', label: 'YouTube', icon: '🎬', color: '#FF0000' },
  { value: 'instagram', label: 'Instagram', icon: '📷', color: '#E4405F' },
  { value: 'linkedin', label: 'LinkedIn', icon: '🔗', color: '#0A66C2' },
  { value: 'blog', label: '官網部落格', icon: '🌐', color: '#48bb78' },
]

export default function SocialManager() {
  const { apiFetch } = useAuth()
  const [posts, setPosts] = useState([])
  const [tab, setTab] = useState('posts') // posts | generate | calendar
  const [topic, setTopic] = useState('')
  const [platform, setPlatform] = useState('facebook')
  const [generatedContent, setGeneratedContent] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/social/posts').then(data => { setPosts(data.posts); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const handleGenerate = async () => {
    if (!topic) return
    setGenerating(true)
    try {
      const data = await apiFetch('/social/generate', { method: 'POST', body: JSON.stringify({ topic, platform }) })
      setGeneratedContent(data)
    } catch (e) { console.error(e) }
    setGenerating(false)
  }

  const handleSavePost = async () => {
    if (!generatedContent) return
    await apiFetch('/social/posts', { method: 'POST', body: JSON.stringify({
      title: generatedContent.title,
      content: generatedContent.content,
      platform,
      scheduled_date: new Date(Date.now() + 7 * 86400000).toISOString()
    })})
    const data = await apiFetch('/social/posts')
    setPosts(data.posts)
    setGeneratedContent(null)
    setTopic('')
    setTab('posts')
  }

  const handlePublish = async (id) => {
    await apiFetch(`/social/posts/${id}/publish`, { method: 'PUT' })
    const data = await apiFetch('/social/posts')
    setPosts(data.posts)
  }

  const statusIcon = (status) => {
    switch(status) {
      case 'published': return <CheckCircle size={14} color="var(--status-active)" />
      case 'scheduled': return <Clock size={14} color="var(--status-info)" />
      default: return <Clock size={14} color="var(--text-muted)" />
    }
  }

  return (
    <>
      <div className="main-header">
        <h1>社群自動發布管理</h1>
        <div className="header-actions">
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>每週自動生成 · 多平台同步發布</span>
        </div>
      </div>

      <div className="page-content">
        {/* Tabs */}
        <div className="tabs">
          <button className={`tab ${tab === 'posts' ? 'active' : ''}`} onClick={() => setTab('posts')}>📋 發布管理</button>
          <button className={`tab ${tab === 'generate' ? 'active' : ''}`} onClick={() => setTab('generate')}>🤖 AI 生成</button>
          <button className={`tab ${tab === 'calendar' ? 'active' : ''}`} onClick={() => setTab('calendar')}>📅 排程日曆</button>
        </div>

        {/* Stats */}
        <div className="stats-grid mb-6">
          <div className="stat-card">
            <div className="stat-icon blue"><Share2 size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{posts.length}</div>
              <div className="stat-label">總貼文數</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><CheckCircle size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{posts.filter(p => p.status === 'published').length}</div>
              <div className="stat-label">已發布</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan"><Clock size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{posts.filter(p => p.status === 'scheduled').length}</div>
              <div className="stat-label">排程中</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber"><Eye size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{posts.filter(p => p.status === 'draft').length}</div>
              <div className="stat-label">草稿</div>
            </div>
          </div>
        </div>

        {/* Posts Tab */}
        {tab === 'posts' && (
          <div className="card animate-in">
            <div className="card-header">
              <h3>發布列表</h3>
              <button className="btn btn-primary btn-sm" onClick={() => setTab('generate')}><Wand2 size={14} /> AI 生成新文章</button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {posts.map(post => {
                const platInfo = PLATFORMS.find(p => p.value === post.platform)
                return (
                  <div key={post.id} style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                    <div style={{ fontSize: 28, lineHeight: 1 }}>{platInfo?.icon || '📄'}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 14 }}>{post.title}</span>
                        <span className={`status-badge ${post.status === 'published' ? 'status-active' : post.status === 'scheduled' ? 'status-info' : 'status-muted'}`}>
                          {statusIcon(post.status)} {post.status === 'published' ? '已發布' : post.status === 'scheduled' ? '已排程' : '草稿'}
                        </span>
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 8, maxHeight: 60, overflow: 'hidden' }}>{post.content}</p>
                      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><ThumbsUp size={12} /> {post.engagement_likes}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Repeat size={12} /> {post.engagement_shares}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MessageCircle size={12} /> {post.engagement_comments}</span>
                        {post.scheduled_date && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} /> {post.scheduled_date.split(' ')[0]}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {post.status !== 'published' && (
                        <button className="btn btn-success btn-sm" onClick={() => handlePublish(post.id)}><Send size={14} /> 發布</button>
                      )}
                    </div>
                  </div>
                )
              })}
              {posts.length === 0 && (
                <div className="empty-state"><Share2 size={48} /><h3>尚無社群貼文</h3><p>使用 AI 自動生成法律專業內容</p></div>
              )}
            </div>
          </div>
        )}

        {/* Generate Tab */}
        {tab === 'generate' && (
          <div className="grid-2 animate-in">
            <div className="card">
              <div className="card-header"><h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Wand2 size={16} color="var(--accent-primary)" /> AI 內容生成</h3></div>
              <div className="card-body">
                <div className="form-group">
                  <label>發布平台</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {PLATFORMS.map(p => (
                      <button key={p.value} className={`btn btn-sm ${platform === p.value ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setPlatform(p.value)}>
                        {p.icon} {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label>文章主題</label>
                  <input className="form-input" placeholder="例如：跨國合約注意事項" value={topic} onChange={e => setTopic(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>快速主題</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {['公司法新知', '勞動權益', '智財保護', '消費糾紛', '不動產法律', '跨國商務', '刑事辯護', '婚姻家事'].map(t => (
                      <button key={t} className="btn btn-secondary btn-sm" onClick={() => setTopic(t)}>{t}</button>
                    ))}
                  </div>
                </div>
                <button className="btn btn-primary btn-full" onClick={handleGenerate} disabled={generating || !topic}>
                  {generating ? <><RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> 生成中...</> : <><Wand2 size={16} /> AI 生成文章</>}
                </button>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3>生成結果預覽</h3>
                {generatedContent && <button className="btn btn-success btn-sm" onClick={handleSavePost}><Plus size={14} /> 加入排程</button>}
              </div>
              <div className="card-body">
                {generatedContent ? (
                  <div>
                    <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>{generatedContent.title}</h4>
                    <div style={{ fontSize: 14, lineHeight: 1.8, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{generatedContent.content}</div>
                    {generatedContent.hashtags && (
                      <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {generatedContent.hashtags.map(tag => (
                          <span key={tag} style={{ fontSize: 12, color: 'var(--accent-primary)', background: 'rgba(102,126,234,0.1)', padding: '4px 10px', borderRadius: 12 }}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="empty-state"><Wand2 size={48} /><h3>等待生成</h3><p>選擇平台和主題後，AI 將生成專業法律內容</p></div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Calendar Tab */}
        {tab === 'calendar' && (
          <div className="card animate-in">
            <div className="card-header"><h3>📅 發布排程日曆</h3></div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
                {['日', '一', '二', '三', '四', '五', '六'].map(d => (
                  <div key={d} style={{ textAlign: 'center', padding: 8, fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>{d}</div>
                ))}
                {Array.from({ length: 35 }, (_, i) => {
                  const date = new Date(2026, 3, i - 2) // April 2026
                  const dateStr = date.toISOString().split('T')[0]
                  const dayPosts = posts.filter(p => p.scheduled_date?.startsWith(dateStr))
                  const isToday = dateStr === new Date().toISOString().split('T')[0]
                  return (
                    <div key={i} style={{ minHeight: 80, padding: 8, background: isToday ? 'rgba(102,126,234,0.08)' : 'var(--bg-glass)', border: `1px solid ${isToday ? 'var(--accent-primary)' : 'var(--border-subtle)'}`, borderRadius: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: isToday ? 700 : 400, color: isToday ? 'var(--accent-primary)' : 'var(--text-muted)', marginBottom: 4 }}>{date.getDate()}</div>
                      {dayPosts.map(p => (
                        <div key={p.id} style={{ fontSize: 10, padding: '2px 6px', background: 'rgba(102,126,234,0.15)', borderRadius: 4, marginBottom: 2, color: 'var(--accent-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title?.substring(0, 10)}</div>
                      ))}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
