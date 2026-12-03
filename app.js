const id=new URLSearchParams(location.search).get('p')||'stay';
const P=PRODUCTS[id];const app=document.getElementById('app');
const OWNER_WA='916362791270';
if(!P){app.innerHTML='<p>Unknown product. <a href="./">Back</a></p>';throw 0}
document.title=P.name+' - GrowthPilot AI demo';
const K=s=>'gp_'+id+'_'+s;
const load=(s,d)=>{try{return JSON.parse(localStorage.getItem(K(s)))??d}catch(e){return d}};
const save=(s,v)=>localStorage.setItem(K(s),JSON.stringify(v));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+Number(n).toLocaleString('en-IN');
let recs=load('recs',[]),log=load('log',[]);
let tab=new URLSearchParams(location.search).get('t')||'assistant';
function addRec(r){r.id=Date.now()+Math.random();r.at=new Date().toISOString();r.status=P.flow[0];if(P.score)r.score=score(r);recs.unshift(r);save('recs',recs)}
function score(r){let s=0;const b=+r.budget||0,v=+r.volume||0;if(b>=1000000||v>=100)s+=40;else if(b>=100000||v>=20)s+=25;else if(b>0||v>0)s+=10;
 if(['This week'].includes(r.urgent)||r.visit)s+=30;else if(r.urgent==='This month')s+=15;
 if(['Distributor','Dealer','Buy'].includes(r.type))s+=20;if(/^\d{10}$/.test(r.phone||''))s+=10;return Math.min(s,100)}
function chatAnswer(q){const t=q.toLowerCase();let best=null,bs=0;
 P.kb.forEach(e=>{const s=e.k.filter(k=>t.includes(k)).length;if(s>bs){bs=s;best=e}});
 return best&&bs>0?{a:best.a,ok:true}:{a:"I am not sure about that, so I have passed your question to our team. They will reply. You can also leave your phone number in the Enquiry tab.",ok:false}}
function render(){
 const tabs=[['assistant','Assistant'],['form','Enquiry'],['records','Records ('+recs.length+')']];
 (P.tools||[]).forEach((t,i)=>tabs.push(['tool'+i,t.title]));tabs.push(['report','Report']);
 app.style.setProperty('--c',P.color);
 app.innerHTML=`<div style="--c:${P.color}"><h1 style="margin-bottom:2px">${P.icon} ${P.name}</h1><div style="color:#556">${P.aud}</div><p>${P.intro}</p>
 <div class="tabs">${tabs.map(([k,l])=>`<button data-t="${k}" class="${tab===k?'on':''}">${esc(l)}</button>`).join('')}</div><div id="body"></div>
 <div class="note">Demo with sample data. The assistant uses a fixed knowledge list, not a live AI model, and hands unknown questions to a person. Important decisions stay with people.</div></div>`;
 app.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;render()});
 const body=document.getElementById('body');
 if(tab==='assistant')assistant(body);else if(tab==='form')formTab(body);else if(tab==='records')records(body);
 else if(tab==='report')report(body);else if(tab.startsWith('tool')){const t=P.tools[+tab.slice(4)];TOOLS[t.t](body,t,+tab.slice(4))}}
let chat=[];
function assistant(b){
 if(!chat.length)chat=[{u:0,t:'Hello! I am the '+P.name+' assistant. Ask me a question.'}];
 b.innerHTML=`<div class="panel"><div class="chat" id="ch"></div><div class="chatin"><input id="q" placeholder="Type your question"><button class="btn" id="s">Send</button></div>
 <div style="margin-top:8px">${P.kb.slice(0,3).map(e=>`<button class="btn alt sm sg">${esc(e.k[0])}</button> `).join('')}</div></div>`;
 const ch=document.getElementById('ch');const draw=()=>{ch.innerHTML=chat.map(m=>`<div class="msg ${m.u?'u':'b'}">${esc(m.t)}</div>`).join('');ch.scrollTop=1e6};draw();
 const send=t=>{t=t.trim();if(!t)return;chat.push({u:1,t});const r=chatAnswer(t);chat.push({u:0,t:r.a});log.push({q:t,ok:r.ok,at:Date.now()});save('log',log);
  if(!r.ok){addRec({name:'(chat)',phone:'',type:'Escalated question',note:t})}draw();document.getElementById('q').value=''};
 document.getElementById('s').onclick=()=>send(document.getElementById('q').value);
 document.getElementById('q').onkeydown=e=>{if(e.key==='Enter')send(e.target.value)};
 b.querySelectorAll('.sg').forEach(x=>x.onclick=()=>send(x.textContent))}
