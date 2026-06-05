import { app, BrowserWindow, ipcMain, dialog, IpcMainInvokeEvent } from 'electron'
import path from 'path'
import fs from 'fs'
import os from 'os'

const DATA_DIR = path.join(os.homedir(), '.undo-todo')
const DATA_FILE = path.join(DATA_DIR, 'data.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

function readData(): any {
  ensureDataDir()
  if (!fs.existsSync(DATA_FILE)) {
    return { todos: [], pomodoroSettings: { workDuration: 25, shortBreak: 5, longBreak: 15 } }
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
  } catch {
    return { todos: [], pomodoroSettings: { workDuration: 25, shortBreak: 5, longBreak: 15 } }
  }
}

function writeData(data: any) {
  ensureDataDir()
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8')
}

ipcMain.handle('load-data', () => {
  return readData()
})

ipcMain.handle('save-data', (_event: IpcMainInvokeEvent, data: any) => {
  writeData(data)
  return true
})

ipcMain.handle('export-data', async (_event: IpcMainInvokeEvent, data: any) => {
  const result = await dialog.showSaveDialog({
    defaultPath: 'undo-todo-backup.json',
    filters: [{ name: 'JSON Files', extensions: ['json'] }]
  })
  if (!result.canceled && result.filePath) {
    fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf-8')
    return true
  }
  return false
})

ipcMain.handle('import-data', async () => {
  const result = await dialog.showOpenDialog({
    filters: [{ name: 'JSON Files', extensions: ['json'] }],
    properties: ['openFile']
  })
  if (!result.canceled && result.filePaths.length > 0) {
    try {
      const content = fs.readFileSync(result.filePaths[0], 'utf-8')
      const data = JSON.parse(content)
      writeData(data)
      return data
    } catch {
      return null
    }
  }
  return null
})

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  const isDev = !app.isPackaged
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173/')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
