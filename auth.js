/* RSST Document Request – storage, auth, OTP. Front-end demo: data lives in localStorage. */
const DB={get(k,d){try{const v=localStorage.getItem('rsst_'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){localStorage.setItem('rsst_'+k,JSON.stringify(v))}};
const COURSES={'Junior High School':['Grade 9','Grade 10'],
'Senior High School':['Grade 11 - ICT','Grade 11 - STEM','Grade 11 - ABM','Grade 11 - HUMSS','Grade 11 - GAS','Grade 12 - ICT','Grade 12 - STEM','Grade 12 - ABM','Grade 12 - HUMSS','Grade 12 - GAS'],
'College (4-year courses)':['Bachelor of Science in Accountancy','Bachelor of Technical-Vocational Teacher Education (BTVTeD)','Bachelor of Science in Information System','Bachelor of Science in Computer Science','Bachelor of Science in Entrepreneurship']};
const courseOptions=(sel='')=>'<option value="">Select level / course</option>'+Object.entries(COURSES).map(([g,a])=>`<optgroup label="${g}">${a.map(c=>`<option ${c===sel?'selected':''}>${c}</option>`).join('')}</optgroup>`).join('');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fullName=u=>`${u.first} ${u.mi?u.mi.replace(/\.?$/,'.')+' ':''}${u.last}`;

if(!DB.get('users')) DB.set('users',[
 {role:'admin',email:'admin@rsst.edu',password:'admin123',first:'System',last:'Admin',mi:'',idNo:'ADMIN-001',course:''},
 {role:'registrar',email:'registrar@rsst.edu',password:'registrar123',first:'Viola',last:'Buenos Aires',mi:'L',idNo:'REG-001',course:''},
 {role:'cashier',email:'cashier@rsst.edu',password:'cashier123',first:'Cashier',last:'RSST',mi:'',idNo:'CSH-001',course:''}]);

function toast(m,ms=3500){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),ms)}
const Auth={
 users:()=>DB.get('users',[]),
 me(){let e=null;try{e=JSON.parse(sessionStorage.getItem('rsst_session')||localStorage.getItem('rsst_session')||'null')}catch{}return Auth.users().find(u=>u.email===e)||null},
 login(id,pw,remember){id=id.trim().toLowerCase();const u=Auth.users().find(u=>(u.email.toLowerCase()===id||u.idNo.toLowerCase()===id)&&u.password===pw);if(!u)return null;Auth.start(u.email,remember);return u},
 start(email,remember){localStorage.removeItem('rsst_session');sessionStorage.removeItem('rsst_session');(remember?localStorage:sessionStorage).setItem('rsst_session',JSON.stringify(email))},
 logout(){localStorage.removeItem('rsst_session');sessionStorage.removeItem('rsst_session');location.href='index.html'},
 require(){const u=Auth.me();if(!u)location.href='index.html';return u},
 register(d){const us=Auth.users();if(us.some(u=>u.email.toLowerCase()===d.email.toLowerCase()))return'Email is already registered.';
  if(us.some(u=>u.idNo.toLowerCase()===d.idNo.toLowerCase()))return'ID No. is already registered.';
  us.push({...d,role:'student'});DB.set('users',us);Auth.start(d.email,false);return null},
 /* OTP: replace the body of sendOTP with a real email call (EmailJS / your backend) when you deploy. */
 sendOTP(email){const u=Auth.users().find(u=>u.email.toLowerCase()===email.trim().toLowerCase());if(!u)return null;
  const code=String(Math.floor(100000+Math.random()*900000));DB.set('otp',{email:u.email,code,exp:Date.now()+10*60*1000});return code},
 resetPassword(code,npw){const o=DB.get('otp');if(!o||o.exp<Date.now())return'PIN expired. Request a new one.';if(o.code!==code.trim())return'Incorrect PIN.';
  const us=Auth.users();us.find(u=>u.email===o.email).password=npw;DB.set('users',us);localStorage.removeItem('rsst_otp');return null}
};

/* ---- landing page wiring ---- */
if(document.getElementById('authCard')){
 if(Auth.me())location.href='dashboard.html';
 const $=s=>document.querySelector(s);
 $('#regCourse').innerHTML=courseOptions();
 const show=n=>{['login','register','forgot'].forEach(f=>$('#'+f).classList.toggle('hide',f!==n));$('.tabs').classList.toggle('hide',n==='forgot');
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===n))};
 document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>show(b.dataset.tab));
 document.querySelectorAll('.ppLink').forEach(l=>l.onclick=e=>{e.preventDefault();$('#ppModal').classList.remove('hide')});
 $('#ppClose').onclick=()=>$('#ppModal').classList.add('hide');
 $('#ppModal').onclick=e=>{if(e.target.id==='ppModal')e.target.classList.add('hide')};
 $('#toForgot').onclick=e=>{e.preventDefault();show('forgot')};$('#toLogin').onclick=e=>{e.preventDefault();show('login')};
 $('#login').onsubmit=e=>{e.preventDefault();const f=e.target;Auth.login(f.id.value,f.pw.value,f.remember.checked)?location.href='dashboard.html':toast('Wrong email/ID or password.')};
 $('#register').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
  const err=Auth.register({last:f.last.trim(),first:f.first.trim(),mi:f.mi.trim(),idNo:f.idNo.trim(),course:f.course,email:f.email.trim(),password:f.pw});
  err?toast(err):location.href='dashboard.html'};
 let step=1;$('#forgot').onsubmit=e=>{e.preventDefault();const f=e.target;
  if(step===1){const c=Auth.sendOTP(f.email.value);if(!c)return toast('No account found for that email.');
   step=2;$('#f1').classList.add('hide');$('#f2').classList.remove('hide');
   $('#otpDemo').innerHTML=`A 6-digit PIN was sent to <b>${esc(f.email.value)}</b>.<br><small>Demo mode (no email server): your PIN is <b>${c}</b></small>`;f.otp.required=f.npw.required=true}
  else{const err=Auth.resetPassword(f.otp.value,f.npw.value);if(err)return toast(err);toast('Password updated. Please sign in.');step=1;f.reset();$('#f1').classList.remove('hide');$('#f2').classList.add('hide');show('login')}};
 const FEES=[['Form 137/138',160],['TOR',650],['Honorable Dismissal',100],['Good Moral',100],['Certificate of Enrollment',100],['Certificate of Grades',100],['Certificate of Training',100],['Completion Form',25],['Adding/Dropping',25]];
 $('#fees').innerHTML=FEES.map(([n,p])=>`<span>${n} <b>₱${p}</b></span>`).join('');
}
