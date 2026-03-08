import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { X, Loader2, Shuffle } from 'lucide-react'
import { fingerprintApi } from '@/api'
import type { Fingerprint } from '@/types'

interface Props {
  teamId: string
  fingerprint: Fingerprint | null
  onClose: () => void
  onSuccess: () => void
}

const OS_OPTIONS = ['Windows', 'macOS', 'Linux']
const OS_VERSIONS: Record<string, string[]> = {
  Windows: ['10', '11'],
  macOS: ['12.0', '13.0', '14.0', '14.1'],
  Linux: ['Ubuntu 22.04', 'Ubuntu 20.04'],
}
const RESOLUTIONS = [
  { w: 1920, h: 1080 }, { w: 1366, h: 768 }, { w: 2560, h: 1440 },
  { w: 1440, h: 900 }, { w: 1280, h: 800 }, { w: 1600, h: 900 },
]
const LANGUAGES = ['en-US', 'zh-CN', 'ja-JP', 'ko-KR', 'de-DE', 'fr-FR', 'es-ES', 'pt-BR']
const TIMEZONES = [
  'America/New_York', 'America/Los_Angeles', 'America/Chicago',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Seoul', 'Asia/Singapore',
]

type FpMode = 'noise' | 'block' | 'real'
type WebRTCMode = 'disable' | 'real' | 'replace'
type GeoMode = 'auto' | 'custom' | 'block'

const defaultFp = (fp?: Fingerprint | null) => ({
  name: fp?.name || '',
  os: fp?.os || 'Windows',
  os_version: fp?.os_version || '10',
  browser_type: fp?.browser_type || 'chrome',
  browser_version: fp?.browser_version || '124.0.0.0',
  screen_width: fp?.screen_width || 1920,
  screen_height: fp?.screen_height || 1080,
  language: fp?.language || 'en-US',
  timezone: fp?.timezone || 'America/New_York',
  cpu_cores: fp?.cpu_cores || 4,
  memory_gb: fp?.memory_gb || 8,
  canvas_mode: (fp?.canvas_mode || 'noise') as FpMode,
  webgl_mode: (fp?.webgl_mode || 'noise') as FpMode,
  audio_mode: (fp?.audio_mode || 'noise') as FpMode,
  webrtc_mode: (fp?.webrtc_mode || 'disable') as WebRTCMode,
  geo_mode: (fp?.geo_mode || 'auto') as GeoMode,
})

