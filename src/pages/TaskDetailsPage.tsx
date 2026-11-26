import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import ErrorMessage from '../components/ErrorMessage'
import LoadingSpinner from '../components/LoadingSpinner'
import TaskFormDialog from '../components/TaskFormDialog'
import { useAuth } from '../hooks/useAuth'
import { useTaskContext } from '../hooks/useTaskContext'
import { taskRepository } from '../repositories/taskRepository'
import type { Task, TaskFormData } from '../types'
import './TaskDetailsPage.scss'

export function TaskDetailsPage() {
  const { taskId } = useParams<{ taskId: string }>()
  const id = Number(taskId)

  const { isAuthenticated } = useAuth()
  const { showToast } = useTaskContext()
  const location = useLocation()
  const navigate = useNavigate()

  const [task, setTask] = useState<Task | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dialog state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  // Fetch task with AbortController (Requirement 10)
  useEffect(() => {
    if (isNaN(id)) {
      return
    }

    const controller = new AbortController()
    let isCancelled = false

    const loadTask = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const data = await taskRepository.getById(id, controller.signal)
        if (!isCancelled) {
          setTask(data)
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return
        }
        if (!isCancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не вдалося завантажити інформацію про завдання',
          )
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadTask()

    return () => {
      isCancelled = true
      controller.abort()
    }
  }, [id])

  // Protected action: Edit (Requirement 9: Гість -> /tasks/42 -> «Редагувати» -> Login)
  const handleOpenEdit = () => {
    if (!isAuthenticated) {
      showToast('Для редагування завдання увійдіть до системи', 'warning', 3000)
      navigate('/login', { state: { from: location } })
      return
    }
    setIsEditDialogOpen(true)
  }

  // Protected action: Delete
  const handleOpenDelete = () => {
    if (!isAuthenticated) {
      showToast('Для видалення завдання увійдіть до системи', 'warning', 3000)
      navigate('/login', { state: { from: location } })
      return
    }
    setIsDeleteModalOpen(true)
  }

  // Toggle status
  const handleToggleStatus = async () => {
    if (!task) return
    const nextStatus = !task.completed
    setTask((prev) => (prev ? { ...prev, completed: nextStatus } : null))

    try {
      await taskRepository.update(task.id, { completed: nextStatus })
      showToast(nextStatus ? 'Завдання позначено як виконане' : 'Завдання відновлено', 'success', 2000)
    } catch {
      setTask((prev) => (prev ? { ...prev, completed: task.completed } : null))
      showToast('Помилка оновлення статусу на сервері', 'error', 3000)
    }
  }

  // Edit submit handler
  const handleEditSubmit = async (formData: TaskFormData) => {
    if (!task) return
    const updated = await taskRepository.update(task.id, formData)
    setTask((prev) => (prev ? { ...prev, ...updated, ...formData } : null))
    showToast('Зміни успішно збережено!', 'success', 3000)
  }

  // Delete submit handler
  const handleConfirmDelete = async () => {
    if (!task) return
    setIsDeleting(true)

    try {
      await taskRepository.delete(task.id)
      showToast('Завдання успішно видалено', 'info', 3000)
      navigate('/tasks')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Помилка видалення', 'error', 4000)
      setIsDeleting(false)
    }
  }

  if (isNaN(id)) {
    return (
      <div className="task-details-error">
        <ErrorMessage message="Некоректний ідентифікатор завдання в URL" />
        <Link to="/tasks" className="task-details-error__back-btn">
          &larr; Повернутися до списку завдань
        </Link>
      </div>
    )
  }

  if (isLoading) {
    return <LoadingSpinner message={`Завантаження деталей завдання #${taskId}...`} />
  }

  if (error || !task) {
    return (
      <div className="task-details-error">
        <ErrorMessage message={error || 'Завдання не знайдено'} />
        <Link to="/tasks" className="task-details-error__back-btn">
          &larr; Повернутися до списку завдань
        </Link>
      </div>
    )
  }

  return (
    <div className="task-details-page">
      <nav className="task-details-page__breadcrumb" aria-label="Хлібні крихти">
        <Link to="/tasks" className="task-details-page__back-link">
          &larr; Всі завдання
        </Link>
        <span className="task-details-page__sep">/</span>
        <span>Завдання #{task.id}</span>
      </nav>

      <article className="task-details-card">
        <header className="task-details-card__header">
          <div className="task-details-card__title-area">
            <span className="task-details-card__id">ID: #{task.id}</span>
            <h1 className="task-details-card__title">{task.title}</h1>
          </div>

          <div className="task-details-card__badges">
            <span
              className={`task-details-card__status ${
                task.completed
                  ? 'task-details-card__status--completed'
                  : 'task-details-card__status--active'
              }`}
            >
              {task.completed ? '✓ Виконано' : '⏳ В процесі'}
            </span>
            <span className={`priority priority--${task.priority}`}>{task.priority}</span>
          </div>
        </header>

        <div className="task-details-card__body">
          <section className="task-details-card__section">
            <h2 className="task-details-card__section-title">Опис завдання</h2>
            <p className="task-details-card__description">
              {task.description || '(Опис завдання не заповнено)'}
            </p>
          </section>

          {/* All required metadata fields (Requirement 6) */}
          <section className="task-details-card__section">
            <h2 className="task-details-card__section-title">Метадані завдання</h2>
            <dl className="task-details-meta">
              <div className="task-details-meta__row">
                <dt className="task-details-meta__term">Категорія:</dt>
                <dd className="task-details-meta__def">📁 {task.category}</dd>
              </div>

              <div className="task-details-meta__row">
                <dt className="task-details-meta__term">Пріоритет виконання:</dt>
                <dd className="task-details-meta__def">
                  <span className={`priority priority--${task.priority}`}>{task.priority}</span>
                </dd>
              </div>

              <div className="task-details-meta__row">
                <dt className="task-details-meta__term">Хто створив завдання (createdBy):</dt>
                <dd className="task-details-meta__def">
                  <strong>👤 {task.createdBy}</strong>
                  <span className="task-details-meta__hint"> (Client-owned domain property)</span>
                </dd>
              </div>

              <div className="task-details-meta__row">
                <dt className="task-details-meta__term">Дата створення (createdAt):</dt>
                <dd className="task-details-meta__def">
                  📅 {task.createdAt}
                  <span className="task-details-meta__hint"> (Client-owned domain property)</span>
                </dd>
              </div>

              <div className="task-details-meta__row">
                <dt className="task-details-meta__term">Джерело API:</dt>
                <dd className="task-details-meta__def">
                  <code>GET https://dummyjson.com/todos/{task.id}</code>
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <footer className="task-details-card__footer">
          <div className="task-details-card__actions">
            <button
              type="button"
              className="task-details-card__btn task-details-card__btn--toggle"
              onClick={handleToggleStatus}
            >
              {task.completed ? 'Відновити як активне' : 'Позначити як виконане'}
            </button>

            <button
              type="button"
              className="task-details-card__btn task-details-card__btn--edit"
              onClick={handleOpenEdit}
              title={isAuthenticated ? 'Редагувати' : 'Потрібна авторизація для редагування'}
            >
              ✏️ Редагувати
            </button>

            <button
              type="button"
              className="task-details-card__btn task-details-card__btn--delete"
              onClick={handleOpenDelete}
              title={isAuthenticated ? 'Видалити' : 'Потрібна авторизація для видалення'}
            >
              🗑️ Видалити
            </button>
          </div>
        </footer>
      </article>

      {/* TaskFormDialog in Edit mode (Requirement 8) */}
      <TaskFormDialog
        open={isEditDialogOpen}
        mode="edit"
        task={task}
        onClose={() => setIsEditDialogOpen(false)}
        onSubmit={handleEditSubmit}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        taskTitle={task.title}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
      />
    </div>
  )
}

export default TaskDetailsPage
