const id=new URLSearchParams(location.search).get('p')||'stay';
const P=PRODUCTS[id];const app=document.getElementById('app');

if(!P){app.innerHTML='<p>Unknown product. <a href="./">Back</a></p>';throw 0}
document.title=P.name+' - GrowthPilot AI demo';
const API=(typeof API_URL!=='undefined'&&API_URL)?API_URL:'';
let apiOn=!!API;
const PIN=()=>sessionStorage.getItem('gp_pin')||'';
async function api(action,extra){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:id,pin:PIN()},extra||{}))});return r.json()}
const K=s=>'gp_'+id+'_'+s;
let cfg={wa:'916362791270',upi:'',name:'GrowthPilot AI'},srvKb=[],srvState={},counters={asked:0,ok:0,unk:{}};
const load=(s,d)=>{if(apiOn&&(s==='kb'))return srvKb;if(apiOn&&s!=='recs'&&s!=='log')return srvState[s]??d;try{return JSON.parse(localStorage.getItem(K(s)))??d}catch(e){return d}};
const save=(s,v)=>{if(apiOn){if(s==='kb')return api('setkb',{value:v}).then(()=>srvKb=v);if(s==='recs'||s==='log')return;srvState[s]=v;return api('setstate',{key:s,value:v})}localStorage.setItem(K(s),JSON.stringify(v))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+Number(n).toLocaleString('en-IN');
let recs=apiOn?[]:load('recs',[]),log=apiOn?[]:load('log',[]);
let tab=new URLSearchParams(location.search).get('t')||'assistant';
const PAYS=['Awaiting payment','Reference submitted','Payment confirmed','Not received'];
async function addRec(r){r.id=String(Date.now())+Math.floor(Math.random()*1000);r.at=new Date().toISOString();r.status=P.flow[0];if(P.score)r.score=score(r);
 if(r.amount&&P.pay&&+r.amount>0)r.pay_status=PAYS[0];
 if(apiOn){const x=await api('add',{rec:r,first:P.flow[0],score:r.score});if(!x.ok)throw new Error(x.error||'failed');r.id=x.id;if(isOwner)recs.unshift(r);return r}
 recs.unshift(r);save('recs',recs);return r}
function score(r){let s=0;const b=+r.budget||0,v=+r.volume||0;if(b>=1000000||v>=100)s+=40;else if(b>=100000||v>=20)s+=25;else if(b>0||v>0)s+=10;
 if(['This week'].includes(r.urgent)||r.visit)s+=30;else if(r.urgent==='This month')s+=15;
 if(['Distributor','Dealer','Buy'].includes(r.type))s+=20;if(/^\d{10}$/.test(r.phone||''))s+=10;return Math.min(s,100)}
function chatAnswer(q){const t=q.toLowerCase();let best=null,bs=0;
 load('kb',[]).concat(P.kb).forEach(e=>{const s=e.k.filter(k=>t.includes(k)).length;if(s>bs){bs=s;best=e}});
 return best&&bs>0?{a:best.a,ok:true}:{a:"I am not sure about that, so I have passed your question to our team. They will reply. You can also leave your phone number in the Enquiry tab.",ok:false}}
const PUBLIC_TOOLS=['match','routes','checklist'];
const G=(k,d)=>{try{return JSON.parse(localStorage.getItem('gp_'+k))??d}catch(e){return d}};
const GS=(k,v)=>localStorage.setItem('gp_'+k,JSON.stringify(v));
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const wantOwner=new URLSearchParams(location.search).get('owner')==='1';
let isOwner=false;
const waNum=()=>apiOn?cfg.wa:G('wa','916362791270');
const upiId=()=>apiOn?cfg.upi:G('upi','');
async function sha(t){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('gp:'+t));return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function loadOwner(){const x=await api('dump');if(!x.ok)throw new Error(x.error);recs=x.recs;srvState=x.state;counters=x.counters;srvKb=x.kb;cfg=Object.assign(cfg,x.cfg||{})}
function pinGate(){
 const has=apiOn||!!G('pin',null);app.style.setProperty('--c',P.color);
 app.innerHTML=`<div class="panel" style="max-width:380px;margin:30px auto"><h2>${P.icon} Owner login</h2><p>${has?'Enter your owner PIN.':'First time: set an owner PIN (6 or more digits). Keep it private.'}</p>
 <input id="pin" type="password" inputmode="numeric" placeholder="PIN" autocomplete="off">${has?'':'<input id="pin2" type="password" inputmode="numeric" placeholder="Repeat PIN" style="margin-top:8px">'}<p><button class="btn" id="go">${has?'Sign in':'Set PIN'}</button> <a class="btn alt" href="product.html?p=${id}">Customer view</a></p><div id="pm" class="warn"></div>
 <div class="note">${apiOn?'Owner access is checked on the server. Too many wrong PINs lock it for 10 minutes.':'Demo security: the PIN is checked in this browser only.'}</div></div>`;
 const fin=()=>{sessionStorage.setItem('gp_owner','1');isOwner=true;tab='records';render()};
 document.getElementById('go').onclick=async()=>{const p=pin.value,m=document.getElementById('pm');
  if(apiOn){m.textContent='Checking...';try{sessionStorage.setItem('gp_pin',p);const x=await api('verify');if(!x.ok){sessionStorage.removeItem('gp_pin');return m.textContent=x.error==='bad pin'?'Wrong PIN (or locked for 10 minutes after 5 tries).':'Error: '+x.error}await loadOwner();fin()}catch(e){sessionStorage.removeItem('gp_pin');m.textContent='Could not reach the server. Try again.'}return}
  if(has){if(await sha(p)===G('pin'))fin();else m.textContent='Wrong PIN.'}
  else{if(!/^\d{6,}$/.test(p))return m.textContent='Use 6 or more digits.';if(p!==pin2.value)return m.textContent='PINs do not match.';GS('pin',await sha(p));fin()}}}
function render(){
 if(wantOwner&&!isOwner)return pinGate();
 const tabs=[['assistant','Assistant'],['form','Enquiry']];
 (P.tools||[]).forEach((t,i)=>{if(PUBLIC_TOOLS.includes(t.t)||isOwner)tabs.push(['tool'+i,t.title+(isOwner&&!PUBLIC_TOOLS.includes(t.t)?' (owner)':'')])});
 if(isOwner){tabs.splice(2,0,['records','Records ('+recs.length+')']);tabs.push(['report','Report'],['answers','Assistant answers'],['settings','Settings'])}
 if(!tabs.find(t=>t[0]===tab))tab='assistant';
 app.style.setProperty('--c',P.color);
 const bar=isOwner?`<div class="note" style="background:#e7f5ff">Owner view${apiOn?' (shared data)':' (this browser only)'}. <a href="product.html?p=${id}">Customer view</a> | <a href="#" id="lo">Log out</a></div>`:`<div style="text-align:right"><a class="btn" id="olog" href="product.html?p=${id}&owner=1" style="display:inline-block;padding:6px 12px;border:1px solid var(--c);border-radius:8px;font-size:13px;text-decoration:none">Owner login</a></div>`;
 app.innerHTML=`<div style="--c:${P.color}">${bar}<h1 style="margin-bottom:2px">${P.icon} ${P.name}</h1><div style="color:#556">${P.aud}</div><p>${P.intro}</p>
 <div class="tabs">${tabs.map(([k,l])=>`<button data-t="${k}" class="${tab===k?'on':''}">${esc(l)}</button>`).join('')}</div><div id="body"></div>
 <div class="note">Demo with sample data. The assistant uses a fixed knowledge list, not a live AI model, and hands unknown questions to a person. Important decisions stay with people.</div></div>`;
 const lo=document.getElementById('lo');if(lo)lo.onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_owner');sessionStorage.removeItem('gp_pin');location.href='product.html?p='+id};
 app.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;render()});
 const body=document.getElementById('body');
 if(tab==='assistant')assistant(body);else if(tab==='form')formTab(body);else if(tab==='records'&&isOwner)records(body);
 else if(tab==='report'&&isOwner)report(body);else if(tab==='answers'&&isOwner)answers(body);else if(tab==='settings'&&isOwner)settings(body);
 else if(tab.startsWith('tool')){const t=P.tools[+tab.slice(4)];TOOLS[t.t](body,t,+tab.slice(4))}}
