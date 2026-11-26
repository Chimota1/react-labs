import { Link } from 'react-router'
import './NotFoundPage.scss'

export function NotFoundPage() {
  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <span className="not-found-card__code">404</span>
        <h1 className="not-found-card__title">Сторінку не знайдено</h1>
        <p className="not-found-card__desc">
          Маршрут, за яким ви перейшли, не існує або був переміщений.
        </p>
        <Link to="/tasks" className="not-found-card__home-btn">
          &larr; Повернутися до завдань
        </Link>
      </div>
    </div>
  )
}

export default NotFoundPage
