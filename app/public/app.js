const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let me=null;
async function api(path,opts={}){const r=await fetch(path,{headers:{'Content-Type':'application/json'},...opts});
  const d=await r.json().catch(()=>({})); if(!r.ok) throw new Error(d.error||r.status); return d;}
async function login(){try{const d=await api('/api/login',{method:'POST',body:JSON.stringify({name:$('name').value,pin:$('pin').value})});
  me=d.user;show();}catch(e){$('loginMsg').textContent=e.message;}}
async function logout(){await api('/api/logout',{method:'POST'});location.reload();}
function show(){$('login').hidden=true;$('app').hidden=false;$('who').textContent=`${me.name} (${me.role})`;view('board');}
(async()=>{try{me=(await api('/api/me')).user;show();}catch{}})();

async function view(v){const m=$('main');
  if(v==='board'){m.innerHTML=`<div class="row"><input id="q" placeholder="Search file/address/client">
    <select id="st"><option value="">All statuses</option>${['new','active','waiting_title','ready_to_close','on_hold','closed','cancelled'].map(s=>`<option>${s}</option>`).join('')}</select>
    <button class="btn" onclick="loadOrders()">Filter</button></div>
    <div class="card"><h3>New order</h3><input id="na" placeholder="Address"><input id="nc" placeholder="Client">
    <button class="btn" onclick="newOrder()">Add</button></div><div id="orders"></div>`;loadOrders();}
  if(v==='tasks'){const t=await api('/api/tasks');m.innerHTML=`<h2>Tasks</h2>`+t.map(x=>`<div class="card">
    <label><input type="checkbox" ${x.done?'checked':''} onchange="taskDone(${x.id},this.checked)"> ${esc(x.title)}</label>
    <span class="muted">${esc(x.file_number||'')} ${esc(x.assignee_name||'')} ${esc(x.due_date||'')}</span></div>`).join('');}
  if(v==='inbox'){const t=await api('/api/inbox');m.innerHTML=`<h2>Inbox</h2>
    <button class="btn secondary" onclick="syncMail()">Sync now</button> <span id="syncMsg" class="muted"></span>`+
    t.map(x=>`<div class="card"><b>${esc(x.subject)}</b> ${x.website_submission?'<span class="badge">Website</span>':''}
    ${x.needs_reply?'<span class="badge">Needs reply</span>':''}<br><span class="muted">${esc(x.mailbox)} · ${esc(x.participants)} · ${esc(x.file_number||'unlinked')}</span>
    <p>${esc(x.body)}</p></div>`).join('')||'<p>No mail.</p>';}
  if(v==='clients'){const c=await api('/api/past-clients');m.innerHTML=`<h2>Past Clients</h2><table>
    <tr><th>Client</th><th>Files</th><th>Closed</th><th>Last activity</th></tr>`+
    c.map(x=>`<tr><td>${esc(x.client)}</td><td>${x.files}</td><td>${x.closed}</td><td>${esc(x.last_activity)}</td></tr>`).join('')+'</table>';}
  if(v==='analytics'){try{const a=await api('/api/analytics');m.innerHTML=`<h2>Analytics</h2>
    <div class="card">Pipeline: <b>${a.totals.pipeline||0}</b> · On hold: <b>${a.totals.on_hold||0}</b> ·
    Closed: <b>${a.totals.closed||0}</b> · Close rate: <b>${a.close_rate??'—'}%</b> ·
    Inbox waiting: <b>${a.inbox_waiting}</b> · Gmail configured: <b>${a.gmail_configured}</b></div>
    <div class="card"><h3>By status</h3>${a.byStatus.map(s=>`${esc(s.status)}: ${s.c}`).join(' · ')}</div>
    <div class="card"><h3>Checklist bottlenecks</h3>${a.bottlenecks.map(b=>`${esc(b.label)}: ${b.open_count}`).join('<br>')||'None'}</div>
    <div class="card"><h3>Processors</h3>${a.processors.map(p=>`${esc(p.name)} — open ${p.open_files||0}, closed ${p.closed||0}`).join('<br>')}</div>`;}
    catch(e){m.innerHTML=`<p class="urgent">${esc(e.message)}</p>`;}}
  if(v==='admin'){const u=await api('/api/users');m.innerHTML=`<h2>People</h2>`+
    u.map(x=>`<div class="card">${esc(x.name)} <span class="badge">${esc(x.role)}</span> ${x.active?'':'<span class="urgent">inactive</span>'}</div>`).join('')+
    (me.role==='owner'?`<div class="card"><h3>Add person (owner only)</h3><input id="un" placeholder="Name">
    <select id="ur"><option>processor</option><option>admin</option></select><input id="up" placeholder="PIN" maxlength="8">
    <button class="btn" onclick="addUser()">Add</button></div>`:'<p class="muted">Only the owner adds people, sets PINs, and grants admin.</p>');}
}
async function loadOrders(){const q=$('q').value,st=$('st').value;
  const o=await api(`/api/orders?q=${encodeURIComponent(q)}&status=${st}`);
  $('orders').innerHTML=`<table><tr><th>File</th><th>Address</th><th>Client</th><th>Processor</th><th>Status</th><th>Blockers</th></tr>`+
  o.map(x=>`<tr><td><a href="#" onclick="openOrder(${x.id});return false">${esc(x.file_number)}</a>${x.fraud_flag?' <span class="urgent">FRAUD</span>':''}</td>
   <td>${esc(x.address)}</td><td>${esc(x.client)}</td><td>${esc(x.processor_name||'')}</td>
   <td><span class="badge">${esc(x.status)}</span></td>
   <td class="${x.open_blockers?'urgent':''}">${x.open_blockers}</td></tr>`).join('')+'</table>';}
