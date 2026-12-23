(async()=>{
const p=new URLSearchParams(location.search),t=p.has('preview')?get('tests').find(x=>x.id==p.get('id')):(await db.rpc('exam_info',{p_id:p.get('id')})).data,box=$('main'),DONE='Your Exam Has Been Submitted. Your Result Has Been Checked.';
box.className='center';
if(!t){box.innerHTML='<div class="card"><h2>Test not found</h2><p>Check the link and your internet, then reload.</p></div>';return}
if(p.has('preview')){if(!sessionStorage.admin)return;box.innerHTML=`<h1>${esc(t.name)}</h1><a class="btn" href="dashboard.html">Back</a>`+t.qs.map((q,i)=>`<div class="card"><b>${i+1}. ${esc(q.q)}</b>${q.o.map((o,j)=>`<div>${'ABCD'[j]}) ${esc(o)} ${j==q.a?'✔':''}</div>`).join('')}</div>`).join('');return}
const KEY='run_'+t.id;let S=get(KEY,null),timer,shown=-1;if(S&&!S.id)S=null;
function start(){
 const note=t.neg?'<li>Correct +1, wrong −1, skipped 0.</li>':'';
 box.innerHTML=`<form class="card"><h1>${esc(t.name)}</h1><p>${esc(t.desc)}</p><ul><li>${t.count} questions, ${t.mins} minutes.</li>${t.perQ?`<li>${t.sec} seconds per question. A question locks when its time ends.</li>`:''}${note}<li>The exam submits itself when time ends.</li></ul>${['Full Name','Institution Name','Roll Number','Class'].map(l=>`<label>${l}<input required></label>`).join('')}<button>Start exam</button></form>`;
 $('form').onsubmit=async e=>{e.preventDefault();const btn=box.querySelector('button');btn.disabled=true;
  const {data,error}=await db.rpc('start_exam',{p_id:t.id,p_info:[...box.querySelectorAll('input')].map(i=>i.value.trim().slice(0,100))});
  if(error){btn.disabled=false;return toast('Could not start. Check the internet and try again.')}
  const qs=data.qs.map(q=>{const m=shuffle([0,1,2,3]);return{q:q.q,o:m.map(i=>q.o[i]),m,sel:-1,left:t.sec}});
  S={id:data.id,info:[...box.querySelectorAll('input')].map(i=>i.value.trim()),qs,cur:0,last:Date.now(),end:Date.now()+t.mins*60000};if(put(KEY,S))run()};
}
const fmt=s=>`${s/60|0}:${String(s%60).padStart(2,'0')}`;
const locked=q=>t.perQ&&q.left<=0;
function draw(){
 const q=S.qs[S.cur];
 const move=shown!=S.cur;shown=S.cur;
 box.innerHTML=`<div class="card row head"><b>${esc(t.name)}</b><span>Total <span class="timer" id="tt"></span></span>${t.perQ?'<span>Question <span class="timer" id="qt"></span></span>':''}</div><div class="bar" title="Answered"><i style="width:${S.qs.filter(x=>x.sel>=0).length/S.qs.length*100}%"></i></div><div class="${move?'slide':''}"><div class="card q"><p>Question ${S.cur+1} of ${S.qs.length}${locked(q)?' (time over, locked)':''}</p><h2>${esc(q.q)}</h2>${q.o.map((o,i)=>`<label class="opt"><input type="radio" name="o" value="${i}" ${q.sel==i?'checked':''} ${locked(q)?'disabled':''}><i>${'ABCD'[i]}</i>${esc(o)}</label>`).join('')}<button class="alt" id="pv">Previous</button><button id="nx">Next</button><button class="alt" id="cl">Clear answer</button></div></div><div class="card nav">${S.qs.map((x,i)=>`<button data-i="${i}" class="${x.sel<0?'alt':''}" style="${i==S.cur?'outline:3px solid var(--a)':''}">${i+1}</button>`).join('')}<br><button class="red" id="sub">Submit exam</button></div>`;
 show();
}
function show(){const e=$('#tt');if(!e)return;const left=Math.ceil((S.end-Date.now())/1000);e.textContent=fmt(Math.max(0,left));e.classList.toggle('warn',left<=60);if(t.perQ)$('#qt').classList.toggle('warn',S.qs[S.cur].left<=10);if(t.perQ)$('#qt').textContent=fmt(Math.max(0,Math.ceil(S.qs[S.cur].left)))}
function tick(){
 const now=Date.now(),q=S.qs[S.cur];if(t.perQ)q.left-=(now-S.last)/1000;S.last=now;
 if(now>=S.end)return submit();
 if(locked(q)){const n=S.qs.length;let k=1;while(k<n&&locked(S.qs[(S.cur+k)%n]))k++;if(k==n)return submit();S.cur=(S.cur+k)%n;put(KEY,S);return draw()}
 put(KEY,S);show();
}
function run(){draw();timer=setInterval(tick,500);tick()}
function submit(){clearInterval(timer);if(!S)return;const done=S;S=null;send(done)}
async function send(r){
 box.innerHTML='<div class="card">Submitting…</div>';
 const {error}=await db.rpc('submit_exam',{p_id:r.id,p_ans:r.qs.map(q=>q.sel<0?-1:q.m[q.sel])});
 if(error){box.innerHTML='<div class="card"><p>Not submitted. Check your internet.</p><button id="re">Try again</button></div>';$('#re').onclick=()=>send(r);return}
 localStorage.removeItem('ex_'+KEY);
 box.innerHTML=`<div class="card done"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><path d="M29 52l14 14 29-31"/></svg><h2>${DONE}</h2><a class="btn" href="published.html">Published results</a></div>`;
 if(t.auto){const num=String(t.wa||'03236105179').replace(/\D/g,'').replace(/^0/,'92'),[name,inst,roll,cls]=r.info;
  setTimeout(()=>location.href=`https://wa.me/${num}?text=${encodeURIComponent(['Exam submitted','Name: '+name,'Institution: '+inst,'Roll no: '+roll,'Class: '+cls,'Exam: '+t.name].join('\n'))}`,2000)}
}
box.onclick=e=>{if(!S)return;const b=e.target.closest('button');if(!b)return;tick();if(!S)return;
 if(b.id=='sub'){if(confirm('Submit your exam now? You cannot change answers after this.'))submit();return}
 if(b.id=='cl'){if(!locked(S.qs[S.cur]))S.qs[S.cur].sel=-1}else if(b.id=='pv')S.cur=Math.max(0,S.cur-1);else if(b.id=='nx')S.cur=Math.min(S.qs.length-1,S.cur+1);else S.cur=+b.dataset.i;
 put(KEY,S);draw()};
box.onchange=e=>{if(S&&e.target.name=='o'&&!locked(S.qs[S.cur])){S.qs[S.cur].sel=+e.target.value;put(KEY,S);draw()}};
S?run():start();
})();
