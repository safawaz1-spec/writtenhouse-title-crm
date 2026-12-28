// ============================================================
// GMAIL SYNC — STUB, NOT WIRED UP.
// The Muse-hosted CRM syncs orders@/support@ mailboxes via the
// owner's connected Gmail. This standalone rebuild does NOT sync
// mail yet. To implement: create a Google Cloud OAuth client,
// obtain a refresh token for each mailbox, set the GMAIL_* env
// vars (see .env.example), then poll Gmail API history/messages
// and upsert into email_threads. Rules from the spec that MUST
// hold in any implementation:
//   - CRM never sends email itself; AI drafts need human approval.
//   - Auto-route only on confident file matches; manual assignment sticks.
//   - Delete is a CRM-only tombstone; Gmail is never modified.
// ============================================================
function gmailConfigured(){
  return Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN);
}
async function syncGmail(){
  if(!gmailConfigured()) return {ok:false,stub:true,message:'Gmail sync not configured (stub). Set GMAIL_* env vars and implement lib/gmail-sync.js.'};
  // TODO: implement Gmail API polling here. Intentionally no credentials in code.
  return {ok:false,stub:true,message:'Gmail credentials present but sync implementation is a stub.'};
}
module.exports={syncGmail,gmailConfigured};
