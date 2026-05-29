import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "fitclub.db")

ADMIN_HASH   = "$2a$10$8/MNY3yoKZx3/B48U5JV7udqiVTPx6Sqfp0ywWh/5ddFAD71A6KGm"
TRAINER_HASH = "$2a$10$y5Y71ntDRW/EQnue.4yXLO/.y9OClB44x8fKrTKHV6ippSGICBWOa"
CLIENT_HASH  = "$2a$10$vfzmjbdN7Qh1GTxQBBwDW.yGcGoP4dzxYcJhvLP4i0AcSJju/70xa"

conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()

# ─── SCHEMA ───────────────────────────────────────────────────────────────────

cur.executescript("""
PRAGMA journal_mode=WAL;

CREATE TABLE IF NOT EXISTS users (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  email             TEXT NOT NULL UNIQUE,
  password          TEXT NOT NULL,
  role              TEXT NOT NULL CHECK(role IN ('admin','trainer','client')),
  phone             TEXT DEFAULT '',
  join_date         TEXT NOT NULL,
  avatar            TEXT DEFAULT '',
  active            INTEGER NOT NULL DEFAULT 1,
  -- client-only
  membership        TEXT DEFAULT NULL,
  membership_expiry TEXT DEFAULT NULL,
  trainer_id        TEXT DEFAULT NULL,
  -- trainer-only
  specialization    TEXT DEFAULT NULL,
  bio               TEXT DEFAULT NULL,
  experience        INTEGER DEFAULT NULL,
  rating            REAL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS trainer_clients (
  trainer_id TEXT NOT NULL,
  client_id  TEXT NOT NULL,
  PRIMARY KEY (trainer_id, client_id)
);

CREATE TABLE IF NOT EXISTS classes (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  description  TEXT DEFAULT '',
  trainer_id   TEXT NOT NULL,
  trainer_name TEXT NOT NULL,
  day          TEXT NOT NULL,
  time         TEXT NOT NULL,
  duration     INTEGER NOT NULL DEFAULT 60,
  capacity     INTEGER NOT NULL DEFAULT 15,
  enrolled     INTEGER NOT NULL DEFAULT 0,
  category     TEXT NOT NULL DEFAULT 'other',
  level        TEXT NOT NULL DEFAULT 'Для всіх',
  room         TEXT NOT NULL DEFAULT 'Зал 1'
);

CREATE TABLE IF NOT EXISTS bookings (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  class_id    TEXT NOT NULL,
  class_name  TEXT NOT NULL,
  trainer_name TEXT NOT NULL,
  day         TEXT NOT NULL,
  time        TEXT NOT NULL,
  room        TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'confirmed',
  booked_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS memberships (
  type     TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  price    INTEGER NOT NULL,
  color    TEXT NOT NULL,
  features TEXT NOT NULL   -- JSON array stored as text
);
""")

# ─── USERS ────────────────────────────────────────────────────────────────────

