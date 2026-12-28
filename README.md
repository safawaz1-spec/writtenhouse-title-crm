# Writtenhouse Title CRM

Internal operations CRM for Writtenhouse Title Services (Dearborn, Michigan) — orders board, shared inbox triage, closing checklist, wire-verification workflow (Toron Check), analytics, and staff training. Built December 25–28, 2026.

## Where the running code lives — read this first

**This repository is documentation and a rebuild specification only. It does not contain the running application code, and it contains no live data.**

- The running CRM lives in a **Muse Space, slug `empire-writtenhouse-crm`**, hosted on Meta's Muse platform. The owner chose to keep it there for security.
- **Ask Nena** (the AI assistant) and **live email sync** run only inside Muse. They do not run in a public share-link copy.
- A public share link, when published, shows **a copy** of the CRM. That copy keeps **its own separate data**; changes made through the link do not flow back into the main CRM, and the copy does not run Ask Nena answers or live email sync.
- Publishing/syncing updates to a share link is an owner action taken from laptop/web.
- Qualia remains the title production system of record (escrow accounting, CPLs, jackets, remittance, policy issuance) for now. This CRM is the front door: intake, workflow, communication, and follow-up.

## What it replaced

A tabbed spreadsheet ("Writtenhouse Order Sheet") in which file status was encoded by which tab a row sat on. The full sheet was imported on December 27, 2026: **3,250 orders all time** (2,003 closed, 1,003 cancelled, 131 on hold, 100 active, 13 up next) and **522 unique past clients**. Historical closed/cancelled files are searchable but excluded from the board, alerts, and queues.

## Documents

| File | Contents |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System shape, components, integrations, rebuild notes |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md) | Entities, fields, statuses, import reconciliation |
| [docs/FEATURES.md](docs/FEATURES.md) | Feature inventory as built |
| [docs/SETUP-AND-DEPLOYMENT.md](docs/SETUP-AND-DEPLOYMENT.md) | Access, PINs, install, sharing, known gaps |
| [docs/SECURITY.md](docs/SECURITY.md) | Roles, permissions, wire-fraud controls, data-handling rules |

## Ground rules baked into the product

1. The CRM **never sends email itself**. AI drafts replies; a human approves and sends.
2. Staff **never see or take full bank account numbers**. Wire verification stores bank name + last 4 only.
3. **No outside-party logins.** Agents, lenders, and attorneys do not get CRM accounts; per-file verification links are the exception.
4. Only the owner adds/removes people, sets PINs, and grants or revokes admin rights.
5. Ready-to-Close blockers can be overridden only by an admin/super user, only with a written reason, always audit-logged and reversible by the owner.
6. No secrets, client data, or credentials belong in this repository — ever. See [docs/SECURITY.md](docs/SECURITY.md).

## Status snapshot (December 28, 2026)

Built and checked (~110 automated checks against a copy of real data). Still unproven at that date: signed-in UI per role, a real client file end to end, live Gmail sync in production use, live tax-portal pulls, Ask Nena voice choice on the owner's device, a real Toron Check party completing verification, staff PINs handed out, and download/install confirmation on staff devices. Details in [docs/SETUP-AND-DEPLOYMENT.md](docs/SETUP-AND-DEPLOYMENT.md).
