import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LogOut, User, Menu, X, Dumbbell } from 'lucide-react'

const ROLE_LABELS = { admin: 'Адмін', trainer: 'Тренер', client: 'Клієнт' }
const ROLE_COLORS = { admin: '#FF4D6D', trainer: '#A78BFA', client: '#CAFF33' }

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
    setMenuOpen(false)
  }

  const navLinks = [
    { to: '/', label: 'Головна' },
    { to: '/trainers', label: 'Тренери' },
    { to: '/schedule', label: 'Розклад' },
  ]

  if (user?.role === 'admin') navLinks.push({ to: '/admin', label: 'Адмін-панель' })
  if (user?.role === 'trainer') navLinks.push({ to: '/trainer', label: 'Мій кабінет' })

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">
          <Dumbbell size={22} color="#CAFF33" />
          <span>FitClub</span>
        </Link>

        <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          {navLinks.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="navbar-actions">
          {user ? (
            <div className="navbar-user">
              <div className="user-chip">
                <div className="user-avatar-sm">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="user-info-sm">
                  <span className="user-name-sm">{user.name.split(' ')[0]}</span>
                  <span
                    className="user-role-badge"
                    style={{ color: ROLE_COLORS[user.role] }}
                  >
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>
              </div>

              <Link to="/profile" className="nav-pill-btn">
                <User size={14} /> Профіль
              </Link>
              <button className="nav-pill-btn danger" onClick={handleLogout}>
                <LogOut size={14} /> Вийти
              </button>
            </div>
          ) : (
            <div className="auth-btns">
              <Link to="/login" className="btn-ghost-sm">Увійти</Link>
              <Link to="/register" className="btn-accent-sm">Реєстрація</Link>
            </div>
          )}

          <button className="hamburger" onClick={() => setMenuOpen(p => !p)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu">
          {navLinks.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => `mobile-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
          {user ? (
            <>
              <Link to="/profile" className="mobile-link" onClick={() => setMenuOpen(false)}>Профіль</Link>
              <button className="mobile-link danger" onClick={handleLogout}>Вийти</button>
            </>
          ) : (
            <>
              <Link to="/login" className="mobile-link" onClick={() => setMenuOpen(false)}>Увійти</Link>
              <Link to="/register" className="mobile-link accent" onClick={() => setMenuOpen(false)}>Реєстрація</Link>
            </>
          )}
        </div>
      )}
    </nav>
  )
}
