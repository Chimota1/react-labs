import { httpClient } from '../api/httpClient'
import type { Task, TaskPriority } from '../types'

export type ApiTodo = {
  id: number
  todo: string
  completed: boolean
  userId: number
}

export type TodosResponse = {
  todos: ApiTodo[]
  total: number
  skip: number
  limit: number
}

export type GetTasksParams = {
  limit?: number
  skip?: number
  signal?: AbortSignal
}

export type PaginatedTasks = {
  tasks: Task[]
  total: number
  skip: number
  limit: number
}

export type CreateTaskDTO = {
  title: string
  description?: string
  completed?: boolean
  priority?: TaskPriority
  category?: string
  createdBy?: string
}

export type UpdateTaskDTO = {
  title?: string
  description?: string
  completed?: boolean
  priority?: TaskPriority
  category?: string
}

/**
 * Mapping function between ApiTodo DTO and domain model Task.
 * NOTE (Requirement 6): DummyJSON does not provide `description`, `priority`, `category`,
 * `createdBy` and `createdAt` fields in its contract.
 * These fields are client-owned domain metadata, clearly separated from server state.
 */
export function toTask(todo: ApiTodo, metadata?: Partial<Task>): Task {
  return {
    id: todo.id,
    title: todo.todo,
    description: metadata?.description ?? 'Навчальне завдання з курсу React та REST API',
    completed: todo.completed,
    priority: metadata?.priority ?? (todo.id % 3 === 0 ? 'high' : todo.id % 2 === 0 ? 'medium' : 'low'),
    category: metadata?.category ?? (todo.id % 2 === 0 ? 'React' : 'General'),
    // Client-owned metadata:
    createdBy: metadata?.createdBy ?? (todo.userId ? `User #${todo.userId}` : 'emilys'),
    createdAt: metadata?.createdAt ?? new Date(Date.now() - (todo.id * 3600000)).toLocaleDateString('uk-UA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  }
}

export const taskRepository = {
  async getAll(params?: GetTasksParams): Promise<PaginatedTasks> {
    const limit = params?.limit ?? 10
    const skip = params?.skip ?? 0

    const response = await httpClient.get<TodosResponse>('/todos', {
      params: { limit, skip },
      signal: params?.signal,
    })

    return {
      tasks: response.todos.map((todo) => toTask(todo)),
      total: response.total,
      skip: response.skip,
      limit: response.limit,
    }
  },

  async getById(id: number, signal?: AbortSignal): Promise<Task> {
    const todo = await httpClient.get<ApiTodo>(`/todos/${id}`, { signal })
    return toTask(todo)
  },

  async create(data: CreateTaskDTO): Promise<Task> {
    const payload = {
      todo: data.title.trim(),
      completed: data.completed ?? false,
      userId: 5,
    }

    const created = await httpClient.post<ApiTodo>('/todos/add', payload)

    return toTask(created, {
      description: data.description?.trim() ?? '',
      priority: data.priority ?? 'medium',
      category: data.category?.trim() ?? 'General',
      createdBy: data.createdBy ?? 'Поточний користувач',
      createdAt: new Date().toLocaleDateString('uk-UA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    })
  },

  async update(id: number, data: UpdateTaskDTO): Promise<Task> {
    const payload: { todo?: string; completed?: boolean } = {}
    if (data.title !== undefined) {
      payload.todo = data.title.trim()
    }
    if (data.completed !== undefined) {
      payload.completed = data.completed
    }

    const updated = await httpClient.put<ApiTodo>(`/todos/${id}`, payload)

    return toTask(updated, {
      description: data.description?.trim(),
      priority: data.priority,
      category: data.category?.trim(),
    })
  },

  async delete(id: number): Promise<{ id: number; isDeleted: boolean }> {
    const result = await httpClient.delete<{ id: number; isDeleted: boolean }>(
      `/todos/${id}`,
    )

    return {
      id: result.id ?? id,
      isDeleted: result.isDeleted ?? true,
    }
  },
}
