import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  loadData: () => ipcRenderer.invoke('load-data'),
  saveData: (data: any) => ipcRenderer.invoke('save-data', data),
  exportData: (data: any) => ipcRenderer.invoke('export-data', data),
  importData: () => ipcRenderer.invoke('import-data'),
})

declare global {
  interface Window {
    electronAPI: {
      loadData: () => Promise<any>
      saveData: (data: any) => Promise<boolean>
      exportData: (data: any) => Promise<boolean>
      importData: () => Promise<any | null>
    }
  }
}
