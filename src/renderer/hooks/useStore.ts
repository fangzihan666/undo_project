import { useState, useEffect, useCallback } from 'react'

export interface Todo {
  id: string
  text: string
  completed: boolean
  createdAt: number
  completedAt?: number
  pomodoroCount: number
}

export interface PomodoroSettings {
  workDuration: number
  shortBreak: number
  longBreak: number
}

export interface AppData {
  todos: Todo[]
  pomodoroSettings: PomodoroSettings
}

const defaultData: AppData = {
  todos: [],
  pomodoroSettings: {
    workDuration: 25,
    shortBreak: 5,
    longBreak: 15,
  },
}

export function useStore() {
  const [data, setData] = useState<AppData>(defaultData)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.loadData().then((loadedData) => {
        if (loadedData) {
          setData({
            todos: loadedData.todos || [],
            pomodoroSettings: loadedData.pomodoroSettings || defaultData.pomodoroSettings,
          })
        }
        setLoaded(true)
      })
    } else {
      // Fallback for browser dev
      const saved = localStorage.getItem('undo-todo-data')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          setData({
            todos: parsed.todos || [],
            pomodoroSettings: parsed.pomodoroSettings || defaultData.pomodoroSettings,
          })
        } catch {}
      }
      setLoaded(true)
    }
  }, [])

  const saveData = useCallback(
    (newData: AppData) => {
      setData(newData)
      if (window.electronAPI) {
        window.electronAPI.saveData(newData)
      } else {
        localStorage.setItem('undo-todo-data', JSON.stringify(newData))
      }
    },
    []
  )

  const exportData = useCallback(async () => {
    if (window.electronAPI) {
      return await window.electronAPI.exportData(data)
    }
    // Browser fallback
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'undo-todo-backup.json'
    a.click()
    URL.revokeObjectURL(url)
    return true
  }, [data])

  const importData = useCallback(async () => {
    if (window.electronAPI) {
      const imported = await window.electronAPI.importData()
      if (imported) {
        const newData = {
          todos: imported.todos || [],
          pomodoroSettings: imported.pomodoroSettings || defaultData.pomodoroSettings,
        }
        setData(newData)
        return true
      }
      return false
    }
    // Browser fallback
    return new Promise<boolean>((resolve) => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0]
        if (file) {
          const reader = new FileReader()
          reader.onload = (event) => {
            try {
              const imported = JSON.parse(event.target?.result as string)
              const newData = {
                todos: imported.todos || [],
                pomodoroSettings: imported.pomodoroSettings || defaultData.pomodoroSettings,
              }
              setData(newData)
              resolve(true)
            } catch {
              resolve(false)
            }
          }
          reader.readAsText(file)
        } else {
          resolve(false)
        }
      }
      input.click()
    })
  }, [])

  return {
    data,
    setData: saveData,
    loaded,
    exportData,
    importData,
  }
}
