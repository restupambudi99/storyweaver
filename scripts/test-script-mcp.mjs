import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
const token=JSON.parse(readFileSync('.secrets/mcp.json','utf8')).muse.token;
const endpoint='https://storyweaver.arenka.biz.id/_emdash/api/mcp';
async function rpc(method,params){const r=await fetch(endpoint,{method:'POST',headers:{Authorization:`Bearer ${token}`,Accept:'application/json, text/event-stream','Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});const raw=await r.text();let p;try{p=JSON.parse(raw)}catch{p=raw.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>JSON.parse(l.slice(5))).find(p=>p.id===1)}assert.equal(r.status,200);return p.result;}
async function call(name,args){const result=await rpc('tools/call',{name,arguments:args});assert.ok(!result.isError,result.content?.[0]?.text);return JSON.parse(result.content[0].text);}
const listed=await rpc('tools/list',{});assert.equal(listed.tools.filter(t=>t.name.startsWith('storyweaver_script_')).length,5);console.log('Muse token: five Script Studio tools found');
const config=await call('storyweaver_script_generator_get',{mode:2});assert.equal(config.generator.name,'Hook Generator');
const generated=await call('storyweaver_script_generate',{mode:2,values:{hook_topik:'Membaca sumber informasi sebelum membagikan',hook_pain_point:'Mudah percaya judul',hook_desire:'Mengecek isi dan sumber',hook_jumlah:'3 Variasi Hook'}});assert.ok(generated.draft.result.length>10);console.log('Real script generation: PASS');
const prior=await call('storyweaver_script_draft_get',{mode:2});const draft=prior.draft?.result?.trim()?prior.draft:generated.draft;
const saved=await call('storyweaver_script_draft_save',{mode:2,revision:prior.revision,draft});assert.ok(saved.saved);console.log('Account draft save: PASS (existing content preserved)');
const read=await call('storyweaver_script_draft_get',{mode:2});assert.equal(read.draft.result,draft.result);
const conflict=await rpc('tools/call',{name:'storyweaver_script_draft_save',arguments:{mode:2,revision:prior.revision,draft}});assert.equal(conflict.isError,true);console.log('Stale revision rejected: PASS');
const handoff=await call('storyweaver_script_send_to_weaver',{mode:2,revision:saved.revision});assert.ok(handoff.url.startsWith('https://storyweaver.arenka.biz.id/?scriptHandoff='));console.log('Saved script VO handoff URL: PASS');
