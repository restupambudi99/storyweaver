import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitNarration, attachTimeline, flowPrompt } from '../services/storyboard.ts';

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
});
