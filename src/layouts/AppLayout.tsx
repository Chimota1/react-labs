import { NavLink, Outlet, useNavigate } from 'react-router'
import Toast from '../components/Toast'
import { useAuth } from '../hooks/useAuth'
import './AppLayout.scss'

export function AppLayout() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <header className="main-nav">
        <div className="main-nav__container">
          <div className="main-nav__brand">
            <NavLink to="/tasks" className="main-nav__logo">
              📚 Study Planner
            </NavLink>
            <span className="main-nav__version">v11 (Router & Auth)</span>
          </div>

          <nav className="main-nav__links" aria-label="Основна навігація">
            <NavLink
              to="/tasks"
              className={({ isActive }) =>
                `main-nav__link ${isActive ? 'main-nav__link--active' : ''}`
              }
            >
              Завдання (Tasks)
            </NavLink>

            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `main-nav__link ${isActive ? 'main-nav__link--active' : ''}`
              }
            >
              Профіль (Profile)
            </NavLink>

            {isAuthenticated ? (
              <div className="main-nav__auth-group">
                <span className="main-nav__user-badge" title={`Авторизовано як ${user?.email}`}>
                  {user?.image ? (
                    <img
                      src={user.image}
                      alt={user.username}
                      className="main-nav__avatar"
                    />
                  ) : (
                    '👤'
                  )}
                  <span className="main-nav__username">@{user?.username}</span>
                </span>
                <button
                  type="button"
                  className="main-nav__auth-btn main-nav__auth-btn--logout"
                  onClick={handleLogout}
                >
                  Вийти
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `main-nav__auth-btn main-nav__auth-btn--login ${
                    isActive ? 'main-nav__auth-btn--active' : ''
                  }`
                }
              >
                Увійти
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="app-shell__content">
        <Outlet />
      </main>

      <Toast />
    </div>
  )
}

export default AppLayout
