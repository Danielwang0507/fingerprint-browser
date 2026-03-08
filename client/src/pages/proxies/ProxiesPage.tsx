import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { proxyApi } from '@/api'
import { useAuthStore } from '@/store'
import type { Proxy } from '@/types'
import ProxyFormModal from './ProxyFormModal'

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
  wifi:    'M5 12.55a11 11 0 0114.08 0M1.42 9a16 16 0 0121.16 0M8.53 16.11a6 6 0 016.95 0M12 20h.01',
  wifiOff: 'M1 1l22 22M16.72 11.06A10.94 10.94 0 0119 12.55M5 12.55a10.94 10.94 0 015.17-2.39M10.71 5.05A16 16 0 0122.56 9M1.42 9a15.91 15.91 0 014.7-2.88M8.53 16.11a6 6 0 016.95 0M12 20h.01',
  refresh: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  more:    'M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z',
  globe:   'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064',
}

const PROTOCOL_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  http:   { bg: 'rgba(59,130,246,0.08)', color: '#60a5fa', border: 'rgba(59,130,246,0.2)' },
  https:  { bg: 'rgba(99,102,241,0.08)', color: 'var(--accent-text)', border: 'rgba(99,102,241,0.2)' },
  socks5: { bg: 'rgba(245,158,11,0.08)', color: '#fbbf24', border: 'rgba(245,158,11,0.2)' },
  ssh:    { bg: 'var(--bg-active)', color: 'var(--text-secondary)', border: 'var(--border)' },
}

function ProxyCard({ proxy, onEdit, onDelete, onCheck, checking }: {
  proxy: Proxy; checking: boolean
  onEdit: () => void; onDelete: () => void; onCheck: () => void
}) {
  const [showMenu, setShowMenu] = useState(false)
  const proto = PROTOCOL_COLORS[proxy.protocol] || PROTOCOL_COLORS.ssh

  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '18px', transition: 'var(--transition)', position: 'relative' }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: proxy.is_valid ? 'var(--green-subtle)' : 'var(--bg-active)', border: `1px solid ${proxy.is_valid ? 'var(--green-border)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: proxy.is_valid ? 'var(--green-text)' : 'var(--text-tertiary)' }}>
            <Icon d={proxy.is_valid ? I.wifi : I.wifiOff} size={16} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{proxy.name}</div>
            <span style={{ ...proto, fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 5, marginTop: 3, display: 'inline-block' }}>
              {proxy.protocol.toUpperCase()}
            </span>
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          <Icon d={I.globe} size={11} />
          <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
            {proxy.host}:{proxy.port}
          </span>
        </div>
        {proxy.country && (
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>📍 {proxy.country}</div>
        )}
        {proxy.last_check && (
          <div style={{ fontSize: 11, color: 'var(--text-disabled)' }}>
            Last checked: {new Date(proxy.last_check).toLocaleString()}
          </div>
        )}
      </div>

      <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 6 }}>
        <button onClick={onCheck} disabled={checking} className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center', gap: 5 }}>
          {checking ? <div className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} /> : <Icon d={I.refresh} size={12} />}
          {checking ? 'Checking...' : 'Test Connection'}
        </button>
        <button onClick={onEdit} className="btn btn-secondary btn-sm" style={{ padding: '4px 10px' }}>
          <Icon d={I.edit} size={12} />
        </button>
      </div>
    </div>
  )
}

export default function ProxiesPage() {
  const { currentTeam } = useAuthStore()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingProxy, setEditingProxy] = useState<Proxy | null>(null)
  const [checkingIds, setCheckingIds] = useState<Set<string>>(new Set())

  const teamId = currentTeam?.id || ''

  const { data: proxies, isLoading } = useQuery({
    queryKey: ['proxies', teamId],
    queryFn: () => proxyApi.list(teamId),
    enabled: !!teamId,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => proxyApi.delete(teamId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['proxies', teamId] }),
  })

  const handleCheck = async (proxy: Proxy) => {
    setCheckingIds(prev => new Set(prev).add(proxy.id))
    try {
      await proxyApi.check(teamId, proxy.id)
      queryClient.invalidateQueries({ queryKey: ['proxies', teamId] })
    } finally {
      setCheckingIds(prev => { const n = new Set(prev); n.delete(proxy.id); return n })
    }
  }

  const allProxies = proxies || []
  const filtered = allProxies.filter((p: Proxy) => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.host.includes(search))
  const validCount = allProxies.filter((p: Proxy) => p.is_valid).length

  return (
    <div style={{ padding: '24px', minHeight: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
            Proxy Management
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 4 }}>
            {allProxies.length} proxies · <span style={{ color: 'var(--green-text)' }}>{validCount} connected</span>
          </p>
        </div>
        <button onClick={() => { setEditingProxy(null); setShowForm(true) }} className="btn btn-primary btn-sm">
          <Icon d={I.plus} size={13} /> Add Proxy
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 20 }}>
        {[
          { label: 'Total', value: allProxies.length, color: 'var(--text-primary)' },
          { label: 'Connected', value: validCount, color: 'var(--green-text)' },
          { label: 'Failed', value: allProxies.length - validCount, color: 'var(--red-text)' },
        ].map(stat => (
          <div key={stat.label} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: stat.color, letterSpacing: '-0.02em' }}>{stat.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="search-box" style={{ width: 280, marginBottom: 16 }}>
        <Icon d={I.search} size={13} />
        <input placeholder="Search proxies..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🌐</div>
          <div className="empty-title">No proxies configured</div>
          <div className="empty-desc">Add a proxy to route your browser profiles through different IP addresses.</div>
          <button onClick={() => { setEditingProxy(null); setShowForm(true) }} className="btn btn-primary" style={{ marginTop: 20 }}>
            <Icon d={I.plus} size={14} /> Add Proxy
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {filtered.map((proxy: Proxy) => (
            <ProxyCard
              key={proxy.id}
              proxy={proxy}
              checking={checkingIds.has(proxy.id)}
              onEdit={() => { setEditingProxy(proxy); setShowForm(true) }}
              onDelete={() => { if (confirm('Delete this proxy?')) deleteMutation.mutate(proxy.id) }}
              onCheck={() => handleCheck(proxy)}
            />
          ))}
        </div>
      )}

      {showForm && (
        <ProxyFormModal
          teamId={teamId}
          proxy={editingProxy}
          onClose={() => { setShowForm(false); setEditingProxy(null) }}
          onSuccess={() => {
            setShowForm(false)
            setEditingProxy(null)
            queryClient.invalidateQueries({ queryKey: ['proxies', teamId] })
          }}
        />
      )}
    </div>
  )
}
