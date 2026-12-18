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
REFERENCES: Upload this scene's keyframe as a starting frame and the original character photos as identity references where supported. A contact sheet depicts one person. Keep facial identity, physique, hairstyle, glasses, wardrobe and accessories consistent; no beautification or identity drift.
SUBJECT, ACTION, ENVIRONMENT, FRAMING AND LIGHTING:
${scene.sceneDescription}
CAMERA MOTION, PERFORMANCE AND CONTINUITY:
${scene.scenePrompt}
STYLE: Hyperrealistic live-action photography, natural skin and physically plausible light. No cartoon, anime, illustration, CGI, beauty filters, captions or graphic overlays.
AUDIO: Indonesian off-screen narration, verbatim below. No extra dialogue. Subtle location-appropriate ambience below the narration; no overpowering music. Keep the same narrator across scenes. For exact wording and timing, use the original voice-over recording in the final edit.
VOICE-OVER (Indonesian, do not translate or rewrite):
${scene.voiceOver ?? ''}
EDITING: Preserve screen direction, recurring props and location geography from the previous scene. Use the action and composition specified for this scene, not a repeated standing portrait. If this beat exceeds the selected model's clip duration, generate consecutive shots and assemble under the continuous narration; do not rush or truncate the voice-over.
Guide: https://support.google.com/flow/answer/16353334?hl=en
`;
}
