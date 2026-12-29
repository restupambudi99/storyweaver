import { generateScriptText, loadSettings } from '../../../services/nineRouterService';
import type { ScriptDraft } from '../../../services/scriptDraft';
import { useState, useEffect, useRef } from 'react';
import { createPrompt, defaultValues, generators, type Field } from './config.ts';
import './script-generator.css';

function FieldControl({field,value,onChange}:{field:Field;value:string;onChange:(value:string)=>void}){
 const custom = value==='Lainnya (Isi Manual)';
 return <label className={`sg-field ${field.full?'sg-field-full':''}`} htmlFor={field.id}>
  <span className="sg-label">{field.label}{field.required&&<strong> *</strong>}</span>
  {field.options ? <select id={field.id} value={value} onChange={event=>onChange(event.target.value)}>
   {field.options.map((option,index)=><option key={index} value={index===0&&option.startsWith('--')?'':option}>{option}</option>)}
  </select> : field.multiline ? <textarea id={field.id} value={value} onChange={event=>onChange(event.target.value)} placeholder={field.placeholder} rows={5}/> : <input id={field.id} value={value} onChange={event=>onChange(event.target.value)} placeholder={field.placeholder}/>}
  {custom&&<span className="sg-custom-hint">Pilihan manual: jelaskan detailnya pada kolom teks yang tersedia.</span>}
  {field.help&&<small>{field.help}</small>}
 </label>;
}

