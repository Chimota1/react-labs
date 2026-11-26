import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { taskSchema, type TaskFormSchemaValues } from '../schemas/taskSchema'
import type { Task, TaskFormData } from '../types'
import './TaskFormDialog.scss'

export type TaskFormDialogProps = {
  open: boolean
  mode: 'create' | 'edit'
  task?: Task
  onClose: () => void
  onSubmit: (data: TaskFormData) => Promise<void>
}

export function TaskFormDialog({
  open,
  mode,
  task,
  onClose,
  onSubmit,
}: TaskFormDialogProps) {
  const isEdit = mode === 'edit'

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormSchemaValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      priority: 'medium',
    },
  })

  // Synchronize form values whenever modal opens or task changes
  useEffect(() => {
    if (open) {
      if (isEdit && task) {
        reset({
          title: task.title,
          description: task.description || '',
          category: task.category || '',
          priority: task.priority || 'medium',
        })
      } else {
        reset({
          title: '',
          description: '',
          category: '',
          priority: 'medium',
        })
      }
    }
  }, [open, isEdit, task, reset])

  // Handle Escape key to close dialog
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) {
    return null
  }

  const handleFormSubmit = async (data: TaskFormSchemaValues) => {
    await onSubmit({
      title: data.title,
      description: data.description || '',
      category: data.category,
      priority: data.priority,
    })
    onClose()
  }

  return (
    <div
      className="task-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-dialog-title"
    >
      <div className="task-dialog__backdrop" onClick={isSubmitting ? undefined : onClose} />

      <div className="task-dialog__card">
        <div className="task-dialog__header">
          <h2 id="task-dialog-title" className="task-dialog__title">
            {isEdit ? `Редагувати завдання #${task?.id}` : 'Створити нове завдання'}
          </h2>
          <button
            type="button"
            className="task-dialog__close-btn"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Закрити вікно"
          >
            &times;
          </button>
        </div>

        <form className="task-dialog__form" onSubmit={handleSubmit(handleFormSubmit)}>
          <div className="task-dialog__field">
            <label htmlFor="task-title" className="task-dialog__label">
              Назва завдання <span className="task-dialog__required">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              autoFocus
              disabled={isSubmitting}
              className={`task-dialog__input ${errors.title ? 'task-dialog__input--error' : ''}`}
              placeholder="Введіть назву завдання"
              {...register('title')}
            />
            {errors.title && (
              <span className="task-dialog__error-text">{errors.title.message}</span>
            )}
          </div>

          <div className="task-dialog__field">
            <label htmlFor="task-category" className="task-dialog__label">
              Категорія <span className="task-dialog__required">*</span>
            </label>
            <input
              id="task-category"
              type="text"
              disabled={isSubmitting}
              className={`task-dialog__input ${errors.category ? 'task-dialog__input--error' : ''}`}
              placeholder="Наприклад: React, Маршрутизація, API"
              {...register('category')}
            />
            {errors.category && (
              <span className="task-dialog__error-text">{errors.category.message}</span>
            )}
          </div>

          <div className="task-dialog__field">
            <label htmlFor="task-priority" className="task-dialog__label">
              Пріоритет <span className="task-dialog__required">*</span>
            </label>
            <select
              id="task-priority"
              disabled={isSubmitting}
              className="task-dialog__select"
              {...register('priority')}
            >
              <option value="low">Низький (Low)</option>
              <option value="medium">Середній (Medium)</option>
              <option value="high">Високий (High)</option>
            </select>
            {errors.priority && (
              <span className="task-dialog__error-text">{errors.priority.message}</span>
            )}
          </div>

          <div className="task-dialog__field">
            <label htmlFor="task-description" className="task-dialog__label">
              Опис завдання
            </label>
            <textarea
              id="task-description"
              rows={3}
              disabled={isSubmitting}
              className={`task-dialog__textarea ${errors.description ? 'task-dialog__textarea--error' : ''}`}
              placeholder="Детальний опис навчальної мети або завдання"
              {...register('description')}
            />
            {errors.description && (
              <span className="task-dialog__error-text">{errors.description.message}</span>
            )}
          </div>

          <div className="task-dialog__actions">
            <button
              type="button"
              disabled={isSubmitting}
              className="task-dialog__button task-dialog__button--cancel"
              onClick={onClose}
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="task-dialog__button task-dialog__button--submit"
            >
              {isSubmitting
                ? 'Збереження...'
                : isEdit
                  ? 'Зберегти зміни'
                  : 'Створити завдання'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TaskFormDialog
