// ─── API Response Types ───────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data?: T
}

export interface PageData<T> {
  total: number
  page: number
  page_size: number
  list: T[]
}

// ─── User & Auth Types ────────────────────────────────────────────────────────
export interface User {
  id: string
  email: string
  username: string
  avatar?: string
}

export interface Team {
  id: string
  name: string
  description?: string
  owner_id: string
  role?: string // current user's role in this team
}

export interface TeamMember {
  id: string
  team_id: string
  user_id: string
  role: 'owner' | 'admin' | 'member' | 'viewer'
  status: number
  user?: User
}

export type TeamRole = 'owner' | 'admin' | 'member' | 'viewer'

// ─── Fingerprint Types ────────────────────────────────────────────────────────
export interface Fingerprint {
  id: string
  team_id: string
  name: string
  device_type: 'desktop' | 'mobile'

  // Basic
  os: string
  os_version: string
  browser_type: string
  browser_version: string
  user_agent?: string

  // Screen
  screen_width: number
  screen_height: number
  color_depth: number
  pixel_ratio: number

  // Locale
  language: string
  languages?: string
  timezone: string

  // Hardware
  cpu_cores: number
  memory_gb: number
  platform?: string

  // Advanced
  canvas_mode: 'noise' | 'block' | 'real'
  webgl_mode: 'noise' | 'block' | 'real'
  audio_mode: 'noise' | 'block' | 'real'
  webrtc_mode: 'disable' | 'real' | 'replace'
  webrtc_local_ip?: string

  // Geolocation
  geo_mode: 'auto' | 'custom' | 'block'
  latitude?: number
  longitude?: number
  accuracy?: number

  // Other
  font_mode: 'default' | 'custom' | 'block'
  media_devices_mode: 'fake' | 'real' | 'block'

  created_at: string
  updated_at: string
}

// ─── Proxy Types ──────────────────────────────────────────────────────────────
export interface Proxy {
  id: string
  team_id: string
  name: string
  protocol: 'http' | 'https' | 'socks5' | 'ssh'
  host: string
  port: number
  username?: string
  password?: string

  // Status
  country?: string
  city?: string
  ip?: string
  last_check?: string
  is_valid?: boolean

  created_at: string
  updated_at: string
}

// ─── Profile (Browser Session) Types ─────────────────────────────────────────
export type ProfileStatus = 'idle' | 'running' | 'error'

export const PLATFORM_OPTIONS = [
  { value: 'amazon', label: 'Amazon', icon: '🛒' },
  { value: 'ebay', label: 'eBay', icon: '🏷️' },
  { value: 'etsy', label: 'Etsy', icon: '🧶' },
  { value: 'facebook', label: 'Facebook', icon: '📘' },
  { value: 'google', label: 'Google', icon: '🔍' },
  { value: 'instagram', label: 'Instagram', icon: '📸' },
  { value: 'linkedin', label: 'LinkedIn', icon: '💼' },
  { value: 'shopify', label: 'Shopify', icon: '🏪' },
  { value: 'tiktok', label: 'TikTok', icon: '🎵' },
  { value: 'twitter', label: 'Twitter/X', icon: '🐦' },
  { value: 'youtube', label: 'YouTube', icon: '▶️' },
  { value: 'other', label: 'Other', icon: '🌐' },
] as const

export type Platform = typeof PLATFORM_OPTIONS[number]['value']

export interface Profile {
  id: string
  team_id: string
  creator_id: string
  name: string
  description?: string
  platform?: Platform
  tags?: string // JSON array string
  group_name?: string
  sort_order: number
  fingerprint_id?: string
  proxy_id?: string
  status: ProfileStatus
  last_open_at?: string
  remark?: string
  fingerprint?: Fingerprint
  proxy?: Proxy
  creator?: User
  created_at: string
  updated_at: string
}

// ─── UI State Types ───────────────────────────────────────────────────────────
export interface PaginationParams {
  page: number
  page_size: number
  search?: string
  platform?: string
  group?: string
}
