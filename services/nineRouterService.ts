// Layanan AI lewat 9Router (OpenAI-compatible).
// Teks  : POST {baseUrl}/chat/completions
// Gambar: POST {baseUrl}/images/generations  (gambar referensi dikirim lewat `image` + `images[]` sebagai data URL)

export interface NineRouterSettings {
    baseUrl: string;
    apiKey: string;
    textModel: string;
    imageModel: string;
    imageSize: string;      // contoh: "auto", "1024x1024", "1024x1792"
    concurrency: number;    // berapa gambar dibuat bersamaan
}

const STORAGE_KEY = 'storyweaver.9router.settings';

export const DEFAULT_SETTINGS: NineRouterSettings = {
    baseUrl: (import.meta as any).env?.VITE_NINEROUTER_BASE_URL || 'https://9routers.vpsarenka.site/v1',
    apiKey: (import.meta as any).env?.VITE_NINEROUTER_API_KEY || '',
    textModel: (import.meta as any).env?.VITE_NINEROUTER_TEXT_MODEL || '',
    imageModel: (import.meta as any).env?.VITE_NINEROUTER_IMAGE_MODEL || '',
    imageSize: 'auto',
    concurrency: 2,
};

export const loadSettings = (): NineRouterSettings => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        const saved = JSON.parse(raw);
        const merged = { ...DEFAULT_SETTINGS, ...saved };
        // Nilai kosong di storage jangan menimpa default dari .env
        (['baseUrl', 'apiKey', 'textModel', 'imageModel'] as const).forEach(k => {
            if (!merged[k]) merged[k] = DEFAULT_SETTINGS[k];
        });
        return merged;
    } catch {
        return { ...DEFAULT_SETTINGS };
    }
};

export const saveSettings = (s: NineRouterSettings, rememberKey: boolean) => {
    const toSave = rememberKey ? s : { ...s, apiKey: '' };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
};

export const clearSavedSettings = () => localStorage.removeItem(STORAGE_KEY);

const trimBase = (url: string) => url.trim().replace(/\/+$/, '');

const assertReady = (s: NineRouterSettings, needImage = false) => {
    if (!s.baseUrl.trim()) throw new Error('Endpoint 9Router belum diisi.');
    if (!s.apiKey.trim()) throw new Error('API key 9Router belum diisi. Buka "Pengaturan 9Router" dan isi API key.');
    if (!s.textModel.trim()) throw new Error('Model teks belum dipilih di Pengaturan 9Router.');
    if (needImage && !s.imageModel.trim()) throw new Error('Model gambar belum dipilih di Pengaturan 9Router.');
};

const request = async (s: NineRouterSettings, path: string, init: RequestInit = {}) => {
    let res: Response;
    try {
        res = await fetch(`${trimBase(s.baseUrl)}${path}`, {
            ...init,
            headers: {
                'Authorization': `Bearer ${s.apiKey.trim()}`,
                ...(init.body ? { 'Content-Type': 'application/json' } : {}),
                ...(init.headers || {}),
            },
        });
    } catch (e) {
        throw new Error(`Tidak bisa menghubungi ${trimBase(s.baseUrl)}. Cek endpoint, koneksi internet, atau CORS server. (${(e as Error).message})`);
    }
    const text = await res.text();
    let json: any = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* bukan JSON */ }
    if (!res.ok) {
        const msg = json?.error?.message || json?.message || text.slice(0, 300) || res.statusText;
        if (res.status === 401 || res.status === 403) throw new Error(`API key ditolak (${res.status}): ${msg}`);
        throw new Error(`9Router error ${res.status}: ${msg}`);
    }
    return json;
};

// ---------- Daftar model ----------
export const listModels = async (s: NineRouterSettings, kind: 'chat' | 'image'): Promise<string[]> => {
    const path = kind === 'image' ? '/models/image' : '/models';
    const json = await request(s, path, { method: 'GET' });
    const ids: string[] = (json?.data || []).map((m: any) => m?.id).filter(Boolean);
    return Array.from(new Set(ids)).sort();
};

// ---------- Tipe data ----------
export interface CharacterApiData {
    name: string;
    base64Data: string;
    mimeType: string;
    width?: number;
    height?: number;
}

export interface CharacterOutfit { characterName: string; outfitDescription: string; }

interface SceneGenerationResult {
    storySetting: string;
    characterOutfits: CharacterOutfit[];
    scenes: Array<{ sceneDescription: string; scenePrompt: string; }>;
}

