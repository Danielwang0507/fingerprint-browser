import { app, BrowserWindow, ipcMain, shell, dialog } from 'electron'
import { spawn, ChildProcess } from 'child_process'
import path from 'path'
import fs from 'fs'

// ─── Constants ────────────────────────────────────────────────────────────────
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged
const RENDERER_URL = 'http://localhost:5173'
const BACKEND_PORT = process.env.BACKEND_PORT || '8080'

// ─── Backend Process Management ───────────────────────────────────────────────
let backendProcess: ChildProcess | null = null

function startBackend() {
  // In development, assume backend is started separately
  // In production, launch the bundled Go binary
  if (isDev) {
    console.log('[Main] Development mode: backend should be started separately')
    return
  }

  const backendBin = path.join(
    process.resourcesPath,
    'backend',
    process.platform === 'win32' ? 'server.exe' : 'server'
  )

  if (!fs.existsSync(backendBin)) {
    console.error('[Main] Backend binary not found:', backendBin)
    return
  }

  const dataDir = path.join(app.getPath('userData'), 'data')
  fs.mkdirSync(dataDir, { recursive: true })

  backendProcess = spawn(backendBin, [], {
    env: {
      ...process.env,
      SERVER_PORT: BACKEND_PORT,
      GIN_MODE: 'release',
      DB_DSN: path.join(dataDir, 'fingerprint_browser.db'),
    },
    stdio: 'pipe',
  })

  backendProcess.stdout?.on('data', (data) => {
    console.log('[Backend]', data.toString().trim())
  })

  backendProcess.stderr?.on('data', (data) => {
    console.error('[Backend Error]', data.toString().trim())
  })

  backendProcess.on('exit', (code) => {
    console.log('[Backend] Process exited with code:', code)
    backendProcess = null
  })

  console.log('[Main] Backend process started, PID:', backendProcess.pid)
}

function stopBackend() {
  if (backendProcess) {
    backendProcess.kill()
    backendProcess = null
    console.log('[Main] Backend process stopped')
  }
}

// ─── Window Management ────────────────────────────────────────────────────────
let mainWindow: BrowserWindow | null = null

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    frame: process.platform !== 'darwin',
    backgroundColor: '#0f172a',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  // Load the renderer
  if (isDev) {
    mainWindow.loadURL(RENDERER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Open external links in the system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
}

// ─── Browser Profile Window Management ───────────────────────────────────────
const profileWindows = new Map<string, BrowserWindow>()

function openProfileBrowser(profileId: string, profileName: string, kernelUrl: string) {
  // Check if already open
  if (profileWindows.has(profileId)) {
    const existing = profileWindows.get(profileId)!
    existing.focus()
    return { success: true, message: 'Window already open' }
  }

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: `${profileName} - Fingerprint Browser`,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // Load the browser kernel URL (provided by the Chromium-based kernel)
  // In MVP, we load a placeholder page; in production, connect to the kernel HTTP API
  const targetUrl = kernelUrl || `http://localhost:${BACKEND_PORT}/api/v1/browser/launch/${profileId}`
  win.loadURL(targetUrl).catch(() => {
    // Fallback: show a placeholder page
    win.loadURL('about:blank')
    win.webContents.executeJavaScript(`
      document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;background:#0f172a;color:#94a3b8;"><div style="text-align:center"><h2>Browser Kernel Not Connected</h2><p>Profile: ${profileName}</p><p>Connect your Chromium kernel to enable browser sessions.</p></div></div>'
    `)
  })

  profileWindows.set(profileId, win)

  win.on('closed', () => {
    profileWindows.delete(profileId)
    // Notify renderer that profile window was closed
    mainWindow?.webContents.send('profile:closed', profileId)
  })

  return { success: true, windowId: win.id }
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────────
function setupIpcHandlers() {
  // App info
  ipcMain.handle('app:getVersion', () => app.getVersion())
  ipcMain.handle('app:getPlatform', () => process.platform)
  ipcMain.handle('app:getBackendUrl', () => `http://localhost:${BACKEND_PORT}`)

  // Window controls (for custom titlebar on Windows)
  ipcMain.on('window:minimize', () => mainWindow?.minimize())
  ipcMain.on('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow?.maximize()
    }
  })
  ipcMain.on('window:close', () => mainWindow?.close())

  // Profile browser management
  ipcMain.handle('browser:openProfile', (_event, profileId: string, profileName: string, kernelUrl: string) => {
    return openProfileBrowser(profileId, profileName, kernelUrl)
  })

  ipcMain.handle('browser:closeProfile', (_event, profileId: string) => {
    const win = profileWindows.get(profileId)
    if (win) {
      win.close()
      return { success: true }
    }
    return { success: false, message: 'Window not found' }
  })

  ipcMain.handle('browser:getOpenProfiles', () => {
    return Array.from(profileWindows.keys())
  })

  // File system operations
  ipcMain.handle('fs:selectFile', async (_event, options) => {
    const result = await dialog.showOpenDialog(mainWindow!, options)
    return result
  })

  ipcMain.handle('fs:selectDirectory', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory'],
    })
    return result
  })

  // External links
  ipcMain.on('shell:openExternal', (_event, url: string) => {
    shell.openExternal(url)
  })
}

// ─── App Lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  startBackend()
  setupIpcHandlers()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  stopBackend()
})
