import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'
import { Clock, Users, MapPin, CheckCircle, AlertCircle, Filter } from 'lucide-react'

const DAYS = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П\'ятниця', 'Субота']
const CATEGORIES = [
  { value: 'all', label: 'Всі' },
  { value: 'yoga', label: 'Йога' },
  { value: 'crossfit', label: 'CrossFit' },
  { value: 'hiit', label: 'HIIT' },
  { value: 'strength', label: 'Силові' },
  { value: 'pilates', label: 'Пілатес' }
]

const CATEGORY_COLORS = {
  yoga: '#A78BFA',
  crossfit: '#FF4D6D',
  hiit: '#FF9A3C',
  strength: '#60A5FA',
  pilates: '#CAFF33',
  other: '#888'
}

const CATEGORY_ICONS = {
  yoga: '🧘',
  crossfit: '🏋️',
  hiit: '⚡',
  strength: '💪',
  pilates: '🌀',
  other: '🎯'
}

export default function SchedulePage() {
  const { user } = useAuth()
  const [classes, setClasses] = useState([])
  const [bookings, setBookings] = useState([])
  const [activeDay, setActiveDay] = useState(DAYS[0])
  const [activeCategory, setActiveCategory] = useState('all')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [bookingId, setBookingId] = useState(null)

  useEffect(() => {
    const today = new Date().getDay()
    const dayMap = [0, 0, 1, 2, 3, 4, 5]
    const idx = dayMap[today] ?? 0
    setActiveDay(DAYS[idx])

    const fetchData = async () => {
      try {
        const [cr] = await Promise.all([api.get('/classes')])
        setClasses(cr.data)
        if (user) {
          const br = await api.get('/bookings')
          setBookings(br.data)
        }
      } catch {}
      finally { setLoading(false) }
    }
    fetchData()
  }, [user])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const isBooked = classId => bookings.some(b => b.classId === classId)

  const handleBook = async cls => {
    if (!user) { showToast('Увійдіть, щоб записатися на заняття', 'error'); return }
    if (user.role !== 'client') { showToast('Запис доступний лише для клієнтів', 'error'); return }
    setBookingId(cls.id)
    try {
      const { data } = await api.post('/bookings', { classId: cls.id })
      setBookings(p => [...p, data])
      setClasses(prev => prev.map(c => c.id === cls.id ? { ...c, enrolled: c.enrolled + 1 } : c))
      showToast(`Ви записані на "${cls.name}"! ✓`)
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка запису', 'error')
    } finally {
      setBookingId(null)
    }
  }

  const handleCancel = async cls => {
    const booking = bookings.find(b => b.classId === cls.id)
    if (!booking) return
    setBookingId(cls.id)
    try {
      await api.delete(`/bookings/${booking.id}`)
      setBookings(p => p.filter(b => b.id !== booking.id))
      setClasses(prev => prev.map(c => c.id === cls.id ? { ...c, enrolled: Math.max(0, c.enrolled - 1) } : c))
      showToast(`Запис на "${cls.name}" скасовано`)
    } catch (err) {
      showToast(err.response?.data?.error || 'Помилка', 'error')
    } finally {
      setBookingId(null)
    }
  }

  const filtered = classes.filter(c =>
    c.day === activeDay &&
    (activeCategory === 'all' || c.category === activeCategory)
  ).sort((a, b) => a.time.localeCompare(b.time))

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
          <h1 className="page-title">Розклад занять</h1>
          <p className="page-sub">Оберіть зручний день та запишіться на тренування</p>
        </div>
      </div>

      <div className="container section">
        {/* ─── Day Tabs ─────────────────────────────────── */}
        <div className="schedule-days">
          {DAYS.map(day => (
            <button
              key={day}
              className={`day-tab ${activeDay === day ? 'active' : ''}`}
              onClick={() => setActiveDay(day)}
            >
              {day}
              <span className="day-count">
                {classes.filter(c => c.day === day).length}
              </span>
            </button>
          ))}
        </div>

        {/* ─── Category Filter ───────────────────────────── */}
        <div className="category-filter">
          <Filter size={15} color="#888" />
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              className={`cat-btn ${activeCategory === cat.value ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.value)}
              style={activeCategory === cat.value && cat.value !== 'all'
                ? { background: CATEGORY_COLORS[cat.value] + '22', color: CATEGORY_COLORS[cat.value], borderColor: CATEGORY_COLORS[cat.value] }
                : {}
              }
            >
              {cat.value !== 'all' && CATEGORY_ICONS[cat.value]} {cat.label}
            </button>
          ))}
        </div>

        {/* ─── Classes ──────────────────────────────────── */}
        {loading ? (
          <div className="classes-grid">
            {[1,2,3,4].map(i => <div key={i} className="skeleton-card" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <span>🗓️</span>
            <h3>Занять не знайдено</h3>
            <p>У {activeDay} за обраним фільтром немає занять</p>
          </div>
        ) : (
          <div className="classes-grid">
            {filtered.map(cls => {
              const booked = isBooked(cls.id)
              const full = cls.enrolled >= cls.capacity
              const pct = Math.min((cls.enrolled / cls.capacity) * 100, 100)
              const isBooking = bookingId === cls.id
              const color = CATEGORY_COLORS[cls.category] || '#888'

              return (
                <div key={cls.id} className={`class-card ${booked ? 'booked' : ''} ${full && !booked ? 'full' : ''}`}>
                  <div className="class-card-accent" style={{ background: color }} />
                  <div className="class-card-header">
                    <span className="class-icon">{CATEGORY_ICONS[cls.category]}</span>
                    <span className="class-level" style={{ color }}>{cls.level}</span>
                  </div>
                  <h3 className="class-name">{cls.name}</h3>
                  <p className="class-desc">{cls.description}</p>

                  <div className="class-details">
                    <div className="class-detail">
                      <Clock size={14} color="#888" />
                      <span>{cls.time} · {cls.duration} хв</span>
                    </div>
                    <div className="class-detail">
                      <MapPin size={14} color="#888" />
                      <span>{cls.room}</span>
                    </div>
                    <div className="class-detail">
                      <Users size={14} color="#888" />
                      <span>{cls.enrolled}/{cls.capacity} місць</span>
                    </div>
                  </div>

                  <div className="class-trainer">
                    <div className="mini-avatar">{cls.trainerName.charAt(0)}</div>
                    <span>{cls.trainerName}</span>
                  </div>

                  <div className="capacity-bar-wrap">
                    <div className="capacity-bar">
                      <div
                        className="capacity-fill"
                        style={{ width: `${pct}%`, background: pct > 80 ? '#FF4D6D' : color }}
                      />
                    </div>
                    <span className="capacity-label" style={{ color: pct > 80 ? '#FF4D6D' : '#888' }}>
                      {cls.capacity - cls.enrolled} вільно
                    </span>
                  </div>

                  {user?.role === 'client' ? (
                    booked ? (
                      <button
                        className="btn-cancel"
                        onClick={() => handleCancel(cls)}
                        disabled={isBooking}
                      >
                        {isBooking ? <span className="btn-spinner-sm" /> : '✓ Записаний · Скасувати'}
                      </button>
                    ) : (
                      <button
                        className="btn-book"
                        onClick={() => handleBook(cls)}
                        disabled={full || isBooking}
                        style={!full ? { background: color + '22', color, borderColor: color } : {}}
                      >
                        {isBooking ? <span className="btn-spinner-sm" /> : full ? 'Немає місць' : 'Записатися'}
                      </button>
                    )
                  ) : !user ? (
                    <Link to="/login" className="btn-book">
                      Увійти для запису
                    </Link>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
