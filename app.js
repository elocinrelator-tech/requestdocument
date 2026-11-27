/* RSST Document Request – dashboards for student / cashier / registrar / admin */
const U=Auth.require(), ROLE=U.role, $=(s,r=document)=>r.querySelector(s);
const BASE=['Fill out the request form','Pay the fee at the Cashier','Upload a photo of your official receipt','Cashier verifies your payment','Registrar prepares and signs the document','Claim it at the Registrar (bring a valid ID)'];
const DOCS=[
 {id:'f137',name:'Form 137 / 138',fee:160,prep:'Registrar copies your permanent record onto Form 137/138',need:'Clearance, valid ID'},
 {id:'tor',name:'Transcript of Records (TOR)',fee:650,prep:'Registrar prepares the TOR and has it signed and sealed',need:'Clearance, valid ID, purpose (evaluation / employment / further studies)'},
 {id:'hd',name:'Honorable Dismissal',fee:100,prep:'Registrar checks your clearance and issues the dismissal',need:'Clearance, valid ID'},
 {id:'gm',name:'Certificate of Good Moral',fee:100,prep:'Registrar confirms you have no derogatory record',need:'Valid ID'},
 {id:'coe',name:'Certificate of Enrollment',fee:100,prep:'Registrar confirms your enrollment and signs with the Dean',need:'Valid ID'},
 {id:'cog',name:'Certificate of Grades',fee:100,prep:'Registrar encodes your grades and signs with the Dean',need:'Valid ID'},
 {id:'cot',name:'Certificate of Training',fee:100,prep:'Registrar verifies your training record',need:'Valid ID, training details'},
 {id:'cf',name:'Completion Form',fee:25,prep:'Registrar records the completed subject and sends it to your instructor',need:'Subject and instructor details'},
 {id:'ad',name:'Adding and Dropping Form',fee:25,prep:'Registrar lists your added and dropped subjects',need:'Subjects to add / drop'},
 {id:'oth',name:'Others',fee:50,prep:'Registrar reviews your request and prepares the document',need:'Describe what you need in the "Others" box'}];
const FEEOV=()=>DB.get('fees',{}), fee=d=>FEEOV()[d.id]??d.fee, doc=id=>DOCS.find(d=>d.id===id);
const STAT=['Pending payment','Payment submitted','Payment verified','Processing','Ready for release','Released'];
const STAGES=['Requested','Receipt sent','Verified','Processing','Ready','Released'];
const reqs=()=>DB.get('reqs',[]), saveReqs=a=>DB.set('reqs',a), find=ref=>reqs().find(r=>r.ref===ref);
function upd(ref,fn,msg){const a=reqs(),r=a.find(x=>x.ref===ref);fn(r);if(msg)r.history.push({t:Date.now(),by:fullName(U)+' ('+ROLE+')',msg});saveReqs(a);return r}
const nm=f=>`${f.first} ${f.mi?f.mi.replace(/\.?$/,'.')+' ':''}${f.last}`;
const peso=n=>'₱'+Number(n).toLocaleString();
const fdate=t=>new Date(t).toLocaleString('en-PH',{dateStyle:'medium',timeStyle:'short'});
const tag=s=>`<span class="tag ${s.replace(/\s/g,'')}">${s}</span>`;
const timeline=s=>{const i=Math.max(0,STAT.indexOf(s));return `<div class="tl">${STAGES.map((n,k)=>`<div class="${k<=i?'done':''} ${k===i?'now':''}">${n}</div>`).join('')}</div>`};
const steps=d=>{const s=[...BASE];s[4]=d.prep;return `<ol class="steps">${s.map(x=>`<li>${x}</li>`).join('')}</ol><p style="font-size:.85rem;color:var(--mut)"><b>Bring / provide:</b> ${d.need}</p>`};