export interface VideoAsset {
    imageUrl: string | null;   // null = gambar gagal dibuat (bisa diulang)
    error?: string;
    scenePrompt: string;
    sceneDescription: string;
}

export interface VideoAssetGenerationResult {
    assets: VideoAsset[];
    storySetting: string;
    characterOutfits: CharacterOutfit[];
}

// ---------- Teks / storyboard ----------
const extractJson = (content: string): any => {
    let t = (content || '').trim();
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) t = fence[1].trim();
    const start = t.indexOf('{');
    const end = t.lastIndexOf('}');
    if (start >= 0 && end > start) t = t.slice(start, end + 1);
    return JSON.parse(t);
};

const chatJson = async (s: NineRouterSettings, prompt: string): Promise<any> => {
    const body: any = {
        model: s.textModel.trim(),
        messages: [
            { role: 'system', content: 'You are a storyboard assistant. Reply with ONE valid JSON object only. No markdown, no code fences, no commentary.' },
            { role: 'user', content: prompt },
        ],
        temperature: 0.8,
        stream: false,
        response_format: { type: 'json_object' },
    };
    let json: any;
    try {
        json = await request(s, '/chat/completions', { method: 'POST', body: JSON.stringify(body) });
    } catch (e) {
        // Sebagian provider menolak response_format; coba lagi tanpa itu.
        if (/response_format|json_object/i.test((e as Error).message)) {
            delete body.response_format;
            json = await request(s, '/chat/completions', { method: 'POST', body: JSON.stringify(body) });
        } else throw e;
    }
    let content = json?.choices?.[0]?.message?.content;
    if (Array.isArray(content)) content = content.map((p: any) => p?.text || '').join('');
    if (!content) throw new Error('Model teks tidak mengembalikan isi.');
    try {
        return extractJson(content);
    } catch {
        throw new Error('Balasan model teks bukan JSON yang valid. Coba model teks lain atau ulangi.');
    }
};

const generateScenePrompts = async (
    s: NineRouterSettings, storyContent: string, isCustomStory: boolean, numberOfImages: number,
    characterNames: string[], useReferenceOutfit: boolean, dialogLanguage: 'indonesian' | 'english'
): Promise<SceneGenerationResult> => {
    const characterList = characterNames.map((name, i) => `"${name}" (based on reference image ${i + 1})`).join(', ');
    const characterNameList = characterNames.map(name => `"${name}"`).join(' and ');
    const languageName = dialogLanguage === 'indonesian' ? 'Indonesian' : 'English';

    const basePrompt = `You are a creative AI assistant specializing in storyboarding. Your primary goals are narrative coherence, a logical story progression, and visual consistency.
You are working with ${characterNames.length} characters: ${characterList}.
The user wants you to ensure their characters appear in the story. Also, when using outfits, you must not change the character's body shape (e.g., if a character is heavyset, they must remain heavyset). Consistency is key.`;

    const storyInstruction = isCustomStory
        ? `The user has provided a story. Your task is to break it down into a sequence of ${numberOfImages} key scenes that follow the narrative progression, featuring ${characterNameList}. Ensure each scene logically follows the last.
Story: "${storyContent}"`
        : `First, create an engaging and coherent short story based on the main idea: "${storyContent}", featuring ${characterNameList}. The story must have a clear beginning, rising action, climax, falling action, and resolution.
Then, from that well-structured story, extract ${numberOfImages} distinct and sequential key scenes that powerfully represent the story's narrative arc.`;

    const outfitInstruction = useReferenceOutfit
        ? `2. 'characterOutfits': Create an array of objects, one for each character. For each character, briefly describe the outfit they are wearing in their reference image. This description will be used to ensure consistency.`
        : `2. 'characterOutfits': Create an array of objects, one for each character. For each character, define their outfit which MUST remain consistent for the entire story.
   - First, check the user's story/idea for any specific clothing descriptions. If provided, use that description.
   - If NOT provided, invent a single, thematically appropriate outfit for the character based on the story's context. Example: for a knight in a fantasy story, describe their armor.`;

    const prompt = `${basePrompt}

${storyInstruction}

CRITICAL: Follow these steps and return a single JSON object:
1. 'storySetting': First, define a single, detailed description for the primary setting of the entire story. Example: "A sun-dappled magical forest with glowing mushrooms and ancient, moss-covered trees."
${outfitInstruction}
3. 'scenes': Create an array of EXACTLY ${numberOfImages} scene objects. For each scene:
   - 'sceneDescription': A simple, clear description of the action and emotion in English, taking place within the 'storySetting'. This description MUST explicitly feature the characters: ${characterNameList}. Example: "A surprised ${characterNames[0]} receives a glowing orb from a kindly smiling ${characterNames[1] || 'another character'}."
   - 'scenePrompt': A descriptive prompt for animating the keyframe. This prompt describes physical actions and expressions in **English**. It MUST include a line of dialog in **${languageName}** for **at most one character**. If dialog is included, it MUST be inside quotation marks (""). The speaker MUST be identified by their position or appearance (e.g., "the character on the left", "the one in the blue shirt"), NOT by their name. If no one speaks, simply describe the action. Example: "The character in the red cloak steps forward and says, \\"We must leave now.\\""

JSON shape:
{"storySetting": string, "characterOutfits": [{"characterName": string, "outfitDescription": string}], "scenes": [{"sceneDescription": string, "scenePrompt": string}]}`;

    const json = await chatJson(s, prompt);
    if (typeof json?.storySetting === 'string' && Array.isArray(json?.characterOutfits) && Array.isArray(json?.scenes) && json.scenes.length > 0) {
        json.scenes = json.scenes.slice(0, numberOfImages);
        return json as SceneGenerationResult;
    }
    throw new Error('Model teks tidak mengembalikan storyboard dengan format yang diharapkan.');
};

