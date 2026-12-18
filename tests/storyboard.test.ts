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