function answers(b){const kb=load('kb',[]).slice();
 b.innerHTML=`<div class="panel"><h3>Assistant answers</h3><p class="note">Add your own answers. If a customer's question contains any of the keywords, the assistant gives your answer first.</p>
 <div class="row"><div><label>Keywords (comma separated)</label><input id="ak" placeholder="parking, car"></div><div><label>Answer</label><input id="aa" placeholder="Parking is free for guests."></div></div><p><button class="btn" id="ad">Add answer</button></p>
 <table><tr><th>Keywords</th><th>Answer</th><th></th></tr>${kb.map((e,i)=>`<tr><td>${esc(e.k.join(', '))}</td><td>${esc(e.a)}</td><td><button class="btn alt sm" data-x="${i}">✕</button></td></tr>`).join('')||'<tr><td colspan=3>No custom answers yet.</td></tr>'}</table>
 <p class="note">Built-in answers: ${P.kb.map(e=>esc(e.k[0])).join(', ')}</p></div>`;
 document.getElementById('ad').onclick=async()=>{const k=ak.value.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean),a=aa.value.trim();if(!k.length||!a)return;kb.push({k:k.slice(0,8),a:a.slice(0,300)});await save('kb',kb);answers(b)};
 b.querySelectorAll('[data-x]').forEach(x=>x.onclick=async()=>{kb.splice(+x.dataset.x,1);await save('kb',kb);answers(b)})}
