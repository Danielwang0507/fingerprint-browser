import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fingerprintApi } from '@/api'
import { useAuthStore } from '@/store'
import type { Fingerprint as FingerprintType } from '@/types'
import FingerprintFormModal from './FingerprintFormModal'

function Icon({ d, size = 14 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const I = {
  plus:    'M12 4v16m8-8H4',
  edit:    'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  trash:   'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  search:  'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  monitor: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  more:    'M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z',
}

function Badge({ label, mode }: { label: string; mode?: string }) {
  const m = (mode || label).toLowerCase()
  let style: React.CSSProperties = { background: 'var(--bg-active)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }
  if (m === 'noise') style = { background: 'rgba(99,102,241,0.08)', color: 'var(--accent-text)', border: '1px solid rgba(99,102,241,0.2)' }
  if (m === 'block' || m === 'disable') style = { background: 'var(--red-subtle)', color: 'var(--red-text)', border: '1px solid rgba(239,68,68,0.2)' }
  if (m === 'real') style = { background: 'var(--green-subtle)', color: 'var(--green-text)', border: '1px solid var(--green-border)' }
  return (
    <span style={{ ...style, fontSize: 10, fontWeight: 500, padding: '2px 7px', borderRadius: 5 }}>
      {label}
    </span>
  )
}

function FingerprintCard({ fp, onEdit, onDelete }: { fp: FingerprintType; onEdit: () => void; onDelete: () => void }) {
  const [showMenu, setShowMenu] = useState(false)
  const osIcon = fp.os?.toLowerCase().includes('mac') ? '🍎' : fp.os?.toLowerCase().includes('win') ? '🪟' : '💻'

  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '18px', transition: 'var(--transition)', position: 'relative' }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg-active)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
            {osIcon}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{fp.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 2 }}>
              {fp.browser_type?.toUpperCase()} {fp.browser_version}
            </div>
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <button onClick={() => setShowMenu(v => !v)} style={{ width: 26, height: 26, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
          ><Icon d={I.more} size={13} /></button>
          {showMenu && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setShowMenu(false)} />
              <div style={{ position: 'absolute', right: 0, top: 30, zIndex: 20, width: 140, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 10, boxShadow: 'var(--shadow-lg)', overflow: 'hidden', padding: '4px 0' }}>
                <button onClick={() => { onEdit(); setShowMenu(false) }} style={{ width: '100%', textAlign: 'left', padding: '7px 12px', fontSize: 12, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7 }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                ><Icon d={I.edit} size={12} /> Edit</button>
                <button onClick={() => { onDelete(); setShowMenu(false) }} style={{ width: '100%', textAlign: 'left', padding: '7px 12px', fontSize: 12, color: 'var(--red-text)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7 }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--red-subtle)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                ><Icon d={I.trash} size={12} /> Delete</button>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px 12px', marginBottom: 14 }}>
        {[
          { label: 'OS', value: `${fp.os} ${fp.os_version || ''}`.trim() },
          { label: 'Screen', value: fp.screen_width ? `${fp.screen_width}×${fp.screen_height}` : 'Auto' },
          { label: 'CPU', value: fp.cpu_cores ? `${fp.cpu_cores} cores` : 'Auto' },
          { label: 'Language', value: fp.language || 'Auto' },
        ].map(item => (
          <div key={item.label} style={{ display: 'flex', gap: 5 }}>
            <span style={{ fontSize: 11, color: 'var(--text-tertiary)', flexShrink: 0 }}>{item.label}:</span>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.value}</span>
          </div>
        ))}
      </div>

      <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        {fp.canvas_mode && <Badge label={`Canvas: ${fp.canvas_mode}`} mode={fp.canvas_mode} />}
        {fp.webgl_mode && <Badge label={`WebGL: ${fp.webgl_mode}`} mode={fp.webgl_mode} />}
        {fp.audio_mode && <Badge label={`Audio: ${fp.audio_mode}`} mode={fp.audio_mode} />}
        {fp.webrtc_mode && <Badge label={`WebRTC: ${fp.webrtc_mode}`} mode={fp.webrtc_mode} />}
        {!fp.canvas_mode && !fp.webgl_mode && !fp.audio_mode && !fp.webrtc_mode && (
          <span style={{ fontSize: 11, color: 'var(--text-disabled)' }}>No protection configured</span>
        )}
      </div>
    </div>
  )
}

export default function FingerprintsPage() {
  const { currentTeam } = useAuthStore()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingFp, setEditingFp] = useState<FingerprintType | null>(null)

  const teamId = currentTeam?.id || ''

  const { data: fingerprints, isLoading } = useQuery({
    queryKey: ['fingerprints', teamId],
    queryFn: () => fingerprintApi.list(teamId),
    enabled: !!teamId,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fingerprintApi.delete(teamId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['fingerprints', teamId] }),
  })

  const filtered = (fingerprints || []).filter((fp: FingerprintType) =>
    !search || fp.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ padding: '24px', minHeight: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
            Fingerprint Configs
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 4 }}>
            {filtered.length} configurations
          </p>
        </div>
        <button onClick={() => { setEditingFp(null); setShowForm(true) }} className="btn btn-primary btn-sm">
          <Icon d={I.plus} size={13} /> New Config
        </button>
      </div>

      <div className="search-box" style={{ width: 280, marginBottom: 16 }}>
        <Icon d={I.search} size={13} />
        <input placeholder="Search configs..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🛡️</div>
          <div className="empty-title">No fingerprint configs</div>
          <div className="empty-desc">Create a fingerprint configuration to protect your browser identity.</div>
          <button onClick={() => { setEditingFp(null); setShowForm(true) }} className="btn btn-primary" style={{ marginTop: 20 }}>
            <Icon d={I.plus} size={14} /> Create Config
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {filtered.map((fp: FingerprintType) => (
            <FingerprintCard
              key={fp.id}
              fp={fp}
              onEdit={() => { setEditingFp(fp); setShowForm(true) }}
              onDelete={() => { if (confirm('Delete this fingerprint config?')) deleteMutation.mutate(fp.id) }}
            />
          ))}
        </div>
      )}

      {showForm && (
        <FingerprintFormModal
          teamId={teamId}
          fingerprint={editingFp}
          onClose={() => { setShowForm(false); setEditingFp(null) }}
          onSuccess={() => {
            setShowForm(false)
            setEditingFp(null)
            queryClient.invalidateQueries({ queryKey: ['fingerprints', teamId] })
          }}
        />
      )}
    </div>
  )
}
