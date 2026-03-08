import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { teamApi } from '@/api'
import { useAuthStore } from '@/store'
import type { TeamMember, TeamRole } from '@/types'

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
  trash:   'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  mail:    'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  chevron: 'M19 9l-7 7-7-7',
  users:   'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
}

const ROLE_STYLES: Record<string, { bg: string; color: string; border: string }> = {
  owner:  { bg: 'rgba(245,158,11,0.08)', color: '#fbbf24', border: 'rgba(245,158,11,0.2)' },
  admin:  { bg: 'rgba(99,102,241,0.08)', color: 'var(--accent-text)', border: 'rgba(99,102,241,0.2)' },
  member: { bg: 'var(--green-subtle)', color: 'var(--green-text)', border: 'var(--green-border)' },
  viewer: { bg: 'var(--bg-active)', color: 'var(--text-secondary)', border: 'var(--border)' },
}

const ROLE_DESCS: Record<string, string> = {
  owner:  'Full access, billing, team deletion',
  admin:  'Manage members, profiles, settings',
  member: 'Create and manage own profiles',
  viewer: 'View-only access to profiles',
}

function RoleBadge({ role }: { role: string }) {
  const s = ROLE_STYLES[role] || ROLE_STYLES.viewer
  return (
    <span style={{ ...s, fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 5, textTransform: 'capitalize' }}>
      {role}
    </span>
  )
}

