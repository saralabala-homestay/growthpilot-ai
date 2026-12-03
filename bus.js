const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const WANT_OWNER=new URLSearchParams(location.search).get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'transit',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const IST=()=>new Date(Date.now()+19800000);
const iso=d=>d.toISOString().slice(0,10);
const todayISO=()=>iso(IST());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const departed=(t,date)=>Date.parse(date+'T'+t.dep+':00+05:30')<=Date.now();
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const S={cfg:null,pay:{},taken:{},owner:false,tab:'book',otab:'dash',sel:null,bookings:[]};
const trip=id=>S.cfg.trips.find(t=>t.id===id);
const cities=()=>[...new Set(S.cfg.trips.filter(t=>t.on).flatMap(t=>[t.from,t.to]))].sort();
const dur=t=>{const [a,b]=t.dep.split(':').map(Number),[c,d]=t.arr.split(':').map(Number);let m=(c*60+d)-(a*60+b);if(m<=0)m+=1440;return Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':'')};
const seatIds=t=>{const L=t.layout==='sleeper'?['A','B','C']:['A','B','C','D'];const o=[];for(let r=1;r<=t.rows;r++)L.forEach(l=>o.push(r+l));return o};
const total=t=>seatIds(t).length;
const takenOf=(t,d)=>S.taken[t.id+'|'+d]||[];
const freeOf=(t,d)=>total(t)-takenOf(t,d).length;
async function avail(dates){const need=dates.filter(d=>!S.have||!S.have[d]);if(!need.length)return;const r=await api('bus_avail',{dates:need});if(r.ok){S.have=S.have||{};need.forEach(d=>S.have[d]=1);Object.keys(S.taken).forEach(k=>{if(need.includes(k.split('|')[1]))delete S.taken[k]});Object.assign(S.taken,r.taken)}}
function resetAvail(){S.have={};S.taken={}}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const [c,p]=await Promise.all([api('bus_cfg'),api('pub')]);if(!c.ok)throw 0;S.cfg=c.cfg;S.pay=(p.cfg)||{};$('#op').textContent=S.cfg.operator}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the booking server. Please try again in a minute.</div>';return}
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('bus_list');if(r.ok){S.owner=true;S.bookings=r.list}}
 if(WANT_OWNER&&!S.owner){return pinGate()}
 render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>🚌 Owner login</h2><p>Enter your owner PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('bus_list');if(r.ok){location.reload()}else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
