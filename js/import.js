const blank=()=>({id:uid(),q:'',o:['','','',''],a:-1,cat:'General'});
const valid=q=>q.q.trim()&&q.o.every(x=>x.trim())&&q.a>=0;
const norm=q=>q.q.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function parseText(t){
 const out=[];let q=null,last=-1;
 t=t.replace(/\r/g,'').split('\n').map(l=>/(^|\s)\(?A[.)]\s/.test(l)?l.replace(/\s+(?=\(?[B-D][.)]\s)/g,'\n').replace(/\s+(?=\(?A[.)]\s)/g,'\n'):l).join('\n');
 for(let l of t.split('\n')){
  l=l.trim();if(!l)continue;let m;
  if(q&&(m=l.match(/^(?:correct\s*)?(?:answer|ans|key)\b\s*[:.\-]?\s*\(?([A-D])\b/i))){q.a='ABCD'.indexOf(m[1].toUpperCase());continue}
  if(q&&(m=l.match(/^(\*)?\s*\(?([A-Da-d])\s*[.)\]:]\s*(.*)$/))){last='abcd'.indexOf(m[2].toLowerCase());let v=m[3];if(m[1]||/\*$/.test(v)){q.a=last;v=v.replace(/\*$/,'')}q.o[last]=v.trim();continue}
  if(m=l.match(/^(?:category|subject)\s*:\s*(.+)/i)){out.cat=m[1];continue}
  const num=/^(?:q(?:uestion)?\s*)?\d+\s*[.):\-]\s+|^q(?:uestion)?\s*[:.]\s*/i;
  if(!q||num.test(l)||(last==3)){q=blank();q.cat=out.cat||'General';q.q=l.replace(num,'');out.push(q);last=-1}
  else if(last<0)q.q+=' '+l;else q.o[last]+=' '+l;
 }
 return out;
}
function parseCSV(t){
 const rows=[[]];let c='',s=false;
 for(let i=0;i<t.length;i++){const x=t[i];if(s){if(x=='"'){if(t[i+1]=='"'){c+='"';i++}else s=false}else c+=x}else if(x=='"')s=true;else if(x==','){rows.at(-1).push(c);c=''}else if(x=='\n'){rows.at(-1).push(c.replace(/\r$/,''));c='';rows.push([])}else c+=x}
 rows.at(-1).push(c);
 return rows.filter(r=>r.join('').trim()&&!/^question$/i.test(r[0].trim())).map(r=>{const o=[1,2,3,4].map(i=>(r[i]||'').trim()),k=(r[5]||'').trim();let a=k.length==1?'ABCD'.indexOf(k.toUpperCase()):-1;if(a<0&&k)a=o.indexOf(k);return{id:uid(),q:(r[0]||'').trim(),o,a,cat:(r[6]||'General').trim()}});
}
async function readFile(f){
 const ext=f.name.split('.').pop().toLowerCase();
 if(ext=='docx')return(await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value;
 if(ext=='pdf'){const d=await pdfjsLib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;let s='';for(let p=1;p<=d.numPages;p++){const c=await(await d.getPage(p)).getTextContent();s+=c.items.map(i=>i.str+(i.hasEOL?'\n':'')).join('')+'\n'}return s}
 return f.text();
}
// Paged editor, shared by test builder and question bank
function editor(el,list,{changed=()=>{},select,filter=()=>true}={}){
 let page=0;
 function draw(){
  const seen={};list.forEach(q=>{const n=norm(q);seen[n]=(seen[n]||0)+1});
  const v=list.filter(filter),pages=Math.ceil(v.length/20)||1;page=Math.min(page,pages-1);
  el.innerHTML=`<p>${v.length} shown, ${list.filter(valid).length} complete, <b>${list.filter(q=>!valid(q)).length} need correction</b></p>`+v.slice(page*20,page*20+20).map(q=>`<div class="card ${!valid(q)?'bad':seen[norm(q)]>1?'dup':''}" data-id="${q.id}">${select?`<label><input type="checkbox" class="ck" ${select.has(q.id)?'checked':''}> Select</label>`:''}${seen[norm(q)]>1?'<small>Possible duplicate</small>':''}<textarea data-f="q" placeholder="Question">${esc(q.q)}</textarea><div class="grid">${q.o.map((o,i)=>`<label>${'ABCD'[i]}<input data-f="${i}" value="${esc(o)}"></label>`).join('')}</div><div class="row"><select data-f="a"><option value="-1">Choose correct answer</option>${[0,1,2,3].map(i=>`<option value="${i}" ${q.a==i?'selected':''}>Correct: ${'ABCD'[i]}</option>`).join('')}</select><input data-f="cat" value="${esc(q.cat)}" placeholder="Subject"><button type="button" class="red del">Delete</button></div></div>`).join('')+`<button type="button" class="alt prev">Previous</button> Page ${page+1} of ${pages} <button type="button" class="alt next">Next</button>`;
 }
 const find=e=>list.findIndex(q=>q.id==e.target.closest('[data-id]').dataset.id);
 el.onchange=e=>{const q=list[find(e)],f=e.target.dataset.f;if(e.target.type=='checkbox'){select[e.target.checked?'add':'delete'](q.id);return}if(f=='q'||f=='cat')q[f]=e.target.value;else if(f=='a')q.a=+e.target.value;else q.o[f]=e.target.value;e.target.closest('[data-id]').classList.toggle('bad',!valid(q));changed()};
 el.onclick=e=>{const c=e.target.classList;if(c.contains('del')){if(!confirm('Delete this question?'))return;list.splice(find(e),1);changed();draw()}else if(c.contains('prev')){page=Math.max(0,page-1);draw()}else if(c.contains('next')){page++;draw()}};
 draw();return draw;
}
function importer(el,add){
 el.innerHTML=`<h3>Bulk import</h3><p>Paste questions or choose a PDF, Word, TXT or CSV file, check the text, then import.<br><small>Format: "1. Question", "A) …" to "D) …", "Answer: B". CSV columns: question, A, B, C, D, answer, subject.</small></p><input type="file" accept=".pdf,.docx,.txt,.csv"><textarea rows="8"></textarea><button type="button">Import questions</button>`;
 const [f,t,b]=['input','textarea','button'].map(s=>el.querySelector(s));let csv=false;
 f.onchange=async()=>{if(!f.files[0])return;try{csv=/\.csv$/i.test(f.files[0].name);t.value=await readFile(f.files[0]);toast(t.value.trim()?'File read. Check the text, then import.':'No text found. Scanned PDFs are not supported.')}catch{toast('Could not read this file')}};
 b.onclick=()=>{const r=csv?parseCSV(t.value):parseText(t.value);if(!r.length)return toast('No questions found');add(r);toast(`${r.length} imported, ${r.filter(q=>!valid(q)).length} need correction`)};
}
