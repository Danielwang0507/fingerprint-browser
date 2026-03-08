import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from '@/store'
import MainLayout from '@/components/layout/MainLayout'
import LoginPage from '@/pages/auth/LoginPage'
import ProfilesPage from '@/pages/profiles/ProfilesPage'
import FingerprintsPage from '@/pages/fingerprints/FingerprintsPage'
import ProxiesPage from '@/pages/proxies/ProxiesPage'
import TeamPage from '@/pages/team/TeamPage'
import SettingsPage from '@/pages/settings/SettingsPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
})

// ─── Route Guard ──────────────────────────────────────────────────────────────
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (isAuthenticated) return <Navigate to="/profiles" replace />
  return <>{children}</>
}

// ─── Hydration Guard ──────────────────────────────────────────────────────────
// Waits for Zustand persist to rehydrate before rendering routes
// This prevents the flash of login page when user is already authenticated
function HydratedApp() {
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    // Zustand persist rehydrates synchronously in the first render tick
    // We just need to wait one frame to ensure it's done
    const timer = setTimeout(() => setHydrated(true), 50)
    return () => clearTimeout(timer)
  }, [])

  if (!hydrated) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f1117',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            fontSize: 24,
          }}>🌐</div>
          <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }>
          <Route index element={<Navigate to="/profiles" replace />} />
          <Route path="profiles"     element={<ProfilesPage />} />
          <Route path="fingerprints" element={<FingerprintsPage />} />
          <Route path="proxies"      element={<ProxiesPage />} />
          <Route path="team"         element={<TeamPage />} />
          <Route path="settings"     element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HydratedApp />
    </QueryClientProvider>
  )
}
