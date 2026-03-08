import { contextBridge, ipcRenderer } from 'electron'

// ─── Type Definitions ─────────────────────────────────────────────────────────
export interface ElectronAPI {
  // App info
  getVersion: () => Promise<string>
  getPlatform: () => Promise<string>
  getBackendUrl: () => Promise<string>

  // Window controls
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void

  // Browser profile management
  openProfile: (profileId: string, profileName: string, kernelUrl?: string) => Promise<{ success: boolean; message?: string }>
  closeProfile: (profileId: string) => Promise<{ success: boolean; message?: string }>
  getOpenProfiles: () => Promise<string[]>

  // Event listeners
  onProfileClosed: (callback: (profileId: string) => void) => () => void

  // File system
  selectFile: (options?: Electron.OpenDialogOptions) => Promise<Electron.OpenDialogReturnValue>
  selectDirectory: () => Promise<Electron.OpenDialogReturnValue>

  // Shell
  openExternal: (url: string) => void
}

// ─── Expose API to Renderer ───────────────────────────────────────────────────
contextBridge.exposeInMainWorld('electronAPI', {
  // App info
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  getPlatform: () => ipcRenderer.invoke('app:getPlatform'),
  getBackendUrl: () => ipcRenderer.invoke('app:getBackendUrl'),

  // Window controls
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),

  // Browser profile management
  openProfile: (profileId: string, profileName: string, kernelUrl?: string) =>
    ipcRenderer.invoke('browser:openProfile', profileId, profileName, kernelUrl || ''),
  closeProfile: (profileId: string) =>
    ipcRenderer.invoke('browser:closeProfile', profileId),
  getOpenProfiles: () => ipcRenderer.invoke('browser:getOpenProfiles'),

  // Event listeners - returns cleanup function
  onProfileClosed: (callback: (profileId: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, profileId: string) => callback(profileId)
    ipcRenderer.on('profile:closed', handler)
    return () => ipcRenderer.removeListener('profile:closed', handler)
  },

  // File system
  selectFile: (options?: Electron.OpenDialogOptions) =>
    ipcRenderer.invoke('fs:selectFile', options),
  selectDirectory: () => ipcRenderer.invoke('fs:selectDirectory'),

  // Shell
  openExternal: (url: string) => ipcRenderer.send('shell:openExternal', url),
} as ElectronAPI)