function getAvatarColor(name: string) {
  const colors = ['#6366F1', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#EF4444']
  return colors[(name || 'U').charCodeAt(0) % colors.length]
}

function getInitials(name: string) {
  return (name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function InviteModal({ teamId, onClose, onSuccess }: { teamId: string; onClose: () => void; onSuccess: () => void }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<TeamRole>('member')

  const mutation = useMutation({
    mutationFn: () => teamApi.inviteMember(teamId, email, role),
    onSuccess,
  })

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, width: '100%', maxWidth: 440, boxShadow: 'var(--shadow-lg)' }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 20 }}>Invite Team Member</div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate() }}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Email address</label>
            <input className="form-input" type="email" placeholder="colleague@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>Role</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {(['admin', 'member', 'viewer'] as TeamRole[]).map(r => (
                <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, cursor: 'pointer', border: `1px solid ${role === r ? 'var(--accent)' : 'var(--border)'}`, background: role === r ? 'rgba(99,102,241,0.06)' : 'var(--bg-base)', transition: 'var(--transition)' }}>
                  <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} style={{ display: 'none' }} />
                  <div style={{ width: 16, height: 16, borderRadius: '50%', border: `2px solid ${role === r ? 'var(--accent)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {role === r && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)' }} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                      <RoleBadge role={r} />
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{ROLE_DESCS[r]}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {mutation.isError && (
            <div style={{ marginBottom: 16, padding: '10px 12px', borderRadius: 8, background: 'var(--red-subtle)', color: 'var(--red-text)', fontSize: 13 }}>
              {(mutation.error as any)?.response?.data?.message || 'Failed to invite member'}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn btn-primary btn-sm">
              {mutation.isPending ? <div className="spinner" style={{ width: 13, height: 13, borderWidth: 2 }} /> : <Icon d={I.mail} size={13} />}
              {mutation.isPending ? 'Sending...' : 'Send Invite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function TeamPage() {
  const { currentTeam, user } = useAuthStore()
  const queryClient = useQueryClient()
  const teamId = currentTeam?.id || ''
  const [showInvite, setShowInvite] = useState(false)
  const [roleMenuId, setRoleMenuId] = useState<string | null>(null)

  const { data: team, isLoading } = useQuery({
    queryKey: ['team', teamId],
    queryFn: () => teamApi.getTeam(teamId),
    enabled: !!teamId,
  })

  const isOwner = currentTeam?.role === 'owner' || (team as any)?.owner_id === user?.id

  const roleChangeMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      teamApi.updateMemberRole(teamId, userId, role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['team', teamId] }),
  })

  const removeMutation = useMutation({
    mutationFn: (userId: string) => teamApi.removeMember(teamId, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['team', teamId] }),
  })

  const members: TeamMember[] = (team as any)?.members || []

  return (
    <div style={{ padding: '24px', minHeight: '100%', maxWidth: 800 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
            Team Management
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 4 }}>
            {currentTeam?.name} · {members.length} members
          </p>
        </div>
        {isOwner && (
          <button onClick={() => setShowInvite(true)} className="btn btn-primary btn-sm">
            <Icon d={I.plus} size={13} /> Invite Member
          </button>
        )}
      </div>

      {/* Team info */}
      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>
            🏢
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{currentTeam?.name}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <RoleBadge role={currentTeam?.role || 'member'} />
              <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Your role</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            {[
              { label: 'Members', value: members.length },
              { label: 'Admins', value: members.filter(m => m.role === 'admin' || m.role === 'owner').length },
            ].map(stat => (
              <div key={stat.label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>{stat.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Members list */}
      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon d={I.users} size={14} />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Members</span>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 100 }}>
            <div className="spinner" />
          </div>
        ) : members.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
            No members yet. Invite someone to get started.
          </div>
        ) : (
          members.map((member, idx) => {
            const isSelf = member.user_id === user?.id
            const isTargetOwner = member.role === 'owner'
            const displayName = member.user?.username || member.user?.email || 'Unknown'

            return (
              <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: idx < members.length - 1 ? '1px solid var(--border)' : 'none', transition: 'background 0.1s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
              >
                <div style={{ width: 34, height: 34, borderRadius: 10, background: getAvatarColor(displayName), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                  {getInitials(displayName)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
                    {displayName}
                    {isSelf && <span style={{ fontSize: 11, color: 'var(--text-tertiary)', marginLeft: 6 }}>(you)</span>}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 1 }}>{member.user?.email}</div>
                </div>

                {/* Role badge / dropdown */}
                {isOwner && !isTargetOwner && !isSelf ? (
                  <div style={{ position: 'relative' }}>
                    <button onClick={() => setRoleMenuId(roleMenuId === member.id ? null : member.id)}
                      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 8px', borderRadius: 7, background: 'var(--bg-active)', border: '1px solid var(--border)', cursor: 'pointer', fontSize: 11, color: 'var(--text-secondary)' }}>
                      <RoleBadge role={member.role} />
                      <Icon d={I.chevron} size={10} />
                    </button>
                    {roleMenuId === member.id && (
                      <>
                        <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setRoleMenuId(null)} />
                        <div style={{ position: 'absolute', right: 0, top: 32, zIndex: 20, width: 160, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 10, boxShadow: 'var(--shadow-lg)', overflow: 'hidden', padding: '4px 0' }}>
                          {(['admin', 'member', 'viewer'] as TeamRole[]).map(r => (
                            <button key={r} onClick={() => { roleChangeMutation.mutate({ userId: member.user_id, role: r }); setRoleMenuId(null) }}
                              style={{ width: '100%', textAlign: 'left', padding: '8px 12px', fontSize: 12, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 2 }}
                              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'}
                              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                            >
                              <RoleBadge role={r} />
                              <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>{ROLE_DESCS[r]}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <RoleBadge role={member.role} />
                )}

                {isOwner && !isTargetOwner && !isSelf && (
                  <button onClick={() => { if (confirm(`Remove ${displayName} from team?`)) removeMutation.mutate(member.user_id) }}
                    style={{ width: 28, height: 28, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--red-subtle)'; (e.currentTarget as HTMLElement).style.color = 'var(--red-text)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-tertiary)' }}
                  ><Icon d={I.trash} size={13} /></button>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Role legend */}
      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 18px' }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>Role Permissions</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
          {(['owner', 'admin', 'member', 'viewer'] as TeamRole[]).map(role => (
            <div key={role} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <RoleBadge role={role} />
              <span style={{ fontSize: 11, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>{ROLE_DESCS[role]}</span>
            </div>
          ))}
        </div>
      </div>

      {showInvite && (
        <InviteModal
          teamId={teamId}
          onClose={() => setShowInvite(false)}
          onSuccess={() => { setShowInvite(false); queryClient.invalidateQueries({ queryKey: ['team', teamId] }) }}
        />
      )}
    </div>
  )
}
