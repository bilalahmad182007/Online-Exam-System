if(PAGE=='dashboard'){
 const draw=()=>{const T=get('tests'),B=get('bank'),R=get('results'),s=get('set',{neg:true});
 $('main').innerHTML=`<h1>What would you like to do?</h1><div class="grid">${[['create-test','1. Add exam','Add questions and save'],['saved','2. Saved exams',T.length+' saved, start any one'],['results','3. Results',R.length+' checked']].map(([h,a,b])=>`<a class="card stat tile" href="${h}.html"><strong>${a}</strong>${b}</a>`).join('')}</div>
 <div class="card"><label>Teacher WhatsApp number<input id="wa" value="${esc(get('wa','03236105179'))}"></label><label><input type="checkbox" id="auto" ${get('auto',true)?'checked':''}> Open WhatsApp with the result after each exam</label></div>
 <div class="card"><h2>Backup</h2><button id="bk">Download backup</button><label>Restore backup<input type="file" id="rs" accept=".json"></label></div>`;
 $('#wa').onchange=e=>{put('wa',e.target.value);toast('Number saved')};$('#auto').onchange=e=>put('auto',e.target.checked);
 $('#bk').onclick=()=>download('exam-backup.json',JSON.stringify({tests:T,bank:B,results:R,set:s}));
 $('#rs').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(![d.tests,d.bank,d.results].every(Array.isArray))throw 0;if(!confirm('Replace all current data?'))return;['tests','bank','results','set'].forEach(k=>put(k,d[k]||{neg:true}));draw();toast('Backup restored')}catch{toast('Not a valid backup file')}};
 };draw();
}
if(PAGE=='saved'){
 const T=get('tests');
 const draw=()=>{$('main').innerHTML=`<h1>Saved exams</h1><div class="grid">${T.map(t=>`<div class="card" data-id="${t.id}"><h2>${esc(t.name)}</h2><p>${t.total||t.qs.length} questions, ${t.mins} minutes${t.perQ?`, ${t.sec}s each`:''}</p><button data-do="start">Start exam</button><br>${sessionStorage.role==='student'?'':[[ 'edit','Edit'],['view','Preview'],['dup','Duplicate'],['link','Copy link']].map(([a,n])=>`<button class="alt" data-do="${a}">${n}</button>`).join('')+`<button class="red" data-do="del">Delete</button>`}</div>`).join('')||'<div class="card">No saved exams yet. <a href="create-test.html">Add your first exam</a></div>'}</div>`};
 draw();
 $('main').onclick=e=>{const a=e.target.dataset.do;if(!a)return;const t=T.find(x=>x.id==e.target.closest('[data-id]').dataset.id),url=new URL('exam.html?id='+t.id,location).href;
  if(a=='start')location=url;else if(a=='edit')location='create-test.html?id='+t.id;else if(a=='view')location=url+'&preview=1';else if(a=='link')prompt('Copy the exam link:',url);
  else{if(a=='dup')T.push({...t,id:uid(),name:t.name+' (copy)'});else if(confirm('Delete this exam?'))T.splice(T.indexOf(t),1);else return;put('tests',T);draw()}};
}
if(PAGE=='create-test'){
 const T=get('tests'),id=new URLSearchParams(location.search).get('id');
 const t=T.find(x=>x.id==id)||{id:uid(),name:'',mins:30,sec:60,perQ:false,desc:'',total:'',qs:get('pick')};
 $('main').innerHTML=`<h1>${id?'Edit':'Add'} exam</h1><h2>Step 1: Add questions</h2><button id="t1">One question</button><button class="alt" id="t2">Bulk import</button>
 <form class="card" id="one"><label>Question<textarea id="q" required></textarea></label><p>Type four options and tick the correct one.</p>${[0,1,2,3].map(i=>`<div class="row"><input type="radio" class="ck" name="c" value="${i}" required aria-label="Option ${'ABCD'[i]} is correct"><b>${'ABCD'[i]}</b><input class="o" required></div>`).join('')}<button>Add question</button></form>
 <div class="card" id="imp" hidden></div><div id="ed"></div>
 <form class="card" id="save"><h2>Step 2: Name and save</h2><label>Exam name<input id="name" required value="${esc(t.name)}"></label><label>Time (minutes)<input id="mins" type="number" min="1" required value="${t.mins}"></label><details><summary>More settings</summary><label><input type="checkbox" id="perQ" ${t.perQ?'checked':''}> Timer for each question</label><label>Seconds per question<input id="sec" type="number" min="5" value="${t.sec}"></label><label>Number of random questions (blank = all)<input id="total" type="number" min="1" value="${t.total}"></label><label>Instructions<textarea id="desc">${esc(t.desc)}</textarea></label></details><button>Save exam</button></form>`;
 const draw=editor($('#ed'),t.qs);
 const tab=b=>{$('#one').hidden=b;$('#imp').hidden=!b;$('#t1').className=b?'alt':'';$('#t2').className=b?'':'alt'};
 $('#t1').onclick=()=>tab(false);$('#t2').onclick=()=>tab(true);
 importer($('#imp'),r=>{t.qs.push(...r);draw()});
 $('#one').onsubmit=e=>{e.preventDefault();t.qs.push({...blank(),q:$('#q').value,o:[...e.target.querySelectorAll('.o')].map(x=>x.value),a:+e.target.c.value});e.target.reset();draw();toast(`Question ${t.qs.length} added`)};
 $('#save').onsubmit=e=>{e.preventDefault();const n=t.qs.length,total=+$('#total').value||'';
  if(!n||!t.qs.every(valid))return toast('Add questions and correct every red one first');if(total>n)return toast(`Only ${n} questions available`);
  Object.assign(t,{name:$('#name').value,mins:+$('#mins').value,sec:+$('#sec').value||60,perQ:$('#perQ').checked,desc:$('#desc').value,total});
  const i=T.findIndex(x=>x.id==t.id);i<0?T.push(t):T[i]=t;
  if(!put('tests',T))return;
  const B=get('bank'),have=new Set(B.map(norm));put('bank',B.concat(t.qs.filter(q=>!have.has(norm(q)))));put('pick',[]);location='saved.html'};
}
if(PAGE=='question-bank'){
 const B=get('bank'),sel=new Set();let s='',c='';
 $('main').innerHTML=`<h1>Question bank</h1><div class="card" id="imp"></div><div class="card"><div class="row"><input id="s" placeholder="Search questions"><select id="c"></select></div><button id="add">Add question</button><button class="alt" id="all">Select all shown</button><button class="alt" id="none">Clear selection</button><button class="alt" id="cat">Set subject of selected</button><button class="red" id="rm">Delete selected</button><button class="alt" id="exp">Export bank</button><div class="row"><input id="n" type="number" placeholder="Random count"><button id="rand">Test from random</button><button id="use">Test from selected</button></div><label>Import bank (JSON)<input type="file" id="jf" accept=".json"></label></div><div id="ed"></div>`;
 const match=q=>(!c||q.cat==c)&&(q.q+q.o.join(' ')).toLowerCase().includes(s);
 const cats=()=>$('#c').innerHTML='<option value="">All subjects</option>'+[...new Set(B.map(q=>q.cat))].map(x=>`<option ${x==c?'selected':''}>${esc(x)}</option>`).join('');
 const save=()=>{put('bank',B);cats()};
 const draw=editor($('#ed'),B,{changed:save,select:sel,filter:match});cats();
 const up=()=>{save();draw()};
 importer($('#imp'),r=>{B.unshift(...r);up()});
 $('#s').oninput=e=>{s=e.target.value.toLowerCase();draw()};$('#c').onchange=e=>{c=e.target.value;draw()};
 $('#add').onclick=()=>{s=c='';$('#s').value='';B.unshift(blank());up()};
 $('#all').onclick=()=>{B.filter(match).forEach(q=>sel.add(q.id));draw()};$('#none').onclick=()=>{sel.clear();draw()};
 $('#cat').onclick=()=>{const v=prompt('Subject name');if(v){B.forEach(q=>sel.has(q.id)&&(q.cat=v));up()}};
 $('#rm').onclick=()=>{if(sel.size&&confirm(`Delete ${sel.size} questions?`)){for(let i=B.length;i--;)if(sel.has(B[i].id))B.splice(i,1);sel.clear();up()}};
 $('#exp').onclick=()=>download('question-bank.json',JSON.stringify(B));
 $('#jf').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!d.every(q=>typeof q.q=='string'&&q.o.length==4))throw 0;B.push(...d.map(q=>({id:uid(),q:q.q,o:q.o.map(String),a:[0,1,2,3].includes(q.a)?q.a:-1,cat:String(q.cat||'General')})));up();toast('Bank imported')}catch{toast('Invalid question bank file')}};
 const make=l=>{l=l.filter(valid);if(!l.length)return toast('No complete questions chosen');if(put('pick',l))location='create-test.html'};
 $('#use').onclick=()=>make(B.filter(q=>sel.has(q.id)));
 $('#rand').onclick=()=>make(shuffle(B.filter(q=>valid(q)&&match(q))).slice(0,+$('#n').value||0));
}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
