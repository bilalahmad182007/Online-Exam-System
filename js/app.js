const $=s=>document.querySelector(s),PAGE=document.body.dataset.page;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function toast(m){let t=$('#toast')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'toast'}));t.textContent=m;t.hidden=false;clearTimeout(t.h);t.h=setTimeout(()=>t.hidden=true,3500)}
function download(name,text,type='application/json'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function shell(){
 if(['exam','index','published'].includes(PAGE))return;
 if(!['admin','student'].includes(sessionStorage.role)){location.replace('index.html');return}
 const links=sessionStorage.role==='admin'?[['dashboard','Home'],['create-test','Add exam'],['saved','Saved exams'],['question-bank','Question bank'],['results','Results']]:[['saved','Available exams'],['published','Published results']];
 $('aside').innerHTML='<b>Exam Office</b>'+links.map(([p,n])=>`<a class="${p==PAGE?'on':''}" href="${p}.html">${n}</a>`).join('')+'<a href="#" id="out">Log out</a>';
 $('#out').onclick=async()=>{await db.auth.signOut();sessionStorage.clear();location='index.html'};
}
shell();
if(PAGE=='index'){
 const rows=[1,0,3,2,1].map((k,r)=>`<div>${r+1}${[0,1,2,3].map(j=>`<i ${j==k?`class="f" style="--d:${r*.5}s"`:''}></i>`).join('')}</div>`).join('');
 $('main').removeAttribute('style');
 $('main').innerHTML=`<div class="split"><section class="hero"><h1>Every answer, fairly marked.</h1><div class="sheet" aria-hidden="true">${rows}</div></section><section class="side"><form id="login"><h2>Sign in</h2><p>Choose your account type.</p><label>Account type<select id="role"><option value="admin">Administrator</option><option value="student">Student</option></select></label><label id="email-label">Admin email<input id="u" type="text" autocomplete="username"></label><label>Password<input id="p" type="password" required autocomplete="current-password"></label><label><input type="checkbox" id="see"> Show password</label><button>Sign in</button><p><a href="published.html">View published results</a></p><small>Student login: user / 1234</small></form></section></div>`;
 $('#role').onchange=()=>{$('#email-label').hidden=$('#role').value==='student';$('#u').required=$('#role').value==='admin';$('#u').value=''};
 $('#see').onchange=e=>$('#p').type=e.target.checked?'text':'password';
 $('#login').onsubmit=async e=>{e.preventDefault();const role=$('#role').value,email=role==='student'?'user':$('#u').value;const {error}=await db.auth.signInWithPassword({email,password:$('#p').value});if(!error){sessionStorage.role=role;if(role==='admin'){sessionStorage.admin=1;location='dashboard.html'}else{location='saved.html'}}else{e.target.classList.remove('shake');void e.target.offsetWidth;e.target.classList.add('shake');toast('Wrong login details')}};
}
