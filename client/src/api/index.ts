import { get, post, put, patch, del } from './client'
import type { User, Team, TeamMember, Profile, Fingerprint, Proxy, PageData, PaginationParams } from '@/types'

// ─── Auth API ─────────────────────────────────────────────────────────────────
export interface LoginResponse {
  token: string
  user: User
  teams: Array<Team & { role: string }>
}

export interface RegisterResponse {
  token: string
  user: User
  team: Team
}

export const authApi = {
  login: (email: string, password: string) =>
    post<LoginResponse>('/api/v1/auth/login', { email, password }),

  register: (email: string, username: string, password: string) =>
    post<RegisterResponse>('/api/v1/auth/register', { email, username, password }),

  getMe: () => get<User>('/api/v1/auth/me'),
}

// ─── Team API ─────────────────────────────────────────────────────────────────
export const teamApi = {
  listMyTeams: () => get<Team[]>('/api/v1/teams'),

  createTeam: (name: string, description?: string) =>
    post<Team>('/api/v1/teams', { name, description }),

  getTeam: (teamId: string) =>
    get<Team & { members: TeamMember[] }>(`/api/v1/teams/${teamId}`),

  inviteMember: (teamId: string, email: string, role: string) =>
    post(`/api/v1/teams/${teamId}/members`, { email, role }),

  updateMemberRole: (teamId: string, userId: string, role: string) =>
    put(`/api/v1/teams/${teamId}/members/${userId}`, { role }),

  removeMember: (teamId: string, userId: string) =>
    del(`/api/v1/teams/${teamId}/members/${userId}`),
}

// ─── Profile API ──────────────────────────────────────────────────────────────
export const profileApi = {
  list: (teamId: string, params?: PaginationParams) =>
    get<PageData<Profile>>(`/api/v1/teams/${teamId}/profiles`, { params }),

  create: (teamId: string, data: Partial<Profile>) =>
    post<Profile>(`/api/v1/teams/${teamId}/profiles`, data),

  get: (teamId: string, id: string) =>
    get<Profile>(`/api/v1/teams/${teamId}/profiles/${id}`),

  update: (teamId: string, id: string, data: Partial<Profile>) =>
    put<Profile>(`/api/v1/teams/${teamId}/profiles/${id}`, data),

  delete: (teamId: string, id: string) =>
    del(`/api/v1/teams/${teamId}/profiles/${id}`),

  batchDelete: (teamId: string, ids: string[]) =>
    post(`/api/v1/teams/${teamId}/profiles/batch-delete`, { ids }),

  updateStatus: (teamId: string, id: string, status: string) =>
    patch(`/api/v1/teams/${teamId}/profiles/${id}/status`, { status }),
}

// ─── Fingerprint API ──────────────────────────────────────────────────────────
export const fingerprintApi = {
  list: (teamId: string) =>
    get<Fingerprint[]>(`/api/v1/teams/${teamId}/fingerprints`),

  create: (teamId: string, data: Partial<Fingerprint>) =>
    post<Fingerprint>(`/api/v1/teams/${teamId}/fingerprints`, data),

  get: (teamId: string, id: string) =>
    get<Fingerprint>(`/api/v1/teams/${teamId}/fingerprints/${id}`),

  update: (teamId: string, id: string, data: Partial<Fingerprint>) =>
    put<Fingerprint>(`/api/v1/teams/${teamId}/fingerprints/${id}`, data),

  delete: (teamId: string, id: string) =>
    del(`/api/v1/teams/${teamId}/fingerprints/${id}`),

  generateRandom: () =>
    post<Partial<Fingerprint>>('/api/v1/fingerprints/generate-random'),
}

// ─── Proxy API ────────────────────────────────────────────────────────────────
export interface ProxyCheckResult {
  is_valid: boolean
  ip: string
  latency: number
}

export const proxyApi = {
  list: (teamId: string) =>
    get<Proxy[]>(`/api/v1/teams/${teamId}/proxies`),

  create: (teamId: string, data: Partial<Proxy>) =>
    post<Proxy>(`/api/v1/teams/${teamId}/proxies`, data),

  update: (teamId: string, id: string, data: Partial<Proxy>) =>
    put<Proxy>(`/api/v1/teams/${teamId}/proxies/${id}`, data),

  delete: (teamId: string, id: string) =>
    del(`/api/v1/teams/${teamId}/proxies/${id}`),

  check: (teamId: string, id: string) =>
    post<ProxyCheckResult>(`/api/v1/teams/${teamId}/proxies/${id}/check`),

  checkDirect: (data: Partial<Proxy>) =>
    post<ProxyCheckResult>('/api/v1/proxies/check', data),
}
