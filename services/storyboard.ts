export type SpeechPattern = 'hook-cta' | 'hook-middle-cta' | 'voiceover';
export type AudioMode = 'onscreen' | 'voiceover';

export function sceneAudioModes(count: number, pattern: SpeechPattern): AudioMode[] {
    const speaking = new Set(pattern === 'voiceover' ? [] : [0, count - 1]);
    if (pattern === 'hook-middle-cta' && count > 2) speaking.add(Math.floor(count / 2));
    return Array.from({ length: count }, (_, i) => speaking.has(i) ? 'onscreen' : 'voiceover');
}

export function chooseObjectScenes(count:number, modes:AudioMode[], random:()=>number=Math.random):number[]{
 const candidates=Array.from({length:Math.max(0,count-2)},(_,i)=>i+1);
 // Keep requested talking-head beats when there are enough other middle scenes.
 const silent=candidates.filter(i=>modes[i]!=='onscreen');
 const pool=silent.length>=2?silent:candidates;
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 return pool.slice(0,Math.min(2,pool.length));
}

export interface SceneTiming {
    sceneNumber: number;
    voiceOver: string;
    startSeconds: number;
    endSeconds: number;
    audioMode?: AudioMode;
    shotType?: 'character'|'object';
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
    const objectShot=scene.shotType==='object';
    const speaking = !objectShot && scene.audioMode === 'onscreen';
    const audio = speaking
        ? 'ON-SCREEN SPEECH: The single primary reference character visibly speaks the exact Indonesian script below, once, with natural phoneme-synchronized lips and restrained jaw motion. Use a stable eye-level medium close-up with an unobstructed mouth, matching the prepared start frame. Keep identity, teeth and facial proportions stable while allowing anatomically natural speech articulation. No exaggerated mouth opening, repeated syllables, invented words or additional speakers. No simultaneous off-screen narration or doubled voice. Use the same speaker timbre as the voice-over scenes.'
        : 'OFF-SCREEN VOICE-OVER: Indonesian narration only, verbatim below. The visible characters remain silent with relaxed lips; no lip-sync or mouth movements that imitate the narration. No additional dialogue. Use the same speaker timbre as the on-screen speaking scenes.';
    return `SCENE ${scene.sceneNumber ?? index + 1} — GOOGLE FLOW / GEMINI OMNI PROMPT
Plain-text creative brief; select an available video model and supported duration in Flow.
TIMELINE: ${timecode(scene.startSeconds ?? 0)}–${timecode(scene.endSeconds ?? 0)} (estimated ${duration}s at 140 words/minute; align to the actual narration recording).
AUDIO MODE: ${speaking ? 'On-screen synchronized speech' : 'Off-screen voice-over only'}. This mode overrides any conflicting audio or mouth direction in the scene context below.
SETUP: Use image-to-video / Frames with this scene's generated keyframe as the start frame. Do not generate from text alone. Where supported, supply the original character photos as additional identity references; a contact sheet depicts ONE person. The scene keyframe controls composition, existing objects and illumination; original photos control facial identity and authentic skin detail. Do not animate the contact-sheet grid. Select an available model and supported duration in Flow; these are creative instructions, not API parameters.
REFERENCE FIDELITY — PRIORITY OVER ALL MOTION DIRECTIONS BELOW:
ANATOMICAL IDENTITY LOCK: The reference is the sole authority for the person's appearance. Never redesign, replace, beautify, slim, enlarge or alter any facial or body feature: head and skull shape, forehead, hairline, hairstyle, hair length and color, eyebrows, eyes and eyelids, nose bridge, nostrils and nose tip, cheeks, cheekbones, ears, lips, mouth shape, teeth, chin, jawline, facial hair, skin tone, visible skin texture, neck, shoulders, torso, arms, hands, legs, height and body proportions. Preserve natural asymmetry and distinguishing marks; do not invent details hidden from view. New poses and anatomically natural expressions are allowed, but must depict the same unchanged person. Lip-sync may move the original lips and jaw naturally only in designated speaking scenes; it must never reshape the nose, mouth, teeth, cheeks or facial proportions. No facial morphing, identity drift, face restoration, beauty filter, body reshaping or temporal feature changes. If a requested action or angle would require guessing unseen anatomy or compromise identity, simplify the movement and retain the reference view. This identity lock takes priority over scene, motion and style directions.
WARDROBE COLOR LOCK — MANDATORY IN EVERY FRAME: The original character photograph is the authority for each garment's actual base color, hue and saturation. Keep that exact garment color, fabric, pattern, logo and trim across every shot and frame. Clothing must never be recolored, replaced, restyled or gradually shifted to another hue; for example, a black shirt stays black, not blue, navy, gray or brown. Do not guess a garment color from the narration or scene description. If the generated keyframe disagrees with the original clothing color, correct or regenerate that keyframe before animation; do not animate a wardrobe color transition. Only physically justified scene illumination may alter local brightness, shadows and subtle reflected light while the material's underlying color remains unchanged. Allow a light adjustment only when motivated by a visible scene light source or an established lighting transition. No arbitrary white-balance shift, tinted filter, color grading or global exposure change that makes the garment read as a different color. This lock overrides any conflicting wardrobe, style or lighting instruction below.
Animate the supplied photograph as observed live-action footage, rather than redesigning or digitally beautifying it. Keep the same facial geometry, age, skin tone, asymmetry, hairline, glasses, physique, clothing and accessories throughout every frame. Retain only the skin detail actually visible in the references: uneven texture, pores, lines, pigmentation and facial hair where present. Do not invent texture or sharpen it excessively. Preserve those details through motion; no temporal skin smoothing, skin whitening, airbrushing, de-aging, waxy/plastic skin, cosmetic retouching, face swapping or idealized symmetrical features. Maintain the keyframe's light direction, exposure, white balance and natural shadows; no beauty lighting or glamour grading. Keep eyes, teeth, ears and glasses anatomically coherent with the original face; allow natural jaw articulation only in the selected on-screen speech mode.
${objectShot ? "OBJECT B-ROLL OVERRIDE: This keyframe depicts only the narration-relevant object/environment. No people, faces, hands, silhouettes or reflections of people. Ignore character-photo and wardrobe instructions above: no character should be introduced. Use the object keyframe as the only visual start frame. Preserve its materials, shape and inventory. Animate only subtle physically motivated object/environment motion or one restrained camera move. Off-screen Indonesian VO only; no mouth or lip-sync. Do not materialize objects mentioned by narration unless already visible in the keyframe." : ""}
SCENE CONTEXT — ALREADY ESTABLISHED IN THE START FRAME, NOT A REQUEST TO REBUILD IT:
${scene.sceneDescription}
INTENDED NARRATIVE MOTION — SIMPLIFY WHEN NEEDED TO PRESERVE THE REFERENCE:
${scene.scenePrompt}
MOTION EXECUTION: One continuous shot with one simple, motivated action at normal real-world speed. Begin from the exact start-frame pose. Use modest movement within the visible pose and space; breathing and occasional natural blinks are sufficient for a quiet beat. Keep expression changes restrained and gaze directed at an existing relevant subject. Use a locked-off camera by default; if the intended motion explicitly requires camera travel, allow only one slow, short, stable move. No camera orbit, whip pan, rapid zoom, abrupt head turn, extreme new face angle, exaggerated gestures, idle swaying, repetitive nodding, rubbery limbs, sliding feet, floating hands, jitter, flicker, sudden acceleration or slow-motion drift. Preserve weight, balance, joint limits and grounded foot contact. Existing hand-object contact stays physically connected; do not add complex finger actions or reach for unseen objects. If an action requires a new pose, prop or viewpoint absent from the keyframe, keep this clip simple and use a separate prepared keyframe for that action instead of improvising it.
OBJECT AND TEMPORAL CONTINUITY: Keep the exact visible object inventory, people count, wardrobe, architecture and spatial layout from the start frame. Occluded objects remain in their physically consistent positions. No new props, extra people, extra hands or fingers, duplicate limbs, floating items, invented text, logos or overlays. Objects retain their size, material and geometry; nothing appears, disappears, melts, morphs, fuses, passes through a body or changes ownership between frames. Background lines and shadows remain stable. Do not add an object simply to illustrate a word in the narration.
STYLE: Hyperrealistic live-action photography with the original unretouched face and restrained documentary movement. Realism comes from reference fidelity and physically plausible motion, not enhanced beauty or artificial crispness. No cartoon, anime, illustration, CGI, beauty filters, captions or graphic overlays.
AUDIO: ${audio} Subtle location-appropriate ambience below speech; no overpowering music. Keep one consistent voice across the full video. Match the original voice recording where supported. Verify wording and synchronization in the final edit; do not layer a second narration over the same line.
${speaking ? 'SPOKEN SCRIPT' : 'VOICE-OVER'} (Indonesian, do not translate or rewrite):
${scene.voiceOver ?? ''}
EDITING: Preserve screen direction, recurring props and location geography from the previous scene. Variety belongs BETWEEN separately prepared scene keyframes; keep this clip faithful to its own start frame. No internal jump cuts or scene transformations. ${speaking ? 'Keep the speaking face visible and in focus throughout its line; no cutaway while that line is being spoken.' : 'The on-screen subject is not lip-syncing the off-screen narration; keep lips relaxed.'} If this beat exceeds the selected model's clip duration, split at natural sentence boundaries into consecutive shots from prepared keyframes and assemble with continuous speech, preserving each word exactly once; do not rush or truncate the voice-over.
Guide: https://support.google.com/flow/answer/16353334?hl=en
`;
}