// ---------- Gambar ----------
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const getAspect = (characters: CharacterApiData[]): { w: number; h: number } => {
    const c = characters[0];
    if (c?.width && c?.height) {
        const d = gcd(c.width, c.height);
        return { w: c.width / d, h: c.height / d };
    }
    return { w: 9, h: 16 };
};

const getAspectRatioPrompt = (characters: CharacterApiData[]) => {
    const { w, h } = getAspect(characters);
    return `a ${w}:${h} aspect ratio`;
};

// Ukuran otomatis: pilih ukuran umum yang paling mendekati rasio gambar referensi pertama.
const resolveSize = (s: NineRouterSettings, characters: CharacterApiData[]): string | undefined => {
    if (s.imageSize && s.imageSize !== 'auto') return s.imageSize;
    const { w, h } = getAspect(characters);
    const r = w / h;
    if (r < 0.8) return '1024x1536';
    if (r > 1.25) return '1536x1024';
    return '1024x1024';
};

const createImageGenerationPrompt = (
    sceneDescription: string, characters: CharacterApiData[], storySetting: string,
    characterOutfits: CharacterOutfit[], useReferenceOutfit: boolean, aspectRatioPrompt: string
): string => {
    const characterReferences = characters.map((char, index) =>
        `Input image ${index + 1} is the ONLY reference for the character "${char.name}".`
    ).join(' ');

    const outfitMandate = useReferenceOutfit
        ? `2.  **Character Attire Mandate:** The outfits for the characters MUST EXACTLY MATCH their corresponding reference image. This is a strict, non-negotiable rule.`
        : `2.  **Character Attire Mandate:** This is a strict, non-negotiable rule. The outfits for the characters are defined below and must be followed exactly. DO NOT use the outfits from the reference images.\n${characterOutfits.map(o => `   - The character "${o.characterName}" MUST be wearing: "${o.outfitDescription}".`).join('\n')}`;

    return `You are an AI illustrator creating a keyframe for a story. Adherence to the following rules is mandatory.

**Visual Consistency Mandate:**
1.  **Character Identity & Physique:** You have been given ${characters.length} input images to use as a character reference. ${characterReferences}. The facial features, identity, and physical build (body shape) of each character MUST EXACTLY MATCH their corresponding reference image. This is the top priority. For example, if a character is heavyset in the reference, they must remain heavyset in the generated image.
${outfitMandate}
3.  **Setting:** The entire story unfolds in a single, consistent setting. This scene's background MUST strictly adhere to this description: "${storySetting}". Do not alter the environment between images.
4.  **No New Elements:** Do NOT confuse the characters with each other. The characters I created MUST appear in the story. Do NOT introduce new, random characters or elements not mentioned in the scene description.

**Scene Task:**
-   **Format:** Create a new image with ${aspectRatioPrompt}.
-   **Action:** Illustrate this specific moment: "${sceneDescription}".`;
};

