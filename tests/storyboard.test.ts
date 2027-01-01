import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitNarration, attachTimeline, flowPrompt, sceneAudioModes, chooseObjectScenes } from '../services/storyboard.ts';

test('VO source stays complete, ordered and unchanged across contiguous estimated scenes', () => {
    const source = 'Saya masuk ke dapur. Di meja ada jahe segar. Lalu saya membaca hasil penelitian dengan teliti sebelum mengambil kesimpulan.';
    const segments = splitNarration(source, 4);
    assert.equal(segments.length, 4);
    assert.equal(segments.join(' '), source);
    const timeline = attachTimeline(segments);
    assert.equal(timeline[0].startSeconds, 0);
    timeline.forEach((scene, i) => {
        assert.ok(scene.endSeconds > scene.startSeconds);
        if (i) assert.equal(scene.startSeconds, timeline[i - 1].endSeconds);
    });
    assert.throws(() => splitNarration('Dua kata', 5), /terlalu pendek/);
});

test('Flow export includes editable scene action, exact Indonesian narration and timing guidance', () => {
    const prompt = flowPrompt({ sceneDescription: 'Over-shoulder shot at the kitchen table.', scenePrompt: 'Slow push toward the notebook.', ...attachTimeline(['Saya membaca penelitian.'])[0], sceneNumber: 2 }, 1);
    assert.match(prompt, /SCENE 2/);
    assert.match(prompt, /Over-shoulder shot at the kitchen table/);
    assert.match(prompt, /Saya membaca penelitian\./);
    assert.match(prompt, /estimated/);
    assert.match(prompt, /do not rush or truncate/);
    assert.match(prompt, /No cartoon/);
});

test('Flow export prioritizes authentic face detail and bounded motion over scene invention', () => {
    const prompt = flowPrompt({ sceneDescription: 'A man at a desk.', scenePrompt: 'Orbit the subject and invent new props.', voiceOver: 'Saya tetap membaca.' }, 0);
    assert.match(prompt, /PRIORITY OVER ALL MOTION DIRECTIONS BELOW/);
    assert.match(prompt, /no temporal skin smoothing/);
    assert.match(prompt, /Do not invent texture/);
    assert.match(prompt, /locked-off camera by default/);
    assert.match(prompt, /No camera orbit/);
    assert.match(prompt, /exact visible object inventory/);
    assert.match(prompt, /separate prepared keyframe/);
    assert.match(prompt, /not lip-syncing the off-screen narration/);
    assert.match(prompt, /Saya tetap membaca\./);
    assert.match(prompt, /ANATOMICAL IDENTITY LOCK/);
    assert.match(prompt, /nose bridge, nostrils and nose tip/);
    assert.match(prompt, /ears, lips, mouth shape, teeth/);
    assert.match(prompt, /height and body proportions/);
    assert.match(prompt, /Lip-sync may move the original lips and jaw naturally/);
    assert.match(prompt, /WARDROBE COLOR LOCK/);
    assert.match(prompt, /black shirt stays black, not blue/);
    assert.match(prompt, /underlying color remains unchanged/);
    assert.match(prompt, /correct or regenerate that keyframe before animation/);
});

test('six scenes support hook/CTA, hook/middle/CTA and narration-only without duplicate speech', () => {
    assert.deepEqual(sceneAudioModes(6, 'hook-cta'), ['onscreen', 'voiceover', 'voiceover', 'voiceover', 'voiceover', 'onscreen']);
    assert.deepEqual(sceneAudioModes(6, 'hook-middle-cta'), ['onscreen', 'voiceover', 'voiceover', 'onscreen', 'voiceover', 'onscreen']);
    assert.ok(sceneAudioModes(6, 'voiceover').every(mode => mode === 'voiceover'));
    assert.deepEqual(sceneAudioModes(1, 'hook-middle-cta'), ['onscreen']);
    const source = 'Pertama mari perhatikan ini. Kedua kita lihat datanya. Ketiga pahami dulu konteksnya. Keempat baca dengan cermat. Kelima periksa juga batasannya. Terakhir bagikan bila bermanfaat.';
    const timeline = attachTimeline(splitNarration(source, 6));
    const modes = sceneAudioModes(6, 'hook-cta');
    const prompts = timeline.map((sc, i) => flowPrompt({ ...sc, audioMode: modes[i], sceneDescription: 'A reference character in the study.', scenePrompt: 'Natural subtle movement.' }, i));
    assert.match(prompts[0], /ON-SCREEN SPEECH/);
    assert.match(prompts[5], /ON-SCREEN SPEECH/);
    assert.doesNotMatch(prompts[0], /The on-screen subject is not lip-syncing/);
    assert.match(prompts[1], /OFF-SCREEN VOICE-OVER/);
    assert.doesNotMatch(prompts[1], /ON-SCREEN SPEECH/);
    assert.equal(timeline.map(sc => sc.voiceOver).join(' '), source);
});

test('random object inserts keep endpoints and requested middle speech, and export no lip-sync',()=>{
 const modes=sceneAudioModes(6,'hook-middle-cta');
 const selected=chooseObjectScenes(6,modes,()=>0.2);
 assert.equal(selected.length,2);assert.equal(new Set(selected).size,2);
 assert.ok(selected.every(i=>i>0&&i<5&&modes[i]==='voiceover'));
 assert.notDeepEqual(chooseObjectScenes(8,sceneAudioModes(8,'hook-cta'),()=>0),chooseObjectScenes(8,sceneAudioModes(8,'hook-cta'),()=>0.99));
 const prompt=flowPrompt({sceneDescription:'Macro shot of fresh ginger.',scenePrompt:'Subtle push in.',voiceOver:'Jahe segar di meja.',shotType:'object',audioMode:'onscreen'},1);
 assert.ok(prompt.includes('OBJECT B-ROLL OVERRIDE'));assert.ok(prompt.includes('OFF-SCREEN VOICE-OVER'));assert.ok(!prompt.includes('ON-SCREEN SPEECH:'));
});
