import { useState } from 'react'
import { useAuth } from '../App'
import { Languages, ArrowRight, ArrowLeftRight, Copy, Download, RefreshCw } from 'lucide-react'

const LANGUAGES = [
  { code: 'zh-TW', label: '繁體中文', flag: '🇹🇼' },
  { code: 'zh-CN', label: '簡體中文', flag: '🇨🇳' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  { code: 'en', label: 'English', flag: '🇺🇸' },
]

const SAMPLE_TEXTS = {
  'zh-TW': '按民法第一百八十四條第一項前段規定：「因故意或過失，不法侵害他人之權利者，負損害賠償責任。」本件被告之行為已構成侵權行為，原告依法請求損害賠償，應屬有據。',
  'zh-CN': '按民法第一百八十四条第一项前段规定："因故意或过失，不法侵害他人之权利者，负损害赔偿责任。"本件被告之行为已构成侵权行为，原告依法请求损害赔偿，应属有据。',
  'ja': '民法第709条の規定により、「故意又は過失によって他人の権利又は法律上保護される利益を侵害した者は、これによって生じた損害を賠償する責任を負う。」被告の行為は不法行為に該当し、原告は損害賠償を請求する権利を有する。',
  'en': 'Under Article 184, Paragraph 1 of the Civil Code: "A person who, intentionally or negligently, unlawfully infringes upon the rights of another shall be liable for damages." The defendant\'s conduct constitutes a tortious act, and the plaintiff\'s claim for damages is well-founded in law.'
}

export default function Translator() {
  const { apiFetch } = useAuth()
  const [sourceLang, setSourceLang] = useState('zh-TW')
  const [targetLang, setTargetLang] = useState('en')
  const [sourceText, setSourceText] = useState('')
  const [translatedText, setTranslatedText] = useState('')
  const [translating, setTranslating] = useState(false)
  const [dualView, setDualView] = useState(false)

  const handleTranslate = async () => {
    if (!sourceText.trim()) return
    setTranslating(true)
    try {
      const data = await apiFetch('/ai/translate', { method: 'POST', body: JSON.stringify({ text: sourceText, source_lang: sourceLang, target_lang: targetLang }) })
      setTranslatedText(data.translated_text)
    } catch (e) { console.error(e) }
    setTranslating(false)
  }

  const swapLanguages = () => {
    setSourceLang(targetLang)
    setTargetLang(sourceLang)
    setSourceText(translatedText)
    setTranslatedText(sourceText)
  }

  const loadSample = () => {
    setSourceText(SAMPLE_TEXTS[sourceLang] || SAMPLE_TEXTS['zh-TW'])
  }

  return (
    <>
      <div className="main-header">
        <h1>四語即時翻譯切換</h1>
        <div className="header-actions">
          <div className="lang-switcher">
            <button className={`lang-btn ${dualView ? '' : 'active'}`} onClick={() => setDualView(false)}>單語</button>
            <button className={`lang-btn ${dualView ? 'active' : ''}`} onClick={() => setDualView(true)}>雙語對照</button>
          </div>
        </div>
      </div>

      <div className="page-content">
        {/* Language Selector */}
        <div className="card mb-6 animate-in">
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24, padding: '20px 24px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>來源語言</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {LANGUAGES.map(lang => (
                  <button key={lang.code} className={`btn btn-sm ${sourceLang === lang.code ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSourceLang(lang.code)}>
                    {lang.flag} {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <button className="btn btn-ghost btn-icon" onClick={swapLanguages} style={{ marginTop: 16 }}>
              <ArrowLeftRight size={20} color="var(--accent-primary)" />
            </button>

            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>目標語言</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {LANGUAGES.filter(l => l.code !== sourceLang).map(lang => (
                  <button key={lang.code} className={`btn btn-sm ${targetLang === lang.code ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTargetLang(lang.code)}>
                    {lang.flag} {lang.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legal Terminology Table */}
        <div className="card mb-6 animate-in" style={{ animationDelay: '0.05s' }}>
          <div className="card-header">
            <h3>📖 法律術語對照表</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table>
              <thead>
                <tr><th>繁體中文</th><th>簡體中文</th><th>日文</th><th>English</th></tr>
              </thead>
              <tbody>
                {[
                  ['損害賠償', '损害赔偿', '損害賠償', 'Damages'],
                  ['不當得利', '不当得利', '不当利得', 'Unjust Enrichment'],
                  ['強制執行', '强制执行', '強制執行', 'Compulsory Execution'],
                  ['假處分', '假处分', '仮処分', 'Provisional Disposition'],
                  ['管轄法院', '管辖法院', '管轄裁判所', 'Competent Court'],
                  ['訴訟標的', '诉讼标的', '訴訟物', 'Subject Matter'],
                ].map(([tw, cn, ja, en], i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{tw}</td>
                    <td>{cn}</td>
                    <td>{ja}</td>
                    <td style={{ fontStyle: 'italic' }}>{en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Translation Area */}
        <div className={dualView ? 'grid-2' : ''} style={{ gap: 20 }}>
          <div className="card animate-in" style={{ animationDelay: '0.1s' }}>
            <div className="card-header">
              <h3>{LANGUAGES.find(l => l.code === sourceLang)?.flag} {LANGUAGES.find(l => l.code === sourceLang)?.label}</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost btn-sm" onClick={loadSample}>載入範例</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setSourceText('')}>清除</button>
              </div>
            </div>
            <div className="card-body">
              <textarea className="form-input" style={{ minHeight: 250, lineHeight: 1.8 }} placeholder="請輸入或貼上要翻譯的法律文件內容..." value={sourceText} onChange={e => setSourceText(e.target.value)} />
              <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sourceText.length} 字</span>
                <button className="btn btn-primary" onClick={handleTranslate} disabled={translating || !sourceText.trim()}>
                  {translating ? <><RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> 翻譯中...</> : <><Languages size={16} /> 翻譯 <ArrowRight size={14} /></>}
                </button>
              </div>
            </div>
          </div>

          <div className="card animate-in" style={{ animationDelay: '0.15s' }}>
            <div className="card-header">
              <h3>{LANGUAGES.find(l => l.code === targetLang)?.flag} {LANGUAGES.find(l => l.code === targetLang)?.label}</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                {translatedText && (
                  <>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigator.clipboard.writeText(translatedText)}><Copy size={14} /> 複製</button>
                    <button className="btn btn-ghost btn-sm"><Download size={14} /> 匯出</button>
                  </>
                )}
              </div>
            </div>
            <div className="card-body">
              <div style={{ minHeight: 250, padding: 16, background: 'var(--bg-glass)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', lineHeight: 1.8, fontSize: 14, color: translatedText ? 'var(--text-primary)' : 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>
                {translatedText || '翻譯結果將在此顯示...'}
              </div>
              {translatedText && (
                <div style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)' }}>
                  翻譯完成 · {translatedText.length} 字 · 法律術語引擎已校正
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
