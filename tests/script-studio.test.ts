import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generators,defaultValues,createPrompt} from '../src/components/script-generator/config.ts';
import {DEFAULT_SETTINGS,generateScriptText} from '../services/nineRouterService.ts';
test('six imported generators preserve configured structure and selected brief',()=>{
 assert.equal(generators.length,6);
 for(const generator of generators){const values=defaultValues(generator);const field=generator.sections.flatMap(s=>s.fields).find(f=>!f.options);assert.ok(field);values[field.id]='Brief fixture unik';const prompt=createPrompt(generator,values);assert.ok(prompt.includes('Brief fixture unik'));assert.ok(prompt.includes(generator.name.toUpperCase()));assert.ok(prompt.includes('Jangan mengarang angka'));}
});
test('Script Studio uses existing authenticated proxy without sending API key',async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{assert.equal(url,'/api/router/chat/completions');assert.ok(!JSON.stringify(init?.headers).includes('private-key'));const payload=JSON.parse(String(init?.body));assert.equal(payload.model,DEFAULT_SETTINGS.textModel);assert.equal(payload.stream,false);assert.equal(payload.response_format,undefined);return Response.json({choices:[{message:{content:'Hook: Mari membaca informasi dengan teliti.'}}]});};
 try{assert.match(await generateScriptText({...DEFAULT_SETTINGS,apiKey:'private-key'},'Tulis satu script Indonesia.'),/^Hook:/);await assert.rejects(generateScriptText(DEFAULT_SETTINGS,''),/Prompt kosong/);}finally{globalThis.fetch=original;}
});
test('empty model output is reported instead of false success',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({choices:[]});
 try{await assert.rejects(generateScriptText(DEFAULT_SETTINGS,'Brief valid'),/tidak mengembalikan/);}finally{globalThis.fetch=original;}
});
