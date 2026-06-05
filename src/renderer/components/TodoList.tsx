import React, { useState, useRef } from 'react'
import {
  Plus,
  Trash2,
  Check,
  Undo2,
  Redo2,
  RotateCcw,
  Download,
  Upload,
  CheckCircle2,
  Circle,
  Clock,
  Play,
} from 'lucide-react'
import { Todo, AppData, PomodoroSettings } from '../hooks/useStore'

interface TodoListProps {
  data: AppData
  setData: (data: AppData | ((prev: AppData) => AppData)) => void
  onStartPomodoro: (todoId: string) => void
}

export default function TodoList({ data, setData, onStartPomodoro }: TodoListProps) {
  const [newTodo, setNewTodo] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const addTodo = () => {
    if (newTodo.trim() === '') return
    const todo: Todo = {
      id: Date.now().toString(),
      text: newTodo.trim(),
      completed: false,
      createdAt: Date.now(),
      pomodoroCount: 0,
    }
    setData((prev) => ({
      ...prev,
      todos: [todo, ...prev.todos],
    }))
    setNewTodo('')
    inputRef.current?.focus()
  }

  const toggleTodo = (id: string) => {
    setData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) =>
        t.id === id
          ? { ...t, completed: !t.completed, completedAt: !t.completed ? Date.now() : undefined }
          : t
      ),
    }))
  }

  const deleteTodo = (id: string) => {
    setData((prev) => ({
      ...prev,
      todos: prev.todos.filter((t) => t.id !== id),
    }))
  }

  const startEdit = (todo: Todo) => {
    setEditingId(todo.id)
    setEditText(todo.text)
  }

  const saveEdit = () => {
    if (editingId && editText.trim() !== '') {
      setData((prev) => ({
        ...prev,
        todos: prev.todos.map((t) =>
          t.id === editingId ? { ...t, text: editText.trim() } : t
        ),
      }))
    }
    setEditingId(null)
    setEditText('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      addTodo()
    }
  }

  const activeTodos = data.todos.filter((t) => !t.completed)
  const completedTodos = data.todos.filter((t) => t.completed)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">待办事项</h2>
          <p className="text-sm text-gray-500 mt-1">
            {activeTodos.length} 个待办，{completedTodos.length} 个已完成
          </p>
        </div>
      </div>

      {/* Add Todo */}
      <div className="flex gap-2 mb-6">
        <input
          ref={inputRef}
          type="text"
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="添加新任务..."
          className="input-field flex-1"
        />
        <button onClick={addTodo} className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          <span>添加</span>
        </button>
      </div>

      {/* Active Todos */}
      <div className="flex-1 overflow-y-auto space-y-2 mb-4">
        {activeTodos.length === 0 && completedTodos.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <CheckCircle2 size={48} className="mx-auto mb-4 opacity-50" />
            <p>还没有任务，添加一个开始吧！</p>
          </div>
        )}

        {activeTodos.map((todo) => (
          <div
            key={todo.id}
            className="group flex items-center gap-3 p-4 bg-white rounded-xl border border-gray-200
                       hover:shadow-md transition-all duration-200"
          >
            <button
              onClick={() => toggleTodo(todo.id)}
              className="flex-shrink-0 text-gray-400 hover:text-primary-600 transition-colors"
            >
              <Circle size={22} />
            </button>

            {editingId === todo.id ? (
              <input
                type="text"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onBlur={saveEdit}
                onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                className="input-field flex-1"
                autoFocus
              />
            ) : (
              <span
                onDoubleClick={() => startEdit(todo)}
                className="flex-1 text-gray-700 cursor-pointer select-none"
                title="双击编辑"
              >
                {todo.text}
              </span>
            )}

            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              {todo.pomodoroCount > 0 && (
                <span className="flex items-center gap-1 text-xs text-orange-500 bg-orange-50 px-2 py-1 rounded-full">
                  <Clock size={12} />
                  {todo.pomodoroCount}
                </span>
              )}
              <button
                onClick={() => onStartPomodoro(todo.id)}
                className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                title="开始番茄钟"
              >
                <Play size={16} />
              </button>
              <button
                onClick={() => startEdit(todo)}
                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="编辑"
              >
                <Check size={16} />
              </button>
              <button
                onClick={() => deleteTodo(todo.id)}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="删除"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Completed Todos */}
      {completedTodos.length > 0 && (
        <div className="border-t border-gray-200 pt-4">
          <h3 className="text-sm font-semibold text-gray-500 mb-3 flex items-center gap-2">
            <Check size={16} />
            已完成 ({completedTodos.length})
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {completedTodos.map((todo) => (
              <div
                key={todo.id}
                className="group flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100
                           opacity-60 hover:opacity-100 transition-opacity"
              >
                <button
                  onClick={() => toggleTodo(todo.id)}
                  className="flex-shrink-0 text-primary-600"
                >
                  <CheckCircle2 size={20} />
                </button>
                <span className="flex-1 text-gray-500 line-through text-sm">{todo.text}</span>
                {todo.pomodoroCount > 0 && (
                  <span className="flex items-center gap-1 text-xs text-orange-400">
                    <Clock size={12} />
                    {todo.pomodoroCount}
                  </span>
                )}
                <button
                  onClick={() => deleteTodo(todo.id)}
                  className="p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
