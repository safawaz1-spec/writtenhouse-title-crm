# Feature inventory

As built December 25–28, 2026. Writtenhouse-only (an Empire Realty section was removed Dec 26, 2026 at the owner's direction; no data deleted).

## Orders board

- Statuses: New/Untouched, Active, Waiting on Title, Up Next / Ready to Close, On Hold, Closed, Cancelled; fraud flag.
- Sub-tabs Active (default) / On Hold / Closed / Cancelled; filters; file-number and address search.
- Last-worked auto-update; red stale flag at 3+ days; untouched-file escalation.
- Quick-add proposing the next file number; separate Title / Taxes / Commitment notes.
- Historical closed/cancelled searchable, excluded from board/alerts/queues.
- Past Clients view: live rollup (522 clients at import), repeat-business counts, follow-up drafts that never auto-send.

## Shared inbox (orders@ + support@)

- Near-instant sync: background every 2 minutes closed, ~every minute open, manual Sync now with last-synced time. Owner directed immediate, not hourly.
- Needs-reply triage with exclusive counts; website submissions flagged with a Website badge.
- Auto-routing: confident file-matching mail routes to that file's processor; weak matches stay unassigned; manual assignment sticks.
- Order/website email can auto-open a file.
- AI draft replies for staff approval — **the CRM never sends mail itself**.
- Archive and Delete side by side; Delete is owner/admins only, confirmation required, CRM-only tombstone, Gmail untouched.
- Notification bell deep-links to the exact thread/file/task; background refresh without screen blink.

## Closing checklist and overrides

- 10-item checklist per file (incl. taxes/blight, certificate of occupancy, final water, Toron Check, fraud). Open blockers block Ready to Close; standard items can't be deleted to bypass.
- Admins/super user may override per-blocker or all at once **only with a required reason**; audit-logged, owner notified, block stays visible as overridden, Toron stays "not verified," fraud flag stays. Owner can reverse any override. Staff cannot override.
- Checklist step timers/SLA; expiration countdown alerts.

## Per-file tools

- **Taxes & blight pull**: Wayne County delinquent + city current-year + blight, source links, manual entry; some city data may report could-not-verify.
- **BS&A paywall flow**: paywalled cities flag BLOCKED; approval + receipt recording; pre-approval caps default OFF (owner-only). No BS&A login, no auto-pay, no scraping.
- **Final water** reading tracking (staff still order with the city).
- **Certificate of occupancy** required/obtained tracking.
- **Recordings**: per-file section + post-closing outstanding queue with aging; Simplifile method/package/confirmation fields (live Simplifile not connected).
- **Agent/lender status links**: per-file shareable status view (office phone shown once owner sets it).
- Every delete/destructive action asks for confirmation.

## Toron Check (wire-fraud verification)

- One-time secure codes for seller / buyer / lender-payoff parties: 72-hour expiry, single use, lock after 5 tries.
- Party self-service code-entry page; staff never take full account numbers; only bank + last 4 stored/shown; callback verification; full audit trail.
- Red **do-not-wire** warning when closing within 3 days / Ready to Close with a party unverified; alerts to owner and office lead.
- Insurance placement not yet secured — not represented as insured or as a Closinglock/CertifID replacement.

## Ask Nena (AI assistant)

- Renamed from "Ask Salwa" Dec 28, 2026; same personality (direct with staff, precise on legal/financial/client matters) and saved voice/speed settings carried over. The AI identifies as the CRM's helper sharing the name, not the real person.
- File Q&A ("Ask Nena about this file"), reply drafting, contract reading, Michigan title/license guidance with statutory citations (not legal advice).
- Voice: talk + read-aloud, five-voice picker with preview, speed, stop. Preview always plays the natural voice; a device-voice fallback is never substituted silently.
- Runs only inside Muse — not in the public share-link copy.

## Analytics (owner/admins)

KPIs (active pipeline, on hold, closed all-time, close rate — 66.6% at import), pipeline and aging charts, processor scoreboard, top clients/repeat business, deal/city mix, email load/routing, checklist bottlenecks, tasks, recordings, Toron Check, taxes/blight/fees, water/C-of-O, data quality; refresh + CSV export. Closings-by-month fills from go-live (historical closing dates largely absent).

## Training

CRM tutorial, Michigan title lessons, quizzes, per-person progress.

## Admin and identity

- PIN sign-in per person; owner enters as platform-verified super user and sets PINs in Admin.
- Only the owner adds/removes/deactivates people, sets PINs, grants/revokes admin (effective next action).
- Installable home-screen web app: manifest "Writtenhouse Title CRM" / "Writtenhouse," real WH laurel icons, phone-vs-laptop aware Download flow, no instruction sheet.

## Deliberately not built / not connected

No built-in dialer; notifications in-app only; action plans are staff reminders; no outside-party logins; Simplifile and Qualia API not connected; no custom domain on the Space; native app deferred.
