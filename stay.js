const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const QS=new URLSearchParams(location.search);
const WANT_OWNER=QS.get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'stay',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const IST=()=>new Date(Date.now()+19800000);
const iso=d=>d.toISOString().slice(0,10);
const todayISO=()=>iso(IST());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const nightsBetween=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const S={b:null,tab:'book',q:null,sel:null,owner:false,d:null,otab:'today',chat:[],res:null};
const saved=()=>{try{return JSON.parse(localStorage.getItem('gp_sb')||'null')}catch(e){return null}};
function printHTML(h){const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}w.document.write('<html><head><title>Print</title><style>body{font-family:system-ui,sans-serif;font-size:14px;max-width:520px;margin:12px auto}hr{border:0;border-top:1px dashed #000}table{width:100%}td:last-child{text-align:right}</style></head><body>'+h+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function tabsHTML(tabs,cur){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>`}
function slip(r,cfg){return `<h2>${esc(cfg.name)}</h2><b>Booking ${esc(r.ref)}</b><hr><table><tr><td>Guest</td><td>${esc(r.name)} ${esc(r.phone)}</td></tr><tr><td>Room</td><td>${esc(r.rn)}</td></tr><tr><td>Check-in</td><td>${fmtD(r.in)} from ${esc(cfg.cin)}</td></tr><tr><td>Check-out</td><td>${fmtD(r.out)} by ${esc(cfg.cout)}</td></tr><tr><td>Nights / guests</td><td>${r.nights} / ${r.guests}</td></tr><tr><td><b>Total</b></td><td><b>${inr(r.total)}</b></td></tr><tr><td>Payment</td><td>${esc(r.pay)}${r.mode?' ('+esc(r.mode)+')':''}</td></tr></table><hr><small>${esc(cfg.rules||'')}</small><br><small>${esc(cfg.phone)}</small>`}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const r=await api('sy_boot');if(!r.ok)throw 0;S.b=r;$('#rn').textContent=r.cfg.name}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the server. Please try again in a minute.</div>';return}
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('sy_dump');if(r.ok){S.owner=true;S.d=r}}
 if(WANT_OWNER&&!S.owner)return pinGate();
 if(S.owner){await loadScript('stayo.js?v=1');return ownerInit()}
 render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>Owner login</h2><p>Enter your owner PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('sy_dump');if(r.ok)location.reload();else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
function render(){
 $('#who').innerHTML='<a class="btn sm" href="stay.html?owner=1">Owner login</a>';
 const tabs=[['book','Book a room'],['track','My booking'],['ask','Ask assistant'],['req','Food / housekeeping / feedback']];
 $('#app').innerHTML=tabsHTML(tabs,S.tab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;S.sel=null;render()});
 ({book:bookView,track:trackView,ask:askView,req:reqView})[S.tab]($('#v'));
}
/* ---------- book ---------- */
function bookView(v){
 if(S.sel)return formView(v);
 const T=todayISO(),q=S.q||(S.q={in:addDays(T,1),out:addDays(T,3),g:2});
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Check-in</label><input id="a" type="date" min="${T}" value="${q.in}"></div><div><label>Check-out</label><input id="b" type="date" min="${addDays(T,1)}" value="${q.out}"></div><div><label>Guests</label><select id="g">${[1,2,3,4,5,6].map(n=>`<option ${n===q.g?'selected':''}>${n}</option>`).join('')}</select></div><div style="flex:0"><button class="btn" id="s">Search</button></div></div><p class="muted" id="nn"></p></div><div id="res"></div><div class="panel"><h3>Availability, next 14 days</h3><p class="muted">Tap a day to start your stay there. Green = many rooms, yellow = few, red = full.</p><div class="cal" id="cal">Loading...</div></div>`;
 const go=async()=>{q.in=$('#a').value;q.out=$('#b').value;q.g=+$('#g').value;const r=$('#res');if(!q.in||!q.out||q.out<=q.in){r.innerHTML='<p class="warn">Check-out must be after check-in.</p>';return}$('#nn').textContent=nightsBetween(q.in,q.out)+' night(s)';r.innerHTML='<p>Searching...</p>';const x=await api('sy_avail',{in:q.in,out:q.out,guests:q.g});if(!x.ok){r.innerHTML=`<p class="warn">${esc(x.error)}</p>`;return}S.res=x.rooms;const ok=x.rooms.filter(m=>m.ok).length;r.innerHTML=`<h3>${ok?ok+' room'+(ok>1?'s':'')+' available':'No room available for these dates'}, ${fmtD(q.in)} to ${fmtD(q.out)}</h3>`+x.rooms.sort((a,b)=>(b.ok-a.ok)||a.rate-b.rate).map(m=>`<div class="room" style="${m.ok?'':'opacity:.6'}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b>${esc(m.n)}</b> <span class="muted">${esc(m.type)} | up to ${m.cap} guests</span><br>${m.am.map(a=>`<span class="am">${esc(a)}</span>`).join('')}</div><div style="text-align:right"><b>${inr(m.rate)}</b> <span class="muted">/ night</span><br>${m.ok?`<span class="muted">${m.nights} night(s): <b>${inr(m.total)}</b></span><br><button class="btn sm" data-r="${m.id}">Book this room</button>`:`<span class="full">${!m.free?'Booked for these dates':'Too small for '+q.g+' guests'}</span>`}</div></div></div>`).join('');
  r.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{S.sel=S.res.find(m=>m.id===b.dataset.r);render()})};
 $('#s').onclick=go;$('#a').onchange=()=>{if($('#b').value<=$('#a').value)$('#b').value=addDays($('#a').value,1)};go();
 api('sy_cal',{from:T,days:14}).then(c=>{if(!c.ok||!$('#cal'))return;$('#cal').innerHTML=c.cal.map(x=>`<div class="cd ${x.free===0?'f0':x.free<=2?'f1':'ok'}" data-d="${x.d}">${fmtD(x.d).split(' ')[0]}<b>${x.d.slice(8)}</b>${x.free===0?'Full':x.free+' free'}</div>`).join('');$('#cal').querySelectorAll('.cd').forEach(c=>c.onclick=()=>{$('#a').value=c.dataset.d;$('#b').value=addDays(c.dataset.d,2);go();window.scrollTo(0,0)})})
}
function formView(v){
 const m=S.sel,q=S.q,cfg=S.b.cfg,sv=saved()||{};const adv=Math.round(m.total*(cfg.advance||0)/100);
 v.innerHTML=`<div class="panel"><a href="#" id="back">← Back to rooms</a><h3>${esc(m.n)}</h3><p>${fmtD(q.in)} to ${fmtD(q.out)} | ${m.nights} night(s) | ${q.g} guest(s)<br>Check-in from ${esc(cfg.cin)}, check-out by ${esc(cfg.cout)}<br><b>Total ${inr(m.total)}</b>${cfg.gst?' + GST '+cfg.gst+'%':''}${adv?`<br><span class="muted">Advance to confirm: ${inr(adv)} (${cfg.advance}%), balance at check-in</span>`:''}</p>
 <div class="row2"><div><label>Guest name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><label>Note (optional)</label><input id="nt" placeholder="Late arrival, extra bed, diet..."><p class="muted">${esc(cfg.rules||'')}</p><p><button class="btn" id="go">Confirm booking</button> <span id="msg" class="warn"></span></p></div>`;
 $('#back').onclick=e=>{e.preventDefault();S.sel=null;render()};
 $('#go').onclick=async()=>{$('#go').disabled=true;const r=await api('sy_book',{room:m.id,in:q.in,out:q.out,guests:q.g,name:$('#nm').value,phone:$('#ph').value,note:$('#nt').value});if(!r.ok){$('#msg').textContent=r.error;$('#go').disabled=false;return}localStorage.setItem('gp_sb',JSON.stringify({ref:r.rec.ref,phone:r.rec.phone,name:r.rec.name}));S.sel=null;S.tab='track';S.just=r.rec.ref;render()};
}
/* ---------- track ---------- */
function trackView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Booking number</label><input id="rf" placeholder="SB123456" value="${esc(sv.ref||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">Check</button></div></div></div><div id="res"></div>`;
 const go=async()=>{const res=$('#res');res.innerHTML='<p>Checking...</p>';const r=await api('sy_track',{ref:$('#rf').value.trim().toUpperCase(),phone:$('#ph').value});if(!r.ok){res.innerHTML=`<div class="panel warn">${esc(r.error)}</div>`;return}localStorage.setItem('gp_sb',JSON.stringify({ref:r.rec.ref,phone:$('#ph').value,name:r.rec.name}));res.innerHTML=card(r.rec);wire(r.rec)};
 const card=r=>{const st=['Booked','Checked in','Checked out'],i=st.indexOf(r.status),cfg=S.b.cfg;return `<div class="panel"><h3>Booking ${esc(r.ref)} ${S.just===r.ref?'<span class="ok">confirmed ✔</span>':''}</h3>${r.status==='Cancelled'?'<p class="warn"><b>This booking is cancelled.</b></p>':`<div class="stepper">${st.map((s,k)=>`<div class="${k<i?'done':k===i?'on':''}">${s==='Booked'?'Booked':s}</div>`).join('')}</div>`}<p><b>${esc(r.rn)}</b><br>${fmtD(r.in)} to ${fmtD(r.out)} (${r.nights} night${r.nights>1?'s':''}), ${r.guests} guest(s)<br>Check-in from ${esc(cfg.cin)}, check-out by ${esc(cfg.cout)}<br>Total <b>${inr(r.total)}</b> | Payment: <b class="${r.pay==='Paid'?'ok':''}">${esc(r.pay)}${r.mode?' ('+esc(r.mode)+')':''}</b></p><div id="pay"></div><div class="grp"><button class="btn sm alt" id="pr">Print slip</button>${r.status==='Booked'?'<button class="btn sm red" id="cx">Cancel booking</button>':''}</div><p class="muted">${esc(cfg.rules||'')}</p></div>`};
 const wire=r=>{$('#pr').onclick=()=>printHTML(slip(r,S.b.cfg));if($('#cx'))$('#cx').onclick=async()=>{if(!confirm('Cancel this booking?'))return;const x=await api('sy_cancel',{ref:r.ref,phone:r.phone});if(x.ok)go();else alert(x.error)};
  const el=$('#pay');if(r.pay==='Paid'||r.status==='Cancelled')return;if(r.pay==='Reference submitted'){el.innerHTML=`<div class="note">Payment reference ${esc(r.utr)} sent. The owner will confirm it.</div>`;return}
  const c=S.b.cfg,amt=r.adv||r.total;if(!c.upi){el.innerHTML=`<div class="note">${r.adv?`Advance to confirm: <b>${inr(r.adv)}</b>. `:''}Pay at the property or by UPI. The owner will share UPI details here once they are set.</div>`;return}
  const link=`upi://pay?pa=${encodeURIComponent(c.upi)}&pn=${encodeURIComponent(c.upiName||c.name)}&am=${amt}&cu=INR&tn=${encodeURIComponent(r.ref)}`;el.innerHTML=`<div class="note"><a class="btn sm" href="${link}">Pay ${inr(amt)} by UPI</a> <span class="muted">${r.adv?'advance, balance at check-in':'full amount'}</span><br>After paying, enter the UPI reference (UTR):<div class="row2"><div><input id="utr" placeholder="12 digit UTR"></div><div style="flex:0"><button class="btn sm" id="su">Send</button></div></div><span id="um" class="warn"></span></div>`;$('#su').onclick=async()=>{const x=await api('sy_payref',{ref:r.ref,phone:r.phone,utr:$('#utr').value});if(x.ok)go();else $('#um').textContent=x.error}};
 $('#go').onclick=go;if(sv.ref&&sv.phone)go();
}
/* ---------- assistant ---------- */
const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function parseDates(t){const T=todayISO(),out=[];let m;const re=/(\d{4}-\d{2}-\d{2})/g;while(m=re.exec(t))out.push(m[1]);const re2=/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s*)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g;while(m=re2.exec(t))out.push(guess(+m[1],MON.indexOf(m[2])));const re3=/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2})\b/g;while(m=re3.exec(t))out.push(guess(+m[2],MON.indexOf(m[1])));
 if(!out.length){if(/tomorrow/.test(t))out.push(addDays(T,1));else if(/today|tonight/.test(t))out.push(T);else if(/day after/.test(t))out.push(addDays(T,2))}
 let n=(t.match(/(\d{1,2})\s*nights?/)||[])[1];return{dates:out.sort(),nights:n?+n:0}}
