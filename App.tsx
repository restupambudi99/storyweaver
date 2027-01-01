import type { SpeechPattern } from './services/storyboard';
import type { VideoAsset } from './services/nineRouterService';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import Header from './components/Header';
import StoryInputForm from './components/StoryInputForm';
import LoadingIndicator from './components/LoadingIndicator';
import ImageGallery from './components/ImageGallery';
import SettingsPanel from './components/SettingsPanel';
import { generateVideoAssets, regenerateSingleImage, CharacterApiData, loadSettings, NineRouterSettings } from './services/nineRouterService';

export interface Character {
  name: string;
  image: File | null;
  width?: number;
  height?: number;
}

export interface GeneratedAsset extends VideoAsset {}

const fileToBase64 = (file: File): Promise<{ base64Data: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(',')[1];
      resolve({ base64Data, mimeType: file.type });
    };
    reader.onerror = (error) => reject(error);
  });
};

const App: React.FC = () => {
  const [settings, setSettings] = useState<NineRouterSettings>(() => loadSettings());
  const [rememberKey, setRememberKey] = useState<boolean>(true);
  const [mainIdea, setMainIdea] = useState<string>('');
  const [useOwnStory, setUseOwnStory] = useState<boolean>(true);
  const [customStory, setCustomStory] = useState<string>('');
  const [incomingScript,setIncomingScript]=useState('');
  const currentVoiceScript=useRef(customStory);currentVoiceScript.current=customStory;
  useEffect(()=>{const id=new URLSearchParams(window.location.search).get('scriptHandoff');if(!id)return;let alive=true;fetch('/api/script-studio/handoff?id='+encodeURIComponent(id)).then(async response=>{if(!response.ok)throw new Error('Naskah Script Studio gagal dimuat atau kedaluwarsa.');return response.json() as Promise<{script:string}>;}).then(data=>{if(!alive)return;if(currentVoiceScript.current.trim()){setIncomingScript(data.script);}else{setCustomStory(data.script);setUseOwnStory(true);const url=new URL(window.location.href);url.searchParams.delete('scriptHandoff');window.history.replaceState(null,'',url);}}).catch(error=>{if(alive)setError(error.message);});return()=>{alive=false;};},[]);

  const [characters, setCharacters] = useState<Character[]>([
    { name: '', image: null },
  ]);
  const [numberOfImages, setNumberOfImages] = useState<number>(5);
  const [useReferenceOutfit, setUseReferenceOutfit] = useState<boolean>(true);
  const [speechPattern, setSpeechPattern] = useState<SpeechPattern>('hook-cta');
  const [dialogLanguage, setDialogLanguage] = useState<'indonesian' | 'english'>('indonesian');
  const [generatedAssets, setGeneratedAssets] = useState<GeneratedAsset[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const [storyContext, setStoryContext] = useState<{ storySetting: string; characterOutfits: any[] } | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null);


  const handleCharacterChange = (index: number, field: keyof Character, value: string | File | null) => {
    if (field === 'image') {
        if (value instanceof File) {
            const imageFile = value;
            
            setCharacters(prev => {
                const newChars = [...prev];
                newChars[index] = { ...newChars[index], image: imageFile, width: undefined, height: undefined };
                return newChars;
            });

            const imageUrl = URL.createObjectURL(imageFile);
            const image = new Image();
            image.onload = () => {
                setCharacters(prev => {
                    const newChars = [...prev];
                    if (newChars[index] && newChars[index].image === imageFile) {
                         newChars[index] = { ...newChars[index], width: image.width, height: image.height };
                    }
                    return newChars;
                });
                URL.revokeObjectURL(imageUrl);
            };
            image.onerror = () => {
                console.error("Could not load image to get dimensions");
                URL.revokeObjectURL(imageUrl);
            };
            image.src = imageUrl;

        } else {
            setCharacters(prev => {
                const newChars = [...prev];
                newChars[index] = { ...newChars[index], image: null, width: undefined, height: undefined };
                return newChars;
            });
        }
    } else {
        setCharacters(prev => {
            const newChars = [...prev];
            (newChars[index] as any)[field] = value;
            return newChars;
        });
    }
  };

  const addCharacter = () => {
    if (characters.length < 5) {
      setCharacters([...characters, { name: '', image: null }]);
    }
  };

  const removeCharacter = (index: number) => {
    if (characters.length > 1) {
      const newCharacters = characters.filter((_, i) => i !== index);
      setCharacters(newCharacters);
    }
  };

  const handleGenerate = useCallback(async () => {
    const isTextProvided = useOwnStory ? !!customStory.trim() : !!mainIdea.trim();
    const filledCharacters = characters.filter(c => c.name.trim() && c.image);
    const partiallyFilled = characters.some(c => (c.name.trim() && !c.image) || (!c.name.trim() && c.image));

    if (!isTextProvided || filledCharacters.length === 0 || partiallyFilled) {
      setError("Isi ide/cerita, minimal satu karakter lengkap (nama dan gambar), dan pastikan tidak ada karakter yang setengah terisi.");
      return;
    }

    setIsLoading(true);
    setGeneratedAssets([]);
    setError(null);
    setStoryContext(null);

    try {
      setLoadingMessage("Menyiapkan gambar referensi karakter...");
      const imagePromises = filledCharacters.map(c => fileToBase64(c.image as File));
      const characterImageData = await Promise.all(imagePromises);
      
      const characterDataForApi: CharacterApiData[] = filledCharacters.map((char, index) => ({
        name: char.name,
        width: char.width,
        height: char.height,
        ...characterImageData[index]
      }));

      const storyContent = useOwnStory ? customStory : mainIdea;
      const partialAssets: GeneratedAsset[] = [];
      const { assets, storySetting, characterOutfits } = await generateVideoAssets(settings, storyContent, useOwnStory, characterDataForApi, numberOfImages, true, dialogLanguage, setLoadingMessage, (asset, index) => {
        partialAssets[index] = asset;
        setGeneratedAssets(partialAssets.filter(Boolean));
      }, speechPattern);
      const failed = assets.filter(a => !a.imageUrl).length;
      if (failed > 0) setError(`${failed} gambar gagal dibuat. Klik "Edit Adegan" lalu "Simpan & Buat Ulang" pada kartu yang gagal untuk mencoba lagi.`);
      
      setGeneratedAssets(assets);
      setStoryContext({ storySetting, characterOutfits });

    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(`Gagal membuat aset. (${errorMessage})`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [settings, mainIdea, useOwnStory, customStory, characters, numberOfImages, useReferenceOutfit, dialogLanguage, speechPattern]);

  const handleRegenerate = useCallback(async (index: number, newSceneDescription: string) => {
    const filledCharacters = characters.filter(c => c.name.trim() && c.image);
    if (!storyContext || filledCharacters.length === 0) {
        setError("Tidak bisa membuat ulang: konteks cerita atau data karakter hilang.");
        return;
    }
    
    setRegeneratingIndex(index);
    setError(null);
    
    try {
        const imagePromises = filledCharacters.map(c => fileToBase64(c.image as File));
        const characterImageData = await Promise.all(imagePromises);
        const characterDataForApi: CharacterApiData[] = filledCharacters.map((char, i) => ({
            name: char.name,
            width: char.width,
            height: char.height,
            ...characterImageData[i]
        }));
        
        const newImageUrl = await regenerateSingleImage(settings, {
            sceneDescription: newSceneDescription,
            shotType: generatedAssets[index].shotType,
            characters: characterDataForApi,
            storySetting: storyContext.storySetting,
            characterOutfits: storyContext.characterOutfits,
            useReferenceOutfit: useReferenceOutfit,
        });

        setGeneratedAssets(prevAssets => {
            const newAssets = [...prevAssets];
            newAssets[index] = {
                ...newAssets[index],
                imageUrl: newImageUrl,
                error: undefined,
                sceneDescription: newSceneDescription,
                scenePrompt: newSceneDescription,
            };
            return newAssets;
        });
    } catch (err) {
        console.error("Regeneration failed", err);
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        setError(`Gagal membuat ulang gambar adegan ${index + 1}. (${errorMessage})`);
    } finally {
        setRegeneratingIndex(null);
        setEditingIndex(null);
    }
  }, [settings, characters, storyContext, useReferenceOutfit, generatedAssets]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-5xl mx-auto">
        <Header />
        <main className="mt-8">
          <div className="bg-slate-800 p-6 sm:p-8 rounded-2xl border border-slate-700">
            <SettingsPanel settings={settings} onChange={setSettings} rememberKey={rememberKey} onRememberKeyChange={setRememberKey} />
            <nav aria-label="Integrasi dan dokumentasi" className="mb-6 flex flex-wrap gap-3">
              <a href="/script-studio" className="inline-flex min-h-11 items-center rounded-lg border border-slate-600 bg-slate-900/60 px-4 text-sm font-semibold text-cyan-300 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500">Script Studio</a>
              <a href="/mcp" className="inline-flex min-h-11 items-center rounded-lg border border-slate-600 bg-slate-900/60 px-4 text-sm font-semibold text-cyan-300 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500">MCP</a>
              <form method="post" action="/api/auth/logout" className="inline-flex"><button type="submit" className="min-h-11 rounded-lg px-4 text-sm text-slate-300 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500">Keluar</button></form>
              <a href="/documentations" className="inline-flex min-h-11 items-center rounded-lg border border-slate-600 bg-slate-900/60 px-4 text-sm font-semibold text-cyan-300 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500">Documentations</a>
            </nav>
            {incomingScript && <section className="mb-6 rounded-lg border border-cyan-700 p-4"><p>Naskah dari Script Studio siap digunakan. Naskah yang sedang diisi akan diganti hanya setelah Anda menekan tombol ini.</p><button type="button" className="mt-3 min-h-11 rounded-md bg-cyan-400 px-4 font-semibold text-slate-950" onClick={()=>{setCustomStory(incomingScript);setUseOwnStory(true);setIncomingScript('');const url=new URL(window.location.href);url.searchParams.delete('scriptHandoff');window.history.replaceState(null,'',url);}}>Gunakan sebagai naskah VO</button><button type="button" className="ml-3 min-h-11 px-3 text-slate-300" onClick={()=>setIncomingScript('')}>Batal</button></section>}
            <StoryInputForm
              speechPattern={speechPattern}
              onSpeechPatternChange={setSpeechPattern}
              storyTitle={mainIdea}
              onStoryTitleChange={setMainIdea}
              useOwnStory={useOwnStory}
              onUseOwnStoryChange={setUseOwnStory}
              customStory={customStory}
              onCustomStoryChange={setCustomStory}
              characters={characters}
              onCharacterChange={handleCharacterChange}
              onAddCharacter={addCharacter}
              onRemoveCharacter={removeCharacter}
              numberOfImages={numberOfImages}
              onNumberOfImagesChange={setNumberOfImages}
              useReferenceOutfit={useReferenceOutfit}
              onUseReferenceOutfitChange={setUseReferenceOutfit}
              dialogLanguage={dialogLanguage}
              onDialogLanguageChange={setDialogLanguage}
              onSubmit={handleGenerate}
              isLoading={isLoading}
            />

            {error && (
              <div className="mt-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg text-center">
                {error}
              </div>
            )}
          </div>

          {isLoading && <LoadingIndicator message={loadingMessage} />}
          
          {generatedAssets.length > 0 && (
            <div className="mt-10">
              <ImageGallery 
                assets={generatedAssets} 
                editingIndex={editingIndex}
                onSetEditingIndex={setEditingIndex}
                regeneratingIndex={isLoading ? -1 : regeneratingIndex}
                onRegenerate={handleRegenerate}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
