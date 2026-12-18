export interface SceneTiming {
    sceneNumber: number;
    voiceOver: string;
    startSeconds: number;
    endSeconds: number;
}

// Keep every source word in order; prefer sentence boundaries near equal-length beats.
export function splitNarration(source: string, count: number): string[] {
    const words = source.trim().split(/\s+/).filter(Boolean);
    if (!Number.isInteger(count) || count < 1 || words.length < count) {
        throw new Error('Naskah VO terlalu pendek untuk jumlah adegan. Kurangi jumlah keyframe atau lengkapi naskah.');
    }
    const segments: string[] = [];
    let cursor = 0;
    for (let i = 0; i < count - 1; i++) {
        const target = cursor + Math.round((words.length - cursor) / (count - i));
        const max = words.length - (count - i - 1);
        let cut = Math.min(target, max);
        const radius = Math.max(1, Math.floor((target - cursor) / 3));
        for (let delta = 0; delta <= radius; delta++) {
            const boundary = [target + delta, target - delta].find(n => n > cursor && n <= max && /[.!?][”"')]*$/.test(words[n - 1]));
            if (boundary !== undefined) { cut = boundary; break; }
        }
        segments.push(words.slice(cursor, cut).join(' '));
        cursor = cut;
    }
    segments.push(words.slice(cursor).join(' '));
    return segments;
}

export function attachTimeline(voices: string[]): SceneTiming[] {
    let cursor = 0;
    return voices.map((voiceOver, index) => {
        const startSeconds = cursor;
        cursor += Math.max(1, Math.ceil(voiceOver.trim().split(/\s+/).length * 60 / 140));
        return { sceneNumber: index + 1, voiceOver, startSeconds, endSeconds: cursor };
    });
}

export function timecode(seconds: number): string {
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function flowPrompt(scene: { sceneDescription: string; scenePrompt: string } & Partial<SceneTiming>, index: number): string {
    const duration = (scene.endSeconds ?? 0) - (scene.startSeconds ?? 0);
    return `SCENE ${scene.sceneNumber ?? index + 1} — GOOGLE FLOW / GEMINI OMNI PROMPT
Plain-text creative brief; select an available video model and supported duration in Flow.
TIMELINE: ${timecode(scene.startSeconds ?? 0)}–${timecode(scene.endSeconds ?? 0)} (estimated ${duration}s at 140 words/minute; align to the actual narration recording).
SETUP: Use image-to-video / Frames with this scene's generated keyframe as the start frame. Do not generate from text alone. Where supported, supply the original character photos as additional identity references; a contact sheet depicts ONE person. The scene keyframe controls composition, existing objects and illumination; original photos control facial identity and authentic skin detail. Do not animate the contact-sheet grid. Select an available model and supported duration in Flow; these are creative instructions, not API parameters.
REFERENCE FIDELITY — PRIORITY OVER ALL MOTION DIRECTIONS BELOW:
Animate the supplied photograph as observed live-action footage, rather than redesigning or digitally beautifying it. Keep the same facial geometry, age, skin tone, asymmetry, hairline, glasses, physique, clothing and accessories throughout every frame. Retain only the skin detail actually visible in the references: uneven texture, pores, lines, pigmentation and facial hair where present. Do not invent texture or sharpen it excessively. Preserve those details through motion; no temporal skin smoothing, skin whitening, airbrushing, de-aging, waxy/plastic skin, cosmetic retouching, face swapping or idealized symmetrical features. Maintain the keyframe's light direction, exposure, white balance and natural shadows; no beauty lighting or glamour grading. Keep eyes, teeth, ears and glasses stable in shape and position.
SCENE CONTEXT — ALREADY ESTABLISHED IN THE START FRAME, NOT A REQUEST TO REBUILD IT:
${scene.sceneDescription}
INTENDED NARRATIVE MOTION — SIMPLIFY WHEN NEEDED TO PRESERVE THE REFERENCE:
${scene.scenePrompt}
MOTION EXECUTION: One continuous shot with one simple, motivated action at normal real-world speed. Begin from the exact start-frame pose. Use modest movement within the visible pose and space; breathing and occasional natural blinks are sufficient for a quiet beat. Keep expression changes restrained and gaze directed at an existing relevant subject. Use a locked-off camera by default; if the intended motion explicitly requires camera travel, allow only one slow, short, stable move. No camera orbit, whip pan, rapid zoom, abrupt head turn, extreme new face angle, exaggerated gestures, idle swaying, repetitive nodding, rubbery limbs, sliding feet, floating hands, jitter, flicker, sudden acceleration or slow-motion drift. Preserve weight, balance, joint limits and grounded foot contact. Existing hand-object contact stays physically connected; do not add complex finger actions or reach for unseen objects. If an action requires a new pose, prop or viewpoint absent from the keyframe, keep this clip simple and use a separate prepared keyframe for that action instead of improvising it.
OBJECT AND TEMPORAL CONTINUITY: Keep the exact visible object inventory, people count, wardrobe, architecture and spatial layout from the start frame. Occluded objects remain in their physically consistent positions. No new props, extra people, extra hands or fingers, duplicate limbs, floating items, invented text, logos or overlays. Objects retain their size, material and geometry; nothing appears, disappears, melts, morphs, fuses, passes through a body or changes ownership between frames. Background lines and shadows remain stable. Do not add an object simply to illustrate a word in the narration.
STYLE: Hyperrealistic live-action photography with the original unretouched face and restrained documentary movement. Realism comes from reference fidelity and physically plausible motion, not enhanced beauty or artificial crispness. No cartoon, anime, illustration, CGI, beauty filters, captions or graphic overlays.
AUDIO: Indonesian off-screen narration, verbatim below. No extra dialogue. Subtle location-appropriate ambience below the narration; no overpowering music. Keep the same narrator across scenes. For exact wording and timing, use the original voice-over recording in the final edit.
VOICE-OVER (Indonesian, do not translate or rewrite):
${scene.voiceOver ?? ''}
EDITING: Preserve screen direction, recurring props and location geography from the previous scene. Variety belongs BETWEEN separately prepared scene keyframes; keep this clip faithful to its own start frame. No internal jump cuts or scene transformations. The on-screen subject is not lip-syncing the off-screen narration: keep lips relaxed unless the source explicitly calls for visible speech. If this beat exceeds the selected model's clip duration, generate consecutive shots from prepared keyframes and assemble under the continuous narration; do not rush or truncate the voice-over.
Guide: https://support.google.com/flow/answer/16353334?hl=en
`;
}
