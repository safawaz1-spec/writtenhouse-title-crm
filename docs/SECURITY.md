# Security

## Roles and permissions

| Capability | Super user (owner) | Admin | Processor / staff | Outside parties |
|---|---|---|---|---|
| See files | All | All | Own assigned + board basics | No login |
| Add/remove/deactivate people | Yes | No | No | — |
| Set/reset PINs | Yes | No | No | — |
| Grant/revoke admin | Yes | No | No | — |
| Override Ready-to-Close blocks | Yes, with reason | Yes, with reason | No | — |
| Reverse an override | Yes (anyone's) | No | No | — |
| Delete email (CRM-only) | Yes | Yes | No | — |
| Analytics | Yes | Yes | No | — |
| BS&A pre-approval caps | Yes | No | No | — |
| Toron Check party page | — | — | — | One-time code only |

Rules: the owner is always super user. Role changes take effect on the person's next action. Permissions are enforced server-side, not by hiding UI. Per-file status links and Toron Check code pages are the only outside-party surfaces; agents/lenders/attorneys never get CRM logins.

## Wire-fraud controls (Toron Check)

- One-time codes: 72-hour expiry, single use, lock after 5 failed attempts.
- Staff never receive or enter full bank account numbers. Only bank name + last 4 are stored and shown.
- Callback verification to a known number; full audit trail of issuance, attempts, and verification.
- Red do-not-wire state when closing is within 3 days / Ready to Close with any party unverified; overrides keep Toron explicitly "not verified."
- Toron Check is a workflow control, not an insured product: insurance placement was still being sought at last record. Do not market it as insured or as a replacement for an insured verification vendor.

## Email and AI safety

- The CRM never sends email itself. AI drafts; a named human approves and sends from the mailbox.
- Delete is CRM-only (tombstone), confirmation-gated, owner/admins only; the underlying Gmail is untouched.
- Auto-routing only on confident file matches; weak matches stay unassigned for a human. Manual assignment sticks.
- Ask Nena's legal/financial guidance is precise and citation-backed but is not legal advice.

## Secrets and data handling

- **Nothing secret goes in this repository**: no PINs, passwords, tokens, API keys, client names/addresses, email contents, SSNs, account numbers, or live order data. Documentation and rebuild spec only.
- Known rotation owed: a tokenized third-party link was found in the legacy order-sheet notes and redacted at import; the owner should rotate that token. Its value is intentionally recorded nowhere here.
- Legacy plaintext credential spreadsheets are a known risk in the office; lockdown/rotation was deferred by the owner (Dec 26, 2026) and remains recommended. Values are not reproduced anywhere in these docs.
- Share links are bearer access to a data copy that can include email threads: named recipients only, never forwarded, re-sync deliberately, delete/re-share if exposure is suspected.
- BS&A: no credential sharing with the CRM, no automation/scraping (terms bar it); paywalled lookups require signed-in human approval and a recorded receipt; pre-approval caps default OFF.
- Backups/exports: treat any CRM export (CSV, order data) as client-confidential; store only in owner-controlled locations, never in git.

## Auditability

Audit-logged: Ready-to-Close overrides (with reason, reversible by owner), role/PIN changes, email deletes, Toron Check issuance/attempts/verification, BS&A approvals/receipts. Destructive actions require confirmation.