function shell(inner,tabs,cur,setter){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>${inner}`}
function render(){
 const app=$('#app');
 $('#who').innerHTML=S.owner?'<span style="font-size:13px">Owner view (shared data) | <a href="bus.html" style="color:#fff">Customer view</a> | <a href="#" id="lo" style="color:#fff">Log out</a></span>':'<a class="btn sm" id="ol" href="bus.html?owner=1">Owner login</a>';
 const lo=$('#lo');if(lo)lo.onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_pin');location.href='bus.html'};
 if(S.owner){const tabs=[['dash','Dashboard'],['bk','Bookings'],['man','Passenger list'],['trips','Routes & fares'],['blk','Block seats'],['set','Settings']];app.innerHTML=shell('<div id="v"></div>',tabs,S.otab);app.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.otab=b.dataset.k;render()});ownerView($('#v'));return}
 const tabs=[['book','Book a seat'],['ask','Ask assistant'],['pnr','My ticket']];
 app.innerHTML=shell('<div id="v"></div>',tabs,S.tab);app.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;S.sel=null;render()});
 const v=$('#v');if(S.tab==='book')bookView(v);else if(S.tab==='ask')askView(v);else pnrView(v);
}
/* ---------- customer: search & seats ---------- */
function bookView(v){
 if(S.sel)return seatView(v);
 const cs=cities();const q=S.q||{from:'Kolkata',to:'Guwahati',date:addDays(todayISO(),1)};S.q=q;
 v.innerHTML=`<div class="panel"><div class="row"><div><label>From</label><select id="f">${cs.map(c=>`<option ${c===q.from?'selected':''}>${esc(c)}</option>`).join('')}</select></div><div><label>To</label><select id="t">${cs.map(c=>`<option ${c===q.to?'selected':''}>${esc(c)}</option>`).join('')}</select></div><div><label>Travel date</label><input id="d" type="date" min="${todayISO()}" max="${addDays(todayISO(),60)}" value="${q.date}"></div><div style="flex:0"><button class="btn" id="s">Search</button></div></div></div><div id="res"></div>`;
 const go=async()=>{S.q={from:$('#f').value,to:$('#t').value,date:$('#d').value};const r=$('#res');if(S.q.from===S.q.to)return r.innerHTML='<p class="warn">Pick two different cities.</p>';if(!S.q.date)return r.innerHTML='<p class="warn">Pick a date.</p>';r.innerHTML='<p>Searching...</p>';await avail([S.q.date]);const list=S.cfg.trips.filter(t=>t.on&&t.from===S.q.from&&t.to===S.q.to).sort((a,b)=>a.dep<b.dep?-1:1);r.innerHTML=list.length?`<h3>${esc(S.q.from)} to ${esc(S.q.to)}, ${fmtD(S.q.date)}</h3>`+list.map(t=>tripCard(t,S.q.date)).join(''):'<div class="panel">No buses on this route. Try another pair of cities.</div>';r.querySelectorAll('[data-sel]').forEach(b=>b.onclick=()=>{S.sel={t:b.dataset.sel,d:S.q.date,seats:[]};render()})};
 $('#s').onclick=go;go();
}
function tripCard(t,d){const f=freeOf(t,d),gone=departed(t,d);const cls=f===0?'full':f<=6?'few':'free';return `<div class="trip"><div><b class="t">${t.dep} → ${t.arr}${t.next?' (+1 day)':''}</b> <span class="muted">${dur(t)}</span><br>${esc(t.type)}<br><span class="muted">Boarding: ${esc(t.board.join(', '))}</span></div><div style="text-align:right"><b>${inr(t.fare)}</b><br><span class="${gone?'full':cls}">${gone?'Departed':f===0?'Sold out':f+' of '+total(t)+' seats free'}</span><br>${gone||f===0?'':`<button class="btn sm" data-sel="${t.id}">Select seats</button>`}</div></div>`}
function seatMap(t,d,sel,onClick,blocked){
 const L=t.layout==='sleeper'?['A','B','C']:['A','B','C','D'],aisleAfter=t.layout==='sleeper'?0:1,tk=takenOf(t,d);let h='<div class="seatmap">';
 for(let r=1;r<=t.rows;r++){h+=`<div class="srow"><span class="no">${r}</span>`;L.forEach((l,i)=>{const id=r+l,sold=tk.includes(id),on=sel.includes(id);h+=`<button class="seat ${sold?'sold':''} ${on?'sel':''}" data-seat="${id}" ${sold?'disabled':''}>${id}</button>`;if(i===aisleAfter)h+='<span class="aisle"></span>'});h+='</div>'}
 return h+'</div><div class="legend muted"><span style="background:#fff"></span>Free<span style="background:#adb5bd"></span>Booked<span style="background:#e8590c"></span>Your pick</div>'}
function seatView(v){
 const t=trip(S.sel.t),d=S.sel.d;
 v.innerHTML=`<div class="panel"><a href="#" id="back">← Back to buses</a><h3>${esc(t.from)} to ${esc(t.to)}, ${fmtD(d)}, ${t.dep}</h3><p class="muted">${esc(t.type)} | ${inr(t.fare)} per seat | up to 6 seats</p><div id="map"></div>
 <div id="pax"></div></div>`;
 $('#back').onclick=e=>{e.preventDefault();S.sel=null;render()};
 const draw=()=>{$('#map').innerHTML=seatMap(t,d,S.sel.seats);$('#map').querySelectorAll('.seat:not(.sold)').forEach(b=>b.onclick=()=>{const id=b.dataset.seat,i=S.sel.seats.indexOf(id);if(i>=0)S.sel.seats.splice(i,1);else if(S.sel.seats.length<6)S.sel.seats.push(id);else return;draw();paxForm(t,d)});paxForm(t,d)};
 draw();
}
function paxForm(t,d){
 const sel=S.sel.seats,box=$('#pax');if(!sel.length){box.innerHTML='<p class="muted">Tap seats to select them.</p>';return}
 const old=(S.sel.pax||[]);
 box.innerHTML=`<h4>Passengers</h4>${sel.map((s,i)=>`<div class="row" style="margin:6px 0"><div style="flex:0;min-width:46px"><label>Seat</label><b>${s}</b></div><div><label>Name</label><input data-n="${i}" value="${esc((old[i]||{}).n||'')}"></div><div style="min-width:70px;flex:.3"><label>Age</label><input data-a="${i}" type="number" min="1" max="99" value="${esc((old[i]||{}).a||'')}"></div><div style="min-width:90px;flex:.4"><label>Gender</label><select data-g="${i}"><option>M</option><option>F</option><option>O</option></select></div></div>`).join('')}
 <div class="row"><div><label>Mobile (10 digits)</label><input id="ph" type="tel" value="${esc(S.sel.ph||'')}"></div><div><label>Boarding point</label><select id="bp">${t.board.map(b=>`<option>${esc(b)}</option>`).join('')}</select></div><div><label>Drop point</label><select id="dp">${t.drop.map(b=>`<option>${esc(b)}</option>`).join('')}</select></div></div>
 <p><b>Total ${inr(t.fare*sel.length)}</b> for ${sel.length} seat${sel.length>1?'s':''}</p><button class="btn" id="book">Book seats</button> <span id="bm"></span>`;
 box.querySelectorAll('input,select').forEach(x=>x.onchange=()=>{S.sel.pax=sel.map((_,i)=>({n:box.querySelector(`[data-n="${i}"]`).value,a:box.querySelector(`[data-a="${i}"]`).value}));S.sel.ph=$('#ph').value});
 $('#book').onclick=async()=>{const pax=sel.map((_,i)=>({n:box.querySelector(`[data-n="${i}"]`).value.trim(),a:box.querySelector(`[data-a="${i}"]`).value,g:box.querySelector(`[data-g="${i}"]`).value}));const ph=$('#ph').value.replace(/\D/g,'').slice(-10),m=$('#bm');
  if(pax.some(p=>!p.n||!p.a))return m.innerHTML='<span class="warn">Enter name and age for every passenger.</span>';if(ph.length!==10)return m.innerHTML='<span class="warn">Enter a 10 digit mobile.</span>';
  $('#book').disabled=true;m.textContent='Booking...';const r=await api('bus_book',{trip:t.id,date:d,seats:sel,pax,phone:ph,board:$('#bp').value,drop:$('#dp').value});
  if(!r.ok){$('#book').disabled=false;if(r.code==='taken'){resetAvail();await avail([d]);S.sel.seats=[];m.innerHTML='<span class="warn">Someone just took one of those seats. Please pick again.</span>';seatView($('#v'));return}return m.innerHTML='<span class="warn">'+esc(r.error)+'</span>'}
  resetAvail();S.sel=null;S.tab='pnr';S.last={pnr:r.booking.pnr,phone:ph};S.ticket=r.booking;render()}
}
/* ---------- ticket / PNR ---------- */
function ticketHtml(b){
 const t=trip(b.trip)||{from:'?',to:'?',dep:'',arr:'',type:''};const st=b.st||b.status;
 const pay=b.pay_status==='Payment confirmed'?'<span class="ok">Payment confirmed</span>':b.pay_status==='Reference submitted'?'Payment reference submitted, owner will confirm':b.pay_status==='Not received'?'<span class="warn">Payment not received</span>':'Awaiting payment';
 let h=`<div class="ticket"><b style="font-size:18px">PNR ${esc(b.pnr)}</b> <span class="muted">${esc(S.cfg.operator)}</span><br>${esc(t.from)} to ${esc(t.to)}<br><b>${fmtD(b.date)}, departs ${t.dep}</b> | ${esc(t.type)}<br>Seats: <b>${esc(b.seats.join(', '))}</b><br>Boarding: ${esc(b.board||'-')} | Drop: ${esc(b.drop||'-')}<br>Passengers: ${b.pax.map(p=>esc(p.n)+' ('+esc(p.a)+')').join(', ')}<br>Amount: <b>${inr(b.amount)}</b><br>Status: <b>${esc(st)}</b> | ${pay}</div>`;
 if(st==='Booked'&&b.pay_status==='Awaiting payment'){const u=S.pay.upi;h+=u?`<div class="panel" style="border:2px solid var(--c)"><h4>Pay ${inr(b.amount)} by UPI</h4><p>Pay to <b>${esc(u)}</b> (${esc(S.pay.name||'')}). On a phone tap the button. On a computer pay from your phone.</p><a class="btn" href="upi://pay?pa=${encodeURIComponent(u)}&pn=${encodeURIComponent(S.pay.name||'Bus')}&am=${b.amount}&cu=INR&tn=${encodeURIComponent(b.pnr)}">Pay with UPI app</a><p><label>After paying, enter the UPI reference / UTR</label><input id="utr" placeholder="12 digit UTR"></p><button class="btn alt" id="paid">I have paid</button> <span id="pm"></span><div class="note">Seats are held for ${S.cfg.hold||60} minutes. The ticket is confirmed after the owner checks the payment.</div></div>`:`<div class="note">Seats are held for ${S.cfg.hold||60} minutes. The owner will share payment details on WhatsApp +91 63627 91270.</div>`}
 if(st==='Booked'&&!departed(t,b.date))h+='<p><button class="btn alt" id="cx">Cancel ticket</button> <span id="cm"></span></p>';
 return h}
function pnrView(v){
 const L=S.last||{};
 v.innerHTML=`<div class="panel"><div class="row"><div><label>PNR</label><input id="pn" value="${esc(L.pnr||'')}" placeholder="TP123456"></div><div><label>Mobile used for booking</label><input id="ph" value="${esc(L.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">Check</button></div></div></div><div id="tk"></div>`;
 const show=b=>{$('#tk').innerHTML=ticketHtml(b);const u=$('#paid');if(u)u.onclick=async()=>{const ref=$('#utr').value.trim();if(!/^[\w\-]{6,30}$/.test(ref))return $('#pm').innerHTML='<span class="warn">Enter the reference number from your UPI app.</span>';const r=await api('bus_payref',{pnr:b.pnr,phone:b.phone,ref});$('#pm').innerHTML=r.ok?'<span class="ok">Thank you. The owner will confirm your payment.</span>':'<span class="warn">'+esc(r.error)+'</span>';if(r.ok)setTimeout(check,1200)};const c=$('#cx');if(c)c.onclick=async()=>{if(!confirm('Cancel this ticket? Any refund is sent by the owner to your UPI.'))return;const r=await api('bus_cancel',{pnr:b.pnr,phone:b.phone});resetAvail();if(r.ok)check();else $('#cm').innerHTML='<span class="warn">'+esc(r.error)+'</span>'}};
 const check=async()=>{const pnr=$('#pn').value.trim().toUpperCase(),ph=$('#ph').value;S.last={pnr,phone:ph};const r=await api('bus_pnr',{pnr,phone:ph});$('#tk').innerHTML='';if(!r.ok)return $('#tk').innerHTML='<p class="warn">'+esc(r.error)+'</p>';show(r.booking)};
 $('#go').onclick=check;if(S.ticket){show(S.ticket);S.ticket=null}else if(L.pnr&&L.phone)check();
}
/* ---------- assistant ---------- */
const ALIAS={kolkata:'Kolkata',calcutta:'Kolkata',kol:'Kolkata',howrah:'Kolkata',guwahati:'Guwahati',gauhati:'Guwahati',ghy:'Guwahati',siliguri:'Siliguri',sil:'Siliguri',bhubaneswar:'Bhubaneswar',bhubaneshwar:'Bhubaneswar',bbsr:'Bhubaneswar',bbs:'Bhubaneswar'};
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const WD={sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
function findCities(q){const out=[];const re=new RegExp('\\b('+Object.keys(ALIAS).join('|')+')\\b','g');let m;while((m=re.exec(q)))out.push({c:ALIAS[m[1]],i:m.index});const known=S.cfg.trips.flatMap(t=>[t.from,t.to]);known.forEach(c=>{const i=q.indexOf(c.toLowerCase());if(i>=0&&!out.some(o=>o.c===c))out.push({c,i})});return out.sort((a,b)=>a.i-b.i)}
function parseDates(q){
 const today=todayISO(),found=[];const y=Number(today.slice(0,4));
 const mk=(d,m)=>{let s=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(s<today)s=`${y+1}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;return /^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s))&&Number(d)<=31?s:null};
 const mm=Object.keys(MON).join('|');let m;
 const r1=new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s*)?('+mm+')[a-z]*\\b','g');while((m=r1.exec(q))){const s=mk(m[1],MON[m[2]]);if(s)found.push({s,i:m.index})}
 const r2=new RegExp('\\b('+mm+')[a-z]*\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b','g');while((m=r2.exec(q))){const s=mk(m[2],MON[m[1]]);if(s&&!found.some(f=>f.s===s))found.push({s,i:m.index})}
 const r3=/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-]\d{2,4})?\b/g;while((m=r3.exec(q))){const s=mk(m[1],m[2]);if(s&&!found.some(f=>f.s===s))found.push({s,i:m.index})}
 const r4=/\b(\d{4})-(\d{2})-(\d{2})\b/g;while((m=r4.exec(q)))found.push({s:m[0],i:m.index});
 if(/day after tomorrow|parso/.test(q))found.push({s:addDays(today,2),i:q.search(/day after|parso/)});else if(/\btomorrow|\btmrw|\btomo\b/.test(q))found.push({s:addDays(today,1),i:q.search(/tomorrow|tmrw|tomo/)});
 if(/\btoday|\btonight/.test(q))found.push({s:today,i:q.search(/today|tonight/)});
 const wd=new RegExp('\\b(?:(next|this|on)\\s+)?('+Object.keys(WD).join('|')+')[a-z]*\\b','g');while((m=wd.exec(q))){if(/^(mon|sat|sun)$/.test(m[2])&&!m[1]&&!/(monday|saturday|sunday)/.test(m[0]))continue;const cur=new Date(today+'T00:00:00Z').getUTCDay();let add=(WD[m[2]]-cur+7)%7;if(add===0&&m[1]==='next')add=7;found.push({s:addDays(today,add),i:m.index})}
 found.sort((a,b)=>a.i-b.i);let ds=[...new Set(found.map(f=>f.s))];
 if(ds.length===2&&/\b(to|till|until|through|-)\b/.test(q.slice(found[0].i,found[1].i+20))&&!/ to (kolkata|guwahati|siliguri|bhubaneswar)/.test(q.slice(found[0].i,found[1].i))){const a=ds[0],b=ds[1];if(b>a&&b<=addDays(a,6)){ds=[];for(let x=a;x<=b;x=addDays(x,1))ds.push(x)}}
 return ds.slice(0,7)}