/* ---------- shell ---------- */
const NAV={student:[['home','Home'],['new','New request'],['mine','My requests'],['process','How it works'],['profile','My profile']],
 cashier:[['pay','Payments to verify'],['paid','Payment history'],['process','How it works']],
 registrar:[['reqs','Requests'],['process','How it works']],
 admin:[['over','Overview'],['users','Users'],['fees','Documents & fees'],['all','All requests'],['process','How it works']]};
$('#who').textContent=fullName(U);$('#role').textContent=ROLE;
$('#me').innerHTML=`<em>${ROLE}</em><b>${esc(fullName(U))}</b><small>${esc(U.idNo)}</small><small>${esc(U.email)}</small>${U.course?`<small>${esc(U.course)}</small>`:''}`;
const drawer=(o)=>{$('#drawer').classList.toggle('open',o);$('#scrim').classList.toggle('open',o)};
$('#burger').onclick=()=>drawer(true);$('#scrim').onclick=()=>drawer(false);$('#logout').onclick=Auth.logout;
let cur='';
function go(v,arg){cur=v;drawer(false);$('#nav').innerHTML=NAV[ROLE].map(([k,l])=>`<a data-go="${k}" class="${k===v?'on':''}">${l}</a>`).join('');
 const t=(NAV[ROLE].find(n=>n[0]===v)||['','New request'])[1];$('#title').textContent='RSST Document Request · '+t;$('#view').innerHTML=(V[v]||V[NAV[ROLE][0][0]])(arg);scrollTo(0,0)}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)return go(g.dataset.go,g.dataset.arg);
 const a=e.target.closest('[data-act]');if(a)A[a.dataset.act]?.(a.dataset.ref,a.dataset)});
