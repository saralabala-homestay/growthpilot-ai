/* RetailPilot owner side */
const OT=[['od','Orders'],['new','New bill'],['st','Stock'],['rep','Report'],['inbox','Inbox'],['set','Settings']];
let OPOLL=null;
async function refresh(){const r=await api('rt_dump');if(r.ok)S.d=r}
async function call(a,x){const r=await api(a,x);if(!r.ok)alert(r.error||'Failed');await refresh();return r}
const live=()=>S.d.od.filter(b=>b.status!=='Cancelled');
const day=o=>new Date(new Date(o.at).getTime()+19800000).toISOString().slice(0,10);
function ownerInit(){
 $('#who').innerHTML='<span style="font-size:13px">Owner view | <a href="retail.html" style="color:#fff">Customer view</a> | <a href="#" id="lo" style="color:#fff">Log out</a></span>';
 $('#lo').onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_pin');location.href='retail.html'};
 $('#app').onclick=onClick;ownerRender();
}
function ownerRender(){
 clearInterval(OPOLL);
 $('#app').innerHTML=tabsHTML(OT,S.otab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.otab=b.dataset.k;ownerRender()});
 ({od:odV,new:newV,st:stV,rep:repV,inbox:inboxV,set:setV})[S.otab]($('#v'));
 if(['od','inbox'].includes(S.otab))OPOLL=setInterval(async()=>{if(document.activeElement&&document.activeElement.matches('input,textarea,select'))return;await refresh();({od:odV,inbox:inboxV})[S.otab]($('#v'))},15000);
}
async function onClick(e){
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,ref=b.dataset.ref;
 if(a==='sx'){await call('rt_status',{ref,status:b.dataset.s});ownerRender()}
 else if(a==='pay'){await call('rt_pay',{ref,paid:1,mode:b.dataset.m});ownerRender()}
 else if(a==='unpay'){await call('rt_pay',{ref,paid:0});ownerRender()}
 else if(a==='cx'){if(confirm('Cancel order '+ref+'? Stock is put back.')){await call('rt_ocancel',{ref});ownerRender()}}
 else if(a==='bill'){printHTML(bill(S.d.od.find(x=>x.ref===ref),S.d.cfg))}
 else if(a==='pick'){const L=live().filter(x=>['Placed','Packed'].includes(x.status)),t={};L.forEach(o=>o.items.forEach(i=>{t[i.n+' ('+i.unit+')']=(t[i.n+' ('+i.unit+')']||0)+i.q}));printHTML(`<h2>Packing list</h2><hr><table>${Object.keys(t).map(k=>`<tr><td>${esc(k)}</td><td>${t[k]}</td></tr>`).join('')}</table><hr>Orders: ${L.length}`)}
}
const NEXT={Placed:['Packed','Mark packed'],Packed:['Ready',null],Ready:['Done',null]};
function actions(o){const done=['Cancelled','Done'].includes(o.status);const nx=o.status==='Placed'?['Packed','Mark packed']:o.status==='Packed'?['Ready',o.mode==='Delivery'?'Out for delivery':'Ready for pickup']:o.status==='Ready'?['Done',o.mode==='Delivery'?'Delivered':'Collected']:null;
 return `<div class="grp">${nx?`<button class="btn sm grn" data-a="sx" data-ref="${o.ref}" data-s="${nx[0]}">${nx[1]}</button>`:''}${o.status==='Cancelled'?'':(o.pay==='Paid'?`<button class="btn sm alt" data-a="unpay" data-ref="${o.ref}">Undo paid</button>`:['Cash','UPI','Card'].map(m=>`<button class="btn sm" data-a="pay" data-ref="${o.ref}" data-m="${m}">Paid ${m}</button>`).join(''))}<button class="btn sm alt" data-a="bill" data-ref="${o.ref}">Print bill</button>${done?'':`<button class="btn sm red" data-a="cx" data-ref="${o.ref}">Cancel</button>`}</div>`}
