# Data model

Field lists below describe the model as built. No live records are included in this repository.

## Order (title file)

- `fileNumber` — e.g. WTS-series; quick-add proposes the next number. A few malformed historical numbers were preserved as-is at import.
- `address` — property address; search matches file number or address.
- `client` — ordering client (agent/lender/wholesaler); may be blank on historical rows.
- `processor` — assigned staff member.
- `status` — one of: New/Untouched, Active, Waiting on Title, Up Next / Ready to Close, On Hold, Closed, Cancelled. Plus a fraud flag orthogonal to status.
- `notes` — split into Title notes, Taxes notes, Commitment notes.
- `lastWorkedAt` — auto-updates on activity; board flags red at 3+ days stale for open files.
- `closingDate` — recorded going forward; historical closed files largely lack it (0 of 2,003 at import), so closings-by-month analytics fill in from go-live.
- Checklist state (10 items, see FEATURES.md), tax/blight pull results + source links, final-water status, certificate-of-occupancy required/obtained, Toron Check party states, recordings (method, package, confirmation), expiration/countdown dates, status-link token for agent/lender view.

Historical Closed/Cancelled orders remain searchable and feed Past Clients, but are excluded from the active board, stale alerts, bell, and recordings queue.

## Past client (derived)

Live rollup from all orders: client, file count, closed count, last activity. 522 unique clients confirmed at import. Follow-up messages are drafts for approval, never auto-sent.

## Email thread

- Mailbox (orders@ / support@), subject, participants, timestamps, body (stored in CRM; never exported to this repo).
- `needsReply` triage flag; `websiteSubmission` badge for public-site forms.
- `assignedProcessor` — set by auto-routing when a confident file match exists; weak/new mail stays unassigned; manual assignment sticks and overrides routing.
- `linkedOrder` — matched file, when confident.
- Archive state; delete = CRM-only tombstone (Gmail untouched), owner/admins only, confirmation required.
- AI draft reply attached for human approval; CRM never sends.

Counts are exclusive (a thread counts once) — an early double-counting bug was found and fixed Dec 27, 2026.

## Checklist item / override

- 10 standard items per file (including taxes/blight, certificate of occupancy, final water, Toron Check, fraud check). Standard items cannot be deleted to bypass a block.
- Open blockers prevent Ready to Close.
- Override record: blocker, overriding admin/super user, **required reason**, timestamp; block stays visible as "Overridden by [admin] — [reason]"; Toron remains explicitly not verified and the fraud flag stays. Owner is notified and can reverse any override. Staff cannot override.

## Toron Check party verification

- Party role: seller, buyer, or lender payoff.
- One-time code: 72-hour expiry, single use, locks after 5 failed tries.
- Stored/shown: party name, callback number, **bank name + last 4 only**. Full account numbers are never taken by staff or stored.
- Verification state + audit trail; red "do not wire" when closing is within 3 days / file is Ready to Close with a party unverified; alerts to owner and office lead.

## Recording

Per closed file: recording method, package reference, confirmation, submitted/recorded dates, aging. Post-closing queue lists outstanding recordings. Simplifile fields exist; live Simplifile submission is not connected.

## BS&A lookup approval

City, fee, BLOCKED state for paywalled data, approver, receipt record. Admin pre-approval caps exist but default OFF and are owner-controlled; account reference/caps were not yet entered at last record. Paywalled items are never cleared automatically.

## Person / role

Name, role (super user / admin / staff-processor / post-closing), PIN credential (set only by owner; values never documented), active/deactivated state. Role changes take effect on the person's next action. See SECURITY.md.

## Import reconciliation (December 27, 2026)

Source: the real "Writtenhouse Order Sheet," all tabs (an earlier 289-row import from the wrong sheet was superseded).

- 3,524 row occurrences parsed → deduped to 3,228 payload orders; merged with 22 CRM-only orders = **3,250 orders**.
- Final: **2,003 closed, 1,003 cancelled, 131 on hold, 100 active, 13 up next**.
- Orders sub-tabs: Active 113 (100 + 13 up next, default), On Hold 131, Closed 2,003, Cancelled 1,003.
- **522 unique past clients** (owner-confirmed on screen); ~1,632 historical rows have no client recorded — left blank, never guessed.
- Dedupe key: normalized file number + normalized address, with a second pass on file number + house number + shared street token. Same file number at genuinely different addresses stays separate.
- Status precedence on cross-tab conflict: closed > on_hold > active > cancelled (post-closing tabs prove a closing). Existing CRM statuses were never downgraded by historical tabs.
- A do-not-do-business tab was deliberately **not** imported.
- A tokenized third-party link found in sheet notes was redacted, not copied. **That token still needs rotation by the owner** (value intentionally absent here).
- Sample/demo data was cleared after count verification.
