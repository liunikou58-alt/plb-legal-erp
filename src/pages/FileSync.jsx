import { useState, useEffect } from 'react'
import { useAuth } from '../App'
import { Cloud, Monitor, Laptop, Smartphone, RefreshCw, CheckCircle, ArrowUpDown, HardDrive, Wifi, WifiOff, FolderOpen, Clock, Shield, Download, Upload } from 'lucide-react'

export default function FileSync() {
  const { apiFetch } = useAuth()
  const [syncStatus, setSyncStatus] = useState(null)
  const [syncFiles, setSyncFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    Promise.all([
      apiFetch('/sync/status'),
      apiFetch('/sync/files')
    ]).then(([status, files]) => {
      setSyncStatus(status)
      setSyncFiles(files.files)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const handleSync = () => {
    setSyncing(true)
    setTimeout(() => {
      setSyncing(false)
      setSyncStatus(prev => ({ ...prev, lastSync: new Date().toISOString() }))
    }, 2000)
  }

  if (loading) return <div className="page-content"><div className="loading-spinner" style={{ display: 'flex', justifyContent: 'center', padding: 60 }} /></div>

  const deviceIcons = { '辦公室桌機': Monitor, '律師筆電': Laptop, 'iPad Pro': Smartphone }

  return (
    <>
      <div className="main-header">
        <h1>跨裝置雲端同步</h1>
        <div className="header-actions">
          <span className={`sync-indicator ${syncing ? 'syncing' : 'synced'}`}>
            <span className={`sync-dot ${syncing ? 'syncing' : 'synced'}`} />
            {syncing ? '同步中...' : '已同步'}
          </span>
          <button className="btn btn-primary" onClick={handleSync} disabled={syncing}>
            <RefreshCw size={16} className={syncing ? 'spin' : ''} style={syncing ? { animation: 'spin 1s linear infinite' } : {}} /> 立即同步
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Sync Overview */}
        <div className="stats-grid mb-6">
          <div className="stat-card">
            <div className="stat-icon blue"><Cloud size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{syncStatus?.totalFiles || 0}</div>
              <div className="stat-label">同步檔案數</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><HardDrive size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{((syncStatus?.totalSize || 0) / (1024 * 1024)).toFixed(1)} MB</div>
              <div className="stat-label">雲端使用量</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan"><Monitor size={24} /></div>
            <div className="stat-content">
              <div className="stat-value">{syncStatus?.devices?.length || 0}</div>
              <div className="stat-label">連線裝置數</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber"><Clock size={24} /></div>
            <div className="stat-content">
              <div className="stat-value" style={{ fontSize: 16 }}>{syncStatus?.lastSync ? new Date(syncStatus.lastSync).toLocaleTimeString('zh-TW') : '—'}</div>
              <div className="stat-label">最後同步時間</div>
            </div>
          </div>
        </div>

        {/* Sync Architecture Visualization */}
        <div className="card mb-6 animate-in">
          <div className="card-header"><h3>☁️ 同步架構</h3></div>
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 40, padding: '20px 0', flexWrap: 'wrap' }}>
              {syncStatus?.devices?.map((device, i) => {
                const Icon = deviceIcons[device.name] || Monitor
                const isOnline = device.status === 'online'
                return (
                  <div key={i} style={{ textAlign: 'center', position: 'relative' }}>
                    <div style={{
                      width: 80, height: 80, borderRadius: 16,
                      background: isOnline ? 'rgba(72,187,120,0.1)' : 'var(--bg-glass)',
                      border: `2px solid ${isOnline ? 'var(--status-active)' : 'var(--border-subtle)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      marginBottom: 8, transition: 'all 0.3s'
                    }}>
                      <Icon size={32} color={isOnline ? 'var(--status-active)' : 'var(--text-muted)'} />
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{device.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 11 }}>
                      {isOnline ? <Wifi size={12} color="var(--status-active)" /> : <WifiOff size={12} color="var(--text-muted)" />}
                      <span style={{ color: isOnline ? 'var(--status-active)' : 'var(--text-muted)' }}>{isOnline ? '線上' : '離線'}</span>
                    </div>
                    {i < syncStatus.devices.length - 1 && (
                      <div style={{ position: 'absolute', right: -30, top: 35, color: 'var(--border-medium)' }}>
                        <ArrowUpDown size={16} />
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Cloud Center */}
              <div style={{ textAlign: 'center', order: -1 }}>
                <div style={{
                  width: 100, height: 100, borderRadius: 20,
                  background: 'var(--accent-gradient)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 8, boxShadow: '0 0 30px rgba(102,126,234,0.3)',
                  animation: syncing ? 'pulse-glow 1.5s infinite' : 'none'
                }}>
                  <Cloud size={40} color="white" />
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>Cloudflare R2</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>全球 CDN 加速</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid-2">
          {/* Device Status */}
          <div className="card animate-in" style={{ animationDelay: '0.1s' }}>
            <div className="card-header"><h3>裝置狀態</h3></div>
            <div className="card-body" style={{ padding: 0 }}>
              {syncStatus?.devices?.map((device, i) => {
                const Icon = deviceIcons[device.name] || Monitor
                const isOnline = device.status === 'online'
                return (
                  <div key={i} style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Icon size={20} color={isOnline ? 'var(--status-active)' : 'var(--text-muted)'} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{device.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        最後連線：{new Date(device.lastSeen).toLocaleString('zh-TW')}
                      </div>
                    </div>
                    <span className={`sync-indicator ${isOnline ? 'synced' : 'offline'}`}>
                      <span className={`sync-dot ${isOnline ? 'synced' : 'offline'}`} />
                      {isOnline ? '線上' : '離線'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Security & Features */}
          <div className="card animate-in" style={{ animationDelay: '0.15s' }}>
            <div className="card-header"><h3>功能與安全</h3></div>
            <div className="card-body">
              {[
                { icon: RefreshCw, label: '背景自動同步', desc: '偵測本地資料夾變動，自動同步至雲端', active: true },
                { icon: ArrowUpDown, label: '增量同步', desc: '僅傳輸變更部分，節省頻寬', active: true },
                { icon: Shield, label: 'AES-256 加密', desc: '傳輸與儲存全程加密', active: true },
                { icon: Clock, label: '版本歷史', desc: '保留 30 天歷史版本，可隨時回溯', active: true },
                { icon: FolderOpen, label: '選擇性同步', desc: '可選擇只同步特定資料夾', active: true },
                { icon: Download, label: '離線存取', desc: '標記重要文件為離線可存取', active: true },
              ].map((feat, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(72,187,120,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <feat.icon size={16} color="var(--status-active)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{feat.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{feat.desc}</div>
                  </div>
                  <CheckCircle size={16} color="var(--status-active)" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sync Activity Log */}
        <div className="card mt-6 animate-in" style={{ animationDelay: '0.2s' }}>
          <div className="card-header"><h3>同步活動記錄</h3></div>
          <div className="card-body">
            <div className="timeline">
              {[
                { time: '16:30', action: '上傳', file: '2026-C001_準備書狀_v2.docx', device: '辦公室桌機', type: 'upload' },
                { time: '15:45', action: '下載', file: '2026-C002_鑑定報告.pdf', device: '律師筆電', type: 'download' },
                { time: '14:20', action: '同步', file: '案件照片資料夾 (12 files)', device: '全部裝置', type: 'sync' },
                { time: '11:00', action: '上傳', file: '法律意見書_日商ABC案.docx', device: '律師筆電', type: 'upload' },
                { time: '09:30', action: '衝突解決', file: '合約修訂版.docx', device: '衝突', type: 'conflict' },
              ].map((log, i) => (
                <div className="timeline-item" key={i} style={{ animationDelay: `${i * 0.05}s` }}>
                  <div className="timeline-date">{log.time} · {log.device}</div>
                  <div className="timeline-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {log.type === 'upload' && <Upload size={14} color="var(--accent-primary)" />}
                    {log.type === 'download' && <Download size={14} color="var(--status-active)" />}
                    {log.type === 'sync' && <RefreshCw size={14} color="var(--accent-cyan)" />}
                    {log.type === 'conflict' && <Shield size={14} color="var(--status-warning)" />}
                    {log.action}
                  </div>
                  <div className="timeline-desc">{log.file}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
