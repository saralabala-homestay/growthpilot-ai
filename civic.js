const API=(typeof API_URL!=='undefined')?API_URL:'';
const PINREQ=(typeof REQUIRE_PIN==='undefined')?true:!!REQUIRE_PIN;
const QS=new URLSearchParams(location.search);
const WANT_OWNER=QS.get('owner')==='1';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,x){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action,p:'civic',pin:sessionStorage.getItem('gp_pin')||''},x||{}))});return r.json()}
const IST=()=>new Date(Date.now()+19800000);
const iso=d=>d.toISOString().slice(0,10);
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const fmtD=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const fmtAt=a=>new Date(a).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const LANG=(localStorage.getItem('gp_cvl')||'en');
const S={b:null,tab:'svc',owner:false,d:null,otab:'board',chat:[],lang:['en','bn','hi'].includes(LANG)?LANG:'en',sel:null};
const T={
 tabs:{en:['Services','Report a problem','My complaint','Ask assistant'],bn:['পরিষেবা','সমস্যা জানান','আমার অভিযোগ','সহায়ক'],hi:['सेवाएं','समस्या बताएं','मेरी शिकायत','सहायक']},
 srch:{en:'Search a service',bn:'পরিষেবা খুঁজুন',hi:'सेवा खोजें'},fee:{en:'Fee',bn:'ফি',hi:'शुल्क'},time:{en:'Time taken',bn:'সময় লাগে',hi:'समय'},where:{en:'Where to apply',bn:'কোথায় আবেদন',hi:'कहां आवेदन करें'},src:{en:'Source',bn:'সূত্র',hi:'स्रोत'},
 docs:{en:'Documents to carry',bn:'যে কাগজ লাগবে',hi:'जरूरी कागज़ात'},print:{en:'Print checklist',bn:'চেকলিস্ট প্রিন্ট',hi:'चेकलिस्ट प्रिंट'},back:{en:'Back',bn:'ফিরুন',hi:'वापस'},
 info:{en:'This is information only. The office decides on every application. Check with the office for the latest rules.',bn:'এটি শুধু তথ্য। প্রতিটি আবেদনের সিদ্ধান্ত অফিস নেয়। সর্বশেষ নিয়ম অফিসে জেনে নিন।',hi:'यह केवल जानकारी है। हर आवेदन पर निर्णय कार्यालय लेता है। ताज़ा नियम कार्यालय से पूछें।'},
 name:{en:'Your name',bn:'আপনার নাম',hi:'आपका नाम'},mob:{en:'Mobile number',bn:'মোবাইল নম্বর',hi:'मोबाइल नंबर'},area:{en:'Area or ward',bn:'এলাকা বা ওয়ার্ড',hi:'क्षेत्र या वार्ड'},dept:{en:'Type of problem',bn:'সমস্যার ধরন',hi:'समस्या का प्रकार'},desc:{en:'Describe the problem',bn:'সমস্যা লিখুন',hi:'समस्या लिखें'},send:{en:'Send complaint',bn:'অভিযোগ পাঠান',hi:'शिकायत भेजें'},
 ref:{en:'Reference number',bn:'রেফারেন্স নম্বর',hi:'संदर्भ संख्या'},chk:{en:'Check status',bn:'স্ট্যাটাস দেখুন',hi:'स्थिति देखें'},
 st:{en:['Received','Routed','Resolved'],bn:['গৃহীত','পাঠানো হয়েছে','সমাধান'],hi:['प्राप्त','भेजा गया','हल']},
 dueL:{en:'Expected by',bn:'প্রত্যাশিত',hi:'अपेक्षित'},repl:{en:'Reply from office',bn:'অফিসের উত্তর',hi:'कार्यालय का उत्तर'},rate:{en:'Rate the resolution',bn:'সমাধান রেটিং দিন',hi:'समाधान को रेटिंग दें'},thanks:{en:'Thank you for rating',bn:'রেটিং দেওয়ার জন্য ধন্যবাদ',hi:'रेटिंग के लिए धन्यवाद'},
 ask:{en:'Ask about a service, documents, fees or how to complain',bn:'পরিষেবা, কাগজ, ফি বা অভিযোগ সম্পর্কে জিজ্ঞাসা করুন',hi:'सेवा, कागज़ात, शुल्क या शिकायत के बारे में पूछें'},go:{en:'Ask',bn:'পাঠান',hi:'पूछें'},
 hi:{en:'Hello! Ask me about a service, documents, fees or office hours.',bn:'নমস্কার! পরিষেবা, কাগজ, ফি বা অফিসের সময় সম্পর্কে জিজ্ঞাসা করুন।',hi:'नमस्ते! सेवा, कागज़ात, शुल्क या कार्यालय समय के बारे में पूछें।'},
 nodec:{en:'I can only give information. Whether an application is accepted, rejected or how fast it moves is decided by the office. You can report a problem or call the office.',bn:'আমি শুধু তথ্য দিতে পারি। আবেদন গৃহীত বা বাতিল হবে কি না অফিস ঠিক করে। আপনি সমস্যা জানাতে বা অফিসে ফোন করতে পারেন।',hi:'मैं केवल जानकारी दे सकता हूं। आवेदन स्वीकार होगा या नहीं, यह कार्यालय तय करता है। आप समस्या बता सकते हैं या कार्यालय को फोन करें।'},
 unk:{en:'I do not have that in my approved information. Please call or visit the office, or report it as a problem.',bn:'এটি আমার অনুমোদিত তথ্যে নেই। অফিসে ফোন করুন বা যান, অথবা সমস্যা হিসেবে জানান।',hi:'यह मेरी स्वीकृत जानकारी में नहीं है। कृपया कार्यालय को फोन करें या जाएं, या समस्या के रूप में बताएं।'},
 trk:{en:'To see your complaint status, open "My complaint" and enter the reference number and mobile.',bn:'অভিযোগের স্ট্যাটাস দেখতে "আমার অভিযোগ" খুলে রেফারেন্স নম্বর ও মোবাইল দিন।',hi:'शिकायत की स्थिति देखने के लिए "मेरी शिकायत" में संदर्भ संख्या और मोबाइल डालें।'}};
