import { useState, useEffect } from 'react'
import api from '../api/client'
import {
  Users, Dumbbell, Calendar, Award, ToggleLeft, ToggleRight,
  Trash2, Edit3, Plus, X, Save, CheckCircle, AlertCircle,
  TrendingUp, UserCheck, Star, Phone, Mail, Shield, User
} from 'lucide-react'

const ROLE_LABELS = { admin: 'Адмін', trainer: 'Тренер', client: 'Клієнт' }
const ROLE_COLORS = { admin: '#FF4D6D', trainer: '#A78BFA', client: '#60A5FA' }
const MBR_COLORS = { basic: '#60A5FA', standard: '#A78BFA', premium: '#CAFF33' }
const MBR_LABELS = { basic: 'Базовий', standard: 'Стандарт', premium: 'Преміум' }

const DAYS = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П\'ятниця', 'Субота']
const CATEGORIES = ['yoga', 'crossfit', 'hiit', 'strength', 'pilates', 'other']
const LEVELS = ['Початковий', 'Середній', 'Просунутий', 'Для всіх']

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [trainers, setTrainers] = useState([])
  const [classes, setClasses] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  // User filter
  const [roleFilter, setRoleFilter] = useState('all')

  // Class modal
  const [classModal, setClassModal] = useState(false)
  const [editingClass, setEditingClass] = useState(null)
  const [classForm, setClassForm] = useState({
    name: '', description: '', trainerId: '', day: DAYS[0], time: '09:00',
    duration: 60, capacity: 15, category: 'other', level: LEVELS[3], room: 'Зал 1'
  })

  // Membership modal
  const [mbrModal, setMbrModal] = useState(false)
  const [mbrUser, setMbrUser] = useState(null)
  const [mbrForm, setMbrForm] = useState({ membership: 'basic', membershipExpiry: '' })

  // Trainer assign modal
  const [assignModal, setAssignModal] = useState(false)
  const [assignUser, setAssignUser] = useState(null)
  const [assignTrainerId, setAssignTrainerId] = useState('')

  // Edit user modal
  const [editModal, setEditModal] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', phone: '', role: 'client', specialization: '', bio: '', experience: '' })

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [sr, ur, tr, cr, br] = await Promise.all([
          api.get('/stats'),
          api.get('/users'),
          api.get('/trainers'),
          api.get('/classes'),
          api.get('/bookings')
        ])
        setStats(sr.data)
        setUsers(ur.data)
        setTrainers(tr.data)
        setClasses(cr.data)
        setBookings(br.data)
      } catch {}
      finally { setLoading(false) }
    }
    load()
  }, [])

  // ─── Users ─────────────────────────────────────────────

  const handleToggleUser = async id => {
    try {
      const { data } = await api.patch(`/users/${id}/toggle`)
      setUsers(p => p.map(u => u.id === id ? data : u))
      showToast(data.active ? 'Користувача активовано' : 'Користувача деактивовано')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  const handleDeleteUser = async id => {
    if (!window.confirm('Видалити користувача?')) return
    try {
      await api.delete(`/users/${id}`)
      setUsers(p => p.filter(u => u.id !== id))
      showToast('Користувача видалено')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  const openMbrModal = u => {
    setMbrUser(u)
    setMbrForm({ membership: u.membership || 'basic', membershipExpiry: u.membershipExpiry || '' })
    setMbrModal(true)
  }

  const saveMembership = async () => {
    try {
      const { data } = await api.patch(`/users/${mbrUser.id}/membership`, mbrForm)
      setUsers(p => p.map(u => u.id === mbrUser.id ? data : u))
      setMbrModal(false)
      showToast('Абонемент оновлено!')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  const openAssignModal = u => {
    setAssignUser(u)
    setAssignTrainerId(u.trainerId || '')
    setAssignModal(true)
  }

  const saveAssign = async () => {
    try {
      const { data } = await api.patch(`/users/${assignUser.id}/trainer`, { trainerId: assignTrainerId || null })
      setUsers(p => p.map(u => u.id === assignUser.id ? data : u))
      setAssignModal(false)
      showToast('Тренера призначено!')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  const openEditModal = u => {
    setEditUser(u)
    setEditForm({
      name: u.name || '',
      phone: u.phone || '',
      role: u.role || 'client',
      specialization: u.specialization || '',
      bio: u.bio || '',
      experience: u.experience || ''
    })
    setEditModal(true)
  }

  const saveEdit = async () => {
    if (!editForm.name.trim()) { showToast('Введіть ім\'я', 'error'); return }
    try {
      const payload = { name: editForm.name, phone: editForm.phone, role: editForm.role }
      if (editForm.role === 'trainer') {
        payload.specialization = editForm.specialization
        payload.bio = editForm.bio
        payload.experience = editForm.experience
      }
      const { data } = await api.put(`/users/${editUser.id}`, payload)
      setUsers(p => p.map(u => u.id === editUser.id ? data : u))
      setEditModal(false)
      showToast('Дані оновлено!')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  // ─── Classes ───────────────────────────────────────────

  const openClassModal = (cls = null) => {
    if (cls) {
      setEditingClass(cls)
      setClassForm({ ...cls })
    } else {
      setEditingClass(null)
      setClassForm({
        name: '', description: '', trainerId: trainers[0]?.id || '', day: DAYS[0],
        time: '09:00', duration: 60, capacity: 15, category: 'other', level: LEVELS[3], room: 'Зал 1'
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
    if (!window.confirm('Видалити заняття?')) return
    try {
      await api.delete(`/classes/${id}`)
      setClasses(p => p.filter(c => c.id !== id))
      showToast('Заняття видалено')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  // ─── Cancel booking ────────────────────────────────────

  const cancelBooking = async id => {
    try {
      await api.delete(`/bookings/${id}`)
      setBookings(p => p.filter(b => b.id !== id))
      setClasses(prev => {
        const b = bookings.find(bk => bk.id === id)
        if (!b) return prev
        return prev.map(c => c.id === b.classId ? { ...c, enrolled: Math.max(0, c.enrolled - 1) } : c)
      })
      showToast('Запис скасовано')
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    }
  }

  const filteredUsers = roleFilter === 'all' ? users : users.filter(u => u.role === roleFilter)

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>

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
          <h1 className="page-title">Адмін-панель</h1>
          <p className="page-sub">Управління клубом FitClub</p>
        </div>
      </div>

      <div className="container section">
        {/* ─── Tabs ──────────────────────────────────────── */}
        <div className="admin-tabs">
          {[
            { id: 'overview', label: 'Огляд', icon: <TrendingUp size={16} /> },
            { id: 'users', label: 'Користувачі', icon: <Users size={16} /> },
            { id: 'classes', label: 'Заняття', icon: <Dumbbell size={16} /> },
            { id: 'bookings', label: 'Записи', icon: <Calendar size={16} /> }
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

        {/* ─── Overview ──────────────────────────────────── */}
        {tab === 'overview' && stats && (
          <div className="admin-overview">
            <div className="stats-grid">
              {[
                { label: 'Клієнтів', val: stats.totalClients, icon: <Users size={22} />, color: '#60A5FA', sub: `${stats.activeClients} активних` },
                { label: 'Тренерів', val: stats.totalTrainers, icon: <UserCheck size={22} />, color: '#A78BFA', sub: 'Кваліфікованих' },
                { label: 'Занять', val: stats.totalClasses, icon: <Dumbbell size={22} />, color: '#CAFF33', sub: 'У розкладі' },
                { label: 'Записів', val: stats.totalBookings, icon: <Calendar size={22} />, color: '#FF9A3C', sub: 'Всього' },
                { label: 'Преміум', val: stats.premiumMembers, icon: <Star size={22} />, color: '#CAFF33', sub: 'Абонемент' },
                { label: 'Стандарт', val: stats.standardMembers, icon: <Award size={22} />, color: '#A78BFA', sub: 'Абонемент' }
              ].map(s => (
                <div key={s.label} className="stat-card">
                  <div className="stat-card-icon" style={{ color: s.color, background: s.color + '15' }}>
                    {s.icon}
                  </div>
                  <div>
                    <div className="stat-card-val" style={{ color: s.color }}>{s.val}</div>
                    <div className="stat-card-label">{s.label}</div>
                    <div className="stat-card-sub">{s.sub}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="overview-tables">
              <div className="overview-section">
                <h3>Останні записи</h3>
                <div className="mini-table">
                  {bookings.slice(-5).reverse().map(b => {
                    const u = users.find(u => u.id === b.userId)
                    return (
                      <div key={b.id} className="mini-row">
                        <div className="mini-avatar">{u?.name?.charAt(0) || '?'}</div>
                        <div>
                          <strong>{u?.name || 'Невідомо'}</strong>
                          <small>{b.className} · {b.day} {b.time}</small>
                        </div>
                        <span className="booking-status confirmed">Підтверджено</span>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="overview-section">
                <h3>Популярні заняття</h3>
                <div className="mini-table">
                  {[...classes].sort((a, b) => b.enrolled - a.enrolled).slice(0, 5).map(c => (
                    <div key={c.id} className="mini-row">
                      <div>
                        <strong>{c.name}</strong>
                        <small>{c.trainerName} · {c.day} {c.time}</small>
                      </div>
                      <div className="mini-capacity">
                        <div className="mini-cap-bar">
                          <div className="mini-cap-fill" style={{ width: `${Math.min((c.enrolled/c.capacity)*100,100)}%` }} />
                        </div>
                        <small>{c.enrolled}/{c.capacity}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── Users ─────────────────────────────────────── */}
        {tab === 'users' && (
          <div>
            <div className="table-toolbar">
              <div className="role-filter-tabs">
                {['all', 'admin', 'trainer', 'client'].map(r => (
                  <button
                    key={r}
                    className={`role-filter-btn ${roleFilter === r ? 'active' : ''}`}
                    onClick={() => setRoleFilter(r)}
                  >
                    {r === 'all' ? 'Всі' : ROLE_LABELS[r]}
                    <span>{r === 'all' ? users.length : users.filter(u => u.role === r).length}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Користувач</th>
                    <th>Email</th>
                    <th>Роль</th>
                    <th>Абонемент</th>
                    <th>Тренер</th>
                    <th>Статус</th>
                    <th>Дії</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(u => {
                    const trainerName = u.role === 'client' && u.trainerId
                      ? trainers.find(t => t.id === u.trainerId)?.name || '—'
                      : '—'
                    return (
                      <tr key={u.id} className={!u.active ? 'row-inactive' : ''}>
                        <td>
                          <div className="table-user">
                            <div className="mini-avatar">{u.name.charAt(0)}</div>
                            <div>
                              <strong>{u.name}</strong>
                              <small>{u.phone || '—'}</small>
                            </div>
                          </div>
                        </td>
                        <td className="muted">{u.email}</td>
                        <td>
                          <span className="role-chip" style={{ color: ROLE_COLORS[u.role], background: ROLE_COLORS[u.role] + '15', borderColor: ROLE_COLORS[u.role] + '44' }}>
                            {ROLE_LABELS[u.role]}
                          </span>
                        </td>
                        <td>
                          {u.role === 'client' ? (
                            <button
                              className="mbr-chip"
                              style={{ color: MBR_COLORS[u.membership], background: MBR_COLORS[u.membership] + '15', borderColor: MBR_COLORS[u.membership] + '44' }}
                              onClick={() => openMbrModal(u)}
                              title="Змінити абонемент"
                            >
                              {MBR_LABELS[u.membership]}
                            </button>
                          ) : '—'}
                        </td>
                        <td>
                          {u.role === 'client' ? (
                            <button className="assign-btn" onClick={() => openAssignModal(u)}>
                              {trainerName !== '—' ? trainerName : '+ Призначити'}
                            </button>
                          ) : '—'}
                        </td>
                        <td>
                          <span className={`status-chip ${u.active ? 'active' : 'inactive'}`}>
                            {u.active ? 'Активний' : 'Неактивний'}
                          </span>
                        </td>
                        <td>
                          <div className="action-btns">
                            <button className="action-btn edit" onClick={() => openEditModal(u)} title="Редагувати">
                              <Edit3 size={15} />
                            </button>
                            {u.role !== 'admin' && (
                              <>
                                <button
                                  className="action-btn"
                                  onClick={() => handleToggleUser(u.id)}
                                  title={u.active ? 'Деактивувати' : 'Активувати'}
                                >
                                  {u.active ? <ToggleRight size={16} color="#CAFF33" /> : <ToggleLeft size={16} color="#888" />}
                                </button>
                                <button className="action-btn danger" onClick={() => handleDeleteUser(u.id)} title="Видалити">
                                  <Trash2 size={15} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── Classes ───────────────────────────────────── */}
        {tab === 'classes' && (
          <div>
            <div className="table-toolbar">
              <button className="btn-add" onClick={() => openClassModal()}>
                <Plus size={16} /> Додати заняття
              </button>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Назва</th>
                    <th>Тренер</th>
                    <th>День / час</th>
                    <th>Тривалість</th>
                    <th>Місця</th>
                    <th>Рівень</th>
                    <th>Дії</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map(c => (
                    <tr key={c.id}>
                      <td><strong>{c.name}</strong><small style={{ display: 'block', color: '#888' }}>{c.room}</small></td>
                      <td className="muted">{c.trainerName}</td>
                      <td>{c.day} · {c.time}</td>
                      <td>{c.duration} хв</td>
                      <td>
                        <span className={c.enrolled >= c.capacity ? 'cap-full' : 'cap-ok'}>
                          {c.enrolled}/{c.capacity}
                        </span>
                      </td>
                      <td><span className="level-badge">{c.level}</span></td>
                      <td>
                        <div className="action-btns">
                          <button className="action-btn" onClick={() => openClassModal(c)} title="Редагувати">
                            <Edit3 size={15} />
                          </button>
                          <button className="action-btn danger" onClick={() => deleteClass(c.id)} title="Видалити">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── Bookings ──────────────────────────────────── */}
        {tab === 'bookings' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Клієнт</th>
                  <th>Заняття</th>
                  <th>Тренер</th>
                  <th>День / час</th>
                  <th>Зал</th>
                  <th>Статус</th>
                  <th>Дії</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => {
                  const u = users.find(u => u.id === b.userId)
                  return (
                    <tr key={b.id}>
                      <td>
                        <div className="table-user">
                          <div className="mini-avatar">{u?.name?.charAt(0) || '?'}</div>
                          <strong>{u?.name || 'Невідомо'}</strong>
                        </div>
                      </td>
                      <td><strong>{b.className}</strong></td>
                      <td className="muted">{b.trainerName}</td>
                      <td>{b.day} · {b.time}</td>
                      <td className="muted">{b.room}</td>
                      <td><span className="booking-status confirmed">Підтверджено</span></td>
                      <td>
                        <button className="action-btn danger" onClick={() => cancelBooking(b.id)} title="Скасувати">
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── Class Modal ───────────────────────────────── */}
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
                  <label>Тренер</label>
                  <select value={classForm.trainerId} onChange={e => setClassForm(p => ({ ...p, trainerId: e.target.value }))}>
                    <option value="">Оберіть тренера</option>
                    {trainers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Опис</label>
                <textarea value={classForm.description} onChange={e => setClassForm(p => ({ ...p, description: e.target.value }))} rows={2} placeholder="Короткий опис заняття" />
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
                  <label>Категорія</label>
                  <select value={classForm.category} onChange={e => setClassForm(p => ({ ...p, category: e.target.value }))}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Рівень</label>
                  <select value={classForm.level} onChange={e => setClassForm(p => ({ ...p, level: e.target.value }))}>
                    {LEVELS.map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Зал</label>
                <input value={classForm.room} onChange={e => setClassForm(p => ({ ...p, room: e.target.value }))} placeholder="Наприклад: Зал 1" />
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

      {/* ─── Membership Modal ──────────────────────────── */}
      {mbrModal && mbrUser && (
        <div className="modal-overlay" onClick={() => setMbrModal(false)}>
          <div className="modal-box small" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Абонемент: {mbrUser.name}</h3>
              <button className="modal-close" onClick={() => setMbrModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Тип абонементу</label>
                <select value={mbrForm.membership} onChange={e => setMbrForm(p => ({ ...p, membership: e.target.value }))}>
                  <option value="basic">Базовий — 500 грн/міс</option>
                  <option value="standard">Стандарт — 900 грн/міс</option>
                  <option value="premium">Преміум — 1500 грн/міс</option>
                </select>
              </div>
              <div className="form-group">
                <label>Дійсний до</label>
                <input type="date" value={mbrForm.membershipExpiry} onChange={e => setMbrForm(p => ({ ...p, membershipExpiry: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-modal-cancel" onClick={() => setMbrModal(false)}>Скасувати</button>
              <button className="btn-modal-save" onClick={saveMembership}>
                <Save size={15} /> Зберегти
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Assign Trainer Modal ───────────────────────── */}
      {assignModal && assignUser && (
        <div className="modal-overlay" onClick={() => setAssignModal(false)}>
          <div className="modal-box small" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Тренер для: {assignUser.name}</h3>
              <button className="modal-close" onClick={() => setAssignModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Обрати тренера</label>
                <select value={assignTrainerId} onChange={e => setAssignTrainerId(e.target.value)}>
                  <option value="">— Без тренера —</option>
                  {trainers.map(t => <option key={t.id} value={t.id}>{t.name} ({t.specialization})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-modal-cancel" onClick={() => setAssignModal(false)}>Скасувати</button>
              <button className="btn-modal-save" onClick={saveAssign}>
                <Save size={15} /> Призначити
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Edit User Modal ────────────────────────────── */}
      {editModal && editUser && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-user">
                <div className="modal-avatar">{editUser.name.charAt(0)}</div>
                <div>
                  <h3>Редагувати користувача</h3>
                  <span className="role-chip" style={{
                    color: ROLE_COLORS[editUser.role],
                    background: ROLE_COLORS[editUser.role] + '15',
                    borderColor: ROLE_COLORS[editUser.role] + '44',
                    fontSize: '0.75rem', padding: '2px 8px', borderRadius: '6px', border: '1px solid'
                  }}>
                    {ROLE_LABELS[editUser.role]}
                  </span>
                </div>
              </div>
              <button className="modal-close" onClick={() => setEditModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label><User size={13} /> Ім'я та прізвище *</label>
                  <input
                    value={editForm.name}
                    onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="Повне ім'я"
                  />
                </div>
                <div className="form-group">
                  <label><Phone size={13} /> Телефон</label>
                  <input
                    value={editForm.phone}
                    onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="+380..."
                  />
                </div>
              </div>
              {editUser.role !== 'admin' && (
                <div className="form-group">
                  <label><Shield size={13} /> Роль</label>
                  <select value={editForm.role} onChange={e => setEditForm(p => ({ ...p, role: e.target.value }))}>
                    <option value="client">Клієнт</option>
                    <option value="trainer">Тренер</option>
                  </select>
                </div>
              )}
              {editForm.role === 'trainer' && (
                <>
                  <div className="form-group">
                    <label>Спеціалізація</label>
                    <input
                      value={editForm.specialization}
                      onChange={e => setEditForm(p => ({ ...p, specialization: e.target.value }))}
                      placeholder="Напр: Йога, CrossFit..."
                    />
                  </div>
                  <div className="form-group">
                    <label>Досвід (років)</label>
                    <input
                      value={editForm.experience}
                      onChange={e => setEditForm(p => ({ ...p, experience: e.target.value }))}
                      placeholder="Напр: 5"
                    />
                  </div>
                  <div className="form-group">
                    <label>Біографія</label>
                    <textarea
                      value={editForm.bio}
                      onChange={e => setEditForm(p => ({ ...p, bio: e.target.value }))}
                      rows={2}
                      placeholder="Короткий опис тренера"
                    />
                  </div>
                </>
              )}
              <div className="edit-user-info-row">
                <div className="edit-info-chip"><Mail size={13} /> {editUser.email}</div>
                {editUser.joinDate && <div className="edit-info-chip">З нами з {editUser.joinDate}</div>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-modal-cancel" onClick={() => setEditModal(false)}>Скасувати</button>
              <button className="btn-modal-save" onClick={saveEdit}>
                <Save size={15} /> Зберегти
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
