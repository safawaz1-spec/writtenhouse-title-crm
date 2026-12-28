# Setup and deployment

## Current deployment

- **Host**: Muse Space, slug `empire-writtenhouse-crm`, on Meta's Muse platform. Owner decision (Dec 26, 2026): keep the CRM on Meta for security.
- **Access**: staff open the CRM inside Muse (phone or laptop/web) and sign in with their individual PIN. Owner signs in as platform-verified super user.
- **Updates**: built through Muse; publishing/syncing to a share link is the owner's tap, on laptop/web only.
- **Share link**: a published link shows a copy of the latest synced version. That copy has separate data, does not run Ask Nena or live email sync, and edits there do not flow back. Treat any share link as sensitive — the copy can show email threads. Named recipients only; do not forward.
- **Install**: Download flow detects phone vs. laptop and goes to the browser install prompt (Android: one confirmation tap; iPhone: Share → Add to Home Screen; inside the Muse app it directs out to Chrome/Safari). Installed name "Writtenhouse," real WH laurel icon. Refresh happens in the background without blinking.

## First-time setup checklist (owner)

1. Sign in as owner; set your own PIN in Admin.
2. Add each staff member; assign role (admin vs. processor vs. post-closing); set each PIN; hand PINs out in person.
3. Confirm admins see all files; confirm a processor sees only their own files plus board basics.
4. Set the office phone shown on agent/lender status links.
5. Decide BS&A pre-approval caps (default OFF) and enter the account reference if enabling.
6. Run one real file end to end: order email → auto-open/route → checklist → Ready to Close → recording queue.
7. Issue one real Toron Check code and have the party complete verification.
8. Preview Ask Nena voices on your device and pick one.
9. Confirm install + icon + name on one Android, one iPhone, one laptop.
10. Rotate the third-party token found in the old order-sheet notes (redacted at import; value not in this repo).

## Known gaps and unproven items (as of Dec 28, 2026)

- **Install/opening outside Muse unconfirmed** on the owner's devices: links kept opening inside Muse instead of Chrome; installed name/logo ("Writtenhouse," not Muse/house) not yet verified on his laptop/phone. This was the top open frustration.
- **PINs**: owner PIN and staff PINs still to set/hand out at last record.
- **Signed-in UI per role** not yet exercised with real PINs; **real file end to end**, **live Gmail sync in daily use**, **live tax-portal pulls**, and **real Toron party verification** unproven. Automated checks (~110) passed against a copy of real data; that is not the same as production proof.
- **Ask Nena voice**: natural-voice fallback bug fixed and five-voice picker added Dec 28; owner's on-device choice/confirmation pending. Voice cloning of any real person requires that person's permission and a recording — parked.
- **Share-link sync**: a link was stuck "still deploying" Dec 27; a fresh link showed the latest version Dec 28 morning, but install from it remained unconfirmed. After later builds, the link needs re-sync before it shows them.
- **DocProbe token rotation** still owed by owner.
- **BS&A**: account reference/caps not entered; no real paywalled lookup completed.
- **Simplifile**: not connected; confirm whether an existing submitter account (possibly via Qualia) can be used, then API/sales route.
- **Qualia API**: inquiry sent Dec 27, 2026; eligibility/gate pricing reply pending.
- **Toron Check insurance**: carrier search in progress with the agency principal; no premium/limits yet.
- **Data quality**: historical closing dates largely absent; ~1,632 imported rows lack a client; some very old On Hold files may want archiving; a few malformed historical file numbers preserved as-is.

## If rebuilding off-platform

You would need to re-create: auth + PIN/role enforcement server-side, the database and import tooling, Gmail sync/routing, AI assistant + voice, notifications, PWA install, and hosting with backups. Budget for the email/AI pieces — those are platform services today, not code in this repo. Keep Qualia (or another approved production system) as system of record for escrow/CPL/jackets/remittance.
