import axios from 'axios'
import type { AxiosInstance, AxiosRequestConfig } from 'axios'
import type { ApiResponse } from '@/types'

// ─── Base URL Resolution ──────────────────────────────────────────────────────
// In Electron production: use IPC to get backend URL
// In development: use Vite proxy
const getBaseURL = (): string => {
  if (typeof window !== 'undefined' && (window as any).electronAPI) {
    // Will be updated dynamically after Electron IPC resolves
    return 'http://localhost:8080'
  }
  // In browser/dev mode: use empty base, full paths like /api/v1/... go through Vite proxy
  return ''
}

// ─── Axios Instance ───────────────────────────────────────────────────────────
const apiClient: AxiosInstance = axios.create({
  baseURL: getBaseURL(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ─── Request Interceptor ──────────────────────────────────────────────────────
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    // Attach current team ID if available
    const teamId = localStorage.getItem('current_team_id')
    if (teamId) {
      config.headers['X-Team-ID'] = teamId
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ─── Response Interceptor ─────────────────────────────────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - clear auth and redirect to login
      localStorage.removeItem('auth_token')
      localStorage.removeItem('current_team_id')
      window.location.hash = '#/login'
    }
    return Promise.reject(error)
  }
)

// ─── Helper Functions ─────────────────────────────────────────────────────────
export async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await apiClient.get<ApiResponse<T>>(url, config)
  return res.data.data as T
}

export async function post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await apiClient.post<ApiResponse<T>>(url, data, config)
  return res.data.data as T
}

export async function put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await apiClient.put<ApiResponse<T>>(url, data, config)
  return res.data.data as T
}

export async function patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await apiClient.patch<ApiResponse<T>>(url, data, config)
  return res.data.data as T
}

export async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await apiClient.delete<ApiResponse<T>>(url, config)
  return res.data.data as T
}

export default apiClient
