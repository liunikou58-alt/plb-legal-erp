import { useState } from 'react'
import { Mic, MicOff, Volume2, Languages, Play, Pause, Settings, Monitor, Users, Subtitles, Download } from 'lucide-react'

const LANGUAGES = [
  { code: 'zh-TW', label: '繁體中文', flag: '🇹🇼' },
  { code: 'zh-CN', label: '簡體中文', flag: '🇨🇳' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  { code: 'en', label: 'English', flag: '🇺🇸' },
]

export default function LiveTranslator() {
  const [isActive, setIsActive] = useState(false)
  const [sourceLang, setSourceLang] = useState('zh-TW')
  const [targetLang, setTargetLang] = useState('en')
  const [transcripts, setTranscripts] = useState([
    { id: 1, speaker: '律師A', original: '各位法官好，本案的事實經過如下...', translated: 'Good morning, Your Honor. The facts of this case are as follows...', time: '00:15', lang: 'zh-TW' },
    { id: 2, speaker: '對方律師', original: 'Objection, Your Honor. This line of questioning is irrelevant to the case at hand.', translated: '反對，法官大人。這個提問方向與本案無關。', time: '00:42', lang: 'en' },
    { id: 3, speaker: '律師A', original: '法官大人，我方提出的證據已清楚證明被告的違約行為。', translated: 'Your Honor, the evidence presented by our side clearly demonstrates the defendant\'s breach of contract.', time: '01:08', lang: 'zh-TW' },
    { id: 4, speaker: '日方客戶', original: '契約の第五条について、もう少し詳しく説明していただけますか？', translated: '能否請您更詳細地說明合約第五條的規定？', time: '01:35', lang: 'ja' },
  ])

  const toggleSession = () => {
    setIsActive(!isActive)
    if (!isActive) {
      // Simulate new transcript entries
      setTimeout(() => {
        setTranscripts(prev => [...prev, {
          id: prev.length + 1,
          speaker: '律師A',
          original: '針對合約第五條，雙方約定的價金支付條件如下...',
          translated: 'Regarding Article 5 of the contract, the payment terms agreed upon by both parties are as follows...',
          time: '02:10',
          lang: 'zh-TW'
        }])
      }, 3000)
    }
  }

  return (
    <>
      <div className="main-header">
        <h1>視訊會議即時翻譯</h1>
        <div className="header-actions">
          <span className={`sync-indicator ${isActive ? 'syncing' : 'offline'}`}>
            <span className={`sync-dot ${isActive ? 'syncing' : 'offline'}`} />
            {isActive ? '翻譯中' : '未啟動'}
          </span>
        </div>
      </div>

      <div className="page-content">
        {/* Controls */}
        <div className="card mb-6 animate-in">
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 24, justifyContent: 'center', padding: '24px 32px' }}>
            {/* Source Language */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>辨識語言</div>
              <div style={{ display: 'flex', gap: 6 }}>
                {LANGUAGES.map(l => (
                  <button key={l.code} className={`btn btn-sm ${sourceLang === l.code ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSourceLang(l.code)}>
                    {l.flag} {l.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Big Toggle Button */}
            <div style={{ textAlign: 'center' }}>
              <button onClick={toggleSession} style={{
                width: 80, height: 80, borderRadius: '50%', border: 'none',
                background: isActive ? 'linear-gradient(135deg, #f56565, #c53030)' : 'var(--accent-gradient)',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: isActive ? '0 0 30px rgba(245,101,101,0.4)' : '0 0 30px rgba(102,126,234,0.4)',
                transition: 'all 0.3s', animation: isActive ? 'pulse-glow 2s infinite' : 'none'
              }}>
                {isActive ? <MicOff size={32} color="white" /> : <Mic size={32} color="white" />}
              </button>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{isActive ? '點擊停止' : '點擊開始'}</div>
            </div>

            {/* Target Language */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>翻譯語言</div>
              <div style={{ display: 'flex', gap: 6 }}>
                {LANGUAGES.filter(l => l.code !== sourceLang).map(l => (
                  <button key={l.code} className={`btn btn-sm ${targetLang === l.code ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTargetLang(l.code)}>
                    {l.flag} {l.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid-2">
          {/* Live Subtitles */}
          <div className="card animate-in" style={{ animationDelay: '0.1s' }}>
            <div className="card-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Subtitles size={16} /> 即時字幕 — 雙語對照</h3>
              {isActive && <span className="status-badge status-active" style={{ animation: 'blink-urgent 2s infinite' }}>● LIVE</span>}
            </div>
            <div className="card-body" style={{ maxHeight: 500, overflowY: 'auto' }}>
              {transcripts.map((t, i) => (
                <div key={t.id} className="animate-in" style={{ marginBottom: 20, animationDelay: `${i * 0.05}s` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                      {t.speaker[0]}
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{t.speaker}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.time}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>{LANGUAGES.find(l => l.code === t.lang)?.flag}</span>
                  </div>
                  <div style={{ marginLeft: 36 }}>
                    <div style={{ padding: '8px 12px', background: 'var(--bg-glass)', borderRadius: '8px 8px 8px 0', marginBottom: 4, fontSize: 14, lineHeight: 1.6 }}>{t.original}</div>
                    <div style={{ padding: '8px 12px', background: 'rgba(102,126,234,0.08)', borderRadius: '0 8px 8px 8px', fontSize: 14, lineHeight: 1.6, color: 'var(--accent-primary)', borderLeft: '3px solid var(--accent-primary)' }}>{t.translated}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Session Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card animate-in" style={{ animationDelay: '0.15s' }}>
              <div className="card-header"><h3>會議資訊</h3></div>
              <div className="card-body">
                <table style={{ width: '100%' }}>
                  <tbody>
                    {[
                      ['會議狀態', isActive ? '🟢 進行中' : '⚪ 未開始'],
                      ['翻譯方向', `${LANGUAGES.find(l => l.code === sourceLang)?.flag} → ${LANGUAGES.find(l => l.code === targetLang)?.flag}`],
                      ['已辨識語句', `${transcripts.length} 條`],
                      ['會議時長', isActive ? '02:45' : '—'],
                      ['說話者數量', '4 位'],
                    ].map(([k, v]) => (
                      <tr key={k}>
                        <td style={{ padding: '8px 0', fontSize: 13, color: 'var(--text-muted)' }}>{k}</td>
                        <td style={{ padding: '8px 0', fontSize: 14, fontWeight: 500, textAlign: 'right' }}>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card animate-in" style={{ animationDelay: '0.2s' }}>
              <div className="card-header"><h3>支援平台</h3></div>
              <div className="card-body">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {[
                    { name: 'Zoom', icon: '📹', status: '支援' },
                    { name: 'Google Meet', icon: '🟢', status: '支援' },
                    { name: 'Teams', icon: '🟣', status: '支援' },
                    { name: 'LINE', icon: '🟩', status: '計畫中' },
                  ].map(p => (
                    <div key={p.name} style={{ padding: '8px 16px', background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                      <span>{p.icon}</span>
                      <span>{p.name}</span>
                      <span className={`status-badge ${p.status === '支援' ? 'status-active' : 'status-muted'}`} style={{ fontSize: 10 }}>{p.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card animate-in" style={{ animationDelay: '0.25s' }}>
              <div className="card-header"><h3>會議記錄</h3></div>
              <div className="card-body">
                <button className="btn btn-secondary btn-full mb-2"><Download size={14} /> 下載雙語逐字稿 (TXT)</button>
                <button className="btn btn-secondary btn-full mb-2"><Download size={14} /> 下載字幕檔 (SRT)</button>
                <button className="btn btn-secondary btn-full"><Download size={14} /> 匯出會議摘要 (PDF)</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
