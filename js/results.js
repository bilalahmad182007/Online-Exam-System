(()=>{
const COLS=[['name','Student'],['inst','Institution'],['roll','Roll no.'],['cls','Class'],['test','Test'],['marks','Marks'],['pc','%'],['status','Result'],['time','Time']];
const ALL=[...COLS,['n','Total'],['c','Correct'],['w','Wrong'],['sk','Skipped'],['date','Date']];
let R=get('results').map(r=>({...r,status:r.pass?'Pass':'Fail'}));
const uniq=k=>[...new Set(R.map(r=>r[k]))].map(x=>`<option>${esc(x)}</option>`).join('');
$('main').innerHTML=`<h1>Student results</h1><div class="card row noprint"><input id="s" placeholder="Search name or roll number"><select id="t"><option value="">All tests</option>${uniq('test')}</select><select id="i"><option value="">All institutions</option>${uniq('inst')}</select><select id="o"><option value="">Newest first</option><option value="d">Marks high to low</option><option value="a">Marks low to high</option></select><button id="csv">Export CSV</button><button id="apall">Approve all shown</button><a class="btn alt" href="published.html">Public page</a></div><label>WhatsApp number<input id="wa" value="${esc(get('wa','03236105179'))}"></label><div class="card scroll" id="tb"></div>`;
let v=[];
function draw(){
 const s=$('#s').value.toLowerCase(),o=$('#o').value;
 v=[...R].reverse().filter(r=>(r.name+' '+r.roll).toLowerCase().includes(s)&&(!$('#t').value||r.test==$('#t').value)&&(!$('#i').value||r.inst==$('#i').value));
 if(o)v.sort((a,b)=>o=='d'?b.marks-a.marks:a.marks-b.marks);
 $('#tb').innerHTML=v.length?`<table class="results-table"><tr>${COLS.map(c=>`<th>${c[1]}</th>`).join('')}<th>Actions</th></tr>${v.map(r=>`<tr data-id="${r.id}">${COLS.map(c=>`<td>${esc(r[c[0]])}</td>`).join('')}<td><button data-do="ap">${r.approved?'Unpublish':'Approve'}</button><button data-do="wa">WhatsApp</button><button class="alt" data-do="pr">Print</button><button class="red" data-do="del">Delete</button></td></tr>`).join('')}</table>`:'No results to show.';
}
['s','t','i','o'].forEach(k=>$('#'+k).oninput=draw);draw();
const approve=async(list,on)=>{const {error}=await db.from('results').update({approved:on}).in('id',list.map(r=>r.id));if(error)return toast('Could not update');list.forEach(r=>r.approved=on);draw();toast(on?'Published':'Hidden')};
$('#apall').onclick=()=>v.length&&confirm(`Publish ${v.length} results for everyone?`)&&approve(v,true);
$('#wa').onchange=e=>put('wa',e.target.value);
const cell=x=>`"${String(typeof x=='string'&&/^[=+\-@]/.test(x)?"'"+x:x).replace(/"/g,'""')}"`;
$('#csv').onclick=()=>download('results.csv','\ufeff'+[ALL.map(c=>c[1]),...v.map(r=>ALL.map(c=>r[c[0]]))].map(x=>x.map(cell).join(',')).join('\n'),'text/csv');
$('#tb').onclick=async e=>{const a=e.target.dataset.do;if(!a)return;const r=R.find(x=>x.id==e.target.closest('tr').dataset.id);
 if(a=='ap')approve([r],!r.approved);
 else if(a=='wa'){const n=$('#wa').value.replace(/\D/g,'').replace(/^0/,'92');open(`https://wa.me/${n}?text=${encodeURIComponent('Exam result\n'+ALL.map(c=>c[1]+': '+r[c[0]]).join('\n'))}`,'_blank')}
 else if(a=='pr'){const w=open('');if(!w)return toast('Allow pop-ups to print');w.document.write(`<title>Result</title><body style="font-family:sans-serif"><h2>Examination result</h2><div style="overflow-x:auto"><table cellpadding="8" border="1" style="border-collapse:collapse;white-space:nowrap;width:100%"><tr>${ALL.map(c=>`<th align="left">${c[1]}</th>`).join('')}</tr><tr>${ALL.map(c=>`<td>${esc(r[c[0]])}</td>`).join('')}</tr></table></div>`);w.document.close();w.print()}
 else if(confirm('Delete this result?')){const {error}=await db.from('results').delete().eq('id',r.id);if(error)return toast('Could not delete');R=R.filter(x=>x!=r);draw()}};
})();
