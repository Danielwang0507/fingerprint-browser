import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store'

// Inline SVG icons - no external deps
function Ic({ d, s = 14 }: { d: string; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const D = {
  profiles:    'M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18',
  fingerprint: 'M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4',
  proxy:       'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  team:        'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  settings:    'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z',
  sun:         'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z',
  moon:        'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z',
  logout:      'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  chevron:     'M19 9l-7 7-7-7',
}

const NAV_MAIN = [
  { path: '/profiles',     icon: 'profiles',    label: 'Profiles' },
  { path: '/fingerprints', icon: 'fingerprint', label: 'Fingerprints' },
  { path: '/proxies',      icon: 'proxy',       label: 'Proxies' },
]
const NAV_MANAGE = [
  { path: '/team',     icon: 'team',     label: 'Team' },
  { path: '/settings', icon: 'settings', label: 'Settings' },
]

export default function MainLayout() {
  const { user, currentTeam, logout, theme, setTheme } = useAuthStore()
  const navigate = useNavigate()

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark')
  const handleLogout = () => { logout(); navigate('/login') }
  const initials = user?.username ? user.username.slice(0, 2).toUpperCase() : 'U'

  const navItemStyle = (isActive: boolean) => ({
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: 7,
    height: 28,
    padding: '0 6px',
    margin: '0 8px 1px',
    borderRadius: 'var(--r-sm)',
    fontSize: 13,
    fontWeight: isActive ? 500 : 400,
    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
    background: isActive ? 'var(--bg-active)' : 'transparent',
    textDecoration: 'none',
    transition: 'background 0.12s, color 0.12s',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
  })

  return (
    <div className="app-shell">
      {/* SIDEBAR */}
      <aside className="sidebar">
        {/* Header */}
        <div className="sidebar-header">
          <div className="workspace-btn">
            <div className="workspace-icon">FP</div>
            <span className="workspace-name">{currentTeam?.name || 'FP Browser'}</span>
            <Ic d={D.chevron} s={11} />
          </div>
          <button
            className="sidebar-icon-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            <Ic d={theme === 'dark' ? D.sun : D.moon} s={14} />
          </button>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-label">Workspace</div>
            {NAV_MAIN.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                style={({ isActive }) => navItemStyle(isActive)}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement
                  if (!el.classList.contains('active')) {
                    el.style.background = 'var(--bg-hover)'
                    el.style.color = 'var(--text-primary)'
                  }
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement
                  if (!el.classList.contains('active')) {
                    el.style.background = 'transparent'
                    el.style.color = 'var(--text-secondary)'
                  }
                }}
              >
                {({ isActive }) => (
                  <>
                    <span className="nav-icon" style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                      <Ic d={D[item.icon as keyof typeof D]} s={13} />
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>

          <div className="nav-divider" />

          <div className="nav-section">
            <div className="nav-section-label">Account</div>
            {NAV_MANAGE.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                style={({ isActive }) => navItemStyle(isActive)}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement
                  if (!el.classList.contains('active')) {
                    el.style.background = 'var(--bg-hover)'
                    el.style.color = 'var(--text-primary)'
                  }
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement
                  if (!el.classList.contains('active')) {
                    el.style.background = 'transparent'
                    el.style.color = 'var(--text-secondary)'
                  }
                }}
              >
                {({ isActive }) => (
                  <>
                    <span className="nav-icon" style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                      <Ic d={D[item.icon as keyof typeof D]} s={13} />
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div
            className="user-row"
            onClick={handleLogout}
            title="Sign out"
          >
            <div className="user-avatar">{initials}</div>
            <span className="user-name">{user?.username || user?.email || 'User'}</span>
            <span style={{ color: 'var(--text-tertiary)', flexShrink: 0 }}>
              <Ic d={D.logout} s={12} />
            </span>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}
