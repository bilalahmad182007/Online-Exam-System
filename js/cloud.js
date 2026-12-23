/* Local browser database adapter. Data is stored in this browser only. */
const LOAD=document.currentScript.dataset.load.split(' ');
const read=(k,d=[])=>{try{return JSON.parse(localStorage.getItem('ex_'+k))??d}catch{return d}};
const write=(k,v)=>localStorage.setItem('ex_'+k,JSON.stringify(v));
const adminEmail='admin@exam.local',adminPassword='Admin@12345';
let db={
 auth:{signInWithPassword:async({email,password})=>{const role=email===adminEmail&&password===adminPassword?'admin':email==='user'&&password==='1234'?'student':null;if(role)sessionStorage.role=role;return {error:role?null:{message:'Invalid login'}}},signOut:async()=>{sessionStorage.clear();return {error:null}}},
 rpc:async(name,args={})=>{const tests=read('tests');if(name==='is_admin')return {data:sessionStorage.role==='admin',error:null};if(name==='exam_info'){const t=tests.find(x=>x.id===args.p_id);return {data:t?{...t,count:t.total||t.qs.length,neg:read('set',{neg:true}).neg}:null,error:null}};if(name==='public_results')return {data:read('results').filter(x=>x.approved),error:null};if(name==='start_exam'){if(!['admin','student'].includes(sessionStorage.role))return {data:null,error:{message:'Login required'}};const t=tests.find(x=>x.id===args.p_id);if(!t)return {data:null,error:{message:'Exam missing'}};let qs=[...t.qs].sort(()=>Math.random()-.5).slice(0,+t.total||t.qs.length);const id=uid();write('attempts',[...read('attempts'),{id,info:args.p_info,test:t.name,mins:t.mins,qs,started:Date.now()}]);return {data:{id,qs:qs.map(q=>({q:q.q,o:q.o}))},error:null}};if(name==='submit_exam'){const attempts=read('attempts'),a=attempts.find(x=>x.id===args.p_id);if(!a)return {error:{message:'Attempt missing'}};const ans=args.p_ans||[];let c=0,w=0,sk=0;ans.forEach((v,i)=>v<0?sk++:v===a.qs[i].a?c++:w++);const n=a.qs.length,marks=c-w,pc=Math.round(marks*100/n*100)/100;const [name,inst,roll,cls]=a.info;const r={id:a.id,name,inst,roll,cls,test:a.test,n,c,w,sk,marks,pc,pass:pc>=40,status:pc>=40?'Pass':'Fail',approved:false,date:new Date().toLocaleString(),time:'—'};write('results',[...read('results'),r]);return {error:null}};return {data:null,error:{message:'Unknown operation'}}},
 from:(table)=>{let action='select',payload,filters=[],patch={};const q={select(){action='select';return q},upsert(v){action='upsert';payload=v;return Promise.resolve({error:null})},update(v){action='update';patch=v;return q},delete(){action='delete';return q},eq(k,v){filters.push(x=>x[k]===v);return q},in(k,vs){filters.push(x=>vs.includes(x[k]));return q},then(resolve,reject){let arr=read(table);if(!Array.isArray(arr))arr=[];arr=arr.filter(x=>filters.every(f=>f(x)));if(action==='update'){const all=read(table).map(x=>filters.every(f=>f(x))?{...x,...patch}:x);write(table,all)}if(action==='delete')write(table,read(table).filter(x=>!filters.every(f=>f(x))));resolve({data:arr,error:null})}};return q}
};
(async()=>{const page=document.body.dataset.page,main=document.querySelector('main');if(page==='index'||page==='published'||(page==='exam'&&location.search.includes('preview'))){}else if(page==='exam'){if(!['admin','student'].includes(sessionStorage.role)){location.replace('index.html');return}}else if(sessionStorage.role!=='admin'&&!(page==='saved'&&sessionStorage.role==='student')){location.replace('index.html');return}const add=src=>new Promise((ok,no)=>document.head.append(Object.assign(document.createElement('script'),{src,onload:ok,onerror:no})));await add('js/config.js');if(CFG.url&&CFG.key){await add('lib/supabase.js');if(!await useCloud())return}else await loadExams();for(const src of LOAD)document.body.append(Object.assign(document.createElement('script'),{src,async:false}));})();

/* Online database (Supabase): exams and results shared between all devices. */
async function useCloud(){
 const sb=supabase.createClient(CFG.url,CFG.key),local=db;
 let {data:{session}}=await sb.auth.getSession();
 db={rpc:(n,a)=>sb.rpc(n,a),from:t=>sb.from(t),auth:{
  signInWithPassword:async c=>{if(c.email==='user')return local.auth.signInWithPassword(c);const r=await sb.auth.signInWithPassword(c);if(!r.error&&!(await sb.rpc('is_admin')).data){await sb.auth.signOut();return {error:{message:'Not an admin'}}}if(!r.error)sessionStorage.role='admin';return r},
  signOut:async()=>{sessionStorage.clear();return sb.auth.signOut()}}};
 const save=(k,v)=>{const x=new XMLHttpRequest();try{x.open('POST',CFG.url+'/rest/v1/store',false);x.setRequestHeader('apikey',CFG.key);x.setRequestHeader('Authorization','Bearer '+session.access_token);x.setRequestHeader('Content-Type','application/json');x.setRequestHeader('Prefer','resolution=merge-duplicates');x.send(JSON.stringify({k,v}))}catch{}if(x.status<200||x.status>299){alert('Not saved online. Check the internet, log in again and repeat the change.');return false}return true};
 put=(k,v)=>{if(sessionStorage.role==='admin'&&['tests','bank','set','wa','auto'].includes(k)&&!save(k,v))return false;return putLocal(k,v)};
 const page=document.body.dataset.page;
 if(sessionStorage.role==='admin'&&page!=='index'){
  if(!session){sessionStorage.clear();location.replace('index.html');return false}
  const s=await sb.from('store').select('k,v'),r=await sb.from('results').select('data,approved');
  if(s.error||r.error){alert('Could not load from the online database. Check the internet and reload.');return false}
  s.data.forEach(x=>putLocal(x.k,x.v));
  if(!s.data.some(x=>x.k==='tests')){let t=get('tests');if(!t.length)try{t=await(await fetch('exams.json?t='+Date.now())).json()}catch{}if(t.length&&put('tests',t))alert('Your saved exam is now online.')}
  putLocal('results',r.data.map(x=>({...x.data,approved:x.approved})));
  localStorage.removeItem('ex_token');
 }else if(page==='saved'){
  const {data,error}=await sb.rpc('list_exams');
  if(error)alert('Could not load exams. Check the internet and reload.');else putLocal('tests',data);
 }
 return true;
}