export default function FingerprintFormModal({ teamId, fingerprint, onClose, onSuccess }: Props) {
  const isEdit = !!fingerprint
  const [form, setForm] = useState(defaultFp(fingerprint))
  const [activeTab, setActiveTab] = useState<'basic' | 'hardware' | 'advanced'>('basic')

  const set = (key: string, value: any) => setForm((f) => ({ ...f, [key]: value }))

  const mutation = useMutation({
    mutationFn: () =>
      isEdit
        ? fingerprintApi.update(teamId, fingerprint!.id, form)
        : fingerprintApi.create(teamId, form),
    onSuccess,
  })

  const handleRandomize = async () => {
    try {
      const random = await fingerprintApi.generateRandom()
      setForm((f) => ({ ...f, ...random }))
    } catch {}
  }

  const ModeSelector = ({ label, value, onChange }: { label: string; value: FpMode; onChange: (v: FpMode) => void }) => (
    <div>
      <label className="label">{label}</label>
      <div className="flex gap-2">
        {(['noise', 'block', 'real'] as FpMode[]).map((mode) => (
          <button key={mode} type="button" onClick={() => onChange(mode)}
            className="flex-1 py-1.5 rounded text-xs font-medium transition-all capitalize"
            style={{
              background: value === mode ? (mode === 'noise' ? 'rgba(59,130,246,0.2)' : mode === 'block' ? 'rgba(239,68,68,0.2)' : 'rgba(100,116,139,0.2)') : 'var(--color-bg-base)',
              border: `1px solid ${value === mode ? (mode === 'noise' ? '#3b82f6' : mode === 'block' ? '#ef4444' : '#64748b') : 'var(--color-border)'}`,
              color: value === mode ? (mode === 'noise' ? '#60a5fa' : mode === 'block' ? '#f87171' : '#94a3b8') : 'var(--color-text-muted)',
            }}>
            {mode}
          </button>
        ))}
      </div>
    </div>
  )

  const TABS = [
    { id: 'basic', label: 'Basic' },
    { id: 'hardware', label: 'Hardware' },
    { id: 'advanced', label: 'Advanced' },
  ] as const

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="card w-full max-w-xl animate-fade-in" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-5" style={{ borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
          <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {isEdit ? 'Edit Fingerprint' : 'New Fingerprint Configuration'}
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={handleRandomize} className="btn-secondary" style={{ padding: '5px 10px', fontSize: '12px' }}>
              <Shuffle size={13} /> Randomize
            </button>
            <button onClick={onClose}
              style={{ color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex px-5 pt-4 gap-1" style={{ flexShrink: 0 }}>
          {TABS.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="px-4 py-2 rounded-t-lg text-sm font-medium transition-all"
              style={{
                background: activeTab === tab.id ? 'var(--color-bg-elevated)' : 'transparent',
                color: activeTab === tab.id ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                border: activeTab === tab.id ? '1px solid var(--color-border)' : '1px solid transparent',
                borderBottom: 'none',
              }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate() }}
          className="flex-1 overflow-y-auto p-5 space-y-4"
          style={{ borderTop: '1px solid var(--color-border)' }}>

          {/* Name (always visible) */}
          <div>
            <label className="label">Configuration Name <span style={{ color: 'var(--color-error)' }}>*</span></label>
            <input value={form.name} onChange={(e) => set('name', e.target.value)}
              className="input-field" placeholder="e.g., Windows 10 Chrome US" required />
          </div>

          {/* Basic Tab */}
          {activeTab === 'basic' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Operating System</label>
                  <select value={form.os} onChange={(e) => { set('os', e.target.value); set('os_version', OS_VERSIONS[e.target.value]?.[0] || '') }}
                    className="input-field">
                    {OS_OPTIONS.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">OS Version</label>
                  <select value={form.os_version} onChange={(e) => set('os_version', e.target.value)} className="input-field">
                    {(OS_VERSIONS[form.os] || []).map((v) => <option key={v}>{v}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Browser</label>
                  <select value={form.browser_type} onChange={(e) => set('browser_type', e.target.value)} className="input-field">
                    <option value="chrome">Chrome</option>
                    <option value="firefox">Firefox</option>
                  </select>
                </div>
                <div>
                  <label className="label">Browser Version</label>
                  <input value={form.browser_version} onChange={(e) => set('browser_version', e.target.value)}
                    className="input-field" placeholder="124.0.0.0" />
                </div>
              </div>

              <div>
                <label className="label">Screen Resolution</label>
                <div className="grid grid-cols-3 gap-2">
                  {RESOLUTIONS.map((r) => (
                    <button key={`${r.w}x${r.h}`} type="button"
                      onClick={() => { set('screen_width', r.w); set('screen_height', r.h) }}
                      className="py-1.5 rounded text-xs transition-all"
                      style={{
                        background: form.screen_width === r.w && form.screen_height === r.h ? 'rgba(59,130,246,0.15)' : 'var(--color-bg-base)',
                        border: `1px solid ${form.screen_width === r.w && form.screen_height === r.h ? '#3b82f6' : 'var(--color-border)'}`,
                        color: form.screen_width === r.w && form.screen_height === r.h ? '#60a5fa' : 'var(--color-text-muted)',
                      }}>
                      {r.w}×{r.h}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Language</label>
                  <select value={form.language} onChange={(e) => set('language', e.target.value)} className="input-field">
                    {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Timezone</label>
                  <select value={form.timezone} onChange={(e) => set('timezone', e.target.value)} className="input-field">
                    {TIMEZONES.map((tz) => <option key={tz}>{tz}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Hardware Tab */}
          {activeTab === 'hardware' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">CPU Cores</label>
                  <select value={form.cpu_cores} onChange={(e) => set('cpu_cores', Number(e.target.value))} className="input-field">
                    {[1, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32].map((n) => (
                      <option key={n} value={n}>{n} cores</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Memory (RAM)</label>
                  <select value={form.memory_gb} onChange={(e) => set('memory_gb', Number(e.target.value))} className="input-field">
                    {[2, 4, 8, 16, 32, 64].map((n) => (
                      <option key={n} value={n}>{n} GB</option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Advanced Tab */}
          {activeTab === 'advanced' && (
            <>
              <ModeSelector label="Canvas Fingerprint" value={form.canvas_mode} onChange={(v) => set('canvas_mode', v)} />
              <ModeSelector label="WebGL Fingerprint" value={form.webgl_mode} onChange={(v) => set('webgl_mode', v)} />
              <ModeSelector label="Audio Fingerprint" value={form.audio_mode} onChange={(v) => set('audio_mode', v)} />

              <div>
                <label className="label">WebRTC</label>
                <div className="flex gap-2">
                  {(['disable', 'real', 'replace'] as WebRTCMode[]).map((mode) => (
                    <button key={mode} type="button" onClick={() => set('webrtc_mode', mode)}
                      className="flex-1 py-1.5 rounded text-xs font-medium transition-all capitalize"
                      style={{
                        background: form.webrtc_mode === mode ? (mode === 'disable' ? 'rgba(34,197,94,0.15)' : 'rgba(245,158,11,0.15)') : 'var(--color-bg-base)',
                        border: `1px solid ${form.webrtc_mode === mode ? (mode === 'disable' ? '#22c55e' : '#f59e0b') : 'var(--color-border)'}`,
                        color: form.webrtc_mode === mode ? (mode === 'disable' ? '#4ade80' : '#fbbf24') : 'var(--color-text-muted)',
                      }}>
                      {mode}
                    </button>
                  ))}
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                  Recommended: <strong>disable</strong> to prevent IP leakage via WebRTC
                </p>
              </div>

              <div>
                <label className="label">Geolocation</label>
                <div className="flex gap-2">
                  {(['auto', 'custom', 'block'] as GeoMode[]).map((mode) => (
                    <button key={mode} type="button" onClick={() => set('geo_mode', mode)}
                      className="flex-1 py-1.5 rounded text-xs font-medium transition-all capitalize"
                      style={{
                        background: form.geo_mode === mode ? 'rgba(59,130,246,0.15)' : 'var(--color-bg-base)',
                        border: `1px solid ${form.geo_mode === mode ? '#3b82f6' : 'var(--color-border)'}`,
                        color: form.geo_mode === mode ? '#60a5fa' : 'var(--color-text-muted)',
                      }}>
                      {mode}
                    </button>
                  ))}
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                  <strong>auto</strong>: match proxy IP location · <strong>custom</strong>: set manually · <strong>block</strong>: deny access
                </p>
              </div>
            </>
          )}

          {mutation.isError && (
            <div className="p-3 rounded-lg text-sm"
              style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
              Failed to save. Please try again.
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex justify-end gap-3 p-5" style={{ borderTop: '1px solid var(--color-border)', flexShrink: 0 }}>
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.name} className="btn-primary">
            {mutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
            {mutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Fingerprint'}
          </button>
        </div>
      </div>
    </div>
  )
}
