const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const QS=new URLSearchParams(location.search);
const WANT_OWNER=QS.get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'food',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const IST=()=>new Date(Date.now()+19800000);
const iso=d=>d.toISOString().slice(0,10);
const todayISO=()=>iso(IST());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const fmtT=s=>new Date(s).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'});
const mins=ms=>Math.max(0,Math.floor((Date.now()-ms)/60000));
const S={b:null,cart:{},tab:'order',cat:'All',veg:false,q:'',type:'dinein',table:(QS.get('t')||'').toUpperCase(),owner:false,d:null,otab:'live',chat:[]};
let POLL=null;
const vegIcon=v=>v?'<i class="veg"></i>':'<i class="nv"></i>';
const dishOf=id=>S.b.menu.find(d=>d.id===id);
const cartCount=()=>Object.values(S.cart).reduce((a,b)=>a+b,0);
const cartSub=()=>Object.entries(S.cart).reduce((a,[id,q])=>a+(dishOf(id)?dishOf(id).p*q:0),0);
const saved=()=>{try{return JSON.parse(localStorage.getItem('gp_fo')||'null')}catch(e){return null}};
function printHTML(h){const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}w.document.write('<html><head><title>Print</title><style>body{font-family:monospace;font-size:13px;max-width:320px;margin:8px auto}hr{border:0;border-top:1px dashed #000}table{width:100%}td:last-child{text-align:right}</style></head><body>'+h+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const r=await api('fd_boot');if(!r.ok)throw 0;S.b=r;$('#rn').textContent=r.cfg.name}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the server. Please try again in a minute.</div>';return}
 if(S.table&&!S.b.cfg.tables.some(t=>t.id===S.table))S.table='';
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('fd_dump');if(r.ok){S.owner=true;S.d=r}}
 if(WANT_OWNER&&!S.owner)return pinGate();
 if(S.owner){await loadScript('foodo.js?v=1');return ownerInit()}
 render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>Owner login</h2><p>Enter your owner PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('fd_dump');if(r.ok)location.reload();else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
