import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'
import {
  User, Phone, Mail, Calendar, Award, Edit3, Save, X,
  Trash2, Clock, MapPin, CheckCircle, AlertCircle
} from 'lucide-react'

const MEMBERSHIP_COLORS = { basic: '#60A5FA', standard: '#A78BFA', premium: '#CAFF33' }
const MEMBERSHIP_LABELS = { basic: 'Базовий', standard: 'Стандарт', premium: 'Преміум' }
const ROLE_LABELS = { admin: 'Адміністратор', trainer: 'Тренер', client: 'Клієнт' }
const ROLE_COLORS = { admin: '#FF4D6D', trainer: '#A78BFA', client: '#CAFF33' }

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [changingPass, setChangingPass] = useState(false)
  const [passForm, setPassForm] = useState({ password: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [pr, br] = await Promise.all([
          api.get('/profile'),
          api.get('/bookings')
        ])
        setProfile(pr.data)
        setForm({ name: pr.data.name, phone: pr.data.phone || '' })
        setBookings(br.data)
      } catch {}
      finally { setLoading(false) }
    }
    fetchData()
  }, [])

  const handleSave = async () => {
    if (!form.name.trim()) { showToast('Ім\'я не може бути порожнім', 'error'); return }
    setSaving(true)
    try {
      const { data } = await api.put('/profile', { name: form.name, phone: form.phone })
      setProfile(data)
      updateUser(data)
      setEditing(false)
      showToast('Профіль оновлено!')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка збереження', 'error')
    } finally { setSaving(false) }
  }

  const handlePassChange = async () => {
    if (!passForm.password) { showToast('Введіть новий пароль', 'error'); return }
    if (passForm.password.length < 6) { showToast('Пароль мінімум 6 символів', 'error'); return }
    if (passForm.password !== passForm.confirm) { showToast('Паролі не збігаються', 'error'); return }
    setSaving(true)
    try {
      await api.put('/profile', { password: passForm.password })
      setChangingPass(false)
      setPassForm({ password: '', confirm: '' })
      showToast('Пароль змінено!')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    } finally { setSaving(false) }
  }

  const handleCancelBooking = async booking => {
    try {
      await api.delete(`/bookings/${booking.id}`)
      setBookings(p => p.filter(b => b.id !== booking.id))
      showToast('Запис скасовано')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>
  if (!profile) return null

  const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="page">
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="container section">
        <div className="profile-layout">

          {/* ─── LEFT: Profile card ──────────────────────── */}
          <div className="profile-sidebar">
            <div className="profile-card">
              <div className="profile-avatar">
                {initials(profile.name)}
              </div>
              <h2 className="profile-name">{profile.name}</h2>
              <span
                className="role-badge"
                style={{ color: ROLE_COLORS[profile.role], borderColor: ROLE_COLORS[profile.role] + '44', background: ROLE_COLORS[profile.role] + '11' }}
              >
                {ROLE_LABELS[profile.role]}
              </span>

              {profile.role === 'client' && (
                <div className="membership-badge" style={{ borderColor: MEMBERSHIP_COLORS[profile.membership] }}>
                  <Award size={16} color={MEMBERSHIP_COLORS[profile.membership]} />
                  <div>
                    <span style={{ color: MEMBERSHIP_COLORS[profile.membership] }}>
                      {MEMBERSHIP_LABELS[profile.membership]}
                    </span>
                    <small>до {profile.membershipExpiry}</small>
                  </div>
                </div>
              )}

              <div className="profile-info-list">
                <div className="profile-info-item">
                  <Mail size={15} color="#888" />
                  <span>{profile.email}</span>
                </div>
                {profile.phone && (
                  <div className="profile-info-item">
                    <Phone size={15} color="#888" />
                    <span>{profile.phone}</span>
                  </div>
                )}
                <div className="profile-info-item">
                  <Calendar size={15} color="#888" />
                  <span>З нами з {profile.joinDate}</span>
                </div>
                {profile.role === 'trainer' && (
                  <>
                    <div className="profile-info-item">
                      <Award size={15} color="#888" />
                      <span>{profile.specialization}</span>
                    </div>
                    <div className="profile-info-item">
                      <Clock size={15} color="#888" />
                      <span>{profile.experience} років досвіду</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ─── RIGHT: Edit & bookings ───────────────────── */}
          <div className="profile-main">

            {/* Edit form */}
            <div className="profile-section-card">
              <div className="section-card-header">
                <h3>Особисті дані</h3>
                {!editing ? (
                  <button className="btn-icon" onClick={() => setEditing(true)}>
                    <Edit3 size={16} /> Редагувати
                  </button>
                ) : (
                  <div className="btn-group">
                    <button className="btn-icon danger" onClick={() => setEditing(false)}>
                      <X size={16} /> Скасувати
                    </button>
                    <button className="btn-icon accent" onClick={handleSave} disabled={saving}>
                      <Save size={16} /> {saving ? '...' : 'Зберегти'}
                    </button>
                  </div>
                )}
              </div>
              <div className="edit-form-grid">
                <div className="form-group">
                  <label>Ім'я та прізвище</label>
                  <input
                    value={editing ? form.name : profile.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    disabled={!editing}
                    placeholder="Ім'я та прізвище"
                  />
                </div>
                <div className="form-group">
                  <label>Телефон</label>
                  <input
                    value={editing ? form.phone : (profile.phone || '—')}
                    onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    disabled={!editing}
                    placeholder="+380 50 000 0000"
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input value={profile.email} disabled />
                </div>
              </div>
            </div>

            {/* Password change */}
            <div className="profile-section-card">
              <div className="section-card-header">
                <h3>Безпека</h3>
                {!changingPass ? (
                  <button className="btn-icon" onClick={() => setChangingPass(true)}>
                    <Edit3 size={16} /> Змінити пароль
                  </button>
                ) : (
                  <button className="btn-icon danger" onClick={() => { setChangingPass(false); setPassForm({ password: '', confirm: '' }) }}>
                    <X size={16} /> Скасувати
                  </button>
                )}
              </div>
              {changingPass ? (
                <div className="edit-form-grid">
                  <div className="form-group">
                    <label>Новий пароль</label>
                    <input
                      type="password"
                      value={passForm.password}
                      onChange={e => setPassForm(p => ({ ...p, password: e.target.value }))}
                      placeholder="Мінімум 6 символів"
                    />
                  </div>
                  <div className="form-group">
                    <label>Підтвердити пароль</label>
                    <input
                      type="password"
                      value={passForm.confirm}
                      onChange={e => setPassForm(p => ({ ...p, confirm: e.target.value }))}
                      placeholder="Повторіть пароль"
                    />
                  </div>
                  <button className="btn-submit-sm" onClick={handlePassChange} disabled={saving}>
                    {saving ? '...' : 'Зберегти пароль'}
                  </button>
                </div>
              ) : (
                <p className="muted-text">Пароль прихований. Натисніть «Змінити пароль» для оновлення.</p>
              )}
            </div>

            {/* Bookings (client only) */}
            {profile.role === 'client' && (
              <div className="profile-section-card">
                <div className="section-card-header">
                  <h3>Мої записи ({bookings.length})</h3>
                </div>
                {bookings.length === 0 ? (
                  <div className="empty-state-sm">
                    <span>📅</span>
                    <p>У вас немає активних записів</p>
                  </div>
                ) : (
                  <div className="bookings-list">
                    {bookings.map(b => (
                      <div key={b.id} className="booking-item">
                        <div className="booking-info">
                          <strong>{b.className}</strong>
                          <div className="booking-meta">
                            <span><Calendar size={13} /> {b.day} · {b.time}</span>
                            <span><MapPin size={13} /> {b.room}</span>
                            <span><User size={13} /> {b.trainerName}</span>
                          </div>
                        </div>
                        <div className="booking-actions">
                          <span className="booking-status confirmed">Підтверджено</span>
                          <button className="btn-icon-sm danger" onClick={() => handleCancelBooking(b)} title="Скасувати">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
