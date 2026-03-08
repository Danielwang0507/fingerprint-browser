import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { X, Loader2, RefreshCw, CheckCircle, XCircle } from 'lucide-react'
import { proxyApi } from '@/api'
import type { ProxyCheckResult } from '@/api'
import type { Proxy } from '@/types'

interface Props {
  teamId: string
  proxy: Proxy | null
  onClose: () => void
  onSuccess: () => void
}

export default function ProxyFormModal({ teamId, proxy, onClose, onSuccess }: Props) {
  const isEdit = !!proxy
  const [form, setForm] = useState({
    name: proxy?.name || '',
    protocol: proxy?.protocol || 'socks5',
    host: proxy?.host || '',
    port: proxy?.port || 1080,
    username: proxy?.username || '',
    password: proxy?.password || '',
  })
  const [checkResult, setCheckResult] = useState<ProxyCheckResult | null>(null)
  const [checking, setChecking] = useState(false)

  const set = (key: string, value: any) => setForm((f) => ({ ...f, [key]: value }))

  const mutation = useMutation({
    mutationFn: () =>
      isEdit
        ? proxyApi.update(teamId, proxy!.id, form)
        : proxyApi.create(teamId, form),
    onSuccess,
  })

  const handleCheck = async () => {
    setChecking(true)
    setCheckResult(null)
    try {
      const result = await proxyApi.checkDirect(form)
      setCheckResult(result)
    } catch {
      setCheckResult({ is_valid: false, ip: '', latency: 0 })
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="card w-full max-w-md animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between p-5" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {isEdit ? 'Edit Proxy' : 'Add Proxy'}
          </h2>
          <button onClick={onClose}
            style={{ color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate() }} className="p-5 space-y-4">
          <div>
            <label className="label">Proxy Name <span style={{ color: 'var(--color-error)' }}>*</span></label>
            <input value={form.name} onChange={(e) => set('name', e.target.value)}
              className="input-field" placeholder="e.g., US Residential 1" required />
          </div>

          <div>
            <label className="label">Protocol</label>
            <div className="flex gap-2">
              {(['http', 'https', 'socks5', 'ssh'] as const).map((p) => (
                <button key={p} type="button" onClick={() => set('protocol', p)}
                  className="flex-1 py-2 rounded text-xs font-medium transition-all uppercase"
                  style={{
                    background: form.protocol === p ? 'rgba(59,130,246,0.15)' : 'var(--color-bg-base)',
                    border: `1px solid ${form.protocol === p ? '#3b82f6' : 'var(--color-border)'}`,
                    color: form.protocol === p ? '#60a5fa' : 'var(--color-text-muted)',
                  }}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="label">Host / IP</label>
              <input value={form.host} onChange={(e) => set('host', e.target.value)}
                className="input-field" placeholder="proxy.example.com" required />
            </div>
            <div>
              <label className="label">Port</label>
              <input type="number" value={form.port} onChange={(e) => set('port', Number(e.target.value))}
                className="input-field" placeholder="1080" min={1} max={65535} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Username (optional)</label>
              <input value={form.username} onChange={(e) => set('username', e.target.value)}
                className="input-field" placeholder="username" autoComplete="off" />
            </div>
            <div>
              <label className="label">Password (optional)</label>
              <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)}
                className="input-field" placeholder="••••••••" autoComplete="off" />
            </div>
          </div>

          {/* Connectivity Test */}
          <div className="p-3 rounded-lg" style={{ background: 'var(--color-bg-base)', border: '1px solid var(--color-border)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                Connectivity Test
              </span>
              <button type="button" onClick={handleCheck} disabled={checking || !form.host}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded transition-colors"
                style={{
                  background: 'var(--color-bg-elevated)',
                  border: '1px solid var(--color-border-light)',
                  color: 'var(--color-text-secondary)',
                  cursor: checking || !form.host ? 'not-allowed' : 'pointer',
                  opacity: !form.host ? 0.5 : 1,
                }}>
                <RefreshCw size={11} className={checking ? 'animate-spin' : ''} />
                {checking ? 'Testing...' : 'Test Connection'}
              </button>
            </div>
            {checkResult && (
              <div className="mt-2 flex items-center gap-2">
                {checkResult.is_valid
                  ? <CheckCircle size={14} style={{ color: '#4ade80' }} />
                  : <XCircle size={14} style={{ color: '#f87171' }} />}
                <span className="text-xs" style={{ color: checkResult.is_valid ? '#4ade80' : '#f87171' }}>
                  {checkResult.is_valid
                    ? `Connected · IP: ${checkResult.ip} · ${checkResult.latency}ms`
                    : 'Connection failed'}
                </span>
              </div>
            )}
          </div>

          {mutation.isError && (
            <div className="p-3 rounded-lg text-sm"
              style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
              Failed to save proxy. Please try again.
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
              {mutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Proxy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
