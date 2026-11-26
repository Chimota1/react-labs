import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import ErrorMessage from '../components/ErrorMessage'
import LoadingSpinner from '../components/LoadingSpinner'
import Pagination from '../components/Pagination'
import TaskFormDialog from '../components/TaskFormDialog'
import { useAuth } from '../hooks/useAuth'
import { useTaskContext } from '../hooks/useTaskContext'
import { taskRepository } from '../repositories/taskRepository'
import type { Task, TaskFilter, TaskFormData } from '../types'
import './TasksPage.scss'

const PAGE_SIZE = 10

export function TasksPage() {
  const { isAuthenticated, user } = useAuth()
  const { showToast } = useTaskContext()
  const location = useLocation()
  const navigate = useNavigate()

  // Query Params via React Router (Requirement 7)
  const [searchParams, setSearchParams] = useSearchParams()

  const statusParam = (searchParams.get('status') as TaskFilter) || 'all'
  const priorityParam = searchParams.get('priority') || 'all'
  const searchParam = searchParams.get('search') || ''
  const pageParam = Math.max(1, parseInt(searchParams.get('page') || '1', 10))

  // Local state for tasks on current page & UI
  const [tasks, setTasks] = useState<Task[]>([])
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshIndex, setRefreshIndex] = useState(0)

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create')
  const [selectedTaskForEdit, setSelectedTaskForEdit] = useState<Task | undefined>(undefined)

  // Delete modal state
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Debounced search input
  const [searchInput, setSearchInput] = useState(searchParam)
  const [prevSearchParam, setPrevSearchParam] = useState(searchParam)

  // Keep searchInput in sync when query param changes externally (render-phase sync)
  if (prevSearchParam !== searchParam) {
    setPrevSearchParam(searchParam)
    setSearchInput(searchParam)
  }

  // Sync debounced search to query params
  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchInput !== searchParam) {
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev)
          if (searchInput.trim()) {
            next.set('search', searchInput.trim())
          } else {
            next.delete('search')
          }
          next.set('page', '1') // reset page on search
          return next
        })
      }
    }, 350)

    return () => clearTimeout(handler)
  }, [searchInput, searchParam, setSearchParams])

  // Fetch tasks with AbortController for GET cancellation (Requirement 10)
  useEffect(() => {
    const controller = new AbortController()
    let isCancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const skip = (pageParam - 1) * PAGE_SIZE
        const data = await taskRepository.getAll({
          limit: PAGE_SIZE,
          skip,
          signal: controller.signal,
        })

        if (!isCancelled) {
          setTasks(data.tasks)
          setTotal(data.total)
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return // Cancelled by new search or page switch
        }
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : 'Помилка завантаження завдань із сервера')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    void load()

    return () => {
      isCancelled = true
      controller.abort()
    }
  }, [pageParam, refreshIndex])

  // Update query params helper
  const updateFilter = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value === 'all' || !value) {
        next.delete(key)
      } else {
        next.set(key, value)
      }
      next.set('page', '1')
      return next
    })
  }

  const handlePageChange = (newPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('page', String(newPage))
      return next
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Protected action: Create task (Requirement 9)
  const handleOpenCreate = () => {
    if (!isAuthenticated) {
      showToast('Для створення завдання необхідно авторизуватися', 'warning', 3000)
      navigate('/login', { state: { from: location } })
      return
    }
    setDialogMode('create')
    setSelectedTaskForEdit(undefined)
    setIsDialogOpen(true)
  }

  // Protected action: Edit task (Requirement 9)
  const handleOpenEdit = (task: Task) => {
    if (!isAuthenticated) {
      showToast('Для редагування завдання необхідно авторизуватися', 'warning', 3000)
      navigate('/login', { state: { from: location } })
      return
    }
    setDialogMode('edit')
    setSelectedTaskForEdit(task)
    setIsDialogOpen(true)
  }

  // Protected action: Delete task (Requirement 9)
  const handleOpenDelete = (task: Task) => {
    if (!isAuthenticated) {
      showToast('Для видалення завдання необхідно авторизуватися', 'warning', 3000)
      navigate('/login', { state: { from: location } })
      return
    }
    setTaskToDelete(task)
  }

  // Optimistic Toggle Task
  const handleToggle = async (task: Task) => {
    const nextCompleted = !task.completed
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: nextCompleted } : t)),
    )

    try {
      await taskRepository.update(task.id, { completed: nextCompleted })
      showToast(nextCompleted ? 'Завдання виконано' : 'Завдання відновлено', 'success', 2000)
    } catch {
      // Rollback
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: task.completed } : t)),
      )
      showToast('Не вдалося оновити статус на сервері. Зміни скасовано.', 'error', 3000)
    }
  }

  // Submit handler for TaskFormDialog (create or edit)
  const handleDialogSubmit = useCallback(
    async (formData: TaskFormData) => {
      if (dialogMode === 'create') {
        const created = await taskRepository.create({
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          category: formData.category,
          createdBy: user?.username ? `@${user.username}` : 'emilys',
        })
        setTasks((prev) => [created, ...prev])
        setTotal((prev) => prev + 1)
        showToast('Завдання успішно створено!', 'success', 3000)
      } else if (selectedTaskForEdit) {
        const updated = await taskRepository.update(selectedTaskForEdit.id, formData)
        setTasks((prev) =>
          prev.map((t) => (t.id === selectedTaskForEdit.id ? { ...t, ...updated, ...formData } : t)),
        )
        showToast('Завдання успішно відредаговано!', 'success', 3000)
      }
    },
    [dialogMode, selectedTaskForEdit, user, showToast],
  )

  // Confirm delete handler
  const handleConfirmDelete = async () => {
    if (!taskToDelete) return
    setIsDeleting(true)

    try {
      await taskRepository.delete(taskToDelete.id)
      setTasks((prev) => prev.filter((t) => t.id !== taskToDelete.id))
      setTotal((prev) => Math.max(0, prev - 1))
      showToast('Завдання успішно видалено', 'info', 3000)
      setTaskToDelete(null)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Помилка видалення', 'error', 4000)
    } finally {
      setIsDeleting(false)
    }
  }

  // Client-side filtering by query params on current page
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesStatus =
        statusParam === 'all'
          ? true
          : statusParam === 'active'
            ? !task.completed
            : task.completed

      const matchesPriority =
        priorityParam === 'all' ? true : task.priority === priorityParam

      const matchesSearch = searchParam
        ? task.title.toLocaleLowerCase().includes(searchParam.toLocaleLowerCase())
        : true

      return matchesStatus && matchesPriority && matchesSearch
    })
  }, [tasks, statusParam, priorityParam, searchParam])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="tasks-page">
      <header className="tasks-page__header">
        <div>
          <h1 className="tasks-page__title">Навчальний планувальник</h1>
          <p className="tasks-page__subtitle">
            Керуйте завданнями, фільтруйте за URL-параметрами та оновлюйте через REST API.
          </p>
        </div>

        <button
          type="button"
          className="tasks-page__create-btn"
          onClick={handleOpenCreate}
          title="Створити нове завдання (вимагає авторизації)"
        >
          ➕ Створити завдання
        </button>
      </header>

      {/* Query Params Filters (Requirement 7) */}
      <section className="tasks-filter-bar" aria-label="Параметри пошуку та фільтрації">
        <div className="tasks-filter-bar__search">
          <label htmlFor="tasks-search-input" className="tasks-filter-bar__label">
            Пошук за назвою (URL Query):
          </label>
          <input
            id="tasks-search-input"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Введіть запит..."
            className="tasks-filter-bar__input"
          />
        </div>

        <div className="tasks-filter-bar__selects">
          <div className="tasks-filter-bar__field">
            <label htmlFor="status-filter" className="tasks-filter-bar__label">
              Статус:
            </label>
            <select
              id="status-filter"
              value={statusParam}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="tasks-filter-bar__select"
            >
              <option value="all">Усі статуси</option>
              <option value="active">Лише не виконані</option>
              <option value="completed">Лише виконані</option>
            </select>
          </div>

          <div className="tasks-filter-bar__field">
            <label htmlFor="priority-filter" className="tasks-filter-bar__label">
              Пріоритет:
            </label>
            <select
              id="priority-filter"
              value={priorityParam}
              onChange={(e) => updateFilter('priority', e.target.value)}
              className="tasks-filter-bar__select"
            >
              <option value="all">Усі пріоритети</option>
              <option value="low">Низький (Low)</option>
              <option value="medium">Середній (Medium)</option>
              <option value="high">Високий (High)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="tasks-toolbar">
        <span className="tasks-toolbar__info">
          Усього на сервері: <strong>{total}</strong> | Знайдено на сторінці: <strong>{filteredTasks.length}</strong>
        </span>
        <button
          type="button"
          disabled={isLoading}
          className="tasks-toolbar__refresh-btn"
          onClick={() => setRefreshIndex((v) => v + 1)}
        >
          {isLoading ? 'Оновлення...' : '🔄 Оновити з API'}
        </button>
      </div>

      {/* States: Loading, Error, Empty, List */}
      {isLoading && tasks.length === 0 && (
        <LoadingSpinner message="Отримання списку завдань із сервера..." />
      )}

      {error && tasks.length === 0 && (
        <ErrorMessage message={error} onRetry={() => setRefreshIndex((v) => v + 1)} />
      )}

      {!isLoading && !error && filteredTasks.length === 0 && (
        <div className="tasks-page__empty">
          <p>За вашим запитом або фільтрами завдань не знайдено.</p>
          {(statusParam !== 'all' || priorityParam !== 'all' || searchParam) && (
            <button
              type="button"
              className="tasks-page__reset-btn"
              onClick={() => setSearchParams({ page: '1' })}
            >
              Скинути фільтри
            </button>
          )}
        </div>
      )}

      {/* Task Cards */}
      <div className="tasks-grid">
        {filteredTasks.map((task) => (
          <article
            key={task.id}
            className={`task-row ${task.completed ? 'task-row--completed' : ''}`}
          >
            <div className="task-row__main">
              <div className="task-row__head">
                <span className="task-row__id">#{task.id}</span>
                <Link
                  to={`/tasks/${task.id}`}
                  className="task-row__title"
                  title="Відкрити сторінку деталей завдання"
                >
                  {task.title}
                </Link>
                <span className={`priority priority--${task.priority}`}>{task.priority}</span>
              </div>

              {task.description && (
                <p className="task-row__desc">{task.description}</p>
              )}

              <div className="task-row__meta">
                <span className="task-row__category">📁 {task.category}</span>
                <span className="task-row__author">👤 {task.createdBy}</span>
                <span className="task-row__date">📅 {task.createdAt}</span>
              </div>
            </div>

            <div className="task-row__actions">
              <Link
                to={`/tasks/${task.id}`}
                className="task-row__btn task-row__btn--detail"
                title="Переглянути деталі завдання"
              >
                Деталі
              </Link>
              <button
                type="button"
                className="task-row__btn task-row__btn--toggle"
                onClick={() => handleToggle(task)}
                title="Змінити стан виконання"
              >
                {task.completed ? 'Відновити' : 'Виконати'}
              </button>
              <button
                type="button"
                className="task-row__btn task-row__btn--edit"
                onClick={() => handleOpenEdit(task)}
                title="Редагувати завдання (вимагає авторизації)"
              >
                Редагувати
              </button>
              <button
                type="button"
                className="task-row__btn task-row__btn--delete"
                onClick={() => handleOpenDelete(task)}
                title="Видалити завдання (вимагає авторизації)"
              >
                Видалити
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={pageParam}
        totalPages={totalPages}
        totalItems={total}
        pageSize={PAGE_SIZE}
        isLoading={isLoading}
        onPageChange={handlePageChange}
      />

      {/* TaskFormDialog for Create / Edit (Requirement 8) */}
      <TaskFormDialog
        open={isDialogOpen}
        mode={dialogMode}
        task={selectedTaskForEdit}
        onClose={() => setIsDialogOpen(false)}
        onSubmit={handleDialogSubmit}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(taskToDelete)}
        taskTitle={taskToDelete?.title ?? ''}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  )
}

export default TasksPage
