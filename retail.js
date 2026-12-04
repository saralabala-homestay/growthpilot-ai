const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const QS=new URLSearchParams(location.search);
const WANT_OWNER=QS.get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'retail',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const S={b:null,tab:'shop',cat:'All',q:'',cart:{},co:false,mode:'Pickup',owner:false,d:null,otab:'od',chat:[]};
try{S.cart=JSON.parse(localStorage.getItem('gp_rc')||'{}')}catch(e){}
const saveCart=()=>localStorage.setItem('gp_rc',JSON.stringify(S.cart));
const saved=()=>{try{return JSON.parse(localStorage.getItem('gp_ro')||'null')}catch(e){return null}};
function printHTML(h){const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}w.document.write('<html><head><title>Print</title><style>body{font-family:system-ui,sans-serif;font-size:14px;max-width:420px;margin:12px auto}hr{border:0;border-top:1px dashed #000}table{width:100%;border-collapse:collapse}td{padding:3px;border-bottom:1px solid #ddd}td:last-child,th:last-child{text-align:right}</style></head><body>'+h+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function tabsHTML(tabs,cur){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>`}
function bill(r,cfg){return `<h2>${esc(cfg.name)}</h2>+${esc(cfg.phone)}<br><b>Order ${esc(r.ref)}</b> | ${new Date(r.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}<br>${esc(r.name)} ${esc(r.phone)}<br>${esc(r.mode)}${r.slot?' | '+esc(r.slot):''}${r.addr?'<br>'+esc(r.addr):''}<hr><table>${r.items.map(i=>`<tr><td>${esc(i.n)} (${esc(i.unit)}) x ${i.q}</td><td>${inr(i.price*i.q)}</td></tr>`).join('')}<tr><td>Items</td><td>${inr(r.sub)}</td></tr>${r.fee?`<tr><td>Delivery</td><td>${inr(r.fee)}</td></tr>`:''}<tr><td><b>Total</b></td><td><b>${inr(r.total)}</b></td></tr></table><hr>Payment: ${esc(r.pay)}${r.pmode?' ('+esc(r.pmode)+')':''}<br><small>${esc(cfg.terms||'')}</small>`}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const r=await api('rt_boot');if(!r.ok)throw 0;S.b=r;$('#rn').textContent=r.cfg.name}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the server. Please try again in a minute.</div>';return}
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('rt_dump');if(r.ok){S.owner=true;S.d=r}}
 if(WANT_OWNER&&!S.owner)return pinGate();
 if(S.owner){await loadScript('retailo.js?v=1');return ownerInit()}
 render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>Owner login</h2><p>Enter your owner PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('rt_dump');if(r.ok)location.reload();else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
const P=id=>S.b.prods.find(p=>p.id===id);
function cartLines(){const L=[];for(const id in S.cart){const p=P(id);if(p&&S.cart[id]>0)L.push({p,q:Math.min(S.cart[id],p.stock)})}return L.filter(l=>l.q>0)}
const cartTotal=()=>cartLines().reduce((a,l)=>a+l.p.price*l.q,0);
const cartCount=()=>cartLines().reduce((a,l)=>a+l.q,0);
function render(){
 $('#who').innerHTML='<a class="btn sm" href="retail.html?owner=1">Owner login</a>';
 const tabs=[['shop','Shop'],['track','My order'],['ask','Ask assistant'],['req','Help / request']];
 $('#app').innerHTML=tabsHTML(tabs,S.tab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;S.co=false;render()});
 ({shop:shopView,track:trackView,ask:askView,req:reqView})[S.tab]($('#v'));
 cartBar();
}
function cartBar(){const o=$('#cb');if(o)o.remove();if(S.tab!=='shop'||S.co||!cartCount())return;const d=document.createElement('div');d.id='cb';d.className='cartbar noprint';d.innerHTML=`<span><b>${cartCount()}</b> item(s) | ${inr(cartTotal())}</span><button id="vc">View cart</button>`;document.body.appendChild(d);$('#vc').onclick=()=>{S.co=true;render()}}
function setQ(id,q){const p=P(id);q=Math.max(0,Math.min(q,p.stock,20));if(q)S.cart[id]=q;else delete S.cart[id];saveCart()}
/* ---------- shop ---------- */
function shopView(v){
 if(S.co)return cartView(v);
 const cats=['All',...new Set(S.b.prods.map(p=>p.cat))];
 v.innerHTML=`<div class="panel"><input id="q" placeholder="Search rice, milk, soap..." value="${esc(S.q)}"><div class="chips" style="margin-top:6px">${cats.map(c=>`<button class="chip ${S.cat===c?'on':''}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></div><div class="panel" id="ls"></div>`;
 const draw=()=>{S.q=$('#q').value;const q=S.q.toLowerCase();const L=S.b.prods.filter(p=>(S.cat==='All'||p.cat===S.cat)&&(!q||(p.n+p.cat).toLowerCase().includes(q)));$('#ls').innerHTML=L.map(p=>{const n=S.cart[p.id]||0,out=p.stock<=0,few=!out&&p.stock<=p.low;return `<div class="dish"><div><b>${p.em} ${esc(p.n)}</b> <span class="muted">${esc(p.unit)}</span><br><b>${inr(p.price)}</b>${p.mrp>p.price?` <span class="muted"><s>${inr(p.mrp)}</s></span>`:''} ${out?'<span class="full">Out of stock</span>':few?`<span class="few">Only ${p.stock} left</span>`:''}</div><div>${out?'':n?`<div class="step"><button data-m="${p.id}">-</button><span>${n}</span><button data-p="${p.id}">+</button></div>`:`<button class="add" data-p="${p.id}">Add</button>`}</div></div>`}).join('')||'No product found.';
  $('#ls').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const id=b.dataset.p,p=P(id);if((S.cart[id]||0)>=p.stock){alert('Only '+p.stock+' in stock');return}setQ(id,(S.cart[id]||0)+1);draw();cartBar()});
  $('#ls').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{setQ(b.dataset.m,(S.cart[b.dataset.m]||0)-1);draw();cartBar()})};
 $('#q').oninput=draw;v.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{S.cat=b.dataset.c;shopView(v)});draw();
}
function cartView(v){
 const cfg=S.b.cfg,L=cartLines(),sub=cartTotal(),sv=saved()||{};const fee=S.mode==='Delivery'&&sub<cfg.dfree?cfg.dfee:0;
 if(!L.length){S.co=false;return render()}
 v.innerHTML=`<div class="panel"><a href="#" id="back">← Keep shopping</a><h3>Your cart</h3>${L.map(l=>`<div class="dish"><div><b>${l.p.em} ${esc(l.p.n)}</b> <span class="muted">${esc(l.p.unit)}</span><br>${inr(l.p.price)} x ${l.q} = <b>${inr(l.p.price*l.q)}</b></div><div class="step"><button data-m="${l.p.id}">-</button><span>${l.q}</span><button data-p="${l.p.id}">+</button></div></div>`).join('')}
 <div class="chips" style="margin-top:8px"><button class="chip ${S.mode==='Pickup'?'on':''}" data-mo="Pickup">🏬 Pickup (free)</button><button class="chip ${S.mode==='Delivery'?'on':''}" data-mo="Delivery">🛵 Home delivery</button></div>
 ${S.mode==='Delivery'?`<label>Delivery address</label><textarea id="ad" rows="2">${esc(sv.addr||'')}</textarea><label>Delivery slot (today)</label><select id="sl">${cfg.slots.map(s=>`<option>${esc(s)}</option>`).join('')}</select>`:''}
 <div class="row2" style="margin-top:6px"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div>
 <p>Items ${inr(sub)}${S.mode==='Delivery'?` | Delivery ${fee?inr(fee):'free'}${fee?` <span class="muted">(free above ${inr(cfg.dfree)})</span>`:''}`:''}<br><b style="font-size:18px">Total ${inr(sub+fee)}</b></p><p class="muted">${esc(cfg.terms||'')}</p><p><button class="btn" id="go">Place order</button> <span id="msg" class="warn"></span></p></div>`;
 $('#back').onclick=e=>{e.preventDefault();S.co=false;render()};
 v.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const id=b.dataset.p;if((S.cart[id]||0)>=P(id).stock)alert('Only '+P(id).stock+' in stock');setQ(id,(S.cart[id]||0)+1);cartView(v)});
 v.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{setQ(b.dataset.m,(S.cart[b.dataset.m]||0)-1);cartView(v)});
 v.querySelectorAll('[data-mo]').forEach(b=>b.onclick=()=>{S.mode=b.dataset.mo;cartView(v)});
 $('#go').onclick=async()=>{$('#go').disabled=true;const r=await api('rt_order',{items:L.map(l=>({id:l.p.id,q:l.q})),mode:S.mode,addr:$('#ad')?$('#ad').value:'',slot:$('#sl')?$('#sl').value:'',name:$('#nm').value,phone:$('#ph').value});
  if(!r.ok){$('#msg').textContent=r.error;$('#go').disabled=false;if(r.code==='stock'){const b=await api('rt_boot');if(b.ok){S.b=b;L.forEach(l=>{const p=P(l.p.id);if(p&&S.cart[p.id]>p.stock)setQ(p.id,p.stock)});setTimeout(()=>cartView(v),1500)}}return}
  localStorage.setItem('gp_ro',JSON.stringify({ref:r.rec.ref,phone:r.rec.phone,name:r.rec.name,addr:r.rec.addr}));S.cart={};saveCart();S.co=false;S.tab='track';S.just=r.rec.ref;const b=await api('rt_boot');if(b.ok)S.b=b;render()};
}
/* ---------- track ---------- */
function trackView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Order number</label><input id="rf" placeholder="RO123456" value="${esc(sv.ref||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">Check</button></div></div></div><div id="res"></div>`;
 const card=r=>{const st=r.mode==='Delivery'?['Placed','Packed','Ready','Done']:['Placed','Packed','Ready','Done'],lab={Placed:'Placed',Packed:'Packed',Ready:r.mode==='Delivery'?'Out for delivery':'Ready for pickup',Done:r.mode==='Delivery'?'Delivered':'Collected'},i=st.indexOf(r.status);return `<div class="panel"><h3>Order ${esc(r.ref)} ${S.just===r.ref?'<span class="ok">received ✔</span>':''}</h3>${r.status==='Cancelled'?'<p class="warn"><b>This order is cancelled.</b></p>':`<div class="stepper">${st.map((s,k)=>`<div class="${k<i?'done':k===i?'on':''}">${lab[s]}</div>`).join('')}</div>`}<p>${r.items.map(x=>`${esc(x.n)} (${esc(x.unit)}) x ${x.q}`).join('<br>')}</p><p>${esc(r.mode)}${r.slot?' | '+esc(r.slot):''}${r.addr?'<br>'+esc(r.addr):''}<br>Total <b>${inr(r.total)}</b>${r.fee?` <span class="muted">(incl. delivery ${inr(r.fee)})</span>`:''} | Payment: <b class="${r.pay==='Paid'?'ok':''}">${esc(r.pay)}${r.pmode?' ('+esc(r.pmode)+')':''}</b></p><div id="pay"></div><div class="grp"><button class="btn sm alt" id="pr">Print bill</button><button class="btn sm alt" id="ro">Reorder</button>${r.status==='Placed'?'<button class="btn sm red" id="cx">Cancel order</button>':''}</div></div>`};
 const wire=r=>{const cfg=S.b.cfg;$('#pr').onclick=()=>printHTML(bill(r,cfg));$('#ro').onclick=()=>{let n=0;r.items.forEach(i=>{const p=P(i.id);if(p&&p.stock>0){setQ(i.id,Math.min(i.q,p.stock));n++}});if(!n){alert('These items are out of stock right now');return}S.tab='shop';S.co=true;render()};
  if($('#cx'))$('#cx').onclick=async()=>{if(!confirm('Cancel this order?'))return;const x=await api('rt_cancel',{ref:r.ref,phone:r.phone});if(x.ok){const b=await api('rt_boot');if(b.ok)S.b=b;go()}else alert(x.error)};
  const el=$('#pay');if(r.pay==='Paid'||r.status==='Cancelled')return;if(r.pay==='Reference submitted'){el.innerHTML=`<div class="note">Payment reference ${esc(r.utr)} sent. The shop will confirm it.</div>`;return}
  if(!cfg.upi){el.innerHTML=`<div class="note">Pay <b>${inr(r.total)}</b> in cash, card or UPI at ${r.mode==='Delivery'?'delivery':'pickup'}. UPI pay button appears here once the shop sets it up.</div>`;return}
  const link=`upi://pay?pa=${encodeURIComponent(cfg.upi)}&pn=${encodeURIComponent(cfg.upiName||cfg.name)}&am=${r.total}&cu=INR&tn=${encodeURIComponent(r.ref)}`;el.innerHTML=`<div class="note"><a class="btn sm" href="${link}">Pay ${inr(r.total)} by UPI</a><br>After paying, enter the UPI reference (UTR):<div class="row2"><div><input id="utr" placeholder="12 digit UTR"></div><div style="flex:0"><button class="btn sm" id="su">Send</button></div></div><span id="um" class="warn"></span></div>`;$('#su').onclick=async()=>{const x=await api('rt_payref',{ref:r.ref,phone:r.phone,utr:$('#utr').value});if(x.ok)go();else $('#um').textContent=x.error}};
 const go=async()=>{const res=$('#res');res.innerHTML='<p>Checking...</p>';const r=await api('rt_track',{ref:$('#rf').value.trim().toUpperCase(),phone:$('#ph').value});if(!r.ok){res.innerHTML=`<div class="panel warn">${esc(r.error)}</div>`;return}localStorage.setItem('gp_ro',JSON.stringify(Object.assign(saved()||{},{ref:r.rec.ref,phone:$('#ph').value,name:r.rec.name})));res.innerHTML=card(r.rec);wire(r.rec)};
 $('#go').onclick=go;if(sv.ref&&sv.phone)go();
}
/* ---------- assistant ---------- */
function askView(v){
 v.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chips">${['Is milk available?','Price of rice','What is low in stock?','Anything under 50?','Delivery charge?','Dairy items'].map(q=>`<button>${q}</button>`).join('')}</div><div class="chatin"><input id="qi" placeholder="Ask about items, price, stock, delivery, your order"><button class="btn" id="sd">Send</button></div></div>`;
 const draw=()=>{const c=$('#ch');c.innerHTML=(S.chat.length?S.chat:[{b:1,t:'Hi! Ask me if an item is in stock, its price, delivery charge, or send your order number (like RO123456) with your mobile.'}]).map(m=>`<div class="m ${m.b?'':'u'}">${esc(m.t)}</div>`).join('');c.scrollTop=c.scrollHeight};
 const send=async t=>{t=t.trim();if(!t)return;S.chat.push({t});$('#qi').value='';draw();let a;try{a=await answer(t)}catch(e){a='Sorry, I could not check that right now. Please try again.'}S.chat.push({b:1,t:a});draw()};
 v.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));$('#sd').onclick=()=>send($('#qi').value);$('#qi').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};draw();
}
const stk=p=>p.stock<=0?'out of stock':p.stock<=p.low?`only ${p.stock} left`:`in stock (${p.stock})`;
async function answer(t){
 const q=t.toLowerCase(),L=S.b.prods,c=S.b.cfg;
 const ref=t.match(/\b(RO\d{6}|RQ\d{6})\b/i);
 if(ref){const r=ref[1].toUpperCase(),sv=saved();const ph=(t.match(/\b\d{10}\b/)||[sv&&sv.phone])[0];if(!ph)return 'Please send the number with your 10 digit mobile, like: '+r+' 9876543210';if(r.startsWith('RO')){const x=await api('rt_track',{ref:r,phone:ph});if(!x.ok)return x.error;const b=x.rec;return `Order ${b.ref}: ${b.status}. ${b.items.map(i=>i.n+' x '+i.q).join(', ')}. ${b.mode}. Total ${inr(b.total)}, payment ${b.pay}.`}const x=await api('rt_rstat',{ref:r,phone:ph});if(!x.ok)return x.error;return `${x.rec.type} ${x.rec.ref}: ${x.rec.status}.${x.rec.reply?' Reply: '+x.rec.reply:''}`}
 if(/(deliver|delivery|shipping|charge)/.test(q))return `Home delivery costs ${inr(c.dfee)}, free above ${inr(c.dfree)}. Slots today: ${c.slots.join(', ')}. Pickup from the shop is free.`;
 if(/(return|refund|policy|terms|cancel)/.test(q))return c.terms+' You can cancel from My order while it is still Placed.';
 if(/(pay|upi|cash|card)/.test(q))return 'Pay by UPI, cash or card at pickup or delivery. If the shop has set up UPI, you get a pay button after ordering and can enter the reference.';
 if(/(contact|phone|call|number|open|timing)/.test(q))return `Call or WhatsApp +${c.phone}.`;
 if(/(low|running out|few left|last)/.test(q)){const x=L.filter(p=>p.stock>0&&p.stock<=p.low);return x.length?'Running low: '+x.map(p=>`${p.n} (${p.stock} left)`).join(', ')+'.':'Nothing is running low right now.'}
 if(/(out of stock|unavailable|not available|finished)/.test(q)){const x=L.filter(p=>p.stock<=0);return x.length?'Out of stock: '+x.map(p=>p.n).join(', ')+'.':'Everything is in stock.'}
 const words=q.replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2&&!/(the|and|any|you|have|get|can|for|are|how|much|what|price|cost|available|stock|there|buy|want|need|show|items|item|with|under|below|than|less)/.test(w));
 const num=(q.match(/(?:under|below|less than|within|upto|up to|max|<)\s*(?:rs\.?|₹)?\s*(\d+)/)||[])[1];
 const cat=[...new Set(L.map(p=>p.cat))].find(k=>q.includes(k.toLowerCase())||q.includes(k.toLowerCase().replace(/s$/,'')));
 let hit=L.filter(p=>words.some(w=>(p.n+' '+p.cat).toLowerCase().includes(w.replace(/s$/,''))));
 if(cat&&!hit.length)hit=L.filter(p=>p.cat===cat);
 if(num)hit=(hit.length?hit:L).filter(p=>p.price<=+num);
 if(hit.length){return hit.slice(0,8).map(p=>`${p.n} (${p.unit}) ${inr(p.price)}, ${stk(p)}`).join('; ')+'.'}
 if(num)return 'No item under '+inr(num)+'.';
 if(/(what|list|show|have|sell|categor)/.test(q))return 'We have: '+[...new Set(L.map(p=>p.cat))].join(', ')+'. Ask about any item, like "price of rice".';
 return 'I can check stock and price of any item, delivery charge, and your order status. Try "Is milk available?" or "Anything under 50?".';
}
/* ---------- requests ---------- */
function reqView(v){
 const sv=saved()||{},ty=S.rt||'enquiry';
 v.innerHTML=`<div class="panel"><h3>Send a message</h3><div class="chips">${[['enquiry','❓ Question'],['request','🛍️ Item request'],['feedback','👍 Feedback'],['complaint','⚠️ Complaint']].map(([k,l])=>`<button class="chip ${ty===k?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>
 <div class="row2"><div><label>Order number (optional)</label><input id="bk" value="${esc(sv.ref||'')}"></div></div><label>Message</label><textarea id="ms" rows="3" placeholder="${ty==='request'?'Please stock jaggery and ghee':ty==='complaint'?'Item was damaged':''}"></textarea>
 <div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><p><button class="btn" id="go">Submit</button> <span id="msg" class="warn"></span></p></div>
 <div class="panel"><h3>Check a message</h3><div class="row2"><div><input id="r2" placeholder="RQ123456"></div><div><input id="p2" inputmode="numeric" maxlength="10" placeholder="Mobile" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn alt" id="ck">Check</button></div></div><div id="st"></div></div>`;
 v.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{S.rt=b.dataset.k;reqView(v)});
 $('#go').onclick=async()=>{const r=await api('rt_req',{type:ty,order:$('#bk').value,msg:$('#ms').value,name:$('#nm').value,phone:$('#ph').value});if(!r.ok){$('#msg').textContent=r.error;return}localStorage.setItem('gp_ro',JSON.stringify(Object.assign(saved()||{},{phone:r.rec.phone,name:r.rec.name})));v.innerHTML=`<div class="panel"><h3 class="ok">Sent ✔</h3><p>Your reference is <b>${r.rec.ref}</b>. We will reply here. Check it any time with this number and your mobile.</p></div>`};
 $('#ck').onclick=async()=>{const r=await api('rt_rstat',{ref:$('#r2').value,phone:$('#p2').value});$('#st').innerHTML=r.ok?`<p><b>${esc(r.rec.type)}</b> ${esc(r.rec.ref)}: <b>${esc(r.rec.status)}</b>${r.rec.reply?'<br>Reply: '+esc(r.rec.reply):''}</p>`:`<p class="warn">${esc(r.error)}</p>`};
}
init();