async function newOrder(){await api('/api/orders',{method:'POST',body:JSON.stringify({address:$('na').value,client:$('nc').value})});loadOrders();}
async function openOrder(id){const o=await api('/api/orders/'+id);const m=$('main');
  m.innerHTML=`<button class="btn secondary" onclick="view('board')">← Orders</button>
  ${o.do_not_wire?'<div class="do-not-wire" style="margin:12px 0">DO NOT WIRE — Toron Check party unverified</div>':''}
  <div class="card"><h2>${esc(o.file_number)} — ${esc(o.address)}</h2>
  <p>Client: ${esc(o.client)} · Status: <b>${esc(o.status)}</b> · Closing: ${esc(o.closing_date||'—')}</p>
  <select id="ns">${['new','active','waiting_title','ready_to_close','on_hold','closed','cancelled'].map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select>
  <button class="btn" onclick="setStatus(${o.id})">Update status</button> <span id="stMsg" class="urgent"></span>
  <h3>Notes</h3><textarea id="tn" rows="2" style="width:100%" placeholder="Title notes">${esc(o.title_notes)}</textarea>
  <button class="btn secondary" onclick="saveNotes(${o.id})">Save notes</button></div>
  <div class="card"><h3>Closing checklist (blockers stop Ready to Close)</h3>
  ${o.checklist.map(c=>`<div class="row"><label><input type="checkbox" ${c.state==='done'?'checked':''}
    onchange="checkItem(${o.id},${c.id},this.checked)"> ${esc(c.label)}${c.is_blocker?' <span class="badge">blocker</span>':''}</label>
    ${c.override_id?`<span class="muted">Overridden by ${esc(c.override_by_name)} — ${esc(c.override_reason)}</span>
      ${me.role==='owner'?`<button class="btn secondary" onclick="reverseOverride(${c.override_id},${o.id})">Reverse</button>`:''}`
    :(c.is_blocker&&c.state==='open'&&(me.role!=='processor')?`<button class="btn secondary" onclick="overrideItem(${o.id},${c.id})">Override</button>`:'')}
  </div>`).join('')}</div>
  <div class="card"><h3>Toron Check</h3>${o.toron.map(t=>`<p>${esc(t.party_role)} ${esc(t.party_name)} —
    ${t.verified_at?`verified ${esc(t.bank_name)} ****${esc(t.account_last4)}`:'<span class="urgent">not verified</span>'}</p>`).join('')||'<p>No parties yet.</p>'}
  <select id="tr"><option>seller</option><option>buyer</option><option>lender_payoff</option></select>
  <input id="tp" placeholder="Party name"><button class="btn" onclick="issueToron(${o.id})">Issue code</button>
  <p id="toronMsg"></p><p class="muted">Party page: <a href="/toron">/toron</a> (bank + last 4 only)</p></div>
  <div class="card"><h3>Tasks</h3>${o.tasks.map(t=>`<p>${t.done?'✓':'○'} ${esc(t.title)} <span class="muted">${esc(t.assignee_name||'')}</span></p>`).join('')}</div>`;}
async function setStatus(id){try{await api('/api/orders/'+id,{method:'PATCH',body:JSON.stringify({status:$('ns').value})});openOrder(id);}
  catch(e){$('stMsg').textContent=e.message;}}
async function saveNotes(id){await api('/api/orders/'+id,{method:'PATCH',body:JSON.stringify({title_notes:$('tn').value})});}
async function checkItem(oid,iid,done){await api(`/api/orders/${oid}/checklist/${iid}`,{method:'PATCH',body:JSON.stringify({state:done?'done':'open'})});openOrder(oid);}
async function overrideItem(oid,iid){const reason=prompt('Reason required for override:');if(!reason)return;
  await api(`/api/orders/${oid}/override`,{method:'POST',body:JSON.stringify({checklist_item_id:iid,reason})});openOrder(oid);}
async function reverseOverride(id,oid){await api(`/api/overrides/${id}/reverse`,{method:'POST'});openOrder(oid);}
async function issueToron(id){const d=await api(`/api/orders/${id}/toron`,{method:'POST',
  body:JSON.stringify({party_role:$('tr').value,party_name:$('tp').value})});
  $('toronMsg').innerHTML=`One-time code (show once): <b>${d.code}</b> — expires in 72h.`;}
async function taskDone(id,done){await api('/api/tasks/'+id,{method:'PATCH',body:JSON.stringify({done})});}
async function syncMail(){const d=await api('/api/inbox/sync',{method:'POST'});$('syncMsg').textContent=d.message||'Synced';}
async function addUser(){await api('/api/users',{method:'POST',body:JSON.stringify({name:$('un').value,role:$('ur').value,pin:$('up').value})});view('admin');}
