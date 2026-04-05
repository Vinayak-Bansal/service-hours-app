import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import db from './db.js';

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

app.use(cors());
app.use(express.json());

// ============================================================
//  AUTH MIDDLEWARE
// ============================================================
function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

// ============================================================
//  AUTH ROUTES
// ============================================================
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const userRole = role === 'admin' ? 'admin' : 'student';
    const result = db.prepare(
      'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)'
    ).run(email, hashed, name, userRole);

    const token = jwt.sign(
      { id: result.lastInsertRowid, email, name, role: userRole },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, user: { id: result.lastInsertRowid, email, name, role: userRole } });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Signup failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

// ============================================================
//  STUDENT ENTRY ROUTES
// ============================================================

// Log new service hours
app.post('/api/entries', authenticate, (req, res) => {
  const { date, hours, organization, description } = req.body;
  if (!date || !hours || !organization) {
    return res.status(400).json({ error: 'Date, hours, and organization are required' });
  }
  const result = db.prepare(
    'INSERT INTO entries (user_id, date, hours, organization, description) VALUES (?, ?, ?, ?, ?)'
  ).run(req.user.id, date, hours, organization, description || '');
  res.json({ id: result.lastInsertRowid, status: 'pending' });
});

// Get current student's entries
app.get('/api/entries', authenticate, (req, res) => {
  const entries = db.prepare(
    'SELECT * FROM entries WHERE user_id = ? ORDER BY date DESC'
  ).all(req.user.id);
  res.json(entries);
});

// ============================================================
//  ADMIN ROUTES
// ============================================================

// Get ALL entries (admin)
app.get('/api/admin/entries', authenticate, requireAdmin, (req, res) => {
  const entries = db.prepare(`
    SELECT e.*, u.name as student_name, u.email as student_email
    FROM entries e JOIN users u ON e.user_id = u.id
    ORDER BY e.created_at DESC
  `).all();
  res.json(entries);
});

// Approve or reject an entry
app.patch('/api/admin/entries/:id', authenticate, requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }
  db.prepare(
    'UPDATE entries SET status = ?, reviewed_by = ? WHERE id = ?'
  ).run(status, req.user.id, req.params.id);
  res.json({ success: true });
});

// ============================================================
//  EVENT + QR CODE ROUTES
// ============================================================

// Create event (admin)
app.post('/api/events', authenticate, requireAdmin, async (req, res) => {
  const { title, description, date, hours } = req.body;
  if (!title || !date) return res.status(400).json({ error: 'Title and date required' });

  const result = db.prepare(
    'INSERT INTO events (title, description, date, hours, created_by) VALUES (?, ?, ?, ?, ?)'
  ).run(title, description || '', date, hours || 1, req.user.id);

  // Generate QR code with check-in URL
  const eventId = result.lastInsertRowid;
  const checkinUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/checkin/${eventId}`;
  const qr = await QRCode.toDataURL(checkinUrl);

  db.prepare('UPDATE events SET qr_code = ? WHERE id = ?').run(qr, eventId);
  res.json({ id: eventId, qr_code: qr });
});

// List all events
app.get('/api/events', authenticate, (req, res) => {
  const events = db.prepare(`
    SELECT e.*, u.name as created_by_name,
      (SELECT COUNT(*) FROM event_checkins WHERE event_id = e.id) as checkin_count
    FROM events e JOIN users u ON e.created_by = u.id
    ORDER BY e.date DESC
  `).all();
  res.json(events);
});

// Get single event with participants
app.get('/api/events/:id', authenticate, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const participants = db.prepare(`
    SELECT u.id, u.name, u.email, ec.checked_in_at
    FROM event_checkins ec JOIN users u ON ec.user_id = u.id
    WHERE ec.event_id = ?
  `).all(req.params.id);

  res.json({ ...event, participants });
});

// Check in to event (student scans QR)
app.post('/api/events/:id/checkin', authenticate, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  try {
    db.prepare(
      'INSERT INTO event_checkins (event_id, user_id) VALUES (?, ?)'
    ).run(req.params.id, req.user.id);

    // Auto-create an approved service entry for this check-in
    db.prepare(
      'INSERT INTO entries (user_id, date, hours, organization, description, status) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(req.user.id, event.date, event.hours, 'Event: ' + event.title, event.description, 'approved');

    res.json({ success: true, message: 'Checked in successfully!' });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Already checked in to this event' });
    }
    res.status(500).json({ error: 'Check-in failed' });
  }
});

// ============================================================
//  EXPORT / REPORT ROUTE
// ============================================================
app.get('/api/export', authenticate, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const entries = db.prepare(
    'SELECT * FROM entries WHERE user_id = ? ORDER BY date DESC'
  ).all(req.user.id);

  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0);
  const approvedHours = entries.filter(e => e.status === 'approved').reduce((sum, e) => sum + e.hours, 0);

  res.json({
    student: { name: user.name, email: user.email },
    totalHours,
    approvedHours,
    entries,
    generatedAt: new Date().toISOString()
  });
});

// ============================================================
//  START SERVER
// ============================================================
app.listen(PORT, () => {
  console.log(`✓ Server running on http://localhost:${PORT}`);
});