const chip=(t)=>`<button data-q="${esc(t)}">${esc(t)}</button>`;
async function answer(raw){
 const q=raw.toLowerCase().replace(/[?!,]/g,' ').replace(/\s+/g,' ').trim();
 const pn=raw.match(/\bTP\d{6}\b/i),phm=raw.replace(/\bTP\d{6}\b/i,'').match(/\b\d{10}\b/);
 if(pn){if(!phm)return 'To protect your booking I need the mobile number too. Send it like: '+pn[0].toUpperCase()+' 98xxxxxxxx, or use the My ticket tab.';const r=await api('bus_pnr',{pnr:pn[0].toUpperCase(),phone:phm[0]});if(!r.ok)return 'I could not find that PNR with that mobile number. Please check both.';const b=r.booking,t=trip(b.trip)||{};return `PNR ${b.pnr}: ${t.from} to ${t.to} on ${fmtD(b.date)}, departs ${t.dep}. Seats ${b.seats.join(', ')}. Status: ${b.st}. Payment: ${b.pay_status||'-'}. Amount ${inr(b.amount)}.`}
 if(/^(hi|hello|hey|namaste|help)\b/.test(q)&&q.split(' ').length<4)return 'Hello! Ask me things like:\n"seats free Kolkata to Guwahati on 12 Dec?"\n"cheapest bus to Siliguri tomorrow"\n"boarding points for Kolkata Guwahati"\nor send your PNR with your mobile number to check a ticket.';
 if(/cancel|refund/.test(q))return 'You can cancel a ticket before the bus leaves, from the My ticket tab (PNR + mobile). Seats become free at once. If you had paid, the owner sends the refund to your UPI after checking. Unpaid bookings are released automatically after '+(S.cfg.hold||60)+' minutes.';
 if(/luggage|baggage|bag\b/.test(q))return 'Each passenger can carry one bag up to 15 kg in the luggage hold plus one small cabin bag. Extra luggage is charged by the driver (sample policy).';
 if(/pay|upi|gpay|phonepe|paytm/.test(q)&&!/seat|bus/.test(q))return S.pay.upi?'You pay by UPI to '+S.pay.upi+' after booking. Enter the UTR number in your ticket and the owner confirms it. Seats stay held for '+(S.cfg.hold||60)+' minutes.':'After booking, the owner shares UPI payment details on WhatsApp. Seats stay held for '+(S.cfg.hold||60)+' minutes.';
 if(/contact|phone number|call|whatsapp|owner/.test(q)&&!/seat/.test(q))return 'Phone and WhatsApp: +91 63627 91270. Email: rakeshdxyz@gmail.com.';
 const cs=findCities(q);let from=null,to=null;
 if(cs.length>=2){const ti=q.search(/\bto\b/);const a=cs[0],b=cs[1];if(/\bfrom\b/.test(q)||ti<0||ti>a.i){from=a.c;to=b.c}else{from=a.c;to=b.c}if(/\b(se|from)\s+\w+\s+(to)\b/.test(q)){}}
 else if(cs.length===1){if(/\bto\s+(\w+)/.test(q)&&q.indexOf('to '+q.slice(cs[0].i,cs[0].i+4))>=0)to=cs[0].c;else if(/\bfrom\b/.test(q))from=cs[0].c;else to=cs[0].c}
 let dates=parseDates(q);
 const wantBoard=/boarding|pickup|pick up|drop|stop|point/.test(q),wantFare=/fare|price|cost|rate|how much|charges|cheap/.test(q),wantTime=/time|timing|schedule|depart|leave|arriv|when/.test(q),wantSeat=/seat|avail|free|vacan|berth|empty|left|book|ticket|space|sleeper|window/.test(q)||dates.length>0;
 let list=S.cfg.trips.filter(t=>t.on&&(!from||t.from===from)&&(!to||t.to===to));
 if(!from&&!to)return 'Tell me the route and date, for example "seats free Kolkata to Guwahati on 12 Dec". Cities I serve: '+cities().join(', ')+'.';
 if(!list.length){const rts=[...new Set(S.cfg.trips.filter(t=>t.on).map(t=>t.from+' to '+t.to))];return 'I do not have a bus on that route. Routes I run: '+rts.join('; ')+'.'}
 if(wantBoard&&!wantSeat){return list.map(t=>`${t.from} to ${t.to} (${t.dep}): boarding at ${t.board.join(', ')}. Drop at ${t.drop.join(', ')}.`).join('\n')}
 if((wantFare||wantTime)&&!dates.length&&!wantSeat){return list.map(t=>`${t.from} to ${t.to}: departs ${t.dep}, arrives ${t.arr}${t.next?' next day':''} (${dur(t)}), ${t.type}, fare ${inr(t.fare)}.`).join('\n')+'\nAdd a date to see free seats.'}
 const cheapest=/cheap|lowest|least/.test(q),early=/earliest|first/.test(q),late=/latest|last/.test(q);
 if(!dates.length){dates=[todayISO(),addDays(todayISO(),1),addDays(todayISO(),2)]}
 await avail(dates);let out=[];
 for(const d of dates){let ts=list.filter(t=>!departed(t,d)).sort((a,b)=>a.dep<b.dep?-1:1);
  if(cheapest)ts=[ts.slice().sort((a,b)=>a.fare-b.fare)[0]].filter(Boolean);if(early)ts=ts.slice(0,1);if(late)ts=ts.slice(-1);
  if(!ts.length){out.push(`${fmtD(d)}: no bus left to run that day on this route.`);continue}
  out.push(`${fmtD(d)}:\n`+ts.map(t=>{const f=freeOf(t,d),tk=takenOf(t,d),fr=seatIds(t).filter(s=>!tk.includes(s));let line=`• ${t.from}→${t.to} ${t.dep}, ${t.type}, ${inr(t.fare)}: `+(f===0?'SOLD OUT':f+' seats free');if(f>0&&f<=12&&ts.length<=2)line+=' ('+fr.join(', ')+')';if(f>0&&f<=3)line+=' - almost full';return line+(f>0?` [[book:${t.id}:${d}]]`:'')}).join('\n'))}
 return out.join('\n\n');
}
function askView(v){
 S.chat=S.chat||[{u:0,t:'Hi! I read the live seat data. Ask about seats, fares, timings or boarding points on any date. I am a rule-based assistant, not a live AI.'}];
 const draw=()=>{const c=$('#chat');c.innerHTML=S.chat.map(m=>`<div class="m ${m.u?'u':''}">${fmtMsg(m.t,m.u)}</div>`).join('');c.scrollTop=c.scrollHeight;c.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{const [id,d]=b.dataset.book.split(':');S.tab='book';S.sel={t:id,d,seats:[]};S.q=Object.assign({},S.q,{date:d});render()})};
 v.innerHTML=`<div class="panel"><div class="chat" id="chat"></div><div class="row" style="margin-top:8px"><div><input id="qi" placeholder="Seats free Kolkata to Guwahati on 12 Dec?"></div><div style="flex:0"><button class="btn" id="send">Ask</button></div></div><div class="chips" id="chips">${['Seats Kolkata to Guwahati tomorrow','Cheapest bus Kolkata to Siliguri tomorrow','Boarding points Kolkata Guwahati','Seats Kolkata to Bhubaneswar this friday'].map(chip).join('')}</div></div>`;
 const send=async t=>{t=(t||$('#qi').value).trim();if(!t)return;$('#qi').value='';S.chat.push({u:1,t});draw();let a;try{a=await answer(t)}catch(e){a='Sorry, I could not read the data just now. Please try again.'}S.chat.push({u:0,t:a});draw()};
 $('#send').onclick=()=>send();$('#qi').onkeydown=e=>{if(e.key==='Enter')send()};$('#chips').querySelectorAll('button').forEach(b=>b.onclick=()=>send(b.dataset.q));draw();
}
function fmtMsg(t,u){let h=esc(t);if(!u)h=h.replace(/\[\[book:(\w+):([\d-]+)\]\]/g,(m,id,d)=>` <button class="btn sm" data-book="${id}:${d}">Select seats</button>`);return h}
/* ---------- owner ---------- */
async function reloadOwner(){const r=await api('bus_list');if(r.ok){S.bookings=r.list;S.cfg=r.cfg}resetAvail()}
function ownerView(v){
 const O={dash:ownDash,bk:ownBookings,man:ownManifest,trips:ownTrips,blk:ownBlock,set:ownSettings};O[S.otab](v)}
