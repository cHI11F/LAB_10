import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'
import {
  ArrowRight, Star, Users, Dumbbell, Calendar, Trophy,
  Zap, Heart, Shield, ChevronRight
} from 'lucide-react'

const CATEGORY_ICONS = {
  yoga: '🧘',
  crossfit: '🏋️',
  hiit: '⚡',
  strength: '💪',
  pilates: '🌀',
  other: '🎯'
}

export default function HomePage() {
  const { user } = useAuth()
  const [trainers, setTrainers] = useState([])
  const [memberships, setMemberships] = useState([])
  const [classes, setClasses] = useState([])
  const [loadingStats, setLoadingStats] = useState(true)
  const [publicStats] = useState({ members: '500+', trainers: '12+', classes: '30+', years: '5+' })

  useEffect(() => {
    Promise.all([
      api.get('/trainers').then(r => setTrainers(r.data.slice(0, 3))),
      api.get('/memberships').then(r => setMemberships(r.data)),
      api.get('/classes').then(r => setClasses(r.data.slice(0, 6)))
    ]).finally(() => setLoadingStats(false))
  }, [])

  return (
    <div className="page-home">
      {/* ─── HERO ─────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-bg-grid" />
        <div className="container hero-content">
          <div className="hero-badge">
            <Zap size={14} color="#CAFF33" />
            <span>Найкращий фітнес-клуб міста</span>
          </div>
          <h1 className="hero-title">
            Зроби своє тіло<br />
            <span className="accent-text">шедевром</span>
          </h1>
          <p className="hero-sub">
            Сучасне обладнання, досвідчені тренери та програми для будь-якого рівня підготовки.
            Досягни своєї мети разом з FitClub.
          </p>
          <div className="hero-btns">
            {user ? (
              <Link to="/schedule" className="btn-accent-lg">
                Переглянути розклад <ArrowRight size={18} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-accent-lg">
                  Почати зараз <ArrowRight size={18} />
                </Link>
                <Link to="/trainers" className="btn-outline-lg">
                  Наші тренери
                </Link>
              </>
            )}
          </div>
          <div className="hero-stats">
            {[
              { val: publicStats.members, label: 'Учасників' },
              { val: publicStats.trainers, label: 'Тренерів' },
              { val: publicStats.classes, label: 'Занять/тиждень' },
              { val: publicStats.years, label: 'Років досвіду' }
            ].map(s => (
              <div key={s.label} className="hero-stat">
                <span className="stat-val">{s.val}</span>
                <span className="stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURES ────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-tag">Чому ми</span>
            <h2 className="section-title">Все для твого результату</h2>
          </div>
          <div className="features-grid">
            {[
              { icon: <Trophy size={28} color="#CAFF33" />, title: 'Топ тренери', desc: 'Майстри спорту та сертифіковані тренери з багаторічним досвідом' },
              { icon: <Dumbbell size={28} color="#A78BFA" />, title: 'Сучасне обладнання', desc: 'Тренажери провідних світових брендів та просторі зали' },
              { icon: <Calendar size={28} color="#60A5FA" />, title: 'Гнучкий розклад', desc: 'Понад 30 групових занять щотижня в зручний для тебе час' },
              { icon: <Heart size={28} color="#FF4D6D" />, title: 'Підтримка 24/7', desc: 'Відстеження прогресу, персональні програми та постійна підтримка' },
              { icon: <Users size={28} color="#CAFF33" />, title: 'Спільнота', desc: 'Приєднуйся до команди однодумців, яка надихає та мотивує' },
              { icon: <Shield size={28} color="#A78BFA" />, title: 'Безпека', desc: 'Всі тренування проводяться під наглядом кваліфікованих інструкторів' }
            ].map(f => (
              <div key={f.title} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CLASSES PREVIEW ──────────────────────────────────────── */}
      <section className="section section-dark">
        <div className="container">
          <div className="section-head">
            <span className="section-tag">Програми</span>
            <h2 className="section-title">Найближчі заняття</h2>
          </div>
          {loadingStats ? (
            <div className="loading-row">
              {[1,2,3,4,5,6].map(i => <div key={i} className="skeleton-card" />)}
            </div>
          ) : (
            <div className="classes-preview-grid">
              {classes.map(cls => (
                <div key={cls.id} className="class-preview-card">
                  <div className="class-preview-top">
                    <span className="class-emoji">{CATEGORY_ICONS[cls.category] || '🎯'}</span>
                    <span className="class-day-badge">{cls.day}</span>
                  </div>
                  <h4>{cls.name}</h4>
                  <p className="class-meta-row">
                    <span>{cls.time}</span>
                    <span>{cls.duration} хв</span>
                    <span>{cls.level}</span>
                  </p>
                  <div className="class-trainer-row">
                    <div className="mini-avatar">{cls.trainerName.charAt(0)}</div>
                    <span>{cls.trainerName}</span>
                  </div>
                  <div className="class-capacity-bar">
                    <div
                      className="class-capacity-fill"
                      style={{ width: `${Math.min((cls.enrolled / cls.capacity) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="class-spots">{cls.capacity - cls.enrolled} місць вільно</p>
                </div>
              ))}
            </div>
          )}
          <div className="section-cta">
            <Link to="/schedule" className="btn-outline-lg">
              Повний розклад <ChevronRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── TRAINERS ────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-tag">Команда</span>
            <h2 className="section-title">Наші тренери</h2>
          </div>
          {loadingStats ? (
            <div className="loading-row">
              {[1,2,3].map(i => <div key={i} className="skeleton-card tall" />)}
            </div>
          ) : (
            <div className="trainers-preview-grid">
              {trainers.map(trainer => (
                <div key={trainer.id} className="trainer-preview-card">
                  <div className="trainer-avatar-lg">
                    {trainer.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                  </div>
                  <h3>{trainer.name}</h3>
                  <p className="trainer-spec">{trainer.specialization}</p>
                  <div className="trainer-meta">
                    <span>⭐ {trainer.rating}</span>
                    <span>{trainer.experience} років досвіду</span>
                    <span>{trainer.clientCount} клієнтів</span>
                  </div>
                  <p className="trainer-bio-short">
                    {trainer.bio?.slice(0, 90)}...
                  </p>
                </div>
              ))}
            </div>
          )}
          <div className="section-cta">
            <Link to="/trainers" className="btn-outline-lg">
              Всі тренери <ChevronRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── PRICING ─────────────────────────────────────────────── */}
      <section className="section section-dark" id="pricing">
        <div className="container">
          <div className="section-head">
            <span className="section-tag">Абонементи</span>
            <h2 className="section-title">Обери свій план</h2>
            <p className="section-sub">Без прихованих платежів. Скасування в будь-який час.</p>
          </div>
          <div className="pricing-grid">
            {memberships.map((m, i) => (
              <div key={m.type} className={`pricing-card ${i === 2 ? 'pricing-featured' : ''}`}>
                {i === 2 && <div className="pricing-popular">Популярний</div>}
                <div className="pricing-header" style={{ borderColor: m.color }}>
                  <h3 style={{ color: m.color }}>{m.name}</h3>
                  <div className="pricing-price">
                    <span className="price-amount">{m.price}</span>
                    <span className="price-unit">грн/міс</span>
                  </div>
                </div>
                <ul className="pricing-features">
                  {m.features.map(f => (
                    <li key={f}>
                      <span style={{ color: m.color }}>✓</span> {f}
                    </li>
                  ))}
                </ul>
                <Link to={user ? '/profile' : '/register'} className="btn-pricing" style={{ background: i === 2 ? '#CAFF33' : 'transparent', color: i === 2 ? '#000' : '#fff', borderColor: m.color }}>
                  {user ? 'Обрати план' : 'Почати'}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA BANNER ──────────────────────────────────────────── */}
      {!user && (
        <section className="section cta-section">
          <div className="container">
            <div className="cta-banner">
              <div className="cta-text">
                <h2>Готовий почати?</h2>
                <p>Перші 7 днів безкоштовно. Без зобов'язань.</p>
              </div>
              <Link to="/register" className="btn-accent-lg">
                Зареєструватися безкоштовно <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
