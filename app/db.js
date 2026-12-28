// SQLite via Node's built-in node:sqlite (Node >= 22.5). No native deps.
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'data', 'crm.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('owner','admin','processor')),
  pin_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY, file_number TEXT NOT NULL, address TEXT NOT NULL, client TEXT DEFAULT '',
  processor_id INTEGER REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','active','waiting_title','ready_to_close','on_hold','closed','cancelled')),
  fraud_flag INTEGER NOT NULL DEFAULT 0, closing_date TEXT,
  title_notes TEXT DEFAULT '', taxes_notes TEXT DEFAULT '', commitment_notes TEXT DEFAULT '',
  last_worked_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS checklist_items(
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  key TEXT NOT NULL, label TEXT NOT NULL, is_blocker INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','done','na')),
  done_by INTEGER REFERENCES users(id), done_at TEXT, UNIQUE(order_id,key));
CREATE TABLE IF NOT EXISTS block_overrides(
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  checklist_item_id INTEGER REFERENCES checklist_items(id), reason TEXT NOT NULL,
  overridden_by INTEGER NOT NULL REFERENCES users(id), reversed_by INTEGER REFERENCES users(id),
  reversed_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS tasks(
  id INTEGER PRIMARY KEY, order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  title TEXT NOT NULL, assignee_id INTEGER REFERENCES users(id), due_date TEXT,
  done INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS email_threads(
  id INTEGER PRIMARY KEY, mailbox TEXT NOT NULL, subject TEXT DEFAULT '', participants TEXT DEFAULT '',
  body TEXT DEFAULT '', needs_reply INTEGER NOT NULL DEFAULT 1, website_submission INTEGER NOT NULL DEFAULT 0,
  assigned_processor_id INTEGER REFERENCES users(id), linked_order_id INTEGER REFERENCES orders(id),
  archived INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0,
  ai_draft TEXT DEFAULT '', received_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS toron_parties(
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  party_role TEXT NOT NULL CHECK(party_role IN ('seller','buyer','lender_payoff')),
  party_name TEXT DEFAULT '', callback_number TEXT DEFAULT '',
  code_hash TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL, verified_at TEXT, bank_name TEXT DEFAULT '', account_last4 TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS audit_log(
  id INTEGER PRIMARY KEY, actor_id INTEGER REFERENCES users(id), action TEXT NOT NULL,
  entity TEXT DEFAULT '', entity_id INTEGER, detail TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')));
`);

const CHECKLIST = [
  ['title_search','Title search / commitment issued',1],
  ['taxes_blight','Taxes & blight verified',1],
  ['cof_o','Certificate of occupancy (if required)',1],
  ['final_water','Final water reading',1],
  ['toron_check','Toron Check wire verification',1],
  ['fraud_check','Fraud check',1],
  ['payoff','Payoff(s) received',0],
  ['closing_disclosure','Closing disclosure / settlement statement',0],
  ['signing_scheduled','Signing scheduled',0],
  ['funding','Funding confirmed',0],
];

function hashPin(pin){ const salt=crypto.randomBytes(16).toString('hex');
  return salt+':'+crypto.scryptSync(String(pin),salt,64).toString('hex'); }
function verifyPin(pin,stored){ const [salt,hash]=String(stored).split(':'); if(!salt||!hash) return false;
  const calc=crypto.scryptSync(String(pin),salt,64);
  return crypto.timingSafeEqual(calc,Buffer.from(hash,'hex')); }
function sha256(s){ return crypto.createHash('sha256').update(String(s)).digest('hex'); }
function audit(actorId,action,entity,entityId,detail){
  db.prepare('INSERT INTO audit_log(actor_id,action,entity,entity_id,detail) VALUES(?,?,?,?,?)')
    .run(actorId||null,action,entity||'',entityId||null,detail||''); }
function createChecklist(orderId){
  const ins=db.prepare('INSERT OR IGNORE INTO checklist_items(order_id,key,label,is_blocker) VALUES(?,?,?,?)');
  for(const [k,l,b] of CHECKLIST) ins.run(orderId,k,l,b); }

module.exports={db,CHECKLIST,hashPin,verifyPin,sha256,audit,createChecklist,DB_PATH};