function tabsHTML(tabs,cur){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>`}
function render(){
 clearInterval(POLL);POLL=null;
 $('#who').innerHTML='<a class="btn sm" href="food.html?owner=1">Owner login</a>';
 const tabs=[['order','Menu & order'],['track','My order'],['ask','Ask assistant'],['book','Book a table'],['fb','Feedback / complaint']];
 $('#app').innerHTML=tabsHTML(tabs,S.tab)+'<div id="v"></div><div id="bar"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;render()});
 const v=$('#v');({order:orderView,track:trackView,ask:askView,book:bookView,fb:fbView})[S.tab](v);
}
/* ---------- menu & order ---------- */
function orderView(v){
 const cats=['All',...new Set(S.b.menu.filter(d=>d.on).map(d=>d.c))];
 v.innerHTML=`<div class="panel"><div class="note" style="margin-top:0">${S.b.queue?`Kitchen is working on <b>${S.b.queue}</b> order${S.b.queue>1?'s':''} now. `:'Kitchen is free, your food will start right away. '}Open ${esc(S.b.cfg.open)} to ${esc(S.b.cfg.close)}.</div>
 <input id="q" placeholder="Search dishes" value="${esc(S.q)}"><div id="chips"></div></div><div class="panel" id="list"></div>`;
 const chips=()=>{$('#chips').innerHTML=cats.map(c=>`<button class="chip ${S.cat===c?'on':''}" data-c="${esc(c)}">${esc(c)}</button>`).join('')+`<button class="chip ${S.veg?'on':''}" data-veg="1">🟢 Veg only</button>`;$('#chips').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.veg)S.veg=!S.veg;else S.cat=b.dataset.c;chips();list()})};
 const list=()=>{const q=S.q.toLowerCase();const arr=S.b.menu.filter(d=>d.on&&(S.cat==='All'||d.c===S.cat)&&(!S.veg||d.v)&&(!q||d.n.toLowerCase().includes(q)));let h='',last='';arr.forEach(d=>{if(d.c!==last){h+=`<h3 style="margin:12px 0 0">${esc(d.c)}</h3>`;last=d.c}const n=S.cart[d.id]||0;h+=`<div class="dish"><div>${vegIcon(d.v)}<b>${esc(d.n)}</b>${d.sp?' <span class="muted">⭐ Popular</span>':''}<br><span>${inr(d.p)}</span> <span class="muted">${d.a===0?'':d.t+' min'}${d.a>0&&d.a<=5?' | only '+d.a+' left':''}</span></div><div>${d.a===0?'<span class="full">Sold out</span>':n?`<div class="step"><button data-m="${d.id}">-</button><span>${n}</span><button data-p="${d.id}">+</button></div>`:`<button class="add" data-p="${d.id}">ADD</button>`}</div></div>`});$('#list').innerHTML=h||'<p class="muted">No dishes match.</p>';$('#list').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const d=dishOf(b.dataset.p);if((S.cart[d.id]||0)<Math.min(20,d.a)){S.cart[d.id]=(S.cart[d.id]||0)+1}else alert('Only '+d.a+' available right now');list();bar()});$('#list').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const id=b.dataset.m;S.cart[id]--;if(S.cart[id]<=0)delete S.cart[id];list();bar()})};
 $('#q').oninput=e=>{S.q=e.target.value;list()};chips();list();bar();
}
function bar(){const n=cartCount(),el=$('#bar');if(!el)return;el.innerHTML=n&&S.tab==='order'?`<div class="cartbar noprint"><span>${n} item${n>1?'s':''} | ${inr(cartSub())}</span><button id="go">View cart</button></div>`:'';if(n&&S.tab==='order')$('#go').onclick=checkout}
function checkout(){
 const g=S.b.cfg.gst,sub=cartSub(),gst=Math.round(sub*g)/100,tot=Math.round(sub+gst),sv=saved()||{};
 $('#v').innerHTML=`<div class="panel"><a href="#" id="back">← Back to menu</a><h3>Your order</h3>${Object.entries(S.cart).map(([id,q])=>{const d=dishOf(id);return `<div class="dish"><div>${vegIcon(d.v)}${esc(d.n)}<br><span class="muted">${inr(d.p)} each</span></div><div class="step"><button data-m="${id}">-</button><span>${q}</span><button data-p="${id}">+</button></div></div>`}).join('')}
 <p>Subtotal ${inr(sub)}<br>GST ${g}%: ${inr(gst)}<br><b>Total ${inr(tot)}</b></p></div>
 <div class="panel"><div class="chips">${[['dinein','🍽️ Eat here'],['takeaway','🥡 Takeaway'],['delivery','🛵 Delivery']].map(([k,l])=>`<button class="chip ${S.type===k?'on':''}" data-t="${k}">${l}</button>`).join('')}</div>
 <div id="tb" ${S.type==='dinein'?'':'style="display:none"'}><label>Your table (on the table card)</label><select id="tbl"><option value="">Choose table</option>${S.b.cfg.tables.map(t=>`<option value="${t.id}" ${t.id===S.table?'selected':''}>${t.id} (${t.seats} seats)</option>`).join('')}</select></div>
 <div id="ad" ${S.type==='delivery'?'':'style="display:none"'}><label>Delivery address</label><input id="addr" placeholder="House, street, landmark"></div>
 <div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div>
 <label>Note for kitchen (optional)</label><input id="nt" placeholder="Less spicy, no onion..."><p><button class="btn" id="pl">Place order | ${inr(tot)}</button> <span id="msg" class="warn"></span></p><p class="muted">Pay at the table or by UPI after you order. You will get an order number to track your food.</p></div>`;
 $('#back').onclick=e=>{e.preventDefault();render()};
 $('#v').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const d=dishOf(b.dataset.p);if((S.cart[d.id]||0)<Math.min(20,d.a))S.cart[d.id]++;checkout()});
 $('#v').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const id=b.dataset.m;S.cart[id]--;if(S.cart[id]<=0)delete S.cart[id];cartCount()?checkout():render()});
 $('#v').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{S.type=b.dataset.t;S.table=$('#tbl').value;checkout()});
 $('#pl').onclick=async()=>{const m=$('#msg');m.textContent='';const body={type:S.type,table:$('#tbl').value,addr:$('#addr').value,name:$('#nm').value,phone:$('#ph').value,note:$('#nt').value,items:Object.entries(S.cart).map(([id,q])=>({id,q}))};$('#pl').disabled=true;let r;try{r=await api('fd_order',body)}catch(e){r={ok:false,error:'Network problem, try again'}}if(!r.ok){m.textContent=r.error;$('#pl').disabled=false;if(r.code==='soldout'){const b=await api('fd_boot');if(b.ok)S.b=b}return}
  localStorage.setItem('gp_fo',JSON.stringify({ref:r.order.id,phone:r.order.phone,name:body.name}));S.cart={};S.tab='track';S.just=r.order.id;const b=await api('fd_boot');if(b.ok)S.b=b;render()};
}
/* ---------- track ---------- */
function trackView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Order number</label><input id="rf" placeholder="FO1001" value="${esc(sv.ref||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">Check status</button></div></div></div><div id="res"></div>`;
 const go=async(quiet)=>{const ref=$('#rf').value.trim().toUpperCase(),ph=$('#ph').value;const res=$('#res');if(!quiet)res.innerHTML='<p>Checking...</p>';const r=await api('fd_track',{ref,phone:ph});if(!r.ok){res.innerHTML=`<div class="panel warn">${esc(r.error)}</div>`;return}localStorage.setItem('gp_fo',JSON.stringify({ref:r.order.id,phone:ph,name:r.order.name}));res.innerHTML=trackCard(r.order,r.ahead);wirePay(r.order)};
 $('#go').onclick=()=>go();if(sv.ref&&sv.phone)go();
 clearInterval(POLL);POLL=setInterval(()=>{if(S.tab==='track'&&$('#rf')&&$('#rf').value&&!document.activeElement.matches('input'))go(true)},15000);
}
function trackCard(o,ahead){
 const steps=['New','Preparing','Ready','Served'],lab={New:'Received',Preparing:'Cooking',Ready:o.type==='dinein'?'Ready':'Ready to collect',Served:o.type==='delivery'?'Delivered':'Served'},idx=steps.indexOf(o.status);
 let h=`<div class="panel ${S.just===o.id?'':''}"><h3>Order ${esc(o.id)} ${S.just===o.id?'<span class="ok">placed ✔</span>':''}</h3><p class="muted">${o.type==='dinein'?'Table '+esc(o.table):o.type==='takeaway'?'Takeaway':'Delivery'} | ${fmtT(o.at)}</p>`;
 if(o.status==='Cancelled')h+='<p class="warn"><b>This order was cancelled.</b> Please ask at the counter.</p>';
 else{h+=`<div class="stepper">${steps.map((s,i)=>`<div class="${i<idx?'done':i===idx?'on':''}">${lab[s]}</div>`).join('')}</div>`;
  if(o.status==='New')h+=`<p>${ahead?`<b>${ahead}</b> order${ahead>1?'s':''} ahead of yours. `:'Your order is next. '}Estimated time about <b>${Math.max(5,(o.eta||10)+ahead*3)} min</b>.</p>`;
  else if(o.status==='Preparing')h+=`<p>The kitchen is cooking your food. About <b>${Math.max(2,(o.eta||10)-mins(o.t1||Date.parse(o.at)))} min</b> to go.</p>`;
  else if(o.status==='Ready')h+='<p class="ok"><b>Your food is ready.</b></p>';
  else h+='<p class="ok">Enjoy your meal! Thank you.</p>';
  h+='<div class="muted">'+Object.entries(o.kot).map(([s,k])=>`${esc(s)}: ${k==='new'?'waiting':k==='cooking'?'cooking':'ready'}`).join(' | ')+'</div>'}
 h+=`<table class="t" style="margin-top:8px">${o.items.map(l=>`<tr><td>${vegIcon(l.v)}${esc(l.n)} x ${l.q}</td><td style="text-align:right">${inr(l.p*l.q)}</td></tr>`).join('')}<tr><td>GST</td><td style="text-align:right">${inr(o.gst)}</td></tr><tr><td><b>Total</b></td><td style="text-align:right"><b>${inr(o.total)}</b></td></tr></table>`;
 h+=`<p>Payment: <b class="${o.pay==='Paid'?'ok':''}">${o.pay==='Paid'?'Paid ('+esc(o.mode)+')':o.pay}</b></p><div id="pay"></div></div>`;return h}
