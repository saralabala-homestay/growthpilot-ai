/* StayAI owner side */
const OT=[['today','Today'],['cal','Calendar'],['bk','Bookings'],['new','New booking'],['rooms','Rooms & rates'],['rep','Report'],['inbox','Inbox'],['set','Settings']];
let OPOLL=null;
async function refresh(){const r=await api('sy_dump');if(r.ok)S.d=r}
async function call(a,x){const r=await api(a,x);if(!r.ok)alert(r.error||'Failed');await refresh();return r}
const live=()=>S.d.bk.filter(b=>b.status!=='Cancelled');
const roomName=id=>(S.d.cfg.rooms.find(r=>r.id===id)||{n:id}).n;
function ownerInit(){
 $('#who').innerHTML='<span style="font-size:13px">Owner view | <a href="stay.html" style="color:#fff">Customer view</a> | <a href="#" id="lo" style="color:#fff">Log out</a></span>';
 $('#lo').onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_pin');location.href='stay.html'};
 $('#app').onclick=onClick;ownerRender();
}
function ownerRender(){
 clearInterval(OPOLL);
 $('#app').innerHTML=tabsHTML(OT,S.otab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.otab=b.dataset.k;ownerRender()});
 ({today:todayV,cal:calV,bk:bkV,new:newV,rooms:roomsV,rep:repV,inbox:inboxV,set:setV})[S.otab]($('#v'));
 if(['today','inbox'].includes(S.otab))OPOLL=setInterval(async()=>{if(document.activeElement&&document.activeElement.matches('input,textarea,select'))return;await refresh();({today:todayV,inbox:inboxV})[S.otab]($('#v'))},15000);
}
async function onClick(e){
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,ref=b.dataset.ref;
 const redo=()=>ownerRender();
 if(a==='st'){await call('sy_status',{ref,status:b.dataset.s});redo()}
 else if(a==='pay'){await call('sy_pay',{ref,paid:1,mode:b.dataset.m});redo()}
 else if(a==='unpay'){await call('sy_pay',{ref,paid:0});redo()}
 else if(a==='cx'){if(confirm('Cancel booking '+ref+'?')){await call('sy_ocancel',{ref});redo()}}
 else if(a==='slip'){const r=S.d.bk.find(x=>x.ref===ref);printHTML(slip(r,S.d.cfg))}
 else if(a==='hk'){await call('sy_hk',{room:b.dataset.room,st:b.dataset.st});redo()}
}
function bkActions(b){return `<div class="grp">${b.status==='Booked'?`<button class="btn sm grn" data-a="st" data-ref="${b.ref}" data-s="Checked in">Check in</button>`:''}${b.status==='Checked in'?`<button class="btn sm" data-a="st" data-ref="${b.ref}" data-s="Checked out">Check out</button>`:''}${b.status==='Cancelled'?'':(b.pay==='Paid'?`<button class="btn sm alt" data-a="unpay" data-ref="${b.ref}">Undo paid</button>`:['Cash','UPI','Card'].map(m=>`<button class="btn sm" data-a="pay" data-ref="${b.ref}" data-m="${m}">Paid ${m}</button>`).join(''))}<button class="btn sm alt" data-a="slip" data-ref="${b.ref}">Print slip</button>${['Booked','Checked in'].includes(b.status)?`<button class="btn sm red" data-a="cx" data-ref="${b.ref}">Cancel</button>`:''}</div>`}
function bkCard(b){return `<div class="ord"><b>${esc(b.ref)}</b> | ${esc(b.rn)} | ${fmtD(b.in)} to ${fmtD(b.out)} (${b.nights}n) <span class="tag">${esc(b.status)}</span> <span class="tag">${esc(b.pay)}${b.mode?' '+esc(b.mode):''}</span> <span class="tag">${b.src}</span><br>${esc(b.name)} ${esc(b.phone)} | ${b.guests} guest(s) | <b>${inr(b.total)}</b>${b.adv?` <span class="muted">advance ${inr(b.adv)}</span>`:''}${b.pay==='Reference submitted'?` <span class="warn">UTR: ${esc(b.utr)}</span>`:''}${b.note?`<br><span class="muted">Note: ${esc(b.note)}</span>`:''}${bkActions(b)}</div>`}
/* ---------- today ---------- */
function todayV(v){
 const T=S.d.today,L=live(),arr=L.filter(b=>b.in===T&&b.status==='Booked'),inh=L.filter(b=>b.status==='Checked in'),dep=L.filter(b=>b.out===T&&b.status!=='Checked out'),hk=S.d.hk||{};
 const occ=new Set(L.filter(b=>b.in<=T&&T<b.out&&b.status!=='Checked out').map(b=>b.room));const rooms=S.d.cfg.rooms.filter(r=>r.on);
 const newReq=S.d.rq.filter(r=>r.status==='Received').length,upiPend=L.filter(b=>b.pay==='Reference submitted').length;
 v.innerHTML=`<div class="panel"><b>${fmtD(T)}</b> | Rooms occupied/booked tonight: <b>${rooms.filter(r=>occ.has(r.id)).length} of ${rooms.length}</b> | ${arr.length} arriving | ${dep.length} leaving | ${inh.length} in house${newReq?` | <span class="warn">${newReq} new request(s) in Inbox</span>`:''}${upiPend?` | <span class="warn">${upiPend} payment reference(s) to confirm</span>`:''}</div>
 <div class="panel"><h3>Arrivals today (${arr.length})</h3>${arr.map(bkCard).join('')||'<span class="muted">None</span>'}</div><div class="panel"><h3>Leaving today (${dep.length})</h3>${dep.map(bkCard).join('')||'<span class="muted">None</span>'}</div><div class="panel"><h3>In house (${inh.length})</h3>${inh.map(bkCard).join('')||'<span class="muted">None</span>'}</div>
 <div class="panel"><h3>Housekeeping</h3><div class="tbl">${rooms.map(r=>{const s=hk[r.id]||'Clean';return `<div class="tc ${s==='Clean'?'':'busy'}"><b>${esc(r.n)}</b><br><span class="${s==='Clean'?'free':'few'}">${s}</span>${occ.has(r.id)?'<br><span class="muted">occupied/booked</span>':''}<div class="grp">${['Dirty','Cleaning','Clean'].filter(x=>x!==s).map(x=>`<button class="btn sm alt" data-a="hk" data-room="${r.id}" data-st="${x}">${x}</button>`).join('')}</div></div>`}).join('')}</div><p class="muted">Check out marks the room Dirty automatically.</p></div>`;
}
/* ---------- calendar ---------- */
function calV(v){
 const T=S.d.today;S.cs=S.cs||T;const days=[];for(let i=0;i<14;i++)days.push(addDays(S.cs,i));const L=live(),rooms=S.d.cfg.rooms;
 const cell=(r,d)=>{const b=L.find(x=>x.room===r.id&&x.in<=d&&d<x.out);if(b)return `<td class="${b.status==='Checked in'?'i':'b'}" title="${esc(b.ref+' '+b.name)}">${esc(b.name.split(' ')[0].slice(0,6))}</td>`;const k=S.d.bl.find(x=>x.room===r.id&&x.from<=d&&d<x.to);return k?`<td class="k" title="${esc(k.note||'Blocked')}">x</td>`:'<td></td>'};
 v.innerHTML=`<div class="panel"><div class="grp"><button class="btn sm alt" id="pv">← 7 days</button><button class="btn sm alt" id="td">Today</button><button class="btn sm alt" id="nx">7 days →</button></div><div class="gr" style="margin-top:8px"><table class="g"><tr><th class="rn">Room</th>${days.map(d=>`<th>${fmtD(d).split(' ')[0]}<br>${d.slice(8)}/${d.slice(5,7)}</th>`).join('')}</tr>${rooms.map(r=>`<tr><th class="rn">${esc(r.n)}</th>${days.map(d=>cell(r,d)).join('')}</tr>`).join('')}</table></div><p class="muted">Blue = booked, green = in house, grey = blocked. Hover (or long-press) a cell for the booking.</p></div>
 <div class="panel"><h3>Block dates (maintenance, family use)</h3><div class="row2"><div><label>Room</label><select id="br">${rooms.map(r=>`<option value="${r.id}">${esc(r.n)}</option>`).join('')}</select></div><div><label>From</label><input id="bf" type="date" value="${T}"></div><div><label>Until (check-out day)</label><input id="bt" type="date" value="${addDays(T,1)}"></div><div><label>Note</label><input id="bn"></div><div style="flex:0"><button class="btn" id="bb">Block</button></div></div>
 ${S.d.bl.length?`<table class="t" style="margin-top:8px">${S.d.bl.map(k=>`<tr><td>${esc(roomName(k.room))}</td><td>${fmtD(k.from)} to ${fmtD(k.to)}</td><td>${esc(k.note)}</td><td><button class="btn sm red" data-ub="${k.id}">Remove</button></td></tr>`).join('')}</table>`:''}</div>`;
 $('#pv').onclick=()=>{S.cs=addDays(S.cs,-7);calV(v)};$('#nx').onclick=()=>{S.cs=addDays(S.cs,7);calV(v)};$('#td').onclick=()=>{S.cs=T;calV(v)};
 $('#bb').onclick=async()=>{const r=await call('sy_block',{room:$('#br').value,from:$('#bf').value,to:$('#bt').value,note:$('#bn').value});if(r.ok)calV(v)};
 v.querySelectorAll('[data-ub]').forEach(b=>b.onclick=async()=>{await call('sy_unblock',{id:b.dataset.ub});calV(v)});
}
/* ---------- bookings ---------- */
function bkV(v){
 S.bf=S.bf||'active';const T=S.d.today;
 const F={active:b=>['Booked','Checked in'].includes(b.status),upcoming:b=>b.status==='Booked'&&b.in>=T,past:b=>b.status==='Checked out',cancelled:b=>b.status==='Cancelled',unpaid:b=>b.pay!=='Paid'&&b.status!=='Cancelled',all:()=>1};
 const L=S.d.bk.filter(F[S.bf]).sort((a,b)=>a.in<b.in?-1:1);
 v.innerHTML=`<div class="panel"><div class="chips">${Object.keys(F).map(k=>`<button class="chip ${S.bf===k?'on':''}" data-f="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div><input id="sq" placeholder="Search name, phone or booking number" style="margin-top:8px"></div><div id="ls"></div>`;
 const draw=()=>{const q=$('#sq').value.toLowerCase();$('#ls').innerHTML=L.filter(b=>!q||(b.name+b.phone+b.ref).toLowerCase().includes(q)).map(bkCard).join('')||'<div class="panel">No bookings.</div>'};
 $('#sq').oninput=draw;draw();v.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{S.bf=b.dataset.f;bkV(v)});
}
/* ---------- new booking ---------- */
function newV(v){
 const T=S.d.today;
 v.innerHTML=`<div class="panel"><h3>Walk-in or phone booking</h3><div class="row2"><div><label>Check-in</label><input id="a" type="date" value="${T}"></div><div><label>Check-out</label><input id="b" type="date" value="${addDays(T,1)}"></div><div><label>Guests</label><select id="g">${[1,2,3,4,5,6].map(n=>`<option ${n===2?'selected':''}>${n}</option>`).join('')}</select></div><div style="flex:0"><button class="btn" id="s">Find rooms</button></div></div><div id="rs"></div></div><div class="panel" id="fm" style="display:none"><div class="row2"><div><label>Guest name</label><input id="nm"></div><div><label>Mobile</label><input id="ph" inputmode="numeric" maxlength="10"></div><div><label>Note</label><input id="nt"></div></div><p><button class="btn" id="go">Create booking</button> <span id="msg" class="warn"></span></p></div>`;
 let pick=null;
 $('#s').onclick=async()=>{const x=await api('sy_avail',{in:$('#a').value,out:$('#b').value,guests:$('#g').value});if(!x.ok){$('#rs').innerHTML=`<p class="warn">${esc(x.error)}</p>`;return}$('#rs').innerHTML='<div class="chips">'+x.rooms.map(m=>`<button class="chip" ${m.ok?'':'disabled style="opacity:.4"'} data-r="${m.id}">${esc(m.n)} ${inr(m.total)}${m.ok?'':' (not free)'}</button>`).join('')+'</div>';$('#rs').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{pick=b.dataset.r;$('#rs').querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));b.classList.add('on');$('#fm').style.display='block'})};
 $('#go').onclick=async()=>{if(!pick){$('#msg').textContent='Pick a room';return}const r=await api('sy_oadd',{room:pick,in:$('#a').value,out:$('#b').value,guests:$('#g').value,name:$('#nm').value,phone:$('#ph').value,note:$('#nt').value});if(!r.ok){$('#msg').textContent=r.error;return}await refresh();S.otab='bk';S.bf='active';ownerRender()};
}
/* ---------- rooms ---------- */
function roomsV(v){
 const L=JSON.parse(JSON.stringify(S.d.cfg.rooms));
 v.innerHTML=`<div class="panel"><h3>Rooms and rates</h3><div class="tblwrap"><table class="t" id="rt"><tr><th>Id</th><th>Name</th><th>Type</th><th>Max guests</th><th>₹ / night</th><th>AC</th><th>Amenities (comma)</th><th>Live</th><th></th></tr></table></div><p><button class="btn alt" id="ar">+ Add room</button> <button class="btn" id="sv">Save rooms</button> <span id="msg"></span></p><p class="muted">Removing a room that has bookings hides it from customers but old bookings stay.</p></div>`;
 const row=(r,i)=>`<tr class="d" data-i="${i}"><td><input data-f="id" value="${esc(r.id)}" size="3"></td><td><input data-f="n" value="${esc(r.n)}"></td><td><input data-f="type" value="${esc(r.type)}" size="6"></td><td><input data-f="cap" type="number" value="${r.cap}" style="width:55px"></td><td><input data-f="rate" type="number" value="${r.rate}" style="width:75px"></td><td><input data-f="ac" type="checkbox" ${r.ac?'checked':''}></td><td><input data-f="am" value="${esc((r.am||[]).join(', '))}" size="26"></td><td><input data-f="on" type="checkbox" ${r.on?'checked':''}></td><td><button class="btn sm red" data-x="1">x</button></td></tr>`;
 const col=()=>$('#rt').querySelectorAll('tr.d').forEach(tr=>{const d=L[+tr.dataset.i];tr.querySelectorAll('[data-f]').forEach(i=>{const f=i.dataset.f;if(f==='ac'||f==='on')d[f]=i.checked?1:0;else if(f==='cap'||f==='rate')d[f]=Number(i.value)||0;else if(f==='am')d.am=i.value.split(',').map(s=>s.trim()).filter(Boolean);else d[f]=i.value})});
 const dr=()=>{const t=$('#rt');t.querySelectorAll('tr.d').forEach(r=>r.remove());L.forEach((r,i)=>t.insertAdjacentHTML('beforeend',row(r,i)));t.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{col();L.splice(+b.closest('tr').dataset.i,1);dr()})};dr();
 $('#ar').onclick=()=>{col();L.push({id:'R'+(L.length+1),n:'New room',type:'Double',cap:2,rate:1500,ac:0,am:['Fan','Wi-Fi'],on:1});dr()};
 $('#sv').onclick=async()=>{col();const ids=L.map(r=>r.id);if(new Set(ids).size!==ids.length){$('#msg').className='warn';$('#msg').textContent='Room ids must be different';return}const r=await call('sy_setcfg',{cfg:Object.assign({},S.d.cfg,{rooms:L})});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':''};
}
/* ---------- report ---------- */
function repV(v){
 const T=S.d.today;S.rr=S.rr||{from:addDays(T,-6),to:addDays(T,7)};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>From</label><input id="f" type="date" value="${S.rr.from}"></div><div><label>To (nights up to, not including)</label><input id="t" type="date" value="${S.rr.to}"></div><div style="flex:0"><button class="btn" id="go">Show</button></div></div></div><div id="out"></div>`;
 const show=()=>{S.rr={from:$('#f').value,to:$('#t').value};const f=S.rr.from,t=S.rr.to,days=nightsBetween(f,t);if(days<1||days>93){$('#out').innerHTML='<p class="warn">Pick 1 to 93 days.</p>';return}const rooms=S.d.cfg.rooms.filter(r=>r.on),L=live();let sold=0,rev=0;const per={},perDay=[];
  for(let i=0;i<days;i++){const d=addDays(f,i);let n=0,rv=0;L.forEach(b=>{if(b.in<=d&&d<b.out){n++;rv+=b.rate;per[b.room]=(per[b.room]||0)+1}});sold+=n;rev+=rv;perDay.push([d,n,rv])}
  const cap=rooms.length*days,B=L.filter(b=>b.in<t&&f<b.out),paid=B.filter(b=>b.pay==='Paid').reduce((a,b)=>a+b.total,0);
  $('#out').innerHTML=`<div class="panel"><h3>${fmtD(f)} to ${fmtD(t)} (${days} nights)</h3><p>Room-nights sold <b>${sold}</b> of ${cap} | Occupancy <b>${cap?Math.round(sold/cap*100):0}%</b><br>Room revenue <b>${inr(rev)}</b> | Average rate ${inr(sold?Math.round(rev/sold):0)}<br>Bookings touching this period: ${B.length} | Collected on those: <b>${inr(paid)}</b></p></div><div class="panel"><h3>By room</h3>${rooms.map(r=>`<div>${esc(r.n)}: <b>${per[r.id]||0}</b> / ${days} nights<div class="bar"><i style="width:${Math.round((per[r.id]||0)/days*100)}%"></i></div></div>`).join('')}</div><div class="panel"><h3>By night</h3><div class="tblwrap"><table class="t"><tr><th>Night</th><th>Rooms</th><th>Revenue</th></tr>${perDay.map(x=>`<tr><td>${fmtD(x[0])}</td><td>${x[1]} / ${rooms.length}</td><td>${inr(x[2])}</td></tr>`).join('')}</table></div><p><button class="btn sm" id="csv">Download bookings CSV</button></p></div>`;
  $('#csv').onclick=()=>{const rows=[['Booking','Room','Check-in','Check-out','Nights','Guests','Guest','Phone','Total','Status','Payment','Mode']].concat(B.map(b=>[b.ref,b.rn,b.in,b.out,b.nights,b.guests,b.name,b.phone,b.total,b.status,b.pay,b.mode]));const csv=rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`stay-bookings-${f}-to-${t}.csv`;a.click()}};
 $('#go').onclick=show;show();
}
/* ---------- inbox ---------- */
function inboxV(v){
 const P=S.d.rq.slice().sort((a,b)=>a.at<b.at?1:-1),sts=['Received','In progress','Done','Closed'];
 v.innerHTML=`<div class="panel"><b>${P.length}</b> requests: ${P.filter(p=>p.status==='Received').length} new</div>`+(P.map(p=>`<div class="ord"><b>${esc(p.ref)}</b> <span class="tag">${esc(p.type)}</span> <span class="tag">${esc(p.status)}</span> <span class="muted">${new Date(p.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</span><br>${esc(p.name)} | ${esc(p.phone)}${p.booking?' | booking '+esc(p.booking):''}${p.rating?' | '+'★'.repeat(p.rating):''}<br>${esc(p.msg)}<div class="row2" style="margin-top:6px"><div style="flex:0"><select data-s="${esc(p.ref)}">${sts.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}</select></div><div><input data-r="${esc(p.ref)}" placeholder="Reply to guest" value="${esc(p.reply||'')}"></div><div style="flex:0"><button class="btn sm" data-sv="${esc(p.ref)}">Save</button></div></div></div>`).join('')||'<div class="panel">Nothing yet.</div>');
 v.querySelectorAll('[data-sv]').forEach(b=>b.onclick=async()=>{const ref=b.dataset.sv;await call('sy_rupd',{ref,status:v.querySelector(`[data-s="${ref}"]`).value,reply:v.querySelector(`[data-r="${ref}"]`).value});inboxV(v)});
}
/* ---------- settings ---------- */
function setV(v){
 const c=S.d.cfg;
 v.innerHTML=`<div class="panel"><h3>Property settings</h3><div class="row2"><div><label>Name</label><input id="n" value="${esc(c.name)}"></div><div><label>Phone (with 91)</label><input id="p" value="${esc(c.phone)}"></div><div><label>GST %</label><input id="g" type="number" value="${c.gst}"></div><div><label>Advance % to confirm</label><input id="ad" type="number" value="${c.advance}"></div></div><div class="row2"><div><label>Check-in from</label><input id="ci" type="time" value="${c.cin}"></div><div><label>Check-out by</label><input id="co" type="time" value="${c.cout}"></div><div><label>UPI ID</label><input id="u" value="${esc(c.upi)}" placeholder="name@bank"></div><div><label>UPI payee name</label><input id="un" value="${esc(c.upiName)}"></div></div><label>House rules</label><textarea id="ru" rows="3">${esc(c.rules)}</textarea><p><button class="btn" id="sv">Save</button> <span id="msg"></span></p></div><div class="panel"><h3>Clear demo data</h3><div class="grp">${[['bookings','Bookings'],['requests','Requests'],['blocks','Blocks'],['all','Everything']].map(([k,l])=>`<button class="btn sm red" data-c="${k}">Clear ${l}</button>`).join('')}</div></div>`;
 $('#sv').onclick=async()=>{const r=await call('sy_setcfg',{cfg:Object.assign({},c,{name:$('#n').value,phone:$('#p').value,gst:$('#g').value,advance:$('#ad').value,cin:$('#ci').value,cout:$('#co').value,upi:$('#u').value,upiName:$('#un').value,rules:$('#ru').value})});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':''};
 v.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{if(confirm('Clear '+b.dataset.c+'? This cannot be undone.')){await call('sy_clear',{what:b.dataset.c});setV(v)}});
}
