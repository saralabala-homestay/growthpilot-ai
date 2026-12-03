/* FoodAI owner side */
const OT=[['live','Live orders'],['pos','New order'],['kot','Kitchen (KOT)'],['tables','Tables & bills'],['menu','Menu'],['inv','Inventory'],['srep','Stock report'],['sales','Sales'],['portal','Inbox'],['set','Settings']];
let OPOLL=null,TPOLL=null;
const ing=id=>(S.d.ing.find(i=>i.id===id)||{n:id,u:''});
const ordN=o=>o.type==='dinein'?'Table '+o.table:o.type==='takeaway'?'Takeaway':'Delivery';
const activeOrders=()=>S.d.orders.filter(o=>o.status!=='Cancelled'&&!(o.status==='Served'&&o.pay==='Paid')).sort((a,b)=>a.no-b.no);
async function refresh(){const r=await api('fd_dump');if(r.ok)S.d=r}
function ownerInit(){
 $('#who').innerHTML='<span style="font-size:13px">Owner view | <a href="food.html" style="color:#fff">Customer view</a> | <a href="#" id="lo" style="color:#fff">Log out</a></span>';
 $('#lo').onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_pin');location.href='food.html'};
 $('#app').onclick=onClick;
 TPOLL=setInterval(()=>{document.querySelectorAll('[data-t]').forEach(e=>{e.textContent=mins(+e.dataset.t)+' min'})},20000);
 ownerRender();
}
function ownerRender(){
 clearInterval(OPOLL);OPOLL=null;
 $('#app').innerHTML=tabsHTML(OT,S.otab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.otab=b.dataset.k;ownerRender()});
 ({live:liveV,pos:posV,kot:kotV,tables:tablesV,menu:menuV,inv:invV,srep:srepV,sales:salesV,portal:portalV,set:setV})[S.otab]($('#v'));
 if(['live','kot','tables','portal'].includes(S.otab))OPOLL=setInterval(async()=>{if(document.activeElement&&document.activeElement.matches('input,textarea,select'))return;await refresh();ownerRender2()},10000);
}
function ownerRender2(){({live:liveV,kot:kotV,tables:tablesV,portal:portalV})[S.otab]($('#v'))}
async function call(a,x){const r=await api(a,x);if(!r.ok)alert(r.error||'Failed');await refresh();return r}
async function onClick(e){
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,id=b.dataset.id;
 if(a==='kot'){await call('fd_kotset',{id,station:b.dataset.s,st:b.dataset.to});ownerRender2()}
 else if(a==='served'){await call('fd_ostatus',{id,status:'Served'});ownerRender2()}
 else if(a==='pay'){await call('fd_opay',{id,paid:1,mode:b.dataset.m});ownerRender2()}
 else if(a==='unpay'){await call('fd_opay',{id,paid:0});ownerRender2()}
 else if(a==='cancel'){if(confirm('Cancel order '+id+'? Stock is returned.')){await call('fd_ocancel',{id});ownerRender2()}}
 else if(a==='pkot')printKOT(id,b.dataset.s);
 else if(a==='pbill')printBill(b.dataset.ids.split(','));
 else if(a==='tpay'){for(const i of b.dataset.ids.split(','))await api('fd_opay',{id:i,paid:1,mode:b.dataset.m});await refresh();ownerRender2()}
}
function kotKey(o){return Object.keys(o.kot)}
function printKOT(id,st){const o=S.d.orders.find(x=>x.id===id);if(!o)return;const L=o.items.filter(l=>l.st===st);printHTML(`<b>KOT ${esc(o.id)}</b> - ${esc(st)}<br>${ordN(o)} | ${fmtT(o.at)}<hr><table>${L.map(l=>`<tr><td>${esc(l.n)}${l.note?'<br><i>'+esc(l.note)+'</i>':''}</td><td>x ${l.q}</td></tr>`).join('')}</table><hr>${o.note?'Note: '+esc(o.note):''}`)}
function printBill(ids){const os=ids.map(i=>S.d.orders.find(o=>o.id===i)).filter(Boolean);if(!os.length)return;const m={};os.forEach(o=>o.items.forEach(l=>{const k=l.id+'|'+l.p;m[k]=m[k]||{n:l.n,p:l.p,q:0};m[k].q+=l.q}));const sub=os.reduce((a,o)=>a+o.sub,0),gst=os.reduce((a,o)=>a+o.gst,0),tot=os.reduce((a,o)=>a+o.total,0);
 printHTML(`<center><b>${esc(S.d.cfg.name)}</b><br>Bill | ${new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}<br>${os.map(o=>o.id).join(', ')} | ${ordN(os[0])}</center><hr><table>${Object.values(m).map(x=>`<tr><td>${esc(x.n)} x ${x.q}</td><td>${inr(x.p*x.q)}</td></tr>`).join('')}</table><hr><table><tr><td>Subtotal</td><td>${inr(sub)}</td></tr><tr><td>GST ${S.d.cfg.gst}%</td><td>${inr(gst)}</td></tr><tr><td><b>Total</b></td><td><b>${inr(tot)}</b></td></tr></table><hr><center>Thank you! Visit again.</center>`)}
