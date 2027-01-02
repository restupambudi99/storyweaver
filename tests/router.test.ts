import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateVideoAssets, regenerateSingleImage, DEFAULT_SETTINGS } from '../services/nineRouterService.ts';

test('storyboard, keyframe, dan regenerasi melalui proxy tanpa membawa API key', async () => {
  const calls: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push(String(url));
    assert(!JSON.stringify(init?.headers).includes('do-not-send'));
    if (String(url).endsWith('/chat/completions')) return Response.json({ choices: [{ message: { content: JSON.stringify({ storySetting: 'Test set', characterOutfits: [], scenes: [{ sceneDescription: 'A young woman in a black suit with different hair', scenePrompt: 'Test movement', voiceOver: 'Saya membaca naskah.' }] }) } }] });
    return Response.json({ data: [{ b64_json: 'test-image' }] });
  };
  try {
    const settings = { ...DEFAULT_SETTINGS, apiKey: 'do-not-send' };
    const characters = [{ name: 'Test character', base64Data: 'test-reference', mimeType: 'image/png' }];
    const result = await generateVideoAssets(settings, 'Test story', false, characters, 1, true, 'indonesian');
    assert.equal(result.assets[0].imageUrl, 'data:image/png;base64,test-image');
    assert.match(result.assets[0].scenePrompt, /exact reference person/);
    assert.match(result.assets[0].sceneDescription, /REFERENCE CHARACTER SHOT/);
    assert.ok(!result.assets[0].sceneDescription.includes('young woman')); 
    assert.equal(await regenerateSingleImage(settings, { sceneDescription: 'Revised', characters, storySetting: result.storySetting, characterOutfits: [], useReferenceOutfit: true }), 'data:image/png;base64,test-image');
    assert.deepEqual(calls, ['/api/router/chat/completions', '/api/router/images/generations', '/api/router/images/generations']);
  } finally { globalThis.fetch = original; }
});
