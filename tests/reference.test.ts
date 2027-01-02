import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, generateVideoAssets, regenerateSingleImage } from '../services/nineRouterService.ts';

const characters = [{ name: 'Reference fixture', base64Data: 'fixture', mimeType: 'image/png', width: 900, height: 1600 }];

test('GPT native menerima referensi sekali, ukuran auto, dan aturan terkunci meski opsi lama false', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    assert.equal(body.size, 'auto');
    assert.equal(body.images.length, 1);
    assert.equal(body.image, undefined);
    assert.match(body.prompt, /Preserve the original face exactly/);
    assert.match(body.prompt, /Natural expressions, new poses and actions are allowed/);
    assert.match(body.prompt, /Change background, framing, camera angle and scene lighting/);
    assert.match(body.prompt, /hyperrealistic photographic keyframe/);
    assert.match(body.prompt, /No cartoon, anime, illustration/);
    assert.match(body.prompt, /Reference identity and fidelity take precedence/);
    assert.equal((init?.headers as Record<string, string>).Accept, 'text/event-stream');
    return new Response(': keepalive\n\nevent: done\ndata: {"data":[{"b64_json":"fixture"}]}\n\n', { headers: { 'Content-Type': 'text/event-stream' } });
  };
  try {
    assert.equal(await regenerateSingleImage(DEFAULT_SETTINGS, { sceneDescription: 'Change outfit and face', characters, storySetting: 'A set', characterOutfits: [], useReferenceOutfit: false }), 'data:image/png;base64,fixture');
  } finally { globalThis.fetch = original; }
});

test('event error SSE tetap menghasilkan pesan kegagalan provider', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('event: error\ndata: {"message":"Account quota exceeded"}\n\n', { headers: { 'Content-Type': 'text/event-stream' } });
  try {
    await assert.rejects(regenerateSingleImage(DEFAULT_SETTINGS, { sceneDescription: 'Test', characters, storySetting: 'Set', characterOutfits: [], useReferenceOutfit: true }), /Account quota exceeded/);
  } finally { globalThis.fetch = original; }
});

test('hasil parsial dikirim dan konteks tetap tersedia ketika provider gagal', async () => {
  const original = globalThis.fetch;
  const partial: number[] = [];
  globalThis.fetch = async url => String(url).endsWith('/chat/completions')
    ? Response.json({ choices: [{ message: { content: JSON.stringify({ storySetting: 'Fixture set', characterOutfits: [], scenes: [{ sceneDescription: 'Fixture', scenePrompt: 'Fixture prompt' }] }) } }] })
    : Response.json({ message: 'Provider unavailable' }, { status: 502 });
  try {
    const result = await generateVideoAssets(DEFAULT_SETTINGS, 'Fixture story', true, characters, 1, false, 'indonesian', undefined, (_asset, index) => partial.push(index));
    assert.deepEqual(partial, [0]);
    assert.match(result.storySetting, /Reference images alone/);
    assert.equal(result.assets[0].imageUrl, null);
    assert.equal(result.assets[0].voiceOver, 'Fixture story');
    assert.equal(result.assets[0].startSeconds, 0);
    assert.ok(result.assets[0].endSeconds! > 0);
    assert.match(result.assets[0].error || '', /Provider unavailable/);
  } finally { globalThis.fetch = original; }
});

test('object scenes omit character photos and preserve roles across image results',async()=>{
 const original=globalThis.fetch;let objectCalls=0,characterCalls=0;
 globalThis.fetch=async(url,init)=>{
  if(String(url).endsWith('/chat/completions'))return Response.json({choices:[{message:{content:JSON.stringify({storySetting:'A coherent kitchen.',scenes:Array.from({length:6},(_,i)=>({sceneDescription:'Distinct scene '+i,scenePrompt:'Subtle motion '+i}))})}}]});
  const body=JSON.parse(String(init?.body));if(body.prompt.includes('object B-roll keyframe')){objectCalls++;assert.equal(body.images.length,1);assert.ok(!body.images[0].includes('fixture'));assert.ok(body.prompt.includes('blank canvas'));assert.ok(body.prompt.includes('No people'));}else{characterCalls++;assert.equal(body.images.length,1);}
  return Response.json({data:[{b64_json:'fixture'}]});
 };
 try{const result=await generateVideoAssets(DEFAULT_SETTINGS,'Satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas duabelas',true,characters,6,true,'indonesian',undefined,undefined,'hook-middle-cta');assert.equal(objectCalls,2);assert.equal(characterCalls,4);assert.equal(result.assets[0].shotType,'character');assert.equal(result.assets[5].shotType,'character');assert.equal(result.assets[3].audioMode,'onscreen');assert.ok(result.assets.filter(a=>a.shotType==='object').every(a=>a.audioMode==='voiceover'));}finally{globalThis.fetch=original;}
});
