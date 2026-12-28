// SAMPLE DATA ONLY — every name/address below is invented for demo purposes.
// Run: npm run seed   (safe to re-run; skips if users already exist)
// Sample logins (CHANGE/REMOVE before any real use):
//   Owner Sample / 1111   Admin Sample / 2222   Processor Sample / 3333   Processor Two Sample / 4444
const { db, hashPin, createChecklist } = require('./db');

if (db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) {
  console.log('Seed skipped: users already exist. Delete data/crm.db to reseed.'); process.exit(0);
}
const insUser = db.prepare('INSERT INTO users(name,role,pin_hash) VALUES(?,?,?)');
const owner = Number(insUser.run('Owner Sample', 'owner', hashPin('1111')).lastInsertRowid);
const admin = Number(insUser.run('Admin Sample', 'admin', hashPin('2222')).lastInsertRowid);
const proc1 = Number(insUser.run('Processor Sample', 'processor', hashPin('3333')).lastInsertRowid);
const proc2 = Number(insUser.run('Processor Two Sample', 'processor', hashPin('4444')).lastInsertRowid);

const insOrder = db.prepare(`INSERT INTO orders(file_number,address,client,processor_id,status,closing_date,title_notes)
  VALUES(?,?,?,?,?,?,?)`);
const samples = [
  ['WTS-SAMPLE-1', '100 Sample St, Dearborn, MI', 'Sample Realty LLC', proc1, 'active', null, 'SAMPLE file'],
  ['WTS-SAMPLE-2', '200 Example Ave, Detroit, MI', 'Example Lending Co', proc1, 'ready_to_close', null, 'SAMPLE file'],
  ['WTS-SAMPLE-3', '300 Demo Rd, Dearborn Heights, MI', 'Sample Realty LLC', proc2, 'on_hold', null, 'SAMPLE file'],
  ['WTS-SAMPLE-4', '400 Placeholder Ln, Garden City, MI', 'Demo Wholesaler', proc2, 'closed', null, 'SAMPLE file'],
  ['WTS-SAMPLE-5', '500 Test Blvd, Taylor, MI', '', proc1, 'new', null, 'SAMPLE file'],
];
const ids = [];
for (const s of samples) { const id = Number(insOrder.run(...s).lastInsertRowid); createChecklist(id); ids.push(id); }
// Make the ready-to-close sample actually pass its blockers.
db.prepare("UPDATE checklist_items SET state='done',done_by=? WHERE order_id=? AND is_blocker=1").run(admin, ids[1]);

db.prepare('INSERT INTO tasks(title,order_id,assignee_id,due_date) VALUES(?,?,?,date(\'now\',\'+2 days\'))')
  .run('SAMPLE: order final water', ids[0], proc1);
db.prepare('INSERT INTO tasks(title,order_id,assignee_id) VALUES(?,?,?)').run('SAMPLE: record deed', ids[3], proc2);
db.prepare(`INSERT INTO email_threads(mailbox,subject,participants,body,needs_reply,website_submission,assigned_processor_id,linked_order_id)
  VALUES('orders','SAMPLE purchase agreement','sample@example.com','Sample thread body. Not a real email.',1,0,?,?)`).run(proc1, ids[0]);
db.prepare(`INSERT INTO email_threads(mailbox,subject,participants,body,needs_reply,website_submission)
  VALUES('support','SAMPLE website quote request','visitor@example.com','Sample website submission.',1,1)`).run();

console.log('Seeded SAMPLE data. Logins: Owner Sample/1111, Admin Sample/2222, Processor Sample/3333, Processor Two Sample/4444');
console.log('WARNING: sample PINs — owner must change/remove before real use.');
