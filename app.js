'use strict';
const $=id=>document.getElementById(id);
const form=$('settingsForm'), STORE='tape-studio-v1';
let history=[],current,page=0,toastTimer,storageAvailable=true,previousKind=LTO.defaults.kind,dataSequence=null;
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,5000);}
function validateHistory(list){
 if(!Array.isArray(list)||list.length>10000)throw Error('History must be an array of at most 10,000 batches.');
 return list.map(item=>{
  if(!item||typeof item.id!=='string'||item.id.length>100||!Number.isFinite(Date.parse(item.date)))throw Error('Invalid batch record.');
  const b=LTO.batch(item.settings);
  if(b.errors.length)throw Error('A saved batch has invalid label settings.');
  return {id:item.id,date:item.date,settings:b.settings};
 });
}
function applySettings(s){previousKind=s.kind||LTO.defaults.kind;for(const [key,value] of Object.entries(LTO.settings(s))){const el=form.elements.namedItem(key);if(!el)continue;if(el.type==='checkbox')el.checked=Boolean(value);else el.value=value;}}
function readSettings(){const s={};for(const key of Object.keys(LTO.defaults)){const el=form.elements.namedItem(key);if(el)s[key]=el.type==='checkbox'?el.checked:el.value;}return LTO.settings(s);}
function save(){try{localStorage.setItem(STORE,JSON.stringify({version:1,settings:readSettings(),history}));}catch{if(storageAvailable)toast('Browser storage is unavailable. Export your history before closing.');storageAvailable=false;}}
function restore(){try{const raw=localStorage.getItem(STORE);if(raw){const data=JSON.parse(raw);history=validateHistory(data.history||[]);applySettings({...LTO.defaults,...data.settings});}else applySettings(LTO.defaults);}catch{applySettings(LTO.defaults);toast('Saved settings could not be loaded. You can import a history backup.');}}
function conflicts(b){const volumes=new Set(b.labels.map(l=>l.volume));return history.flatMap(h=>LTO.batch(h.settings).labels.filter(l=>volumes.has(l.volume)).map(l=>l.volume));}
function renderHistory(){
 const el=$('history');el.replaceChildren();
 if(!history.length){el.innerHTML='<div class="history-empty">No batches recorded yet. Record your first batch when the labels are assigned.</div>';return;}
 for(const h of [...history].reverse()){
  const b=LTO.batch(h.settings),row=document.createElement('div');row.className='history-row';
  const text=document.createElement('div'),code=document.createElement('code'),meta=document.createElement('small');code.textContent=`${b.labels[0].code} – ${b.labels.at(-1).code}`;meta.textContent=`${b.labels.length} labels · ${new Date(h.date).toLocaleDateString()}`;text.append(code,meta);
  const actions=document.createElement('div'),reuse=document.createElement('button');reuse.className='text-button';reuse.textContent='Continue';reuse.addEventListener('click',()=>{
   // Continue past every recorded ID in this prefix/suffix namespace, regardless of media.
   const max=history.filter(v=>v.settings.prefix===h.settings.prefix&&v.settings.suffix===h.settings.suffix).reduce((n,v)=>Math.max(n,v.settings.start+v.settings.quantity),b.next);
   applySettings({...h.settings,start:max,skip:0});page=0;render();form.elements.start.focus();toast(`Sequence continued at ${max}.`);
  });actions.append(reuse);row.append(text,actions);el.append(row);
 }
}
function render(){
 const raw=readSettings();for(const key of ['prefix','suffix'])form.elements[key].value=raw[key];current=LTO.batch(raw);const b=current,s=b.settings,valid=!b.errors.length;
 const cleaning=s.kind==='cleaning';
 form.elements.generation.disabled=cleaning;form.elements.generation.querySelector('[value=universal]').hidden=!cleaning;
 form.elements.prefix.readOnly=cleaning;form.elements.suffix.readOnly=cleaning;
 document.querySelector('.continuation-note').hidden=cleaning;
 $('mediaNote').textContent=cleaning?'Universal LTO cleaning · CLN + 3 digits + CU.':`IBM / standard LTO · 6-character volume ID + ${LTO.mediaID(s)||'media ID'}.`;
 $('errors').hidden=valid;$('errors').replaceChildren(...b.errors.map(message=>{const p=document.createElement('p');p.textContent=message;return p;}));
 $('printButton').disabled=!valid;$('recordButton').disabled=!valid;
 $('mediaPill').textContent=cleaning?'Cleaning / CU':`LTO-${s.generation} ${s.kind==='worm'?'WORM':'regular'}`;
 $('duplicateWarning').hidden=true;
 if(valid){
  page=Math.max(0,Math.min(page,b.pages-1));
  $('sample').innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76.2 15.875" role="img" aria-label="${b.labels[0].code}"><rect width="76.2" height="15.875" fill="white"/>${LTO.labelSVG(b.labels[0],s)}</svg>`;
  $('sampleTitle').textContent=b.labels[0].code;
  $('sequenceExample').innerHTML=`${b.labels[0].volume} – ${b.labels.at(-1).volume}<small>Media ID ${b.labels[0].media} is added to every barcode.</small>`;
  $('sheetPreview').innerHTML=LTO.sheetSVG(b,page,{guides:$('previewGuides').checked});
  $('sheetSummary').textContent=`${b.labels.length} labels · ${b.pages} ${b.pages===1?'sheet':'sheets'}`;
  $('pageStatus').textContent=`Sheet ${page+1} of ${b.pages}`;
  $('printArea').innerHTML=Array.from({length:b.pages},(_,i)=>`<div class="print-sheet">${LTO.sheetSVG(b,i)}</div>`).join('');
  const overlaps=[...new Set(conflicts(b))];if(overlaps.length){$('duplicateWarning').hidden=false;$('duplicateWarning').textContent=`${overlaps.length} volume ID${overlaps.length===1?' is':'s are'} already recorded (${overlaps.slice(0,3).join(', ')}${overlaps.length>3?'…':''}). Reprint only for the same cartridges, or use Continue below for new tapes.`;$('recordButton').disabled=true;}
 }else{
  $('sample').replaceChildren();$('sampleTitle').textContent='Check your settings';$('sequenceExample').textContent='Resolve the settings above to preview labels.';$('sheetPreview').replaceChildren();$('sheetSummary').textContent='Preview unavailable';$('pageStatus').textContent='No valid sheets';$('printArea').replaceChildren();
 }
 $('previousPage').disabled=!valid||page===0;$('nextPage').disabled=!valid||page===b.pages-1;
 save();
}
function settingsChanged(event){
 if(event.target===form.elements.kind&&form.elements.kind.value!==previousKind){
  const nextKind=form.elements.kind.value;
  if(nextKind==='cleaning'){
   const s=readSettings();dataSequence={generation:form.elements.generation.value,prefix:s.prefix,suffix:s.suffix,start:s.start,skip:s.skip};
   applySettings({...s,generation:'universal',prefix:'CLN',suffix:'',start:1,skip:0});
  }else if(previousKind==='cleaning'){
   applySettings({...readSettings(),...(dataSequence||{generation:LTO.defaults.generation,prefix:LTO.defaults.prefix,suffix:LTO.defaults.suffix,start:LTO.defaults.start,skip:0}),kind:nextKind});
  }
  previousKind=nextKind;
 }
 page=0;render();
}
form.addEventListener('submit',e=>e.preventDefault());form.addEventListener('input',settingsChanged);form.addEventListener('change',settingsChanged);
$('previewGuides').addEventListener('change',render);
$('previousPage').addEventListener('click',()=>{page--;render();});$('nextPage').addEventListener('click',()=>{page++;render();});
$('resetButton').addEventListener('click',()=>{applySettings(LTO.defaults);page=0;render();toast('Label settings reset. Recorded batches are preserved.');});
$('printButton').addEventListener('click',()=>{render();if(current.errors.length)return;document.title=`${current.labels[0].code}-${current.labels.at(-1).code}-Avery6577`;window.print();});
window.addEventListener('afterprint',()=>document.title='LTO Barcode Generator');
window.addEventListener('beforeprint',()=>{current=LTO.batch(readSettings());if(current.errors.length){$('printArea').textContent='Labels cannot be printed: '+current.errors.join(' ');}});
$('recordButton').addEventListener('click',()=>{
 render();if(current.errors.length||conflicts(current).length)return;
 history.push({id:globalThis.crypto?.randomUUID?.()||String(Date.now()),date:new Date().toISOString(),settings:{...current.settings}});
 save();renderHistory();render();toast('Batch recorded. Use Continue below for the next unused numbers.');
});
$('exportButton').addEventListener('click',()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,history},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='tape-studio-history.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('importInput').addEventListener('change',async event=>{
 const file=event.target.files[0];if(!file)return;
 try{
  if(file.size>10*1024*1024)throw Error('History files must be under 10 MB.');
  const data=JSON.parse(await file.text());if(data.version!==1)throw Error('Unsupported history format.');const incoming=validateHistory(data.history);
  // Check all records before changing state. Identical IDs merge; conflicting IDs never overwrite.
  const ids=new Map(history.map(h=>[h.id,h]));let added=0;
  for(const h of incoming){const existing=ids.get(h.id);if(existing){if(JSON.stringify(existing)!==JSON.stringify(h))throw Error('A batch ID conflicts with an existing record. Import was not applied.');}else{ids.set(h.id,h);added++;}}
  if(ids.size>10000)throw Error('Combined history exceeds 10,000 batches.');history=[...ids.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));save();renderHistory();render();toast(`Imported ${added} batches.`);
 }catch(error){toast(`Could not import: ${error.message}`);}finally{event.target.value='';}
});
$('helpButton').addEventListener('click',()=>$('helpDialog').showModal());$('closeHelp').addEventListener('click',()=>$('helpDialog').close());
window.addEventListener('storage',event=>{if(event.key===STORE){restore();renderHistory();render();toast('Updated with changes from another tab.');}});
restore();renderHistory();render();
