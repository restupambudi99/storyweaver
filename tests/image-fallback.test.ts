import {callAiRouter} from '../src/server/ai-router.ts';
import {test} from 'node:test';import assert from 'node:assert/strict';import {imageFallbackOrder,retryableImageError} from '../services/imageFallback.ts';
test('images prefer GPT then available Antigravity then other available models',()=>{
 assert.deepEqual(imageFallbackOrder('cx/gpt-image-2',['other/image','cx/gpt-image-2','ag/image','cx/gpt-image-2.5']),['cx/gpt-image-2','ag/image','other/image','cx/gpt-image-2.5']);
 assert.deepEqual(imageFallbackOrder('ag/image',['ag/image']),['cx/gpt-image-2','ag/image']);
 assert.equal(retryableImageError(400,'invalid reference bytes'),false);assert.equal(retryableImageError(400,'model not supported'),true);assert.equal(retryableImageError(429,''),true);
});

test('server falls back from GPT to Antigravity without changing the prompt or references',async()=>{
 const original=globalThis.fetch;const calls:any[]=[];
 globalThis.fetch=async(url,init)=>{if(String(url).endsWith('/models/image'))return Response.json({data:[{id:'cx/gpt-image-2'},{id:'ag/image'},{id:'other/image'}]});const b=JSON.parse(String(init?.body));calls.push(b);return b.model==='cx/gpt-image-2'?Response.json({error:'model unavailable'},{status:503}):Response.json({data:[{b64_json:'fixture'}]});};
 try{const r=await callAiRouter('https://provider.invalid/v1','private-fixture-key','/images/generations',{method:'POST',body:JSON.stringify({model:'cx/gpt-image-2',prompt:'Ginger roots, no people',images:['reference'],size:'auto',quality:'medium'})});assert.equal(r.status,200);assert.deepEqual(calls.map(c=>c.model),['cx/gpt-image-2','ag/image']);assert.equal(calls[1].prompt,calls[0].prompt);assert.deepEqual(calls[1].images,calls[0].images);assert.equal(calls[1].size,undefined);}finally{globalThis.fetch=original;}
});

test('identity references never silently fall back to another image provider',async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async()=>{calls++;return Response.json({error:'quota exhausted'},{status:429});};
 try{const response=await callAiRouter('https://provider.invalid/v1','fixture','/images/generations',{method:'POST',body:JSON.stringify({model:'cx/gpt-image-2',prompt:'Preserve reference identity',images:['data:image/jpeg;base64,fixture']})});assert.equal(response.status,429);assert.equal(calls,1);}finally{globalThis.fetch=original;}
});
