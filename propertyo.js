/* PropertyPilot owner side */
const OT=[['vs','Visits'],['new','New visit'],['ls','Listings'],['rep','Report'],['inbox','Inbox'],['set','Settings']];
let OPOLL=null;
async function refresh(){const r=await api('pr_dump');if(r.ok)S.d=r}
async function call(a,x){const r=await api(a,x);if(!r.ok)alert(r.error||'Failed');await refresh();return r}
const live=()=>S.d.vs.filter(b=>b.status!=='Cancelled');
function ownerInit(){
 $('#who').innerHTML='<span style="font-size:13px">Owner view | <a href="property.html" style="color:#fff">Customer view</a> | <a href="#" id="lo" style="color:#fff">Log out</a></span>';
 $('#lo').onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_pin');location.href='property.html'};
 $('#app').onclick=onClick;ownerRender();
}
function ownerRender(){
 clearInterval(OPOLL);
 $('#app').innerHTML=tabsHTML(OT,S.otab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.otab=b.dataset.k;ownerRender()});
 ({vs:vsV,new:newV,ls:lsV,rep:repV,inbox:inboxV,set:setV})[S.otab]($('#v'));
 if(['vs','inbox'].includes(S.otab))OPOLL=setInterval(async()=>{if(document.activeElement&&document.activeElement.matches('input,textarea,select'))return;await refresh();({vs:vsV,inbox:inboxV})[S.otab]($('#v'))},15000);
}
async function onClick(e){
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,ref=b.dataset.ref;
 if(a==='st'){await call('pr_status',{ref,status:b.dataset.s});ownerRender()}
 else if(a==='cx'){if(confirm('Cancel visit '+ref+'? The slot is released.')){await call('pr_ocancel',{ref});ownerRender()}}
 else if(a==='slip'){printHTML(slip(S.d.vs.find(x=>x.ref===ref),S.d.cfg))}
 else if(a==='mv'){const r=S.d.vs.find(x=>x.ref===ref);const d=prompt('New date (yyyy-mm-dd)',r.date);if(!d)return;const t=prompt('New time (hh:mm, one of '+S.d.cfg.slots.join(', ')+')',r.time);if(!t)return;await call('pr_resched',{ref,date:d.trim(),time:t.trim()});ownerRender()}
 else if(a==='day'){const L=live().filter(x=>x.date===b.dataset.d).sort((x,y)=>x.time<y.time?-1:1);printHTML(`<h2>Visit list</h2><b>${fmtD(b.dataset.d)}</b><hr><table>${L.map(x=>`<tr><td>${fmtT(x.time)}</td><td>${esc(x.lt)}</td><td>${esc(x.name)} ${esc(x.phone)}</td><td>${esc(x.status)}</td></tr>`).join('')}</table><hr>Visits: ${L.length}`)}
 else if(a==='lst'){await call('pr_lst',{lid:b.dataset.l,st:b.dataset.s});ownerRender()}
}
function actions(b){const open=['Requested','Confirmed'].includes(b.status);return `<div class="grp">${b.status==='Requested'?`<button class="btn sm grn" data-a="st" data-ref="${b.ref}" data-s="Confirmed">Confirm</button>`:''}${open?`<button class="btn sm" data-a="st" data-ref="${b.ref}" data-s="Done">Visit done</button><button class="btn sm alt" data-a="st" data-ref="${b.ref}" data-s="No show">No show</button><button class="btn sm alt" data-a="mv" data-ref="${b.ref}">Reschedule</button>`:''}<button class="btn sm alt" data-a="slip" data-ref="${b.ref}">Print slip</button>${open?`<button class="btn sm red" data-a="cx" data-ref="${b.ref}">Cancel</button>`:''}</div>`}
function vCard(b){return `<div class="ord"><b>${fmtT(b.time)}</b> | ${esc(b.lt)} <span class="tag">${esc(b.status)}</span> <span class="tag">${b.src}</span><br>${esc(b.name)} ${esc(b.phone)} | <span class="muted">${esc(b.ref)} | ${esc(b.loc)}</span>${b.note?`<br><span class="muted">Note: ${esc(b.note)}</span>`:''}${actions(b)}</div>`}
/* ---------- visits ---------- */
function vsV(v){
 const T=S.d.today,L=live();S.vpast=S.vpast||0;
 const newv=L.filter(b=>b.status==='Requested').length;
 const days=[...new Set(S.d.vs.filter(b=>S.vpast||b.date>=T).map(b=>b.date))].sort();
 v.innerHTML=`<div class="panel"><b>${L.filter(b=>b.date===T).length}</b> visit(s) today | <b>${newv}</b> waiting for confirmation | ${S.d.rq.filter(r=>r.status==='Received').length} new message(s) <label style="display:inline;margin-left:10px"><input type="checkbox" id="pa" style="width:auto" ${S.vpast?'checked':''}> show past days</label></div>`+(days.map(d=>{const bs=S.d.vs.filter(b=>b.date===d&&(b.status!=='Cancelled'||S.vpast)).sort((x,y)=>x.time<y.time?-1:1);return bs.length?`<div class="panel"><h3>${fmtD(d)}${d===T?' (today)':''} <button class="btn sm alt" data-a="day" data-d="${d}">Print list</button></h3>${bs.map(vCard).join('')}</div>`:''}).join('')||'<div class="panel">No visits booked yet.</div>');
 $('#pa').onchange=e=>{S.vpast=e.target.checked?1:0;vsV(v)};
}
/* ---------- new visit ---------- */
function newV(v){
 const P=S.d.cfg.lst.filter(p=>p.on&&p.st==='Available');
 v.innerHTML=`<div class="panel"><h3>Walk-in or phone visit</h3><div class="row2"><div><label>Property</label><select id="p">${P.map(p=>`<option value="${p.id}">${esc(p.t)}</option>`).join('')}</select></div><div><label>Date</label><select id="d">${S.d.days.map(d=>`<option value="${d}">${fmtD(d)}</option>`).join('')}</select></div><div><label>Time</label><select id="t"></select></div></div><div class="row2"><div><label>Visitor</label><input id="nm"></div><div><label>Mobile</label><input id="ph" inputmode="numeric" maxlength="10"></div><div><label>Note</label><input id="nt"></div></div><p><button class="btn" id="go">Book visit</button> <span id="msg" class="warn"></span></p></div>`;
 const fill=async()=>{const a=await api('pr_slots',{lid:$('#p').value});const x=(a.av||[]).find(z=>z.d===$('#d').value);$('#t').innerHTML=(x?x.slots:[]).map(s=>`<option value="${s.t}" ${s.free?'':'disabled'}>${fmtT(s.t)}${s.free?'':' (taken)'}</option>`).join('')};$('#p').onchange=fill;$('#d').onchange=fill;fill();
 $('#go').onclick=async()=>{const r=await api('pr_oadd',{lid:$('#p').value,date:$('#d').value,time:$('#t').value,name:$('#nm').value||'Walk-in',phone:$('#ph').value,note:$('#nt').value});if(!r.ok){$('#msg').textContent=r.error;return}await refresh();S.otab='vs';ownerRender()};
}
/* ---------- listings ---------- */
function lsV(v){
 const L=JSON.parse(JSON.stringify(S.d.cfg.lst));
 const lines=a=>(a||[]).join('\n');
 v.innerHTML=`<div class="panel"><h3>Listings</h3><p class="muted">Quick status: tap Sold, Rented, Hold or Available. Sold and rented properties close their visit slots. Use Edit for details.</p>${L.map(l=>`<div class="ord"><b>${l.em} ${esc(l.t)}</b> <span class="tag">${esc(l.kind)}</span> <span class="tag">${esc(l.st)}</span> ${l.on?'':'<span class="tag warn">hidden</span>'}<br><span class="muted">${price(l)} | ${esc(l.loc)}</span><div class="grp">${['Available','Hold',l.kind==='Rent'?'Rented':'Sold'].map(s=>`<button class="btn sm ${l.st===s?'':'alt'}" data-a="lst" data-l="${l.id}" data-s="${s}">${s}</button>`).join('')}</div></div>`).join('')}<p><button class="btn" id="ed">Edit all listings</button></p></div><div id="edp"></div>`;
 $('#ed').onclick=()=>{$('#edp').innerHTML=`<div class="panel"><h3>Edit listings</h3><div id="pl"></div><p><button class="btn alt" id="ap">+ Add listing</button> <button class="btn" id="sv">Save listings</button> <span id="msg"></span></p></div>`;
  const draw=()=>{$('#pl').innerHTML=L.map((p,i)=>`<div class="ord" data-i="${i}"><label>Title</label><input data-f="t" value="${esc(p.t)}"><div class="row2"><div><label>For</label><select data-f="kind"><option ${p.kind==='Sale'?'selected':''}>Sale</option><option ${p.kind==='Rent'?'selected':''}>Rent</option></select></div><div><label>Type</label><select data-f="type">${['Flat','House','Plot','Shop','Office'].map(t=>`<option ${p.type===t?'selected':''}>${t}</option>`).join('')}</select></div><div><label>BHK</label><input data-f="bhk" type="number" value="${p.bhk}"></div><div><label>Sq ft</label><input data-f="area" type="number" value="${p.area}"></div><div><label>Price ₹ (rent per month)</label><input data-f="price" type="number" value="${p.price}"></div><div><label>Icon</label><input data-f="em" value="${esc(p.em)}" style="width:60px"></div></div><label>Area</label><input data-f="loc" value="${esc(p.loc)}"><div class="row2"><div><label>Features (one per line)</label><textarea data-f="feat" rows="4">${esc(lines(p.feat))}</textarea></div><div><label>Description</label><textarea data-f="desc" rows="4">${esc(p.desc)}</textarea></div></div><label style="display:inline"><input data-f="on" type="checkbox" style="width:auto" ${p.on?'checked':''}> Show to customers</label> <button class="btn sm red" data-x="1">Remove</button></div>`).join('');$('#pl').querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{col();L.splice(+b.closest('.ord').dataset.i,1);draw()})};
  const col=()=>$('#pl').querySelectorAll('.ord').forEach(o=>{const p=L[+o.dataset.i];o.querySelectorAll('[data-f]').forEach(i=>{const f=i.dataset.f,val=i.value;if(f==='on')p.on=i.checked?1:0;else if(['bhk','area','price'].includes(f))p[f]=Number(val)||0;else if(f==='feat')p.feat=val.split('\n').map(s=>s.trim()).filter(Boolean);else p[f]=val})});
  draw();$('#ap').onclick=()=>{col();L.push({id:'L'+(100+Math.floor(Math.random()*900)),t:'New listing',kind:'Sale',type:'Flat',bhk:2,area:800,loc:'',price:3000000,em:'🏠',on:0,st:'Available',feat:[],desc:''});draw()};
  $('#sv').onclick=async()=>{col();const ids=L.map(p=>p.id);if(new Set(ids).size!==ids.length){$('#msg').className='warn';$('#msg').textContent='Ids must differ';return}const r=await call('pr_setcfg',{cfg:Object.assign({},S.d.cfg,{lst:L})});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':'';if(r.ok)setTimeout(()=>lsV(v),600)}};
}
/* ---------- report ---------- */
function repV(v){
 const T=S.d.today;S.rr=S.rr||{from:addDays(T,-30),to:addDays(T,30)};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Visits from</label><input id="f" type="date" value="${S.rr.from}"></div><div><label>to</label><input id="t" type="date" value="${S.rr.to}"></div><div style="flex:0"><button class="btn" id="go">Show</button></div></div></div><div id="out"></div>`;
 const show=()=>{S.rr={from:$('#f').value,to:$('#t').value};const f=S.rr.from,t=S.rr.to,A=S.d.vs.filter(b=>b.date>=f&&b.date<=t),B=A.filter(b=>b.status!=='Cancelled'),cnt=s=>A.filter(b=>b.status===s).length;
  const off=(S.d.rq||[]).filter(r=>r.type==='offer'&&r.at.slice(0,10)>=f&&r.at.slice(0,10)<=t);
  $('#out').innerHTML=`<div class="panel"><h3>${fmtD(f)} to ${fmtD(t)}</h3><p><b>${B.length}</b> visits | Done <b>${cnt('Done')}</b> | Confirmed ${cnt('Confirmed')} | Waiting ${cnt('Requested')} | No show ${cnt('No show')} | Cancelled ${cnt('Cancelled')}<br>Enquiries <b>${S.d.rq.filter(r=>r.at.slice(0,10)>=f&&r.at.slice(0,10)<=t).length}</b> | Offers <b>${off.length}</b>${off.length?' (highest '+inr(Math.max(...off.map(o=>o.amount)))+')':''}</p></div><div class="panel"><h3>By property</h3>${S.d.cfg.lst.map(p=>{const bs=B.filter(b=>b.lid===p.id);return `<div>${p.em} ${esc(p.t)} <span class="tag">${esc(p.st)}</span>: <b>${bs.length}</b> visit(s)<div class="bar"><i style="width:${Math.min(100,bs.length*10)}%"></i></div></div>`}).join('')}<p><button class="btn sm" id="csv">Download CSV</button></p></div>`;
  $('#csv').onclick=()=>{const rows=[['Visit','Property','Date','Time','Visitor','Phone','Status']].concat(A.map(b=>[b.ref,b.lt,b.date,b.time,b.name,b.phone,b.status]));const csv=rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`visits-${f}-to-${t}.csv`;a.click()}};
 $('#go').onclick=show;show();
}
/* ---------- inbox ---------- */
function inboxV(v){
 const P=S.d.rq.slice().sort((a,b)=>a.at<b.at?1:-1),sts=['Received','In progress','Done','Closed'];
 v.innerHTML=`<div class="panel"><b>${P.length}</b> messages: ${P.filter(p=>p.status==='Received').length} new</div>`+(P.map(p=>`<div class="ord"><b>${esc(p.ref)}</b> <span class="tag">${esc(p.type)}</span> <span class="tag">${esc(p.status)}</span> <span class="muted">${new Date(p.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</span><br>${esc(p.name)} | ${esc(p.phone)}${p.lt?' | '+esc(p.lt):''}${p.visit?' | visit '+esc(p.visit):''}${p.amount?' | offer <b>'+inr(p.amount)+'</b>':''}<br>${esc(p.msg)}<div class="row2" style="margin-top:6px"><div style="flex:0"><select data-s="${esc(p.ref)}">${sts.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}</select></div><div><input data-r="${esc(p.ref)}" placeholder="Reply" value="${esc(p.reply||'')}"></div><div style="flex:0"><button class="btn sm" data-sv="${esc(p.ref)}">Save</button></div></div></div>`).join('')||'<div class="panel">Nothing yet.</div>');
 v.querySelectorAll('[data-sv]').forEach(b=>b.onclick=async()=>{const ref=b.dataset.sv;await call('pr_rupd',{ref,status:v.querySelector(`[data-s="${ref}"]`).value,reply:v.querySelector(`[data-r="${ref}"]`).value});inboxV(v)});
}
/* ---------- settings ---------- */
function setV(v){
 const c=S.d.cfg,DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 v.innerHTML=`<div class="panel"><h3>Agency settings</h3><div class="row2"><div><label>Name</label><input id="n" value="${esc(c.name)}"></div><div><label>Phone (with 91)</label><input id="p" value="${esc(c.phone)}"></div><div><label>Days ahead open</label><input id="h" type="number" value="${c.horizon}"></div></div><label>Visit slots (one time per line, 24 hour, like 15:00)</label><textarea id="sl" rows="4">${esc(c.slots.join('\n'))}</textarea><label>Closed on</label><div>${DN.map((d,i)=>`<label style="display:inline-block;margin-right:10px"><input type="checkbox" class="of" value="${i}" style="width:auto" ${(c.off||[]).includes(i)?'checked':''}> ${d}</label>`).join('')}</div><label>Visit terms</label><textarea id="tm" rows="3">${esc(c.terms)}</textarea><p><button class="btn" id="sv">Save</button> <span id="msg"></span></p></div><div class="panel"><h3>Clear demo data</h3><div class="grp">${[['visits','Visits'],['requests','Messages'],['all','Everything']].map(([k,l])=>`<button class="btn sm red" data-c="${k}">Clear ${l}</button>`).join('')}</div></div>`;
 $('#sv').onclick=async()=>{const r=await call('pr_setcfg',{cfg:Object.assign({},c,{name:$('#n').value,phone:$('#p').value,horizon:$('#h').value,slots:$('#sl').value.split('\n'),off:[...document.querySelectorAll('.of:checked')].map(x=>+x.value),terms:$('#tm').value})});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':''};
 v.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{if(confirm('Clear '+b.dataset.c+'? This cannot be undone.')){await call('pr_clear',{what:b.dataset.c});setV(v)}});
}