const modal=h=>{$('#modal').innerHTML=`<div class="modal"><div><button class="btn o sm x" data-act="close">Close ✕</button>${h}</div></div>`};
const table=(h,rows)=>`<div class="tw"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${h.length}" style="color:var(--mut)">Nothing here yet.</td></tr>`}</tbody></table></div>`;
const mine=()=>reqs().filter(r=>r.email===U.email).sort((a,b)=>b.created-a.created);

/* ---------- views ---------- */
const V={
 home(){const m=mine(),ready=m.filter(r=>r.status==='Ready for release');
  return `<h1>Hello, ${esc(U.first)}!</h1><p>What do you need today?</p>
  <div class="stats"><div class="stat"><b>${m.length}</b><span>Total requests</span></div><div class="stat"><b>${m.filter(r=>!['Ready for release','Released'].includes(r.status)).length}</b><span>In progress</span></div><div class="stat"><b>${ready.length}</b><span>Ready to claim</span></div></div>
  ${ready.length?`<div class="card"><h3>Ready for pick-up</h3>${ready.map(r=>`<p>✅ <b>${doc(r.doc).name}</b> (${r.ref}) — claim it at the Registrar with a valid ID.</p>`).join('')}</div>`:''}
  <button class="btn y" data-go="new">Request a document</button> <button class="btn o" data-go="mine">Track my requests</button>`},
 new(id){if(id)return V.form(id);return `<h1>Choose a document</h1><div class="docs">${DOCS.map(d=>`<button class="doc" data-go="new" data-arg="${d.id}"><b>${d.name}</b><span class="fee">${peso(fee(d))}</span></button>`).join('')}</div>`},
 form(id){const d=doc(id),T=(c,v='')=>`value="${esc(v)}"`;
  return `<button class="btn o sm" data-go="new">← All documents</button><h1 style="margin-top:.8rem">${d.name} <span class="tag">${peso(fee(d))}</span></h1>
  <div class="split"><form class="card" id="reqForm" data-doc="${d.id}">
   <h3>Applicant's form</h3>
   <label>Student's name</label><div class="row" style="grid-template-columns:2fr 2fr 1fr"><input name="last" placeholder="Last name" ${T(0,U.last)} required><input name="first" placeholder="First name" ${T(0,U.first)} required><input name="mi" placeholder="M.I." maxlength="2" ${T(0,U.mi)}></div>
   <div class="row"><div><label>Level / Course</label><select name="course" required>${courseOptions(U.course)}</select></div><div><label>School year</label><input name="sy" placeholder="2025-2026" required></div></div>
   <div class="row"><div><label>Student ID No.</label><input name="idNo" ${T(0,U.idNo)} required></div><div><label>Date of graduation (if applicable)</label><input name="grad" type="date"></div></div>
   <label>Purpose</label>
   ${d.id==='tor'?`<div class="card" style="background:var(--sky)"><b>A. Transcript of Records (TOR)</b><label class="chk"><input type="checkbox" name="p" value="Evaluation"> 1. Evaluation</label><label class="chk"><input type="checkbox" name="p" value="Employment/Promotion"> 2. Employment/Promotion</label><label class="chk"><input type="checkbox" name="p" value="For further studies"> 3. For further studies</label><input name="college" placeholder="Specify the college / university"></div>`:''}
   <label>${d.id==='tor'?'B. Others':'Purpose / Others'} (fill the box)</label><input name="others" placeholder="e.g. Scholarship in Brgy. Mambog, Binangonan, Rizal" ${d.id==='oth'?'required':''}>
   <div class="row"><div><label>Contact no.</label><input name="contact" required></div><div><label>Date</label><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required></div></div>
   <label>Permanent address</label><input name="addr" required>
   <div class="card" style="background:#fff8dc;margin-top:1rem"><b>Payment receipt</b> <small>(optional now — you can upload it later in My requests)</small>
    <label>Official receipt no.</label><input name="orNo"><label>Photo / PDF of receipt (max 1.5 MB)</label><input name="rcpt" type="file" accept="image/*,.pdf"></div>
   <button class="btn y" style="margin-top:.8rem">Submit request</button></form>
   <div class="card"><h3>How this works</h3>${steps(d)}</div></div>`},
 mine(){const m=mine();return `<h1>My requests</h1>${m.map(r=>`<div class="stub"><div><code>${r.ref}</code> · <b>${doc(r.doc).name}</b> · ${peso(r.fee)}<br><small>${fdate(r.created)}</small>${timeline(r.status)}</div>
  <div class="acts">${tag(r.status)}<button class="btn sm o" data-act="track" data-ref="${r.ref}">Track</button>${r.status==='Pending payment'?`<button class="btn sm y" data-act="receipt" data-ref="${r.ref}">Upload receipt</button>`:''}</div></div>`).join('')||'<div class="card">No requests yet. <a data-go="new" href="#" onclick="return false">Make your first one.</a></div>'}`},
 profile(){return `<h1>My profile</h1><div class="card"><p><b>Name:</b> ${esc(fullName(U))}<br><b>ID No.:</b> ${esc(U.idNo)}<br><b>Course:</b> ${esc(U.course)}<br><b>Email:</b> ${esc(U.email)}</p><p style="color:var(--mut)">These details auto-fill your request forms.</p></div>`},
 process(){return `<h1>How each document is processed</h1>${DOCS.map(d=>`<details><summary>${d.name} — ${peso(fee(d))}</summary>${steps(d)}</details>`).join('')}`},
 pay(){const l=reqs().filter(r=>r.status==='Payment submitted');return `<h1>Payments to verify</h1><div class="card">${table(['Ref','Student','Document','Amount','OR no.','Sent',''],l.map(r=>`<tr><td>${r.ref}</td><td>${esc(nm(r.form))}</td><td>${doc(r.doc).name}</td><td>${peso(r.fee)}</td><td>${esc(r.orNo||'—')}</td><td>${fdate(r.receipt.t)}</td><td><button class="btn sm" data-act="viewpay" data-ref="${r.ref}">Review</button></td></tr>`))}</div>
  <div class="card"><b>Awaiting student receipt:</b> ${reqs().filter(r=>r.status==='Pending payment').length} request(s)</div>`},
 paid(){return `<h1>Payment history</h1><div class="card">${table(['Ref','Student','Document','Amount','OR no.','Verified by'],reqs().filter(r=>r.verifiedBy).map(r=>`<tr><td>${r.ref}</td><td>${esc(nm(r.form))}</td><td>${doc(r.doc).name}</td><td>${peso(r.fee)}</td><td>${esc(r.orNo||'—')}</td><td>${esc(r.verifiedBy)}</td></tr>`))}</div>`},
 reqs(f){f=f||'';const l=reqs().filter(r=>!f||r.status===f).sort((a,b)=>b.created-a.created);
  return `<h1>Requests</h1><div class="card"><select id="flt" onchange="go('reqs',this.value)" style="max-width:260px"><option value="">All statuses</option>${STAT.map(s=>`<option ${s===f?'selected':''}>${s}</option>`).join('')}</select></div>
  <div class="card">${table(['Ref','Student','Document','Date','Status',''],l.map(r=>`<tr><td>${r.ref}</td><td>${esc(nm(r.form))}</td><td>${doc(r.doc).name}</td><td>${fdate(r.created)}</td><td>${tag(r.status)}</td><td><button class="btn sm" data-act="open" data-ref="${r.ref}">Open template</button></td></tr>`))}</div>`},
 over(){const a=reqs(),sum=a.filter(r=>r.verifiedBy).reduce((s,r)=>s+r.fee,0);
  return `<h1>Overview</h1><div class="stats"><div class="stat"><b>${a.length}</b><span>Requests</span></div><div class="stat"><b>${a.filter(r=>r.status==='Payment submitted').length}</b><span>Awaiting cashier</span></div><div class="stat"><b>${a.filter(r=>['Payment verified','Processing'].includes(r.status)).length}</b><span>With registrar</span></div><div class="stat"><b>${peso(sum)}</b><span>Verified payments</span></div><div class="stat"><b>${Auth.users().filter(u=>u.role==='student').length}</b><span>Students</span></div></div>`},
 users(){return `<h1>Users</h1><div class="card"><h3>Add staff</h3><form id="staffForm" class="row"><input name="first" placeholder="First name" required><input name="last" placeholder="Last name" required><input name="email" type="email" placeholder="Email" required><input name="pw" placeholder="Password" required><select name="role"><option>cashier</option><option>registrar</option><option>admin</option></select><button class="btn y">Add</button></form></div>
  <div class="card">${table(['Name','ID No.','Email','Role',''],Auth.users().map(u=>`<tr><td>${esc(fullName(u))}</td><td>${esc(u.idNo)}</td><td>${esc(u.email)}</td><td>${u.role}</td><td>${u.email===U.email?'':`<button class="btn sm d" data-act="deluser" data-ref="${esc(u.email)}">Delete</button>`}</td></tr>`))}</div>`},
 fees(){return `<h1>Documents & fees</h1><div class="card">${table(['Document','Fee (₱)',''],DOCS.map(d=>`<tr><td>${d.name}</td><td><input type="number" min="0" value="${fee(d)}" id="fee_${d.id}" style="max-width:120px"></td><td><button class="btn sm" data-act="savefee" data-ref="${d.id}">Save</button></td></tr>`))}</div>`},
 all(){return V.reqs('').replace('<h1>Requests</h1>','<h1>All requests</h1>')}
};

/* ---------- actions ---------- */
const A={
 close(){$('#modal').innerHTML=''},
 track(ref){const r=find(ref);modal(`<h2>${doc(r.doc).name} <small>${r.ref}</small></h2>${timeline(r.status)}<p>${tag(r.status)}</p>${r.note?`<p style="color:var(--bad)"><b>Cashier note:</b> ${esc(r.note)}</p>`:''}<h3>Activity</h3>${r.history.map(h=>`<p style="margin:.2rem 0"><small>${fdate(h.t)}</small> — ${esc(h.msg)}</p>`).join('')}`)},
 receipt(ref){modal(`<h2>Upload receipt for ${ref}</h2><form id="rcptForm" data-ref="${ref}"><label>Official receipt no.</label><input name="orNo" required><label>Photo / PDF (max 1.5 MB)</label><input name="rcpt" type="file" accept="image/*,.pdf" required><p><button class="btn y">Send to cashier</button></p></form>`)},
 viewpay(ref){const r=find(ref),img=r.receipt.type.startsWith('image')?`<img src="${r.receipt.data}" style="max-width:100%;max-height:60vh;border:1px solid var(--line)">`:`<a href="${r.receipt.data}" download="${esc(r.receipt.name)}">Download ${esc(r.receipt.name)}</a>`;
  modal(`<h2>${r.ref} · ${doc(r.doc).name} · ${peso(r.fee)}</h2><p>${esc(nm(r.form))} · OR no. <b>${esc(r.orNo)}</b></p>${img}<label>Reason (if rejecting)</label><input id="why"><p><button class="btn" data-act="verify" data-ref="${ref}">Verify payment</button> <button class="btn d" data-act="reject" data-ref="${ref}">Reject</button></p>`)},
 verify(ref){upd(ref,r=>{r.status='Payment verified';r.verifiedBy=fullName(U);r.note=''},'Payment verified');A.close();toast('Payment verified. Sent to Registrar.');go('pay')},
 reject(ref){const w=$('#why').value||'Receipt unclear';upd(ref,r=>{r.status='Pending payment';r.note=w;r.receipt=null},'Receipt rejected: '+w);A.close();go('pay')},
 open(ref){const r=find(ref),g=r.reg;
  modal(`<h2>${doc(r.doc).name} <small>${r.ref}</small> ${tag(r.status)}</h2><div class="split"><div><div class="prev"><div class="sheet" id="pv">${tpl(r)}</div></div></div>
  <form id="regForm" data-ref="${ref}"><h3>Fill in</h3><label>Title</label><select name="title"><option ${g.title==='Ms.'?'selected':''}>Ms.</option><option ${g.title==='Mr.'?'selected':''}>Mr.</option></select>
  <label>Year level</label><input name="year" value="${esc(g.year)}" placeholder="Third Year"><label>Term / heading</label><input name="term" value="${esc(g.term)}" placeholder="2025-2026 3RD Year 1st Semester">
  <label>Date issued</label><input name="issued" type="date" value="${g.issued}"><label>Grades / subjects (one per line: Subject | Grade | Units)</label><textarea name="grades" rows="7" placeholder="Information Assurance &amp; Security | 1.25 | 3">${esc(g.grades)}</textarea>
  <p><button class="btn o">Save &amp; refresh</button> <button type="button" class="btn y" data-act="print" data-ref="${ref}">Print / Save PDF</button></p>
  <hr><b>Status</b><p>${r.status==='Payment verified'||r.status==='Processing'||r.status==='Ready for release'?`<button type="button" class="btn sm" data-act="st" data-ref="${ref}" data-s="Processing">Processing</button> <button type="button" class="btn sm" data-act="st" data-ref="${ref}" data-s="Ready for release">Ready for release</button> <button type="button" class="btn sm" data-act="st" data-ref="${ref}" data-s="Released">Released</button>`:'<small>Waiting for the cashier to verify payment.</small>'}</p></form></div>`)},
 st(ref,d){upd(ref,r=>r.status=d.s,'Status: '+d.s);toast('Updated to '+d.s);A.open(ref);go(cur)},
 print(ref){const r=find(ref),old=document.title;document.title=`${doc(r.doc).name} - ${r.form.last.toUpperCase()}, ${r.form.first.toUpperCase()} ${(r.form.mi||'').toUpperCase()}`.trim();
  $('#printArea').innerHTML=`<div class="sheet">${tpl(r)}</div>`;document.body.classList.add('printing');window.print();document.body.classList.remove('printing');document.title=old},
 deluser(e){if(confirm('Delete this user?')){DB.set('users',Auth.users().filter(u=>u.email!==e));go('users')}},
 savefee(id){const f=FEEOV();f[id]=+$('#fee_'+id).value;DB.set('fees',f);toast('Fee saved')}
};
const readFile=(f)=>new Promise((ok,no)=>{if(!f)return ok(null);if(f.size>1.5e6)return no('File is too big (max 1.5 MB).');const R=new FileReader();R.onload=()=>ok({name:f.name,type:f.type,data:R.result,t:Date.now()});R.readAsDataURL(f)});
document.addEventListener('submit',async e=>{const f=e.target;e.preventDefault();
 if(f.id==='reqForm'){const d=doc(f.dataset.doc),x=Object.fromEntries(new FormData(f));let rc;try{rc=await readFile(f.rcpt.files[0])}catch(m){return toast(m)}
  const p=[...f.querySelectorAll('[name=p]:checked')].map(i=>i.value);
  const form={...x,purposes:p};delete form.rcpt;delete form.p;
  const ref='RSST-'+Date.now().toString(36).toUpperCase().slice(-5)+Math.floor(Math.random()*90+10);
  const r={ref,email:U.email,doc:d.id,fee:fee(d),form,created:Date.now(),status:rc?'Payment submitted':'Pending payment',orNo:x.orNo||'',receipt:rc,note:'',
   reg:{title:'Ms.',year:'',term:'',issued:new Date().toISOString().slice(0,10),grades:''},history:[{t:Date.now(),by:fullName(U),msg:'Request submitted. Sent to Registrar.'}]};
  if(rc)r.history.push({t:Date.now(),by:fullName(U),msg:'Receipt uploaded'});
  saveReqs([...reqs(),r]);toast('Request '+ref+' submitted!');go('mine')}
 if(f.id==='rcptForm'){let rc;try{rc=await readFile(f.rcpt.files[0])}catch(m){return toast(m)}
  upd(f.dataset.ref,r=>{r.receipt=rc;r.orNo=f.orNo.value;r.status='Payment submitted';r.note=''},'Receipt uploaded');A.close();toast('Receipt sent to the cashier.');go('mine')}
 if(f.id==='regForm'){const x=Object.fromEntries(new FormData(f));upd(f.dataset.ref,r=>Object.assign(r.reg,x),'Registrar updated template');A.open(f.dataset.ref)}
 if(f.id==='staffForm'){const x=Object.fromEntries(new FormData(f)),us=Auth.users();if(us.some(u=>u.email===x.email))return toast('Email already used.');
  us.push({role:x.role,email:x.email,password:x.pw,first:x.first,last:x.last,mi:'',idNo:x.role.slice(0,3).toUpperCase()+'-'+String(us.length+1).padStart(3,'0'),course:''});DB.set('users',us);go('users')}
 if(f.id==='chatForm'){const i=f.q,t=i.value.trim();if(t){say(t,'u');setTimeout(()=>say(botReply(t),'b'),250);i.value=''}}
});

/* ---------- printable templates ---------- */
const SIG={reg:['VIOLA L. BUENOS AIRES','Registrar'],dean:['RULLY P. DELOS POYOS, PhD.','College Dean'],assoc:['MARIE TESSIE A. VICENTE, PhD.','Associate Dean']};
const ordinal=d=>{const n=d.getDate(),v=n%100;return n+'<sup>'+((v>=11&&v<=13)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'))+'</sup>'};
const given=s=>{const d=new Date(s+'T00:00:00');return `Given this ${ordinal(d)} day of ${d.toLocaleString('en',{month:'long'})} ${d.getFullYear()}.`};
const sigs=a=>a.map((k,i)=>`<div class="sig ${k==='reg'?'l':''}"><b>${SIG[k][0]}</b>${SIG[k][1]}</div>`).join('');
const rows=g=>(g||'').split('\n').filter(l=>l.trim()).map(l=>l.split('|').map(s=>esc(s.trim())));
function purpose(f){return [...(f.purposes||[]).map(p=>p==='For further studies'&&f.college?`further studies (${esc(f.college)})`:p.toLowerCase()),f.others&&esc(f.others)].filter(Boolean).join(', ')||'whatever legal purpose it may serve'}
function tpl(r){const f=r.form,g=r.reg,N=esc(nm(f)).toUpperCase(),t=g.title,P=purpose(f),yr=esc(g.year||'________'),C=esc(f.course),sy=esc(f.sy);
 const head=`<div class="lh"><img src="assets/logo.jpg" alt=""><div><h4>Renaissance School of Science and Technology, INC.</h4><small>04 National Road, Sitio Paglabas, Brgy., San Pedro, Morong, Rizal<br>📱 0977-801-8915 / ☎ 2136261<br>✉ renaissance.oic@gmail.com / rsst.collegeregistrar2019@gmail.com</small></div></div>`;
 const info=`<table><tr><td>Name:</td><td><b>${N}</b></td><td>Student No.:</td><td>${esc(f.idNo)}</td></tr><tr><td>Course:</td><td>${C}</td><td>Year Level:</td><td>${yr}</td></tr></table>`;
 const grid=(h)=>`<table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr><tr><td colspan="${h.length}"><b>${esc(g.term||sy)}</b></td></tr>${rows(g.grades).map(c=>`<tr>${h.map((_,i)=>`<td>${c[i]||''}</td>`).join('')}</tr>`).join('')}</table>`;
 let title,body,sg=['dean','assoc'];
 switch(r.doc){
  case'coe':title='CERTIFICATE OF ENROLLMENT';body=`<p>This is to certify that <b><u>${t.toUpperCase()} ${N}</u></b> is enrolled in this institution, ${yr} student under ${C} Academic year ${sy}.</p><p>This certification is issued upon the request of <u>${t} ${esc(f.last)}</u> for ${P}.</p>`;break;
  case'cog':title='CERTIFICATE OF GRADES';body=info+grid(['Descriptive Title','Grades','Units','Remarks'])+`<p>This Certification is issued upon the request of the student concerned for ${P} only.</p>`;sg=['reg','dean','assoc'];break;
  case'gm':title='CERTIFICATE OF GOOD MORAL CHARACTER';body=`<p>This is to certify that <b><u>${t.toUpperCase()} ${N}</u></b>, ${C}, ${sy}, of this institution has maintained good moral character and has no derogatory record on file.</p><p>This certification is issued upon the request of <u>${t} ${esc(f.last)}</u> for ${P}.</p>`;break;
  case'hd':title='HONORABLE DISMISSAL';body=`<p>This is to certify that <b><u>${t.toUpperCase()} ${N}</u></b>, ${C}, Student No. ${esc(f.idNo)}, is hereby granted <b>Honorable Dismissal</b> from this institution, with no pending accountabilities, for ${P}.</p>`;break;
  case'cot':title='CERTIFICATE OF TRAINING';body=`<p>This is to certify that <b><u>${t.toUpperCase()} ${N}</u></b>, ${C}, has satisfactorily completed training with this institution (${esc(g.term||'details to be filled in')}).</p><p>This certification is issued upon request for ${P}.</p>`;break;
  case'tor':title='OFFICIAL TRANSCRIPT OF RECORDS';body=info+(f.grad?`<p style="text-indent:0">Date of graduation: ${esc(f.grad)}</p>`:'')+grid(['Descriptive Title','Grades','Units','Remarks'])+`<p>Issued for ${P}.</p>`;sg=['reg','dean'];break;
  case'f137':title='FORM 137 / 138 — PERMANENT RECORD';body=info+grid(['Subject','Grade','Units','Remarks'])+`<p>Issued upon request of the student for ${P}.</p>`;sg=['reg'];break;
  case'cf':title='COMPLETION FORM';body=info+grid(['Subject','Completed grade','Units','Instructor'])+`<p>The above-named student has completed the requirements for the incomplete grade(s) listed.</p>`;sg=['reg','dean'];break;
  case'ad':title='ADDING AND DROPPING FORM';body=info+grid(['Subject','Add / Drop','Units','Remarks'])+`<p>Approved for ${esc(g.term||sy)}.</p>`;sg=['reg','dean'];break;
  default:title='CERTIFICATION';body=`<p>This is to certify that <b><u>${t.toUpperCase()} ${N}</u></b>, ${C}, Student No. ${esc(f.idNo)}, requested the following: ${P}.</p>`}
 return head+`<h3 class="t">${title}</h3>${body}<p style="text-indent:0;text-align:center;margin-top:24px">${given(g.issued)}</p>${sigs(sg)}<div class="seal">Not Valid without<br>School Seal</div>`}

/* ---------- chatbot ---------- */
const chat=document.createElement('div');
chat.innerHTML=`<button class="fab" id="fab">💬 Ask RSST Bot</button><div class="chat hide" id="chat"><header>RSST Bot · here to help</header><div class="msgs" id="msgs"></div><div class="qs" id="qs"></div><form id="chatForm"><input name="q" placeholder="Type your question…" autocomplete="off"><button class="btn sm">Send</button></form></div>`;
document.body.append(chat);
const say=(t,w)=>{const m=document.createElement('div');m.className='m '+w;m.textContent=t;$('#msgs').append(m);$('#msgs').scrollTop=1e9};
$('#fab').onclick=()=>{$('#chat').classList.toggle('hide');if(!$('#msgs').children.length){say(`Hi ${U.first}! I can explain the steps, fees, receipts, and track your requests.`,'b');
 $('#qs').innerHTML=['How do I request?','Fees','Upload receipt','Track my request','Forgot password'].map(q=>`<button type="button">${q}</button>`).join('');$('#qs').onclick=e=>{if(e.target.tagName==='BUTTON'){say(e.target.textContent,'u');say(botReply(e.target.textContent),'b')}}}};
function botReply(q){q=q.toLowerCase();
 const code=q.match(/rsst-\w+/i);if(code){const r=find(code[0].toUpperCase());return r?`${r.ref}: ${doc(r.doc).name} — ${r.status}.`:'I could not find that reference number.'}
 if(/track|status|where|request ko|my request/.test(q)){const m=mine();return m.length?'Your requests:\n'+m.map(r=>`• ${r.ref} ${doc(r.doc).name}: ${r.status}`).join('\n'):'You have no requests yet. Go to New request to start.'}
 if(/fee|price|how much|magkano|cost/.test(q))return 'Fees:\n'+DOCS.map(d=>`• ${d.name}: ${peso(fee(d))}`).join('\n');
 if(/receipt|resibo|pay|bayad/.test(q))return 'Pay at the Cashier, then open My requests → Upload receipt and send a photo with the OR number. The cashier verifies it, then the Registrar prepares your document.';
 if(/request|how|process|paano|steps/.test(q))return 'Steps:\n'+BASE.map((s,i)=>`${i+1}. ${s}`).join('\n')+'\n\nOpen "How it works" in the menu for each document.';
 if(/password|otp|pin|login/.test(q))return 'On the sign-in page tap "Forgot password?", enter your email, and we send a 6-digit PIN (valid 10 minutes).';
 if(/ready|claim|pick|release/.test(q))return 'When your status is "Ready for release", visit the Registrar with a valid ID.';
 if(/contact|phone|email|office/.test(q))return 'Registrar: 0977-801-8915 / 2136261 · rsst.collegeregistrar2019@gmail.com';
 return 'I can help with: how to request, fees, uploading a receipt, tracking your request, or passwords. Try one of those!'}

go(NAV[ROLE][0][0]);