function wirePay(o){
 const el=$('#pay');if(!el||o.pay==='Paid'||o.status==='Cancelled')return;
 if(o.pay==='Reference submitted'){el.innerHTML=`<div class="note">Payment reference ${esc(o.ref)} sent. The restaurant will confirm it.</div>`;return}
 const c=S.b.cfg;
 if(!c.upi){el.innerHTML='<div class="note">You can pay at the counter by cash, UPI or card. The owner will share UPI details here once they are set.</div>';return}
 const link=`upi://pay?pa=${encodeURIComponent(c.upi)}&pn=${encodeURIComponent(c.upiName||c.name)}&am=${o.total}&cu=INR&tn=${encodeURIComponent(o.id)}`;
 el.innerHTML=`<div class="note"><a class="btn sm" href="${link}">Pay ${inr(o.total)} by UPI</a> <span class="muted">or pay at the counter</span><br>After paying, enter the UPI reference (UTR) so we can confirm:<div class="row2"><div><input id="utr" placeholder="12 digit UTR"></div><div style="flex:0"><button class="btn sm" id="su">Send</button></div></div><span id="um" class="warn"></span></div>`;
 $('#su').onclick=async()=>{const r=await api('fd_payref',{ref:o.id,phone:o.phone,utr:$('#utr').value});if(r.ok)$('#go').click();else $('#um').textContent=r.error}}
