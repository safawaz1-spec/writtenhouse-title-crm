// Writtenhouse Title CRM — standalone rebuild from spec (sample data only).
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const { db, hashPin, verifyPin, sha256, audit, createChecklist } = require('./db');
const { syncGmail, gmailConfigured } = require('./lib/gmail-sync');

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const isAdmin = u => u && (u.role === 'owner' || u.role === 'admin');
function auth(req, res, next) {
  const cookie = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('session='));
  const token = cookie ? decodeURIComponent(cookie.slice(8)) : (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Sign in required' });
  const row = db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>datetime('now') AND u.active=1`).get(sha256(token));
  if (!row) return res.status(401).json({ error: 'Session expired' });
  req.user = row; next();
}
const canSeeOrder = (u, o) => isAdmin(u) || o.processor_id === u.id;
function getOrder(req, res) {
  const o = db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  if (!o) { res.status(404).json({ error: 'Order not found' }); return null; }
  if (!canSeeOrder(req.user, o)) { res.status(403).json({ error: 'Not your file' }); return null; }
  return o;
}
function openBlockers(orderId) {
  return db.prepare(`SELECT c.* FROM checklist_items c WHERE c.order_id=? AND c.is_blocker=1 AND c.state='open'
    AND NOT EXISTS (SELECT 1 FROM block_overrides b WHERE b.checklist_item_id=c.id AND b.reversed_at IS NULL)`).all(orderId);
}

// ---------- Auth ----------
app.post('/api/login', (req, res) => {
  const { name, pin } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE lower(name)=lower(?) AND active=1').get(String(name || ''));
  if (!u || !verifyPin(pin || '', u.pin_hash)) return res.status(401).json({ error: 'Wrong name or PIN' });
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+12 hours'))").run(sha256(token), u.id);
  res.setHeader('Set-Cookie', `session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=43200`);
  audit(u.id, 'login', 'user', u.id, '');
  res.json({ user: { id: u.id, name: u.name, role: u.role } });
});
app.post('/api/logout', auth, (req, res) => {
  const cookie = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('session='));
  if (cookie) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha256(decodeURIComponent(cookie.slice(8))));
  res.setHeader('Set-Cookie', 'session=; HttpOnly; Path=/; Max-Age=0');
  res.json({ ok: true });
});
app.get('/api/me', auth, (req, res) => res.json({ user: { id: req.user.id, name: req.user.name, role: req.user.role } }));

// ---------- People (owner only manages) ----------
app.get('/api/users', auth, (req, res) =>
  res.json(db.prepare('SELECT id,name,role,active FROM users ORDER BY role,name').all()));
app.post('/api/users', auth, (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Owner only' });
  const { name, role, pin } = req.body || {};
  if (!name || !['admin', 'processor'].includes(role) || !/^\d{4,8}$/.test(String(pin || '')))
    return res.status(400).json({ error: 'Name, role (admin/processor) and 4-8 digit PIN required' });
  const r = db.prepare('INSERT INTO users(name,role,pin_hash) VALUES(?,?,?)').run(name, role, hashPin(pin));
  audit(req.user.id, 'user.create', 'user', Number(r.lastInsertRowid), `${name} (${role})`);
  res.status(201).json({ id: Number(r.lastInsertRowid) });
});
app.patch('/api/users/:id', auth, (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Owner only' });
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!u || u.role === 'owner') return res.status(400).json({ error: 'Cannot modify owner' });
  const { role, pin, active } = req.body || {};
  if (role && ['admin', 'processor'].includes(role)) db.prepare('UPDATE users SET role=? WHERE id=?').run(role, u.id);
  if (pin) { if (!/^\d{4,8}$/.test(String(pin))) return res.status(400).json({ error: 'PIN must be 4-8 digits' });
    db.prepare('UPDATE users SET pin_hash=? WHERE id=?').run(hashPin(pin), u.id); }
  if (active !== undefined) db.prepare('UPDATE users SET active=? WHERE id=?').run(active ? 1 : 0, u.id);
  audit(req.user.id, 'user.update', 'user', u.id, JSON.stringify({ role, active, pinReset: Boolean(pin) }));
  res.json({ ok: true });
});

// ---------- Orders ----------
app.get('/api/orders', auth, (req, res) => {
  const { status, q, processor } = req.query;
  let sql = `SELECT o.*, u.name AS processor_name,
    (SELECT COUNT(*) FROM checklist_items c WHERE c.order_id=o.id AND c.is_blocker=1 AND c.state='open'
      AND NOT EXISTS(SELECT 1 FROM block_overrides b WHERE b.checklist_item_id=c.id AND b.reversed_at IS NULL)) AS open_blockers
    FROM orders o LEFT JOIN users u ON u.id=o.processor_id WHERE 1=1`;
  const args = [];
  if (!isAdmin(req.user)) { sql += ' AND o.processor_id=?'; args.push(req.user.id); }
  if (status) { sql += ' AND o.status=?'; args.push(status); }
  if (processor) { sql += ' AND o.processor_id=?'; args.push(Number(processor)); }
  if (q) { sql += ' AND (o.file_number LIKE ? OR o.address LIKE ? OR o.client LIKE ?)';
    args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  sql += ' ORDER BY o.last_worked_at DESC LIMIT 500';
  res.json(db.prepare(sql).all(...args));
});
app.post('/api/orders', auth, (req, res) => {
  const { file_number, address, client, processor_id, closing_date } = req.body || {};
  if (!address) return res.status(400).json({ error: 'Address required' });
  let fn = file_number;
  if (!fn) { const n = db.prepare('SELECT COUNT(*) c FROM orders').get().c + 1; fn = `WTS-${1000 + n}`; }
  const pid = isAdmin(req.user) && processor_id ? Number(processor_id) : req.user.id;
  const r = db.prepare('INSERT INTO orders(file_number,address,client,processor_id,closing_date) VALUES(?,?,?,?,?)')
    .run(fn, address, client || '', pid, closing_date || null);
  const id = Number(r.lastInsertRowid); createChecklist(id);
  audit(req.user.id, 'order.create', 'order', id, fn);
  res.status(201).json(db.prepare('SELECT * FROM orders WHERE id=?').get(id));
});
app.get('/api/orders/:id', auth, (req, res) => {
  const o = getOrder(req, res); if (!o) return;
  o.checklist = db.prepare(`SELECT c.*, u.name AS done_by_name,
    (SELECT b.id FROM block_overrides b WHERE b.checklist_item_id=c.id AND b.reversed_at IS NULL LIMIT 1) AS override_id,
    (SELECT b.reason FROM block_overrides b WHERE b.checklist_item_id=c.id AND b.reversed_at IS NULL LIMIT 1) AS override_reason,
    (SELECT u2.name FROM block_overrides b JOIN users u2 ON u2.id=b.overridden_by
      WHERE b.checklist_item_id=c.id AND b.reversed_at IS NULL LIMIT 1) AS override_by_name
    FROM checklist_items c LEFT JOIN users u ON u.id=c.done_by WHERE c.order_id=? ORDER BY c.id`).all(o.id);
  o.tasks = db.prepare('SELECT t.*,u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id=t.assignee_id WHERE t.order_id=? ORDER BY t.done,t.due_date').all(o.id);
  o.toron = db.prepare(`SELECT id,party_role,party_name,callback_number,attempts,locked,expires_at,verified_at,bank_name,account_last4
    FROM toron_parties WHERE order_id=?`).all(o.id);
  o.open_blockers = openBlockers(o.id).map(b => b.label);
  o.do_not_wire = toronDoNotWire(o);
  res.json(o);
});
app.patch('/api/orders/:id', auth, (req, res) => {
  const o = getOrder(req, res); if (!o) return;
  const b = req.body || {};
  if (b.status === 'ready_to_close') {
    const blockers = openBlockers(o.id);
    if (blockers.length) return res.status(409).json({ error: 'Blocked: open checklist blockers', blockers: blockers.map(x => x.label) });
  }
  const fields = ['status', 'client', 'closing_date', 'title_notes', 'taxes_notes', 'commitment_notes', 'fraud_flag'];
  if (isAdmin(req.user)) fields.push('processor_id');
  const sets = [], args = [];
  for (const f of fields) if (b[f] !== undefined) { sets.push(`${f}=?`); args.push(b[f]); }
  if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
  db.prepare(`UPDATE orders SET ${sets.join(',')},last_worked_at=datetime('now'),updated_at=datetime('now') WHERE id=?`).run(...args, o.id);
  audit(req.user.id, 'order.update', 'order', o.id, JSON.stringify(b).slice(0, 300));
  res.json(db.prepare('SELECT * FROM orders WHERE id=?').get(o.id));
});
app.patch('/api/orders/:id/checklist/:itemId', auth, (req, res) => {
  const o = getOrder(req, res); if (!o) return;
  const { state } = req.body || {};
  if (!['open', 'done', 'na'].includes(state)) return res.status(400).json({ error: 'state must be open/done/na' });
  db.prepare("UPDATE checklist_items SET state=?,done_by=?,done_at=CASE WHEN ?='open' THEN NULL ELSE datetime('now') END WHERE id=? AND order_id=?")
    .run(state, req.user.id, state, req.params.itemId, o.id);
  db.prepare("UPDATE orders SET last_worked_at=datetime('now') WHERE id=?").run(o.id);
  audit(req.user.id, 'checklist.update', 'order', o.id, `item ${req.params.itemId} -> ${state}`);
  res.json({ ok: true, open_blockers: openBlockers(o.id).map(x => x.label) });
});
app.post('/api/orders/:id/override', auth, (req, res) => {
  const o = getOrder(req, res); if (!o) return;
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Admins/owner only' });
  const { checklist_item_id, reason } = req.body || {};
  if (!reason || !String(reason).trim()) return res.status(400).json({ error: 'A reason is required to override' });
  const item = db.prepare('SELECT * FROM checklist_items WHERE id=? AND order_id=?').get(checklist_item_id, o.id);
  if (!item) return res.status(404).json({ error: 'Checklist item not found' });
  const r = db.prepare('INSERT INTO block_overrides(order_id,checklist_item_id,reason,overridden_by) VALUES(?,?,?,?)')
    .run(o.id, item.id, String(reason).trim(), req.user.id);
  audit(req.user.id, 'checklist.override', 'order', o.id, `${item.label}: ${reason}`);
  res.status(201).json({ id: Number(r.lastInsertRowid) });
});
app.post('/api/overrides/:id/reverse', auth, (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Owner only' });
  db.prepare("UPDATE block_overrides SET reversed_by=?,reversed_at=datetime('now') WHERE id=? AND reversed_at IS NULL").run(req.user.id, req.params.id);
  audit(req.user.id, 'checklist.override.reverse', 'override', Number(req.params.id), '');
  res.json({ ok: true });
});

// ---------- Tasks ----------
app.get('/api/tasks', auth, (req, res) => {
  let sql = `SELECT t.*,o.file_number,o.address,u.name AS assignee_name FROM tasks t
    LEFT JOIN orders o ON o.id=t.order_id LEFT JOIN users u ON u.id=t.assignee_id WHERE 1=1`;
  const args = [];
  if (!isAdmin(req.user)) { sql += ' AND t.assignee_id=?'; args.push(req.user.id); }
  res.json(db.prepare(sql + ' ORDER BY t.done,t.due_date').all(...args));
});
app.post('/api/tasks', auth, (req, res) => {
  const { title, order_id, assignee_id, due_date } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Title required' });
  const r = db.prepare('INSERT INTO tasks(title,order_id,assignee_id,due_date) VALUES(?,?,?,?)')
    .run(title, order_id || null, assignee_id || req.user.id, due_date || null);
  res.status(201).json({ id: Number(r.lastInsertRowid) });
});
app.patch('/api/tasks/:id', auth, (req, res) => {
  const t = db.prepare('SELECT * FROM tasks WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Task not found' });
  if (!isAdmin(req.user) && t.assignee_id !== req.user.id) return res.status(403).json({ error: 'Not your task' });
  if (req.body.done !== undefined) db.prepare('UPDATE tasks SET done=? WHERE id=?').run(req.body.done ? 1 : 0, t.id);
  res.json({ ok: true });
});

// ---------- Inbox (tables + stub sync; CRM never sends) ----------
app.get('/api/inbox', auth, (req, res) => {
  let sql = `SELECT e.*,o.file_number,u.name AS assigned_name FROM email_threads e
    LEFT JOIN orders o ON o.id=e.linked_order_id LEFT JOIN users u ON u.id=e.assigned_processor_id
    WHERE e.deleted=0`;
  const args = [];
  if (!isAdmin(req.user)) { sql += ' AND (e.assigned_processor_id=? OR e.assigned_processor_id IS NULL)'; args.push(req.user.id); }
  if (req.query.needs_reply) sql += ' AND e.needs_reply=1 AND e.archived=0';
  res.json(db.prepare(sql + ' ORDER BY e.received_at DESC LIMIT 200').all(...args));
});
app.post('/api/inbox/sync', auth, async (req, res) => res.json(await syncGmail()));
app.patch('/api/inbox/:id', auth, (req, res) => {
  const e = db.prepare('SELECT * FROM email_threads WHERE id=?').get(req.params.id);
  if (!e) return res.status(404).json({ error: 'Thread not found' });
  const b = req.body || {};
  if (b.deleted && !isAdmin(req.user)) return res.status(403).json({ error: 'Delete is owner/admins only' });
  for (const f of ['needs_reply', 'archived', 'deleted', 'assigned_processor_id', 'linked_order_id', 'ai_draft'])
    if (b[f] !== undefined) db.prepare(`UPDATE email_threads SET ${f}=? WHERE id=?`).run(b[f], e.id);
  if (b.deleted) audit(req.user.id, 'email.delete', 'email_thread', e.id, e.subject);
  res.json({ ok: true });
});

// ---------- Toron Check ----------
function toronDoNotWire(o) {
  const unverified = db.prepare('SELECT COUNT(*) c FROM toron_parties WHERE order_id=? AND verified_at IS NULL').get(o.id).c;
  if (!unverified) return false;
  if (o.status === 'ready_to_close') return true;
  if (o.closing_date) { const days = (new Date(o.closing_date) - Date.now()) / 864e5; if (days <= 3) return true; }
  return false;
}
app.post('/api/orders/:id/toron', auth, (req, res) => {
  const o = getOrder(req, res); if (!o) return;
  const { party_role, party_name, callback_number } = req.body || {};
  if (!['seller', 'buyer', 'lender_payoff'].includes(party_role)) return res.status(400).json({ error: 'party_role required' });
  const code = String(crypto.randomInt(100000, 1000000)); // shown once to staff to give the party
  const r = db.prepare(`INSERT INTO toron_parties(order_id,party_role,party_name,callback_number,code_hash,expires_at)
    VALUES(?,?,?,?,?,datetime('now','+72 hours'))`).run(o.id, party_role, party_name || '', callback_number || '', sha256(code));
  audit(req.user.id, 'toron.issue', 'order', o.id, party_role);
  res.status(201).json({ id: Number(r.lastInsertRowid), code, expires_in_hours: 72,
    note: 'Give this one-time code to the party. It is not stored in plain text and cannot be shown again.' });
});
// Public party page API: code only, bank + last-4 only, lock after 5 tries.
app.post('/api/toron/verify', (req, res) => {
  const { code, bank_name, account_last4 } = req.body || {};
  if (!/^\d{6}$/.test(String(code || ''))) return res.status(400).json({ error: 'Enter the 6-digit code' });
  if (!bank_name || !/^\d{4}$/.test(String(account_last4 || '')))
    return res.status(400).json({ error: 'Bank name and last 4 digits only — never the full account number' });
  const p = db.prepare('SELECT * FROM toron_parties WHERE code_hash=?').get(sha256(code));
  if (!p) return res.status(404).json({ error: 'Code not recognized' });
  if (p.locked) return res.status(423).json({ error: 'Locked after too many attempts. Call the office.' });
  if (p.verified_at) return res.status(409).json({ error: 'This code was already used' });
  if (new Date(p.expires_at + 'Z') < new Date()) return res.status(410).json({ error: 'Code expired. Call the office for a new one.' });
  db.prepare("UPDATE toron_parties SET verified_at=datetime('now'),bank_name=?,account_last4=? WHERE id=?")
    .run(String(bank_name).slice(0, 80), account_last4, p.id);
  audit(null, 'toron.verified', 'order', p.order_id, `${p.party_role} ${bank_name} ****${account_last4}`);
  res.json({ ok: true, message: 'Verified. Writtenhouse will call you back to confirm before any wire.' });
});
app.get('/toron', (req, res) => res.sendFile(path.join(__dirname, 'public', 'toron.html')));

// ---------- Past clients + analytics ----------
app.get('/api/past-clients', auth, (req, res) => {
  let sql = `SELECT client, COUNT(*) files, SUM(status='closed') closed, MAX(last_worked_at) last_activity
    FROM orders WHERE client<>''`;
  const args = [];
  if (!isAdmin(req.user)) { sql += ' AND processor_id=?'; args.push(req.user.id); }
  res.json(db.prepare(sql + ' GROUP BY lower(client) ORDER BY files DESC').all(...args));
});
app.get('/api/analytics', auth, (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Owner/admins only' });
  const byStatus = db.prepare('SELECT status,COUNT(*) c FROM orders GROUP BY status').all();
  const totals = db.prepare(`SELECT COUNT(*) total, SUM(status='closed') closed, SUM(status='cancelled') cancelled,
    SUM(status IN ('new','active','waiting_title','ready_to_close')) pipeline, SUM(status='on_hold') on_hold,
    SUM(fraud_flag) fraud FROM orders`).get();
  const denom = (totals.closed || 0) + (totals.cancelled || 0);
  const processors = db.prepare(`SELECT u.name, COUNT(o.id) files,
    SUM(o.status IN ('new','active','waiting_title','ready_to_close')) open_files,
    SUM(o.status='closed') closed FROM users u LEFT JOIN orders o ON o.processor_id=u.id
    WHERE u.role<>'owner' GROUP BY u.id ORDER BY open_files DESC`).all();
  const bottlenecks = db.prepare(`SELECT label,COUNT(*) open_count FROM checklist_items
    WHERE is_blocker=1 AND state='open' GROUP BY label ORDER BY open_count DESC`).all();
  const inbox = db.prepare('SELECT COUNT(*) waiting FROM email_threads WHERE needs_reply=1 AND archived=0 AND deleted=0').get();
  res.json({ byStatus, totals, close_rate: denom ? Math.round(1000 * totals.closed / denom) / 10 : null,
    processors, bottlenecks, inbox_waiting: inbox.waiting, gmail_configured: gmailConfigured() });
});
app.get('/api/audit', auth, (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Owner/admins only' });
  res.json(db.prepare(`SELECT a.*,u.name AS actor_name FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id
    ORDER BY a.id DESC LIMIT 200`).all());
});
app.get('/api/health', (req, res) => res.json({ ok: true, app: 'Writtenhouse Title CRM', gmail_stub: !gmailConfigured() }));

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`Writtenhouse Title CRM on http://localhost:${PORT}`));
module.exports = app;
