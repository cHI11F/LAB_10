require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const { createClient } = require('@libsql/client');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'fitclub_jwt_secret_2024_xK9mP2nQ';

const db = createClient({
  url:       process.env.TURSO_URL   || 'libsql://fitclub-chi11f.aws-eu-west-1.turso.io',
  authToken: process.env.TURSO_TOKEN || 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3ODAwNTUxNjUsImlkIjoiMDE5ZTczOGMtY2IwMS03ZWJmLTg4M2ItNzJiMjQzMDQwZDdjIiwicmlkIjoiZDc2OGQ2YTItNDFjNy00ZDRmLTkxYzQtNjRjMGM5MDgwMGVkIn0.X3HI6Gcw_2d-uKg5RZHsE8JcQyOTDmttSWrOx_NbzLGr7cuGw1uEC1kXOE8_TqO_u84it-efnmY_hsVbpYZiAg'
});

app.use(cors({ origin: (origin, cb) => cb(null, true), credentials: true }));
app.use(express.json());

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function toUser(row) {
  if (!row) return null;
  const u = { ...row };
  u.active = Boolean(u.active);
  u.joinDate = u.join_date; delete u.join_date;
  u.trainerId = u.trainer_id; delete u.trainer_id;
  u.membershipExpiry = u.membership_expiry; delete u.membership_expiry;
  delete u.password;
  return u;
}

function toUserWithPass(row) {
  if (!row) return null;
  const u = { ...row };
  u.active = Boolean(u.active);
  u.joinDate = u.join_date; delete u.join_date;
  u.trainerId = u.trainer_id; delete u.trainer_id;
  u.membershipExpiry = u.membership_expiry; delete u.membership_expiry;
  return u;
}

function toClass(row) {
  if (!row) return null;
  const c = { ...row };
  c.trainerId = c.trainer_id; delete c.trainer_id;
  c.trainerName = c.trainer_name; delete c.trainer_name;
  return c;
}

function toBooking(row) {
  if (!row) return null;
  const b = { ...row };
  b.userId = b.user_id; delete b.user_id;
  b.classId = b.class_id; delete b.class_id;
  b.trainerName = b.trainer_name; delete b.trainer_name;
  b.className = b.class_name; delete b.class_name;
  b.bookedAt = b.booked_at; delete b.booked_at;
  return b;
}

function toMembership(row) {
  if (!row) return null;
  return { ...row, features: JSON.parse(row.features || '[]') };
}

async function getTrainerClientIds(trainerId) {
  const r = await db.execute({ sql: 'SELECT client_id FROM trainer_clients WHERE trainer_id = ?', args: [trainerId] });
  return r.rows.map(row => row.client_id);
}

async function findUserById(id) {
  const r = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [id] });
  return r.rows[0] || null;
}

async function findUserByEmail(email) {
  const r = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email] });
  return r.rows[0] || null;
}

// ─── MIDDLEWARE ────────────────────────────────────────────────────────────────

const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Токен не надано' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Токен недійсний або прострочений' });
    req.user = user;
    next();
  });
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role))
    return res.status(403).json({ error: 'Недостатньо прав доступу' });
  next();
};

