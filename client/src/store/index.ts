import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, Team } from '@/types'

// ─── Auth Store ───────────────────────────────────────────────────────────────
interface AuthState {
  token: string | null
  user: User | null
  teams: Team[]
  currentTeam: Team | null
  isAuthenticated: boolean
  theme: 'light' | 'dark' | 'system'

  setAuth: (token: string, user: User, teams: Team[]) => void
  setCurrentTeam: (team: Team) => void
  updateTeams: (teams: Team[]) => void
  logout: () => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
}

function applyTheme(theme: 'light' | 'dark' | 'system') {
  const root = document.documentElement
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  root.setAttribute('data-theme', isDark ? 'dark' : 'light')
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      teams: [],
      currentTeam: null,
      isAuthenticated: false,
      theme: 'system',

      setAuth: (token, user, teams) => {
        localStorage.setItem('auth_token', token)
        const currentTeam = teams[0] || null
        if (currentTeam) {
          localStorage.setItem('current_team_id', currentTeam.id)
        }
        set({ token, user, teams, currentTeam, isAuthenticated: true })
      },

      setCurrentTeam: (team) => {
        localStorage.setItem('current_team_id', team.id)
        set({ currentTeam: team })
      },

      updateTeams: (teams) => set({ teams }),

      logout: () => {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('current_team_id')
        set({ token: null, user: null, teams: [], currentTeam: null, isAuthenticated: false })
      },

      setTheme: (theme) => {
        applyTheme(theme)
        set({ theme })
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        teams: state.teams,
        currentTeam: state.currentTeam,
        isAuthenticated: state.isAuthenticated,
        theme: state.theme,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme || 'system')
      },
    }
  )
)

// ─── UI Store ─────────────────────────────────────────────────────────────────
interface UIState {
  sidebarCollapsed: boolean
  openProfileIds: Set<string>

  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  addOpenProfile: (profileId: string) => void
  removeOpenProfile: (profileId: string) => void
  isProfileOpen: (profileId: string) => boolean
}

export const useUIStore = create<UIState>((set, get) => ({
  sidebarCollapsed: false,
  openProfileIds: new Set(),

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  addOpenProfile: (profileId) =>
    set((s) => ({ openProfileIds: new Set([...s.openProfileIds, profileId]) })),

  removeOpenProfile: (profileId) =>
    set((s) => {
      const next = new Set(s.openProfileIds)
      next.delete(profileId)
      return { openProfileIds: next }
    }),

  isProfileOpen: (profileId) => get().openProfileIds.has(profileId),
}))
