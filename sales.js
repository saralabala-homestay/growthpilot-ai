const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const QS=new URLSearchParams(location.search);
const WANT_OWNER=QS.get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'sales',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const IST=()=>new Date(Date.now()+19800000);
const iso=d=>d.toISOString().slice(0,10);
const todayISO=()=>iso(IST());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const fmtT=t=>{const [h,m]=t.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')};
const S={b:null,tab:'prod',est:{},owner:false,d:null,otab:'pipe',chat:[],type:'Direct customer'};
const saved=()=>{try{return JSON.parse(localStorage.getItem('gp_sl')||'null')}catch(e){return null}};
function printHTML(h){const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}w.document.write('<html><head><title>Print</title><style>body{font-family:system-ui,sans-serif;font-size:14px;max-width:600px;margin:12px auto}hr{border:0;border-top:1px dashed #000}table{width:100%;border-collapse:collapse}td,th{padding:3px;border-bottom:1px solid #ddd;text-align:left}</style></head><body>'+h+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function tabsHTML(tabs,cur){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>`}
function quoteHTML(l,cfg,q){q=q||l.quote;return `<h2>${esc(cfg.name)}</h2>+${esc(cfg.phone)}<br><b>Quotation ${esc(q.no)}</b> | ${new Date(q.at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}<br>To: ${esc(l.company)} (${esc(l.name)})<hr><table><tr><th>Product</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>${q.lines.map(i=>`<tr><td>${esc(i.n)}</td><td>${i.q} ${esc(i.unit)}</td><td>${inr(i.price)}${i.disc?' <small>(-'+i.disc+'%)</small>':''}</td><td>${inr(Math.round(i.price*i.q))}</td></tr>`).join('')}<tr><td colspan="3"><b>Total</b></td><td><b>${inr(q.total)}</b></td></tr></table><hr>Valid until ${fmtD(q.valid)}${q.note?'<br>'+esc(q.note):''}<br><small>${esc(cfg.terms||'')}</small>`}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const r=await api('sl_boot');if(!r.ok)throw 0;S.b=r;$('#rn').textContent=r.cfg.name}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the server. Please try again in a minute.</div>';return}
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('sl_dump');if(r.ok){S.owner=true;S.d=r}}
 if(WANT_OWNER&&!S.owner)return pinGate();
 if(S.owner){await loadScript('saleso.js?v=1');return ownerInit()}
 render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>Owner login</h2><p>Enter your owner PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('sl_dump');if(r.ok)location.reload();else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
function render(){
 $('#who').innerHTML='<a class="btn sm" href="sales.html?owner=1">Owner login</a>';
 const tabs=[['prod','Products and prices'],['enq','Send enquiry'],['track','My enquiry'],['ask','Ask assistant']];
 $('#app').innerHTML=tabsHTML(tabs,S.tab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;render()});
 ({prod:prodView,enq:enqView,track:trackView,ask:askView})[S.tab]($('#v'));
}
const slab=(p,q)=>{let d=0;(p.slabs||[]).forEach(x=>{if(q>=x.min&&x.disc>d)d=x.disc});return {d,price:Math.round(p.price*(100-d))/100}};
function prodView(v){
 v.innerHTML=`<div class="panel"><h3>Products and bulk prices</h3><p class="muted">Enter quantities to see your price. Bigger quantity, lower rate.</p>${S.b.prods.map(p=>{const q=S.est[p.id]||0,r=slab(p,q||1);return `<div class="dish"><div><b>${p.em} ${esc(p.n)}</b> <span class="muted">per ${esc(p.unit)}</span><br><b>${inr(p.price)}</b> list${(p.slabs||[]).length?`<br><span class="muted">${p.slabs.map(x=>x.min+'+ units: '+x.disc+'% off').join(' | ')}</span>`:''}${q?`<br><span class="ok">Your rate ${inr(r.price)}${r.d?' ('+r.d+'% off)':''} x ${q} = <b>${inr(Math.round(r.price*q))}</b></span>`:''}</div><input type="number" min="0" data-q="${p.id}" style="width:90px" placeholder="Qty" value="${q||''}"></div>`}).join('')}<p><b>Estimate total ${inr(S.b.prods.reduce((a,p)=>{const q=S.est[p.id]||0;return a+(q?Math.round(slab(p,q).price*q):0)},0))}</b></p><button class="btn" id="rq">Request a formal quote</button> <span class="muted">Prices are indicative. Final quote comes from our team.</span></div>`;
 v.querySelectorAll('[data-q]').forEach(i=>i.onchange=()=>{S.est[i.dataset.q]=Math.max(0,Math.floor(+i.value||0));prodView(v)});
 $('#rq').onclick=()=>{S.tab='enq';render()};
}
function enqView(v){
 const sv=saved()||{},T=['Direct customer','Dealer','Distributor'],pre=Object.keys(S.est).filter(k=>S.est[k]>0);
 v.innerHTML=`<div class="panel"><h3>Tell us what you need</h3><div class="chips">${T.map(t=>`<button class="chip ${S.type===t?'on':''}" data-t="${t}">${t==='Direct customer'?'Buying for my business':t==='Dealer'?'I want to be a dealer':'I want to be a distributor'}</button>`).join('')}</div>
 <div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><div class="row2"><div><label>Company</label><input id="co" value="${esc(sv.company||'')}"></div><div><label>City</label><input id="ct"></div></div>
 <div class="row2"><div><label>Monthly volume (units)</label><input id="vo" type="number" value="${pre.reduce((a,k)=>a+S.est[k],0)||''}"></div><div><label>Budget (₹)</label><input id="bu" type="number"></div><div><label>Needed within</label><select id="ur"><option>This week</option><option selected>This month</option><option>Later</option></select></div></div>
 <label>Products of interest</label><div>${S.b.prods.map(p=>`<label style="display:inline-block;margin-right:12px"><input type="checkbox" class="pi" value="${p.id}" style="width:auto" ${S.est[p.id]>0?'checked':''}> ${esc(p.n)}</label>`).join('')}</div>
 <label>Requirement</label><textarea id="nd" rows="3" placeholder="Need 200 valves by month end, delivery to Howrah"></textarea>
 <h3>Book a call (optional)</h3><div id="cs" class="muted">Loading slots...</div><p><button class="btn" id="go">Send enquiry</button> <span id="msg" class="warn"></span></p></div>`;
 v.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{S.type=b.dataset.t;S.cd=null;S.ct=null;const keep={};enqKeep=[...v.querySelectorAll('input,textarea,select')].map(e=>e.value);enqView(v)});
 api('sl_slots').then(r=>{if(!$('#cs'))return;const av=r.av||[];$('#cs').innerHTML=av.map(d=>`<div style="margin:4px 0"><b>${fmtD(d.d)}</b> ${d.slots.map(s=>`<button class="dp ${s.free?'':'fl'} ${S.cd===d.d&&S.ct===s.t?'sel':''}" data-d="${d.d}" data-s="${s.t}" ${s.free?'':'disabled'}>${fmtT(s.t)}</button>`).join('')}</div>`).join('');$('#cs').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{S.cd=b.dataset.d;S.ct=b.dataset.s;$('#cs').querySelectorAll('[data-s]').forEach(x=>x.classList.toggle('sel',x===b))})});
 $('#go').onclick=async()=>{$('#go').disabled=true;const r=await api('sl_lead',{name:$('#nm').value,phone:$('#ph').value,company:$('#co').value,city:$('#ct').value,type:S.type,volume:$('#vo').value,budget:$('#bu').value,urgent:$('#ur').value,need:$('#nd').value,interest:[...document.querySelectorAll('.pi:checked')].map(x=>x.value),cd:S.cd,ct:S.ct});if(!r.ok){$('#msg').textContent=r.error;$('#go').disabled=false;if(r.code==='taken'){S.cd=null;S.ct=null}return}localStorage.setItem('gp_sl',JSON.stringify({ref:r.rec.ref,phone:$('#ph').value,name:r.rec.name,company:r.rec.company}));S.just=r.rec.ref;S.est={};S.cd=null;S.ct=null;S.tab='track';render()};
}
function trackView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Enquiry number</label><input id="rf" placeholder="LD123456" value="${esc(sv.ref||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">Check</button></div></div></div><div id="res"></div>`;
 const card=r=>{const st=['New','Qualified','Quoted','Won'],i=st.indexOf(r.status),lab={New:'Received',Qualified:'With our team',Quoted:'Quote sent',Won:'Order confirmed'},q=r.quote;return `<div class="panel"><h3>Enquiry ${esc(r.ref)} ${S.just===r.ref?'<span class="ok">received ✔</span>':''}</h3>${r.status==='Lost'?'<p class="warn"><b>This enquiry is closed.</b> Send a new one if you still need a quote.</p>':`<div class="stepper">${st.map((s,k)=>`<div class="${k<i?'done':k===i?'on':''}">${lab[s]}</div>`).join('')}</div>`}<p>${esc(r.company)} | ${esc(r.type)}<br>Your contact: <b>${esc(r.rep)}</b> ${r.rphone?'<a href="tel:+'+esc(r.rphone)+'">call</a>':''}</p><p>${r.call?`📞 Call booked: <b>${fmtD(r.call.d)}, ${fmtT(r.call.t)}</b>`:'No call booked.'} ${['New','Qualified','Quoted'].includes(r.status)?'<button class="btn sm alt" id="cb">'+(r.call?'Change':'Book')+' call</button>':''}</p><div id="cbx"></div>
 ${q?`<div class="note"><b>Quotation ${esc(q.no)}</b> | valid until ${fmtD(q.valid)}<br>${q.lines.map(i=>`${esc(i.n)}: ${i.q} x ${inr(i.price)}${i.disc?' (-'+i.disc+'%)':''}`).join('<br>')}<br><b>Total ${inr(q.total)}</b><br>Status: <b>${esc(q.status)}</b>${q.note?'<br>'+esc(q.note):''}<div class="grp" style="margin-top:6px"><button class="btn sm alt" id="qp">Print quote</button>${q.status==='Sent'?'<button class="btn sm grn" id="qa">Accept quote</button><button class="btn sm red" id="qd">Decline</button>':''}</div></div>`:r.status==='Lost'?'':'<p class="muted">Your quotation will appear here once our team prepares it.</p>'}</div>`};
 const wire=r=>{const cfg=S.b.cfg;if($('#qp'))$('#qp').onclick=()=>printHTML(quoteHTML(r,cfg));
  const act=a=>async()=>{if(!confirm(a==='accept'?'Accept this quotation and confirm the order?':'Decline this quotation?'))return;const x=await api('sl_quote',{ref:r.ref,phone:r.phone||$('#ph').value,act:a});if(x.ok)go();else alert(x.error)};if($('#qa'))$('#qa').onclick=act('accept');if($('#qd'))$('#qd').onclick=act('decline');
  if($('#cb'))$('#cb').onclick=async()=>{const a=await api('sl_slots');$('#cbx').innerHTML='<div class="note">'+(a.av||[]).map(d=>`<div><b>${fmtD(d.d)}</b> ${d.slots.filter(s=>s.free).map(s=>`<button class="dp" data-d="${d.d}" data-s="${s.t}">${fmtT(s.t)}</button>`).join('')||'<span class="muted">full</span>'}</div>`).join('')+'</div>';$('#cbx').querySelectorAll('[data-s]').forEach(b=>b.onclick=async()=>{const x=await api('sl_callback',{ref:r.ref,phone:$('#ph').value,cd:b.dataset.d,ct:b.dataset.s});if(x.ok)go();else alert(x.error)})}};
 const go=async()=>{const res=$('#res');res.innerHTML='<p>Checking...</p>';const r=await api('sl_track',{ref:$('#rf').value.trim().toUpperCase(),phone:$('#ph').value});if(!r.ok){res.innerHTML=`<div class="panel warn">${esc(r.error)}</div>`;return}localStorage.setItem('gp_sl',JSON.stringify(Object.assign(saved()||{},{ref:r.rec.ref,phone:$('#ph').value,name:r.rec.name,company:r.rec.company})));res.innerHTML=card(r.rec);wire(r.rec)};
 $('#go').onclick=go;if(sv.ref&&sv.phone)go();
}
function askView(v){
 v.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chips">${['Price of safety helmet','Bulk discount?','Price for 300 valves','How to become a dealer?','Payment terms?','Delivery time?'].map(q=>`<button>${q}</button>`).join('')}</div><div class="chatin"><input id="qi" placeholder="Ask about products, bulk price, dealership, your enquiry"><button class="btn" id="sd">Send</button></div></div>`;
 const draw=()=>{const c=$('#ch');c.innerHTML=(S.chat.length?S.chat:[{b:1,t:'Hi! Ask me about products, bulk prices, dealership, terms, or send your enquiry number (like LD123456) with your mobile.'}]).map(m=>`<div class="m ${m.b?'':'u'}">${esc(m.t)}</div>`).join('');c.scrollTop=c.scrollHeight};
 const send=async t=>{t=t.trim();if(!t)return;S.chat.push({t});$('#qi').value='';draw();let a;try{a=await answer(t)}catch(e){a='Sorry, I could not check that right now. Please try again.'}S.chat.push({b:1,t:a});draw()};
 v.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));$('#sd').onclick=()=>send($('#qi').value);$('#qi').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};draw();
}
async function answer(t){
 const q=t.toLowerCase(),L=S.b.prods,c=S.b.cfg;
 const ref=t.match(/\b(LD\d{6})\b/i);
 if(ref){const sv=saved();const ph=(t.match(/\b\d{10}\b/)||[sv&&sv.phone])[0];if(!ph)return 'Please send the number with your 10 digit mobile, like: '+ref[1].toUpperCase()+' 9876543210';const x=await api('sl_track',{ref:ref[1].toUpperCase(),phone:ph});if(!x.ok)return x.error;const b=x.rec;return `Enquiry ${b.ref}: ${b.status}. Your contact is ${b.rep}.${b.call?` Call booked ${fmtD(b.call.d)} at ${fmtT(b.call.t)}.`:''}${b.quote?` Quotation ${b.quote.no}: ${inr(b.quote.total)}, ${b.quote.status}, valid until ${fmtD(b.quote.valid)}.`:''}`}
 if(/(dealer|distributor|distributorship|dealership|agency)/.test(q))return 'For dealership or distributorship, open Send enquiry, choose "dealer" or "distributor" and add your city and monthly volume. A sales manager will call you. You can book the call slot yourself.';
 if(/(payment|terms|credit|advance)/.test(q))return c.terms;
 if(/(delivery|lead time|ship)/.test(q))return 'Delivery takes 5 to 7 working days after order confirmation.';
 if(/(contact|phone|call|number|reach)/.test(q))return `Call or WhatsApp +${c.phone}, or book a call slot in Send enquiry.`;
 const num=(q.match(/(\d[\d,]*)\s*(?:x|units|pcs|pieces|nos|numbers)?/g)||[]).map(x=>parseInt(x.replace(/[^\d]/g,''))).filter(Boolean)[0];
 const hit=L.filter(p=>q.split(/\W+/).some(w=>w.length>3&&p.n.toLowerCase().includes(w.replace(/s$/,''))&&!/price|bulk|discount|much|cost|rate/.test(w)));
 if(hit.length){return hit.map(p=>{const qq=num&&num>0&&!/\b(inch|m)\b/.test(String(num))?num:0;const r=slab(p,qq||1);const base=`${p.n}: ${inr(p.price)} per ${p.unit}.`;const sl=(p.slabs||[]).length?` Bulk: ${p.slabs.map(x=>x.min+'+ = '+x.disc+'% off').join(', ')}.`:'';return qq?`${base} For ${qq} ${p.unit}s your rate is ${inr(r.price)}${r.d?' ('+r.d+'% off)':''}, total ${inr(Math.round(r.price*qq))}.${sl}`:base+sl}).join(' ')}
 if(/(bulk|discount|slab|offer)/.test(q))return 'Bulk discounts: '+L.map(p=>`${p.n} ${(p.slabs||[]).map(x=>x.min+'+ = '+x.disc+'%').join(', ')||'none'}`).join('; ')+'.';
 if(/(product|price|rate|list|what|have|sell|catalog)/.test(q))return 'We supply: '+L.map(p=>`${p.n} ${inr(p.price)}`).join('; ')+'. Ask for a quantity, like "price for 300 valves".';
 return 'I can help with product prices, bulk discounts, dealership, terms, delivery and your enquiry status. Try "price for 300 valves" or "how to become a dealer?".';
}
init();