function settings(b){
 b.innerHTML=`<div class="panel"><h3>Settings ${apiOn?'<span class="tag">shared across all 9 products</span>':''}</h3><label>WhatsApp number that receives enquiries (country code, digits only)</label><input id="sw" value="${esc(waNum())}">
 ${P.pay?`<label>UPI ID that receives payments (for example name@bank)</label><input id="su" value="${esc(upiId())}" placeholder="name@bank"><label>Name shown on the UPI payment</label><input id="sn" value="${esc(cfg.name||'')}">`:''}
 <p><button class="btn" id="ss">Save</button></p>
 <h4>Change owner PIN</h4><div class="row"><input id="p1" type="password" inputmode="numeric" placeholder="New PIN (6-12 digits)"><input id="p2" type="password" inputmode="numeric" placeholder="Repeat"></div><p><button class="btn alt" id="sp">Change PIN</button></p><div id="sm"></div></div>`;
 const say=(t,c)=>sm.innerHTML='<p class="'+c+'">'+t+'</p>';
 document.getElementById('ss').onclick=async()=>{const v=sw.value.replace(/\D/g,'');if(v.length<10)return say('Enter a valid number.','warn');
  const u=P.pay?su.value.trim():upiId();if(P.pay&&u&&!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(u))return say('UPI ID looks wrong (example: name@bank).','warn');
  const nm=P.pay?sn.value.trim().slice(0,40):cfg.name;
  if(apiOn){const x=await api('setcfg',{value:{wa:v,upi:u,name:nm}});if(!x.ok)return say('Could not save: '+x.error,'warn');cfg={wa:v,upi:u,name:nm}}else{GS('wa',v);GS('upi',u);cfg.name=nm;GS('upiname',nm)}say('Saved.','ok')};
 document.getElementById('sp').onclick=async()=>{if(!/^\d{6,12}$/.test(p1.value)||p1.value!==p2.value)return say('PINs must match and be 6-12 digits.','warn');
  if(apiOn){const x=await api('setpin',{newpin:p1.value});if(!x.ok)return say(x.error,'warn');sessionStorage.setItem('gp_pin',p1.value)}else GS('pin',await sha(p1.value));say('PIN changed.','ok')}}
