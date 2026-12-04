/* TravelPilot owner side */
const OT=[['dep','Departures'],['bk','Bookings'],['new','New booking'],['pk','Packages'],['rep','Report'],['inbox','Inbox'],['set','Settings']];
let OPOLL=null;
async function refresh(){const r=await api('tr_dump');if(r.ok)S.d=r}
async function call(a,x){const r=await api(a,x);if(!r.ok)alert(r.error||'Failed');await refresh();return r}
const live=()=>S.d.bk.filter(b=>b.status!=='Cancelled');
function ownerInit(){
 $('#who').innerHTML='<span style="font-size:13px">Owner view | <a href="travel.html" style="color:#fff">Customer view</a> | <a href="#" id="lo" style="color:#fff">Log out</a></span>';
 $('#lo').onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_pin');location.href='travel.html'};
 $('#app').onclick=onClick;ownerRender();
}
function ownerRender(){
 clearInterval(OPOLL);
 $('#app').innerHTML=tabsHTML(OT,S.otab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.otab=b.dataset.k;ownerRender()});
 ({dep:depV,bk:bkV,new:newV,pk:pkV,rep:repV,inbox:inboxV,set:setV})[S.otab]($('#v'));
 if(['dep','inbox'].includes(S.otab))OPOLL=setInterval(async()=>{if(document.activeElement&&document.activeElement.matches('input,textarea,select'))return;await refresh();({dep:depV,inbox:inboxV})[S.otab]($('#v'))},15000);
}
async function onClick(e){
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,ref=b.dataset.ref;
 if(a==='st'){await call('tr_status',{ref,status:b.dataset.s});ownerRender()}
 else if(a==='pay'){await call('tr_pay',{ref,paid:1,mode:b.dataset.m});ownerRender()}
 else if(a==='unpay'){await call('tr_pay',{ref,paid:0});ownerRender()}
 else if(a==='cx'){if(confirm('Cancel booking '+ref+'? Seats are released.')){await call('tr_ocancel',{ref});ownerRender()}}
 else if(a==='slip'){printHTML(slip(S.d.bk.find(x=>x.ref===ref),S.d.cfg))}
 else if(a==='pl'){const L=live().filter(x=>x.pkg===b.dataset.p&&x.dep===b.dataset.d);const p=S.d.pk.find(x=>x.id===b.dataset.p);printHTML(`<h2>Passenger list</h2><b>${esc(p.n)}</b> | ${fmtD(b.dataset.d)}<br>Pickup: ${esc(p.pick)}<hr><table>${L.map(x=>`<tr><td>${esc(x.ref)}</td><td>${esc(x.name)}</td><td>${esc(x.phone)}</td><td>${x.pax} pax</td><td>${esc(x.pay)}</td></tr>`).join('')}</table><hr>Total travellers: ${L.reduce((a,x)=>a+x.pax,0)}`)}
}
function actions(b){return `<div class="grp">${b.status==='Booked'?`<button class="btn sm grn" data-a="st" data-ref="${b.ref}" data-s="Confirmed">Confirm</button>`:''}${b.status==='Confirmed'?`<button class="btn sm" data-a="st" data-ref="${b.ref}" data-s="Completed">Mark completed</button>`:''}${b.status==='Cancelled'?'':(b.pay==='Paid'?`<button class="btn sm alt" data-a="unpay" data-ref="${b.ref}">Undo paid</button>`:['Cash','UPI','Card'].map(m=>`<button class="btn sm" data-a="pay" data-ref="${b.ref}" data-m="${m}">Paid ${m}</button>`).join(''))}<button class="btn sm alt" data-a="slip" data-ref="${b.ref}">Print slip</button>${['Booked','Confirmed'].includes(b.status)?`<button class="btn sm red" data-a="cx" data-ref="${b.ref}">Cancel</button>`:''}</div>`}
function bkCard(b){return `<div class="ord"><b>${esc(b.ref)}</b> | ${esc(b.pn)} | departs ${fmtD(b.dep)} <span class="tag">${esc(b.status)}</span> <span class="tag">${esc(b.pay)}${b.mode?' '+esc(b.mode):''}</span> <span class="tag">${b.src}</span><br>${esc(b.name)} ${esc(b.phone)} | ${b.pax} traveller(s) | <b>${inr(b.total)}</b>${b.adv?` <span class="muted">advance ${inr(b.adv)}</span>`:''}${b.pay==='Reference submitted'?` <span class="warn">UTR: ${esc(b.utr)}</span>`:''}${b.note?`<br><span class="muted">Note: ${esc(b.note)}</span>`:''}${actions(b)}</div>`}
/* ---------- departures ---------- */
function depV(v){
 const T=S.d.today,L=live();S.dall=S.dall||0;
 const pend=L.filter(b=>b.pay==='Reference submitted').length,newb=L.filter(b=>b.status==='Booked').length;
 v.innerHTML=`<div class="panel"><b>${L.filter(b=>b.dep>=T).length}</b> upcoming booking(s) | ${newb} waiting for confirmation${pend?` | <span class="warn">${pend} payment reference(s) to confirm</span>`:''} | ${S.d.rq.filter(r=>r.status==='Received').length} new message(s) <label style="display:inline;margin-left:10px"><input type="checkbox" id="pa" style="width:auto" ${S.dall?'checked':''}> show past dates</label></div>`+S.d.pk.map(p=>{const ds=p.deps.filter(d=>S.dall||d.d>=T);if(!ds.length)return '';return `<div class="panel"><h3>${p.em} ${esc(p.n)} <span class="muted">${inr(p.price)} | ${p.days}d</span></h3>${ds.map(d=>{const bs=L.filter(x=>x.pkg===p.id&&x.dep===d.d),used=d.seats-d.left;return `<div style="padding:6px 0;border-top:1px solid #eee"><b>${fmtD(d.d)}</b> | ${used} / ${d.seats} seats <div class="bar" style="max-width:260px"><i style="width:${Math.round(used/d.seats*100)}%"></i></div>${bs.length?`<table class="t">${bs.map(x=>`<tr><td>${esc(x.ref)}</td><td>${esc(x.name)} ${esc(x.phone)}</td><td>${x.pax} pax</td><td>${esc(x.status)}</td><td>${esc(x.pay)}</td></tr>`).join('')}</table><button class="btn sm alt" data-a="pl" data-p="${p.id}" data-d="${d.d}">Print passenger list</button>`:'<span class="muted"> no bookings yet</span>'}</div>`}).join('')}</div>`}).join('');
 $('#pa').onchange=e=>{S.dall=e.target.checked?1:0;depV(v)};
}
/* ---------- bookings ---------- */
function bkV(v){
 S.bf=S.bf||'active';const T=S.d.today;
 const F={active:b=>['Booked','Confirmed'].includes(b.status),upcoming:b=>b.status!=='Cancelled'&&b.dep>=T,completed:b=>b.status==='Completed',cancelled:b=>b.status==='Cancelled',unpaid:b=>b.pay!=='Paid'&&b.status!=='Cancelled',all:()=>1};
 const L=S.d.bk.filter(F[S.bf]).sort((a,b)=>a.dep<b.dep?-1:1);
 v.innerHTML=`<div class="panel"><div class="chips">${Object.keys(F).map(k=>`<button class="chip ${S.bf===k?'on':''}" data-f="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div><input id="sq" placeholder="Search name, phone or booking number" style="margin-top:8px"></div><div id="ls"></div>`;
 const draw=()=>{const q=$('#sq').value.toLowerCase();$('#ls').innerHTML=L.filter(b=>!q||(b.name+b.phone+b.ref).toLowerCase().includes(q)).map(bkCard).join('')||'<div class="panel">No bookings.</div>'};
 $('#sq').oninput=draw;draw();v.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{S.bf=b.dataset.f;bkV(v)});
}
/* ---------- new booking ---------- */
function newV(v){
 const T=S.d.today,P=S.d.pk.filter(p=>p.on);
 v.innerHTML=`<div class="panel"><h3>Walk-in or phone booking</h3><div class="row2"><div><label>Package</label><select id="p">${P.map(p=>`<option value="${p.id}">${esc(p.n)}</option>`).join('')}</select></div><div><label>Departure</label><select id="d"></select></div><div><label>Travellers</label><select id="x">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<option>${n}</option>`).join('')}</select></div></div><div class="row2"><div><label>Lead traveller</label><input id="nm"></div><div><label>Mobile</label><input id="ph" inputmode="numeric" maxlength="10"></div><div><label>Note</label><input id="nt"></div></div><p><button class="btn" id="go">Create booking</button> <span id="msg" class="warn"></span></p></div>`;
 const fill=()=>{const p=P.find(x=>x.id===$('#p').value);$('#d').innerHTML=(p?p.deps.filter(d=>d.d>=T):[]).map(d=>`<option value="${d.d}" ${d.left?'':'disabled'}>${fmtD(d.d)} (${d.left} left)</option>`).join('')};$('#p').onchange=fill;fill();
 $('#go').onclick=async()=>{const r=await api('tr_oadd',{pkg:$('#p').value,dep:$('#d').value,pax:$('#x').value,name:$('#nm').value||'Walk-in',phone:$('#ph').value,note:$('#nt').value});if(!r.ok){$('#msg').textContent=r.error;return}await refresh();S.otab='bk';S.bf='active';ownerRender()};
}
/* ---------- packages ---------- */
function pkV(v){
 const L=JSON.parse(JSON.stringify(S.d.cfg.pkgs));
 const lines=a=>(a||[]).join('\n');
 v.innerHTML=`<div class="panel"><h3>Packages and departures</h3><p class="muted">One line per item. Departures: <b>yyyy-mm-dd:seats</b>. Past dates with bookings should stay so history is kept.</p><div id="pl"></div><p><button class="btn alt" id="ap">+ Add package</button> <button class="btn" id="sv">Save packages</button> <span id="msg"></span></p></div>`;
 const draw=()=>{$('#pl').innerHTML=L.map((p,i)=>`<div class="ord" data-i="${i}"><div class="row2"><div><label>Name</label><input data-f="n" value="${esc(p.n)}"></div><div><label>Destination</label><input data-f="dest" value="${esc(p.dest)}"></div><div><label>Icon</label><input data-f="em" value="${esc(p.em)}" style="width:60px"></div><div><label>Days</label><input data-f="days" type="number" value="${p.days}"></div><div><label>₹ per person</label><input data-f="price" type="number" value="${p.price}"></div></div><label>Pickup point</label><input data-f="pick" value="${esc(p.pick)}"><div class="row2"><div><label>Included</label><textarea data-f="inc" rows="4">${esc(lines(p.inc))}</textarea></div><div><label>Not included</label><textarea data-f="exc" rows="4">${esc(lines(p.exc))}</textarea></div></div><div class="row2"><div><label>Itinerary (one day per line)</label><textarea data-f="it" rows="5">${esc(lines(p.it))}</textarea></div><div><label>Departures (date:seats)</label><textarea data-f="deps" rows="5">${esc((p.deps||[]).map(d=>d.d+':'+d.seats).join('\n'))}</textarea></div></div><label style="display:inline"><input data-f="on" type="checkbox" style="width:auto" ${p.on?'checked':''}> Live for customers</label> <button class="btn sm red" data-x="1">Remove package</button></div>`).join('');$('#pl').querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{col();L.splice(+b.closest('.ord').dataset.i,1);draw()})};
 const col=()=>$('#pl').querySelectorAll('.ord').forEach(o=>{const p=L[+o.dataset.i];o.querySelectorAll('[data-f]').forEach(i=>{const f=i.dataset.f,val=i.value;if(f==='on')p.on=i.checked?1:0;else if(f==='days'||f==='price')p[f]=Number(val)||0;else if(['inc','exc','it'].includes(f))p[f]=val.split('\n').map(s=>s.trim()).filter(Boolean);else if(f==='deps')p.deps=val.split('\n').map(s=>s.trim()).filter(Boolean).map(s=>{const [d,n]=s.split(':');return {d:d.trim(),seats:Number(n)||10}});else p[f]=val})});
 draw();$('#ap').onclick=()=>{col();L.push({id:'P'+(100+Math.floor(Math.random()*900)),n:'New package',dest:'',days:2,price:3000,pick:'',em:'🧳',on:0,inc:[],exc:[],it:[],deps:[]});draw()};
 $('#sv').onclick=async()=>{col();const ids=L.map(p=>p.id);if(new Set(ids).size!==ids.length){$('#msg').className='warn';$('#msg').textContent='Package ids must differ';return}const r=await call('tr_setcfg',{cfg:Object.assign({},S.d.cfg,{pkgs:L})});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':''};
}
/* ---------- report ---------- */
function repV(v){
 const T=S.d.today;S.rr=S.rr||{from:addDays(T,-30),to:addDays(T,60)};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Departures from</label><input id="f" type="date" value="${S.rr.from}"></div><div><label>to</label><input id="t" type="date" value="${S.rr.to}"></div><div style="flex:0"><button class="btn" id="go">Show</button></div></div></div><div id="out"></div>`;
 const show=()=>{S.rr={from:$('#f').value,to:$('#t').value};const f=S.rr.from,t=S.rr.to,B=live().filter(b=>b.dep>=f&&b.dep<=t),rev=B.reduce((a,b)=>a+b.total,0),paid=B.filter(b=>b.pay==='Paid').reduce((a,b)=>a+b.total,0),pax=B.reduce((a,b)=>a+b.pax,0);
  let seats=0;S.d.pk.forEach(p=>p.deps.forEach(d=>{if(d.d>=f&&d.d<=t)seats+=d.seats}));
  $('#out').innerHTML=`<div class="panel"><h3>${fmtD(f)} to ${fmtD(t)}</h3><p><b>${B.length}</b> bookings | <b>${pax}</b> travellers of ${seats} seats (<b>${seats?Math.round(pax/seats*100):0}%</b> full)<br>Booked value <b>${inr(rev)}</b> | Collected <b>${inr(paid)}</b> | Pending <b>${inr(rev-paid)}</b><br>Cancelled in period: ${S.d.bk.filter(b=>b.status==='Cancelled'&&b.dep>=f&&b.dep<=t).length}</p></div><div class="panel"><h3>By package</h3>${S.d.pk.map(p=>{const bs=B.filter(b=>b.pkg===p.id),x=bs.reduce((a,b)=>a+b.pax,0),cap=p.deps.filter(d=>d.d>=f&&d.d<=t).reduce((a,d)=>a+d.seats,0);return `<div>${p.em} ${esc(p.n)}: <b>${x}</b> / ${cap} seats | ${inr(bs.reduce((a,b)=>a+b.total,0))}<div class="bar"><i style="width:${cap?Math.round(x/cap*100):0}%"></i></div></div>`}).join('')}<p><button class="btn sm" id="csv">Download CSV</button></p></div>`;
  $('#csv').onclick=()=>{const rows=[['Booking','Package','Departure','Travellers','Lead','Phone','Total','Status','Payment','Mode']].concat(B.map(b=>[b.ref,b.pn,b.dep,b.pax,b.name,b.phone,b.total,b.status,b.pay,b.mode]));const csv=rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`travel-bookings-${f}-to-${t}.csv`;a.click()}};
 $('#go').onclick=show;show();
}
/* ---------- inbox ---------- */
function inboxV(v){
 const P=S.d.rq.slice().sort((a,b)=>a.at<b.at?1:-1),sts=['Received','In progress','Done','Closed'];
 v.innerHTML=`<div class="panel"><b>${P.length}</b> messages: ${P.filter(p=>p.status==='Received').length} new</div>`+(P.map(p=>`<div class="ord"><b>${esc(p.ref)}</b> <span class="tag">${esc(p.type)}</span> <span class="tag">${esc(p.status)}</span> <span class="muted">${new Date(p.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</span><br>${esc(p.name)} | ${esc(p.phone)}${p.pkg?' | '+esc(p.pkg):''}${p.booking?' | booking '+esc(p.booking):''}${p.rating?' | '+'★'.repeat(p.rating):''}<br>${esc(p.msg)}<div class="row2" style="margin-top:6px"><div style="flex:0"><select data-s="${esc(p.ref)}">${sts.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}</select></div><div><input data-r="${esc(p.ref)}" placeholder="Reply" value="${esc(p.reply||'')}"></div><div style="flex:0"><button class="btn sm" data-sv="${esc(p.ref)}">Save</button></div></div></div>`).join('')||'<div class="panel">Nothing yet.</div>');
 v.querySelectorAll('[data-sv]').forEach(b=>b.onclick=async()=>{const ref=b.dataset.sv;await call('tr_rupd',{ref,status:v.querySelector(`[data-s="${ref}"]`).value,reply:v.querySelector(`[data-r="${ref}"]`).value});inboxV(v)});
}
/* ---------- settings ---------- */
function setV(v){
 const c=S.d.cfg;
 v.innerHTML=`<div class="panel"><h3>Operator settings</h3><div class="row2"><div><label>Name</label><input id="n" value="${esc(c.name)}"></div><div><label>Phone (with 91)</label><input id="p" value="${esc(c.phone)}"></div><div><label>GST %</label><input id="g" type="number" value="${c.gst}"></div><div><label>Advance %</label><input id="ad" type="number" value="${c.advance}"></div></div><div class="row2"><div><label>UPI ID</label><input id="u" value="${esc(c.upi)}" placeholder="name@bank"></div><div><label>UPI payee name</label><input id="un" value="${esc(c.upiName)}"></div></div><label>Terms and cancellation</label><textarea id="tm" rows="3">${esc(c.terms)}</textarea><p><button class="btn" id="sv">Save</button> <span id="msg"></span></p></div><div class="panel"><h3>Clear demo data</h3><div class="grp">${[['bookings','Bookings'],['requests','Messages'],['all','Everything']].map(([k,l])=>`<button class="btn sm red" data-c="${k}">Clear ${l}</button>`).join('')}</div></div>`;
 $('#sv').onclick=async()=>{const r=await call('tr_setcfg',{cfg:Object.assign({},c,{name:$('#n').value,phone:$('#p').value,gst:$('#g').value,advance:$('#ad').value,upi:$('#u').value,upiName:$('#un').value,terms:$('#tm').value})});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':''};
 v.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{if(confirm('Clear '+b.dataset.c+'? This cannot be undone.')){await call('tr_clear',{what:b.dataset.c});setV(v)}});
}
