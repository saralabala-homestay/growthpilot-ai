const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const QS=new URLSearchParams(location.search);
const WANT_OWNER=QS.get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'property',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const IST=()=>new Date(Date.now()+19800000);
const iso=d=>d.toISOString().slice(0,10);
const todayISO=()=>iso(IST());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const fmtT=t=>{const [h,m]=t.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')};
const price=l=>l.kind==='Rent'?inr(l.price)+' / month':(l.price>=10000000?'₹'+(l.price/10000000).toFixed(2).replace(/\.?0+$/,'')+' crore':l.price>=100000?'₹'+(l.price/100000).toFixed(2).replace(/\.?0+$/,'')+' lakh':inr(l.price));
const S={b:null,tab:'ls',l:null,date:null,time:null,owner:false,d:null,otab:'vs',chat:[],f:{kind:'',type:'',max:0}};
const saved=()=>{try{return JSON.parse(localStorage.getItem('gp_pv')||'null')}catch(e){return null}};
function printHTML(h){const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}w.document.write('<html><head><title>Print</title><style>body{font-family:system-ui,sans-serif;font-size:14px;max-width:560px;margin:12px auto}hr{border:0;border-top:1px dashed #000}table{width:100%;border-collapse:collapse}td{padding:3px;border-bottom:1px solid #ddd}</style></head><body>'+h+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function tabsHTML(tabs,cur){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>`}
function sheet(l,cfg){return `<h2>${esc(l.t)}</h2><b>${esc(l.kind==='Rent'?'For rent':'For sale')} | ${price(l)}</b><br>${esc(l.type)}${l.bhk?' | '+l.bhk+' BHK':''} | ${l.area} sq ft | ${esc(l.loc)}<hr>${esc(l.desc)}<br><br>${(l.feat||[]).map(esc).join('<br>')}<hr><small>${esc(cfg.name)} | +${esc(cfg.phone)}</small>`}
function slip(r,cfg){return `<h2>${esc(cfg.name)}</h2><b>Site visit ${esc(r.ref)}</b><hr><table><tr><td>Property</td><td>${esc(r.lt)}</td></tr><tr><td>Place</td><td>${esc(r.loc)}</td></tr><tr><td>Date and time</td><td>${fmtD(r.date)}, ${fmtT(r.time)}</td></tr><tr><td>Visitor</td><td>${esc(r.name)} ${esc(r.phone)}</td></tr><tr><td>Status</td><td>${esc(r.status)}</td></tr></table><hr><small>${esc(cfg.terms||'')}</small>`}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const r=await api('pr_boot');if(!r.ok)throw 0;S.b=r;$('#rn').textContent=r.cfg.name}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the server. Please try again in a minute.</div>';return}
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('pr_dump');if(r.ok){S.owner=true;S.d=r}}
 if(WANT_OWNER&&!S.owner)return pinGate();
 if(S.owner){await loadScript('propertyo.js?v=1');return ownerInit()}
 render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>Owner login</h2><p>Enter your owner PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('pr_dump');if(r.ok)location.reload();else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
function render(){
 $('#who').innerHTML='<a class="btn sm" href="property.html?owner=1">Owner login</a>';
 const tabs=[['ls','Properties'],['track','My visit'],['ask','Ask assistant'],['req','Enquiry / offer']];
 $('#app').innerHTML=tabsHTML(tabs,S.tab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;S.l=null;render()});
 ({ls:lsView,track:trackView,ask:askView,req:reqView})[S.tab]($('#v'));
}
const stTag=l=>l.st==='Available'?'':`<span class="tag warn">${esc(l.st)}</span> `;
/* ---------- listings ---------- */
function lsView(v){
 if(S.l)return detailView(v);
 const f=S.f;
 v.innerHTML=`<div class="panel"><div class="chips">${[['','All'],['Sale','Buy'],['Rent','Rent']].map(([k,l])=>`<button class="chip ${f.kind===k?'on':''}" data-k="${k}">${l}</button>`).join('')}</div><div class="row2" style="margin-top:6px"><div><label>Type</label><select id="ty"><option value="">Any</option>${['Flat','House','Plot','Shop'].map(t=>`<option ${f.type===t?'selected':''}>${t}</option>`).join('')}</select></div><div><label>Search area</label><input id="q" placeholder="Salt Lake, 2 BHK"></div></div></div><div id="ls"></div>`;
 const draw=()=>{const q=$('#q').value.toLowerCase();f.type=$('#ty').value;const L=S.b.lst.filter(l=>(!f.kind||l.kind===f.kind)&&(!f.type||l.type===f.type)&&(!q||(l.t+l.loc+l.type+l.bhk+' bhk').toLowerCase().includes(q)));$('#ls').innerHTML=L.map(l=>`<div class="pk" data-l="${l.id}" style="${l.st!=='Available'?'opacity:.65':''}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b style="font-size:16px">${l.em} ${esc(l.t)}</b><br><span class="muted">${esc(l.loc)} | ${esc(l.type)}${l.bhk?' | '+l.bhk+' BHK':''} | ${l.area} sq ft</span><br>${stTag(l)}${(l.feat||[]).slice(0,3).map(a=>`<span class="am">${esc(a)}</span>`).join('')}</div><div style="text-align:right"><b style="font-size:18px">${price(l)}</b><br><span class="muted">${l.kind==='Rent'?'rent':'sale'}</span></div></div></div>`).join('')||'<div class="panel">No property matches. Try All or another area.</div>';$('#ls').querySelectorAll('.pk').forEach(c=>c.onclick=()=>{S.l=S.b.lst.find(p=>p.id===c.dataset.l);S.date=null;S.time=null;S.av=null;render()})};
 v.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{f.kind=b.dataset.k;lsView(v)});$('#q').oninput=draw;$('#ty').onchange=draw;draw();
}
async function detailView(v){
 const l=S.l,cfg=S.b.cfg,sv=saved()||{};
 if(!S.av&&l.st==='Available'){v.innerHTML='<p>Loading slots...</p>';const r=await api('pr_slots',{lid:l.id});S.av=r.ok?r.av:[]}
 const av=S.av||[];if(!S.date&&av.length){const d=av.find(x=>x.slots.some(s=>s.free));S.date=d?d.d:null}
 const day=av.find(x=>x.d===S.date);
 v.innerHTML=`<div class="panel"><a href="#" id="back">← All properties</a><h2 style="margin:6px 0">${l.em} ${esc(l.t)}</h2><p>${stTag(l)}<b style="font-size:20px">${price(l)}</b> <span class="muted">${l.kind==='Rent'?'rent':'for sale'}</span><br>${esc(l.type)}${l.bhk?' | '+l.bhk+' BHK':''} | ${l.area} sq ft | ${esc(l.loc)}</p><p>${esc(l.desc)}</p><p>${(l.feat||[]).map(a=>`<span class="am">${esc(a)}</span>`).join('')}</p><button class="btn sm alt" id="pi">Print details</button></div>
 ${l.st!=='Available'?`<div class="panel">This property is <b>${esc(l.st.toLowerCase())}</b>. Visits are closed. You can send an enquiry for similar homes.</div>`:`<div class="panel"><h3>Book a site visit (free)</h3><div class="cal">${av.map(x=>{const n=x.slots.filter(s=>s.free).length;return `<button class="cd ${n===0?'f0':n<=1?'f1':'ok'}" data-d="${x.d}" ${n===0?'disabled':''} style="${x.d===S.date?'outline:3px solid var(--c)':''}"><b>${new Date(x.d+'T00:00:00Z').getUTCDate()}</b>${fmtD(x.d).split(' ')[0]}<br>${n===0?'full':n+' free'}</button>`}).join('')}</div>
 ${day?`<p style="margin-top:10px"><b>${fmtD(day.d)}</b> pick a time</p><div>${day.slots.map(s=>`<button class="dp ${s.t===S.time?'sel':''} ${s.free?'':'fl'}" data-t="${s.t}" ${s.free?'':'disabled'}>${fmtT(s.t)}<br><b>${s.free?'Free':'Booked'}</b></button>`).join('')}</div>`:'<p class="muted">No free slots in the coming days. Send an enquiry.</p>'}
 ${S.time?`<div class="row2" style="margin-top:10px"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><label>Note (optional)</label><input id="nt" placeholder="Coming with family, need parking..."><p class="muted">${esc(cfg.terms||'')}</p><p><button class="btn" id="go">Book ${fmtD(S.date)}, ${fmtT(S.time)}</button> <span id="msg" class="warn"></span></p>`:''}</div>`}`;
 $('#back').onclick=e=>{e.preventDefault();S.l=null;render()};$('#pi').onclick=()=>printHTML(sheet(l,cfg));
 v.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{S.date=b.dataset.d;S.time=null;detailView(v)});
 v.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{S.time=b.dataset.t;detailView(v)});
 if($('#go'))$('#go').onclick=async()=>{$('#go').disabled=true;const r=await api('pr_book',{lid:l.id,date:S.date,time:S.time,name:$('#nm').value,phone:$('#ph').value,note:$('#nt').value});if(!r.ok){$('#msg').textContent=r.error;$('#go').disabled=false;if(r.code==='taken'){S.time=null;S.av=null;detailView(v)}return}localStorage.setItem('gp_pv',JSON.stringify({ref:r.rec.ref,phone:r.rec.phone,name:r.rec.name}));S.l=null;S.tab='track';S.just=r.rec.ref;render()}
}
/* ---------- track ---------- */
function trackView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Visit number</label><input id="rf" placeholder="PV123456" value="${esc(sv.ref||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">Check</button></div></div></div><div id="res"></div>`;
 const card=r=>{const st=['Requested','Confirmed','Done'],i=st.indexOf(r.status);return `<div class="panel"><h3>Visit ${esc(r.ref)} ${S.just===r.ref?'<span class="ok">received ✔</span>':''}</h3>${r.status==='Cancelled'?'<p class="warn"><b>This visit is cancelled.</b></p>':r.status==='No show'?'<p class="warn"><b>Marked as missed.</b> Book again if you still want to see it.</p>':`<div class="stepper">${st.map((s,k)=>`<div class="${k<i?'done':k===i?'on':''}">${s}</div>`).join('')}</div>`}<p><b>${esc(r.lt)}</b><br>${esc(r.loc)}<br>${fmtD(r.date)}, <b>${fmtT(r.time)}</b></p>${r.status==='Requested'?'<p class="note">Your slot is held. The agent will confirm it shortly.</p>':''}<div class="grp"><button class="btn sm alt" id="pr">Print slip</button>${['Requested','Confirmed'].includes(r.status)?'<button class="btn sm alt" id="mv">Change time</button><button class="btn sm red" id="cx">Cancel visit</button>':''}</div><div id="mvb"></div></div>`};
 const wire=r=>{const cfg=S.b.cfg;$('#pr').onclick=()=>printHTML(slip(r,cfg));if($('#cx'))$('#cx').onclick=async()=>{if(!confirm('Cancel this visit?'))return;const x=await api('pr_cancel',{ref:r.ref,phone:r.phone});if(x.ok)go();else alert(x.error)};
  if($('#mv'))$('#mv').onclick=async()=>{const a=await api('pr_slots',{lid:r.lid});const av=a.ok?a.av:[];$('#mvb').innerHTML=`<div class="note">Pick a new slot:<br>${av.map(d=>d.slots.filter(s=>s.free).map(s=>`<button class="dp" data-nd="${d.d}" data-nt="${s.t}">${fmtD(d.d)}<br>${fmtT(s.t)}</button>`).join('')).join('')||'No free slots'}</div>`;$('#mvb').querySelectorAll('[data-nd]').forEach(b=>b.onclick=async()=>{const x=await api('pr_move',{ref:r.ref,phone:r.phone,date:b.dataset.nd,time:b.dataset.nt});if(x.ok)go();else alert(x.error)})}};
 const go=async()=>{const res=$('#res');res.innerHTML='<p>Checking...</p>';const r=await api('pr_track',{ref:$('#rf').value.trim().toUpperCase(),phone:$('#ph').value});if(!r.ok){res.innerHTML=`<div class="panel warn">${esc(r.error)}</div>`;return}localStorage.setItem('gp_pv',JSON.stringify({ref:r.rec.ref,phone:$('#ph').value,name:r.rec.name}));res.innerHTML=card(r.rec);wire(r.rec)};
 $('#go').onclick=go;if(sv.ref&&sv.phone)go();
}
/* ---------- assistant ---------- */
const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function guess(d,mo){const T=todayISO(),y=+T.slice(0,4);let s=`${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(s<T)s=`${y+1}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;return s}
function parseDate(t){let m=t.match(/(\d{4}-\d{2}-\d{2})/);if(m)return m[1];m=t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s*)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/);if(m)return guess(+m[1],MON.indexOf(m[2]));m=t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2})\b/);if(m)return guess(+m[2],MON.indexOf(m[1]));if(/tomorrow/.test(t))return addDays(todayISO(),1);if(/today/.test(t))return todayISO();return null}
function askView(v){
 v.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chips">${['2 BHK for sale','Rent under 20000','Free visit slots for Salt Lake flat','Any plots?','Shop for rent','How to book a visit?'].map(q=>`<button>${q}</button>`).join('')}</div><div class="chatin"><input id="qi" placeholder="Ask about price, area, BHK, visit slots, your visit"><button class="btn" id="sd">Send</button></div></div>`;
 const draw=()=>{const c=$('#ch');c.innerHTML=(S.chat.length?S.chat:[{b:1,t:'Hi! Ask me about homes, plots and shops for sale or rent, price, size, and which visit slots are free. Or send your visit number (like PV123456) with your mobile.'}]).map(m=>`<div class="m ${m.b?'':'u'}">${esc(m.t)}</div>`).join('');c.scrollTop=c.scrollHeight};
 const send=async t=>{t=t.trim();if(!t)return;S.chat.push({t});$('#qi').value='';draw();let a;try{a=await answer(t)}catch(e){a='Sorry, I could not check that right now. Please try again.'}S.chat.push({b:1,t:a});draw()};
 v.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));$('#sd').onclick=()=>send($('#qi').value);$('#qi').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};draw();
}
const line=l=>`${l.t} (${l.loc}) ${price(l)}${l.st!=='Available'?' - '+l.st:''}`;
async function answer(t){
 const q=t.toLowerCase(),P=S.b.lst,c=S.b.cfg;
 const ref=t.match(/\b(PV\d{6}|PQ\d{6})\b/i);
 if(ref){const r=ref[1].toUpperCase(),sv=saved();const ph=(t.match(/\b\d{10}\b/)||[sv&&sv.phone])[0];if(!ph)return 'Please send the number with your 10 digit mobile, like: '+r+' 9876543210';if(r.startsWith('PV')){const x=await api('pr_track',{ref:r,phone:ph});if(!x.ok)return x.error;const b=x.rec;return `Visit ${b.ref}: ${b.status}. ${b.lt}, ${fmtD(b.date)} at ${fmtT(b.time)}.`}const x=await api('pr_rstat',{ref:r,phone:ph});if(!x.ok)return x.error;return `${x.rec.type} ${x.rec.ref}: ${x.rec.status}.${x.rec.reply?' Reply: '+x.rec.reply:''}`}
 if(/(how|steps).*(book|visit)|book.*visit|site visit/.test(q)&&!/(free|slot|available|when)/.test(q))return 'Open a property, pick a day and a free time, enter your name and mobile. Visits are free. You get a visit number to check status, change the time or cancel.';
 if(/(terms|policy|rules|deposit|documents)/.test(q))return c.terms;
 let L=P.filter(l=>l.st==='Available'||/(sold|rented|all)/.test(q));
 const area=P.find(l=>l.loc.toLowerCase().split(/[ ,]+/).some(w=>w.length>3&&!/kolkata|north|parganas/.test(w)&&q.includes(w)));
 const word=P.find(l=>q.split(/\W+/).some(w=>w.length>4&&l.t.toLowerCase().includes(w)&&!/flat|house|rent|sale|shop|plot|near|bhk/.test(w)));
 const target=area||word;
 const bhk=(q.match(/(\d)\s*bhk/)||[])[1];
 const num=(q.match(/(?:under|below|less than|within|upto|up to|max|<)\s*(?:rs\.?|₹)?\s*([\d.,]+)\s*(lakh|lac|l|crore|cr|k)?/)||[]);
 let max=0;if(num[1]){max=parseFloat(num[1].replace(/,/g,''));const u=num[2]||'';if(/crore|cr/.test(u))max*=1e7;else if(/lakh|lac|^l$/.test(u))max*=1e5;else if(u==='k')max*=1e3}
 if(/(slot|visit|see it|available|free|when|time)/.test(q)&&(target||bhk)||/(slot|free slots)/.test(q)){
  const lc=target||(bhk&&L.find(l=>l.bhk===+bhk))||L[0];if(!lc)return 'Tell me which property, for example "free slots for the Salt Lake flat".';
  if(lc.st!=='Available')return `${lc.t} is ${lc.st.toLowerCase()}, so visits are closed.`;
  const a=await api('pr_slots',{lid:lc.id});if(!a.ok)return 'Could not check slots now.';const d=parseDate(q);
  if(d){const x=a.av.find(z=>z.d===d);if(!x)return `${lc.t}: ${fmtD(d)} is not open for visits. Open days: ${a.av.slice(0,6).map(z=>fmtD(z.d)).join(', ')}.`;const fr=x.slots.filter(s=>s.free);return fr.length?`${lc.t} on ${fmtD(d)}: free at ${fr.map(s=>fmtT(s.t)).join(', ')}.`:`${lc.t} is fully booked on ${fmtD(d)}. Try ${a.av.filter(z=>z.slots.some(s=>s.free)).slice(0,3).map(z=>fmtD(z.d)).join(' or ')}.`}
  return `${lc.t}, next free slots: `+a.av.filter(z=>z.slots.some(s=>s.free)).slice(0,3).map(z=>`${fmtD(z.d)} ${z.slots.filter(s=>s.free).map(s=>fmtT(s.t)).join(', ')}`).join(' | ')+'.';
 }
 if(target&&!/(rent|sale|buy|under|below|bhk)/.test(q.replace(target.loc.toLowerCase(),''))||word){
  const l=word||target;return `${l.t}: ${price(l)} (${l.kind==='Rent'?'rent':'sale'}), ${l.type}${l.bhk?', '+l.bhk+' BHK':''}, ${l.area} sq ft, ${l.loc}. ${(l.feat||[]).join(', ')}. Status: ${l.st}.`}
 if(/\brent|rental|lease/.test(q))L=L.filter(l=>l.kind==='Rent');else if(/(buy|sale|purchase)/.test(q))L=L.filter(l=>l.kind==='Sale');
 if(/\bplot|land/.test(q))L=L.filter(l=>l.type==='Plot');if(/\bshop|office|commercial/.test(q))L=L.filter(l=>l.type==='Shop'||l.type==='Office');if(/\bflat|apartment/.test(q))L=L.filter(l=>l.type==='Flat');if(/\bhouse|villa/.test(q))L=L.filter(l=>l.type==='House');
 if(bhk)L=L.filter(l=>l.bhk===+bhk);if(max)L=L.filter(l=>l.price<=max);if(target&&area)L=L.filter(l=>l.loc===area.loc);
 if(bhk||max||/(rent|sale|buy|plot|land|shop|office|flat|house|list|show|have|cheap|property|properties|home)/.test(q)){if(/cheap|lowest/.test(q))L=L.slice().sort((a,b)=>a.price-b.price).slice(0,3);return L.length?L.map(line).join('; ')+'.':'No property matches that. Try a higher budget or another type.'}
 if(/(contact|phone|call|number)/.test(q))return `Call or WhatsApp +${c.phone}.`;
 if(/(offer|negotiat|bargain)/.test(q))return 'Use the Enquiry / offer tab, choose Offer, enter the property and your amount. You get a reference number to track the reply.';
 return 'I can help with price, size, BHK, area, free visit slots, offers and your visit status. Try "2 BHK for sale", "rent under 20000" or "free slots for the Salt Lake flat tomorrow".';
}
/* ---------- enquiry ---------- */
function reqView(v){
 const sv=saved()||{},ty=S.rt||'enquiry';
 v.innerHTML=`<div class="panel"><h3>Send a message</h3><div class="chips">${[['enquiry','❓ Enquiry'],['offer','💰 Make an offer'],['feedback','👍 Feedback']].map(([k,l])=>`<button class="chip ${ty===k?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>
 <div class="row2"><div><label>Property (optional)</label><select id="pg"><option value="">Not sure yet</option>${S.b.lst.map(p=>`<option value="${p.id}">${esc(p.t)}</option>`).join('')}</select></div>${ty==='offer'?'<div><label>Your offer (₹)</label><input id="am" type="number" inputmode="numeric"></div>':''}<div><label>Visit number (optional)</label><input id="bk" value="${esc(sv.ref||'')}"></div></div><label>Message</label><textarea id="ms" rows="3" placeholder="${ty==='offer'?'Ready to close this month':ty==='enquiry'?'Is the price negotiable? Is a loan available?':''}"></textarea>
 <div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><p><button class="btn" id="go">Submit</button> <span id="msg" class="warn"></span></p></div>
 <div class="panel"><h3>Check a message</h3><div class="row2"><div><input id="r2" placeholder="PQ123456"></div><div><input id="p2" inputmode="numeric" maxlength="10" placeholder="Mobile" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn alt" id="ck">Check</button></div></div><div id="st"></div></div>`;
 v.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{S.rt=b.dataset.k;reqView(v)});
 $('#go').onclick=async()=>{const lid=$('#pg').value,lp=S.b.lst.find(p=>p.id===lid);const r=await api('pr_req',{type:ty,lid,lt:lp?lp.t:'',visit:$('#bk').value,msg:$('#ms').value,name:$('#nm').value,phone:$('#ph').value,amount:ty==='offer'?$('#am').value:0});if(!r.ok){$('#msg').textContent=r.error;return}localStorage.setItem('gp_pv',JSON.stringify(Object.assign(saved()||{},{phone:r.rec.phone,name:r.rec.name})));v.innerHTML=`<div class="panel"><h3 class="ok">Sent ✔</h3><p>Your reference is <b>${r.rec.ref}</b>. We will reply here. Check it any time with this number and your mobile.</p></div>`};
 $('#ck').onclick=async()=>{const r=await api('pr_rstat',{ref:$('#r2').value,phone:$('#p2').value});$('#st').innerHTML=r.ok?`<p><b>${esc(r.rec.type)}</b> ${esc(r.rec.ref)}: <b>${esc(r.rec.status)}</b>${r.rec.reply?'<br>Reply: '+esc(r.rec.reply):''}</p>`:`<p class="warn">${esc(r.error)}</p>`};
}
init();
