import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { profileApi } from '@/api'
import { useAuthStore } from '@/store'
import type { Profile } from '@/types'
import { PLATFORM_OPTIONS } from '@/types'
import ProfileFormModal from './ProfileFormModal'

// ─── Icon primitive ───────────────────────────────────────────────────────────
function Ic({ d, s = 14 }: { d: string; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const ICONS = {
  search:  'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  plus:    'M12 4v16m8-8H4',
  grid:    'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z',
  list:    'M4 6h16M4 10h16M4 14h16M4 18h16',
  play:    'M5 3l14 9-14 9V3z',
  stop:    'M6 6h12v12H6z',
  edit:    'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  trash:   'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  more:    'M12 5v.01M12 12v.01M12 19v.01',
  refresh: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  x:       'M6 18L18 6M6 6l12 12',
  check:   'M5 13l4 4L19 7',
}

// ─── Platform helpers ─────────────────────────────────────────────────────────
function getPlatformInfo(platform?: string) {
  const found = PLATFORM_OPTIONS.find(p => p.value.toLowerCase() === (platform || '').toLowerCase())
  return found || { icon: '🌐', label: platform || 'Other', value: platform || 'other' }
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const iconBtnStyle: React.CSSProperties = {
  width: 26, height: 26, borderRadius: 5,
  background: 'transparent', border: 'none', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  color: 'var(--text-tertiary)',
  transition: 'background 0.1s, color 0.1s',
}

const metaStyle: React.CSSProperties = {
  fontSize: 10.5,
  color: 'var(--text-secondary)',
  lineHeight: '15px',
  whiteSpace: 'nowrap',
}

const metaDotStyle: React.CSSProperties = {
  fontSize: 10.5,
  color: 'var(--text-disabled)',
  lineHeight: '15px',
  flexShrink: 0,
}

// ─── Dropdown item ────────────────────────────────────────────────────────────
function DropdownItem({ icon, label, onClick, danger }: {
  icon: string; label: string; onClick: () => void; danger?: boolean
}) {
  const [hov, setHov] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 7,
        width: '100%', padding: '5px 8px', borderRadius: 5,
        fontSize: 12, color: danger ? 'var(--red)' : 'var(--text-secondary)',
        background: hov ? (danger ? 'var(--red-subtle)' : 'var(--bg-hover)') : 'transparent',
        border: 'none', cursor: 'pointer', fontFamily: 'inherit',
        transition: 'background 0.1s',
      }}
    >
      <Ic d={icon} s={12} /> {label}
    </button>
  )
}

