const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const QS=new URLSearchParams(location.search);
const WANT_OWNER=QS.get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'supply',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const IST=()=>new Date(Date.now()+19800000);
const iso=d=>d.toISOString().slice(0,10);
const todayISO=()=>iso(IST());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const S={b:null,tab:'shop',cat:'All',q:'',cart:{},co:false,owner:false,d:null,otab:'rq',chat:[]};
try{S.cart=JSON.parse(localStorage.getItem('gp_sc')||'{}')}catch(e){}
const saveCart=()=>localStorage.setItem('gp_sc',JSON.stringify(S.cart));
const saved=()=>{try{return JSON.parse(localStorage.getItem('gp_su')||'null')}catch(e){return null}};
function printHTML(h){const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}w.document.write('<html><head><title>Print</title><style>body{font-family:system-ui,sans-serif;font-size:14px;max-width:560px;margin:12px auto}hr{border:0;border-top:1px dashed #000}table{width:100%;border-collapse:collapse}td{padding:3px;border-bottom:1px solid #ddd}</style></head><body>'+h+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function tabsHTML(tabs,cur){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>`}
function challan(r,cfg){return `<h2>${esc(cfg.name)}</h2>+${esc(cfg.phone)}<br><b>${r.status==='Dispatched'||r.status==='Delivered'?'Delivery challan':'Purchase request'} ${esc(r.ref)}</b><br>Outlet: ${esc(r.outlet)} ${esc(r.phone)}<br>Needed by ${fmtD(r.need)}${r.vehicle?'<br>Vehicle '+esc(r.vehicle)+(r.driver?' | Driver '+esc(r.driver):'')+(r.eta?' | Delivery '+fmtD(r.eta):''):''}<hr><table>${r.items.map(i=>`<tr><td>${esc(i.n)} (${esc(i.unit)})</td><td>${i.q}</td><td>${inr(i.price)}</td><td>${inr(i.q*i.price)}</td></tr>`).join('')}<tr><td colspan="3"><b>Total</b></td><td><b>${inr(r.total)}</b></td></tr></table><hr>Status: ${esc(r.status)} | Payment: ${esc(r.pay)}<br><small>${esc(cfg.terms||'')}</small>`}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const r=await api('su_boot');if(!r.ok)throw 0;S.b=r;$('#rn').textContent=r.cfg.name}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the server. Please try again in a minute.</div>';return}
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('su_dump');if(r.ok){S.owner=true;S.d=r}}
 if(WANT_OWNER&&!S.owner)return pinGate();
 if(S.owner){await loadScript('supplyo.js?v=1');return ownerInit()}
 render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>Owner login</h2><p>Enter your owner PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('su_dump');if(r.ok)location.reload();else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
const P=id=>S.b.items.find(p=>p.id===id);
const lines=()=>Object.keys(S.cart).filter(id=>P(id)&&S.cart[id]>0).map(id=>({p:P(id),q:S.cart[id]}));
const cnt=()=>lines().reduce((a,l)=>a+l.q,0),tot=()=>lines().reduce((a,l)=>a+l.q*l.p.price,0);
function render(){
 $('#who').innerHTML='<a class="btn sm" href="supply.html?owner=1">Owner login</a>';
 const tabs=[['shop','Order stock'],['track','My request'],['ask','Ask assistant'],['msg','Help']];
 $('#app').innerHTML=tabsHTML(tabs,S.tab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;S.co=false;render()});
 ({shop:shopView,track:trackView,ask:askView,msg:msgView})[S.tab]($('#v'));
 bar();
}
function bar(){const o=$('#cb');if(o)o.remove();if(S.tab!=='shop'||S.co||!cnt())return;const d=document.createElement('div');d.id='cb';d.className='cartbar noprint';d.innerHTML=`<span><b>${cnt()}</b> unit(s) | ${inr(tot())}</span><button id="vc">Review request</button>`;document.body.appendChild(d);$('#vc').onclick=()=>{S.co=true;render()}}
function setQ(id,q){q=Math.max(0,Math.min(q,500));if(q)S.cart[id]=q;else delete S.cart[id];saveCart()}
const avl=p=>p.avail<=0?`<span class="full">Out of stock${p.restock?' | restock '+fmtD(p.restock):''}</span>`:p.low?`<span class="few">Low: ${p.avail} available${p.restock?' | restock '+fmtD(p.restock):''}</span>`:`<span class="free">${p.avail} available</span>`;
function shopView(v){
 if(S.co)return coView(v);
 const cats=['All',...new Set(S.b.items.map(p=>p.cat))];
 v.innerHTML=`<div class="panel"><input id="q" placeholder="Search rice, oil, cartons..." value="${esc(S.q)}"><div class="chips" style="margin-top:6px">${cats.map(c=>`<button class="chip ${S.cat===c?'on':''}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></div><div class="panel" id="ls"></div>`;
 const draw=()=>{S.q=$('#q').value;const q=S.q.toLowerCase();const L=S.b.items.filter(p=>(S.cat==='All'||p.cat===S.cat)&&(!q||(p.n+p.cat).toLowerCase().includes(q)));$('#ls').innerHTML=L.map(p=>{const n=S.cart[p.id]||0;return `<div class="dish"><div><b>${p.em} ${esc(p.n)}</b><br><b>${inr(p.price)}</b> <span class="muted">per ${esc(p.unit)}</span><br>${avl(p)}</div><div>${n?`<div class="step"><button data-m="${p.id}">-</button><span>${n}</span><button data-p="${p.id}">+</button></div>`:`<button class="add" data-p="${p.id}">Add</button>`}</div></div>`}).join('')||'No item found.';
  $('#ls').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{setQ(b.dataset.p,(S.cart[b.dataset.p]||0)+1);draw();bar()});$('#ls').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{setQ(b.dataset.m,(S.cart[b.dataset.m]||0)-1);draw();bar()})};
 $('#q').oninput=draw;v.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{S.cat=b.dataset.c;shopView(v)});draw();
}
function coView(v){
 const L=lines(),sv=saved()||{},T=todayISO();if(!L.length){S.co=false;return render()}
 v.innerHTML=`<div class="panel"><a href="#" id="back">← Add more items</a><h3>Purchase request</h3>${L.map(l=>`<div class="dish"><div><b>${l.p.em} ${esc(l.p.n)}</b><br>${inr(l.p.price)} x ${l.q} = <b>${inr(l.p.price*l.q)}</b><br>${l.q>l.p.avail?`<span class="few">Only ${l.p.avail} available now. The rest waits for restock or is rejected.</span>`:avl(l.p)}</div><div class="step"><button data-m="${l.p.id}">-</button><span>${l.q}</span><button data-p="${l.p.id}">+</button></div></div>`).join('')}
 <div class="row2" style="margin-top:6px"><div><label>Outlet / shop name</label><input id="ot" value="${esc(sv.outlet||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div><div><label>Needed by</label><input id="nd" type="date" min="${T}" value="${addDays(T,2)}"></div></div><label>Note (optional)</label><input id="nt" placeholder="Deliver before 10 AM, call at gate"><p><b style="font-size:18px">Total ${inr(tot())}</b></p><p class="muted">${esc(S.b.cfg.terms||'')}</p><p><button class="btn" id="go">Send request</button> <span id="msg" class="warn"></span></p></div>`;
 $('#back').onclick=e=>{e.preventDefault();S.co=false;render()};
 v.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{setQ(b.dataset.p,(S.cart[b.dataset.p]||0)+1);coView(v)});v.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{setQ(b.dataset.m,(S.cart[b.dataset.m]||0)-1);coView(v)});
 $('#go').onclick=async()=>{$('#go').disabled=true;const r=await api('su_req',{items:L.map(l=>({id:l.p.id,q:l.q})),outlet:$('#ot').value,phone:$('#ph').value,need:$('#nd').value,note:$('#nt').value});if(!r.ok){$('#msg').textContent=r.error;$('#go').disabled=false;return}localStorage.setItem('gp_su',JSON.stringify({ref:r.rec.ref,phone:r.rec.phone,outlet:r.rec.outlet}));S.cart={};saveCart();S.co=false;S.tab='track';S.just=r.rec.ref;const b=await api('su_boot');if(b.ok)S.b=b;render()};
}
function trackView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Request number</label><input id="rf" placeholder="SR123456" value="${esc(sv.ref||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">Check</button></div></div></div><div id="res"></div>`;
 const card=r=>{const st=['Requested','Approved','Dispatched','Delivered'],i=st.indexOf(r.status);return `<div class="panel"><h3>Request ${esc(r.ref)} ${S.just===r.ref?'<span class="ok">received ✔</span>':''}</h3>${r.status==='Cancelled'?'<p class="warn"><b>This request is cancelled.</b></p>':r.status==='Rejected'?`<p class="warn"><b>Rejected.</b> ${esc(r.reason||'Please call us.')}</p>`:`<div class="stepper">${st.map((s,k)=>`<div class="${k<i?'done':k===i?'on':''}">${s}</div>`).join('')}</div>`}<p>${r.items.map(x=>`${esc(x.n)} x ${x.q}`).join('<br>')}</p><p>Total <b>${inr(r.total)}</b> | Needed by ${fmtD(r.need)} | Payment: <b>${esc(r.pay)}</b></p>${r.vehicle?`<div class="note">🚚 Dispatched: vehicle <b>${esc(r.vehicle)}</b>${r.driver?', driver '+esc(r.driver):''}${r.eta?', delivery <b>'+fmtD(r.eta)+'</b>':''}</div>`:''}${r.status==='Requested'?'<div class="note">Waiting for approval. We check stock and confirm here.</div>':r.status==='Approved'?'<div class="note">Approved. Stock is reserved for you. Dispatch details will appear here.</div>':''}<p class="muted">${r.log.map(l=>l.s+' '+new Date(l.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})).join(' &rarr; ')}</p><div class="grp"><button class="btn sm alt" id="pr">Print</button><button class="btn sm alt" id="ro">Repeat request</button>${['Requested','Approved'].includes(r.status)?'<button class="btn sm red" id="cx">Cancel request</button>':''}</div></div>`};
 const wire=r=>{$('#pr').onclick=()=>printHTML(challan(r,S.b.cfg));$('#ro').onclick=()=>{let n=0;r.items.forEach(i=>{if(P(i.id)){setQ(i.id,i.q);n++}});if(!n){alert('These items are not listed now');return}S.tab='shop';S.co=true;render()};if($('#cx'))$('#cx').onclick=async()=>{if(!confirm('Cancel this request?'))return;const x=await api('su_cancel',{ref:r.ref,phone:r.phone});if(x.ok)go();else alert(x.error)}};
 const go=async()=>{const res=$('#res');res.innerHTML='<p>Checking...</p>';const r=await api('su_track',{ref:$('#rf').value.trim().toUpperCase(),phone:$('#ph').value});if(!r.ok){res.innerHTML=`<div class="panel warn">${esc(r.error)}</div>`;return}localStorage.setItem('gp_su',JSON.stringify(Object.assign(saved()||{},{ref:r.rec.ref,phone:$('#ph').value,outlet:r.rec.outlet})));res.innerHTML=card(r.rec);wire(r.rec)};
 $('#go').onclick=go;if(sv.ref&&sv.phone)go();
}
function askView(v){
 v.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chips">${['Is rice available?','Price of mustard oil','What is low in stock?','Beverages','When is restock?','How long does dispatch take?'].map(q=>`<button>${q}</button>`).join('')}</div><div class="chatin"><input id="qi" placeholder="Ask about stock, price, restock, your request"><button class="btn" id="sd">Send</button></div></div>`;
 const draw=()=>{const c=$('#ch');c.innerHTML=(S.chat.length?S.chat:[{b:1,t:'Hi! Ask me about stock, price, restock dates, or send your request number (like SR123456) with your mobile.'}]).map(m=>`<div class="m ${m.b?'':'u'}">${esc(m.t)}</div>`).join('');c.scrollTop=c.scrollHeight};
 const send=async t=>{t=t.trim();if(!t)return;S.chat.push({t});$('#qi').value='';draw();let a;try{a=await answer(t)}catch(e){a='Sorry, I could not check that right now. Please try again.'}S.chat.push({b:1,t:a});draw()};
 v.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));$('#sd').onclick=()=>send($('#qi').value);$('#qi').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};draw();
}
const stl=p=>p.avail<=0?'out of stock'+(p.restock?', restock '+fmtD(p.restock):''):`${p.avail} available${p.low?' (low)':''}${p.restock?', more due '+fmtD(p.restock):''}`;
async function answer(t){
 const q=t.toLowerCase(),L=S.b.items,c=S.b.cfg;
 const ref=t.match(/\b(SR\d{6}|SM\d{6})\b/i);
 if(ref){const r=ref[1].toUpperCase(),sv=saved();const ph=(t.match(/\b\d{10}\b/)||[sv&&sv.phone])[0];if(!ph)return 'Please send the number with your 10 digit mobile, like: '+r+' 9876543210';if(r.startsWith('SR')){const x=await api('su_track',{ref:r,phone:ph});if(!x.ok)return x.error;const b=x.rec;return `Request ${b.ref}: ${b.status}. ${b.items.map(i=>i.n+' x '+i.q).join(', ')}. Total ${inr(b.total)}.${b.vehicle?` Vehicle ${b.vehicle}${b.eta?', delivery '+fmtD(b.eta):''}.`:''}${b.reason?' Reason: '+b.reason:''}`}const x=await api('su_mstat',{ref:r,phone:ph});if(!x.ok)return x.error;return `${x.rec.type} ${x.rec.ref}: ${x.rec.status}.${x.rec.reply?' Reply: '+x.rec.reply:''}`}
 if(/(dispatch|delivery|deliver|how long|when will)/.test(q))return 'Approved requests are dispatched the next working day. You get the vehicle number, driver and delivery date in My request.';
 if(/(terms|policy|damage|return)/.test(q))return c.terms;
 if(/(contact|phone|call|number)/.test(q))return `Call or WhatsApp +${c.phone}.`;
 if(/(restock|arriv|incoming|expected)/.test(q)){const x=L.filter(p=>p.restock);return x.length?'Restock due: '+x.map(p=>`${p.n} on ${fmtD(p.restock)}`).join('; ')+'.':'No restock is scheduled right now.'}
 if(/(low|running out|few left)/.test(q)){const x=L.filter(p=>p.low&&p.avail>0);return x.length?'Low stock: '+x.map(p=>`${p.n} (${p.avail})`).join(', ')+'.':'Nothing is low right now.'}
 if(/(out of stock|unavailable|finished)/.test(q)){const x=L.filter(p=>p.avail<=0);return x.length?'Out of stock: '+x.map(p=>p.n).join(', ')+'.':'Everything is in stock.'}
 const words=q.replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2&&!/(the|and|any|you|have|get|can|for|are|how|much|what|price|cost|available|stock|there|buy|want|need|show|items|item|with|under|below|than|less|bag|bags)/.test(w));
 const num=(q.match(/(?:under|below|less than|within|upto|up to|max|<)\s*(?:rs\.?|₹)?\s*(\d+)/)||[])[1];
 const cat=[...new Set(L.map(p=>p.cat))].find(k=>q.includes(k.toLowerCase())||q.includes(k.toLowerCase().replace(/s$/,'')));
 let hit=L.filter(p=>words.some(w=>(p.n+' '+p.cat).toLowerCase().includes(w.replace(/s$/,''))));if(cat&&!hit.length)hit=L.filter(p=>p.cat===cat);if(num)hit=(hit.length?hit:L).filter(p=>p.price<=+num);
 if(hit.length)return hit.slice(0,8).map(p=>`${p.n} ${inr(p.price)} per ${p.unit}, ${stl(p)}`).join('; ')+'.';
 if(/(what|list|show|have|sell|categor)/.test(q))return 'We stock: '+[...new Set(L.map(p=>p.cat))].join(', ')+'. Ask about any item, like "price of mustard oil".';
 return 'I can check stock, price and restock dates, dispatch time and your request status. Try "Is rice available?" or "What is low in stock?".';
}
function msgView(v){
 const sv=saved()||{},ty=S.rt||'enquiry';
 v.innerHTML=`<div class="panel"><h3>Send a message</h3><div class="chips">${[['enquiry','❓ Question'],['issue','⚠️ Issue with delivery'],['feedback','👍 Feedback']].map(([k,l])=>`<button class="chip ${ty===k?'on':''}" data-k="${k}">${l}</button>`).join('')}</div><div class="row2"><div><label>Request number (optional)</label><input id="bk" value="${esc(sv.ref||'')}"></div></div><label>Message</label><textarea id="ms" rows="3" placeholder="${ty==='issue'?'2 cartons arrived damaged':''}"></textarea><div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.outlet||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><p><button class="btn" id="go">Submit</button> <span id="msg" class="warn"></span></p></div><div class="panel"><h3>Check a message</h3><div class="row2"><div><input id="r2" placeholder="SM123456"></div><div><input id="p2" inputmode="numeric" maxlength="10" placeholder="Mobile" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn alt" id="ck">Check</button></div></div><div id="st"></div></div>`;
 v.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{S.rt=b.dataset.k;msgView(v)});
 $('#go').onclick=async()=>{const r=await api('su_msg',{type:ty,request:$('#bk').value,msg:$('#ms').value,name:$('#nm').value,phone:$('#ph').value});if(!r.ok){$('#msg').textContent=r.error;return}localStorage.setItem('gp_su',JSON.stringify(Object.assign(saved()||{},{phone:r.rec.phone})));v.innerHTML=`<div class="panel"><h3 class="ok">Sent ✔</h3><p>Your reference is <b>${r.rec.ref}</b>. We will reply here. Check it any time with this number and your mobile.</p></div>`};
 $('#ck').onclick=async()=>{const r=await api('su_mstat',{ref:$('#r2').value,phone:$('#p2').value});$('#st').innerHTML=r.ok?`<p><b>${esc(r.rec.type)}</b> ${esc(r.rec.ref)}: <b>${esc(r.rec.status)}</b>${r.rec.reply?'<br>Reply: '+esc(r.rec.reply):''}</p>`:`<p class="warn">${esc(r.error)}</p>`};
}
init();
