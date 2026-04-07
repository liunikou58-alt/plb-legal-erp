import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../App'
import { GraduationCap, Send, Mic, Volume2, RotateCcw, Target, BookOpen, Scale, MessageCircle, Award, TrendingUp } from 'lucide-react'

const MODES = [
  { value: 'free_chat', label: '自由對話', icon: MessageCircle, desc: '與 AI 自由練習日常對話' },
  { value: 'court_sim', label: '法庭模擬', icon: Scale, desc: 'AI 扮演法官/對造律師' },
  { value: 'doc_read', label: '文件閱讀', icon: BookOpen, desc: '閱讀法律文件並提問' },
  { value: 'challenge', label: '每日挑戰', icon: Target, desc: '法律翻譯練習題' },
]

export default function LanguagePractice() {
  const { apiFetch } = useAuth()
  const [language, setLanguage] = useState('en')
  const [mode, setMode] = useState('free_chat')
  const [messages, setMessages] = useState([
    { role: 'ai', content: 'Welcome to the AI Language Coach! 🎓\n\nI\'m your legal English practice partner. You can:\n• Have a free conversation in English\n• Simulate court proceedings\n• Practice reading legal documents\n• Take daily translation challenges\n\nLet\'s start! Try saying something in English about your legal practice.' }
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [stats, setStats] = useState({ sessions: 0, totalScore: 0, streak: 5 })
  const chatRef = useRef()

  useEffect(() => {
    apiFetch('/language/sessions').then(data => {
      setStats({ sessions: data.sessions.length, totalScore: data.sessions.reduce((sum, s) => sum + (s.score || 0), 0), streak: 5 })
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages])

  const handleSend = async () => {
    if (!input.trim()) return
    const userMsg = { role: 'user', content: input }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setSending(true)

    try {
      const data = await apiFetch('/language/chat', { method: 'POST', body: JSON.stringify({ message: input, language, mode }) })
      setMessages(prev => [...prev, { role: 'ai', content: data.reply, score: data.score }])
    } catch (e) {
      setMessages(prev => [...prev, { role: 'ai', content: 'Sorry, something went wrong. Please try again.' }])
    }
    setSending(false)
  }

  const switchLanguage = (lang) => {
    setLanguage(lang)
    const greetings = {
      en: 'Great! Let\'s practice English. How can I help you with your legal English today? 🇺🇸',
      ja: 'では、日本語の練習を始めましょう！法律に関する日本語について、どのようなことを練習したいですか？🇯🇵'
    }
    setMessages([{ role: 'ai', content: greetings[lang] || greetings.en }])
  }

  const switchMode = (m) => {
    setMode(m)
    const intros = {
      free_chat: language === 'ja' ? '自由対話モードです。何でも話しましょう！' : 'Free chat mode! Talk about anything related to law.',
      court_sim: language === 'ja' ? '法廷シミュレーションモードです。私が裁判長を務めます。「裁判長、弁護人の冒頭陳述をお願いします。」' : '*As Judge* "Counsel, the court is now in session. Please present your opening statement."',
      doc_read: language === 'ja' ? '法律文書の読解練習です。質問があれば何でも聞いてください。' : 'Document reading mode. I\'ll present a legal text and help you understand it.',
      challenge: language === 'ja' ? `今日のチャレンジ：次の文を日本語に翻訳してください：\n「The defendant shall be liable for all damages arising from the breach of contract.」` : `Today's challenge: Translate this into English:\n「被告應就違約所生之一切損害負賠償責任。」`
    }
    setMessages([{ role: 'ai', content: intros[m] || intros.free_chat }])
  }

  return (
    <>
      <div className="main-header">
        <h1>AI 語言學習助手</h1>
        <div className="header-actions">
          <div className="lang-switcher">
            <button className={`lang-btn ${language === 'en' ? 'active' : ''}`} onClick={() => switchLanguage('en')}>🇺🇸 English</button>
            <button className={`lang-btn ${language === 'ja' ? 'active' : ''}`} onClick={() => switchLanguage('ja')}>🇯🇵 日本語</button>
          </div>
        </div>
      </div>

      <div className="page-content">
        {/* Stats */}
        <div className="stats-grid mb-6">
          <div className="stat-card">
            <div className="stat-icon blue"><GraduationCap size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats.sessions}</div>
              <div className="stat-label">練習場次</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><Award size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats.sessions > 0 ? Math.round(stats.totalScore / Math.max(stats.sessions, 1)) : 0}</div>
              <div className="stat-label">平均分數</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber"><TrendingUp size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats.streak} 🔥</div>
              <div className="stat-label">連續練習天數</div>
            </div>
          </div>
        </div>

        {/* Mode Selection */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, overflowX: 'auto' }}>
          {MODES.map(m => (
            <div key={m.value} className="card" style={{ flex: '1 0 200px', cursor: 'pointer', borderColor: mode === m.value ? 'var(--accent-primary)' : undefined, background: mode === m.value ? 'rgba(102,126,234,0.05)' : undefined }} onClick={() => switchMode(m.value)}>
              <div className="card-body" style={{ padding: 16, textAlign: 'center' }}>
                <m.icon size={24} color={mode === m.value ? 'var(--accent-primary)' : 'var(--text-muted)'} style={{ marginBottom: 8 }} />
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{m.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.desc}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Chat Area */}
        <div className="card animate-in">
          <div className="chat-container" style={{ height: 'calc(100vh - 450px)', minHeight: 350 }}>
            <div className="chat-messages" ref={chatRef}>
              {messages.map((msg, i) => (
                <div key={i} className={`chat-bubble ${msg.role}`}>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                  {msg.score && (
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Award size={14} /> 分數：{msg.score}/100
                    </div>
                  )}
                </div>
              ))}
              {sending && (
                <div className="chat-bubble ai" style={{ opacity: 0.6 }}>
                  <div className="loading-spinner" />
                </div>
              )}
            </div>
            <div className="chat-input-bar">
              <input className="form-input" placeholder={language === 'ja' ? '日本語で入力してください...' : 'Type in English...'} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()} />
              <button className="btn btn-ghost btn-icon" title="語音輸入"><Mic size={18} /></button>
              <button className="btn btn-primary" onClick={handleSend} disabled={sending || !input.trim()}>
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
