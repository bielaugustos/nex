import { useState, useEffect, useCallback } from 'react'

// ─── Types ───────────────────────────────────────────────────

export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus   = 'pending' | 'in_progress' | 'done'

export type TaskCategory =
  | 'estudo'
  | 'trabalho'
  | 'pessoal'
  | 'saude'
  | 'criativo'
  | 'outro'

export interface Task {
  id: string
  title: string
  description?: string
  category: TaskCategory
  priority: TaskPriority
  status: TaskStatus
  estimatedMinutes?: number    // para sessões de foco
  actualMinutes?: number       // preenchido após conclusão
  tags?: string[]
  createdAt: string            // ISO
  updatedAt: string            // ISO
  completedAt?: string         // ISO
  dueDate?: string             // ISO date  "2026-11-20"
  pinned?: boolean
}

export type NewTask = Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'status'> & {
  status?: TaskStatus
}

export type TaskFilter = {
  status?: TaskStatus | 'all'
  category?: TaskCategory | 'all'
  priority?: TaskPriority | 'all'
  search?: string
  pinned?: boolean
}

export type TaskSort = 'createdAt' | 'updatedAt' | 'priority' | 'dueDate' | 'title'

// ─── Helpers ─────────────────────────────────────────────────

const STORAGE_KEY = 'nexo:tasks'

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function now(): string {
  return new Date().toISOString()
}

function load(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function save(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  } catch {
    // quota exceeded — falha silenciosa
  }
}

const PRIORITY_ORDER: Record<TaskPriority, number> = {
  high: 0, medium: 1, low: 2,
}

function applyFilter(tasks: Task[], filter: TaskFilter): Task[] {
  return tasks.filter(t => {
    if (filter.status   && filter.status   !== 'all' && t.status   !== filter.status)   return false
    if (filter.category && filter.category !== 'all' && t.category !== filter.category) return false
    if (filter.priority && filter.priority !== 'all' && t.priority !== filter.priority) return false
    if (filter.pinned !== undefined && t.pinned !== filter.pinned) return false
    if (filter.search) {
      const q = filter.search.toLowerCase()
      const hit = t.title.toLowerCase().includes(q)
        || t.description?.toLowerCase().includes(q)
        || t.tags?.some(tag => tag.toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })
}

function applySort(tasks: Task[], sort: TaskSort): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1
    if (!a.pinned && b.pinned) return 1

    switch (sort) {
      case 'priority':
        return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
      case 'dueDate': {
        if (!a.dueDate && !b.dueDate) return 0
        if (!a.dueDate) return 1
        if (!b.dueDate) return -1
        return a.dueDate.localeCompare(b.dueDate)
      }
      case 'title':
        return a.title.localeCompare(b.title, 'pt-BR')
      case 'updatedAt':
        return b.updatedAt.localeCompare(a.updatedAt)
      case 'createdAt':
      default:
        return b.createdAt.localeCompare(a.createdAt)
    }
  })
}

// ─── Hook ────────────────────────────────────────────────────

export function useLocalTasks(
  initialFilter: TaskFilter = { status: 'all' },
  initialSort: TaskSort = 'createdAt',
) {
  const [tasks,  setTasks]  = useState<Task[]>(() => load())
  const [filter, setFilter] = useState<TaskFilter>(initialFilter)
  const [sort,   setSort]   = useState<TaskSort>(initialSort)

  // sincroniza com storage sempre que tasks muda
  useEffect(() => { save(tasks) }, [tasks])

  // escuta mudanças em outras abas
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setTasks(load())
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  // ── CRUD ──

  const addTask = useCallback((data: NewTask): Task => {
    const task: Task = {
      ...data,
      id: uid(),
      status: data.status ?? 'pending',
      createdAt: now(),
      updatedAt: now(),
    }
    setTasks(prev => [task, ...prev])
    return task
  }, [])

  const updateTask = useCallback((id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>): void => {
    setTasks(prev => prev.map(t =>
      t.id === id ? { ...t, ...updates, updatedAt: now() } : t
    ))
  }, [])

  const deleteTask = useCallback((id: string): void => {
    setTasks(prev => prev.filter(t => t.id !== id))
  }, [])

  const deleteMany = useCallback((ids: string[]): void => {
    const set = new Set(ids)
    setTasks(prev => prev.filter(t => !set.has(t.id)))
  }, [])

  // ── Ações rápidas ──

  const toggleStatus = useCallback((id: string): void => {
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t
      const done = t.status === 'done'
      return {
        ...t,
        status: done ? 'pending' : 'done',
        completedAt: done ? undefined : now(),
        updatedAt: now(),
      }
    }))
  }, [])

  const startTask = useCallback((id: string): void => {
    setTasks(prev => prev.map(t =>
      t.id === id ? { ...t, status: 'in_progress', updatedAt: now() } : t
    ))
  }, [])

  const pinTask = useCallback((id: string, pinned = true): void => {
    setTasks(prev => prev.map(t =>
      t.id === id ? { ...t, pinned, updatedAt: now() } : t
    ))
  }, [])

  const clearCompleted = useCallback((): void => {
    setTasks(prev => prev.filter(t => t.status !== 'done'))
  }, [])

  const logMinutes = useCallback((id: string, minutes: number): void => {
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t
      return { ...t, actualMinutes: (t.actualMinutes ?? 0) + minutes, updatedAt: now() }
    }))
  }, [])

  // ── Derivados ──

  const filtered = applyFilter(tasks, filter)
  const sorted   = applySort(filtered, sort)

  const counts = {
    all:         tasks.length,
    pending:     tasks.filter(t => t.status === 'pending').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    done:        tasks.filter(t => t.status === 'done').length,
    high:        tasks.filter(t => t.priority === 'high' && t.status !== 'done').length,
    overdue:     tasks.filter(t => {
      if (!t.dueDate || t.status === 'done') return false
      return t.dueDate < new Date().toISOString().slice(0, 10)
    }).length,
  }

  const getById = useCallback((id: string) =>
    tasks.find(t => t.id === id), [tasks])

  return {
    // dados
    tasks: sorted,
    rawTasks: tasks,
    counts,

    // filtro & sort
    filter, setFilter,
    sort,   setSort,

    // crud
    addTask,
    updateTask,
    deleteTask,
    deleteMany,

    // ações rápidas
    toggleStatus,
    startTask,
    pinTask,
    clearCompleted,
    logMinutes,

    // lookup
    getById,
  }
}

// ─── Hook simples (sem filtro) para listas pequenas ──────────

export function useTaskList() {
  const [tasks, setTasks] = useState<Task[]>(() => load())
  useEffect(() => { save(tasks) }, [tasks])

  const add = (data: NewTask) => {
    const t: Task = { ...data, id: uid(), status: data.status ?? 'pending', createdAt: now(), updatedAt: now() }
    setTasks(p => [t, ...p])
    return t
  }

  const update = (id: string, patch: Partial<Task>) =>
    setTasks(p => p.map(t => t.id === id ? { ...t, ...patch, updatedAt: now() } : t))

  const remove = (id: string) =>
    setTasks(p => p.filter(t => t.id !== id))

  const toggle = (id: string) =>
    setTasks(p => p.map(t => {
      if (t.id !== id) return t
      const done = t.status === 'done'
      return { ...t, status: done ? 'pending' : 'done', completedAt: done ? undefined : now(), updatedAt: now() }
    }))

  return { tasks, add, update, remove, toggle }
}