const t=k=>T[k][S.lang];
const sn=s=>s.n[S.lang]||s.n.en;
const sdocs=s=>(s.docs[S.lang]||s.docs.en||'').split('\n').filter(Boolean);
function printHTML(h){const w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}w.document.write('<html><head><title>Print</title><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;font-size:15px;max-width:600px;margin:12px auto}hr{border:0;border-top:1px dashed #000}td,th{padding:4px;border-bottom:1px solid #ddd;text-align:left}li{margin:6px 0}</style></head><body>'+h+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function tabsHTML(tabs,cur){return `<div class="tabs noprint">${tabs.map(([k,l])=>`<button class="${k===cur?'on':''}" data-k="${k}">${l}</button>`).join('')}</div>`}
const saved=()=>{try{return JSON.parse(localStorage.getItem('gp_cv')||'null')}catch(e){return null}};
function langBar(){$('#lg').innerHTML=[['en','EN'],['bn','বাং'],['hi','हिं']].map(([k,l])=>`<button class="chip ${S.lang===k?'on':''}" data-l="${k}" style="margin-left:4px">${l}</button>`).join('');$('#lg').querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{S.lang=b.dataset.l;localStorage.setItem('gp_cvl',S.lang);S.chat=[];langBar();render()})}
async function init(){
 $('#app').innerHTML='<p>Loading...</p>';
 try{const r=await api('cv_boot');if(!r.ok)throw 0;S.b=r;r.services=r.cfg.services;r.faqs=r.cfg.faqs;$('#rn').textContent=r.cfg.name}catch(e){$('#app').innerHTML='<div class="panel">Could not reach the server. Please try again in a minute.</div>';return}
 if(WANT_OWNER&&(!PINREQ||sessionStorage.getItem('gp_pin'))){const r=await api('cv_dump');if(r.ok){S.owner=true;S.d=r}}
 if(WANT_OWNER&&!S.owner)return pinGate();
 if(S.owner){await loadScript('civico.js?v=1');return ownerInit()}
 langBar();render();
}
function pinGate(){$('#app').innerHTML=`<div class="panel" style="max-width:360px;margin:30px auto"><h2>Office login</h2><p>Enter the PIN.</p><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><p><button class="btn" id="go">Sign in</button> <span id="pm"></span></p></div>`;$('#go').onclick=async()=>{sessionStorage.setItem('gp_pin',$('#pin').value);const r=await api('cv_dump');if(r.ok)location.reload();else{sessionStorage.removeItem('gp_pin');$('#pm').textContent='Wrong PIN or locked for 10 minutes.'}}}
function render(){
 $('#who').innerHTML='<a class="btn sm" href="civic.html?owner=1">Office login</a>';
 const k=['svc','rep','track','ask'],tabs=k.map((x,i)=>[x,t('tabs')[i]]);
 $('#app').innerHTML=tabsHTML(tabs,S.tab)+'<div id="v"></div>';
 $('#app').querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{S.tab=b.dataset.k;S.sel=null;render()});
 ({svc:svcView,rep:repView,track:trackView,ask:askView})[S.tab]($('#v'));
}
const chkKey=id=>'gp_cvc_'+id;
function svcView(v){
 if(S.sel){const s=S.b.services.find(x=>x.id===S.sel);if(s)return svcDetail(v,s)}
 const q=(S.q||'').toLowerCase();
 const L=S.b.services.filter(s=>!q||(Object.values(s.n).join(' ')+' '+s.kw).toLowerCase().includes(q));
 v.innerHTML=`<div class="panel"><input id="q" placeholder="${esc(t('srch'))}" value="${esc(S.q||'')}">${L.map(s=>`<div class="pk" data-s="${s.id}"><b>${esc(sn(s))}</b><br><span class="muted">${esc(t('fee'))}: ${esc(s.fee)} | ${esc(t('time'))}: ${esc(s.time)}</span></div>`).join('')||'<p class="muted">-</p>'}<div class="note">${esc(t('info'))}<br>${esc(S.b.cfg.office)} | ${esc(S.b.cfg.hours)} | <a href="tel:+${esc(S.b.cfg.phone)}">+${esc(S.b.cfg.phone)}</a></div></div>`;
 $('#q').oninput=e=>{S.q=e.target.value;const p=e.target.selectionStart;svcView(v);const i=$('#q');i.focus();i.setSelectionRange(p,p)};
 v.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{S.sel=b.dataset.s;svcView(v)});
}
function svcDetail(v,s){
 const done=JSON.parse(localStorage.getItem(chkKey(s.id))||'[]'),D=sdocs(s);
 v.innerHTML=`<div class="panel"><button class="btn sm alt" id="bk">← ${esc(t('back'))}</button><h3>${esc(sn(s))}</h3><p>${esc(t('fee'))}: <b>${esc(s.fee)}</b><br>${esc(t('time'))}: <b>${esc(s.time)}</b><br>${esc(t('where'))}: ${esc(s.where)}<br><span class="muted">${esc(t('src'))}: ${esc(s.src)}</span></p><h4>${esc(t('docs'))}</h4>${D.map((d,i)=>`<label style="display:flex;gap:8px;align-items:center;font-size:15px;color:#212529;padding:6px 0"><input type="checkbox" data-i="${i}" style="width:auto" ${done.includes(i)?'checked':''}> ${esc(d)}</label>`).join('')}<p><button class="btn" id="pr">${esc(t('print'))}</button></p><div class="note">${esc(t('info'))}</div></div>`;
 $('#bk').onclick=()=>{S.sel=null;svcView(v)};
 v.querySelectorAll('[data-i]').forEach(c=>c.onchange=()=>{const a=[...v.querySelectorAll('[data-i]')].filter(x=>x.checked).map(x=>+x.dataset.i);localStorage.setItem(chkKey(s.id),JSON.stringify(a))});
 $('#pr').onclick=()=>printHTML(`<h2>${esc(sn(s))}</h2><b>${esc(S.b.cfg.name)}</b><br>${esc(S.b.cfg.office)}<br>${esc(t('fee'))}: ${esc(s.fee)} | ${esc(t('time'))}: ${esc(s.time)}<hr><h3>${esc(t('docs'))}</h3><ul>${D.map(d=>`<li>☐ ${esc(d)}</li>`).join('')}</ul><hr><small>${esc(t('where'))}: ${esc(s.where)}<br>${esc(t('src'))}: ${esc(s.src)}<br>${esc(t('info'))}</small>`);
}
function repView(v){
 const sv=saved()||{};
 v.innerHTML=`<div class="panel"><h3>${esc(t('tabs')[1])}</h3><div class="row2"><div><label>${esc(t('name'))}</label><input id="nm" value="${esc(sv.name||'')}"></div><div><label>${esc(t('mob'))}</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(sv.phone||'')}"></div></div><div class="row2"><div><label>${esc(t('dept'))}</label><select id="dp">${S.b.cfg.depts.map(d=>`<option value="${d.id}">${esc(d.n)}</option>`).join('')}</select></div><div><label>${esc(t('area'))}</label><input id="ar"></div></div><label>${esc(t('desc'))}</label><textarea id="tx" rows="3" maxlength="400"></textarea><p><button class="btn" id="go">${esc(t('send'))}</button> <span id="msg" class="warn"></span></p></div>`;
 $('#go').onclick=async()=>{const x={name:$('#nm').value,phone:$('#ph').value,dept:$('#dp').value,area:$('#ar').value,text:$('#tx').value,lang:S.lang};$('#go').disabled=true;const r=await api('cv_grv',x);$('#go').disabled=false;if(!r.ok){$('#msg').textContent=r.error;return}localStorage.setItem('gp_cv',JSON.stringify({name:x.name,phone:r.rec?x.phone:'',ref:r.rec.ref}));S.track={ref:r.rec.ref,phone:String(x.phone).replace(/\D/g,'').slice(-10),rec:r.rec,fresh:1};S.tab='track';render()};
}
function trackBody(r){const i=['Received','Routed','Resolved'].indexOf(r.status);
 return `<div class="panel"><h3>${esc(r.ref)}</h3><div class="stepper">${t('st').map((x,k)=>`<div class="${k<i?'done':k===i?'on':''}">${esc(x)}</div>`).join('')}</div><p><b>${esc(r.dept)}</b>${r.area?' | '+esc(r.area):''}<br>${esc(r.text)}</p>${r.status!=='Resolved'?`<p>${esc(t('dueL'))}: <b>${fmtD(r.due)}</b></p>`:''}${r.reply?`<div class="note"><b>${esc(t('repl'))}:</b><br>${esc(r.reply)}</div>`:''}<div class="muted">${r.hist.map(h=>fmtAt(h.at)+': '+esc(h.s)).join('<br>')}</div>${r.status==='Resolved'?(r.rated?`<p class="ok">${esc(t('thanks'))} (${r.rated}/5)</p>`:`<p>${esc(t('rate'))}: ${[1,2,3,4,5].map(n=>`<button class="chip" data-r="${n}">${'★'.repeat(n)}</button>`).join('')}</p>`):''}</div>`}
