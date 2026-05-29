const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('./backend/node_modules/bcryptjs');

const ADMIN_HASH   = bcrypt.hashSync('admin123',   10);
const TRAINER_HASH = bcrypt.hashSync('trainer123', 10);
const CLIENT_HASH  = bcrypt.hashSync('client123',  10);

initSqlJs().then(SQL => {
  const db = new SQL.Database();

  // ─── SCHEMA ─────────────────────────────────────────────────────────────────
  db.run(`PRAGMA journal_mode=WAL;`);

  db.run(`
    CREATE TABLE users (
      id                TEXT PRIMARY KEY,
      name              TEXT NOT NULL,
      email             TEXT NOT NULL UNIQUE,
      password          TEXT NOT NULL,
      role              TEXT NOT NULL,
      phone             TEXT DEFAULT '',
      join_date         TEXT NOT NULL,
      avatar            TEXT DEFAULT '',
      active            INTEGER NOT NULL DEFAULT 1,
      membership        TEXT DEFAULT NULL,
      membership_expiry TEXT DEFAULT NULL,
      trainer_id        TEXT DEFAULT NULL,
      specialization    TEXT DEFAULT NULL,
      bio               TEXT DEFAULT NULL,
      experience        INTEGER DEFAULT NULL,
      rating            REAL DEFAULT NULL
    );
  `);

  db.run(`
    CREATE TABLE trainer_clients (
      trainer_id TEXT NOT NULL,
      client_id  TEXT NOT NULL,
      PRIMARY KEY (trainer_id, client_id)
    );
  `);

  db.run(`
    CREATE TABLE classes (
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
  `);

  db.run(`
    CREATE TABLE bookings (
      id           TEXT PRIMARY KEY,
      user_id      TEXT NOT NULL,
      class_id     TEXT NOT NULL,
      class_name   TEXT NOT NULL,
      trainer_name TEXT NOT NULL,
      day          TEXT NOT NULL,
      time         TEXT NOT NULL,
      room         TEXT NOT NULL DEFAULT '',
      status       TEXT NOT NULL DEFAULT 'confirmed',
      booked_at    TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE memberships (
      type     TEXT PRIMARY KEY,
      name     TEXT NOT NULL,
      price    INTEGER NOT NULL,
      color    TEXT NOT NULL,
      features TEXT NOT NULL
    );
  `);

  // ─── USERS ──────────────────────────────────────────────────────────────────
  const insertUser = db.prepare(`
    INSERT INTO users (id,name,email,password,role,phone,join_date,avatar,active,
                       membership,membership_expiry,trainer_id,specialization,bio,experience,rating)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `);

  const usersData = [
    ['1','Адміністратор',    'admin@fitclub.com',   ADMIN_HASH,   'admin',  '+380 50 000 0001','2023-01-01','',1, null,null,null, null,null,null,null],
    ['2','Іван Коваленко',   'ivan@fitclub.com',    TRAINER_HASH, 'trainer','+380 50 111 1111','2023-02-15','',1, null,null,null,
      'Йога та Пілатес',
      'Сертифікований інструктор з йоги з 8-річним досвідом. Спеціалізуюся на хатха-йозі та флоу-практиках. Мій підхід — гармонія тіла й розуму.',
      8, 4.9],
    ['3','Марія Петренко',   'maria@fitclub.com',   TRAINER_HASH, 'trainer','+380 50 222 2222','2023-03-10','',1, null,null,null,
      'CrossFit та HIIT',
      'Призерка національних змагань з CrossFit, тренер з 5-річним стажем. Доможу досягти максимальних результатів у найкоротший термін!',
      5, 4.8],
    ['4','Олексій Мельник',  'oleksiy@fitclub.com', TRAINER_HASH, 'trainer','+380 50 333 3333','2023-04-20','',1, null,null,null,
      'Силові тренування',
      'Майстер спорту з важкої атлетики, 10 років тренерської практики. Спеціалізуюся на силових тренуваннях та корекції фігури.',
      10, 4.7],
    ['5','Олена Сидоренко',  'client@fitclub.com',  CLIENT_HASH,  'client', '+380 50 444 4444','2024-01-15','',1,'premium',  '2025-01-15','2', null,null,null,null],
    ['6','Дмитро Кравченко', 'dmytro@fitclub.com',  CLIENT_HASH,  'client', '+380 50 555 5555','2024-02-01','',1,'basic',    '2025-02-01','2', null,null,null,null],
    ['7','Тетяна Гончар',    'tetiana@fitclub.com', CLIENT_HASH,  'client', '+380 50 666 6666','2024-03-01','',1,'standard', '2025-06-01','3', null,null,null,null],
  ];

  usersData.forEach(row => insertUser.run(row));
  insertUser.free();

  // ─── TRAINER CLIENTS ────────────────────────────────────────────────────────
  const insertTC = db.prepare(`INSERT INTO trainer_clients VALUES (?,?)`);
  [['2','5'],['2','6'],['3','7']].forEach(r => insertTC.run(r));
  insertTC.free();

  // ─── CLASSES ────────────────────────────────────────────────────────────────
  const insertClass = db.prepare(`
    INSERT INTO classes (id,name,description,trainer_id,trainer_name,day,time,duration,capacity,enrolled,category,level,room)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
  `);

  const classesData = [
    ['1', 'Ранкова Йога',               'Розслаблюючий урок йоги для початку дня. Підходить для всіх рівнів підготовки.',                 '2','Іван Коваленко', 'Понеділок','08:00',60,15, 8,'yoga',    'Початковий','Зал 1'],
    ['2', 'CrossFit Інтенсив',          'Інтенсивне функціональне тренування для максимального результату.',                               '3','Марія Петренко', 'Понеділок','10:00',45,12,10,'crossfit','Просунутий','Зал CrossFit'],
    ['3', 'Силове тренування',          "Комплексне силове тренування для набору м'язової маси та сили.",                                  '4','Олексій Мельник','Вівторок', '09:00',75,10, 6,'strength','Середній',  'Тренажерний зал'],
    ['4', 'Вечірня Йога',               'Розслаблення та відновлення після напруженого дня.',                                              '2','Іван Коваленко', 'Вівторок', '19:00',60,15,12,'yoga',    'Для всіх',  'Зал 1'],
    ['5', 'HIIT Тренування',            'Висока інтенсивність, максимальне спалювання калорій за 45 хвилин.',                              '3','Марія Петренко', 'Середа',   '07:30',45,20,15,'hiit',    'Середній',  'Аеробний зал'],
    ['6', 'Пілатес',                    "Зміцнення м'язів кора, покращення постави та гнучкості.",                                         '2','Іван Коваленко', 'Середа',   '11:00',60,12, 9,'pilates', 'Початковий','Зал 2'],
    ['7', 'Важка атлетика',             'Олімпійські підйоми та техніка роботи зі штангою під керівництвом майстра спорту.',               '4','Олексій Мельник',"Четвер",   '10:00',90, 8, 5,'strength','Просунутий','Тренажерний зал'],
    ['8', 'CrossFit для початківців',   'Введення в CrossFit: базові рухи, техніка безпеки, перші результати.',                            '3','Марія Петренко', 'Четвер',   '17:00',60,15, 7,'crossfit','Початковий','Зал CrossFit'],
    ['9', 'Ранкова зарядка',            'Легке пробудження тіла та заряд енергії на весь день.',                                           '2','Іван Коваленко', "П'ятниця", '07:00',30,20,11,'yoga',    'Для всіх',  'Аеробний зал'],
    ['10','Кругове тренування',         'Комплексне тренування всього тіла з власною вагою — ефективно і доступно.',                       '4','Олексій Мельник',"П'ятниця", '18:00',60,15,13,'hiit',    'Середній',  'Аеробний зал'],
    ['11','Стретчинг та відновлення',   'Глибока розтяжка та міофасціальний реліз для відновлення після тренувань.',                       '2','Іван Коваленко', 'Субота',   '10:00',60,15, 6,'yoga',    'Для всіх',  'Зал 1'],
    ['12','CrossFit Відкрите тренування','Відкрите тренування для всіх бажаючих. Принеси друга!',                                          '3','Марія Петренко', 'Субота',   '11:00',60,25,18,'crossfit','Для всіх',  'Зал CrossFit'],
  ];

  classesData.forEach(row => insertClass.run(row));
  insertClass.free();

  // ─── BOOKINGS ───────────────────────────────────────────────────────────────
  const insertBooking = db.prepare(`
    INSERT INTO bookings (id,user_id,class_id,class_name,trainer_name,day,time,room,status,booked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?)
  `);

  const bookingsData = [
    ['1','5','1', 'Ранкова Йога',    'Іван Коваленко', 'Понеділок','08:00','Зал 1',        'confirmed','2024-03-01T10:00:00Z'],
    ['2','5','4', 'Вечірня Йога',    'Іван Коваленко', 'Вівторок', '19:00','Зал 1',        'confirmed','2024-03-01T10:05:00Z'],
    ['3','6','1', 'Ранкова Йога',    'Іван Коваленко', 'Понеділок','08:00','Зал 1',        'confirmed','2024-03-02T09:00:00Z'],
    ['4','7','5', 'HIIT Тренування', 'Марія Петренко', 'Середа',   '07:30','Аеробний зал', 'confirmed','2024-03-03T08:00:00Z'],
  ];

  bookingsData.forEach(row => insertBooking.run(row));
  insertBooking.free();

  // ─── MEMBERSHIPS ────────────────────────────────────────────────────────────
  const insertMbr = db.prepare(`INSERT INTO memberships VALUES (?,?,?,?,?)`);

  const mbrData = [
    ['basic',    'Базовий',  500,  '#60A5FA', JSON.stringify(['Тренажерний зал (пн-пт)','2 групових заняття/тиждень','Роздягальня та душ','Консультація тренера 1 раз'])],
    ['standard', 'Стандарт', 900,  '#A78BFA', JSON.stringify(['Тренажерний зал (7 днів)','5 групових занять/тиждень','Роздягальня та душ','Сауна','Консультація тренера 2 рази'])],
    ['premium',  'Преміум',  1500, '#CAFF33', JSON.stringify(['Тренажерний зал (7 днів)','Необмежені групові заняття','Роздягальня та душ','Сауна та джакузі','Персональний тренер (2 рази/тиждень)','Індивідуальна програма харчування'])],
  ];

  mbrData.forEach(row => insertMbr.run(row));
  insertMbr.free();

  // ─── EXPORT ─────────────────────────────────────────────────────────────────
  const data = db.export();
  const outPath = path.join(__dirname, 'fitclub.db');
  fs.writeFileSync(outPath, Buffer.from(data));
  db.close();

  const size = fs.statSync(outPath).size;
  console.log(`\n✅ База даних створена: fitclub.db`);
  console.log(`   Розмір: ${(size / 1024).toFixed(1)} KB\n`);
  console.log('📋 Таблиці та записи:');
  console.log('   users           — 7  (1 адмін, 3 тренери, 3 клієнти)');
  console.log('   trainer_clients — 3  (зв\'язки тренер↔клієнт)');
  console.log('   classes         — 12 (заняття по всім дням)');
  console.log('   bookings        — 4  (тестові записи)');
  console.log('   memberships     — 3  (базовий / стандарт / преміум)\n');
  console.log('🔑 Облікові дані:');
  console.log('   admin@fitclub.com   / admin123   (адмін)');
  console.log('   ivan@fitclub.com    / trainer123 (тренер)');
  console.log('   client@fitclub.com  / client123  (клієнт)\n');
  console.log('📤 Завантаж fitclub.db на https://app.turso.tech/');
  console.log('   New Database → Upload SQLite File → обери fitclub.db\n');
});
