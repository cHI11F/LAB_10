import { useState, useEffect } from 'react'
import api from '../api/client'
import { Star, Users, Clock, X, ChevronRight } from 'lucide-react'

const SPEC_COLORS = {
  'Йога та Пілатес': '#A78BFA',
  'CrossFit та HIIT': '#FF4D6D',
  'Силові тренування': '#60A5FA'
}

export default function TrainersPage() {
  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [trainerClasses, setTrainerClasses] = useState([])

  useEffect(() => {
    api.get('/trainers')
      .then(r => setTrainers(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const openTrainer = async trainer => {
    setSelected(trainer)
    try {
      const r = await api.get('/classes')
      setTrainerClasses(r.data.filter(c => c.trainerId === trainer.id))
    } catch {
      setTrainerClasses([])
    }
  }

  const closeModal = () => {
    setSelected(null)
    setTrainerClasses([])
  }

  const initials = name => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const AVATAR_COLORS = ['#6C63FF', '#FF6B35', '#00C9A7', '#FF4D6D', '#4CC9F0', '#F9C74F']

  return (
    <div className="page">
      <div className="page-hero-sm">
        <div className="container">
          <h1 className="page-title">Наші тренери</h1>
          <p className="page-sub">Команда сертифікованих професіоналів, готових вести тебе до результату</p>
        </div>
      </div>

      <div className="container section">
        {loading ? (
          <div className="trainers-grid">
            {[1,2,3,4].map(i => <div key={i} className="skeleton-card tall" />)}
          </div>
        ) : (
          <div className="trainers-grid">
            {trainers.map((t, i) => (
              <div key={t.id} className="trainer-card" onClick={() => openTrainer(t)}>
                <div className="trainer-card-top">
                  <div
                    className="trainer-avatar"
                    style={{ background: `linear-gradient(135deg, ${AVATAR_COLORS[i % AVATAR_COLORS.length]}, ${AVATAR_COLORS[(i + 2) % AVATAR_COLORS.length]})` }}
                  >
                    {initials(t.name)}
                  </div>
                  <div className="trainer-rating">
                    <Star size={13} fill="#CAFF33" color="#CAFF33" />
                    <span>{t.rating}</span>
                  </div>
                </div>
                <div className="trainer-card-body">
                  <h3>{t.name}</h3>
                  <p
                    className="trainer-spec-badge"
                    style={{ color: SPEC_COLORS[t.specialization] || '#CAFF33' }}
                  >
                    {t.specialization}
                  </p>
                  <p className="trainer-bio-preview">{t.bio?.slice(0, 100)}...</p>
                  <div className="trainer-card-stats">
                    <div className="trainer-stat">
                      <Clock size={14} />
                      <span>{t.experience} р. досвіду</span>
                    </div>
                    <div className="trainer-stat">
                      <Users size={14} />
                      <span>{t.clientCount} клієнтів</span>
                    </div>
                  </div>
                </div>
                <button className="trainer-card-btn">
                  Детальніше <ChevronRight size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── MODAL ─────────────────────────────────────────────── */}
      {selected && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box trainer-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}><X size={20} /></button>

            <div className="trainer-modal-header">
              <div
                className="trainer-avatar-xl"
                style={{ background: 'linear-gradient(135deg, #6C63FF, #4CC9F0)' }}
              >
                {initials(selected.name)}
              </div>
              <div>
                <h2>{selected.name}</h2>
                <p className="trainer-spec-badge">{selected.specialization}</p>
                <div className="trainer-modal-meta">
                  <span><Star size={14} fill="#CAFF33" color="#CAFF33" /> {selected.rating}</span>
                  <span><Clock size={14} /> {selected.experience} р. досвіду</span>
                  <span><Users size={14} /> {selected.clientCount} клієнтів</span>
                </div>
              </div>
            </div>

            <div className="trainer-modal-bio">
              <h4>Про тренера</h4>
              <p>{selected.bio}</p>
            </div>

            {selected.phone && (
              <div className="trainer-modal-contact">
                <h4>Контакт</h4>
                <p>{selected.phone}</p>
              </div>
            )}

            {trainerClasses.length > 0 && (
              <div className="trainer-modal-classes">
                <h4>Мої заняття</h4>
                <div className="trainer-classes-list">
                  {trainerClasses.map(cls => (
                    <div key={cls.id} className="mini-class-card">
                      <div>
                        <strong>{cls.name}</strong>
                        <p>{cls.day} • {cls.time} • {cls.duration} хв</p>
                      </div>
                      <span className="level-badge">{cls.level}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