export default function ScriptGenerator(){
 const [active,setActive]=useState(0);
 const [values,setValues]=useState<Record<string,string>>(()=>defaultValues(generators[0]));
 const [prompt,setPrompt]=useState('');
 const [result,setResult]=useState('');
 const [busy,setBusy]=useState(false);
 const [view,setView]=useState<'prompt'|'result'>('prompt');
 const [dark,setDark]=useState(true);
 const [notice,setNotice]=useState('');
 const [ready,setReady]=useState(false);
 const [saveStatus,setSaveStatus]=useState('Memuat draft akun...');
 const revision=useRef(0), saved=useRef(''), blocked=useRef(false), queue=useRef<Promise<void>>(Promise.resolve());
 const snapshot=JSON.stringify({values,prompt,result,view});
 const current=useRef({mode:active,snapshot});current.current={mode:active,snapshot};
 useEffect(()=>{let alive=true;setReady(false);blocked.current=false;setSaveStatus('Memuat draft akun...');
  fetch(`/api/script-studio/draft?mode=${active}`).then(async response=>{if(!response.ok)throw new Error('Draft akun gagal dimuat. Muat ulang untuk mencoba lagi.');return response.json() as Promise<{revision:number;draft:ScriptDraft|null}>;}).then(data=>{if(!alive)return;revision.current=data.revision;const draft=data.draft||{values:defaultValues(generators[active]),prompt:'',result:'',view:'prompt'};saved.current=JSON.stringify(draft);setValues(draft.values);setPrompt(draft.prompt);setResult(draft.result);setView(draft.view);setSaveStatus(data.draft?'Tersimpan di akun':'Belum ada draft tersimpan');setReady(true);}).catch(error=>{if(alive)setSaveStatus(error.message);});return()=>{alive=false;};
 },[active]);
 function flushSave(){const {mode,snapshot:body}=current.current;
  queue.current=queue.current.then(async()=>{if(blocked.current)throw new Error('Autosave dihentikan. Unduh hasil lalu muat ulang.');if(saved.current===body)return;setSaveStatus('Menyimpan...');const response=await fetch('/api/script-studio/draft',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,revision:revision.current,draft:JSON.parse(body)})});const data=await response.json() as {revision:number;message?:string};if(!response.ok){if(response.status===409)blocked.current=true;throw new Error(data.message||'Autosave gagal.');}revision.current=data.revision;saved.current=body;setSaveStatus('Tersimpan di akun');});
  const pending=queue.current;queue.current=pending.catch(error=>setSaveStatus(error.message+' Perubahan belum tersimpan.'));return pending;
 }
 useEffect(()=>{if(!ready||snapshot===saved.current)return;setSaveStatus('Perubahan belum tersimpan');const timer=setTimeout(()=>{void flushSave().catch(()=>{});},800);return()=>clearTimeout(timer);},[snapshot,ready]);
 async function sendToWeaver(){if(!result.trim()||busy||!ready)return;setBusy(true);try{await flushSave();const response=await fetch('/api/script-studio/handoff',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({script:result})});const data=await response.json() as {url:string;message?:string};if(!response.ok)throw new Error(data.message||'Naskah gagal dikirim.');window.location.assign(data.url);}catch(error){setNotice(error instanceof Error?error.message:'Gagal mengirim naskah.');setBusy(false);}}
 const generator=generators[active];
 const allFields=generator.sections.flatMap(section=>section.fields);
 const shown=view==='result'?result:prompt;
 async function switchMode(index:number){if(busy||!ready)return;try{await flushSave();}catch{setNotice('Simpan atau unduh hasil sebelum berpindah mode.');return;}setResult('');setView('prompt');setActive(index);setValues(defaultValues(generators[index]));setPrompt('');setNotice('');}
 function generatePrompt(){
  const missing=allFields.filter(field=>field.required&&!values[field.id]?.trim());
  if(missing.length){setNotice(`Lengkapi kolom wajib: ${missing.map(field=>field.label).join(', ')}.`);document.getElementById(missing[0].id)?.focus();return;}
  if(active===5&&values.cal_pilar.split(',').map(v=>v.trim()).filter(Boolean).length<3){setNotice('Isi minimal tiga pilar konten, pisahkan dengan koma.');document.getElementById('cal_pilar')?.focus();return;}
  setResult('');setView('prompt');setPrompt(createPrompt(generator,values));setNotice('Prompt siap. Klik Buat Script dengan AI untuk membuat hasil memakai key server Story Weaver.');
 }
 async function generateContent(){
  if(!prompt||busy)return;
  setBusy(true);setNotice('Membuat hasil dengan koneksi 9Router Story Weaver...');
  try{const output=await generateScriptText(loadSettings(),prompt);setResult(output);setView('result');setNotice('Hasil berhasil dibuat. Periksa dan sunting sebelum digunakan.');}
  catch(error){setNotice(error instanceof Error?error.message:'Generasi gagal. Coba lagi.');}
  finally{setBusy(false);}
 }
 function download(){const url=URL.createObjectURL(new Blob([shown],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`script-studio-${view}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function copy(){
  try{await navigator.clipboard.writeText(shown);setNotice('Teks disalin ke clipboard.');}
  catch{setNotice('Gagal menyalin. Pilih teks pada panel hasil dan salin secara manual.');}
 }
 return <div className={`sg-app ${dark?'sg-dark':'sg-light'}`}>
  <aside className="sg-sidebar">
   <div className="sg-brand"><span className="sg-brand-mark">✦</span><span><b>Script<span>Studio</span></b><small>STORY WEAVER</small></span></div>
   <div className="sg-sidebar-title">GENERATORS</div>
   <nav aria-label="Jenis generator" className="sg-nav">{generators.map((item,index)=><button key={item.name} type="button" className={active===index?'selected':''} onClick={()=>switchMode(index)} aria-current={active===index?'page':undefined}><span className="sg-nav-icon" aria-hidden="true">{item.icon}</span>{item.name}</button>)}</nav>
   <div className="sg-sidebar-bottom"><a href="/">✦ &nbsp; Story Weaver</a><a href="/">← Kembali ke situs</a><small>Script Studio · Story Weaver</small></div>
  </aside>
  <div className="sg-main">
   <header className="sg-header"><h1>{generator.name}</h1><div className="sg-header-actions"><button type="button" onClick={()=>setDark(!dark)} aria-label={dark?'Aktifkan tema terang':'Aktifkan tema gelap'} title="Ganti tema">{dark?'☾':'☀'}</button><a href="/" aria-label="Kembali ke situs" title="Kembali ke situs">↪</a></div></header>
   <div className="sg-workspace">
    <div className="sg-form-column"><form onSubmit={event=>{event.preventDefault();generatePrompt();}}><fieldset disabled={busy||!ready} className="sg-form-fields">
     {generator.sections.map((section,index)=><section className="sg-section" key={section.title}>
      <h2><span>{String(index+1).padStart(2,'0')}</span>{section.title}</h2>
      <div className="sg-fields">{section.fields.map(field=><FieldControl key={field.id} field={field} value={values[field.id]??''} onChange={value=>setValues(prev=>({...prev,[field.id]:value}))}/>)}</div>
     </section>)}
     <div className="sg-form-actions"><button type="submit" className="sg-primary">▤ &nbsp; Generate Prompt</button><button type="button" className="sg-secondary" onClick={()=>{setValues(defaultValues(generator));setPrompt('');setResult('');setView('prompt');setNotice('Form direset.');}}>↺ &nbsp; Reset Form</button></div>
    </fieldset></form></div>
    <div className="sg-output-column"><div className="sg-output-card">
      <div className="sg-output-top"><span className="sg-window-dots"><i/><i/><i/></span><span>{view==='result'?'Hasil Script':'Prompt AI'}</span><button type="button" className="sg-copy" disabled={!shown} onClick={copy}>COPY</button></div>
     <div className={`sg-output-text ${shown?'has-content':''}`} role="region" aria-label="Prompt AI">{view==='result'?<textarea aria-label="Edit hasil script" value={result} disabled={!ready||busy} onChange={e=>setResult(e.target.value)} spellCheck={false}/>:<pre>{shown||'Isi form untuk membuat prompt, lalu klik Buat Script dengan AI.'}</pre>}</div>
     <p className="sg-save-status" role="status">{saveStatus}</p><div className="sg-output-footer"><button type="button" disabled={!prompt||busy||!ready} onClick={generateContent}>{busy?'Sedang membuat...':'Buat Script dengan AI'}</button><button type="button" disabled={!prompt||busy||!ready} onClick={()=>setView('prompt')}>Prompt</button><button type="button" disabled={!result||busy} onClick={()=>setView('result')}>Hasil</button><button type="button" disabled={!shown} onClick={download}>Unduh TXT</button><button type="button" disabled={!result.trim()||busy||!ready} onClick={sendToWeaver}>Kirim ke Story Weaver</button></div>
    </div></div>
   </div>
  </div>
  {notice&&<div className="sg-notice" role="status"><span>{notice}</span><button type="button" aria-label="Tutup pemberitahuan" onClick={()=>setNotice('')}>×</button></div>}
 </div>;
}