users = [
  ("1", "Адміністратор",    "admin@fitclub.com",   ADMIN_HASH,   "admin",   "+380 50 000 0001", "2023-01-01", "", 1, None, None, None, None, None, None, None),
  ("2", "Іван Коваленко",   "ivan@fitclub.com",    TRAINER_HASH, "trainer", "+380 50 111 1111", "2023-02-15", "", 1, None, None, None, "Йога та Пілатес",   "Сертифікований інструктор з йоги з 8-річним досвідом. Спеціалізуюся на хатха-йозі та флоу-практиках. Мій підхід — гармонія тіла й розуму.", 8, 4.9),
  ("3", "Марія Петренко",   "maria@fitclub.com",   TRAINER_HASH, "trainer", "+380 50 222 2222", "2023-03-10", "", 1, None, None, None, "CrossFit та HIIT",  "Призерка національних змагань з CrossFit, тренер з 5-річним стажем. Доможу досягти максимальних результатів у найкоротший термін!", 5, 4.8),
  ("4", "Олексій Мельник",  "oleksiy@fitclub.com", TRAINER_HASH, "trainer", "+380 50 333 3333", "2023-04-20", "", 1, None, None, None, "Силові тренування", "Майстер спорту з важкої атлетики, 10 років тренерської практики. Спеціалізуюся на силових тренуваннях та корекції фігури.", 10, 4.7),
  ("5", "Олена Сидоренко",  "client@fitclub.com",  CLIENT_HASH,  "client",  "+380 50 444 4444", "2024-01-15", "", 1, "premium",  "2025-01-15", "2", None, None, None, None),
  ("6", "Дмитро Кравченко", "dmytro@fitclub.com",  CLIENT_HASH,  "client",  "+380 50 555 5555", "2024-02-01", "", 1, "basic",    "2025-02-01", "2", None, None, None, None),
  ("7", "Тетяна Гончар",    "tetiana@fitclub.com", CLIENT_HASH,  "client",  "+380 50 666 6666", "2024-03-01", "", 1, "standard", "2025-06-01", "3", None, None, None, None),
]

cur.executemany("""
INSERT OR IGNORE INTO users
  (id, name, email, password, role, phone, join_date, avatar, active,
   membership, membership_expiry, trainer_id,
   specialization, bio, experience, rating)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
""", users)

# ─── TRAINER CLIENTS ──────────────────────────────────────────────────────────

trainer_clients = [
  ("2", "5"),
  ("2", "6"),
  ("3", "7"),
]
cur.executemany("INSERT OR IGNORE INTO trainer_clients (trainer_id, client_id) VALUES (?,?)", trainer_clients)

# ─── CLASSES ──────────────────────────────────────────────────────────────────

classes = [
  ("1",  "Ранкова Йога",              "Розслаблюючий урок йоги для початку дня. Підходить для всіх рівнів підготовки.",                          "2", "Іван Коваленко",  "Понеділок", "08:00", 60, 15, 8,  "yoga",     "Початковий",  "Зал 1"),
  ("2",  "CrossFit Інтенсив",         "Інтенсивне функціональне тренування для максимального результату.",                                        "3", "Марія Петренко",  "Понеділок", "10:00", 45, 12, 10, "crossfit", "Просунутий",  "Зал CrossFit"),
  ("3",  "Силове тренування",         "Комплексне силове тренування для набору м'язової маси та сили.",                                           "4", "Олексій Мельник", "Вівторок",  "09:00", 75, 10, 6,  "strength", "Середній",    "Тренажерний зал"),
  ("4",  "Вечірня Йога",              "Розслаблення та відновлення після напруженого дня.",                                                       "2", "Іван Коваленко",  "Вівторок",  "19:00", 60, 15, 12, "yoga",     "Для всіх",    "Зал 1"),
  ("5",  "HIIT Тренування",           "Висока інтенсивність, максимальне спалювання калорій за 45 хвилин.",                                       "3", "Марія Петренко",  "Середа",    "07:30", 45, 20, 15, "hiit",     "Середній",    "Аеробний зал"),
  ("6",  "Пілатес",                   "Зміцнення м'язів кора, покращення постави та гнучкості.",                                                  "2", "Іван Коваленко",  "Середа",    "11:00", 60, 12, 9,  "pilates",  "Початковий",  "Зал 2"),
  ("7",  "Важка атлетика",            "Олімпійські підйоми та техніка роботи зі штангою під керівництвом майстра спорту.",                        "4", "Олексій Мельник", "Четвер",    "10:00", 90, 8,  5,  "strength", "Просунутий",  "Тренажерний зал"),
  ("8",  "CrossFit для початківців",  "Введення в CrossFit: базові рухи, техніка безпеки, перші результати.",                                     "3", "Марія Петренко",  "Четвер",    "17:00", 60, 15, 7,  "crossfit", "Початковий",  "Зал CrossFit"),
  ("9",  "Ранкова зарядка",           "Легке пробудження тіла та заряд енергії на весь день.",                                                    "2", "Іван Коваленко",  "П'ятниця",  "07:00", 30, 20, 11, "yoga",     "Для всіх",    "Аеробний зал"),
  ("10", "Кругове тренування",        "Комплексне тренування всього тіла з власною вагою — ефективно і доступно.",                                "4", "Олексій Мельник", "П'ятниця",  "18:00", 60, 15, 13, "hiit",     "Середній",    "Аеробний зал"),
  ("11", "Стретчинг та відновлення",  "Глибока розтяжка та міофасціальний реліз для відновлення після тренувань.",                                "2", "Іван Коваленко",  "Субота",    "10:00", 60, 15, 6,  "yoga",     "Для всіх",    "Зал 1"),
  ("12", "CrossFit Відкрите тренування", "Відкрите тренування для всіх бажаючих. Принеси друга!",                                                 "3", "Марія Петренко",  "Субота",    "11:00", 60, 25, 18, "crossfit", "Для всіх",    "Зал CrossFit"),
]