const pickImageFromResponse = (json: any): string | null => {
    const item = json?.data?.[0];
    if (item?.b64_json) {
        const b64: string = item.b64_json;
        if (b64.startsWith('data:')) return b64;
        const mime = b64.startsWith('/9j/') ? 'image/jpeg' : b64.startsWith('UklGR') ? 'image/webp' : 'image/png';
        return `data:${mime};base64,${b64}`;
    }
    if (item?.url) return item.url;
    return null;
};

const generateOneImage = async (s: NineRouterSettings, prompt: string, characters: CharacterApiData[]): Promise<string> => {
    const refs = characters.map(c => `data:${c.mimeType};base64,${c.base64Data}`);
    const body: any = {
        model: s.imageModel.trim(),
        prompt,
        n: 1,
        response_format: 'b64_json',
        image: refs[0],
        images: refs,
    };
    const size = resolveSize(s, characters);
    if (size) body.size = size;
    const json = await request(s, '/images/generations', { method: 'POST', body: JSON.stringify(body) });
    const url = pickImageFromResponse(json);
    if (!url) throw new Error('Model gambar tidak mengembalikan gambar.');
    return url;
};

// Jalankan tugas dengan batas paralel agar tidak kena rate limit.
const runPool = async <T,>(tasks: Array<() => Promise<T>>, limit: number, onDone?: (done: number) => void) => {
    const results: PromiseSettledResult<T>[] = new Array(tasks.length);
    let next = 0, done = 0;
    const worker = async () => {
        while (next < tasks.length) {
            const i = next++;
            try { results[i] = { status: 'fulfilled', value: await tasks[i]() }; }
            catch (e) { results[i] = { status: 'rejected', reason: e }; }
            onDone?.(++done);
        }
    };
    await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, tasks.length)) }, worker));
    return results;
};

export const generateVideoAssets = async (
    s: NineRouterSettings, storyContent: string, isCustomStory: boolean, characters: CharacterApiData[],
    numberOfImages: number, useReferenceOutfit: boolean, dialogLanguage: 'indonesian' | 'english',
    onProgress?: (msg: string) => void
): Promise<VideoAssetGenerationResult> => {
    assertReady(s, true);
    const names = characters.map(c => c.name);
    onProgress?.(`Membuat cerita dan ${numberOfImages} adegan...`);
    const { storySetting, characterOutfits, scenes } = await generateScenePrompts(s, storyContent, isCustomStory, numberOfImages, names, useReferenceOutfit, dialogLanguage);

    const aspectRatioPrompt = getAspectRatioPrompt(characters);
    onProgress?.(`Membuat gambar 0/${scenes.length}...`);
    const tasks = scenes.map(sc => () => generateOneImage(
        s, createImageGenerationPrompt(sc.sceneDescription, characters, storySetting, characterOutfits, useReferenceOutfit, aspectRatioPrompt), characters));
    const results = await runPool(tasks, s.concurrency || 2, done => onProgress?.(`Membuat gambar ${done}/${scenes.length}...`));

    const assets: VideoAsset[] = results.map((r, i) => ({
        imageUrl: r.status === 'fulfilled' ? r.value : null,
        error: r.status === 'rejected' ? (r.reason as Error)?.message : undefined,
        scenePrompt: scenes[i].scenePrompt,
        sceneDescription: scenes[i].sceneDescription,
    }));
    if (assets.every(a => !a.imageUrl)) {
        throw new Error(`Semua gambar gagal dibuat. Pesan pertama: ${assets[0]?.error || 'tidak diketahui'}`);
    }
    return { assets, storySetting, characterOutfits };
};

export const regenerateSingleImage = async (s: NineRouterSettings, params: {
    sceneDescription: string; characters: CharacterApiData[]; storySetting: string;
    characterOutfits: CharacterOutfit[]; useReferenceOutfit: boolean;
}): Promise<string> => {
    assertReady(s, true);
    const prompt = createImageGenerationPrompt(params.sceneDescription, params.characters, params.storySetting,
        params.characterOutfits, params.useReferenceOutfit, getAspectRatioPrompt(params.characters));
    return generateOneImage(s, prompt, params.characters);
};

export const testConnection = async (s: NineRouterSettings): Promise<string> => {
    if (!s.apiKey.trim()) throw new Error('Isi API key dulu.');
    const [chat, image] = await Promise.all([listModels(s, 'chat'), listModels(s, 'image').catch(() => [] as string[])]);
    return `Terhubung. ${chat.length} model teks, ${image.length} model gambar tersedia.`;
};
