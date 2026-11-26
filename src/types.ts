export type TaskPriority = 'low' | 'medium' | 'high'

export type Task = {
  id: number
  title: string
  description: string
  completed: boolean
  priority: TaskPriority
  category: string
  createdBy: string // Domain model metadata (client-owned / server)
  createdAt: string // Domain model metadata (client-owned / server)
  isPendingDelete?: boolean
}

export type TaskFilter = 'all' | 'active' | 'completed'

export type TaskFormData = {
  title: string
  description: string
  category: string
  priority: TaskPriority
}

export type TaskState = {
  tasks: Task[]
  pendingDeleteId: number | null
  isPendingClearCompleted: boolean
}

export type TaskAction =
  | { type: 'add'; payload: TaskFormData }
  | { type: 'toggle'; payload: { id: number } }
  | { type: 'update'; payload: { id: number; data: TaskFormData } }
  | { type: 'requestDelete'; payload: { id: number } }
  | { type: 'undoDelete'; payload: { id: number } }
  | { type: 'confirmDelete'; payload: { id: number } }
  | { type: 'requestClearCompleted' }
  | { type: 'undoClearCompleted' }
  | { type: 'confirmClearCompleted' }
  | { type: 'reset'; payload?: Task[] }
  | { type: 'syncStorage'; payload: Task[] }

export type User = {
  id: number
  username: string
  email: string
  firstName: string
  lastName: string
  gender?: string
  image?: string
}

export type AuthTokens = {
  accessToken: string
  refreshToken: string
}

export type ToastType = 'info' | 'success' | 'warning' | 'error'

export type ToastAction = {
  label: string
  onClick: () => void
}

export type ToastMessage = {
  id: string
  message: string
  type: ToastType
  duration?: number
  action?: ToastAction
  hasProgressBar?: boolean
}
