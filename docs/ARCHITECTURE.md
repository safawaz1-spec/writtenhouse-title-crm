# Architecture

## Hosting reality

The CRM is a Muse Space (slug `empire-writtenhouse-crm`) on Meta's Muse platform: a web app with server-side actions and its own database, opened inside Muse on phone or laptop/web, and installable as a home-screen web app (PWA-style) from Chrome/Safari. There is no custom domain directly on a Space; a subdomain/link workaround was discussed but not set up. A native app was deferred.

Consequences a rebuild must respect:

- **Ask Nena AI answers and live email sync run only inside Muse.** A published share-link copy is a snapshot-style copy with separate data; it does not run those services and edits there do not flow back.
- Syncing a new build to a share link is an owner tap on laptop/web.
- Inside the Muse app, the Download/install flow can only direct the user out to Chrome/Safari; iPhone install still requires Share → Add to Home Screen.

## Components

1. **Orders board** — file list grouped by status with sub-tabs (Active / On Hold / Closed / Cancelled; Active is default), filters, file-number/address search, last-worked timestamps that turn red at 3+ days stale, quick-add with next file number.
2. **File workspace** — per-file assignments, notes split into Title / Taxes / Commitment, documents, 10-item closing checklist, tax & blight pull, final-water tracking, certificate-of-occupancy tracking, Toron Check status, recordings section, agent/lender status link.
3. **Shared inbox** — two mailboxes (orders@ and support@ on the company domain) synced near-instantly: background checks every 2 minutes even when closed, about every minute while open, plus a manual "Sync now." Needs-reply triage, website-submission badge, auto-routing, AI draft replies for approval, archive/delete (delete is CRM-only and tombstoned; Gmail is untouched).
4. **Notifications** — in-app bell; email/task items deep-link to the exact thread/task. Background refresh must not blink the screen.
5. **Ask Nena** — AI assistant (renamed from "Ask Salwa" on Dec 28, 2026; same personality: direct/sassy with staff, precise on legal, financial, and client matters). Michigan title/license knowledge with statutory citations, explicitly not legal advice. Contract reading, voice talk + read-aloud with voice picker, preview, speed, and stop. Drafts replies for approval; never sends.
6. **Analytics** — owner/admins only. KPIs, pipeline, aging, processor scoreboard, top clients/repeat business, bottlenecks, CSV export.
7. **Training** — CRM tutorial, Michigan title lessons, quizzes, progress tracking.
8. **Admin** — people, PINs, role grants (owner-only), BS&A pre-approval caps (owner-only, default OFF), audit log, override reversal.

## Integrations and external systems

| System | Status | Notes |
|---|---|---|
| Gmail (orders@, support@) | Connected inside Muse | Sync/routing as above. CRM never sends mail itself. |
| Writtenhouse public website forms | Live-tested Dec 27, 2026 | Order/quote submissions arrive by email and surface in the inbox as needs-reply with a Website badge. |
| Qualia (title production) | System of record; API not connected | Qualia sells API access by purchased "capability gates" to eligible businesses; no public docs/pricing/sandbox. Inquiry email sent Dec 27, 2026; reply pending at last record. CRM must not replace escrow accounting/CPL/jacket/remittance. |
| Simplifile (e-recording) | Researched, not connected | Gated submitter API; Wayne County live; Writtenhouse may already hold a submitter account via Qualia. Recordings are tracked manually with method/package/confirmation fields until connected. |
| BS&A Online (city tax data) | Manual + approval flow only | No API; terms bar automation/scraping. CRM cannot log in or auto-pay. Paywalled lookups flag BLOCKED and require signed-in approval + recorded receipt. Reported fees at research time: Dearborn $6, Detroit $6.35 (detail $6.95); Dearborn Heights summary free, detail may charge. |
| Wayne County delinquent tax | Free source linked | Plus city current-year and blight sources, with manual entry fallback; some city pulls may report could-not-verify. |
| Toron Check insurance | Not placed | Wire-fraud insurance placement via a wholesale/surplus-lines/Lloyd's route was being explored with an insurance agency principal; no carrier, premium, or limits committed. Do not represent Toron Check as insured or as a Closinglock/CertifID replacement. |

### Title-software direction (research, Dec 27, 2026)

Ranked: (1) stay on Qualia + buy the Qualia API; (2) Settlor if leaving Qualia (customer-authorized API gateway, but Michigan forms/pricing unproven); (3) AccuTitle family conditional (CSV sync, Michigan proof required); (4) TitleExpress operational fallback (no customer API); (5) ResWare open but enterprise overkill; (6) SoftPro weakest (no customer API). Excluded: RamQuest/E-Closing (sunsetting), Premier Title/TitleQuest/E-Title, Endpoint/Doma, Pavaso. No underwriter (Stewart, First American, FNF) offers a self-serve API for an independent agent to issue CPLs/jackets or remit from a homegrown CRM — an approved production system stays in the stack regardless.

## Rebuild notes

A faithful rebuild needs: role-enforced server-side authorization (not UI hiding), an audit log for overrides/deletes/role changes, tombstoned email deletes, idempotent import tooling (see DATA-MODEL.md), a no-blink background refresh, install manifest named "Writtenhouse Title CRM" / short name "Writtenhouse" with the real WH laurel icons, and white/blue UI with red reserved for urgent states. Email sending, if ever added, must remain human-approved per message.