function trackView(v){
 const sv=saved()||{},tk=S.track||{ref:sv.ref||'',phone:sv.phone||''};
 v.innerHTML=`<div class="panel"><div class="row2"><div><label>${esc(t('ref'))}</label><input id="rf" value="${esc(tk.ref||'')}" placeholder="GV123456"></div><div><label>${esc(t('mob'))}</label><input id="ph" inputmode="numeric" maxlength="10" value="${esc(tk.phone||'')}"></div><div style="flex:0"><button class="btn" id="go">${esc(t('chk'))}</button></div></div><span id="msg" class="warn"></span></div><div id="out"></div>`;
 const show=r=>{$('#out').innerHTML=trackBody(r);$('#out').querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{const x=await api('cv_rate',{ref:r.ref,phone:$('#ph').value,rating:+b.dataset.r});if(x.ok)show(x.rec)})};
 const go=async()=>{const r=await api('cv_track',{ref:$('#rf').value.trim(),phone:$('#ph').value});if(!r.ok){$('#msg').textContent=r.error;$('#out').innerHTML='';return}$('#msg').textContent='';S.track={ref:r.rec.ref,phone:$('#ph').value};show(r.rec)};
 $('#go').onclick=go;if(tk.rec){show(tk.rec);S.track.rec=null}else if(tk.ref&&tk.phone&&tk.ref.startsWith('GV'))go();
}
/* assistant: answers only from the approved data */
function answer(q){
 const x=q.toLowerCase();
 if(/approve|accept|reject|sanction|will i get|guarantee|eligible|পাব|মঞ্জুর|বাতিল|मंजूर|मिलेगा|पात्र/.test(x)&&!/document|fee|ফি|কাগজ/.test(x))return t('nodec');
 if(/status|track|complaint status|স্ট্যাটাস|স্থিতি|स्थिति|स्टेटस/.test(x))return t('trk');
 let best=null,bs=0;
 S.b.services.forEach(s=>{const names=Object.values(s.n).map(n=>n.toLowerCase());let sc=0;names.forEach(n=>{if(x.includes(n))sc+=5});(s.kw||'').toLowerCase().split(/\s+/).filter(w=>w.length>2).forEach(w=>{if(x.includes(w))sc++});if(sc>bs){bs=sc;best=s}});
 if(best&&bs>=1){const wantDoc=/document|paper|carry|need|require|কাগজ|লাগ|कागज|चाहिए|ज़रूरी/.test(x),wantFee=/fee|cost|charge|pay|ফি|খরচ|शुल्क|कितना/.test(x),wantTime=/time|long|days|how soon|সময়|কতদিন|समय|कितने दिन/.test(x),wantWhere=/where|apply|কোথায়|कहां|कहाँ/.test(x);
  const one=[];if(wantDoc)one.push(t('docs')+': '+sdocs(best).join(', '));if(wantFee)one.push(t('fee')+': '+best.fee);if(wantTime)one.push(t('time')+': '+best.time);if(wantWhere)one.push(t('where')+': '+best.where);
  const all=[sn(best),t('fee')+': '+best.fee,t('time')+': '+best.time,t('where')+': '+best.where,t('docs')+': '+sdocs(best).join(', ')];
  return (one.length?[sn(best)].concat(one):all).join('\n')+'\n('+t('src')+': '+best.src+')';}
 let fb=null,fs=0;S.b.faqs.forEach(f=>{let sc=0;f.kw.split(/\s+/).forEach(w=>{if(w&&x.includes(w))sc++});if(sc>fs){fs=sc;fb=f}});
 if(fb&&fs>=1)return fb.a[S.lang]||fb.a.en;
 if(/office|address|phone|call|contact|অফিস|ফোন|कार्यालय|फोन/.test(x))return S.b.cfg.office+'\n'+S.b.cfg.hours+'\n+'+S.b.cfg.phone;
 return t('unk');
}
function askView(v){
 const chips=S.b.services.slice(0,3).map(s=>sn(s)+'?').concat(['Office hours','How to complain']);
 v.innerHTML=`<div class="panel"><p class="muted">${esc(t('ask'))}</p><div class="chat" id="ch" style="overflow:auto"></div><div class="chips">${chips.map(c=>`<button data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div><div class="row2" style="margin-top:6px"><div><input id="qq"></div><div style="flex:0"><button class="btn" id="go">${esc(t('go'))}</button></div></div></div>`;
 const draw=()=>{const c=$('#ch');c.innerHTML=`<div class="m">${esc(t('hi'))}</div>`+S.chat.map(m=>`<div class="m ${m.u?'u':''}">${esc(m.t)}</div>`).join('');c.scrollTop=c.scrollHeight};
 const send=q=>{q=(q||'').trim();if(!q)return;S.chat.push({u:1,t:q});S.chat.push({t:answer(q)});$('#qq').value='';draw()};
 $('#go').onclick=()=>send($('#qq').value);$('#qq').onkeydown=e=>{if(e.key==='Enter')send($('#qq').value)};v.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>send(b.dataset.c));window.answer=answer;draw();
}
init();
