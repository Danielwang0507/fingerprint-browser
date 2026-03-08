import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { X, Loader2 } from 'lucide-react'
import { profileApi, fingerprintApi, proxyApi } from '@/api'
import { PLATFORM_OPTIONS } from '@/types'
import type { Profile } from '@/types'

interface Props {
  teamId: string
  profile: Profile | null
  onClose: () => void
  onSuccess: () => void
}

export default function ProfileFormModal({ teamId, profile, onClose, onSuccess }: Props) {
  const isEdit = !!profile

  const [form, setForm] = useState({
    name: profile?.name || '',
    platform: profile?.platform || 'other',
    group_name: profile?.group_name || '',
    fingerprint_id: profile?.fingerprint_id || '',
    proxy_id: profile?.proxy_id || '',
    remark: profile?.remark || '',
  })

  const { data: fingerprints } = useQuery({
    queryKey: ['fingerprints', teamId],
    queryFn: () => fingerprintApi.list(teamId),
    enabled: !!teamId,
  })

  const { data: proxies } = useQuery({
    queryKey: ['proxies', teamId],
    queryFn: () => proxyApi.list(teamId),
    enabled: !!teamId,
  })

  const mutation = useMutation({
    mutationFn: () =>
      isEdit
        ? profileApi.update(teamId, profile!.id, form)
        : profileApi.create(teamId, form),
    onSuccess,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    mutation.mutate()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="card w-full max-w-lg animate-fade-in" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-5" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {isEdit ? 'Edit Profile' : 'New Browser Profile'}
          </h2>
          <button onClick={onClose}
            style={{ color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Name */}
          <div>
            <label className="label">Profile Name <span style={{ color: 'var(--color-error)' }}>*</span></label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
              placeholder="e.g., Amazon US Account 1"
              required />
          </div>

          {/* Platform */}
          <div>
            <label className="label">Platform</label>
            <div className="grid grid-cols-3 gap-2">
              {PLATFORM_OPTIONS.map((p) => (
                <button key={p.value} type="button"
                  onClick={() => setForm({ ...form, platform: p.value })}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all"
                  style={{
                    background: form.platform === p.value ? 'rgba(59,130,246,0.15)' : 'var(--color-bg-base)',
                    border: `1px solid ${form.platform === p.value ? '#3b82f6' : 'var(--color-border)'}`,
                    color: form.platform === p.value ? '#60a5fa' : 'var(--color-text-secondary)',
                  }}>
                  <span>{p.icon}</span>
                  <span className="truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Group */}
          <div>
            <label className="label">Group (optional)</label>
            <input
              value={form.group_name}
              onChange={(e) => setForm({ ...form, group_name: e.target.value })}
              className="input-field"
              placeholder="e.g., US Accounts" />
          </div>

          {/* Fingerprint */}
          <div>
            <label className="label">Fingerprint Configuration</label>
            <select
              value={form.fingerprint_id}
              onChange={(e) => setForm({ ...form, fingerprint_id: e.target.value })}
              className="input-field">
              <option value="">Auto-generate (recommended)</option>
              {fingerprints?.map((fp) => (
                <option key={fp.id} value={fp.id}>{fp.name} · {fp.os} {fp.screen_width}×{fp.screen_height}</option>
              ))}
            </select>
          </div>

          {/* Proxy */}
          <div>
            <label className="label">Proxy</label>
            <select
              value={form.proxy_id}
              onChange={(e) => setForm({ ...form, proxy_id: e.target.value })}
              className="input-field">
              <option value="">No proxy (direct connection)</option>
              {proxies?.map((proxy) => (
                <option key={proxy.id} value={proxy.id}>
                  {proxy.name} · {proxy.protocol.toUpperCase()} · {proxy.host}:{proxy.port}
                </option>
              ))}
            </select>
          </div>

          {/* Remark */}
          <div>
            <label className="label">Remark (optional)</label>
            <textarea
              value={form.remark}
              onChange={(e) => setForm({ ...form, remark: e.target.value })}
              className="input-field"
              rows={2}
              placeholder="Notes about this profile..." />
          </div>

          {/* Error */}
          {mutation.isError && (
            <div className="p-3 rounded-lg text-sm"
              style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
              Failed to save profile. Please try again.
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
              {mutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