function guess(d,mo){const T=todayISO(),y=+T.slice(0,4);let s=`${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(s<T)s=`${y+1}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;return s}
function askView(v){
 v.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chips">${['Rooms free tomorrow for 2 nights?','Cheapest room?','Do you have AC rooms?','What is check-in time?','Room for 4 people?','House rules'].map(q=>`<button>${q}</button>`).join('')}</div><div class="chatin"><input id="qi" placeholder="Ask about dates, rooms, price, check-in, your booking"><button class="btn" id="sd">Send</button></div></div>`;
 const draw=()=>{const c=$('#ch');c.innerHTML=(S.chat.length?S.chat:[{b:1,t:'Hi! Ask me which rooms are free on your dates, prices, AC, check-in time, or send your booking number (like SB123456) with your mobile.'}]).map(m=>`<div class="m ${m.b?'':'u'}">${esc(m.t)}</div>`).join('');c.scrollTop=c.scrollHeight};
 const send=async t=>{t=t.trim();if(!t)return;S.chat.push({t});$('#qi').value='';draw();let a;try{a=await answer(t)}catch(e){a='Sorry, I could not check that right now. Please try again.'}S.chat.push({b:1,t:a});draw()};
 v.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));$('#sd').onclick=()=>send($('#qi').value);$('#qi').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};draw();
}
async function answer(t){
 const q=t.toLowerCase(),R=S.b.rooms,c=S.b.cfg,T=todayISO();
 const ref=t.match(/\b(SB\d{6}|SQ\d{6})\b/i);
 if(ref){const r=ref[1].toUpperCase(),sv=saved();const ph=(t.match(/\b\d{10}\b/)||[sv&&sv.phone])[0];if(!ph)return 'Please send the number with your 10 digit mobile, like: '+r+' 9876543210';if(r.startsWith('SB')){const x=await api('sy_track',{ref:r,phone:ph});if(!x.ok)return x.error;const b=x.rec;return `Booking ${b.ref}: ${b.status}. ${b.rn}, ${fmtD(b.in)} to ${fmtD(b.out)}. Total ${inr(b.total)}, payment ${b.pay}.`}const x=await api('sy_rstat',{ref:r,phone:ph});if(!x.ok)return x.error;return `${x.rec.type} ${x.rec.ref}: ${x.rec.status}.${x.rec.reply?' Reply: '+x.rec.reply:''}`}
 if(/(check.?in|check.?out|arrival|timing)/.test(q)&&!/free|available/.test(q))return `Check-in is from ${c.cin}. Check-out is by ${c.cout}.`;
 if(/(rule|smok|pet|id proof|policy|quiet)/.test(q))return c.rules||'Please ask us on the phone for house rules.';
 const pd=parseDates(q),guests=+((q.match(/(\d{1,2})\s*(?:people|persons|guests|adults|pax|of us)/)||q.match(/for\s*(\d{1,2})\b(?!\s*night)/)||[])[1])||0;
 if(pd.dates.length&&/(free|available|vacan|room|book|stay|have)/.test(q)){let a=pd.dates[0],b=pd.dates[1]||addDays(a,pd.nights||1);if(a<T)return 'That date has passed. Tell me a date from today onwards.';if(b<=a)b=addDays(a,1);const x=await api('sy_avail',{in:a,out:b,guests:guests||1});if(!x.ok)return x.error;const ok=x.rooms.filter(m=>m.ok).sort((p,q2)=>p.rate-q2.rate);return ok.length?`${fmtD(a)} to ${fmtD(b)} (${nightsBetween(a,b)} night${nightsBetween(a,b)>1?'s':''}), ${guests||'any'} guests: ${ok.length} room${ok.length>1?'s':''} free.\n`+ok.map(m=>`${m.n} (up to ${m.cap}): ${inr(m.rate)}/night, total ${inr(m.total)}`).join('\n')+'\nUse Book a room to reserve.':`Sorry, no room is free ${fmtD(a)} to ${fmtD(b)}${guests?' for '+guests:''}. Try nearby dates, the calendar in Book a room shows free rooms per day.`}
 if(/(cheap|lowest|budget|affordable)/.test(q)){const m=R.slice().sort((a,b)=>a.rate-b.rate)[0];return `Cheapest: ${m.n} at ${inr(m.rate)} per night (up to ${m.cap} guests).`}
 if(/\bac\b|air.?con|cooling/.test(q)){const L=R.filter(m=>m.ac);return L.length?'AC rooms: '+L.map(m=>`${m.n} ${inr(m.rate)}`).join(', ')+'.':'No AC rooms right now.'}
 if(guests||/(family|group|dorm)/.test(q)){const L=R.filter(m=>m.cap>=(guests||(/family/.test(q)?4:/dorm/.test(q)?6:2))&&(!/dorm/.test(q)||m.type==='Dorm')&&(!/family/.test(q)||m.type==='Family'||m.cap>=4));return L.length?'Rooms that fit: '+L.map(m=>`${m.n} (up to ${m.cap}) ${inr(m.rate)}`).join(', ')+'. Tell me your dates to check availability.':'No single room fits that many. You can book two rooms.'}
 const room=R.find(m=>q.includes(m.n.toLowerCase().replace(/\s*\(.*\)/,'')));if(room)return `${room.n}: ${inr(room.rate)} per night, up to ${room.cap} guests. ${room.am.join(', ')}. Tell me your dates to check availability.`;
 if(/(price|rate|cost|tariff|how much|rooms|list)/.test(q))return 'Rooms: '+R.map(m=>`${m.n} ${inr(m.rate)} (up to ${m.cap})`).join('; ')+'.';
 if(/(pay|upi|advance|deposit)/.test(q))return `Pay ${c.advance?c.advance+'% advance by UPI to confirm, balance at check-in':'at check-in or by UPI'}. After booking you get a UPI pay button and can enter your reference.`;
 if(/(food|meal|breakfast|housekeep|clean|towel|complain|feedback)/.test(q))return 'Use the "Food / housekeeping / feedback" tab. You get a reference number and can check the status any time.';
 if(/(contact|phone|call|address)/.test(q))return `Call or WhatsApp +${c.phone.replace(/^91/,'91 ')}.`;
 return 'I can check free rooms for your dates, prices, AC, family or dorm rooms, check-in time, house rules and your booking status. Try "rooms free 20 Dec for 2 nights for 3 people".';
}
/* ---------- requests ---------- */
function reqView(v){
 const sv=saved()||{},ty=S.rt||'food';
 v.innerHTML=`<div class="panel"><h3>Send a request</h3><div class="chips">${[['food','🍛 Food'],['housekeeping','🧹 Housekeeping'],['feedback','👍 Feedback'],['complaint','⚠️ Complaint'],['query','❓ Question']].map(([k,l])=>`<button class="chip ${ty===k?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>
 <div id="rt" ${ty==='feedback'?'':'style="display:none"'}><label>Rating</label><select id="rating">${[5,4,3,2,1].map(n=>`<option value="${n}">${'★'.repeat(n)}${'☆'.repeat(5-n)}</option>`).join('')}</select></div>
 <label>Booking number (optional)</label><input id="bk" value="${esc(sv.ref||'')}"><label>Message</label><textarea id="ms" rows="3" placeholder="${ty==='food'?'Dinner at 8 PM for 2, veg':ty==='housekeeping'?'Extra towels, room cleaning':''}"></textarea>
 <div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><p><button class="btn" id="go">Submit</button> <span id="msg" class="warn"></span></p></div>
 <div class="panel"><h3>Check a request</h3><div class="row2"><div><input id="r2" placeholder="SQ123456"></div><div><input id="p2" inputmode="numeric" maxlength="10" placeholder="Mobile" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn alt" id="ck">Check</button></div></div><div id="st"></div></div>`;
 v.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{S.rt=b.dataset.k;reqView(v)});
 $('#go').onclick=async()=>{const r=await api('sy_req',{type:ty,booking:$('#bk').value,msg:$('#ms').value,name:$('#nm').value,phone:$('#ph').value,rating:ty==='feedback'?$('#rating').value:0});if(!r.ok){$('#msg').textContent=r.error;return}localStorage.setItem('gp_sb',JSON.stringify(Object.assign(saved()||{},{phone:r.rec.phone,name:r.rec.name})));v.innerHTML=`<div class="panel"><h3 class="ok">Sent ✔</h3><p>Your reference is <b>${r.rec.ref}</b>. We will update the status. Check it any time with this number and your mobile.</p></div>`};
 $('#ck').onclick=async()=>{const r=await api('sy_rstat',{ref:$('#r2').value,phone:$('#p2').value});$('#st').innerHTML=r.ok?`<p><b>${esc(r.rec.type)}</b> ${esc(r.rec.ref)}: <b>${esc(r.rec.status)}</b>${r.rec.reply?'<br>Reply: '+esc(r.rec.reply):''}</p>`:`<p class="warn">${esc(r.error)}</p>`};
}
init();
