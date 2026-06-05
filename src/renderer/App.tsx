import React, { useState } from 'react'
import {
  Undo2,
  Redo2,
  RotateCcw,
  Download,
  Upload,
  ListTodo,
  Timer,
} from 'lucide-react'
import { useUndo } from './hooks/useUndo'
import { useStore, AppData } from './hooks/useStore'
import TodoList from './components/TodoList'
import Pomodoro from './components/Pomodoro'

export default function App() {
  const { data, setData, loaded, exportData, importData } = useStore()
  const [activeTab, setActiveTab] = useState<'todos' | 'pomodoro'>('todos')
  const [activeTodoId, setActiveTodoId] = useState<string | null>(null)
  const [notification, setNotification] = useState<string | null>(null)

  // Use undo hook for the entire app state
  const {
    state: undoableState,
    set: setUndoableState,
    undo,
    redo,
    canUndo,
    canRedo,
    reset,
  } = useUndo<AppData>(data)

  // Sync loaded data into undo state
  React.useEffect(() => {
    if (loaded) {
      reset(data)
    }
  }, [loaded])

  // Show notification helper
  const showNotification = (message: string) => {
    setNotification(message)
    setTimeout(() => setNotification(null), 2000)
  }

  // Wrapper to set data with undo support and persistence
  const handleSetData = (
    updater: AppData | ((prev: AppData) => AppData)
  ) => {
    setUndoableState((prev) => {
      const newState = typeof updater === 'function' ? updater(prev) : updater
      setData(newState)
      return newState
    })
  }

  const handleUndo = () => {
    undo()
    // Need to sync back to store - we'll use the undoable state
    showNotification('已撤销')
  }

  const handleRedo = () => {
    redo()
    showNotification('已重做')
  }

  // Sync undo state changes back to store
  React.useEffect(() => {
    setData(undoableState)
  }, [undoableState])

  const handleExport = async () => {
    const success = await exportData()
    if (success) {
      showNotification('数据已导出')
    }
  }

  const handleImport = async () => {
    const success = await importData()
    if (success) {
      showNotification('数据已导入')
      // Reload after import
      setTimeout(() => window.location.reload(), 500)
    }
  }

  const handleStartPomodoro = (todoId: string) => {
    setActiveTodoId(todoId)
    setActiveTab('pomodoro')
  }

  if (!loaded) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Title Bar */}
      <div className="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-4 drag-region">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-primary-600 rounded-md flex items-center justify-center">
            <ListTodo size={16} className="text-white" />
          </div>
          <span className="font-semibold text-gray-800">Undo Todo</span>
        </div>
        <div className="flex items-center gap-1 no-drag">
          <button
            onClick={handleUndo}
            disabled={!canUndo}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="撤销 (Ctrl+Z)"
          >
            <Undo2 size={18} />
          </button>
          <button
            onClick={handleRedo}
            disabled={!canRedo}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="重做 (Ctrl+Y)"
          >
            <Redo2 size={18} />
          </button>
          <div className="w-px h-5 bg-gray-300 mx-1" />
          <button
            onClick={handleExport}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            title="导出数据"
          >
            <Download size={18} />
          </button>
          <button
            onClick={handleImport}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            title="导入数据"
          >
            <Upload size={18} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4 gap-2">
          <button
            onClick={() => setActiveTab('todos')}
            className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
              activeTab === 'todos'
                ? 'bg-primary-100 text-primary-600'
                : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
            }`}
            title="待办事项"
          >
            <ListTodo size={24} />
          </button>
          <button
            onClick={() => setActiveTab('pomodoro')}
            className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
              activeTab === 'pomodoro'
                ? 'bg-primary-100 text-primary-600'
                : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
            }`}
            title="番茄钟"
          >
            <Timer size={24} />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-hidden">
          <div className="h-full max-w-4xl mx-auto">
            {activeTab === 'todos' ? (
              <TodoList
                data={undoableState}
                setData={handleSetData}
                onStartPomodoro={handleStartPomodoro}
              />
            ) : (
              <Pomodoro
                data={undoableState}
                setData={handleSetData}
                activeTodoId={activeTodoId}
              />
            )}
          </div>
        </div>
      </div>

      {/* Keyboard Shortcuts */}
      <KeyboardShortcuts onUndo={handleUndo} onRedo={handleRedo} />

      {/* Notification */}
      {notification && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-6 py-3 rounded-xl shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-300 z-50">
          {notification}
        </div>
      )}
    </div>
  )
}

function KeyboardShortcuts({
  onUndo,
  onRedo,
}: {
  onUndo: () => void
  onRedo: () => void
}) {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        onUndo()
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault()
        onRedo()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onUndo, onRedo])

  return null
}