function oCard(o){return `<div class="ord"><b>${esc(o.ref)}</b> <span class="tag">${esc(o.status)}</span> <span class="tag">${esc(o.mode)}</span> <span class="tag">${esc(o.pay)}${o.pmode?' '+esc(o.pmode):''}</span> <span class="muted">${new Date(o.at).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})}</span><br>${esc(o.name)} ${esc(o.phone)}${o.slot?' | '+esc(o.slot):''}${o.addr?'<br>'+esc(o.addr):''}<br>${o.items.map(i=>`${esc(i.n)} x ${i.q}`).join(', ')}<br><b>${inr(o.total)}</b>${o.pay==='Reference submitted'?` <span class="warn">UTR: ${esc(o.utr)}</span>`:''}${actions(o)}</div>`}
/* ---------- orders ---------- */
function odV(v){
 S.of=S.of||'open';const T=S.d.today;
 const F={open:o=>['Placed','Packed','Ready'].includes(o.status),today:o=>day(o)===T&&o.status!=='Cancelled',unpaid:o=>o.pay!=='Paid'&&o.status!=='Cancelled',done:o=>o.status==='Done',cancelled:o=>o.status==='Cancelled',all:()=>1};
 const L=S.d.od.filter(F[S.of]).sort((a,b)=>a.at<b.at?1:-1);
 const low=S.d.cfg.prods.filter(p=>p.on&&p.stock<=p.low).length,pend=live().filter(o=>o.pay==='Reference submitted').length;
 v.innerHTML=`<div class="panel"><b>${S.d.od.filter(F.open).length}</b> open | ${S.d.od.filter(o=>o.status==='Placed').length} new${pend?` | <span class="warn">${pend} payment reference(s) to confirm</span>`:''}${low?` | <span class="warn">${low} item(s) low or out of stock</span>`:''} | ${S.d.rq.filter(r=>r.status==='Received').length} new message(s)<div class="chips" style="margin-top:6px">${Object.keys(F).map(k=>`<button class="chip ${S.of===k?'on':''}" data-f="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div><button class="btn sm alt" data-a="pick" style="margin-top:6px">Print packing list</button></div>`+(L.map(oCard).join('')||'<div class="panel">No orders here.</div>');
 v.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{S.of=b.dataset.f;odV(v)});
}
/* ---------- new bill ---------- */
function newV(v){
 const P=S.d.cfg.prods.filter(p=>p.on&&p.stock>0);S.nb=S.nb||{};
 v.innerHTML=`<div class="panel"><h3>Counter bill</h3><p class="muted">Tap + to add items. Stock reduces when you create the bill.</p>${P.map(p=>`<div class="dish"><div><b>${p.em} ${esc(p.n)}</b> <span class="muted">${esc(p.unit)} | ${inr(p.price)} | ${p.stock} in stock</span></div><div class="step"><button data-m="${p.id}">-</button><span>${S.nb[p.id]||0}</span><button data-p="${p.id}">+</button></div></div>`).join('')}<div class="row2" style="margin-top:8px"><div><label>Customer (optional)</label><input id="nm"></div><div><label>Mobile (optional)</label><input id="ph" inputmode="numeric" maxlength="10"></div></div><p><b>Total ${inr(P.reduce((a,p)=>a+(S.nb[p.id]||0)*p.price,0))}</b> <button class="btn" id="go">Create bill</button> <span id="msg" class="warn"></span></p></div>`;
 v.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const p=P.find(x=>x.id===b.dataset.p);S.nb[p.id]=Math.min(p.stock,(S.nb[p.id]||0)+1);newV(v)});
 v.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{S.nb[b.dataset.m]=Math.max(0,(S.nb[b.dataset.m]||0)-1);newV(v)});
 $('#go').onclick=async()=>{const items=Object.keys(S.nb).filter(k=>S.nb[k]>0).map(k=>({id:k,q:S.nb[k]}));if(!items.length){$('#msg').textContent='Add at least one item';return}const r=await api('rt_oadd',{items,name:$('#nm').value,phone:$('#ph').value});if(!r.ok){$('#msg').textContent=r.error;return}S.nb={};await refresh();printHTML(bill(r.rec,S.d.cfg));S.otab='od';S.of='open';ownerRender()};
}
/* ---------- stock ---------- */
function stV(v){
 const L=JSON.parse(JSON.stringify(S.d.cfg.prods));
 v.innerHTML=`<div class="panel"><h3>Stock</h3><p class="muted">Red = out of stock, yellow = low. Use +10 when new stock arrives or type an exact count and press Set.</p><div style="overflow-x:auto"><table class="t"><tr><th>Item</th><th>Price</th><th>In stock</th><th>Update</th></tr>${L.map(p=>`<tr class="${p.stock<=0?'out':p.stock<=p.low?'low':''}"><td>${p.em} ${esc(p.n)} <span class="muted">${esc(p.unit)}${p.on?'':' (hidden)'}</span></td><td>${inr(p.price)}</td><td><b>${p.stock}</b></td><td><button class="btn sm" data-add="${p.id}" data-n="10">+10</button> <button class="btn sm alt" data-add="${p.id}" data-n="1">+1</button> <button class="btn sm alt" data-add="${p.id}" data-n="-1">-1</button> <input id="s_${p.id}" type="number" style="width:70px" placeholder="count"> <button class="btn sm alt" data-set="${p.id}">Set</button></td></tr>`).join('')}</table></div><p><button class="btn" id="ed">Edit products and prices</button></p></div><div id="edp"></div>`;
 v.querySelectorAll('[data-add]').forEach(b=>b.onclick=async()=>{await call('rt_stock',{id:b.dataset.add,add:+b.dataset.n});stV(v)});
 v.querySelectorAll('[data-set]').forEach(b=>b.onclick=async()=>{const x=document.getElementById('s_'+b.dataset.set).value;if(x==='')return;await call('rt_stock',{id:b.dataset.set,set:+x});stV(v)});
 $('#ed').onclick=()=>{$('#edp').innerHTML=`<div class="panel"><h3>Edit products</h3><div id="pl"></div><p><button class="btn alt" id="ap">+ Add product</button> <button class="btn" id="sv">Save products</button> <span id="msg"></span></p></div>`;
  const draw=()=>{$('#pl').innerHTML=L.map((p,i)=>`<div class="ord" data-i="${i}"><div class="row2"><div><label>Name</label><input data-f="n" value="${esc(p.n)}"></div><div><label>Category</label><input data-f="cat" value="${esc(p.cat)}"></div><div><label>Pack</label><input data-f="unit" value="${esc(p.unit)}"></div><div><label>Icon</label><input data-f="em" value="${esc(p.em)}" style="width:60px"></div></div><div class="row2"><div><label>Price ₹</label><input data-f="price" type="number" value="${p.price}"></div><div><label>MRP ₹</label><input data-f="mrp" type="number" value="${p.mrp}"></div><div><label>Stock</label><input data-f="stock" type="number" value="${p.stock}"></div><div><label>Low alert at</label><input data-f="low" type="number" value="${p.low}"></div></div><label style="display:inline"><input data-f="on" type="checkbox" style="width:auto" ${p.on?'checked':''}> Show to customers</label> <button class="btn sm red" data-x="1">Remove</button></div>`).join('');$('#pl').querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{col();L.splice(+b.closest('.ord').dataset.i,1);draw()})};
  const col=()=>$('#pl').querySelectorAll('.ord').forEach(o=>{const p=L[+o.dataset.i];o.querySelectorAll('[data-f]').forEach(i=>{const f=i.dataset.f,val=i.value;if(f==='on')p.on=i.checked?1:0;else if(['price','mrp','stock','low'].includes(f))p[f]=Number(val)||0;else p[f]=val})});
  draw();$('#ap').onclick=()=>{col();L.push({id:'X'+(100+Math.floor(Math.random()*900)),n:'New item',cat:'Grocery',unit:'1 pc',price:10,mrp:10,stock:10,low:3,em:'📦',on:0});draw()};
  $('#sv').onclick=async()=>{col();const ids=L.map(p=>p.id);if(new Set(ids).size!==ids.length){$('#msg').className='warn';$('#msg').textContent='Ids must differ';return}const r=await call('rt_setprods',{prods:L});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':'';if(r.ok)setTimeout(()=>stV(v),600)}};
}
/* ---------- report ---------- */
function repV(v){
 const T=S.d.today;S.rr=S.rr||{from:T,to:T};S.rr.from=S.rr.from||T;
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>From</label><input id="f" type="date" value="${S.rr.from}"></div><div><label>to</label><input id="t" type="date" value="${S.rr.to}"></div><div style="flex:0"><button class="btn" id="go">Show</button></div></div></div><div id="out"></div>`;
 const show=()=>{S.rr={from:$('#f').value,to:$('#t').value};const f=S.rr.from,t=S.rr.to,A=S.d.od.filter(o=>day(o)>=f&&day(o)<=t),B=A.filter(o=>o.status!=='Cancelled'),rev=B.reduce((a,o)=>a+o.total,0),paid=B.filter(o=>o.pay==='Paid').reduce((a,o)=>a+o.total,0);
  const it={};B.forEach(o=>o.items.forEach(i=>{const k=i.n;it[k]=it[k]||{q:0,v:0};it[k].q+=i.q;it[k].v+=i.q*i.price}));const top=Object.keys(it).sort((a,b)=>it[b].v-it[a].v);
  const md={};B.forEach(o=>{md[o.mode]=(md[o.mode]||0)+1});
  $('#out').innerHTML=`<div class="panel"><h3>${fmtD(f)} to ${fmtD(t)}</h3><p><b>${B.length}</b> orders | Sales <b>${inr(rev)}</b> | Collected <b>${inr(paid)}</b> | Pending <b>${inr(rev-paid)}</b><br>Average order ${inr(B.length?Math.round(rev/B.length):0)} | Pickup ${md.Pickup||0} | Delivery ${md.Delivery||0} | Cancelled ${A.length-B.length}</p></div><div class="panel"><h3>Best sellers</h3>${top.slice(0,10).map(k=>`<div>${esc(k)}: <b>${it[k].q}</b> sold | ${inr(it[k].v)}<div class="bar"><i style="width:${Math.round(it[k].v/it[top[0]].v*100)}%"></i></div></div>`).join('')||'No sales in this period.'}<p><button class="btn sm" id="csv">Download CSV</button></p></div>`;
  $('#csv').onclick=()=>{const rows=[['Order','Date','Customer','Phone','Mode','Items','Total','Status','Payment']].concat(A.map(o=>[o.ref,day(o),o.name,o.phone,o.mode,o.items.map(i=>i.n+' x'+i.q).join('; '),o.total,o.status,o.pay]));const csv=rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`sales-${f}-to-${t}.csv`;a.click()}};
 $('#go').onclick=show;show();
}
/* ---------- inbox ---------- */
function inboxV(v){
 const P=S.d.rq.slice().sort((a,b)=>a.at<b.at?1:-1),sts=['Received','In progress','Done','Closed'];
 v.innerHTML=`<div class="panel"><b>${P.length}</b> messages: ${P.filter(p=>p.status==='Received').length} new</div>`+(P.map(p=>`<div class="ord"><b>${esc(p.ref)}</b> <span class="tag">${esc(p.type)}</span> <span class="tag">${esc(p.status)}</span> <span class="muted">${new Date(p.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</span><br>${esc(p.name)} | ${esc(p.phone)}${p.order?' | order '+esc(p.order):''}<br>${esc(p.msg)}<div class="row2" style="margin-top:6px"><div style="flex:0"><select data-s="${esc(p.ref)}">${sts.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}</select></div><div><input data-r="${esc(p.ref)}" placeholder="Reply" value="${esc(p.reply||'')}"></div><div style="flex:0"><button class="btn sm" data-sv="${esc(p.ref)}">Save</button></div></div></div>`).join('')||'<div class="panel">Nothing yet.</div>');
 v.querySelectorAll('[data-sv]').forEach(b=>b.onclick=async()=>{const ref=b.dataset.sv;await call('rt_rupd',{ref,status:v.querySelector(`[data-s="${ref}"]`).value,reply:v.querySelector(`[data-r="${ref}"]`).value});inboxV(v)});
}
/* ---------- settings ---------- */
function setV(v){
 const c=S.d.cfg;
 v.innerHTML=`<div class="panel"><h3>Shop settings</h3><div class="row2"><div><label>Name</label><input id="n" value="${esc(c.name)}"></div><div><label>Phone (with 91)</label><input id="p" value="${esc(c.phone)}"></div><div><label>Delivery fee ₹</label><input id="df" type="number" value="${c.dfee}"></div><div><label>Free delivery above ₹</label><input id="dr" type="number" value="${c.dfree}"></div></div><div class="row2"><div><label>UPI ID</label><input id="u" value="${esc(c.upi)}" placeholder="name@bank"></div><div><label>UPI payee name</label><input id="un" value="${esc(c.upiName)}"></div></div><label>Delivery slots (one per line)</label><textarea id="sl" rows="3">${esc(c.slots.join('\n'))}</textarea><label>Terms</label><textarea id="tm" rows="3">${esc(c.terms)}</textarea><p><button class="btn" id="sv">Save</button> <span id="msg"></span></p></div><div class="panel"><h3>Clear demo data</h3><div class="grp">${[['orders','Orders'],['requests','Messages'],['all','Everything (also resets stock)']].map(([k,l])=>`<button class="btn sm red" data-c="${k}">Clear ${l}</button>`).join('')}</div></div>`;
 $('#sv').onclick=async()=>{const r=await call('rt_setcfg',{cfg:{name:$('#n').value,phone:$('#p').value,dfee:$('#df').value,dfree:$('#dr').value,upi:$('#u').value,upiName:$('#un').value,slots:$('#sl').value.split('\n'),terms:$('#tm').value}});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':''};
 v.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{if(confirm('Clear '+b.dataset.c+'? This cannot be undone.')){await call('rt_clear',{what:b.dataset.c});setV(v)}});
}
