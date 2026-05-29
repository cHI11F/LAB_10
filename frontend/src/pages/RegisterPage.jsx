import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Dumbbell, AlertCircle, Check } from 'lucide-react'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const passwordStrength = () => {
    const p = form.password
    if (!p) return 0
    let s = 0
    if (p.length >= 6) s++
    if (p.length >= 10) s++
    if (/[A-Z]/.test(p)) s++
    if (/[0-9]/.test(p)) s++
    return s
  }

  const strengthLabel = ['', 'Слабкий', 'Нормальний', 'Добрий', 'Відмінний']
  const strengthColor = ['', '#FF4D6D', '#FF9A3C', '#60A5FA', '#CAFF33']
  const ps = passwordStrength()

  const handleChange = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    if (error) setError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.name || !form.email || !form.password) {
      setError('Заповніть всі обов\'язкові поля')
      return
    }
    if (form.password.length < 6) {
      setError('Пароль має бути не менше 6 символів')
      return
    }
    setLoading(true)
    setError('')
    try {
      await register(form.name, form.email, form.password, form.phone)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Помилка реєстрації')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card wide">
        <div className="auth-logo">
          <Dumbbell size={28} color="#CAFF33" />
          <span>FitClub</span>
        </div>
        <h1 className="auth-title">Реєстрація</h1>
        <p className="auth-sub">Приєднуйся до спільноти FitClub</p>

        {error && (
          <div className="form-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-row">
            <div className="form-group">
              <label>Ім'я та прізвище *</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Іван Петренко"
                autoComplete="name"
              />
            </div>
            <div className="form-group">
              <label>Телефон</label>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+380 50 000 0000"
                autoComplete="tel"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="your@email.com"
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label>Пароль *</label>
            <div className="input-wrap">
              <input
                type={showPass ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Мінімум 6 символів"
                autoComplete="new-password"
              />
              <button type="button" className="input-eye" onClick={() => setShowPass(p => !p)}>
                {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {form.password && (
              <div className="strength-bar">
                <div className="strength-track">
                  {[1,2,3,4].map(n => (
                    <div
                      key={n}
                      className="strength-seg"
                      style={{ background: n <= ps ? strengthColor[ps] : '#2a2a2a' }}
                    />
                  ))}
                </div>
                <span style={{ color: strengthColor[ps] }}>{strengthLabel[ps]}</span>
              </div>
            )}
          </div>

          <div className="register-perks">
            {['Перші 7 днів безкоштовно', 'Доступ до всіх занять', 'Особистий кабінет'].map(p => (
              <div key={p} className="perk-item">
                <Check size={14} color="#CAFF33" />
                <span>{p}</span>
              </div>
            ))}
          </div>

          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? <span className="btn-spinner" /> : 'Зареєструватися'}
          </button>
        </form>

        <p className="auth-switch">
          Вже є акаунт? <Link to="/login">Увійти</Link>
        </p>
      </div>
    </div>
  )
}
