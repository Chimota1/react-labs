import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useTaskContext } from '../hooks/useTaskContext'
import { loginSchema, type LoginFormData } from '../schemas/authSchema'
import './LoginPage.scss'

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const { showToast } = useTaskContext()
  const location = useLocation()
  const navigate = useNavigate()

  const [apiError, setApiError] = useState<string | null>(null)

  // Previous page return target (Bonus + Requirement 15)
  const from = (location.state as { from?: { pathname: string; search?: string } })?.from
  const targetPath = from ? `${from.pathname}${from.search || ''}` : '/tasks'

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  })

  // Quick fill helper for testing DummyJSON credentials
  const fillTestCredentials = () => {
    setValue('username', 'emilys')
    setValue('password', 'emilyspass')
    setApiError(null)
  }

  const onSubmit = async (data: LoginFormData) => {
    setApiError(null)
    try {
      await login(data.username, data.password)
      showToast('Успішний вхід у систему!', 'success', 3000)
      navigate(targetPath, { replace: true })
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Помилка авторизації. Перевірте логін та пароль.',
      )
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <header className="login-card__header">
          <div className="login-card__icon">🔐</div>
          <h1 className="login-card__title">Вхід до Study Planner</h1>
          <p className="login-card__subtitle">
            Авторизуйтеся для створення, редагування та видалення завдань.
          </p>
        </header>

        {from && (
          <div className="login-card__alert">
            ℹ️ Для доступу до цієї дії або сторінки ({from.pathname}) потрібно увійти в акаунт.
          </div>
        )}

        {isAuthenticated && (
          <div className="login-card__alert login-card__alert--success">
            Ви вже авторизовані. Можете повернутися до списку завдань або увійти під іншим обліковим записом.
          </div>
        )}

        {apiError && (
          <div className="login-card__error-banner" role="alert">
            ❌ {apiError}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit(onSubmit)}>
          <div className="login-form__field">
            <label htmlFor="login-username" className="login-form__label">
              Ім'я користувача (Username) <span className="login-form__req">*</span>
            </label>
            <input
              id="login-username"
              type="text"
              autoFocus
              autoComplete="username"
              disabled={isSubmitting}
              className={`login-form__input ${errors.username ? 'login-form__input--error' : ''}`}
              placeholder="Введіть username (наприклад, emilys)"
              {...register('username')}
            />
            {errors.username && (
              <span className="login-form__error-text">{errors.username.message}</span>
            )}
          </div>

          <div className="login-form__field">
            <label htmlFor="login-password" className="login-form__label">
              Пароль (Password) <span className="login-form__req">*</span>
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              disabled={isSubmitting}
              className={`login-form__input ${errors.password ? 'login-form__input--error' : ''}`}
              placeholder="Щонайменше 6 символів"
              {...register('password')}
            />
            {errors.password && (
              <span className="login-form__error-text">{errors.password.message}</span>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="login-form__submit-btn"
          >
            {isSubmitting ? 'Перевірка облікових даних...' : 'Увійти в акаунт'}
          </button>
        </form>

        <div className="login-card__hint">
          <p className="login-card__hint-title">💡 Тестовий акаунт DummyJSON API:</p>
          <div className="login-card__hint-creds">
            <span>Логін: <code>emilys</code></span>
            <span>Пароль: <code>emilyspass</code></span>
          </div>
          <button
            type="button"
            className="login-card__fill-btn"
            onClick={fillTestCredentials}
          >
            Підставити тестові дані в форму
          </button>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
