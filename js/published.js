(async()=>{
 const box=$('main');box.className='center';
 const {data,error}=await db.rpc('public_results');
 box.innerHTML=`<h1>Exam results</h1><div class="card"><input id="s" placeholder="Search name or roll number"></div><div class="card scroll" id="tb"></div>`;
 const C=[['name','Student'],['inst','Institution'],['roll','Roll no.'],['cls','Class'],['test','Exam'],['marks','Marks'],['pc','%'],['pass','Result']];
 const draw=()=>{const s=$('#s').value.toLowerCase(),v=(data||[]).filter(r=>(r.name+' '+r.roll).toLowerCase().includes(s));
  $('#tb').innerHTML=error?'Could not load results.':v.length?`<table class="results-table"><tr>${C.map(c=>`<th>${c[1]}</th>`).join('')}</tr>${v.map(r=>`<tr>${C.map(([k])=>`<td>${k=='pass'?(r.pass?'Pass':'Fail'):esc(r[k])}</td>`).join('')}</tr>`).join('')}</table>`:'No published results yet.'};
 $('#s').oninput=draw;draw();
})();
