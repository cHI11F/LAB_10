import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'
import {
  Users, Dumbbell, Calendar, Plus, Edit3, Trash2, X, Save,
  Clock, MapPin, User, CheckCircle, AlertCircle, Star
} from 'lucide-react'

const DAYS = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П\'ятниця', 'Субота']
const CATEGORIES = ['yoga', 'crossfit', 'hiit', 'strength', 'pilates', 'other']
const LEVELS = ['Початковий', 'Середній', 'Просунутий', 'Для всіх']

const CATEGORY_ICONS = {
  yoga: '🧘', crossfit: '🏋️', hiit: '⚡', strength: '💪', pilates: '🌀', other: '🎯'
}

const MBR_COLORS = { basic: '#60A5FA', standard: '#A78BFA', premium: '#CAFF33' }
const MBR_LABELS = { basic: 'Базовий', standard: 'Стандарт', premium: 'Преміум' }

export default function TrainerDashboard() {
  const { user } = useAuth()
  const [tab, setTab] = useState('clients')
  const [clients, setClients] = useState([])
  const [classes, setClasses] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const [classModal, setClassModal] = useState(false)
  const [editingClass, setEditingClass] = useState(null)
  const [classForm, setClassForm] = useState({
    name: '', description: '', day: DAYS[0], time: '09:00',
    duration: 60, capacity: 15, category: 'other', level: LEVELS[3], room: 'Зал 1'
  })

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [cr, br, clr] = await Promise.all([
          api.get(`/trainers/${user.id}/clients`),
          api.get('/bookings'),
          api.get('/classes')
        ])
        setClients(cr.data)
        setBookings(br.data)
        setClasses(clr.data.filter(c => c.trainerId === user.id))
      } catch {}
      finally { setLoading(false) }
    }
    load()
  }, [user.id])

  const openClassModal = (cls = null) => {
    if (cls) {
      setEditingClass(cls)
      setClassForm({ ...cls })
    } else {
      setEditingClass(null)
      setClassForm({
        name: '', description: '', day: DAYS[0], time: '09:00',
        duration: 60, capacity: 15, category: 'other', level: LEVELS[3], room: 'Зал 1'
      })
    }
    setClassModal(true)
  }

  const saveClass = async () => {
    if (!classForm.name) { showToast('Введіть назву заняття', 'error'); return }
    try {
      if (editingClass) {
        const { data } = await api.put(`/classes/${editingClass.id}`, classForm)
        setClasses(p => p.map(c => c.id === data.id ? data : c))
        showToast('Заняття оновлено!')
      } else {
        const { data } = await api.post('/classes', classForm)
        setClasses(p => [...p, data])
        showToast('Заняття додано!')
      }
      setClassModal(false)
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  const deleteClass = async id => {
    if (!window.confirm('Видалити заняття? Всі записи будуть скасовані.')) return
    try {
      await api.delete(`/classes/${id}`)
      setClasses(p => p.filter(c => c.id !== id))
      showToast('Заняття видалено')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  const myBookingsForClass = classId => bookings.filter(b => b.classId === classId)

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>

  const totalBookings = classes.reduce((s, c) => {
    return s + bookings.filter(b => b.classId === c.id).length
  }, 0)

  return (
    <div className="page">
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="page-hero-sm">
        <div className="container">
          <h1 className="page-title">Кабінет тренера</h1>
          <p className="page-sub">Вітаємо, {user.name}! Керуйте своїми клієнтами та заняттями.</p>
        </div>
      </div>

      <div className="container section">
        {/* ─── Quick stats ────────────────────────────── */}
        <div className="trainer-quick-stats">
          {[
            { icon: <Users size={22} />, val: clients.length, label: 'Клієнтів', color: '#60A5FA' },
            { icon: <Dumbbell size={22} />, val: classes.length, label: 'Занять', color: '#A78BFA' },
            { icon: <Calendar size={22} />, val: totalBookings, label: 'Записів', color: '#CAFF33' },
            { icon: <Star size={22} />, val: '4.9', label: 'Рейтинг', color: '#FF9A3C' }
          ].map(s => (
            <div key={s.label} className="quick-stat-card">
              <div style={{ color: s.color, background: s.color + '15', padding: '10px', borderRadius: '10px' }}>
                {s.icon}
              </div>
              <div>
                <div className="stat-card-val" style={{ color: s.color }}>{s.val}</div>
                <div className="stat-card-sub">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ─── Tabs ───────────────────────────────────── */}
        <div className="admin-tabs">
          {[
            { id: 'clients', label: 'Мої клієнти', icon: <Users size={16} /> },
            { id: 'classes', label: 'Мої заняття', icon: <Dumbbell size={16} /> },
            { id: 'bookings', label: 'Записи на мої заняття', icon: <Calendar size={16} /> }
          ].map(t => (
            <button
              key={t.id}
              className={`admin-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* ─── Clients ────────────────────────────────── */}
        {tab === 'clients' && (
          clients.length === 0 ? (
            <div className="empty-state">
              <span>👥</span>
              <h3>Клієнтів поки немає</h3>
              <p>Адміністратор може призначити вам клієнтів</p>
            </div>
          ) : (
            <div className="clients-grid">
              {clients.map(c => (
                <div key={c.id} className="client-card">
                  <div className="client-card-header">
                    <div className="client-avatar">{c.name.charAt(0)}</div>
                    <div>
                      <h4>{c.name}</h4>
                      <small>{c.email}</small>
                    </div>
                    <span
                      className="mbr-chip"
                      style={{ color: MBR_COLORS[c.membership], background: MBR_COLORS[c.membership] + '15', borderColor: MBR_COLORS[c.membership] + '44' }}
                    >
                      {MBR_LABELS[c.membership]}
                    </span>
                  </div>
                  <div className="client-details">
                    {c.phone && (
                      <div className="client-detail">
                        <User size={13} color="#888" />
                        <span>{c.phone}</span>
                      </div>
                    )}
                    <div className="client-detail">
                      <Calendar size={13} color="#888" />
                      <span>Клієнт з {c.joinDate}</span>
                    </div>
                    <div className="client-detail">
                      <Clock size={13} color="#888" />
                      <span>
                        Записаний на {bookings.filter(b => b.userId === c.id).length} занять
                      </span>
                    </div>
                  </div>
                  <div className="client-bookings">
                    {bookings.filter(b => b.userId === c.id).map(b => (
                      <span key={b.id} className="client-booking-tag">
                        {b.className} · {b.day}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* ─── Classes ────────────────────────────────── */}
        {tab === 'classes' && (
          <div>
            <div className="table-toolbar">
              <button className="btn-add" onClick={() => openClassModal()}>
                <Plus size={16} /> Додати заняття
              </button>
            </div>
            {classes.length === 0 ? (
              <div className="empty-state">
                <span>📋</span>
                <h3>Занять немає</h3>
                <p>Натисніть «Додати заняття», щоб створити перше заняття</p>
              </div>
            ) : (
              <div className="trainer-classes-grid">
                {classes.map(cls => (
                  <div key={cls.id} className="trainer-class-card">
                    <div className="trainer-class-header">
                      <span className="class-icon">{CATEGORY_ICONS[cls.category]}</span>
                      <div className="trainer-class-actions">
                        <button className="action-btn" onClick={() => openClassModal(cls)} title="Редагувати">
                          <Edit3 size={14} />
                        </button>
                        <button className="action-btn danger" onClick={() => deleteClass(cls.id)} title="Видалити">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <h4>{cls.name}</h4>
                    <p className="muted-text small">{cls.description?.slice(0, 80)}</p>
                    <div className="class-details">
                      <div className="class-detail">
                        <Clock size={13} color="#888" />
                        <span>{cls.day} · {cls.time} · {cls.duration} хв</span>
                      </div>
                      <div className="class-detail">
                        <MapPin size={13} color="#888" />
                        <span>{cls.room}</span>
                      </div>
                      <div className="class-detail">
                        <Users size={13} color="#888" />
                        <span>{cls.enrolled}/{cls.capacity} записаних</span>
                      </div>
                    </div>
                    <div className="class-footer-row">
                      <span className="level-badge">{cls.level}</span>
                      <span className={cls.enrolled >= cls.capacity ? 'cap-full' : 'cap-ok'}>
                        {cls.capacity - cls.enrolled} вільно
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── Bookings ───────────────────────────────── */}
        {tab === 'bookings' && (
          bookings.length === 0 ? (
            <div className="empty-state">
              <span>📅</span>
              <h3>Записів немає</h3>
              <p>Записи на ваші заняття з'являться тут</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Клієнт</th>
                    <th>Заняття</th>
                    <th>День / час</th>
                    <th>Зал</th>
                    <th>Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map(b => {
                    const client = clients.find(c => c.id === b.userId)
                    return (
                      <tr key={b.id}>
                        <td>
                          <div className="table-user">
                            <div className="mini-avatar">{client?.name?.charAt(0) || '?'}</div>
                            <div>
                              <strong>{client?.name || 'Невідомо'}</strong>
                              <small>{client?.email || ''}</small>
                            </div>
                          </div>
                        </td>
                        <td><strong>{b.className}</strong></td>
                        <td>{b.day} · {b.time}</td>
                        <td className="muted">{b.room}</td>
                        <td><span className="booking-status confirmed">Підтверджено</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* ─── Class Modal ────────────────────────────── */}
      {classModal && (
        <div className="modal-overlay" onClick={() => setClassModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingClass ? 'Редагувати заняття' : 'Нове заняття'}</h3>
              <button className="modal-close" onClick={() => setClassModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Назва *</label>
                  <input value={classForm.name} onChange={e => setClassForm(p => ({ ...p, name: e.target.value }))} placeholder="Назва заняття" />
                </div>
                <div className="form-group">
                  <label>Категорія</label>
                  <select value={classForm.category} onChange={e => setClassForm(p => ({ ...p, category: e.target.value }))}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Опис</label>
                <textarea value={classForm.description} onChange={e => setClassForm(p => ({ ...p, description: e.target.value }))} rows={2} placeholder="Короткий опис" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>День</label>
                  <select value={classForm.day} onChange={e => setClassForm(p => ({ ...p, day: e.target.value }))}>
                    {DAYS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Час</label>
                  <input type="time" value={classForm.time} onChange={e => setClassForm(p => ({ ...p, time: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Тривалість (хв)</label>
                  <input type="number" min={15} max={180} value={classForm.duration} onChange={e => setClassForm(p => ({ ...p, duration: +e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Місць</label>
                  <input type="number" min={1} max={100} value={classForm.capacity} onChange={e => setClassForm(p => ({ ...p, capacity: +e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Рівень</label>
                  <select value={classForm.level} onChange={e => setClassForm(p => ({ ...p, level: e.target.value }))}>
                    {LEVELS.map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Зал</label>
                  <input value={classForm.room} onChange={e => setClassForm(p => ({ ...p, room: e.target.value }))} placeholder="Зал 1" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-modal-cancel" onClick={() => setClassModal(false)}>Скасувати</button>
              <button className="btn-modal-save" onClick={saveClass}>
                <Save size={15} /> {editingClass ? 'Зберегти' : 'Додати'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
