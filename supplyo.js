/* SupplyPilot owner side */
const OT=[['rq','Requests'],['st','Stock and alerts'],['po','Purchase orders'],['rep','Report'],['inbox','Inbox'],['set','Settings']];
let OPOLL=null;
async function refresh(){const r=await api('su_dump');if(r.ok)S.d=r}
async function call(a,x){const r=await api(a,x);if(!r.ok)alert(r.error||'Failed');await refresh();return r}
const qty=i=>(i.batches||[]).reduce((a,b)=>a+b.q,0);
const days=d=>Math.floor((new Date(S.d.today+'T00:00:00Z')-new Date(d+'T00:00:00Z'))/86400000);
function ownerInit(){
 $('#who').innerHTML='<span style="font-size:13px">Owner view | <a href="supply.html" style="color:#fff">Customer view</a> | <a href="#" id="lo" style="color:#fff">Log out</a></span>';
 $('#lo').onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_pin');location.href='supply.html'};
 $('#app').onclick=onClick;ownerRender();
}
function ownerRender(){
 clearInterval(OPOLL);
 $('#app').innerHTML=tabsHTML(OT,S.otab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.otab=b.dataset.k;ownerRender()});
 ({rq:rqV,st:stV,po:poV,rep:repV,inbox:inboxV,set:setV})[S.otab]($('#v'));
 if(['rq','inbox'].includes(S.otab))OPOLL=setInterval(async()=>{if(document.activeElement&&document.activeElement.matches('input,textarea,select'))return;await refresh();({rq:rqV,inbox:inboxV})[S.otab]($('#v'))},15000);
}
async function onClick(e){
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,ref=b.dataset.ref;
 if(a==='ap'){await call('su_status',{ref,status:'Approved'});ownerRender()}
 else if(a==='rj'){const reason=prompt('Reason for rejecting (customer will see this)','Out of stock');if(reason===null)return;await call('su_status',{ref,status:'Rejected',reason});ownerRender()}
 else if(a==='dp'){const r=S.d.rs.find(x=>x.ref===ref);const vehicle=prompt('Vehicle number','WB 02 AB 1234');if(vehicle===null)return;const driver=prompt('Driver name and phone','');if(driver===null)return;const eta=prompt('Delivery date (yyyy-mm-dd)',r.need>S.d.today?r.need:addDays(S.d.today,1));if(!eta)return;await call('su_status',{ref,status:'Dispatched',vehicle,driver,eta});ownerRender()}
 else if(a==='dl'){await call('su_status',{ref,status:'Delivered'});ownerRender()}
 else if(a==='pay'){await call('su_pay',{ref,paid:b.dataset.v==='1'});ownerRender()}
 else if(a==='ch'){printHTML(challan(S.d.rs.find(x=>x.ref===ref),S.d.cfg))}
 else if(a==='rc'){await call('su_porecv',{ref});ownerRender()}
 else if(a==='pc'){if(confirm('Cancel purchase order '+ref+'?')){await call('su_pocancel',{ref});ownerRender()}}
 else if(a==='pp'){const o=S.d.po.find(x=>x.ref===ref);printHTML(`<h2>Purchase order ${esc(o.ref)}</h2><b>${esc(o.sn)}</b><br>Expected ${fmtD(o.eta)}<hr><table>${o.items.map(i=>`<tr><td>${esc(i.n)} (${esc(i.unit)})</td><td>${i.q}</td><td>${inr(i.cost)}</td><td>${inr(i.q*i.cost)}</td></tr>`).join('')}<tr><td colspan="3"><b>Total</b></td><td><b>${inr(o.total)}</b></td></tr></table><hr>${esc(S.d.cfg.name)} | +${esc(S.d.cfg.phone)}`)}
 else if(a==='adj'){const id=b.dataset.id;const n=Number(prompt('Add (+) or remove (-) units, e.g. 10 or -2',''));if(!n)return;await call('su_adj',{id,q:n});ownerRender()}
}
function rqCard(r){const open=['Requested','Approved'].includes(r.status);return `<div class="ord"><b>${esc(r.ref)}</b> <span class="tag">${esc(r.status)}</span> <span class="tag">${esc(r.pay)}</span> <span class="tag">${r.src}</span> <span class="muted">need by ${fmtD(r.need)}</span><br>${esc(r.outlet)} ${esc(r.phone)}<br>${r.items.map(i=>`${esc(i.n)} x ${i.q}`).join(', ')}<br><b>${inr(r.total)}</b>${r.vehicle?` <span class="muted">| ${esc(r.vehicle)} ${esc(r.driver||'')} ${r.eta?'| '+fmtD(r.eta):''}</span>`:''}${r.reason?` <span class="warn">${esc(r.reason)}</span>`:''}${r.note?`<br><span class="muted">Note: ${esc(r.note)}</span>`:''}<div class="grp">${r.status==='Requested'?`<button class="btn sm grn" data-a="ap" data-ref="${r.ref}">Approve</button>`:''}${r.status==='Approved'?`<button class="btn sm grn" data-a="dp" data-ref="${r.ref}">Dispatch</button>`:''}${r.status==='Dispatched'?`<button class="btn sm grn" data-a="dl" data-ref="${r.ref}">Mark delivered</button>`:''}${open?`<button class="btn sm red" data-a="rj" data-ref="${r.ref}">Reject</button>`:''}${['Cancelled','Rejected'].includes(r.status)?'':(r.pay==='Paid'?`<button class="btn sm alt" data-a="pay" data-ref="${r.ref}" data-v="0">Undo paid</button>`:`<button class="btn sm" data-a="pay" data-ref="${r.ref}" data-v="1">Mark paid</button>`)}<button class="btn sm alt" data-a="ch" data-ref="${r.ref}">Print</button></div></div>`}
function rqV(v){
 S.rf=S.rf||'open';const F={open:r=>['Requested','Approved','Dispatched'].includes(r.status),new:r=>r.status==='Requested',dispatch:r=>r.status==='Approved',transit:r=>r.status==='Dispatched',delivered:r=>r.status==='Delivered',unpaid:r=>r.pay!=='Paid'&&!['Cancelled','Rejected'].includes(r.status),all:()=>1};
 const L=S.d.rs.filter(F[S.rf]).sort((a,b)=>a.need<b.need?-1:1);const alerts=S.d.cfg.items.filter(i=>i.on&&qty(i)<=i.min).length;
 v.innerHTML=`<div class="panel"><b>${S.d.rs.filter(F.new).length}</b> waiting approval | ${S.d.rs.filter(F.dispatch).length} to dispatch | ${S.d.rs.filter(F.transit).length} in transit${alerts?` | <span class="warn">${alerts} item(s) at or below minimum</span>`:''} | ${S.d.rq.filter(r=>r.status==='Received').length} new message(s)<div class="chips" style="margin-top:6px">${[['open','Open'],['new','New'],['dispatch','To dispatch'],['transit','In transit'],['delivered','Delivered'],['unpaid','Unpaid'],['all','All']].map(([k,l])=>`<button class="chip ${S.rf===k?'on':''}" data-f="${k}">${l}</button>`).join('')}</div></div>`+(L.map(rqCard).join('')||'<div class="panel">No requests here.</div>');
 v.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{S.rf=b.dataset.f;rqV(v)});
}
/* ---------- stock ---------- */
function ageing(i){const a={a:0,b:0,c:0};(i.batches||[]).forEach(b=>{const d=days(b.d);if(d<=30)a.a+=b.q;else if(d<=60)a.b+=b.q;else a.c+=b.q});return a}
function stV(v){
 const L=JSON.parse(JSON.stringify(S.d.cfg.items)),res=S.d.res||{};
 const need=L.filter(i=>i.on&&qty(i)<=i.min);
 v.innerHTML=(need.length?`<div class="panel" style="border-left:6px solid #c92a2a"><h3>Reorder alerts</h3>${need.map(i=>`<div>${i.em} <b>${esc(i.n)}</b>: ${qty(i)} in stock (minimum ${i.min}). Suggested order <b>${i.reorder}</b> from ${esc((S.d.cfg.sups.find(s=>s.id===i.sup)||{}).n||'-')}</div>`).join('')}<p><button class="btn" id="mk">Create purchase order from alerts</button></p></div>`:'<div class="panel ok">All items are above their minimum.</div>')+
 `<div class="panel"><h3>Stock and ageing</h3><div style="overflow-x:auto"><table class="t"><tr><th>Item</th><th>In stock</th><th>Reserved</th><th>Min</th><th>0-30 d</th><th>31-60 d</th><th>60+ d</th><th></th></tr>${L.map(i=>{const a=ageing(i),q=qty(i);return `<tr class="${q<=0?'out':q<=i.min?'low':''}"><td>${i.em} ${esc(i.n)}<br><span class="muted">${esc(i.unit)}${i.on?'':' (hidden)'}</span></td><td><b>${q}</b></td><td>${res[i.id]||0}</td><td>${i.min}</td><td>${a.a}</td><td>${a.b}</td><td class="${a.c?'warn':''}">${a.c}${a.c?' ⚠':''}</td><td><button class="btn sm alt" data-a="adj" data-id="${i.id}">Adjust</button></td></tr>`}).join('')}</table></div><p class="muted">Dispatch uses the oldest stock first. Red = out, yellow = at or below minimum. 60+ days is ageing stock, sell it first.</p><p><button class="btn" id="ed">Edit items, prices and thresholds</button></p></div><div id="edp"></div>`;
 if($('#mk'))$('#mk').onclick=()=>{S.poPre=need.map(i=>({id:i.id,q:i.reorder,sup:i.sup}));S.otab='po';ownerRender()};
 $('#ed').onclick=()=>{$('#edp').innerHTML=`<div class="panel"><h3>Edit items</h3><div id="pl"></div><p><button class="btn alt" id="ap">+ Add item</button> <button class="btn" id="sv">Save items</button> <span id="msg"></span></p></div>`;
  const sups=S.d.cfg.sups;
  const draw=()=>{$('#pl').innerHTML=L.map((p,i)=>`<div class="ord" data-i="${i}"><div class="row2"><div><label>Name</label><input data-f="n" value="${esc(p.n)}"></div><div><label>Category</label><input data-f="cat" value="${esc(p.cat)}"></div><div><label>Unit</label><input data-f="unit" value="${esc(p.unit)}"></div><div><label>Icon</label><input data-f="em" value="${esc(p.em)}" style="width:60px"></div></div><div class="row2"><div><label>Sell price ₹</label><input data-f="price" type="number" value="${p.price}"></div><div><label>Cost ₹</label><input data-f="cost" type="number" value="${p.cost}"></div><div><label>Minimum stock</label><input data-f="min" type="number" value="${p.min}"></div><div><label>Reorder qty</label><input data-f="reorder" type="number" value="${p.reorder}"></div><div><label>Supplier</label><select data-f="sup">${sups.map(s=>`<option value="${s.id}" ${p.sup===s.id?'selected':''}>${esc(s.n)}</option>`).join('')}</select></div></div><label style="display:inline"><input data-f="on" type="checkbox" style="width:auto" ${p.on?'checked':''}> Show to customers</label> <button class="btn sm red" data-x="1">Remove</button></div>`).join('');$('#pl').querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{col();L.splice(+b.closest('.ord').dataset.i,1);draw()})};
  const col=()=>$('#pl').querySelectorAll('.ord').forEach(o=>{const p=L[+o.dataset.i];o.querySelectorAll('[data-f]').forEach(i=>{const f=i.dataset.f,val=i.value;if(f==='on')p.on=i.checked?1:0;else if(['price','cost','min','reorder'].includes(f))p[f]=Number(val)||0;else p[f]=val})});
  draw();$('#ap').onclick=()=>{col();L.push({id:'X'+(100+Math.floor(Math.random()*900)),n:'New item',cat:'General',unit:'unit',min:5,reorder:20,sup:sups[0].id,cost:100,price:120,em:'📦',on:0,batches:[]});draw()};
  $('#sv').onclick=async()=>{col();const ids=L.map(p=>p.id);if(new Set(ids).size!==ids.length){$('#msg').className='warn';$('#msg').textContent='Ids must differ';return}const r=await call('su_setitems',{items:L});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':'';if(r.ok)setTimeout(()=>stV(v),600)}};
}
/* ---------- purchase orders ---------- */
function poV(v){
 const c=S.d.cfg,pre=S.poPre;S.poPre=null;const supSel=pre&&pre[0]?pre[0].sup:c.sups[0].id;
 v.innerHTML=`<div class="panel"><h3>New purchase order</h3><div class="row2"><div><label>Supplier</label><select id="sp">${c.sups.map(s=>`<option value="${s.id}" ${s.id===supSel?'selected':''}>${esc(s.n)}</option>`).join('')}</select></div><div><label>Expected delivery</label><input id="et" type="date" value="${addDays(S.d.today,3)}"></div></div><div id="ln"></div><p><button class="btn" id="go">Place order with supplier</button> <span id="msg" class="warn"></span></p></div><div id="lst"></div>`;
 const draw=()=>{const sup=$('#sp').value;const its=c.items.filter(i=>i.sup===sup);$('#ln').innerHTML=its.map(i=>{const p=pre&&pre.find(x=>x.id===i.id);return `<div class="dish"><div>${i.em} ${esc(i.n)} <span class="muted">${esc(i.unit)} | stock ${qty(i)} | cost ${inr(i.cost)}</span></div><input type="number" min="0" data-q="${i.id}" style="width:80px" value="${p&&(p.sup===sup)?p.q:0}"></div>`}).join('')||'<p class="muted">No items linked to this supplier.</p>'};
 $('#sp').onchange=()=>{draw()};draw();
 $('#go').onclick=async()=>{const items=[...document.querySelectorAll('[data-q]')].map(i=>({id:i.dataset.q,q:+i.value})).filter(x=>x.q>0);const r=await api('su_po',{sup:$('#sp').value,eta:$('#et').value,items});if(!r.ok){$('#msg').textContent=r.error;return}await refresh();poV(v)};
 const L=S.d.po.slice().sort((a,b)=>a.at<b.at?1:-1);
 $('#lst').innerHTML=L.map(o=>`<div class="ord"><b>${esc(o.ref)}</b> <span class="tag">${esc(o.status)}</span> ${esc(o.sn)} | expected ${fmtD(o.eta)}<br>${o.items.map(i=>`${esc(i.n)} x ${i.q}`).join(', ')}<br><b>${inr(o.total)}</b><div class="grp">${o.status==='Ordered'?`<button class="btn sm grn" data-a="rc" data-ref="${o.ref}">Mark received (adds stock)</button><button class="btn sm red" data-a="pc" data-ref="${o.ref}">Cancel</button>`:''}<button class="btn sm alt" data-a="pp" data-ref="${o.ref}">Print</button></div></div>`).join('')||'<div class="panel">No purchase orders yet.</div>';
}
/* ---------- report ---------- */
function repV(v){
 const T=S.d.today;S.rr=S.rr||{from:addDays(T,-30),to:addDays(T,30)};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Needed from</label><input id="f" type="date" value="${S.rr.from}"></div><div><label>to</label><input id="t" type="date" value="${S.rr.to}"></div><div style="flex:0"><button class="btn" id="go">Show</button></div></div></div><div id="out"></div>`;
 const show=()=>{S.rr={from:$('#f').value,to:$('#t').value};const f=S.rr.from,t=S.rr.to,A=S.d.rs.filter(r=>r.need>=f&&r.need<=t),D=A.filter(r=>r.status==='Delivered'),open=A.filter(r=>['Requested','Approved','Dispatched'].includes(r.status)),cnt=s=>A.filter(r=>r.status===s).length;
  const it={};D.forEach(r=>r.items.forEach(i=>{it[i.n]=it[i.n]||{q:0,v:0};it[i.n].q+=i.q;it[i.n].v+=i.q*i.price}));const top=Object.keys(it).sort((a,b)=>it[b].v-it[a].v);
  const ag=S.d.cfg.items.reduce((a,i)=>{const x=ageing(i);a.a+=x.a*i.cost;a.b+=x.b*i.cost;a.c+=x.c*i.cost;return a},{a:0,b:0,c:0});
  $('#out').innerHTML=`<div class="panel"><h3>${fmtD(f)} to ${fmtD(t)}</h3><p><b>${A.length}</b> requests | Delivered <b>${D.length}</b> worth <b>${inr(D.reduce((a,r)=>a+r.total,0))}</b> | Open ${open.length} (${inr(open.reduce((a,r)=>a+r.total,0))})<br>Rejected ${cnt('Rejected')} | Cancelled ${cnt('Cancelled')} | Unpaid delivered ${inr(D.filter(r=>r.pay!=='Paid').reduce((a,r)=>a+r.total,0))}</p></div><div class="panel"><h3>Top items delivered</h3>${top.slice(0,8).map(k=>`<div>${esc(k)}: <b>${it[k].q}</b> | ${inr(it[k].v)}<div class="bar"><i style="width:${Math.round(it[k].v/it[top[0]].v*100)}%"></i></div></div>`).join('')||'No deliveries in this period.'}</div><div class="panel"><h3>Stock value by age (at cost)</h3><p>0-30 days ${inr(ag.a)} | 31-60 days ${inr(ag.b)} | <span class="${ag.c?'warn':''}">60+ days ${inr(ag.c)}</span></p><p><button class="btn sm" id="csv">Download CSV</button></p></div>`;
  $('#csv').onclick=()=>{const rows=[['Request','Outlet','Phone','Needed','Items','Total','Status','Payment']].concat(A.map(r=>[r.ref,r.outlet,r.phone,r.need,r.items.map(i=>i.n+' x'+i.q).join('; '),r.total,r.status,r.pay]));const csv=rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`requests-${f}-to-${t}.csv`;a.click()}};
 $('#go').onclick=show;show();
}
function inboxV(v){
 const P=S.d.rq.slice().sort((a,b)=>a.at<b.at?1:-1),sts=['Received','In progress','Done','Closed'];
 v.innerHTML=`<div class="panel"><b>${P.length}</b> messages: ${P.filter(p=>p.status==='Received').length} new</div>`+(P.map(p=>`<div class="ord"><b>${esc(p.ref)}</b> <span class="tag">${esc(p.type)}</span> <span class="tag">${esc(p.status)}</span> <span class="muted">${new Date(p.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</span><br>${esc(p.name)} | ${esc(p.phone)}${p.request?' | request '+esc(p.request):''}<br>${esc(p.msg)}<div class="row2" style="margin-top:6px"><div style="flex:0"><select data-s="${esc(p.ref)}">${sts.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}</select></div><div><input data-r="${esc(p.ref)}" placeholder="Reply" value="${esc(p.reply||'')}"></div><div style="flex:0"><button class="btn sm" data-sv="${esc(p.ref)}">Save</button></div></div></div>`).join('')||'<div class="panel">Nothing yet.</div>');
 v.querySelectorAll('[data-sv]').forEach(b=>b.onclick=async()=>{const ref=b.dataset.sv;await call('su_rupd',{ref,status:v.querySelector(`[data-s="${ref}"]`).value,reply:v.querySelector(`[data-r="${ref}"]`).value});inboxV(v)});
}
function setV(v){
 const c=S.d.cfg;
 v.innerHTML=`<div class="panel"><h3>Hub settings</h3><div class="row2"><div><label>Name</label><input id="n" value="${esc(c.name)}"></div><div><label>Phone (with 91)</label><input id="p" value="${esc(c.phone)}"></div></div><label>Terms</label><textarea id="tm" rows="3">${esc(c.terms)}</textarea><p><button class="btn" id="sv">Save</button> <span id="msg"></span></p></div><div class="panel"><h3>Clear demo data</h3><div class="grp">${[['requests','Requests'],['orders','Purchase orders'],['messages','Messages'],['all','Everything (also resets stock)']].map(([k,l])=>`<button class="btn sm red" data-c="${k}">Clear ${l}</button>`).join('')}</div></div>`;
 $('#sv').onclick=async()=>{const r=await call('su_setcfg',{cfg:{name:$('#n').value,phone:$('#p').value,terms:$('#tm').value}});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':''};
 v.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{if(confirm('Clear '+b.dataset.c+'? This cannot be undone.')){await call('su_clear',{what:b.dataset.c});setV(v)}});
}
