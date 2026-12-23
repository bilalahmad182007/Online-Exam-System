const get=(k,d=[])=>{try{return JSON.parse(localStorage['ex_'+k])}catch{return d}};
let put=(k,v)=>{try{localStorage['ex_'+k]=JSON.stringify(v);return true}catch{alert('Storage is full or blocked. Back up and delete old data.');return false}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* Shared exams: kept in exams.json in this GitHub repo, so everyone who opens the link sees them. */
const GH=location.hostname.endsWith('.github.io')?(()=>{const owner=location.hostname.split('.')[0],parts=location.pathname.split('/').filter(Boolean),repo=parts[0]&&!parts[0].endsWith('.html')?parts[0]:location.hostname;return `https://api.github.com/repos/${owner}/${repo}/contents/exams.json`})():null;
function publishExams(list){
 let token=localStorage.getItem('ex_token')||(prompt('Paste your GitHub token (only needed once on this device):')||'').trim();
 const call=(method,body)=>{const x=new XMLHttpRequest();x.open(method,GH+(method==='GET'?'?t='+Date.now():''),false);x.setRequestHeader('Authorization','Bearer '+token);x.setRequestHeader('Accept','application/vnd.github+json');x.send(body);return x};
 try{
  if(!token)throw 0;
  const old=call('GET');if(old.status!==200&&old.status!==404)throw old.status;
  let bin='';new TextEncoder().encode(JSON.stringify(list)).forEach(b=>bin+=String.fromCharCode(b));
  const res=call('PUT',JSON.stringify({message:'Update exams',content:btoa(bin),sha:old.status===200?JSON.parse(old.responseText).sha:undefined}));
  if(res.status!==200&&res.status!==201)throw res.status;
  localStorage.setItem('ex_token',token);localStorage.removeItem('ex_unsent');
 }catch(e){
  if(e===401||e===403||e===404)localStorage.removeItem('ex_token');
  localStorage.setItem('ex_unsent','1');
  alert('Saved on this device only. Others cannot see this change yet. Check your GitHub token and internet, then reload the page.');
 }
}
const putLocal=put;
put=(k,v)=>{const ok=putLocal(k,v);if(ok&&k==='tests'&&GH&&sessionStorage.role==='admin')publishExams(v);return ok};
async function loadExams(){
 if(!GH)return;
 const token=sessionStorage.role==='admin'&&localStorage.getItem('ex_token');
 if(sessionStorage.role==='admin'&&localStorage.getItem('ex_unsent'))return publishExams(get('tests'));
 try{
  const r=token?await fetch(GH+'?t='+Date.now(),{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github.raw+json'}}):await fetch('exams.json?t='+Date.now(),{cache:'no-store'});
  if(!r.ok)return;
  const list=await r.json();if(Array.isArray(list))putLocal('tests',list);
 }catch{}
}
