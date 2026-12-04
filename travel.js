const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const QS=new URLSearchParams(location.search);
const WANT_OWNER=QS.get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'travel',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const IST=()=>new Date(Date.now()+19800000);
const iso=d=>d.toISOString().slice(0,10);
const todayISO=()=>iso(IST());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const S={b:null,tab:'pk',pk:null,dep:null,pax:2,owner:false,d:null,otab:'dep',chat:[],maxp:0};
const saved=()=>{try{return JSON.parse(localStorage.getItem('gp_tb')||'null')}catch(e){return null}};
function printHTML(h){const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}w.document.write('<html><head><title>Print</title><style>body{font-family:system-ui,sans-serif;font-size:14px;max-width:560px;margin:12px auto}hr{border:0;border-top:1px dashed #000}table{width:100%;border-collapse:collapse}td{padding:3px;border-bottom:1px solid #ddd}</style></head><body>'+h+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function tabsHTML(tabs,cur){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>`}
function itinHTML(p,cfg){return `<h2>${esc(p.n)}</h2><b>${p.days} day${p.days>1?'s':''} | ${inr(p.price)} per person</b><br>Pickup: ${esc(p.pick)}<hr><b>Itinerary</b><br>${(p.it||[]).map(x=>esc(x)).join('<br>')}<hr><b>Included:</b> ${(p.inc||[]).map(esc).join(', ')}<br><b>Not included:</b> ${(p.exc||[]).map(esc).join(', ')}<hr><small>${esc(cfg.terms||'')}<br>${esc(cfg.name)} | +${esc(cfg.phone)}</small>`}
function slip(r,cfg){return `<h2>${esc(cfg.name)}</h2><b>Booking ${esc(r.ref)}</b><hr><table><tr><td>Package</td><td>${esc(r.pn)}</td></tr><tr><td>Departure</td><td>${fmtD(r.dep)}</td></tr><tr><td>Travellers</td><td>${r.pax}</td></tr><tr><td>Lead traveller</td><td>${esc(r.name)} ${esc(r.phone)}</td></tr><tr><td><b>Total</b></td><td><b>${inr(r.total)}</b></td></tr><tr><td>Status / payment</td><td>${esc(r.status)} / ${esc(r.pay)}${r.mode?' ('+esc(r.mode)+')':''}</td></tr></table><hr><small>${esc(cfg.terms||'')}</small>`}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const r=await api('tr_boot');if(!r.ok)throw 0;S.b=r;$('#rn').textContent=r.cfg.name}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the server. Please try again in a minute.</div>';return}
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('tr_dump');if(r.ok){S.owner=true;S.d=r}}
 if(WANT_OWNER&&!S.owner)return pinGate();
 if(S.owner){await loadScript('travelo.js?v=1');return ownerInit()}
 render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>Owner login</h2><p>Enter your owner PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('tr_dump');if(r.ok)location.reload();else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
function render(){
 $('#who').innerHTML='<a class="btn sm" href="travel.html?owner=1">Owner login</a>';
 const tabs=[['pk','Tour packages'],['track','My booking'],['ask','Ask assistant'],['req','Enquiry / feedback']];
 $('#app').innerHTML=tabsHTML(tabs,S.tab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;S.pk=null;render()});
 ({pk:pkView,track:trackView,ask:askView,req:reqView})[S.tab]($('#v'));
}
const nextDep=p=>p.deps.find(d=>d.left>0);
/* ---------- packages ---------- */
function pkView(v){
 if(S.pk)return detailView(v);
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Search</label><input id="q" placeholder="Darjeeling, beach, 3 days"></div><div><label>Budget per person</label><select id="bd"><option value="0">Any</option>${[3000,5000,8000,10000,15000].map(n=>`<option value="${n}" ${S.maxp===n?'selected':''}>Up to ${inr(n)}</option>`).join('')}</select></div></div></div><div id="ls"></div>`;
 const draw=()=>{const q=$('#q').value.toLowerCase();S.maxp=+$('#bd').value;const L=S.b.pkgs.filter(p=>(!q||(p.n+p.dest+p.days+' days').toLowerCase().includes(q))&&(!S.maxp||p.price<=S.maxp));$('#ls').innerHTML=L.map(p=>`<div class="pk" data-p="${p.id}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b style="font-size:17px">${p.em} ${esc(p.n)}</b><br><span class="muted">${esc(p.dest)} | ${p.days} day${p.days>1?'s':''} | pickup ${esc(p.pick)}</span><br>${(p.inc||[]).slice(0,3).map(a=>`<span class="am">${esc(a)}</span>`).join('')}</div><div style="text-align:right"><b style="font-size:18px">${inr(p.price)}</b><br><span class="muted">per person</span></div></div><div style="margin-top:6px">${p.deps.slice(0,5).map(d=>`<span class="dp ${d.left===0?'fl':''}">${fmtD(d.d)} <b>${d.left===0?'full':d.left+' left'}</b></span>`).join('')||'<span class="muted">No dates open</span>'}</div></div>`).join('')||'<div class="panel">No package matches. Try a higher budget.</div>';$('#ls').querySelectorAll('.pk').forEach(c=>c.onclick=()=>{S.pk=S.b.pkgs.find(p=>p.id===c.dataset.p);S.dep=(nextDep(S.pk)||{}).d||null;render()})};
 $('#q').oninput=draw;$('#bd').onchange=draw;draw();
}
function detailView(v){
 const p=S.pk,cfg=S.b.cfg,sv=saved()||{},dp=p.deps.find(d=>d.d===S.dep);const left=dp?dp.left:0;if(S.pax>Math.max(1,Math.min(10,left)))S.pax=Math.max(1,Math.min(10,left));
 const sub=p.price*S.pax,gst=Math.round(sub*(cfg.gst||0))/100,tot=Math.round(sub+gst),adv=Math.round(tot*(cfg.advance||0)/100);
 v.innerHTML=`<div class="panel"><a href="#" id="back">← All packages</a><h2 style="margin:6px 0">${p.em} ${esc(p.n)}</h2><p>${esc(p.dest)} | ${p.days} day${p.days>1?'s':''} | <b>${inr(p.price)}</b> per person<br>Pickup: ${esc(p.pick)}</p><h3>Day by day</h3>${(p.it||[]).map(x=>`<div style="padding:4px 0;border-bottom:1px solid #eee">${esc(x)}</div>`).join('')}<p><b>Included:</b> ${(p.inc||[]).map(a=>`<span class="am">${esc(a)}</span>`).join('')}<br><b>Not included:</b> ${(p.exc||[]).map(a=>`<span class="am" style="background:#f1f3f5;color:#495057">${esc(a)}</span>`).join('')}</p><button class="btn sm alt" id="pi">Print itinerary</button></div>
 <div class="panel"><h3>Choose departure</h3>${p.deps.map(d=>`<button class="dp ${d.d===S.dep?'sel':''} ${d.left===0?'fl':''}" data-d="${d.d}" ${d.left===0?'disabled':''}>${fmtD(d.d)}<br><b>${d.left===0?'Full':d.left+' seats left'}</b></button>`).join('')||'<span class="muted">No dates open right now. Send an enquiry.</span>'}
 ${dp?`<div class="row2" style="margin-top:10px"><div><label>Travellers</label><div class="step" style="width:130px"><button id="mn">-</button><span>${S.pax}</span><button id="pl">+</button></div></div></div><p><b>Total ${inr(tot)}</b> <span class="muted">(${S.pax} x ${inr(p.price)}${cfg.gst?' + GST '+cfg.gst+'%':''})${adv?` | advance to confirm ${inr(adv)}`:''}</span></p><div class="row2"><div><label>Lead traveller name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><label>Note (optional)</label><input id="nt" placeholder="Veg meals, pickup from Howrah..."><p class="muted">${esc(cfg.terms||'')}</p><p><button class="btn" id="go">Confirm booking</button> <span id="msg" class="warn"></span></p>`:''}</div>`;
 $('#back').onclick=e=>{e.preventDefault();S.pk=null;render()};$('#pi').onclick=()=>printHTML(itinHTML(p,cfg));
 v.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{S.dep=b.dataset.d;detailView(v)});
 if(dp){$('#mn').onclick=()=>{S.pax=Math.max(1,S.pax-1);detailView(v)};$('#pl').onclick=()=>{if(S.pax<Math.min(10,left))S.pax++;else alert('Only '+left+' seats left on this date');detailView(v)};
 $('#go').onclick=async()=>{$('#go').disabled=true;const r=await api('tr_book',{pkg:p.id,dep:S.dep,pax:S.pax,name:$('#nm').value,phone:$('#ph').value,note:$('#nt').value});if(!r.ok){$('#msg').textContent=r.error;$('#go').disabled=false;if(r.code==='full'){const b=await api('tr_boot');if(b.ok){S.b=b;S.pk=b.pkgs.find(x=>x.id===p.id)}}return}localStorage.setItem('gp_tb',JSON.stringify({ref:r.rec.ref,phone:r.rec.phone,name:r.rec.name}));S.pk=null;S.tab='track';S.just=r.rec.ref;const b=await api('tr_boot');if(b.ok)S.b=b;render()}}
}
/* ---------- track ---------- */
function trackView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>Booking number</label><input id="rf" placeholder="TB123456" value="${esc(sv.ref||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">Check</button></div></div></div><div id="res"></div>`;
 const card=r=>{const st=['Booked','Confirmed','Completed'],i=st.indexOf(r.status),cfg=S.b.cfg;return `<div class="panel"><h3>Booking ${esc(r.ref)} ${S.just===r.ref?'<span class="ok">received ✔</span>':''}</h3>${r.status==='Cancelled'?'<p class="warn"><b>This booking is cancelled.</b></p>':`<div class="stepper">${st.map((s,k)=>`<div class="${k<i?'done':k===i?'on':''}">${s}</div>`).join('')}</div>`}<p><b>${esc(r.pn)}</b> (${r.days} day${r.days>1?'s':''})<br>Departure ${fmtD(r.dep)} | ${r.pax} traveller${r.pax>1?'s':''}<br>Total <b>${inr(r.total)}</b> | Payment: <b class="${r.pay==='Paid'?'ok':''}">${esc(r.pay)}${r.mode?' ('+esc(r.mode)+')':''}</b></p><div id="pay"></div><div class="grp"><button class="btn sm alt" id="pr">Print slip</button><button class="btn sm alt" id="pi">Print itinerary</button>${['Booked','Confirmed'].includes(r.status)?'<button class="btn sm red" id="cx">Cancel booking</button>':''}</div><p class="muted">${esc(cfg.terms||'')}</p></div>`};
 const wire=r=>{const cfg=S.b.cfg;$('#pr').onclick=()=>printHTML(slip(r,cfg));$('#pi').onclick=()=>{const p=S.b.pkgs.find(x=>x.id===r.pkg);if(p)printHTML(itinHTML(p,cfg));else alert('Itinerary not available')};if($('#cx'))$('#cx').onclick=async()=>{if(!confirm('Cancel this booking?'))return;const x=await api('tr_cancel',{ref:r.ref,phone:r.phone});if(x.ok)go();else alert(x.error)};
  const el=$('#pay');if(r.pay==='Paid'||r.status==='Cancelled')return;if(r.pay==='Reference submitted'){el.innerHTML=`<div class="note">Payment reference ${esc(r.utr)} sent. The operator will confirm it.</div>`;return}
  const amt=r.adv||r.total;if(!cfg.upi){el.innerHTML=`<div class="note">${r.adv?`Advance to confirm: <b>${inr(r.adv)}</b>. `:''}Pay at the office or by UPI. The operator will share UPI details here once they are set.</div>`;return}
  const link=`upi://pay?pa=${encodeURIComponent(cfg.upi)}&pn=${encodeURIComponent(cfg.upiName||cfg.name)}&am=${amt}&cu=INR&tn=${encodeURIComponent(r.ref)}`;el.innerHTML=`<div class="note"><a class="btn sm" href="${link}">Pay ${inr(amt)} by UPI</a> <span class="muted">${r.adv?'advance, balance before departure':'full amount'}</span><br>After paying, enter the UPI reference (UTR):<div class="row2"><div><input id="utr" placeholder="12 digit UTR"></div><div style="flex:0"><button class="btn sm" id="su">Send</button></div></div><span id="um" class="warn"></span></div>`;$('#su').onclick=async()=>{const x=await api('tr_payref',{ref:r.ref,phone:r.phone,utr:$('#utr').value});if(x.ok)go();else $('#um').textContent=x.error}};
 const go=async()=>{const res=$('#res');res.innerHTML='<p>Checking...</p>';const r=await api('tr_track',{ref:$('#rf').value.trim().toUpperCase(),phone:$('#ph').value});if(!r.ok){res.innerHTML=`<div class="panel warn">${esc(r.error)}</div>`;return}localStorage.setItem('gp_tb',JSON.stringify({ref:r.rec.ref,phone:$('#ph').value,name:r.rec.name}));res.innerHTML=card(r.rec);wire(r.rec)};
 $('#go').onclick=go;if(sv.ref&&sv.phone)go();
}
/* ---------- assistant ---------- */
const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function guess(d,mo){const T=todayISO(),y=+T.slice(0,4);let s=`${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(s<T)s=`${y+1}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;return s}
function parseDate(t){let m=t.match(/(\d{4}-\d{2}-\d{2})/);if(m)return m[1];m=t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s*)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/);if(m)return guess(+m[1],MON.indexOf(m[2]));m=t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2})\b/);if(m)return guess(+m[2],MON.indexOf(m[1]));if(/tomorrow/.test(t))return addDays(todayISO(),1);return null}
function askView(v){
 v.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chips">${['Packages under 8000?','Next trip to Darjeeling?','What is included in Sundarbans?','Weekend trips?','3 day tours','Cancellation policy'].map(q=>`<button>${q}</button>`).join('')}</div><div class="chatin"><input id="qi" placeholder="Ask about packages, dates, seats, price, your booking"><button class="btn" id="sd">Send</button></div></div>`;
 const draw=()=>{const c=$('#ch');c.innerHTML=(S.chat.length?S.chat:[{b:1,t:'Hi! Ask me about tour packages, price, dates and seats left, what is included, or send your booking number (like TB123456) with your mobile.'}]).map(m=>`<div class="m ${m.b?'':'u'}">${esc(m.t)}</div>`).join('');c.scrollTop=c.scrollHeight};
 const send=async t=>{t=t.trim();if(!t)return;S.chat.push({t});$('#qi').value='';draw();let a;try{a=await answer(t)}catch(e){a='Sorry, I could not check that right now. Please try again.'}S.chat.push({b:1,t:a});draw()};
 v.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>send(b.textContent));$('#sd').onclick=()=>send($('#qi').value);$('#qi').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};draw();
}
async function answer(t){
 const q=t.toLowerCase(),P=S.b.pkgs,c=S.b.cfg;
 const ref=t.match(/\b(TB\d{6}|TQ\d{6})\b/i);
 if(ref){const r=ref[1].toUpperCase(),sv=saved();const ph=(t.match(/\b\d{10}\b/)||[sv&&sv.phone])[0];if(!ph)return 'Please send the number with your 10 digit mobile, like: '+r+' 9876543210';if(r.startsWith('TB')){const x=await api('tr_track',{ref:r,phone:ph});if(!x.ok)return x.error;const b=x.rec;return `Booking ${b.ref}: ${b.status}. ${b.pn}, departs ${fmtD(b.dep)}, ${b.pax} traveller(s). Total ${inr(b.total)}, payment ${b.pay}.`}const x=await api('tr_rstat',{ref:r,phone:ph});if(!x.ok)return x.error;return `${x.rec.type} ${x.rec.ref}: ${x.rec.status}.${x.rec.reply?' Reply: '+x.rec.reply:''}`}
 if(/(cancel|refund|policy|terms)/.test(q))return c.terms;
 const pk=P.find(p=>q.includes(p.dest.toLowerCase())||q.includes(p.n.toLowerCase())||q.split(/\W+/).some(w=>w.length>4&&p.n.toLowerCase().includes(w)));
 const pax=+((q.match(/(\d{1,2})\s*(?:people|persons|travellers|travelers|pax|adults|seats|of us)/)||[])[1])||0;
 if(pk){
  if(/(includ|cover|meal|hotel|stay|food|exclude)/.test(q))return `${pk.n} includes: ${pk.inc.join(', ')}. Not included: ${pk.exc.join(', ')}.`;
  if(/(itinerary|plan|day|visit|see|places)/.test(q)&&!/(next|date|seat)/.test(q))return pk.it.join('\n');
  if(/(pick|meet|start from|where)/.test(q))return `Pickup for ${pk.n}: ${pk.pick}.`;
  const d=parseDate(q);if(d){const x=pk.deps.find(z=>z.d===d);return x?`${pk.n} on ${fmtD(d)}: ${x.left?x.left+' seats left of '+x.seats:'full'}${pax&&x.left?(pax<=x.left?`, enough for ${pax}`:`, not enough for ${pax}`):''}.`:`${pk.n} does not depart on ${fmtD(d)}. Dates: ${pk.deps.slice(0,6).map(z=>fmtD(z.d)).join(', ')}.`}
  const ok=pk.deps.filter(z=>z.left>0&&(!pax||z.left>=pax));if(/(next|date|when|seat|available|depart)/.test(q)||pax)return ok.length?`${pk.n}, ${inr(pk.price)} per person. ${ok.slice(0,5).map(z=>`${fmtD(z.d)}: ${z.left} seats`).join(' | ')}.`:`No departure has ${pax||'any'} seat${pax>1?'s':''} free. Send an enquiry and we will try to add a date.`;
  return `${pk.n}: ${pk.days} day${pk.days>1?'s':''}, ${inr(pk.price)} per person. Next date ${pk.deps[0]?fmtD(pk.deps[0].d)+' ('+pk.deps[0].left+' left)':'to be announced'}. Ask about dates, what is included, itinerary or pickup.`}
 const num=(q.match(/(?:under|below|less than|within|upto|up to|max|<)\s*(?:rs\.?|₹)?\s*(\d+)/)||[])[1];const days=(q.match(/(\d{1,2})\s*(?:day|night)/)||[])[1];
 let L=P.slice();if(num)L=L.filter(p=>p.price<=+num);if(days)L=L.filter(p=>p.days===+days);
 if(/weekend/.test(q))L=L.filter(p=>p.days<=3);if(/(beach|sea)/.test(q))L=L.filter(p=>/digha|sea|beach/i.test(p.n+p.dest));if(/(hill|mountain|snow)/.test(q))L=L.filter(p=>/darjeeling|sikkim|gangtok|hill/i.test(p.n+p.dest));
 if(num||days||/(weekend|beach|sea|hill|mountain|package|tour|trip|cheap|budget|list|what|show|have|best)/.test(q)){if(/cheap|budget|lowest/.test(q))L=L.slice().sort((a,b)=>a.price-b.price).slice(0,3);return L.length?'Packages: '+L.map(p=>`${p.n} (${p.days}d) ${inr(p.price)}, next ${p.deps[0]?fmtD(p.deps[0].d):'TBA'}`).join('; ')+'.':'No package matches that. Try a higher budget or a different length.'}
 if(/(pay|upi|advance)/.test(q))return `Pay ${c.advance}% advance by UPI to confirm, balance before departure. After booking you get a UPI pay button and can enter your reference.`;
 if(/(contact|phone|call)/.test(q))return `Call or WhatsApp +${c.phone}.`;
 return 'I can help with packages, price, dates, seats left, what is included, itinerary, pickup point, cancellation and your booking status. Try "Darjeeling next date for 4 people" or "tours under 8000".';
}
/* ---------- enquiry ---------- */
function reqView(v){
 const sv=saved()||{},ty=S.rt||'enquiry';
 v.innerHTML=`<div class="panel"><h3>Send a message</h3><div class="chips">${[['enquiry','❓ Enquiry'],['feedback','👍 Feedback'],['complaint','⚠️ Complaint']].map(([k,l])=>`<button class="chip ${ty===k?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>
 <div ${ty==='feedback'?'':'style="display:none"'}><label>Rating</label><select id="rating">${[5,4,3,2,1].map(n=>`<option value="${n}">${'★'.repeat(n)}${'☆'.repeat(5-n)}</option>`).join('')}</select></div>
 <div class="row2"><div><label>Package (optional)</label><select id="pg"><option value="">Not sure yet</option>${S.b.pkgs.map(p=>`<option>${esc(p.n)}</option>`).join('')}</select></div><div><label>Booking number (optional)</label><input id="bk" value="${esc(sv.ref||'')}"></div></div><label>Message</label><textarea id="ms" rows="3" placeholder="${ty==='enquiry'?'Group of 8 in January, can you arrange a date?':''}"></textarea>
 <div class="row2"><div><label>Your name</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><p><button class="btn" id="go">Submit</button> <span id="msg" class="warn"></span></p></div>
 <div class="panel"><h3>Check a message</h3><div class="row2"><div><input id="r2" placeholder="TQ123456"></div><div><input id="p2" inputmode="numeric" maxlength="10" placeholder="Mobile" value="${esc(sv.phone||'')}"></div><div style="flex:0"><button class="btn alt" id="ck">Check</button></div></div><div id="st"></div></div>`;
 v.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{S.rt=b.dataset.k;reqView(v)});
 $('#go').onclick=async()=>{const r=await api('tr_req',{type:ty,pkg:$('#pg').value,booking:$('#bk').value,msg:$('#ms').value,name:$('#nm').value,phone:$('#ph').value,rating:ty==='feedback'?$('#rating').value:0});if(!r.ok){$('#msg').textContent=r.error;return}localStorage.setItem('gp_tb',JSON.stringify(Object.assign(saved()||{},{phone:r.rec.phone,name:r.rec.name})));v.innerHTML=`<div class="panel"><h3 class="ok">Sent ✔</h3><p>Your reference is <b>${r.rec.ref}</b>. We will reply here. Check it any time with this number and your mobile.</p></div>`};
 $('#ck').onclick=async()=>{const r=await api('tr_rstat',{ref:$('#r2').value,phone:$('#p2').value});$('#st').innerHTML=r.ok?`<p><b>${esc(r.rec.type)}</b> ${esc(r.rec.ref)}: <b>${esc(r.rec.status)}</b>${r.rec.reply?'<br>Reply: '+esc(r.rec.reply):''}</p>`:`<p class="warn">${esc(r.error)}</p>`};
}
init();
