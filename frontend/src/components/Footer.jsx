import { Link } from 'react-router-dom'
import { Dumbbell, MapPin, Phone, Mail, Instagram, Facebook } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <Dumbbell size={20} color="#CAFF33" />
              <span>FitClub</span>
            </div>
            <p className="footer-desc">
              Твій шлях до ідеальної форми починається тут. Сучасне обладнання, досвідчені тренери, результат гарантовано.
            </p>
            <div className="footer-socials">
              <a href="#" className="social-icon" aria-label="Instagram"><Instagram size={18} /></a>
              <a href="#" className="social-icon" aria-label="Facebook"><Facebook size={18} /></a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Навігація</h4>
            <Link to="/">Головна</Link>
            <Link to="/trainers">Тренери</Link>
            <Link to="/schedule">Розклад</Link>
            <Link to="/register">Реєстрація</Link>
          </div>

          <div className="footer-col">
            <h4>Послуги</h4>
            <span>Йога та Пілатес</span>
            <span>CrossFit</span>
            <span>Силові тренування</span>
            <span>HIIT</span>
            <span>Персональні тренування</span>
          </div>

          <div className="footer-col">
            <h4>Контакти</h4>
            <div className="footer-contact">
              <MapPin size={15} />
              <span>вул. Спортивна 1, Київ</span>
            </div>
            <div className="footer-contact">
              <Phone size={15} />
              <span>+380 44 000 0000</span>
            </div>
            <div className="footer-contact">
              <Mail size={15} />
              <span>info@fitclub.com</span>
            </div>
            <div className="footer-hours">
              <p>Пн–Пт: 06:00–22:00</p>
              <p>Сб–Нд: 08:00–20:00</p>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2024 FitClub. Всі права захищено.</p>
        </div>
      </div>
    </footer>
  )
}