/* ---------- live orders ---------- */
function liveV(v){
 const L=activeOrders(),done=S.d.orders.filter(o=>o.status==='Served'&&o.pay==='Paid').length;
 v.innerHTML=`<div class="panel"><b>${L.length}</b> open order${L.length===1?'':'s'} | ${done} completed | refreshes every 10 s <button class="btn sm alt" id="rf">Refresh now</button></div>`+(L.map(o=>{const u=o.pay==='Reference submitted';return `<div class="ord"><b>${esc(o.id)}</b> | ${ordN(o)} | ${fmtT(o.at)} <span class="tag">${o.status}</span> <span class="tag">${o.pay}${o.mode?' '+o.mode:''}</span> <span class="tag">${o.src==='staff'?'staff':'customer'}</span><br>${o.items.map(l=>`${esc(l.n)} x${l.q}`).join(', ')}<br><span class="muted">${esc(o.name)} ${esc(o.phone)} ${o.addr?'| '+esc(o.addr):''} ${o.note?'| Note: '+esc(o.note):''}</span><br><b>${inr(o.total)}</b>${u?` <span class="warn">UTR: ${esc(o.ref)}</span>`:''}
 <div class="grp">${o.status==='Ready'?`<button class="btn sm grn" data-a="served" data-id="${o.id}">Mark served</button>`:''}${o.pay==='Paid'?`<button class="btn sm alt" data-a="unpay" data-id="${o.id}">Undo paid</button>`:['Cash','UPI','Card'].map(m=>`<button class="btn sm" data-a="pay" data-id="${o.id}" data-m="${m}">Paid ${m}</button>`).join('')}<button class="btn sm alt" data-a="pbill" data-ids="${o.id}">Print bill</button>${kotKey(o).map(s=>`<button class="btn sm alt" data-a="pkot" data-id="${o.id}" data-s="${esc(s)}">KOT ${esc(s)}</button>`).join('')}<button class="btn sm red" data-a="cancel" data-id="${o.id}">Cancel</button></div></div>`}).join('')||'<div class="panel">No open orders.</div>');
 $('#rf').onclick=async()=>{await refresh();ownerRender2()};
}
/* ---------- POS ---------- */
function posV(v){
 S.pos=S.pos||{items:{},type:'dinein'};const P=S.pos;
 const menu=S.d.menu.filter(d=>d.on);
 v.innerHTML=`<div class="panel"><h3>Take an order (staff)</h3><div class="row2"><div><label>Type</label><select id="ty"><option value="dinein">Dine in</option><option value="takeaway">Takeaway</option><option value="delivery">Delivery</option></select></div><div><label>Table</label><select id="tb">${S.d.cfg.tables.map(t=>`<option>${t.id}</option>`).join('')}</select></div><div><label>Name</label><input id="nm"></div><div><label>Mobile</label><input id="ph" inputmode="numeric" maxlength="10"></div></div><div class="row2"><div><label>Address (delivery)</label><input id="ad"></div><div><label>Note</label><input id="nt"></div></div></div>
 <div class="panel"><input id="sq" placeholder="Search dish"><div id="pl"></div></div><div class="panel"><div id="pc"></div><p><button class="btn" id="go">Send to kitchen</button> <span id="msg" class="warn"></span></p></div>`;
 $('#ty').value=P.type;
 const sub=()=>Object.entries(P.items).reduce((a,[id,q])=>a+(S.d.menu.find(d=>d.id===id)||{p:0}).p*q,0);
 const dr=()=>{const q=$('#sq').value.toLowerCase();$('#pl').innerHTML=menu.filter(d=>!q||d.n.toLowerCase().includes(q)).map(d=>`<div class="dish"><div>${vegIcon(d.v)}${esc(d.n)} <span class="muted">${inr(d.p)}</span></div><div class="step"><button data-m="${d.id}">-</button><span>${P.items[d.id]||0}</span><button data-p="${d.id}">+</button></div></div>`).join('');$('#pl').querySelectorAll('button').forEach(b=>b.onclick=()=>{const id=b.dataset.p||b.dataset.m;P.items[id]=Math.max(0,(P.items[id]||0)+(b.dataset.p?1:-1));if(!P.items[id])delete P.items[id];dr();pc()})};
 const pc=()=>{$('#pc').innerHTML=Object.keys(P.items).length?'<b>Order:</b> '+Object.entries(P.items).map(([id,q])=>esc(S.d.menu.find(d=>d.id===id).n)+' x'+q).join(', ')+`<br>Subtotal ${inr(sub())} (GST extra)`:'<span class="muted">Nothing added yet.</span>'};
 $('#sq').oninput=dr;$('#ty').onchange=e=>P.type=e.target.value;dr();pc();
 $('#go').onclick=async()=>{const r=await api('fd_oadd',{type:$('#ty').value,table:$('#tb').value,name:$('#nm').value||'Walk-in',phone:$('#ph').value,addr:$('#ad').value,note:$('#nt').value,items:Object.entries(P.items).map(([id,q])=>({id,q}))});if(!r.ok){$('#msg').textContent=r.error;return}P.items={};await refresh();S.otab='kot';ownerRender()};
}
/* ---------- KOT ---------- */
function kotV(v){
 const stations=[...new Set(S.d.menu.map(d=>d.st))];S.ks=S.ks||'All';
 const tickets=[];activeOrders().forEach(o=>{if(o.status==='Served')return;Object.entries(o.kot).forEach(([s,st])=>{if(S.ks==='All'||S.ks===s)tickets.push({o,s,st})})});
 const col=(st,t)=>`<div class="kcol"><h4>${t} (${tickets.filter(x=>x.st===st).length})</h4>${tickets.filter(x=>x.st===st).sort((a,b)=>a.o.no-b.o.no).map(({o,s})=>{const L=o.items.filter(l=>l.st===s);const since=st==='cooking'?(o.t1||Date.parse(o.at)):Date.parse(o.at);return `<div class="tk ${st}"><span class="tm" data-t="${since}">${mins(since)} min</span><b>${esc(o.id)}</b> ${ordN(o)}<br><span class="muted">${esc(s)}</span><br>${L.map(l=>`<b>${l.q} x</b> ${esc(l.n)}${l.note?' <i>('+esc(l.note)+')</i>':''}`).join('<br>')}${o.note?'<br><span class="warn">Note: '+esc(o.note)+'</span>':''}<div class="grp">${st==='new'?`<button class="btn sm" data-a="kot" data-id="${o.id}" data-s="${esc(s)}" data-to="cooking">Start cooking</button>`:''}${st==='cooking'?`<button class="btn sm grn" data-a="kot" data-id="${o.id}" data-s="${esc(s)}" data-to="ready">Ready</button>`:''}${st!=='new'?`<button class="btn sm alt" data-a="kot" data-id="${o.id}" data-s="${esc(s)}" data-to="${st==='ready'?'cooking':'new'}">Back</button>`:''}<button class="btn sm alt" data-a="pkot" data-id="${o.id}" data-s="${esc(s)}">Print KOT</button></div></div>`}).join('')||'<span class="muted">None</span>'}</div>`;
 v.innerHTML=`<div class="panel"><div class="chips">${['All',...stations].map(s=>`<button class="chip ${S.ks===s?'on':''}" data-ks="${esc(s)}">${esc(s)}</button>`).join('')}</div><span class="muted">Kitchen screen. Updates every 10 seconds. When all stations are ready the customer sees "Ready".</span></div><div class="kcols">${col('new','🔴 New')}${col('cooking','🟠 Cooking')}${col('ready','🟢 Ready')}</div>`;
 v.querySelectorAll('[data-ks]').forEach(b=>b.onclick=()=>{S.ks=b.dataset.ks;kotV(v)});
}
/* ---------- tables ---------- */
function tablesV(v){
 const openBy={};activeOrders().filter(o=>o.type==='dinein'&&o.pay!=='Paid').forEach(o=>{(openBy[o.table]=openBy[o.table]||[]).push(o)});
 const today=todayISO(),bk=S.d.portal.filter(p=>p.type==='booking'&&p.status!=='Cancelled'&&p.date>=today).sort((a,b)=>(a.date+a.time)<(b.date+b.time)?-1:1);
 v.innerHTML=`<div class="panel"><div class="tbl">${S.d.cfg.tables.map(t=>{const os=openBy[t.id]||[],tot=os.reduce((a,o)=>a+o.total,0),ids=os.map(o=>o.id).join(',');return `<div class="tc ${os.length?'busy':''}"><b>${t.id}</b> <span class="muted">${t.seats} seats</span><br>${os.length?`${os.length} order${os.length>1?'s':''}<br><b>${inr(tot)}</b><div class="grp"><button class="btn sm alt" data-a="pbill" data-ids="${ids}">Bill</button>${['Cash','UPI','Card'].map(m=>`<button class="btn sm" data-a="tpay" data-ids="${ids}" data-m="${m}">${m}</button>`).join('')}</div>`:'<span class="free">Free</span>'}</div>`}).join('')}</div></div><div class="panel"><h3>Upcoming bookings</h3>${bk.length?`<table class="t"><tr><th>When</th><th>Table</th><th>People</th><th>Guest</th><th>Ref</th></tr>${bk.map(p=>`<tr><td>${fmtD(p.date)} ${esc(p.time)}</td><td>${esc(p.table)}</td><td>${p.party}</td><td>${esc(p.name)} ${esc(p.phone)}</td><td>${esc(p.ref)}</td></tr>`).join('')}</table>`:'<span class="muted">No upcoming bookings.</span>'}</div>`;
}
/* ---------- menu editor ---------- */
function menuV(v){
 const m=JSON.parse(JSON.stringify(S.d.menu));
 const rec=d=>(d.r||[]).map(x=>x[0]+':'+x[1]).join(', ');
 v.innerHTML=`<div class="panel"><h3>Menu and recipes</h3><p class="muted">Recipe = ingredient id and quantity used for ONE serving, like <b>pnr:0.15, crd:0.03</b>. Each order reduces stock by this amount. Ingredient ids are in the Inventory tab.</p><div class="tblwrap"><table class="t" id="mt"><tr><th>Dish</th><th>Category</th><th>₹</th><th>Veg</th><th>Station</th><th>Min</th><th>On</th><th>Popular</th><th>Recipe</th><th></th></tr></table></div><p><button class="btn alt" id="ad">+ Add dish</button> <button class="btn" id="sv">Save menu</button> <span id="msg"></span></p></div>`;
 const row=d=>`<tr><td><input data-f="n" value="${esc(d.n)}"></td><td><input data-f="c" value="${esc(d.c)}" size="10"></td><td><input data-f="p" type="number" value="${d.p}" style="width:60px"></td><td><input data-f="v" type="checkbox" ${d.v?'checked':''}></td><td><input data-f="st" value="${esc(d.st)}" size="7"></td><td><input data-f="t" type="number" value="${d.t}" style="width:50px"></td><td><input data-f="on" type="checkbox" ${d.on?'checked':''}></td><td><input data-f="sp" type="checkbox" ${d.sp?'checked':''}></td><td><input data-f="r" value="${esc(rec(d))}" size="26"></td><td><button class="btn sm red" data-x="1">x</button></td></tr>`;
 const draw=()=>{const t=$('#mt');t.querySelectorAll('tr.d').forEach(r=>r.remove());m.forEach((d,i)=>{t.insertAdjacentHTML('beforeend',row(d).replace('<tr>',`<tr class="d" data-i="${i}">`))});t.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{collect();m.splice(+b.closest('tr').dataset.i,1);draw()})};
 const collect=()=>{$('#mt').querySelectorAll('tr.d').forEach(r=>{const d=m[+r.dataset.i];r.querySelectorAll('[data-f]').forEach(i=>{const f=i.dataset.f;if(f==='v'||f==='on'||f==='sp')d[f]=i.checked?1:0;else if(f==='p'||f==='t')d[f]=Number(i.value)||0;else if(f==='r')d.r=i.value.split(',').map(s=>s.trim()).filter(Boolean).map(s=>{const [a,b]=s.split(':');return [a.trim(),Number(b)||0]});else d[f]=i.value})})};
 draw();$('#ad').onclick=()=>{collect();m.push({id:'D'+(100+Math.floor(Math.random()*900)),n:'New dish',c:'Other',p:100,v:1,st:'Kitchen',t:10,on:1,sp:0,r:[]});draw()};
 $('#sv').onclick=async()=>{collect();const bad=m.find(d=>(d.r||[]).some(x=>!S.d.ing.some(i=>i.id===x[0])));if(bad){$('#msg').className='warn';$('#msg').textContent='Unknown ingredient id in '+bad.n;return}const r=await call('fd_setmenu',{menu:m});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':(r.error||'')};
}
/* ---------- inventory ---------- */
function invV(v){
 const st=S.d.stock,I=S.d.ing;
 const low=I.filter(i=>st[i.id]<=i.min);
 const sug=i=>Math.max(Math.ceil((i.min*3-st[i.id])*10)/10,i.min);
 const opt=I.map(i=>`<option value="${i.id}">${esc(i.n)} (${i.u})</option>`).join('');
 v.innerHTML=`<div class="panel"><h3>Stock now</h3><div class="tblwrap"><table class="t"><tr><th>Id</th><th>Ingredient</th><th>In stock</th><th>Minimum</th><th>Status</th></tr>${I.map(i=>{const s=st[i.id],c=s<=0?'out':s<=i.min?'low':'';return `<tr class="${c}"><td>${i.id}</td><td>${esc(i.n)}</td><td><b>${s}</b> ${i.u}</td><td>${i.min} ${i.u}</td><td>${s<=0?'Out':s<=i.min?'Low':'OK'}</td></tr>`}).join('')}</table></div></div>
 <div class="panel"><h3>Reorder list (${low.length})</h3>${low.length?`<table class="t" id="ro"><tr><th>Ingredient</th><th>Now</th><th>Suggested buy</th><th>Est. cost</th></tr>${low.map(i=>`<tr><td>${esc(i.n)}</td><td>${st[i.id]} ${i.u}</td><td>${sug(i)} ${i.u}</td><td>${inr(Math.round(sug(i)*i.cost))}</td></tr>`).join('')}<tr><td colspan="3"><b>Total</b></td><td><b>${inr(Math.round(low.reduce((a,i)=>a+sug(i)*i.cost,0)))}</b></td></tr></table><p><button class="btn sm" id="pr">Print list</button> <a class="btn sm wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent('Reorder list:\n'+low.map(i=>i.n+': '+sug(i)+' '+i.u).join('\n'))}">Send on WhatsApp</a></p>`:'<p class="ok">Everything is above minimum.</p>'}</div>
 <div class="panel"><h3>Record stock</h3><div class="row2"><div><label>Type</label><select id="k"><option value="in">Purchase / stock in</option><option value="waste">Wastage</option><option value="adj">Adjust (+ or -)</option></select></div><div><label>Ingredient</label><select id="ig">${opt}</select></div><div><label>Quantity</label><input id="q" type="number" step="any"></div><div><label>Total cost ₹ (purchase)</label><input id="cs" type="number"></div></div><label>Note</label><input id="nt" placeholder="Supplier, reason..."><p><button class="btn" id="ad">Save entry</button> <span id="msg" class="warn"></span></p></div>
 <div class="panel"><h3>Entries</h3>${S.d.recs.length?`<div class="tblwrap"><table class="t"><tr><th>Date</th><th>Type</th><th>Ingredient</th><th>Qty</th><th>Cost</th><th>Note</th><th></th></tr>${S.d.recs.sort((a,b)=>a.at<b.at?1:-1).slice(0,40).map(r=>`<tr><td>${r.d}</td><td>${r.k==='in'?'Stock in':r.k==='waste'?'Wastage':'Adjust'}</td><td>${esc(ing(r.ing).n)}</td><td>${r.q} ${ing(r.ing).u}</td><td>${r.cost?inr(r.cost):''}</td><td>${esc(r.note)}</td><td><button class="btn sm red" data-del="${r.id}">x</button></td></tr>`).join('')}</table></div>`:'<span class="muted">No entries yet. Opening stock is set per ingredient below.</span>'}</div>
 <div class="panel"><h3>Ingredients (opening stock, minimum, cost)</h3><div class="tblwrap"><table class="t" id="it"><tr><th>Id</th><th>Name</th><th>Unit</th><th>Min</th><th>Opening</th><th>₹/unit</th><th></th></tr></table></div><p><button class="btn alt" id="ai">+ Add ingredient</button> <button class="btn" id="si">Save ingredients</button> <span id="m2"></span></p></div>`;
 if($('#pr'))$('#pr').onclick=()=>printHTML('<b>Reorder list</b><br>'+new Date().toLocaleDateString('en-IN')+'<hr><table>'+low.map(i=>`<tr><td>${esc(i.n)}</td><td>${sug(i)} ${i.u}</td></tr>`).join('')+'</table>');
 $('#ad').onclick=async()=>{const q=Number($('#q').value);if(!q){$('#msg').textContent='Enter quantity';return}const r=await call('fd_stockadd',{rec:{k:$('#k').value,ing:$('#ig').value,q,cost:$('#cs').value,note:$('#nt').value}});if(r.ok)invV(v)};
 v.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this entry?')){await call('fd_stockdel',{id:b.dataset.del});invV(v)}});
 const L=JSON.parse(JSON.stringify(I));
 const row=(x,i)=>`<tr class="d" data-i="${i}"><td><input data-f="id" value="${esc(x.id)}" size="4"></td><td><input data-f="n" value="${esc(x.n)}"></td><td><input data-f="u" value="${esc(x.u)}" size="4"></td><td><input data-f="min" type="number" step="any" value="${x.min}" style="width:60px"></td><td><input data-f="open" type="number" step="any" value="${x.open}" style="width:70px"></td><td><input data-f="cost" type="number" step="any" value="${x.cost}" style="width:70px"></td><td><button class="btn sm red" data-x="1">x</button></td></tr>`;
 const col=()=>$('#it').querySelectorAll('tr.d').forEach(r=>{const d=L[+r.dataset.i];r.querySelectorAll('[data-f]').forEach(i=>{const f=i.dataset.f;d[f]=['min','open','cost'].includes(f)?Number(i.value)||0:i.value})});
 const dr=()=>{const t=$('#it');t.querySelectorAll('tr.d').forEach(r=>r.remove());L.forEach((x,i)=>t.insertAdjacentHTML('beforeend',row(x,i)));t.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{col();L.splice(+b.closest('tr').dataset.i,1);dr()})};dr();
 $('#ai').onclick=()=>{col();L.push({id:'I'+(100+Math.floor(Math.random()*900)),n:'New item',u:'kg',min:1,open:0,cost:0});dr()};
 $('#si').onclick=async()=>{col();const r=await call('fd_seting',{ing:L});$('#m2').className=r.ok?'ok':'warn';$('#m2').textContent=r.ok?'Saved':'';if(r.ok)invV(v)};
}
/* ---------- stock report ---------- */
function stockReport(from,to){
 const I=S.d.ing,rows={};I.forEach(i=>rows[i.id]={i,open:Number(i.open)||0,in:0,cost:0,waste:0,adj:0,used:0});
 const ordsOK=S.d.orders.filter(o=>o.status!=='Cancelled');
 const pre={};I.forEach(i=>pre[i.id]=Number(i.open)||0);
 S.d.recs.forEach(r=>{const x=rows[r.ing];if(!x)return;if(r.d<from){pre[r.ing]+=r.k==='waste'?-r.q:r.q}else if(r.d<=to){if(r.k==='in'){x.in+=r.q;x.cost+=r.cost||0}else if(r.k==='waste')x.waste+=r.q;else x.adj+=r.q}});
 ordsOK.forEach(o=>{for(const k in o.use){if(!rows[k])continue;if(o.d<from)pre[k]-=o.use[k];else if(o.d<=to)rows[k].used+=o.use[k]}});
 return Object.values(rows).map(x=>{x.open=pre[x.i.id];x.close=x.open+x.in-x.waste+x.adj-x.used;const f=n=>Math.round(n*1000)/1000;['open','in','waste','adj','used','close'].forEach(k=>x[k]=f(x[k]));return x});
}
function srepV(v){
 const T=todayISO();S.sr=S.sr||{from:addDays(T,-6),to:T};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>From</label><input id="f" type="date" value="${S.sr.from}"></div><div><label>To</label><input id="t" type="date" value="${S.sr.to}"></div><div style="flex:0"><button class="btn" id="go">Show</button></div></div></div><div id="out"></div>`;
 const show=()=>{S.sr={from:$('#f').value,to:$('#t').value};const R=stockReport(S.sr.from,S.sr.to),cost=R.reduce((a,x)=>a+x.cost,0);
  $('#out').innerHTML=`<div class="panel"><h3>Stock report ${fmtD(S.sr.from)} to ${fmtD(S.sr.to)}</h3><div class="tblwrap"><table class="t"><tr><th>Ingredient</th><th>Opening</th><th>Stock in</th><th>Used (orders)</th><th>Wastage</th><th>Adjust</th><th>Closing</th></tr>${R.map(x=>`<tr class="${x.close<=0?'out':x.close<=x.i.min?'low':''}"><td>${esc(x.i.n)} (${x.i.u})</td><td>${x.open}</td><td>${x.in}</td><td>${x.used}</td><td>${x.waste}</td><td>${x.adj}</td><td><b>${x.close}</b></td></tr>`).join('')}</table></div><p>Purchases in period: <b>${inr(cost)}</b></p><p class="noprint"><button class="btn sm" id="csv">Download CSV</button> <button class="btn sm alt" id="pr">Print</button></p></div>`;
  $('#csv').onclick=()=>{const rows=[['Ingredient','Unit','Opening','Stock in','Used','Wastage','Adjust','Closing','Purchase cost']].concat(R.map(x=>[x.i.n,x.i.u,x.open,x.in,x.used,x.waste,x.adj,x.close,x.cost]));const csv=rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`stock-report-${S.sr.from}-to-${S.sr.to}.csv`;a.click()};
  $('#pr').onclick=()=>printHTML(`<b>${esc(S.d.cfg.name)}</b><br>Stock report ${S.sr.from} to ${S.sr.to}<hr><table style="font-size:11px">${R.map(x=>`<tr><td>${esc(x.i.n)}</td><td>${x.open}/${x.in}/${x.used}/${x.waste}/${x.close}</td></tr>`).join('')}</table><hr>Opening/In/Used/Waste/Closing`)};
 $('#go').onclick=show;show();
}
/* ---------- sales ---------- */
function salesV(v){
 const T=todayISO();S.sl=S.sl||{from:T,to:T};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>From</label><input id="f" type="date" value="${S.sl.from}"></div><div><label>To</label><input id="t" type="date" value="${S.sl.to}"></div><div style="flex:0"><button class="btn" id="go">Show</button></div></div></div><div id="out"></div>`;
 const show=()=>{S.sl={from:$('#f').value,to:$('#t').value};const O=S.d.orders.filter(o=>o.status!=='Cancelled'&&o.d>=S.sl.from&&o.d<=S.sl.to),rev=O.reduce((a,o)=>a+o.total,0),paid=O.filter(o=>o.pay==='Paid'),pm={},dm={},day={};
  paid.forEach(o=>pm[o.mode]=(pm[o.mode]||0)+o.total);O.forEach(o=>{o.items.forEach(l=>{const x=dm[l.n]=dm[l.n]||{q:0,r:0};x.q+=l.q;x.r+=l.p*l.q});day[o.d]=(day[o.d]||0)+o.total});
  const top=Object.entries(dm).sort((a,b)=>b[1].q-a[1].q).slice(0,10),mx=top.length?top[0][1].q:1;
  $('#out').innerHTML=`<div class="panel"><h3>Sales</h3><p><b>${O.length}</b> orders | Revenue <b>${inr(rev)}</b> | Average ${inr(O.length?Math.round(rev/O.length):0)}<br>Collected <b>${inr(paid.reduce((a,o)=>a+o.total,0))}</b> | Not yet paid <b>${inr(rev-paid.reduce((a,o)=>a+o.total,0))}</b><br>By mode: ${Object.entries(pm).map(([k,x])=>k+' '+inr(x)).join(' | ')||'none'}<br>Cancelled in period: ${S.d.orders.filter(o=>o.status==='Cancelled'&&o.d>=S.sl.from&&o.d<=S.sl.to).length}</p></div><div class="panel"><h3>Top dishes</h3>${top.map(([n,x])=>`<div>${esc(n)} <b>${x.q}</b> (${inr(x.r)})<div class="bar"><i style="width:${Math.round(x.q/mx*100)}%"></i></div></div>`).join('')||'<span class="muted">No sales in this period.</span>'}</div><div class="panel"><h3>By day</h3>${Object.entries(day).sort().map(([d,x])=>`<div>${fmtD(d)}: <b>${inr(x)}</b></div>`).join('')||'<span class="muted">None</span>'}<p class="noprint"><button class="btn sm" id="csv">Download CSV</button></p></div>`;
  $('#csv').onclick=()=>{const rows=[['Order','Date','Type','Table','Customer','Items','Subtotal','GST','Total','Payment','Mode']].concat(O.map(o=>[o.id,o.d,o.type,o.table,o.name,o.items.map(l=>l.n+' x'+l.q).join('; '),o.sub,o.gst,o.total,o.pay,o.mode]));const csv=rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`sales-${S.sl.from}-to-${S.sl.to}.csv`;a.click()}};
 $('#go').onclick=show;show();
}
/* ---------- portal inbox ---------- */
function portalV(v){
 const P=S.d.portal.slice().sort((a,b)=>a.at<b.at?1:-1);
 const sts=['Received','In progress','Confirmed','Resolved','Closed','Cancelled'];
 v.innerHTML=`<div class="panel"><b>${P.length}</b> items: ${P.filter(p=>p.type==='booking').length} bookings, ${P.filter(p=>p.type==='feedback').length} feedback, ${P.filter(p=>p.type==='complaint').length} complaints, ${P.filter(p=>p.type==='query').length} questions</div>`+(P.map(p=>`<div class="ord"><b>${esc(p.ref)}</b> <span class="tag">${esc(p.type)}</span> <span class="tag">${esc(p.status)}</span> <span class="muted">${new Date(p.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</span><br>${esc(p.name)} | ${esc(p.phone)}${p.order?' | order '+esc(p.order):''}${p.rating?' | '+'★'.repeat(p.rating):''}${p.type==='booking'?`<br>Table ${esc(p.table)}, ${fmtD(p.date)} ${esc(p.time)}, ${p.party} people`:''}<br>${esc(p.msg)}<div class="row2" style="margin-top:6px"><div style="flex:0"><select data-s="${esc(p.ref)}">${sts.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}</select></div><div><input data-r="${esc(p.ref)}" placeholder="Reply to customer" value="${esc(p.reply||'')}"></div><div style="flex:0"><button class="btn sm" data-sv="${esc(p.ref)}">Save</button></div></div></div>`).join('')||'<div class="panel">Nothing yet.</div>');
 v.querySelectorAll('[data-sv]').forEach(b=>b.onclick=async()=>{const ref=b.dataset.sv;await call('fd_pupd',{ref,status:v.querySelector(`[data-s="${ref}"]`).value,reply:v.querySelector(`[data-r="${ref}"]`).value});portalV(v)});
}
/* ---------- settings ---------- */
function setV(v){
 const c=S.d.cfg,base=location.origin+location.pathname.replace(/[^/]*$/,'')+'food.html';
 v.innerHTML=`<div class="panel"><h3>Restaurant settings</h3><div class="row2"><div><label>Name</label><input id="n" value="${esc(c.name)}"></div><div><label>GST %</label><input id="g" type="number" value="${c.gst}"></div><div><label>Phone</label><input id="p" value="${esc(c.phone)}"></div></div><div class="row2"><div><label>Opens</label><input id="o" type="time" value="${c.open}"></div><div><label>Closes</label><input id="cl" type="time" value="${c.close}"></div><div><label>UPI ID (for customer payments)</label><input id="u" value="${esc(c.upi)}" placeholder="name@bank"></div><div><label>UPI payee name</label><input id="un" value="${esc(c.upiName)}"></div></div><label>Tables (id:seats, comma separated)</label><input id="tb" value="${esc(c.tables.map(t=>t.id+':'+t.seats).join(', '))}"><p><button class="btn" id="sv">Save</button> <span id="msg"></span></p></div>
 <div class="panel"><h3>Table QR codes</h3><p class="muted">Print and stick on each table. Customers scan, the table is filled in, they order from their phone.</p><div class="tbl">${c.tables.map(t=>{const u=base+'?t='+t.id;return `<div class="tc"><b>${t.id}</b><br><img alt="QR ${t.id}" width="120" height="120" src="https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(u)}"><br><a class="muted" href="${u}">${u.replace('https://','')}</a></div>`}).join('')}</div></div>
 <div class="panel"><h3>Clear demo data</h3><div class="grp">${[['orders','Orders'],['stock','Stock entries'],['portal','Inbox'],['all','Everything']].map(([k,l])=>`<button class="btn sm red" data-c="${k}">Clear ${l}</button>`).join('')}</div></div>`;
 $('#sv').onclick=async()=>{const tables=$('#tb').value.split(',').map(s=>s.trim()).filter(Boolean).map(s=>{const [a,b]=s.split(':');return {id:a.trim().toUpperCase(),seats:Number(b)||2}});const r=await call('fd_setcfg',{cfg:{name:$('#n').value,gst:$('#g').value,phone:$('#p').value,open:$('#o').value,close:$('#cl').value,upi:$('#u').value,upiName:$('#un').value,tables}});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':'';if(r.ok)setV(v)};
 v.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{if(confirm('Clear '+b.dataset.c+'? This cannot be undone.')){await call('fd_clear',{what:b.dataset.c});setV(v)}});
}
