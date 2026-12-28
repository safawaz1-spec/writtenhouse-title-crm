# Writtenhouse Title CRM — standalone app

Runnable rebuild of the Writtenhouse Title CRM from the spec in `../docs/`.
Node + Express + SQLite (built-in `node:sqlite`, no native dependencies),
vanilla JS single-page frontend. **Sample data only — no live client data,
secrets, or real PINs anywhere in this folder.**

## Run locally

Requires Node.js **>= 22.5** (for `node:sqlite`).

```bash
cd app
npm install
npm run seed     # creates data/crm.db with SAMPLE data
npm start        # http://localhost:3000
```

Sample logins (invented; owner must change/remove before any real use):

| Name | PIN | Role |
|---|---|---|
| Owner Sample | 1111 | owner (super user) |
| Admin Sample | 2222 | admin |
| Processor Sample | 3333 | processor |
| Processor Two Sample | 4444 | processor |

Toron Check party page: http://localhost:3000/toron

## What's working

- PIN login, scrypt-hashed PINs, server-side sessions; roles owner/admin/processor.
  Processors see only their own files/tasks/inbox assignments (enforced server-side).
  Only the owner adds/removes people, sets PINs, grants/revokes admin.
- Orders board: statuses (new/active/waiting_title/ready_to_close/on_hold/closed/cancelled),
  search by file/address/client, status filter, fraud flag, blocker counts.
- Order detail: 10-item closing checklist; open blockers **block Ready to Close** (409).
  Admin/owner override requires a written reason, is audit-logged, stays visible,
  and the owner can reverse it.
- Tasks (per-file + global), Past Clients rollup, Analytics (owner/admin):
  pipeline, close rate, bottlenecks, processor scoreboard, inbox waiting.
- Inbox tables + triage fields (needs-reply, website badge, assignment, file link,
  AI-draft field, archive, admin-only delete tombstone). **The CRM never sends email.**
- Toron Check: staff issue one-time 6-digit codes (72h, single-use, hashed at rest);
  party page collects bank name + last 4 only; red DO NOT WIRE when a party is
  unverified and the file is Ready to Close or closing within 3 days.
- Audit log (logins, overrides, user changes, email deletes, Toron issuance/verification).

## What's stubbed / not built

- **Gmail sync is a stub** (`lib/gmail-sync.js`): env vars are defined in
  `.env.example`, no credentials in code, sync endpoint reports not-configured.
  Implementing it needs a Google Cloud OAuth client + refresh tokens per mailbox.
- Ask Nena AI assistant/voice, BS&A paywall flow, tax/blight pulls, final-water/C-of-O
  tracking beyond checklist items, recordings queue, Simplifile/Qualia integrations,
  training module, status links, notifications bell, CSV export, PWA install.
  See `../docs/FEATURES.md` for the full spec of each.
- Toron code attempt-locking: `attempts`/`locked` columns exist and lock state is
  enforced, but failed-code attempts can't be attributed to a party record without
  a party identifier — add one (e.g. code + callback number) before production.

## Deploy

Any Node host (Render/Railway/Fly/a VPS). Set `PORT`, `DATABASE_PATH` (persistent
disk!), and `SESSION_SECRET`. Put it behind HTTPS (reverse proxy or host TLS) —
PINs and session cookies must never travel over plain HTTP in production.
Back up the SQLite file; treat exports as client-confidential, never commit them.
Before real use: delete sample users/orders, set real PINs via the owner account,
and rotate `SESSION_SECRET`.

## Layout

```
app/
  server.js          Express API + auth + Toron public endpoint
  db.js              SQLite schema, PIN hashing, checklist definition
  seed.js            SAMPLE data seed
  lib/gmail-sync.js  Gmail sync STUB (documented, no credentials)
  public/            index.html, app.js, styles.css, toron.html
  .env.example       configuration template (never commit real .env)
```
