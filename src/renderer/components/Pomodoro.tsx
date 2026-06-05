import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Settings,
  Volume2,
  VolumeX,
  Timer,
} from 'lucide-react'
import { AppData, PomodoroSettings } from '../hooks/useStore'

type TimerMode = 'work' | 'shortBreak' | 'longBreak'

interface PomodoroProps {
  data: AppData
  setData: (data: AppData | ((prev: AppData) => AppData)) => void
  activeTodoId: string | null
}

export default function Pomodoro({ data, setData, activeTodoId }: PomodoroProps) {
  const [mode, setMode] = useState<TimerMode>('work')
  const [timeLeft, setTimeLeft] = useState(data.pomodoroSettings.workDuration * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [completedSessions, setCompletedSessions] = useState(0)
  const [showSettings, setShowSettings] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const settings = data.pomodoroSettings

  const getDuration = useCallback(
    (m: TimerMode) => {
      switch (m) {
        case 'work':
          return settings.workDuration * 60
        case 'shortBreak':
          return settings.shortBreak * 60
        case 'longBreak':
          return settings.longBreak * 60
      }
    },
    [settings]
  )

  const getModeLabel = (m: TimerMode) => {
    switch (m) {
      case 'work':
        return '专注时间'
      case 'shortBreak':
        return '短休息'
      case 'longBreak':
        return '长休息'
    }
  }

  const getModeColor = (m: TimerMode) => {
    switch (m) {
      case 'work':
        return 'text-red-500 stroke-red-500'
      case 'shortBreak':
        return 'text-green-500 stroke-green-500'
      case 'longBreak':
        return 'text-blue-500 stroke-blue-500'
    }
  }

  const getModeBg = (m: TimerMode) => {
    switch (m) {
      case 'work':
        return 'bg-red-50 border-red-200'
      case 'shortBreak':
        return 'bg-green-50 border-green-200'
      case 'longBreak':
        return 'bg-blue-50 border-blue-200'
    }
  }

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1)
      }, 1000)
    } else if (timeLeft === 0) {
      handleComplete()
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isRunning, timeLeft])

  const playSound = useCallback(() => {
    if (!soundEnabled) return
    // Simple beep using Web Audio API
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.5)
    } catch {}
  }, [soundEnabled])

  const handleComplete = useCallback(() => {
    setIsRunning(false)
    playSound()

    if (mode === 'work') {
      const newCompleted = completedSessions + 1
      setCompletedSessions(newCompleted)

      // Increment pomodoro count for active todo
      if (activeTodoId) {
        setData((prev) => ({
          ...prev,
          todos: prev.todos.map((t) =>
            t.id === activeTodoId ? { ...t, pomodoroCount: t.pomodoroCount + 1 } : t
          ),
        }))
      }

      // After 4 work sessions, take a long break
      if (newCompleted % 4 === 0) {
        setMode('longBreak')
        setTimeLeft(settings.longBreak * 60)
      } else {
        setMode('shortBreak')
        setTimeLeft(settings.shortBreak * 60)
      }
    } else {
      setMode('work')
      setTimeLeft(settings.workDuration * 60)
    }
  }, [mode, completedSessions, activeTodoId, settings, playSound, setData])

  const toggleTimer = () => {
    setIsRunning(!isRunning)
  }

  const resetTimer = () => {
    setIsRunning(false)
    setTimeLeft(getDuration(mode))
  }

  const skipTimer = () => {
    setIsRunning(false)
    if (mode === 'work') {
      const newCompleted = completedSessions + 1
      setCompletedSessions(newCompleted)
      if (newCompleted % 4 === 0) {
        setMode('longBreak')
        setTimeLeft(settings.longBreak * 60)
      } else {
        setMode('shortBreak')
        setTimeLeft(settings.shortBreak * 60)
      }
    } else {
      setMode('work')
      setTimeLeft(settings.workDuration * 60)
    }
  }

  const switchMode = (newMode: TimerMode) => {
    setIsRunning(false)
    setMode(newMode)
    setTimeLeft(getDuration(newMode))
  }

  const updateSettings = (newSettings: PomodoroSettings) => {
    setData((prev) => ({
      ...prev,
      pomodoroSettings: newSettings,
    }))
    if (!isRunning) {
      setTimeLeft(newSettings.workDuration * 60)
    }
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const progress = ((getDuration(mode) - timeLeft) / getDuration(mode)) * 100
  const circumference = 2 * Math.PI * 110
  const strokeDashoffset = circumference - (progress / 100) * circumference

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Timer size={28} className="text-primary-600" />
            番茄钟
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {activeTodoId
              ? `关联任务: ${data.todos.find((t) => t.id === activeTodoId)?.text || '未知任务'}`
              : '未关联任务'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            title={soundEnabled ? '关闭音效' : '开启音效'}
          >
            {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            title="设置"
          >
            <Settings size={20} />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="card mb-6 bg-gray-50">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">时长设置 (分钟)</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">专注时间</label>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.workDuration}
                onChange={(e) =>
                  updateSettings({ ...settings, workDuration: parseInt(e.target.value) || 25 })
                }
                className="input-field text-center"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">短休息</label>
              <input
                type="number"
                min={1}
                max={30}
                value={settings.shortBreak}
                onChange={(e) =>
                  updateSettings({ ...settings, shortBreak: parseInt(e.target.value) || 5 })
                }
                className="input-field text-center"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">长休息</label>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.longBreak}
                onChange={(e) =>
                  updateSettings({ ...settings, longBreak: parseInt(e.target.value) || 15 })
                }
                className="input-field text-center"
              />
            </div>
          </div>
        </div>
      )}

      {/* Mode Tabs */}
      <div className="flex gap-2 mb-6">
        {(['work', 'shortBreak', 'longBreak'] as TimerMode[]).map((m) => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
              mode === m
                ? `${getModeBg(m)} ${getModeColor(m).split(' ')[0]} border`
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            {getModeLabel(m)}
          </button>
        ))}
      </div>

      {/* Timer Display */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="timer-circle mb-8">
          <svg className="w-64 h-64" viewBox="0 0 240 240">
            <circle
              cx="120"
              cy="120"
              r="110"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="8"
            />
            <circle
              cx="120"
              cy="120"
              r="110"
              fill="none"
              className={getModeColor(mode).split(' ')[1]}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-5xl font-bold tabular-nums ${getModeColor(mode).split(' ')[0]}`}>
              {formatTime(timeLeft)}
            </span>
            <span className="text-sm text-gray-500 mt-2">{getModeLabel(mode)}</span>
          </div>
        </div>

        {/* Session Counter */}
        <div className="flex items-center gap-2 mb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className={`w-3 h-3 rounded-full transition-colors ${
                i < completedSessions % 4 ? 'bg-red-500' : 'bg-gray-200'
              }`}
            />
          ))}
          <span className="text-sm text-gray-500 ml-2">
            已完成 {completedSessions} 个番茄
          </span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4">
          <button
            onClick={resetTimer}
            className="p-3 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
            title="重置"
          >
            <RotateCcw size={24} />
          </button>

          <button
            onClick={toggleTimer}
            className={`p-4 rounded-full text-white shadow-lg hover:shadow-xl transition-all transform hover:scale-105 ${
              isRunning
                ? 'bg-amber-500 hover:bg-amber-600'
                : mode === 'work'
                ? 'bg-red-500 hover:bg-red-600'
                : mode === 'shortBreak'
                ? 'bg-green-500 hover:bg-green-600'
                : 'bg-blue-500 hover:bg-blue-600'
            }`}
          >
            {isRunning ? <Pause size={32} /> : <Play size={32} className="ml-1" />}
          </button>

          <button
            onClick={skipTimer}
            className="p-3 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
            title="跳过"
          >
            <SkipForward size={24} />
          </button>
        </div>
      </div>
    </div>
  )
}
