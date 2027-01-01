import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const token=JSON.parse(readFileSync('.secrets/mcp.json','utf8')).codex.token;
async function call(name,args){
 const response=await fetch('https://storyweaver.arenka.biz.id/_emdash/api/mcp',{method:'POST',headers:{Authorization:`Bearer ${token}`,Accept:'application/json, text/event-stream','Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})});
 const raw=await response.text();
 const body=raw.trim().startsWith('{')?JSON.parse(raw):raw.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>JSON.parse(l.slice(5))).find(v=>v.id===1);
 assert.ok(!body.error&&!body.result?.isError,JSON.stringify(body));
 return JSON.parse(body.result.content[0].text);
}
const plan=await call('storyweaver_storyboard',{script:'Mari kenali bahan sederhana di dapur kita. Jahe segar memiliki kulit cokelat dan serat kuning di dalamnya. Irisan jahe bisa diletakkan di atas talenan kayu. Air hangat dituangkan perlahan ke dalam cangkir keramik. Cangkir tersebut diletakkan di meja dekat jendela. Yuk, amati bahan dan prosesnya dengan teliti.',characterNames:['Restu'],sceneCount:6,speechPattern:'hook-cta'});
writeFileSync('.secrets/broll-storyboard-live.json',JSON.stringify(plan,null,2));
const objects=plan.scenes.filter(s=>s.shotType==='object');
assert.equal(objects.length,2);
assert.ok(objects.every(s=>s.sceneNumber>1&&s.sceneNumber<6&&s.audioMode==='voiceover'));
console.log('Six-scene storyboard: PASS; two middle object B-roll scenes, voiceover only');
const scene=objects[0];
console.log('Testing object VO:',scene.voiceOver);
const image=await call('storyweaver_generate_image',{sceneDescription:scene.sceneDescription,storySetting:plan.storySetting||'A realistic home kitchen in daylight',shotType:'object',references:[]});
assert.match(image.imageUrl,/^data:image\//);
writeFileSync('.secrets/broll-recovery.png',Buffer.from(image.imageUrl.split(',')[1],'base64'));
console.log('Real object image: PASS; saved .secrets/broll-recovery.png');
const flow=await call('storyweaver_flow_prompt',{sceneDescription:scene.sceneDescription,scenePrompt:scene.scenePrompt,voiceOver:scene.voiceOver,sceneNumber:scene.sceneNumber,startSeconds:scene.startSeconds,endSeconds:scene.endSeconds,audioMode:'voiceover',shotType:'object'});
writeFileSync('.secrets/broll-flow-live.json',JSON.stringify(flow,null,2));
assert.ok(JSON.stringify(flow).includes(scene.voiceOver));
console.log('Flow prompt exact VO: PASS');
