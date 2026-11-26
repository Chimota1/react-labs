import { useNavigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useTaskContext } from '../hooks/useTaskContext'
import './ProfilePage.scss'

export function ProfilePage() {
  const { user, token, logout } = useAuth()
  const { showToast } = useTaskContext()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    showToast('Ви успішно вийшли із системи', 'info', 2500)
    navigate('/login')
  }

  return (
    <div className="profile-page">
      <div className="profile-card">
        <header className="profile-card__header">
          <div className="profile-card__avatar-wrap">
            {user?.image ? (
              <img
                src={user.image}
                alt={user.username}
                className="profile-card__avatar"
              />
            ) : (
              <div className="profile-card__avatar-placeholder">👤</div>
            )}
          </div>

          <div className="profile-card__title-wrap">
            <h1 className="profile-card__name">
              {user?.firstName} {user?.lastName}
            </h1>
            <span className="profile-card__username">@{user?.username}</span>
          </div>

          <span className="profile-card__status-badge">
            ✓ Авторизований сеанс
          </span>
        </header>

        <div className="profile-card__body">
          <section className="profile-card__section">
            <h2 className="profile-card__section-title">Дані користувача</h2>
            <dl className="profile-meta">
              <div className="profile-meta__row">
                <dt className="profile-meta__term">User ID:</dt>
                <dd className="profile-meta__def">#{user?.id}</dd>
              </div>

              <div className="profile-meta__row">
                <dt className="profile-meta__term">Ім'я користувача:</dt>
                <dd className="profile-meta__def">@{user?.username}</dd>
              </div>

              <div className="profile-meta__row">
                <dt className="profile-meta__term">Email адреса:</dt>
                <dd className="profile-meta__def">
                  <a href={`mailto:${user?.email}`} className="profile-meta__link">
                    {user?.email}
                  </a>
                </dd>
              </div>

              {user?.gender && (
                <div className="profile-meta__row">
                  <dt className="profile-meta__term">Стать:</dt>
                  <dd className="profile-meta__def">{user.gender}</dd>
                </div>
              )}

              <div className="profile-meta__row">
                <dt className="profile-meta__term">Статус доступу (CRUD):</dt>
                <dd className="profile-meta__def">
                  <span className="profile-meta__access">
                    🔓 Створення, редагування та видалення завдань дозволено
                  </span>
                </dd>
              </div>

              <div className="profile-meta__row">
                <dt className="profile-meta__term">Access Token (Bearer):</dt>
                <dd className="profile-meta__def">
                  <code className="profile-meta__token">
                    {token ? `${token.substring(0, 32)}...` : 'Відсутній'}
                  </code>
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <footer className="profile-card__footer">
          <button
            type="button"
            className="profile-card__logout-btn"
            onClick={handleLogout}
          >
            🚪 Вийти з облікового запису (Logout)
          </button>
        </footer>
      </div>
    </div>
  )
}

export default ProfilePage