/* ---------- assistant ---------- */
function askView(v){
 v.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chips">${['What is veg under 200?','What is popular?','Is butter chicken available?','How long is the wait?','Table for 4 tomorrow 8 pm?','Do you have desserts?'].map(q=>`<button>${q}</button>`).join('')}</div><div class="chatin"><input id="qi" placeholder="Ask about menu, price, wait, tables, your order"><button class="btn" id="sd">Send</button></div></div>`;
 const draw=()=>{const c=$('#ch');c.innerHTML=(S.chat.length?S.chat:[{b:1,t:'Hi! Ask me about dishes, prices, what is veg, what is popular, how long the wait is, free tables, or send your order number (like FO1001).'}]).map(m=>`<div class="m ${m.b?'':'u'}">${esc(m.t)}</div>`).join('');c.scrollTop=c.scrollHeight};
 const send=async t=>{t=t.trim();if(!t)return;S.chat.push({t});$('#qi').value='';draw();let a;try{a=await answer(t)}catch(e){a='Sorry, I could not check that right now. Please try again.'}S.chat.push({b:1,t:a});draw()};
 v.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));$('#sd').onclick=()=>send($('#qi').value);$('#qi').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};draw();
}
function parseWhen(t){let d=null;const T=todayISO();if(/tomorrow/.test(t))d=addDays(T,1);else if(/today|tonight/.test(t))d=T;const m=t.match(/(\d{4}-\d{2}-\d{2})/);if(m)d=m[1];let tm=null;const x=t.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/);if(x){let h=+x[1]%12;if(x[3]==='pm')h+=12;tm=String(h).padStart(2,'0')+':'+(x[2]||'00')}else{const y=t.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);if(y)tm=y[1].padStart(2,'0')+':'+y[2]}return{d,tm}}
async function answer(t){
 const q=t.toLowerCase(),M=S.b.menu.filter(d=>d.on),c=S.b.cfg;
 const ref=t.match(/\b(FO\d{4,6}|FP\d{6})\b/i);
 if(ref){const r=ref[1].toUpperCase(),sv=saved();const ph=(t.match(/\b\d{10}\b/)||[sv&&sv.phone])[0];if(!ph)return 'Please send the order number with your 10 digit mobile number, like: '+r+' 9876543210';if(r.startsWith('FO')){const x=await api('fd_track',{ref:r,phone:ph});if(!x.ok)return x.error;const o=x.order;return `Order ${o.id}: ${o.status==='New'?'received, '+x.ahead+' ahead of you':o.status}. Total ${inr(o.total)}, payment ${o.pay}.`}const x=await api('fd_pstat',{ref:r,phone:ph});if(!x.ok)return x.error;return `${x.rec.type} ${x.rec.ref}: ${x.rec.status}.${x.rec.reply?' Reply: '+x.rec.reply:''}`}
 const wn=(/(table|book|reserve|seat)/.test(q));
 if(wn){const w=parseWhen(q),party=+(q.match(/(?:for|party of|we are|\b)(\d{1,2})\s*(?:people|persons|pax|guests|of us|seats)?/)||[])[1]||2;if(!w.d||!w.tm)return 'Tell me the day and time, and how many people. For example: table for 4 tomorrow 8 pm. You can also book in the Book a table tab.';if(w.d<todayISO()||Date.parse(w.d+'T'+w.tm+':00+05:30')<Date.now())return 'That time has passed. Pick a time from now onwards.';const r=await api('fd_free',{date:w.d,time:w.tm,party});if(!r.ok)return r.error;return r.free.length?`Yes, ${r.free.length} table${r.free.length>1?'s are':' is'} free for ${party} on ${fmtD(w.d)} at ${w.tm} (${r.free.join(', ')}). Use the Book a table tab to confirm.`:`Sorry, no table for ${party} is free then. Try 1.5 hours earlier or later.`}
 if(/(wait|how long|queue|time to|ready)/.test(q)){const n=S.b.queue;return n?`${n} order${n>1?'s':''} in the kitchen now. A new order takes about ${10+n*3} to ${15+n*4} minutes.`:'The kitchen is free right now. Most dishes are ready in 10 to 20 minutes.'}
 if(/(open|close|timing|hours)/.test(q))return `We are open ${c.open} to ${c.close}.`;
 const num=(q.match(/(?:under|below|less than|within|upto|up to|max|<)\s*(?:rs\.?|₹)?\s*(\d+)/)||[])[1];
 const dish=M.find(d=>q.includes(d.n.toLowerCase().replace(/\s*\(.*\)/,'')));
 if(dish){const a=dish.a;return a===0?`${dish.n} is sold out right now. Similar: ${M.filter(x=>x.c===dish.c&&x.a>0&&x.id!==dish.id).slice(0,3).map(x=>x.n).join(', ')||'ask the staff'}.`:`${dish.n} (${dish.v?'veg':'non-veg'}) is ${inr(dish.p)}, about ${dish.t} min. ${a<=5?'Only '+a+' left.':'Available.'}`}
 if(/(popular|best|special|recommend|famous|most)/.test(q)){const p=M.filter(d=>d.a>0).sort((a,b)=>(b.pop||0)-(a.pop||0)||(b.sp||0)-(a.sp||0)).slice(0,5);return 'Popular right now: '+p.map(d=>`${d.n} (${inr(d.p)})`).join(', ')+'.'}
 const cat=[...new Set(M.map(d=>d.c))].find(x=>q.includes(x.toLowerCase().split(' ')[0].replace(/s$/,'')));
 let L=M.filter(d=>d.a>0);const isv=/(veg|vegetarian)/.test(q)&&!/non[- ]?veg/.test(q),nv=/non[- ]?veg|chicken|fish|egg|meat/.test(q);
 const SW=['have','does','what','which','with','show','menu','dish','food','items','there','your','available','under','below','veg','vegetarian','tell','want','need','please','price','cost','much'];const kw=(q.match(/[a-z]+/g)||[]).filter(w=>w.length>3&&!SW.includes(w));const hit=M.filter(d=>d.a>0&&kw.some(w=>d.n.toLowerCase().includes(w.replace(/s$/,''))));if(hit.length&&!cat)L=hit;if(isv)L=L.filter(d=>d.v);if(nv&&!hit.length)L=L.filter(d=>!d.v);if(num)L=L.filter(d=>d.p<=+num);if(cat)L=L.filter(d=>d.c===cat);
 if(isv||nv||num||cat||hit.length||/(menu|have|serve|what|show|list|dish|food|eat)/.test(q)){if(!L.length)return 'Nothing matches that right now. Try a higher budget or ask for the full menu.';return (num?`Under ${inr(num)}`:cat||(isv?'Veg':nv?'Non-veg':'Menu'))+': '+L.slice(0,12).map(d=>`${d.n} ${inr(d.p)}`).join(', ')+(L.length>12?` and ${L.length-12} more`:'')+'.'}
 if(/(pay|upi|cash|card)/.test(q))return 'You can pay by cash, card or UPI at the counter'+(c.upi?', or by UPI from your order page.':'.');
 if(/(deliver|takeaway|parcel|pickup)/.test(q))return 'Yes. Choose Takeaway or Delivery when you place the order.';
 if(/(complain|feedback|problem|issue)/.test(q))return 'Please use the Feedback / complaint tab. You get a reference number and can check the status any time.';
 return 'I can help with the menu, prices, veg options, popular dishes, wait time, free tables and your order status. Try "veg under 200" or "table for 4 tomorrow 8 pm".';
}
/* ---------- book a table ---------- */
function bookView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><h3>Book a table</h3><div class="row2"><div><label>Date</label><input id="d" type="date" min="${todayISO()}" max="${addDays(todayISO(),30)}" value="${addDays(todayISO(),0)}"></div><div><label>Time</label><input id="tm" type="time" value="20:00"></div><div><label>People</label><select id="pt">${[1,2,3,4,5,6,7,8,9,10,12].map(n=>`<option ${n===2?'selected':''}>${n}</option>`).join('')}</select></div></div><p id="fr" class="muted"></p>
 <div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><label>Note (optional)</label><input id="ms" placeholder="Birthday, high chair..."><p><button class="btn" id="go">Confirm booking</button> <span id="msg"></span></p></div><div class="panel"><h3>Check a booking or request</h3><div class="row2"><div><input id="r2" placeholder="FP123456"></div><div><input id="p2" inputmode="numeric" maxlength="10" placeholder="Mobile" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn alt" id="ck">Check</button></div></div><div id="st"></div></div>`;
 const chk=async()=>{const r=await api('fd_free',{date:$('#d').value,time:$('#tm').value,party:$('#pt').value});$('#fr').innerHTML=r.ok?(r.free.length?`<span class="free">${r.free.length} table${r.free.length>1?'s':''} free at this time</span>`:'<span class="full">No table free at this time. Try another time.</span>'):''};
 ['d','tm','pt'].forEach(i=>$('#'+i).onchange=chk);chk();
 $('#go').onclick=async()=>{const m=$('#msg');const r=await api('fd_submit',{type:'booking',date:$('#d').value,time:$('#tm').value,party:$('#pt').value,name:$('#nm').value,phone:$('#ph').value,msg:$('#ms').value});if(!r.ok){m.className='warn';m.textContent=r.error;return}localStorage.setItem('gp_fo',JSON.stringify(Object.assign(saved()||{},{phone:r.rec.phone,name:r.rec.name})));$('#app').querySelector('#v').innerHTML=`<div class="panel"><h3 class="ok">Table booked ✔</h3><p>Reference <b>${r.rec.ref}</b><br>Table ${r.rec.table} for ${r.rec.party}, ${fmtD(r.rec.date)} at ${r.rec.time}.<br>Please arrive within 15 minutes. Keep your reference and mobile number to check status.</p></div>`};
 $('#ck').onclick=async()=>{const r=await api('fd_pstat',{ref:$('#r2').value,phone:$('#p2').value});$('#st').innerHTML=r.ok?`<p><b>${esc(r.rec.type)}</b> ${esc(r.rec.ref)}: <b>${esc(r.rec.status)}</b>${r.rec.type==='booking'?`<br>Table ${esc(r.rec.table)}, ${fmtD(r.rec.date)} ${esc(r.rec.time)}, ${r.rec.party} people`:''}${r.rec.reply?'<br>Reply: '+esc(r.rec.reply):''}</p>`:`<p class="warn">${esc(r.error)}</p>`};
}
/* ---------- feedback / complaint ---------- */
function fbView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><h3>Tell us</h3><div class="chips">${[['feedback','👍 Feedback'],['complaint','⚠️ Complaint'],['query','❓ Question']].map(([k,l])=>`<button class="chip ${(S.ft||'feedback')===k?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>
 <div id="rt" ${(S.ft||'feedback')==='feedback'?'':'style="display:none"'}><label>Rating</label><select id="rating">${[5,4,3,2,1].map(n=>`<option value="${n}">${'★'.repeat(n)}${'☆'.repeat(5-n)}</option>`).join('')}</select></div>
 <label>Order number (optional)</label><input id="or" value="${esc(sv.ref||'')}"><label>Message</label><textarea id="ms" rows="3"></textarea>
 <div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><p><button class="btn" id="go">Submit</button> <span id="msg" class="warn"></span></p><p class="muted">You get a reference number. Check the status in the Book a table tab, or ask the assistant.</p></div>`;
 v.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{S.ft=b.dataset.k;fbView(v)});
 $('#go').onclick=async()=>{const t=S.ft||'feedback',r=await api('fd_submit',{type:t,order:$('#or').value,msg:$('#ms').value,name:$('#nm').value,phone:$('#ph').value,rating:t==='feedback'?$('#rating').value:0});if(!r.ok){$('#msg').textContent=r.error;return}v.innerHTML=`<div class="panel"><h3 class="ok">Thank you ✔</h3><p>Your reference is <b>${r.rec.ref}</b>. We will update the status. Check it any time with this number and your mobile.</p></div>`};
}
init();