let chat=[];
function assistant(b){
 if(!chat.length)chat=[{u:0,t:'Hello! I am the '+P.name+' assistant. Ask me a question.'}];
 b.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chatin"><input id="q" placeholder="Type your question"><button class="btn" id="s">Send</button></div>
 <div style="margin-top:8px">${P.kb.slice(0,3).map(e=>`<button class="btn alt sm sg">${esc(e.k[0])}</button> `).join('')}</div></div>`;
 const ch=document.getElementById('ch');const draw=()=>{ch.innerHTML=chat.map(m=>`<div class="msg ${m.u?'u':'b'}">${esc(m.t)}</div>`).join('');ch.scrollTop=1e6};draw();
 const send=t=>{t=t.trim().slice(0,200);if(!t)return;chat.push({u:1,t});const r=chatAnswer(t);chat.push({u:0,t:r.a});
  if(apiOn){api('logq',{ok:r.ok,q:t}).catch(()=>{});if(!r.ok)api('add',{rec:{name:'(chat)',type:'Escalated question',note:t},first:P.flow[0]}).catch(()=>{})}
  else{log.push({q:t,ok:r.ok,at:Date.now()});save('log',log);if(!r.ok)addRec({name:'(chat)',phone:'',type:'Escalated question',note:t})}
  draw();document.getElementById('q').value=''};
 document.getElementById('s').onclick=()=>send(document.getElementById('q').value);
 document.getElementById('q').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};
 b.querySelectorAll('.sg').forEach(x=>x.onclick=()=>send(x.textContent))}
function payPanel(r){const u=upiId();
 if(!u)return '<p class="note">Payment: the owner will share payment details with you on WhatsApp.</p>';
 const nm=cfg.name||G('upiname','')||'Payee';const link='upi://pay?pa='+encodeURIComponent(u)+'&pn='+encodeURIComponent(nm)+'&am='+encodeURIComponent(r.amount)+'&cu=INR&tn='+encodeURIComponent(P.name.split(' ')[0]+' '+String(r.id).slice(-5));
 return `<div class="panel" style="border:2px solid ${P.color}"><h3>Pay ${inr(r.amount)} by UPI</h3><p>Pay to <b>${esc(u)}</b> (${esc(nm)}). On a phone, tap the button to open your UPI app. On a computer, pay to the UPI ID above from your phone.</p>
 <p><a class="btn" href="${link}">Pay with UPI app</a></p><label>After paying, enter the UPI reference / UTR number</label><input id="pref" placeholder="12 digit UTR"><p><button class="btn alt" id="pdone">I have paid</button></p><div id="pmsg"></div>
 <p class="note">Your booking is confirmed only after the owner checks the payment.</p></div>`}
function formTab(b){const f=P.form;const fields=f.fields.concat(P.pay?[['amount','Amount to pay now (₹), 0 if none','number']]:[]);
 b.innerHTML=`<div class="panel"><h3>${esc(f.title)}</h3><div class="row">${fields.map(([k,l,t,o])=>`<div><label>${esc(l)}</label>${t==='select'?`<select data-k="${k}">${o.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`:`<input data-k="${k}" type="${t}"${t==='number'?' min="0"':''}>`}</div>`).join('')}</div>
 <p><button class="btn" id="sv">Save enquiry</button> <a class="btn wa" id="wa" target="_blank" rel="noopener">Send on WhatsApp</a></p><div id="msg"></div><div id="payarea"></div></div>`;
 const get=()=>{const r={};b.querySelectorAll('[data-k]').forEach(i=>r[i.dataset.k]=i.value.trim().slice(0,300));return r};
 const valid=r=>/^\d{10}$/.test(r.phone)&&r.name;
 const upd=()=>{const r=get();const ok=valid(r);document.getElementById('sv').disabled=!ok;const w=document.getElementById('wa');
  w.style.opacity=ok?1:.5;w.href=ok?'https://wa.me/'+waNum()+'?text='+encodeURIComponent(P.name+' enquiry\n'+fields.map(([k,l])=>l+': '+(r[k]||'-')).join('\n')):'#'};
 b.querySelectorAll('[data-k]').forEach(i=>{i.oninput=upd;i.onchange=upd});upd();
 document.getElementById('sv').onclick=async()=>{const r=get();if(!valid(r))return;const btn=document.getElementById('sv'),m=document.getElementById('msg');btn.disabled=true;m.innerHTML='Saving...';
  try{const rec=await addRec(r);m.innerHTML='<p class="ok">Saved. A person will follow up.</p>';b.querySelectorAll('input').forEach(i=>i.value='');upd();
   if(P.pay&&+rec.amount>0){const pa=document.getElementById('payarea');pa.innerHTML=payPanel(rec);const d=document.getElementById('pdone');if(d)d.onclick=async()=>{const ref=pref.value.trim().replace(/[^\w\-]/g,'').slice(0,40);if(ref.length<6)return pmsg.innerHTML='<p class="warn">Enter the reference number from your UPI app.</p>';
    try{if(apiOn){const x=await api('payref',{id:rec.id,ref});if(!x.ok)throw 0}else{const l=recs.find(z=>z.id===rec.id);if(l){l.pay_ref=ref;l.pay_status=PAYS[1];save('recs',recs)}}pmsg.innerHTML='<p class="ok">Thank you. The owner will confirm your payment.</p>';d.disabled=true}catch(e){pmsg.innerHTML='<p class="warn">Could not send. Please share the reference on WhatsApp.</p>'}}}
  }catch(e){m.innerHTML='<p class="warn">Could not save right now ('+esc(e.message||'error')+'). Please use the WhatsApp button.</p>';btn.disabled=false}}}
function records(b){
 b.innerHTML=`<div class="panel"><p><button class="btn alt sm" id="rf">Refresh</button> <button class="btn alt sm" id="csv">Download CSV</button> <button class="btn alt sm" id="clr">Clear all</button></p><div class="tblwrap"><table><tr><th>When</th><th>Details</th>${P.score?'<th>Score</th>':''}<th>Status</th><th></th></tr>
 ${recs.map(r=>`<tr><td>${new Date(r.at).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'})}</td><td>${Object.entries(r).filter(([k,v])=>!['id','at','status','score','pay_status','pay_ref'].includes(k)&&v).map(([k,v])=>`<b>${esc(k)}</b>: ${esc(v)}`).join('<br>')}
 ${r.pay_status?`<br><span class="tag">${esc(r.pay_status)}${r.pay_ref?' | ref '+esc(r.pay_ref):''}</span><br>${r.pay_status!=='Payment confirmed'?`<button class="btn sm" data-pc="${r.id}">Payment received</button> `:''}${r.pay_status!=='Not received'&&r.pay_status!=='Payment confirmed'?`<button class="btn alt sm" data-pn="${r.id}">Not received</button>`:''}`:''}</td>${P.score?`<td>${r.score}</td>`:''}
 <td><select data-s="${r.id}">${P.flow.map(s=>`<option${s===r.status?' selected':''}>${esc(s)}</option>`).join('')}</select></td><td><button class="btn alt sm" data-d="${r.id}">✕</button></td></tr>`).join('')||'<tr><td colspan=5>No records yet.</td></tr>'}</table></div></div>`;
 const upd=async(rid,ch)=>{const r=recs.find(x=>String(x.id)===String(rid));Object.assign(r,ch);if(apiOn)await api('update',Object.assign({id:rid},ch));else save('recs',recs)};
 b.querySelectorAll('[data-s]').forEach(s=>s.onchange=()=>upd(s.dataset.s,{status:s.value}));
 b.querySelectorAll('[data-pc]').forEach(x=>x.onclick=async()=>{await upd(x.dataset.pc,{pay_status:PAYS[2]});records(b)});
 b.querySelectorAll('[data-pn]').forEach(x=>x.onclick=async()=>{await upd(x.dataset.pn,{pay_status:PAYS[3]});records(b)});
 b.querySelectorAll('[data-d]').forEach(x=>x.onclick=async()=>{if(apiOn)await api('del',{id:x.dataset.d});recs=recs.filter(r=>String(r.id)!==x.dataset.d);save('recs',recs);render()});
 document.getElementById('rf').onclick=async()=>{if(apiOn)await loadOwner();render()};
 document.getElementById('clr').onclick=async()=>{if(confirm('Delete all records for this product?')){if(apiOn)await api('clear');recs=[];save('recs',recs);counters={asked:0,ok:0,unk:{}};render()}};
 document.getElementById('csv').onclick=()=>{const keys=[...new Set(recs.flatMap(r=>Object.keys(r)))];const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const t=[keys.map(q).join(',')].concat(recs.map(r=>keys.map(k=>q(r[k])).join(','))).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download=id+'-records.csv';a.click()}}
function report(b){
 const by={};P.flow.forEach(s=>by[s]=0);recs.forEach(r=>by[r.status]=(by[r.status]||0)+1);const mx=Math.max(1,...Object.values(by));
 let asked,ans,unk={};if(apiOn){asked=counters.asked;ans=counters.ok;unk=counters.unk||{}}else{asked=log.length;ans=log.filter(l=>l.ok).length;log.filter(l=>!l.ok).forEach(l=>unk[l.q]=(unk[l.q]||0)+1)}
 const paid=recs.filter(r=>r.pay_status==='Payment confirmed').reduce((a,r)=>a+(+r.amount||0),0),pend=recs.filter(r=>r.pay_status&&r.pay_status!=='Payment confirmed'&&r.pay_status!=='Not received').length;
 b.innerHTML=`<div class="panel"><h3>Summary</h3><p>Records: <b>${recs.length}</b> &nbsp; Chat questions: <b>${asked}</b> &nbsp; Answered by assistant: <b>${asked?Math.round(ans*100/asked):0}%</b></p>
 ${P.pay?`<p>Payments confirmed: <b>${inr(paid)}</b> &nbsp; Waiting for you to check: <b>${pend}</b></p>`:''}
 <table>${Object.entries(by).map(([s,n])=>`<tr><td>${esc(s)}</td><td><span class="bar" style="width:${n*160/mx}px"></span> ${n}</td></tr>`).join('')}</table>
 ${P.score?`<p>Hot leads (score 60+): <b>${recs.filter(r=>r.score>=60).length}</b></p>`:''}
 <h4>Questions the assistant could not answer (add these to its answers)</h4>${Object.keys(unk).length?'<ul>'+Object.entries(unk).map(([q,n])=>`<li>${esc(q)} (${n})</li>`).join('')+'</ul>':'<p>None yet.</p>'}</div>`}
const TOOLS={
 match(b,t,i){const items=window[t.items]||eval(t.items);const cats=[...new Set(items.map(x=>x.cat))],locs=[...new Set(items.map(x=>x.loc))];
  b.innerHTML=`<div class="panel"><h3>${esc(t.title)}</h3><div class="row"><div><label>${esc(t.catL)}</label><select id="fc"><option value="">All</option>${cats.map(c=>`<option>${esc(c)}</option>`).join('')}</select></div>
  <div><label>${esc(t.locL)}</label><select id="fl"><option value="">All</option>${locs.map(c=>`<option>${esc(c)}</option>`).join('')}</select></div><div><label>${esc(t.priceL)}</label><input id="fp" type="number" min="0"></div></div><div id="res" class="tblwrap"></div></div>`;
  const go=()=>{const c=fc.value,l=fl.value,p=+fp.value||1e12;const r=items.filter(x=>(!c||x.cat===c)&&(!l||x.loc===l)&&x.price<=p);
   res.innerHTML='<table><tr><th>Item</th><th>'+esc(t.catL)+'</th><th>'+esc(t.locL)+'</th><th>Price</th><th>Note</th></tr>'+(r.map(x=>`<tr><td><b>${esc(x.title)}</b></td><td>${esc(x.cat)}</td><td>${esc(x.loc)}</td><td>${inr(x.price)}</td><td>${esc(x.note)}</td></tr>`).join('')||'<tr><td colspan=5>No match.</td></tr>')+'</table>'};
  [fc,fl,fp].forEach(e=>e.oninput=go);go()},
 stock(b,t,i){const k='stock'+i;const items=load(k,null)||JSON.parse(JSON.stringify(window[t.items]||eval(t.items)));
  const draw=()=>{b.innerHTML=`<div class="panel"><h3>${esc(t.title)}</h3><p class="note">Edit quantity. Items at or below minimum are flagged.</p><div class="tblwrap"><table><tr><th>Item</th><th>Qty</th><th>Min</th><th>Supplier</th><th></th></tr>
   ${items.map((x,j)=>{const low=x.qty<=x.min;return`<tr><td>${esc(x.name)}</td><td><input data-j="${j}" type="number" value="${x.qty}" style="width:80px"></td><td>${x.min}</td><td>${esc(x.supplier)}</td><td>${low?`<span class="warn">Reorder</span> <button class="btn sm" data-r="${j}">Request</button>`:'<span class="ok">OK</span>'}</td></tr>`}).join('')}</table></div></div>`;
   b.querySelectorAll('[data-j]').forEach(e=>e.onchange=()=>{items[+e.dataset.j].qty=+e.value;save(k,items);draw()});
   b.querySelectorAll('[data-r]').forEach(e=>e.onclick=()=>{const x=items[+e.dataset.r];addRec({name:'(stock alert)',phone:'',type:'Reorder request',item:x.name,qty:Math.max(x.min*2-x.qty,1),note:'Supplier: '+x.supplier});e.outerHTML='<span class="ok">Added to Records</span>'})};draw()},
 quote(b,t){b.innerHTML=`<div class="panel"><h3>${esc(t.title)}</h3><div class="row"><div><label>Customer</label><input id="qc"></div><div><label>Product</label><select id="qp">${t.products.map(p=>`<option value="${p[1]}">${esc(p[0])} - ${inr(p[1])}</option>`).join('')}</select></div>
  <div><label>Quantity</label><input id="qq" type="number" value="10" min="1"></div><div><label>Discount %</label><input id="qd" type="number" value="0" min="0" max="30"></div></div><p><button class="btn" id="qg">Draft quotation</button> <button class="btn alt" id="qcp">Copy</button></p><pre class="q" id="qo"></pre>
  <p class="note">Draft only. A person reviews price, terms and GST before sending.</p></div>`;
  qg.onclick=()=>{const r=+qp.value,n=+qq.value||1,d=Math.min(+qd.value||0,30);const sub=r*n*(1-d/100),gst=sub*.18;
   qo.textContent=`QUOTATION (DRAFT)\nTo: ${qc.value||'Customer'}\nItem: ${qp.selectedOptions[0].text.split(' - ')[0]}\nQty: ${n} x ${inr(r)}\nDiscount: ${d}%\nSubtotal: ${inr(sub.toFixed(0))}\nGST 18%: ${inr(gst.toFixed(0))}\nTotal: ${inr((sub+gst).toFixed(0))}\nValid 7 days. Payment: 50% advance.\n\nGrowthPilot AI demo | +91 63627 91270`};qg.click();
  qcp.onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(qo.textContent)},
 checklist(b,t){const ks=Object.keys(t.services);b.innerHTML=`<div class="panel"><h3>${esc(t.title)}</h3><label>Service</label><select id="cs">${ks.map(k=>`<option>${esc(k)}</option>`).join('')}</select><div id="cl"></div><p class="note">${esc(t.note)}</p></div>`;
  const go=()=>{cl.innerHTML='<ul style="list-style:none;padding:0">'+t.services[cs.value].map(d=>`<li><label><input type="checkbox" style="width:auto"> ${esc(d)}</label></li>`).join('')+'</ul>'};cs.onchange=go;go()},
 routes(b,t){const fr=[...new Set(t.routes.map(r=>r[0]))],to=[...new Set(t.routes.map(r=>r[1]))];
  b.innerHTML=`<div class="panel"><h3>${esc(t.title)}</h3><div class="row"><div><label>From</label><select id="rf"><option value="">Any</option>${fr.map(x=>`<option>${x}</option>`).join('')}</select></div><div><label>To</label><select id="rt"><option value="">Any</option>${to.map(x=>`<option>${x}</option>`).join('')}</select></div></div><div id="rr" class="tblwrap"></div>
  <p class="note">Timings and fares are indicative samples. Tickets are issued only by the authorized counter or app.</p></div>`;
  const go=()=>{const r=t.routes.filter(x=>(!rf.value||x[0]===rf.value)&&(!rt.value||x[1]===rt.value));rr.innerHTML='<table><tr><th>From</th><th>To</th><th>Departures</th><th>Fare</th><th>Seats</th></tr>'+r.map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td><td>${inr(x[3])}</td><td>${x[4]}</td></tr>`).join('')+'</table>'};rf.onchange=rt.onchange=go;go()},
 board(b,t,i){const k='board'+i;const st=load(k,{});const cols=['#d3f9d8','#ffe3e3','#fff3bf','#d0ebff'];
  b.innerHTML=`<div class="panel"><h3>${esc(t.title)}</h3><p class="note">Tap an item to change its status.</p><div class="boardg">${t.items.map(n=>{const s=st[n]||t.states[0];return`<div class="cell" data-n="${esc(n)}" style="background:${cols[t.states.indexOf(s)%4]}"><b>${esc(n)}</b><br>${esc(s)}</div>`}).join('')}</div></div>`;
  b.querySelectorAll('.cell').forEach(c=>c.onclick=()=>{const n=c.dataset.n,cur=st[n]||t.states[0];st[n]=t.states[(t.states.indexOf(cur)+1)%t.states.length];save(k,st);TOOLS.board(b,t,i)})}
};

(async()=>{
 if(apiOn){try{const x=await api('pub');if(!x.ok)throw 0;srvKb=x.kb||[];cfg=Object.assign(cfg,x.cfg||{});
   if(wantOwner&&(sessionStorage.getItem('gp_pin')||!PINREQ)){try{await loadOwner();isOwner=true}catch(e){sessionStorage.removeItem('gp_pin')}}}
  catch(e){apiOn=false;recs=load('recs',[]);log=load('log',[]);app.insertAdjacentHTML('beforebegin','<div class="note">Shared server not reachable, working in this browser only.</div>')}}
 else if(wantOwner&&(sessionStorage.getItem('gp_owner')==='1'||!PINREQ))isOwner=true;
 render();
})();