function formTab(b){const f=P.form;
 b.innerHTML=`<div class="panel"><h3>${esc(f.title)}</h3><div class="row">${f.fields.map(([k,l,t,o])=>`<div><label>${esc(l)}</label>${t==='select'?`<select data-k="${k}">${o.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`:`<input data-k="${k}" type="${t}">`}</div>`).join('')}</div>
 <p><button class="btn" id="sv">Save enquiry</button> <a class="btn wa" id="wa" target="_blank" rel="noopener">Send on WhatsApp</a></p><div id="msg"></div></div>`;
 const get=()=>{const r={};b.querySelectorAll('[data-k]').forEach(i=>r[i.dataset.k]=i.value.trim());return r};
 const valid=r=>/^\d{10}$/.test(r.phone)&&r.name;
 const upd=()=>{const r=get();const ok=valid(r);document.getElementById('sv').disabled=!ok;const w=document.getElementById('wa');
  w.style.opacity=ok?1:.5;w.href=ok?'https://wa.me/'+OWNER_WA+'?text='+encodeURIComponent(P.name+' enquiry\n'+f.fields.map(([k,l])=>l+': '+(r[k]||'-')).join('\n')):'#'};
 b.querySelectorAll('[data-k]').forEach(i=>{i.oninput=upd;i.onchange=upd});upd();
 document.getElementById('sv').onclick=()=>{const r=get();if(!valid(r))return;addRec(r);document.getElementById('msg').innerHTML='<p class="ok">Saved. A person will follow up. See the Records tab.</p>';b.querySelectorAll('input').forEach(i=>i.value='');upd()}}
function records(b){
 b.innerHTML=`<div class="panel"><p><button class="btn alt sm" id="csv">Download CSV</button> <button class="btn alt sm" id="clr">Clear all</button></p><div class="tblwrap"><table><tr><th>When</th><th>Details</th>${P.score?'<th>Score</th>':''}<th>Status</th><th></th></tr>
 ${recs.map(r=>`<tr><td>${new Date(r.at).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'})}</td><td>${Object.entries(r).filter(([k,v])=>!['id','at','status','score'].includes(k)&&v).map(([k,v])=>`<b>${esc(k)}</b>: ${esc(v)}`).join('<br>')}</td>${P.score?`<td>${r.score}</td>`:''}
 <td><select data-s="${r.id}">${P.flow.map(s=>`<option${s===r.status?' selected':''}>${esc(s)}</option>`).join('')}</select></td><td><button class="btn alt sm" data-d="${r.id}">✕</button></td></tr>`).join('')||'<tr><td colspan=5>No records yet.</td></tr>'}</table></div></div>`;
 b.querySelectorAll('[data-s]').forEach(s=>s.onchange=()=>{recs.find(r=>r.id==s.dataset.s).status=s.value;save('recs',recs)});
 b.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{recs=recs.filter(r=>r.id!=x.dataset.d);save('recs',recs);render()});
 document.getElementById('clr').onclick=()=>{if(confirm('Delete all records in this browser?')){recs=[];save('recs',recs);render()}};
 document.getElementById('csv').onclick=()=>{const keys=[...new Set(recs.flatMap(r=>Object.keys(r)))];const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const t=[keys.map(q).join(',')].concat(recs.map(r=>keys.map(k=>q(r[k])).join(','))).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download=id+'-records.csv';a.click()}}
function report(b){
 const by={};P.flow.forEach(s=>by[s]=0);recs.forEach(r=>by[r.status]=(by[r.status]||0)+1);const mx=Math.max(1,...Object.values(by));
 const asked=log.length,ans=log.filter(l=>l.ok).length,unk={};log.filter(l=>!l.ok).forEach(l=>unk[l.q]=(unk[l.q]||0)+1);
 b.innerHTML=`<div class="panel"><h3>Summary</h3><p>Records: <b>${recs.length}</b> &nbsp; Chat questions: <b>${asked}</b> &nbsp; Answered by assistant: <b>${asked?Math.round(ans*100/asked):0}%</b></p>
 <table>${Object.entries(by).map(([s,n])=>`<tr><td>${esc(s)}</td><td><span class="bar" style="width:${n*160/mx}px"></span> ${n}</td></tr>`).join('')}</table>
 ${P.score?`<p>Hot leads (score 60+): <b>${recs.filter(r=>r.score>=60).length}</b></p>`:''}
 <h4>Questions the assistant could not answer (add these to its knowledge list)</h4>${Object.keys(unk).length?'<ul>'+Object.entries(unk).map(([q,n])=>`<li>${esc(q)} (${n})</li>`).join('')+'</ul>':'<p>None yet.</p>'}</div>`}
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
render();