// ─── Profile Card (Grid view) — Linear-style ──────────────────────────────────
function ProfileCard({
  profile, isOpen, onOpen, onClose, onEdit, onDelete,
}: {
  profile: Profile; isOpen: boolean
  onOpen: () => void; onClose: () => void; onEdit: () => void; onDelete: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [openBtnHov, setOpenBtnHov] = useState(false)
  const platform = getPlatformInfo(profile.platform)

  const fp = profile.fingerprint
  const proxy = profile.proxy

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setMenuOpen(false) }}
      style={{
        background: 'var(--bg-surface)',
        border: `1px solid ${hovered ? 'var(--border-strong)' : 'var(--border)'}`,
        borderRadius: 8,
        padding: '11px 12px 10px',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
        transition: 'border-color 0.12s, box-shadow 0.12s',
        boxShadow: hovered ? '0 1px 8px rgba(0,0,0,0.06)' : 'none',
        cursor: 'default',
        position: 'relative',
      }}
    >
      {/* ── Row 1: Icon + Name + Status + Menu ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        {/* Platform icon */}
        <div style={{
          width: 24, height: 24, borderRadius: 6,
          background: 'var(--bg-hover)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, flexShrink: 0,
        }}>
          {platform.icon}
        </div>

        {/* Name */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 12.5, fontWeight: 500, color: 'var(--text-primary)',
            letterSpacing: '-0.01em',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            lineHeight: '17px',
          }}>
            {profile.name}
          </div>
          {profile.group_name && (
            <div style={{
              fontSize: 10.5, color: 'var(--text-tertiary)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              lineHeight: '14px',
            }}>
              {profile.group_name}
            </div>
          )}
        </div>

        {/* Status dot */}
        <div style={{
          width: 6, height: 6, borderRadius: '50%',
          background: isOpen ? 'var(--green)' : 'var(--text-disabled)',
          boxShadow: isOpen ? '0 0 0 2px var(--green-subtle)' : 'none',
          flexShrink: 0,
        }} />

        {/* Menu */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={(e) => { e.stopPropagation(); setMenuOpen(v => !v) }}
            style={{
              width: 20, height: 20, borderRadius: 4,
              background: menuOpen ? 'var(--bg-hover)' : 'transparent',
              border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-tertiary)',
              opacity: hovered || menuOpen ? 1 : 0,
              transition: 'opacity 0.1s, background 0.1s',
            }}
          >
            <Ic d={ICONS.more} s={11} />
          </button>
          {menuOpen && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 99 }} onClick={() => setMenuOpen(false)} />
              <div style={{
                position: 'absolute', right: 0, top: 24, zIndex: 100,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
                borderRadius: 8, padding: 4, minWidth: 140,
                boxShadow: 'var(--shadow-lg)',
              }}>
                <DropdownItem icon={ICONS.edit} label="Edit" onClick={() => { onEdit(); setMenuOpen(false) }} />
                <DropdownItem icon={ICONS.trash} label="Delete" onClick={() => { onDelete(); setMenuOpen(false) }} danger />
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Row 2: Meta info ── */}
      <div style={{ marginBottom: 9, display: 'flex', flexDirection: 'column', gap: 3 }}>
        {fp ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            <span style={metaStyle}>{fp.os}</span>
            <span style={metaDotStyle}>·</span>
            <span style={metaStyle}>{fp.os_version}</span>
            <span style={metaDotStyle}>·</span>
            <span style={metaStyle}>{fp.browser_type} {fp.browser_version}</span>
          </div>
        ) : (
          <span style={{ fontSize: 10.5, color: 'var(--text-disabled)', fontStyle: 'italic' }}>No fingerprint</span>
        )}
        {proxy && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{
              ...metaStyle,
              color: proxy.is_valid ? 'var(--green)' : 'var(--text-secondary)',
            }}>
              {proxy.name}
            </span>
          </div>
        )}
      </div>

      {/* ── Row 3: Bottom bar — platform tag + open button ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        paddingTop: 8,
        borderTop: '1px solid var(--border)',
      }}>
        {/* Platform label */}
        <span style={{
          fontSize: 10.5, color: 'var(--text-tertiary)',
          letterSpacing: '0.01em',
        }}>
          {platform.label}
        </span>

        {/* Open/Close button — compact, inline */}
        {isOpen ? (
          <button
            onClick={onClose}
            onMouseEnter={() => setOpenBtnHov(true)}
            onMouseLeave={() => setOpenBtnHov(false)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              height: 22, padding: '0 8px', borderRadius: 5,
              fontSize: 11, fontWeight: 500,
              background: openBtnHov ? 'rgba(76,183,130,0.18)' : 'var(--green-subtle)',
              color: 'var(--green)',
              border: '1px solid rgba(76,183,130,0.25)',
              cursor: 'pointer', fontFamily: 'inherit',
              transition: 'background 0.12s',
              flexShrink: 0,
            }}
          >
            <Ic d={ICONS.stop} s={9} />
            Running
          </button>
        ) : (
          <button
            onClick={onOpen}
            onMouseEnter={() => setOpenBtnHov(true)}
            onMouseLeave={() => setOpenBtnHov(false)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              height: 22, padding: '0 8px', borderRadius: 5,
              fontSize: 11, fontWeight: 500,
              background: openBtnHov ? 'var(--bg-active)' : 'transparent',
              color: openBtnHov ? 'var(--text-primary)' : 'var(--text-tertiary)',
              border: `1px solid ${openBtnHov ? 'var(--border-strong)' : 'var(--border)'}`,
              cursor: 'pointer', fontFamily: 'inherit',
              transition: 'background 0.12s, color 0.12s, border-color 0.12s',
              flexShrink: 0,
            }}
          >
            <Ic d={ICONS.play} s={9} />
            Open
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Profile Row (List view) ──────────────────────────────────────────────────
function ProfileRow({
  profile, isOpen, onOpen, onClose, onEdit, onDelete, selected, onSelect,
}: {
  profile: Profile; isOpen: boolean; selected: boolean
  onOpen: () => void; onClose: () => void; onEdit: () => void; onDelete: () => void; onSelect: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const platform = getPlatformInfo(profile.platform)

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setMenuOpen(false) }}
      style={{
        display: 'grid',
        gridTemplateColumns: '28px 1fr 80px 130px 140px 88px',
        alignItems: 'center',
        padding: '0 14px', height: 36,
        borderBottom: '1px solid var(--border)',
        fontSize: 12,
        background: selected ? 'var(--accent-subtle)' : hovered ? 'var(--bg-hover)' : 'transparent',
        transition: 'background 0.1s',
      }}
    >
      {/* Checkbox */}
      <div onClick={onSelect} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
        <div style={{
          width: 14, height: 14, borderRadius: 3,
          border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--border-strong)'}`,
          background: selected ? 'var(--accent)' : 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.1s', flexShrink: 0,
        }}>
          {selected && <Ic d={ICONS.check} s={10} />}
        </div>
      </div>

      {/* Name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <span style={{ fontSize: 13, flexShrink: 0 }}>{platform.icon}</span>
        <div style={{ minWidth: 0 }}>
          <div style={{
            fontWeight: 500, color: 'var(--text-primary)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            fontSize: 12.5, letterSpacing: '-0.01em',
          }}>
            {profile.name}
          </div>
          {profile.group_name && (
            <div style={{ fontSize: 10.5, color: 'var(--text-tertiary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {profile.group_name}
            </div>
          )}
        </div>
      </div>

      {/* Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <div style={{
          width: 5, height: 5, borderRadius: '50%',
          background: isOpen ? 'var(--green)' : 'var(--text-disabled)',
          boxShadow: isOpen ? '0 0 0 2px var(--green-subtle)' : 'none',
          flexShrink: 0,
        }} />
        <span style={{ color: isOpen ? 'var(--green)' : 'var(--text-tertiary)', fontSize: 11 }}>
          {isOpen ? 'Running' : 'Idle'}
        </span>
      </div>

      {/* Fingerprint */}
      <div style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11.5 }}>
        {profile.fingerprint ? `${profile.fingerprint.os} · ${profile.fingerprint.browser_type}` : <span style={{ color: 'var(--text-disabled)' }}>—</span>}
      </div>

      {/* Proxy */}
      <div style={{
        color: profile.proxy?.is_valid ? 'var(--green)' : profile.proxy ? 'var(--text-secondary)' : 'var(--text-disabled)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11.5,
      }}>
        {profile.proxy?.name || '—'}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'flex-end' }}>
        <button
          onClick={isOpen ? onClose : onOpen}
          title={isOpen ? 'Close' : 'Open'}
          style={{
            width: 24, height: 24, borderRadius: 4,
            background: 'transparent', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: isOpen ? 'var(--green)' : 'var(--text-tertiary)',
            opacity: hovered ? 1 : 0.5,
            transition: 'opacity 0.1s, background 0.1s',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
        >
          <Ic d={isOpen ? ICONS.stop : ICONS.play} s={12} />
        </button>
        <button
          onClick={onEdit}
          title="Edit"
          style={{
            width: 24, height: 24, borderRadius: 4,
            background: 'transparent', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--text-tertiary)',
            opacity: hovered ? 1 : 0,
            transition: 'opacity 0.1s, background 0.1s',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
        >
          <Ic d={ICONS.edit} s={12} />
        </button>
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setMenuOpen(v => !v)}
            style={{
              width: 24, height: 24, borderRadius: 4,
              background: menuOpen ? 'var(--bg-hover)' : 'transparent',
              border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-tertiary)',
              opacity: hovered || menuOpen ? 1 : 0,
              transition: 'opacity 0.1s, background 0.1s',
            }}
          >
            <Ic d={ICONS.more} s={12} />
          </button>
          {menuOpen && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 99 }} onClick={() => setMenuOpen(false)} />
              <div style={{
                position: 'absolute', right: 0, top: 28, zIndex: 100,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
                borderRadius: 8, padding: 4, minWidth: 130,
                boxShadow: 'var(--shadow-lg)',
              }}>
                <DropdownItem icon={ICONS.trash} label="Delete" onClick={() => { onDelete(); setMenuOpen(false) }} danger />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProfilesPage() {
  const { currentTeam } = useAuthStore()
  const qc = useQueryClient()
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [search, setSearch] = useState('')
  const [platformFilter, setPlatformFilter] = useState('')
  const [openProfiles, setOpenProfiles] = useState<Set<string>>(new Set())
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [modal, setModal] = useState<{ open: boolean; profile?: Profile }>({ open: false })

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['profiles', currentTeam?.id, search, platformFilter],
    queryFn: () => profileApi.list(
      currentTeam?.id || '',
      { page: 1, page_size: 200, search: search || undefined, platform: platformFilter || undefined }
    ),
    enabled: !!currentTeam?.id,
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => profileApi.delete(currentTeam?.id || '', id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profiles'] }),
  })

  const profiles: Profile[] = data?.list || []
  const runningCount = openProfiles.size
  const platforms = Array.from(new Set(profiles.map(p => p.platform).filter(Boolean))) as string[]

  const toggleOpen = useCallback((id: string) => {
    setOpenProfiles(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }, [])

  const toggleSelect = useCallback((id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div style={{
        height: 44, display: 'flex', alignItems: 'center',
        padding: '0 16px', gap: 8,
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <span style={{
          fontSize: 13, fontWeight: 600, color: 'var(--text-primary)',
          letterSpacing: '-0.01em', flex: 1,
        }}>
          Profiles
        </span>

        {/* Stats */}
        <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
          {profiles.length} total
          {runningCount > 0 && (
            <span style={{ color: 'var(--green)', marginLeft: 6 }}>· {runningCount} running</span>
          )}
        </span>

        {/* Refresh */}
        <button
          onClick={() => refetch()}
          title="Refresh"
          style={iconBtnStyle}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-tertiary)' }}
        >
          <Ic d={ICONS.refresh} s={13} />
        </button>

        {/* View toggle */}
        <div style={{
          display: 'flex', alignItems: 'center',
          background: 'var(--bg-hover)',
          borderRadius: 6, padding: 2, gap: 1,
        }}>
          {(['grid', 'list'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              title={v === 'grid' ? 'Grid view' : 'List view'}
              style={{
                width: 22, height: 20, borderRadius: 4,
                background: view === v ? 'var(--bg-surface)' : 'transparent',
                border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: view === v ? 'var(--text-primary)' : 'var(--text-tertiary)',
                boxShadow: view === v ? 'var(--shadow-sm)' : 'none',
                transition: 'all 0.1s',
              }}
            >
              <Ic d={v === 'grid' ? ICONS.grid : ICONS.list} s={12} />
            </button>
          ))}
        </div>

        {/* New Profile */}
        <button
          onClick={() => setModal({ open: true })}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            height: 26, padding: '0 10px', borderRadius: 6,
            fontSize: 12, fontWeight: 500,
            background: 'var(--accent)', color: 'white',
            border: 'none', cursor: 'pointer', fontFamily: 'inherit',
            transition: 'background 0.12s',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--accent-hover)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'var(--accent)'}
        >
          <Ic d={ICONS.plus} s={11} /> New Profile
        </button>
      </div>

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div style={{
        height: 36, display: 'flex', alignItems: 'center',
        padding: '0 12px', gap: 3,
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
        overflowX: 'auto', overflowY: 'hidden',
        scrollbarWidth: 'none',
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <span style={{
            position: 'absolute', left: 7, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--text-tertiary)', pointerEvents: 'none', display: 'flex',
          }}>
            <Ic d={ICONS.search} s={11} />
          </span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search profiles..."
            style={{
              height: 24, paddingLeft: 24, paddingRight: 8,
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              borderRadius: 5, fontSize: 11.5, color: 'var(--text-primary)',
              outline: 'none', width: 170, fontFamily: 'inherit',
              transition: 'border-color 0.12s',
            }}
            onFocus={e => (e.target as HTMLInputElement).style.borderColor = 'var(--accent)'}
            onBlur={e => (e.target as HTMLInputElement).style.borderColor = 'var(--border)'}
          />
        </div>

        {/* Separator */}
        <div style={{ width: 1, height: 12, background: 'var(--border-strong)', margin: '0 3px', flexShrink: 0 }} />

        {/* Platform filters */}
        {(['', ...platforms]).map(p => {
          const active = platformFilter === p
          const label = p
            ? (PLATFORM_OPTIONS.find(o => o.value.toLowerCase() === p.toLowerCase())?.label || p)
            : 'All'
          return (
            <button
              key={p}
              onClick={() => setPlatformFilter(p)}
              style={{
                height: 20, padding: '0 7px', borderRadius: 4,
                fontSize: 11, fontWeight: active ? 500 : 400,
                background: active ? 'var(--bg-active)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-tertiary)',
                border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
                cursor: 'pointer', flexShrink: 0, fontFamily: 'inherit',
                transition: 'all 0.1s',
              }}
              onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)' }}
              onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.color = 'var(--text-tertiary)' }}
            >
              {label}
            </button>
          )
        })}

        {/* Bulk actions */}
        {selected.size > 0 && (
          <>
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 11, color: 'var(--text-tertiary)', flexShrink: 0 }}>{selected.size} selected</span>
            <button
              onClick={() => {
                if (confirm(`Delete ${selected.size} profiles?`)) {
                  selected.forEach(id => deleteMut.mutate(id))
                  setSelected(new Set())
                }
              }}
              style={{
                height: 20, padding: '0 8px', borderRadius: 4, fontSize: 11,
                background: 'var(--red-subtle)', color: 'var(--red)',
                border: '1px solid rgba(229,72,77,0.2)', cursor: 'pointer', fontFamily: 'inherit',
                flexShrink: 0,
              }}
            >
              Delete selected
            </button>
            <button
              onClick={() => setSelected(new Set())}
              style={{ ...iconBtnStyle, width: 20, height: 20, borderRadius: 4, flexShrink: 0 }}
            >
              <Ic d={ICONS.x} s={10} />
            </button>
          </>
        )}
      </div>

      {/* ── Content ─────────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, overflow: 'auto', padding: '12px 14px' }}>
        {isLoading ? (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: 200, gap: 10, color: 'var(--text-tertiary)', fontSize: 13,
          }}>
            <div style={{
              width: 16, height: 16,
              border: '2px solid var(--border-strong)',
              borderTopColor: 'var(--accent)',
              borderRadius: '50%',
              animation: 'spin 0.65s linear infinite',
            }} />
            Loading profiles...
          </div>
        ) : profiles.length === 0 ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: 240, gap: 10,
          }}>
            <div style={{ fontSize: 28, opacity: 0.3 }}>🌐</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
              {search || platformFilter ? 'No profiles match' : 'No profiles yet'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)' }}>
              {search || platformFilter ? 'Try a different search' : 'Create your first browser profile'}
            </div>
            {!search && !platformFilter && (
              <button
                onClick={() => setModal({ open: true })}
                style={{
                  marginTop: 4,
                  height: 28, padding: '0 12px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                  background: 'var(--accent)', color: 'white',
                  border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                New Profile
              </button>
            )}
          </div>
        ) : view === 'grid' ? (
          /* ── Grid ── */
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
            gap: 6,
          }}>
            {profiles.map(p => (
              <ProfileCard
                key={p.id}
                profile={p}
                isOpen={openProfiles.has(p.id)}
                onOpen={() => toggleOpen(p.id)}
                onClose={() => toggleOpen(p.id)}
                onEdit={() => setModal({ open: true, profile: p })}
                onDelete={() => { if (confirm(`Delete "${p.name}"?`)) deleteMut.mutate(p.id) }}
              />
            ))}
          </div>
        ) : (
          /* ── List ── */
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 10, overflow: 'hidden',
          }}>
            {/* List header */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '28px 1fr 80px 130px 140px 88px',
              alignItems: 'center',
              padding: '0 14px', height: 30,
              fontSize: 10.5, fontWeight: 500,
              color: 'var(--text-tertiary)',
              letterSpacing: '0.04em', textTransform: 'uppercase',
              borderBottom: '1px solid var(--border)',
              background: 'var(--bg-hover)',
            }}>
              <div />
              <div>Name</div>
              <div>Status</div>
              <div>Fingerprint</div>
              <div>Proxy</div>
              <div />
            </div>
            {profiles.map(p => (
              <ProfileRow
                key={p.id}
                profile={p}
                isOpen={openProfiles.has(p.id)}
                selected={selected.has(p.id)}
                onOpen={() => toggleOpen(p.id)}
                onClose={() => toggleOpen(p.id)}
                onSelect={() => toggleSelect(p.id)}
                onEdit={() => setModal({ open: true, profile: p })}
                onDelete={() => { if (confirm(`Delete "${p.name}"?`)) deleteMut.mutate(p.id) }}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Modal ───────────────────────────────────────────────────────────── */}
      {modal.open && (
        <ProfileFormModal
          profile={modal.profile ?? null}
          teamId={currentTeam?.id || ''}
          onClose={() => setModal({ open: false })}
          onSuccess={() => {
            setModal({ open: false })
            qc.invalidateQueries({ queryKey: ['profiles'] })
          }}
        />
      )}
    </div>
  )
}
