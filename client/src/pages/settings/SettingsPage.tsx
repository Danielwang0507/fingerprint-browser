import { useState } from 'react'
import { useAuthStore } from '@/store'

function Icon({ d, size = 14 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const I = {
  user:    'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  server:  'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01',
  browser: 'M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9',
  palette: 'M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01',
  shield:  'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  check:   'M5 13l4 4L19 7',
  info:    'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  logout:  'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
}

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', marginBottom: 12 }}>
      <div style={{ padding: '13px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ color: 'var(--text-tertiary)' }}><Icon d={icon} size={14} /></span>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</span>
      </div>
      <div style={{ padding: '16px 18px' }}>{children}</div>
    </div>
  )
}

function Row({ label, desc, last, children }: { label: string; desc?: string; last?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, paddingBottom: last ? 0 : 14, marginBottom: last ? 0 : 14, borderBottom: last ? 'none' : '1px solid var(--border)' }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{label}</div>
        {desc && <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 2 }}>{desc}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  )
}

export default function SettingsPage() {
  const { user, logout, theme, setTheme } = useAuthStore()
  const [apiUrl, setApiUrl] = useState(localStorage.getItem('api_base_url') || 'http://localhost:9090')
  const [kernelPath, setKernelPath] = useState(localStorage.getItem('kernel_path') || '')
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    localStorage.setItem('api_base_url', apiUrl)
    localStorage.setItem('kernel_path', kernelPath)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const getInitials = (s: string) => (s || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div style={{ padding: '24px', minHeight: '100%', maxWidth: 660 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>Settings</h1>
        <p style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 4 }}>Manage your account and application preferences</p>
      </div>

      {/* Account */}
      <Section title="Account" icon={I.user}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
            {getInitials(user?.username || user?.email || 'U')}
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{user?.username || 'User'}</div>
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{user?.email}</div>
          </div>
        </div>

        <Row label="Username" desc="Your display name across the platform">
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '5px 10px', background: 'var(--bg-active)', borderRadius: 7, border: '1px solid var(--border)' }}>
            {user?.username || '—'}
          </div>
        </Row>

        <Row label="Email address" desc="Used for login and notifications">
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '5px 10px', background: 'var(--bg-active)', borderRadius: 7, border: '1px solid var(--border)' }}>
            {user?.email || '—'}
          </div>
        </Row>

        <Row label="Sign out" desc="End your current session" last>
          <button onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, background: 'var(--red-subtle)', border: '1px solid rgba(239,68,68,0.2)', color: 'var(--red-text)', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
            <Icon d={I.logout} size={12} /> Sign out
          </button>
        </Row>
      </Section>

      {/* Appearance */}
      <Section title="Appearance" icon={I.palette}>
        <Row label="Theme" desc="Choose between light and dark mode" last>
          <div style={{ display: 'flex', gap: 5 }}>
            {(['light', 'dark', 'system'] as const).map(t => (
              <button key={t} onClick={() => setTheme(t)}
                style={{ padding: '5px 11px', borderRadius: 8, fontSize: 12, fontWeight: 500, cursor: 'pointer', border: `1px solid ${(theme || 'system') === t ? 'var(--accent)' : 'var(--border)'}`, background: (theme || 'system') === t ? 'rgba(99,102,241,0.08)' : 'var(--bg-active)', color: (theme || 'system') === t ? 'var(--accent-text)' : 'var(--text-secondary)', transition: 'var(--transition)', textTransform: 'capitalize' }}>
                {t === 'light' ? '☀️' : t === 'dark' ? '🌙' : '💻'} {t}
              </button>
            ))}
          </div>
        </Row>
      </Section>

      {/* Server */}
      <Section title="Server Configuration" icon={I.server}>
        <Row label="Backend API URL" desc="Change this when deploying to your cloud server">
          <input className="form-input" value={apiUrl} onChange={e => setApiUrl(e.target.value)} style={{ width: 240 }} placeholder="http://localhost:9090" />
        </Row>
      </Section>

      {/* Kernel */}
      <Section title="Browser Kernel" icon={I.browser}>
        <Row label="Chromium Kernel Path" desc="Path to your custom fingerprint-modified Chromium binary">
          <input className="form-input" value={kernelPath} onChange={e => setKernelPath(e.target.value)} style={{ width: 240 }} placeholder="/Applications/FPBrowser.app/..." />
        </Row>
        <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 8, background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--accent-text)' }}>Note:</strong> The custom Chromium kernel is developed by a separate team. Once ready, configure its path here and the client will automatically use it to launch browser profiles with full fingerprint isolation.
        </div>
      </Section>

      {/* About */}
      <Section title="About" icon={I.info}>
        {[
          { label: 'Version', value: '1.0.0 (MVP)' },
          { label: 'Platform', value: 'Electron + React + TypeScript' },
          { label: 'Backend', value: 'Go + Gin + SQLite' },
          { label: 'Build', value: new Date().toLocaleDateString() },
        ].map((item, i, arr) => (
          <Row key={item.label} label={item.label} last={i === arr.length - 1}>
            <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--text-tertiary)', padding: '4px 8px', background: 'var(--bg-active)', borderRadius: 6, border: '1px solid var(--border)' }}>
              {item.value}
            </span>
          </Row>
        ))}
      </Section>

      {/* Save */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
        <button onClick={handleSave} className="btn btn-primary">
          {saved ? <><Icon d={I.check} size={13} /> Saved!</> : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}
