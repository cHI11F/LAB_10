import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Dumbbell, AlertCircle } from 'lucide-react'

const DEMO_ACCOUNTS = [
  { role: 'Адмін', email: 'admin@fitclub.com', pass: 'admin123', color: '#FF4D6D' },
  { role: 'Тренер', email: 'ivan@fitclub.com', pass: 'trainer123', color: '#A78BFA' },
  { role: 'Клієнт', email: 'client@fitclub.com', pass: 'client123', color: '#CAFF33' }
]

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    if (error) setError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.email || !form.password) {
      setError('Заповніть всі поля')
      return
    }
    setLoading(true)
    setError('')
    try {
      const user = await login(form.email, form.password)
      if (user.role === 'admin') navigate('/admin')
      else if (user.role === 'trainer') navigate('/trainer')
      else navigate(from)
    } catch (err) {
      setError(err.response?.data?.error || 'Помилка входу. Перевірте дані.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (email, pass) => {
    setForm({ email, password: pass })
    setError('')
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <Dumbbell size={28} color="#CAFF33" />
          <span>FitClub</span>
        </div>
        <h1 className="auth-title">Вхід до акаунту</h1>
        <p className="auth-sub">Раді бачити тебе знову!</p>

        <div className="demo-accounts">
          <p className="demo-label">Тестові акаунти:</p>
          <div className="demo-list">
            {DEMO_ACCOUNTS.map(d => (
              <button
                key={d.email}
                className="demo-btn"
                style={{ borderColor: d.color, color: d.color }}
                onClick={() => fillDemo(d.email, d.pass)}
                type="button"
              >
                {d.role}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="form-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="your@email.com"
              autoComplete="email"
              className={error ? 'input-error' : ''}
            />
          </div>

          <div className="form-group">
            <label>Пароль</label>
            <div className="input-wrap">
              <input
                type={showPass ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                autoComplete="current-password"
                className={error ? 'input-error' : ''}
              />
              <button type="button" className="input-eye" onClick={() => setShowPass(p => !p)}>
                {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? <span className="btn-spinner" /> : 'Увійти'}
          </button>
        </form>

        <p className="auth-switch">
          Немає акаунту? <Link to="/register">Зареєструватися</Link>
        </p>
      </div>
    </div>
  )
}