// ─── AUTH ─────────────────────────────────────────────────────────────────────

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'Заповніть всі обов\'язкові поля' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Пароль має бути не менше 6 символів' });

    const existing = await findUserByEmail(email);
    if (existing) return res.status(400).json({ error: 'Цей email вже використовується' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = uuidv4();
    const joinDate = new Date().toISOString().split('T')[0];
    const membershipExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    await db.execute({
      sql: `INSERT INTO users (id,name,email,password,role,phone,join_date,avatar,active,membership,membership_expiry,trainer_id)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [id, name, email, hashedPassword, 'client', phone || '', joinDate, '', 1, 'basic', membershipExpiry, null]
    });

    const newUser = await findUserById(id);
    const token = jwt.sign({ id, email, role: 'client', name }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: toUser(newUser) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await findUserByEmail(email);
    if (!user) return res.status(400).json({ error: 'Невірний email або пароль' });

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(400).json({ error: 'Невірний email або пароль' });
    if (!user.active) return res.status(403).json({ error: 'Акаунт деактивовано. Зверніться до адміністратора.' });

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: toUser(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });
    res.json(toUser(user));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

// ─── PROFILE ──────────────────────────────────────────────────────────────────

app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const user = await findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });
    res.json(toUser(user));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.put('/api/profile', authenticateToken, async (req, res) => {
  try {
    const { password: newPass, role, id, email, ...updates } = req.body;
    const fields = [];
    const args = [];

    if (updates.name)  { fields.push('name = ?');  args.push(updates.name); }
    if (updates.phone !== undefined) { fields.push('phone = ?'); args.push(updates.phone); }
    if (updates.avatar !== undefined) { fields.push('avatar = ?'); args.push(updates.avatar); }

    if (newPass) {
      if (newPass.length < 6) return res.status(400).json({ error: 'Пароль має бути не менше 6 символів' });
      fields.push('password = ?');
      args.push(await bcrypt.hash(newPass, 10));
    }

    if (fields.length > 0) {
      args.push(req.user.id);
      await db.execute({ sql: `UPDATE users SET ${fields.join(', ')} WHERE id = ?`, args });
    }

    const updated = await findUserById(req.user.id);
    res.json(toUser(updated));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

// ─── USERS (admin) ────────────────────────────────────────────────────────────

app.get('/api/users', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const r = await db.execute('SELECT * FROM users');
    res.json(r.rows.map(toUser));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.put('/api/users/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { password, id, email, ...updates } = req.body;
    const fields = Object.keys(updates).map(k => `${k} = ?`);
    const args = [...Object.values(updates), req.params.id];
    if (fields.length > 0) {
      await db.execute({ sql: `UPDATE users SET ${fields.join(', ')} WHERE id = ?`, args });
    }
    const updated = await findUserById(req.params.id);
    if (!updated) return res.status(404).json({ error: 'Користувача не знайдено' });
    res.json(toUser(updated));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.delete('/api/users/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const user = await findUserById(req.params.id);
    if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });
    if (user.role === 'admin') return res.status(403).json({ error: 'Не можна видалити адміністратора' });
    await db.execute({ sql: 'DELETE FROM users WHERE id = ?', args: [req.params.id] });
    res.json({ message: 'Користувача видалено' });
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.patch('/api/users/:id/toggle', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const user = await findUserById(req.params.id);
    if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });
    if (user.role === 'admin') return res.status(403).json({ error: 'Не можна деактивувати адміністратора' });
    await db.execute({ sql: 'UPDATE users SET active = ? WHERE id = ?', args: [user.active ? 0 : 1, req.params.id] });
    const updated = await findUserById(req.params.id);
    res.json(toUser(updated));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.patch('/api/users/:id/membership', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { membership, membershipExpiry } = req.body;
    await db.execute({
      sql: 'UPDATE users SET membership = ?, membership_expiry = ? WHERE id = ?',
      args: [membership, membershipExpiry, req.params.id]
    });
    const updated = await findUserById(req.params.id);
    if (!updated) return res.status(404).json({ error: 'Користувача не знайдено' });
    res.json(toUser(updated));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.patch('/api/users/:id/trainer', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const client = await findUserById(req.params.id);
    if (!client || client.role !== 'client') return res.status(404).json({ error: 'Клієнта не знайдено' });

    const { trainerId } = req.body;

    if (client.trainer_id) {
      await db.execute({
        sql: 'DELETE FROM trainer_clients WHERE trainer_id = ? AND client_id = ?',
        args: [client.trainer_id, client.id]
      });
    }

    if (trainerId) {
      await db.execute({
        sql: 'INSERT OR IGNORE INTO trainer_clients (trainer_id, client_id) VALUES (?, ?)',
        args: [trainerId, client.id]
      });
    }

    await db.execute({
      sql: 'UPDATE users SET trainer_id = ? WHERE id = ?',
      args: [trainerId || null, client.id]
    });

    const updated = await findUserById(client.id);
    res.json(toUser(updated));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

// ─── TRAINERS ─────────────────────────────────────────────────────────────────

app.get('/api/trainers', async (req, res) => {
  try {
    const r = await db.execute("SELECT * FROM users WHERE role = 'trainer' AND active = 1");
    const trainers = await Promise.all(r.rows.map(async row => {
      const clients = await getTrainerClientIds(row.id);
      return { ...toUser(row), clients, clientCount: clients.length };
    }));
    res.json(trainers);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.get('/api/trainers/:id', async (req, res) => {
  try {
    const r = await db.execute({
      sql: "SELECT * FROM users WHERE id = ? AND role = 'trainer'",
      args: [req.params.id]
    });
    const row = r.rows[0];
    if (!row) return res.status(404).json({ error: 'Тренера не знайдено' });
    const clients = await getTrainerClientIds(row.id);
    res.json({ ...toUser(row), clients, clientCount: clients.length });
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.get('/api/trainers/:id/clients', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.id !== req.params.id)
      return res.status(403).json({ error: 'Немає доступу' });

    const r = await db.execute({
      sql: `SELECT u.* FROM users u
            JOIN trainer_clients tc ON u.id = tc.client_id
            WHERE tc.trainer_id = ?`,
      args: [req.params.id]
    });
    res.json(r.rows.map(toUser));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

// ─── CLASSES ──────────────────────────────────────────────────────────────────

app.get('/api/classes', async (req, res) => {
  try {
    const r = await db.execute('SELECT * FROM classes');
    res.json(r.rows.map(toClass));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.get('/api/classes/:id', async (req, res) => {
  try {
    const r = await db.execute({ sql: 'SELECT * FROM classes WHERE id = ?', args: [req.params.id] });
    if (!r.rows[0]) return res.status(404).json({ error: 'Заняття не знайдено' });
    res.json(toClass(r.rows[0]));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.post('/api/classes', authenticateToken, requireRole('admin', 'trainer'), async (req, res) => {
  try {
    const { name, description, day, time, duration, capacity, category, level, room } = req.body;
    if (!name || !day || !time)
      return res.status(400).json({ error: 'Назва, день та час є обов\'язковими' });

    let trainerId = req.body.trainerId;
    let trainerName = req.body.trainerName || '';

    if (req.user.role === 'trainer') {
      trainerId = req.user.id;
      const t = await findUserById(req.user.id);
      trainerName = t ? t.name : '';
    } else if (trainerId) {
      const t = await findUserById(trainerId);
      trainerName = t ? t.name : trainerName;
    }

    const id = uuidv4();
    await db.execute({
      sql: `INSERT INTO classes (id,name,description,trainer_id,trainer_name,day,time,duration,capacity,enrolled,category,level,room)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [id, name, description || '', trainerId, trainerName, day, time,
             parseInt(duration) || 60, parseInt(capacity) || 15, 0,
             category || 'other', level || 'Для всіх', room || 'Зал 1']
    });

    const r = await db.execute({ sql: 'SELECT * FROM classes WHERE id = ?', args: [id] });
    res.status(201).json(toClass(r.rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.put('/api/classes/:id', authenticateToken, requireRole('admin', 'trainer'), async (req, res) => {
  try {
    const cr = await db.execute({ sql: 'SELECT * FROM classes WHERE id = ?', args: [req.params.id] });
    const cls = cr.rows[0];
    if (!cls) return res.status(404).json({ error: 'Заняття не знайдено' });
    if (req.user.role === 'trainer' && cls.trainer_id !== req.user.id)
      return res.status(403).json({ error: 'Ви можете редагувати лише свої заняття' });

    const { id, enrolled, trainerId: newTrainerId, ...updates } = req.body;

    if (newTrainerId) {
      const t = await findUserById(newTrainerId);
      updates.trainer_id = newTrainerId;
      updates.trainer_name = t ? t.name : updates.trainerName || cls.trainer_name;
      delete updates.trainerName;
    }

    const fields = Object.keys(updates).map(k => `${k} = ?`);
    const args = [...Object.values(updates), req.params.id];

    if (fields.length > 0) {
      await db.execute({ sql: `UPDATE classes SET ${fields.join(', ')} WHERE id = ?`, args });
    }

    const r = await db.execute({ sql: 'SELECT * FROM classes WHERE id = ?', args: [req.params.id] });
    res.json(toClass(r.rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.delete('/api/classes/:id', authenticateToken, requireRole('admin', 'trainer'), async (req, res) => {
  try {
    const cr = await db.execute({ sql: 'SELECT * FROM classes WHERE id = ?', args: [req.params.id] });
    const cls = cr.rows[0];
    if (!cls) return res.status(404).json({ error: 'Заняття не знайдено' });
    if (req.user.role === 'trainer' && cls.trainer_id !== req.user.id)
      return res.status(403).json({ error: 'Ви можете видаляти лише свої заняття' });

    await db.batch([
      { sql: 'DELETE FROM bookings WHERE class_id = ?', args: [req.params.id] },
      { sql: 'DELETE FROM classes WHERE id = ?', args: [req.params.id] }
    ]);
    res.json({ message: 'Заняття видалено' });
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

// ─── BOOKINGS ─────────────────────────────────────────────────────────────────

app.get('/api/bookings', authenticateToken, async (req, res) => {
  try {
    let r;
    if (req.user.role === 'admin') {
      r = await db.execute('SELECT * FROM bookings');
    } else if (req.user.role === 'trainer') {
      r = await db.execute({
        sql: `SELECT b.* FROM bookings b
              JOIN classes c ON b.class_id = c.id
              WHERE c.trainer_id = ?`,
        args: [req.user.id]
      });
    } else {
      r = await db.execute({ sql: 'SELECT * FROM bookings WHERE user_id = ?', args: [req.user.id] });
    }
    res.json(r.rows.map(toBooking));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.post('/api/bookings', authenticateToken, requireRole('client'), async (req, res) => {
  try {
    const { classId } = req.body;
    const cr = await db.execute({ sql: 'SELECT * FROM classes WHERE id = ?', args: [classId] });
    const cls = cr.rows[0];
    if (!cls) return res.status(404).json({ error: 'Заняття не знайдено' });
    if (cls.enrolled >= cls.capacity) return res.status(400).json({ error: 'На це заняття вже немає вільних місць' });

    const existing = await db.execute({
      sql: 'SELECT id FROM bookings WHERE user_id = ? AND class_id = ?',
      args: [req.user.id, classId]
    });
    if (existing.rows.length > 0) return res.status(400).json({ error: 'Ви вже записані на це заняття' });

    const id = uuidv4();
    const bookedAt = new Date().toISOString();

    await db.batch([
      {
        sql: `INSERT INTO bookings (id,user_id,class_id,class_name,trainer_name,day,time,room,status,booked_at)
              VALUES (?,?,?,?,?,?,?,?,?,?)`,
        args: [id, req.user.id, classId, cls.name, cls.trainer_name, cls.day, cls.time, cls.room, 'confirmed', bookedAt]
      },
      {
        sql: 'UPDATE classes SET enrolled = enrolled + 1 WHERE id = ?',
        args: [classId]
      }
    ]);

    const br = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] });
    res.status(201).json(toBooking(br.rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.delete('/api/bookings/:id', authenticateToken, async (req, res) => {
  try {
    const br = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [req.params.id] });
    const booking = br.rows[0];
    if (!booking) return res.status(404).json({ error: 'Бронювання не знайдено' });
    if (req.user.role !== 'admin' && booking.user_id !== req.user.id)
      return res.status(403).json({ error: 'Немає доступу' });

    await db.batch([
      { sql: 'DELETE FROM bookings WHERE id = ?', args: [req.params.id] },
      { sql: 'UPDATE classes SET enrolled = MAX(0, enrolled - 1) WHERE id = ?', args: [booking.class_id] }
    ]);
    res.json({ message: 'Бронювання скасовано' });
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

// ─── MEMBERSHIPS & STATS ──────────────────────────────────────────────────────

app.get('/api/memberships', async (req, res) => {
  try {
    const r = await db.execute('SELECT * FROM memberships');
    res.json(r.rows.map(toMembership));
  } catch (e) {
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

app.get('/api/stats', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const [clients, trainers, classes, bookings, premium, standard, basic] = await Promise.all([
      db.execute("SELECT COUNT(*) as n FROM users WHERE role = 'client'"),
      db.execute("SELECT COUNT(*) as n FROM users WHERE role = 'trainer'"),
      db.execute('SELECT COUNT(*) as n FROM classes'),
      db.execute('SELECT COUNT(*) as n FROM bookings'),
      db.execute("SELECT COUNT(*) as n FROM users WHERE membership = 'premium'"),
      db.execute("SELECT COUNT(*) as n FROM users WHERE membership = 'standard'"),
      db.execute("SELECT COUNT(*) as n FROM users WHERE membership = 'basic'")
    ]);
    const activeClients = await db.execute("SELECT COUNT(*) as n FROM users WHERE role='client' AND active=1");

    res.json({
      totalClients:   Number(clients.rows[0].n),
      activeClients:  Number(activeClients.rows[0].n),
      totalTrainers:  Number(trainers.rows[0].n),
      totalClasses:   Number(classes.rows[0].n),
      totalBookings:  Number(bookings.rows[0].n),
      premiumMembers: Number(premium.rows[0].n),
      standardMembers:Number(standard.rows[0].n),
      basicMembers:   Number(basic.rows[0].n)
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Помилка сервера' });
  }
});

// ─── START ────────────────────────────────────────────────────────────────────
// Locally: `node server.js` starts the HTTP server.
// On Vercel: module is imported by api/index.js — no listen needed.

if (require.main === module) {
  app.listen(PORT, async () => {
    try {
      await db.execute('SELECT 1');
      console.log(`\n✅ FitClub API запущено: http://localhost:${PORT}`);
      console.log('✅ Підключено до Turso (libsql)\n');
      console.log('📋 Тестові акаунти:');
      console.log('   admin@fitclub.com   / admin123');
      console.log('   ivan@fitclub.com    / trainer123');
      console.log('   client@fitclub.com  / client123\n');
    } catch (e) {
      console.error('❌ Помилка підключення до Turso:', e.message);
    }
  });
}

module.exports = app;
