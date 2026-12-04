/* CivicPilot office side */
const OT=[['board','Complaints'],['due','Overdue'],['new','New entry'],['rep','Report'],['set','Services and settings']];
let OPOLL=null;
const ST=['Received','Routed','Resolved'];
async function refresh(){const r=await api('cv_dump');if(r.ok)S.d=r}
async function call(a,x){const r=await api(a,x);if(!r.ok)alert(r.error||'Failed');await refresh();return r}
const dN=id=>(S.d.cfg.depts.find(d=>d.id===id)||{n:id}).n;
const over=g=>g.status!=='Resolved'&&g.due<S.d.today;
function ownerInit(){
 $('#who').innerHTML='<span style="font-size:13px">Office view | <a href="civic.html" style="color:#fff">Citizen view</a> | <a href="#" id="lo" style="color:#fff">Log out</a></span>';
 $('#lo').onclick=e=>{e.preventDefault();sessionStorage.removeItem('gp_pin');location.href='civic.html'};
 $('#app').onclick=onClick;ownerRender();
}
function ownerRender(){
 clearInterval(OPOLL);
 $('#app').innerHTML=tabsHTML(OT,S.otab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.otab=b.dataset.k;S.open=null;ownerRender()});
 ({board:boardV,due:dueV,new:newV,rep:repV,set:setV})[S.otab]($('#v'));
 if(['board','due'].includes(S.otab))OPOLL=setInterval(async()=>{if(S.open||(document.activeElement&&document.activeElement.matches('input,textarea,select')))return;await refresh();({board:boardV,due:dueV})[S.otab]($('#v'))},15000);
}
async function onClick(e){
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,ref=b.dataset.ref;
 if(a==='open'){S.open=S.open===ref?null:ref;ownerRender()}
 else if(a==='route'){const r=await call('cv_route',{ref,dept:$('#rd').value});if(r.ok)ownerRender()}
 else if(a==='res'){const r=await call('cv_status',{ref,status:'Resolved',reply:$('#rp').value});if(r.ok)ownerRender()}
 else if(a==='back'){await call('cv_status',{ref,status:'Routed'});ownerRender()}
 else if(a==='note'){const x=$('#nt').value;if(!x)return;await call('cv_note',{ref,text:x});ownerRender()}
 else if(a==='slip'){const g=S.d.gs.find(x=>x.ref===ref);printHTML(`<h2>${esc(S.d.cfg.name)}</h2>${esc(S.d.cfg.office)}<br><b>Complaint receipt</b><hr>Reference: <b>${esc(g.ref)}</b><br>Name: ${esc(g.name)} | ${esc(g.phone)}<br>Department: ${esc(dN(g.dept))}<br>Area: ${esc(g.area)}<br>Problem: ${esc(g.text)}<br>Date: ${fmtAt(g.at)}<br>Expected by: ${fmtD(g.due)}<hr><small>Check status any time with this reference number and your mobile.</small>`)}
}
function gCard(g){return `<div class="ord" style="border-left:6px solid ${over(g)?'#c92a2a':g.status==='Resolved'?'#2b8a3e':'#1971c2'}"><b>${esc(g.ref)}</b> <span class="tag">${esc(dN(g.dept))}</span>${over(g)?' <span class="tag" style="background:#c92a2a;color:#fff">Overdue</span>':''}<br>${esc(g.text)}<br><span class="muted">${esc(g.name)} ${esc(g.phone)}${g.area?' | '+esc(g.area):''} | ${fmtAt(g.at)}</span>${g.status!=='Resolved'?`<br><span class="${over(g)?'warn':'muted'}">Due ${fmtD(g.due)}</span>`:''}${g.rating?`<br>Rated ${g.rating}/5`:''}<div class="grp"><button class="btn sm" data-a="open" data-ref="${g.ref}">${S.open===g.ref?'Close':'Open'}</button> <a class="btn sm alt" href="tel:${esc(g.phone)}">Call</a></div>${S.open===g.ref?detail(g):''}</div>`}
function detail(g){return `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #dee2e6">${g.status!=='Resolved'?`<div class="row2"><div><label>Route to department</label><select id="rd">${S.d.cfg.depts.map(d=>`<option value="${d.id}" ${d.id===g.dept?'selected':''}>${esc(d.n)} (${d.sla} days)</option>`).join('')}</select></div><div style="flex:0"><button class="btn sm" data-a="route" data-ref="${g.ref}">${g.status==='Routed'?'Re-route':'Route'}</button></div></div><label>Reply or action taken (shown to citizen)</label><textarea id="rp" rows="2"></textarea><p><button class="btn sm grn" data-a="res" data-ref="${g.ref}">Mark resolved</button></p>`:`<p><b>Reply:</b> ${esc(g.reply)}</p><button class="btn sm alt" data-a="back" data-ref="${g.ref}">Reopen</button>`} <button class="btn sm alt" data-a="slip" data-ref="${g.ref}">Print receipt</button><div class="row2" style="margin-top:8px"><div><input id="nt" placeholder="Internal note (not shown to citizen)"></div><div style="flex:0"><button class="btn sm" data-a="note" data-ref="${g.ref}">Add</button></div></div>${(g.notes||[]).slice().reverse().map(n=>`<div class="muted">${fmtAt(n.at)}: ${esc(n.t)}</div>`).join('')}<div class="muted" style="margin-top:6px">${g.hist.map(h=>fmtAt(h.at)+': '+esc(h.s)).join('<br>')}</div></div>`}
function boardV(v){
 const G=S.d.gs,open=G.filter(g=>g.status!=='Resolved');
 v.innerHTML=`<div class="panel"><b>${open.length}</b> open | ${G.filter(g=>g.status==='Received').length} not yet routed | <span class="warn">${open.filter(over).length} overdue</span> | ${G.filter(g=>g.status==='Resolved').length} resolved</div><div class="kcols">${ST.map(s=>{const c=G.filter(g=>g.status===s).sort((a,b)=>a.due<b.due?-1:1);return `<div class="kcol"><h4>${s} (${c.length})</h4>${c.map(gCard).join('')||'<div class="muted">-</div>'}</div>`}).join('')}</div>`;
}
function dueV(v){
 const L=S.d.gs.filter(over).sort((a,b)=>a.due<b.due?-1:1),soon=S.d.gs.filter(g=>g.status!=='Resolved'&&!over(g)&&g.due<=addDays(S.d.today,1));
 v.innerHTML=`<div class="panel"><h3>Overdue (${L.length})</h3>${L.map(gCard).join('')||'<span class="ok">Nothing overdue.</span>'}</div><div class="panel"><h3>Due today or tomorrow (${soon.length})</h3>${soon.map(gCard).join('')||'<span class="muted">None</span>'}</div>`;
}
function newV(v){
 v.innerHTML=`<div class="panel"><h3>Enter a complaint (walk-in or phone)</h3><div class="row2"><div><label>Name</label><input id="nm"></div><div><label>Mobile</label><input id="ph" inputmode="numeric" maxlength="10"></div><div><label>Area or ward</label><input id="ar"></div><div><label>Type</label><select id="dp">${S.d.cfg.depts.map(d=>`<option value="${d.id}">${esc(d.n)}</option>`).join('')}</select></div></div><label>Problem</label><textarea id="tx" rows="3"></textarea><p><button class="btn" id="go">Save</button> <span id="msg" class="warn"></span></p></div>`;
 $('#go').onclick=async()=>{const r=await api('cv_oadd',{name:$('#nm').value,phone:$('#ph').value,area:$('#ar').value,dept:$('#dp').value,text:$('#tx').value});if(!r.ok){$('#msg').textContent=r.error;return}await refresh();S.otab='board';S.open=r.rec.ref;ownerRender()};
}
function repV(v){
 const T0=S.d.today;S.rr=S.rr||{from:addDays(T0,-30),to:T0};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>From</label><input id="f" type="date" value="${S.rr.from}"></div><div><label>to</label><input id="t" type="date" value="${S.rr.to}"></div><div style="flex:0"><button class="btn" id="go">Show</button></div></div></div><div id="out"></div>`;
 const day=g=>new Date(new Date(g.at).getTime()+19800000).toISOString().slice(0,10);
 const show=()=>{S.rr={from:$('#f').value,to:$('#t').value};const f=S.rr.from,t=S.rr.to,A=S.d.gs.filter(g=>day(g)>=f&&day(g)<=t),R=A.filter(g=>g.status==='Resolved'),rated=A.filter(g=>g.rating),avg=rated.length?(rated.reduce((a,g)=>a+g.rating,0)/rated.length).toFixed(1):'-';
  const dur=g=>{const h=g.hist[g.hist.length-1];return (new Date(h.at)-new Date(g.at))/86400000};
  const within=R.filter(g=>day({at:g.hist[g.hist.length-1].at})<=g.due).length;
  $('#out').innerHTML=`<div class="panel"><h3>${fmtD(f)} to ${fmtD(t)}</h3><p><b>${A.length}</b> complaints | Resolved <b>${R.length}</b> | Open ${A.length-R.length} | Overdue now ${A.filter(over).length}<br>Resolved within time: <b>${R.length?Math.round(within/R.length*100):0}%</b> | Avg days to resolve: <b>${R.length?(R.reduce((a,g)=>a+dur(g),0)/R.length).toFixed(1):'-'}</b> | Citizen rating: <b>${avg}</b> (${rated.length})</p></div><div class="panel"><h3>By department</h3><table class="t"><tr><th>Department</th><th>Total</th><th>Resolved</th><th>Overdue</th></tr>${S.d.cfg.depts.map(d=>{const x=A.filter(g=>g.dept===d.id);return `<tr><td>${esc(d.n)}</td><td>${x.length}</td><td>${x.filter(g=>g.status==='Resolved').length}</td><td>${x.filter(over).length}</td></tr>`}).join('')}</table><p><button class="btn sm" id="csv">Download CSV</button> <button class="btn sm alt" id="pr">Print</button></p></div>`;
  $('#pr').onclick=()=>printHTML(`<h2>${esc(S.d.cfg.name)}: complaints report</h2>${fmtD(f)} to ${fmtD(t)}<br>Total ${A.length}, resolved ${R.length}, overdue ${A.filter(over).length}<hr><table><tr><th>Department</th><th>Total</th><th>Resolved</th><th>Overdue</th></tr>${S.d.cfg.depts.map(d=>{const x=A.filter(g=>g.dept===d.id);return `<tr><td>${esc(d.n)}</td><td>${x.length}</td><td>${x.filter(g=>g.status==='Resolved').length}</td><td>${x.filter(over).length}</td></tr>`}).join('')}</table>`);
  $('#csv').onclick=()=>{const rows=[['Ref','Date','Name','Phone','Area','Department','Status','Due','Reply','Rating','Problem']].concat(A.map(g=>[g.ref,day(g),g.name,g.phone,g.area,dN(g.dept),g.status,g.due,g.reply,g.rating||'',g.text]));const csv=rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`complaints-${f}-to-${t}.csv`;a.click()}};
 $('#go').onclick=show;show();
}
function setV(v){
 const c=S.d.cfg,SV=JSON.parse(JSON.stringify(c.services));
 const F=(l,k,val,w)=>`<div><label>${l}</label><input data-f="${k}" value="${esc(val)}"></div>`;
 v.innerHTML=`<div class="panel"><h3>Office details</h3><div class="row2"><div><label>Name</label><input id="n" value="${esc(c.name)}"></div><div><label>Phone (with 91)</label><input id="p" value="${esc(c.phone)}"></div><div><label>Hours</label><input id="h" value="${esc(c.hours)}"></div><div><label>Address</label><input id="o" value="${esc(c.office)}"></div></div>
 <h3>Departments and time limit</h3><p class="muted">One per line: name:days to resolve</p><textarea id="dl" rows="6">${esc(c.depts.map(d=>d.n+':'+d.sla).join('\n'))}</textarea>
 <h3>Services and document checklists</h3><p class="muted">Use only approved sources. Documents: one per line. Bengali and Hindi are optional (English is shown if empty).</p><div id="sl">${SV.map((s,i)=>`<div class="ord" data-i="${i}"><div class="row2">${F('Name (English)','n.en',s.n.en)}${F('বাংলা','n.bn',s.n.bn)}${F('हिन्दी','n.hi',s.n.hi)}</div><div class="row2">${F('Fee','fee',s.fee)}${F('Time taken','time',s.time)}${F('Where to apply','where',s.where)}${F('Approved source','src',s.src)}</div><div class="row2">${F('Search words','kw',s.kw)}<div><label>Department</label><select data-f="dept">${c.depts.map(d=>`<option value="${d.id}" ${d.id===s.dept?'selected':''}>${esc(d.n)}</option>`).join('')}</select></div></div><div class="row2"><div><label>Documents (English)</label><textarea data-f="docs.en" rows="4">${esc(s.docs.en)}</textarea></div><div><label>কাগজ (বাংলা)</label><textarea data-f="docs.bn" rows="4">${esc(s.docs.bn)}</textarea></div><div><label>कागज़ात (हिन्दी)</label><textarea data-f="docs.hi" rows="4">${esc(s.docs.hi)}</textarea></div></div><button class="btn sm red" data-rm="${i}">Remove service</button></div>`).join('')}</div><p><button class="btn sm alt" id="ad">+ Add service</button></p><p><button class="btn" id="sv">Save</button> <span id="msg"></span></p></div><div class="panel"><h3>Clear demo data</h3><button class="btn sm red" id="cl">Clear all complaints</button></div>`;
 const read=()=>{document.querySelectorAll('#sl .ord').forEach(o=>{const s=SV[+o.dataset.i];o.querySelectorAll('[data-f]').forEach(i=>{const k=i.dataset.f.split('.');if(k.length===2)s[k[0]][k[1]]=i.value;else s[k[0]]=i.value})})};
 v.querySelectorAll('[data-rm]').forEach(b=>b.onclick=async()=>{read();SV.splice(+b.dataset.rm,1);await call('cv_setcfg',{cfg:{services:SV}});setV(v)});
 $('#ad').onclick=async()=>{read();SV.push({id:'S'+(Date.now()%100000),n:{en:'New service',bn:'',hi:''},kw:'',fee:'',time:'',where:'',src:'',dept:c.depts[0].id,docs:{en:'',bn:'',hi:''}});await call('cv_setcfg',{cfg:{services:SV}});setV(v)};
 $('#sv').onclick=async()=>{read();const depts=$('#dl').value.split('\n').map(x=>x.trim()).filter(Boolean).map((x,i)=>{const [n,d]=x.split(':');const old=c.depts.find(o=>o.n===n.trim());return {id:old?old.id:'D'+(Date.now()%10000+i),n:n.trim(),sla:Number(d)||5}});const r=await call('cv_setcfg',{cfg:{name:$('#n').value,phone:$('#p').value,hours:$('#h').value,office:$('#o').value,depts,services:SV}});$('#msg').className=r.ok?'ok':'warn';$('#msg').textContent=r.ok?'Saved':''};
 $('#cl').onclick=async()=>{if(confirm('Clear all complaints? This cannot be undone.')){await call('cv_clear',{});setV(v)}};
}