const live=b=>(b.st||b.status)!=='Cancelled'&&(b.st||b.status)!=='Expired';
function ownDash(v){
 const d=S.od||addDays(todayISO(),0);S.od=d;
 v.innerHTML=`<div class="panel"><div class="row"><div><label>Date</label><input type="date" id="od" value="${d}"></div><div style="flex:0"><button class="btn alt" id="rf">Refresh</button></div></div></div><div id="dd"></div>`;
 const draw=()=>{const dd=S.od;const ts=S.cfg.trips.filter(t=>t.on);const bs=S.bookings.filter(b=>b.date===dd&&live(b));let paid=0,pend=0;
  const rows=ts.map(t=>{const mine=bs.filter(b=>b.trip===t.id),seats=mine.reduce((a,b)=>a+b.seats.length,0),pc=mine.filter(b=>b.pay_status==='Payment confirmed').reduce((a,b)=>a+b.amount,0),pp=mine.filter(b=>b.status==='Booked'&&b.pay_status!=='Payment confirmed').reduce((a,b)=>a+b.amount,0);paid+=pc;pend+=pp;const pct=Math.round(seats*100/total(t));return `<tr><td>${t.dep} ${esc(t.from)} → ${esc(t.to)}<br><span class="muted">${esc(t.type)}</span></td><td style="width:35%"><div class="bar"><i style="width:${pct}%"></i></div>${seats} / ${total(t)} seats (${pct}%)</td><td>${inr(pc)}</td><td>${inr(pp)}</td></tr>`}).join('');
  $('#dd').innerHTML=`<div class="panel"><h3>${fmtD(dd)}</h3><p>Confirmed money: <b>${inr(paid)}</b> | Waiting for payment check: <b>${inr(pend)}</b> | Bookings: ${bs.length}</p><table class="t"><tr><th>Bus</th><th>Occupancy</th><th>Paid</th><th>Pending</th></tr>${rows}</table></div>`};
 $('#od').onchange=()=>{S.od=$('#od').value;draw()};$('#rf').onclick=async()=>{await reloadOwner();draw()};draw();
}
function ownBookings(v){
 const f=S.bf||'all';
 v.innerHTML=`<div class="panel"><div class="row"><div><label>Show</label><select id="bf">${[['all','All'],['pay','Needs payment check'],['today','Travel today'],['Cancelled','Cancelled'],['Blocked','Blocked seats']].map(([k,l])=>`<option value="${k}" ${k===f?'selected':''}>${l}</option>`).join('')}</select></div><div style="flex:0"><button class="btn alt" id="rf">Refresh</button></div></div></div><div class="panel" style="overflow:auto"><div id="bl"></div></div>`;
 const draw=()=>{let l=S.bookings;const f=$('#bf').value;S.bf=f;if(f==='pay')l=l.filter(b=>b.status==='Booked'&&b.st==='Booked'&&b.pay_status==='Reference submitted');else if(f==='today')l=l.filter(b=>b.date===todayISO());else if(f==='Cancelled')l=l.filter(b=>(b.st||b.status)==='Cancelled'||b.st==='Expired');else if(f==='Blocked')l=l.filter(b=>b.status==='Blocked');
  $('#bl').innerHTML=l.length?`<table class="t"><tr><th>PNR</th><th>Passenger</th><th>Bus</th><th>Seats</th><th>Amount</th><th>Status</th><th></th></tr>${l.map(b=>{const t=trip(b.trip)||{};return `<tr><td>${esc(b.pnr)}</td><td>${esc((b.pax[0]||{}).n||'')} ${b.pax.length>1?'+'+(b.pax.length-1):''}<br><span class="muted">${esc(b.phone)}</span></td><td>${fmtD(b.date)}<br><span class="muted">${esc(t.from)}→${esc(t.to)} ${t.dep}</span></td><td>${esc(b.seats.join(', '))}</td><td>${inr(b.amount)}</td><td>${esc(b.st||b.status)}<br><span class="muted">${esc(b.pay_status||'')}${b.pay_ref?' | UTR '+esc(b.pay_ref):''}</span></td><td>${b.status==='Blocked'?`<button class="btn sm alt" data-un="${b.pnr}">Unblock</button>`:(b.st==='Booked'?`<button class="btn sm" data-pc="${b.pnr}">Payment received</button> <button class="btn sm alt" data-pn="${b.pnr}">Not received</button> <button class="btn sm alt" data-cx="${b.pnr}">Cancel</button>`:'')}</td></tr>`}).join('')}</table>`:'<p class="muted">Nothing here.</p>';
  const act=(sel,fn)=>$('#bl').querySelectorAll(sel).forEach(b=>b.onclick=async()=>{await fn(b);await reloadOwner();draw()});
  act('[data-pc]',b=>api('bus_setpay',{pnr:b.dataset.pc,pay_status:'Payment confirmed'}));act('[data-pn]',b=>api('bus_setpay',{pnr:b.dataset.pn,pay_status:'Not received'}));act('[data-cx]',b=>confirm('Cancel this booking?')?api('bus_ocancel',{pnr:b.dataset.cx}):0);act('[data-un]',b=>api('bus_unblock',{pnr:b.dataset.un}))};
 $('#bf').onchange=draw;$('#rf').onclick=async()=>{await reloadOwner();draw()};draw();
}
function ownManifest(v){
 const ts=S.cfg.trips;S.mt=S.mt||ts[0].id;S.md=S.md||todayISO();
 v.innerHTML=`<div class="panel"><div class="row noprint"><div><label>Bus</label><select id="mt">${ts.map(t=>`<option value="${t.id}" ${t.id===S.mt?'selected':''}>${t.dep} ${esc(t.from)} → ${esc(t.to)}</option>`).join('')}</select></div><div><label>Date</label><input type="date" id="md" value="${S.md}"></div><div style="flex:0"><button class="btn" id="pr">Print</button></div><div style="flex:0"><button class="btn alt" id="csv">CSV</button></div></div><div id="mm"></div></div>`;
 let rows=[];const draw=()=>{S.mt=$('#mt').value;S.md=$('#md').value;const t=trip(S.mt);rows=[];S.bookings.filter(b=>b.trip===S.mt&&b.date===S.md&&b.status==='Booked'&&b.st==='Booked').forEach(b=>b.seats.forEach((s,i)=>rows.push({seat:s,name:(b.pax[i]||{}).n,age:(b.pax[i]||{}).a,g:(b.pax[i]||{}).g,phone:b.phone,board:b.board,pay:b.pay_status,pnr:b.pnr})));rows.sort((a,b)=>parseInt(a.seat)-parseInt(b.seat)||(a.seat>b.seat?1:-1));
  $('#mm').innerHTML=`<h3>Passenger list: ${esc(t.from)} → ${esc(t.to)}, ${fmtD(S.md)}, ${t.dep}</h3><table class="t"><tr><th>Seat</th><th>Name</th><th>Age/Sex</th><th>Mobile</th><th>Boarding</th><th>Payment</th><th>PNR</th></tr>${rows.map(r=>`<tr><td>${r.seat}</td><td>${esc(r.name)}</td><td>${esc(r.age)}/${esc(r.g)}</td><td>${esc(r.phone)}</td><td>${esc(r.board)}</td><td>${esc(r.pay)}</td><td>${r.pnr}</td></tr>`).join('')||'<tr><td colspan="7" class="muted">No passengers yet.</td></tr>'}</table>`};
 $('#mt').onchange=draw;$('#md').onchange=draw;$('#pr').onclick=()=>window.print();$('#csv').onclick=()=>{const c='Seat,Name,Age,Sex,Mobile,Boarding,Payment,PNR\n'+rows.map(r=>[r.seat,r.name,r.age,r.g,r.phone,r.board,r.pay,r.pnr].map(x=>'"'+String(x||'').replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:'text/csv'}));a.download='passengers-'+S.mt+'-'+S.md+'.csv';a.click()};draw();
}
function ownTrips(v){
 const ts=JSON.parse(JSON.stringify(S.cfg.trips));
 v.innerHTML=`<div class="panel" style="overflow:auto"><h3>Routes, timings and fares</h3><p class="muted">Times are 24h HH:MM. "+1 day" means it arrives next day. Boarding/drop points: comma separated.</p><table class="t" id="tt"></table><p><button class="btn alt" id="add">Add a bus</button> <button class="btn" id="save">Save changes</button> <span id="sm"></span></p></div>`;
 const draw=()=>{$('#tt').innerHTML='<tr><th>On</th><th>From</th><th>To</th><th>Dep</th><th>Arr</th><th>+1</th><th>Type</th><th>Layout</th><th>Rows</th><th>Fare</th><th>Boarding</th><th>Drop</th><th></th></tr>'+ts.map((t,i)=>`<tr><td><input type="checkbox" data-i="${i}" data-f="on" ${t.on?'checked':''}></td><td><input data-i="${i}" data-f="from" value="${esc(t.from)}"></td><td><input data-i="${i}" data-f="to" value="${esc(t.to)}"></td><td><input data-i="${i}" data-f="dep" value="${t.dep}" size="5"></td><td><input data-i="${i}" data-f="arr" value="${t.arr}" size="5"></td><td><input type="checkbox" data-i="${i}" data-f="next" ${t.next?'checked':''}></td><td><input data-i="${i}" data-f="type" value="${esc(t.type)}"></td><td><select data-i="${i}" data-f="layout"><option ${t.layout==='seater'?'selected':''}>seater</option><option ${t.layout==='sleeper'?'selected':''}>sleeper</option></select></td><td><input type="number" data-i="${i}" data-f="rows" value="${t.rows}" style="width:60px"></td><td><input type="number" data-i="${i}" data-f="fare" value="${t.fare}" style="width:80px"></td><td><input data-i="${i}" data-f="board" value="${esc(t.board.join(', '))}"></td><td><input data-i="${i}" data-f="drop" value="${esc(t.drop.join(', '))}"></td><td><button class="btn sm alt" data-del="${i}">✕</button></td></tr>`).join('');
  $('#tt').querySelectorAll('[data-f]').forEach(x=>x.onchange=()=>{const t=ts[x.dataset.i],f=x.dataset.f;t[f]=(f==='on'||f==='next')?x.checked:(f==='board'||f==='drop')?x.value.split(',').map(s=>s.trim()).filter(Boolean):(f==='rows'||f==='fare')?Number(x.value):x.value});
  $('#tt').querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('Remove this bus from the list? Existing bookings stay in Bookings.')){ts.splice(b.dataset.del,1);draw()}})};
 $('#add').onclick=()=>{const l=ts[ts.length-1]||{};const n=Math.max(0,...ts.map(t=>Number(t.id.replace(/\D/g,''))))+1;ts.push(Object.assign({},l,{id:'T'+n,board:(l.board||[]).slice(),drop:(l.drop||[]).slice()}));draw()};
 $('#save').onclick=async()=>{const r=await api('bus_setcfg',{value:{operator:S.cfg.operator,hold:S.cfg.hold,trips:ts}});$('#sm').innerHTML=r.ok?'<span class="ok">Saved.</span>':'<span class="warn">'+esc(r.error)+'</span>';if(r.ok)await reloadOwner()};draw();
}
function ownBlock(v){
 const ts=S.cfg.trips;S.bt=S.bt||ts[0].id;S.bd=S.bd||todayISO();S.bs=[];
 v.innerHTML=`<div class="panel"><h3>Block seats</h3><p class="muted">Hold seats for walk-ins, staff or a broken seat. Blocked seats cannot be sold.</p><div class="row"><div><label>Bus</label><select id="bt">${ts.map(t=>`<option value="${t.id}" ${t.id===S.bt?'selected':''}>${t.dep} ${esc(t.from)} → ${esc(t.to)}</option>`).join('')}</select></div><div><label>Date</label><input type="date" id="bd" value="${S.bd}"></div></div><div id="bm2" style="margin-top:10px"></div><p><button class="btn" id="bb">Block selected seats</button> <span id="bmsg"></span></p></div>`;
 const draw=async()=>{S.bt=$('#bt').value;S.bd=$('#bd').value;await avail([S.bd]);const t=trip(S.bt);$('#bm2').innerHTML=seatMap(t,S.bd,S.bs);$('#bm2').querySelectorAll('.seat:not(.sold)').forEach(b=>b.onclick=()=>{const i=S.bs.indexOf(b.dataset.seat);if(i>=0)S.bs.splice(i,1);else S.bs.push(b.dataset.seat);b.classList.toggle('sel')})};
 $('#bt').onchange=()=>{S.bs=[];draw()};$('#bd').onchange=()=>{S.bs=[];draw()};
 $('#bb').onclick=async()=>{if(!S.bs.length)return $('#bmsg').textContent='Tap seats first.';const r=await api('bus_block',{trip:S.bt,date:S.bd,seats:S.bs});$('#bmsg').innerHTML=r.ok?'<span class="ok">Blocked.</span>':'<span class="warn">'+esc(r.error)+'</span>';S.bs=[];await reloadOwner();draw()};draw();
}
async function ownSettings(v){
 const p=S.pay||{};
 v.innerHTML=`<div class="panel"><h3>Payment and contact</h3><div class="row"><div><label>UPI ID</label><input id="u" value="${esc(p.upi||'')}" placeholder="name@bank"></div><div><label>Payee name</label><input id="n" value="${esc(p.name||'')}"></div><div><label>WhatsApp number</label><input id="w" value="${esc(p.wa||'916362791270')}"></div></div><p><button class="btn" id="sv">Save</button> <span id="m1"></span></p></div>
 <div class="panel"><h3>Seat hold time</h3><div class="row"><div><label>Minutes to hold unpaid seats</label><input id="h" type="number" value="${S.cfg.hold||60}"></div><div><label>Operator name</label><input id="on" value="${esc(S.cfg.operator)}"></div></div><p><button class="btn" id="sh">Save</button> <span id="m2"></span></p></div>
 <div class="panel"><h3>Demo data</h3><p class="muted">Removes every booking and block. Use before showing the app to a customer.</p><button class="btn alt" id="clr">Clear all bookings</button></div>`;
 $('#sv').onclick=async()=>{const r=await api('setcfg',{value:{wa:$('#w').value,upi:$('#u').value,name:$('#n').value}});$('#m1').innerHTML=r.ok?'<span class="ok">Saved.</span>':'<span class="warn">'+esc(r.error)+'</span>';if(r.ok)S.pay={wa:$('#w').value,upi:$('#u').value,name:$('#n').value}};
 $('#sh').onclick=async()=>{const r=await api('bus_setcfg',{value:{operator:$('#on').value,hold:Number($('#h').value),trips:S.cfg.trips}});$('#m2').innerHTML=r.ok?'<span class="ok">Saved.</span>':'<span class="warn">'+esc(r.error)+'</span>';if(r.ok)await reloadOwner()};
 $('#clr').onclick=async()=>{if(!confirm('Delete ALL bookings?'))return;await api('bus_clear');await reloadOwner();$('#clr').textContent='Cleared'};
}
init();