cur.executemany("""
INSERT OR IGNORE INTO classes
  (id, name, description, trainer_id, trainer_name, day, time,
   duration, capacity, enrolled, category, level, room)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
""", classes)

# ─── BOOKINGS ─────────────────────────────────────────────────────────────────

bookings = [
  ("1", "5", "1",  "Ранкова Йога",    "Іван Коваленко",  "Понеділок", "08:00", "Зал 1",         "confirmed", "2024-03-01T10:00:00Z"),
  ("2", "5", "4",  "Вечірня Йога",    "Іван Коваленко",  "Вівторок",  "19:00", "Зал 1",         "confirmed", "2024-03-01T10:05:00Z"),
  ("3", "6", "1",  "Ранкова Йога",    "Іван Коваленко",  "Понеділок", "08:00", "Зал 1",         "confirmed", "2024-03-02T09:00:00Z"),
  ("4", "7", "5",  "HIIT Тренування", "Марія Петренко",  "Середа",    "07:30", "Аеробний зал",  "confirmed", "2024-03-03T08:00:00Z"),
]

cur.executemany("""
INSERT OR IGNORE INTO bookings
  (id, user_id, class_id, class_name, trainer_name, day, time, room, status, booked_at)
VALUES (?,?,?,?,?,?,?,?,?,?)
""", bookings)

# ─── MEMBERSHIPS ──────────────────────────────────────────────────────────────

memberships = [
  ("basic",    "Базовий",  500,  "#60A5FA", '["Тренажерний зал (пн-пт)","2 групових заняття/тиждень","Роздягальня та душ","Консультація тренера 1 раз"]'),
  ("standard", "Стандарт", 900,  "#A78BFA", '["Тренажерний зал (7 днів)","5 групових занять/тиждень","Роздягальня та душ","Сауна","Консультація тренера 2 рази"]'),
  ("premium",  "Преміум",  1500, "#CAFF33", '["Тренажерний зал (7 днів)","Необмежені групові заняття","Роздягальня та душ","Сауна та джакузі","Персональний тренер (2 рази/тиждень)","Індивідуальна програма харчування"]'),
]

cur.executemany("""
INSERT OR IGNORE INTO memberships (type, name, price, color, features)
VALUES (?,?,?,?,?)
""", memberships)

conn.commit()
conn.close()

print(f"✅ База даних створена: {DB_PATH}")
print(f"   Розмір: {os.path.getsize(DB_PATH)} байт")
print()
print("📋 Таблиці:")
print("   - users        (7 записів)")
print("   - trainer_clients (3 записи)")
print("   - classes      (12 занять)")
print("   - bookings     (4 бронювання)")
print("   - memberships  (3 плани)")
print()
print("🔑 Облікові дані:")
print("   admin@fitclub.com   / admin123")
print("   ivan@fitclub.com    / trainer123")
print("   client@fitclub.com  / client123")
