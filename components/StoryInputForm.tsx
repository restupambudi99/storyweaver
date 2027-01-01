import type { SpeechPattern } from '../services/storyboard';
import React, { useState, useEffect } from 'react';
import { Character } from '../App';

interface CharacterInputProps {
  character: Character;
  onCharacterChange: (field: keyof Character, value: string | File | null) => void;
  onRemove: () => void;
  characterNumber: number;
  isLoading: boolean;
  isRemoveDisabled: boolean;
}

const CharacterInput: React.FC<CharacterInputProps> = ({ character, onCharacterChange, onRemove, characterNumber, isLoading, isRemoveDisabled }) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (character.image) {
      const objectUrl = URL.createObjectURL(character.image);
      setImagePreview(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    } else {
      setImagePreview(null);
    }
  }, [character.image]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    onCharacterChange('image', file);
  };

  return (
    <div className="flex flex-col gap-4 p-4 bg-slate-700/30 rounded-lg border border-slate-600">
        <div className="flex justify-between items-center">
            <h3 className="font-semibold text-slate-300">Karakter {characterNumber}</h3>
             <button
                onClick={onRemove}
                disabled={isRemoveDisabled || isLoading}
                className="w-11 h-11 shrink-0 flex items-center justify-center text-slate-300 hover:text-red-400 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                aria-label={`Hapus Karakter ${characterNumber}`}
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
            </button>
        </div>
        <div>
            <label htmlFor={`char${characterNumber}Name`} className="block text-sm font-medium text-slate-400 mb-1">
                Nama
            </label>
            <input
                type="text"
                id={`char${characterNumber}Name`}
                value={character.name}
                onChange={(e) => onCharacterChange('name', e.target.value)}
                placeholder={`contoh: Alex`}
                className="w-full bg-slate-700/50 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none transition"
                disabled={isLoading}
            />
        </div>
        <div>
            <label htmlFor={`char${characterNumber}Image`} className="block text-sm font-medium text-slate-400 mb-1">
                Gambar Referensi
            </label>
             <input
                type="file"
                id={`char${characterNumber}Image`}
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-sm text-slate-400
                           file:mr-4 file:py-2 file:px-4
                           file:rounded-md file:border-0
                           file:text-sm file:font-semibold
                           file:bg-cyan-600 file:text-slate-900
                           hover:file:bg-cyan-500
                           file:transition-colors file:cursor-pointer"
                disabled={isLoading}
            />
        </div>
        <div className="w-full aspect-square bg-slate-700/50 rounded-md border-2 border-dashed border-slate-600 flex items-center justify-center overflow-hidden">
          {imagePreview ? (
            <img src={imagePreview} alt={`Character ${characterNumber} preview`} className="w-full h-full object-cover" />
          ) : (
            <div className="text-center text-slate-300 p-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              <p className="mt-1 text-xs">Pratinjau Gambar</p>
            </div>
          )}
        </div>
    </div>
  );
}


interface StoryInputFormProps {
  speechPattern: SpeechPattern;
  onSpeechPatternChange: (pattern: SpeechPattern) => void;
  storyTitle: string;
  onStoryTitleChange: (title: string) => void;
  useOwnStory: boolean;
  onUseOwnStoryChange: (use: boolean) => void;
  customStory: string;
  onCustomStoryChange: (story: string) => void;
  characters: Character[];
  onCharacterChange: (index: number, field: keyof Character, value: string | File | null) => void;
  onAddCharacter: () => void;
  onRemoveCharacter: (index: number) => void;
  numberOfImages: number;
  onNumberOfImagesChange: (num: number) => void;
  useReferenceOutfit: boolean;
  onUseReferenceOutfitChange: (use: boolean) => void;
  dialogLanguage: 'indonesian' | 'english';
  onDialogLanguageChange: (lang: 'indonesian' | 'english') => void;
  onSubmit: () => void;
  isLoading: boolean;
}

const StoryInputForm: React.FC<StoryInputFormProps> = ({
  speechPattern,
  onSpeechPatternChange,
  storyTitle,
  onStoryTitleChange,
  useOwnStory,
  onUseOwnStoryChange,
  customStory,
  onCustomStoryChange,
  characters,
  onCharacterChange,
  onAddCharacter,
  onRemoveCharacter,
  numberOfImages,
  onNumberOfImagesChange,
  useReferenceOutfit,
  onUseReferenceOutfitChange,
  dialogLanguage,
  onDialogLanguageChange,
  onSubmit,
  isLoading,
}) => {

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(5, Math.min(20, Number(e.target.value)));
    onNumberOfImagesChange(value);
  };

  const isTextProvided = useOwnStory ? !!customStory.trim() : !!storyTitle.trim();
  const filledCharacters = characters.filter(c => c.name.trim() && c.image);
  const partiallyFilled = characters.some(c => (c.name.trim() && !c.image) || (!c.name.trim() && c.image));
  const isButtonDisabled = !isTextProvided || filledCharacters.length === 0 || partiallyFilled || isLoading;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <div className="flex flex-col gap-4">
        <div className="flex items-center">
            <input
                id="useOwnStory"
                type="checkbox"
                checked={useOwnStory}
                onChange={(e) => onUseOwnStoryChange(e.target.checked)}
                className="h-4 w-4 rounded border-slate-500 bg-slate-700 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                disabled={isLoading}
            />
            <label htmlFor="useOwnStory" className="ml-2 block text-sm text-slate-300 cursor-pointer">
                Gunakan naskah voice over sendiri
            </label>
        </div>
        {useOwnStory ? (
             <div>
                <label htmlFor="customStory" className="block text-sm font-medium text-slate-300 mb-2">
                    1. Naskah voice over (Bahasa Indonesia)
                </label>
                <textarea
                    id="customStory"
                    value={customStory}
                    onChange={(e) => onCustomStoryChange(e.target.value)}
                    placeholder="Tempel naskah VO Bahasa Indonesia. Kata-katanya dipertahankan dan dibagi berurutan ke setiap adegan."
                    rows={8}
                    className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none transition"
                    disabled={isLoading}
                />
            </div>
        ) : (
            <div>
            <label htmlFor="storyTitle" className="block text-sm font-medium text-slate-300 mb-2">
                1. Ide Utama / Tema Video
            </label>
            <input
                type="text"
                id="storyTitle"
                value={storyTitle}
                onChange={(e) => onStoryTitleChange(e.target.value)}
                placeholder="Contoh: Seorang ksatria dan naga menjadi sahabat"
                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none transition"
                disabled={isLoading}
            />
            </div>
        )}

        <div className="grid grid-cols-2 gap-4">
            <div>
                <label htmlFor="numberOfImages" className="block text-sm font-medium text-slate-300 mb-2">
                    2. Jumlah Keyframe
                </label>
                <input
                    type="number"
                    id="numberOfImages"
                    value={numberOfImages}
                    onChange={handleNumberChange}
                    min="5"
                    max="20"
                    className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none transition"
                    disabled={isLoading}
                />
            </div>
            <div>
                <label htmlFor="dialogLanguage" className="block text-sm font-medium text-slate-300 mb-2">
                    3. Bahasa Voice Over
                </label>
                <select
                    id="dialogLanguage"
                    value={dialogLanguage}
                    onChange={(e) => onDialogLanguageChange(e.target.value as 'indonesian' | 'english')}
                    className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none transition"
                    disabled={isLoading}
                >
                    <option value="indonesian">Indonesia</option>

                </select>
            </div>
        </div>
        <div>
          <label htmlFor="speechPattern" className="block text-sm font-medium text-slate-300 mb-2">Pola bicara karakter</label>
          <select id="speechPattern" value={speechPattern} onChange={e => onSpeechPatternChange(e.target.value as SpeechPattern)} disabled={isLoading} className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none">
            <option value="hook-cta">Hook + CTA: bicara di awal dan akhir</option>
            <option value="hook-middle-cta">Hook + tengah + CTA: bicara di awal, tengah, akhir</option>
            <option value="voiceover">Semua voice over, tanpa gerakan bibir</option>
          </select>
          <p className="mt-2 text-sm text-slate-400">Adegan bicara memakai lip-sync karakter utama. Adegan lainnya VO tanpa gerakan bibir. Naskah sumber dibaca sekali secara berurutan.</p>
        </div>
        <p className="mt-3 text-sm text-slate-300">Identitas wajah dan pakaian dipertahankan. Aksi, pose, kamera, dan lokasi dibuat beragam sesuai VO dengan kesinambungan tempat. Minimal dua adegan tengah dipilih acak menjadi B-roll objek sesuai VO (tanpa karakter). Timecode adalah estimasi 140 kata/menit; periksa kemiripan wajah pada hasil AI.</p>
         <button
          onClick={onSubmit}
          disabled={isButtonDisabled}
          className="w-full mt-4 bg-cyan-400 text-slate-950 font-bold py-3 px-4 rounded-lg hover:bg-cyan-300 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Sedang membuat...' : 'Buat Gambar & Prompt'}
        </button>
      </div>
      <div className="flex flex-col gap-4">
          <div className="space-y-4 max-h-[450px] overflow-y-auto pr-2">
            {characters.map((char, index) => (
              <CharacterInput
                key={index}
                character={char}
                onCharacterChange={(field, value) => onCharacterChange(index, field, value)}
                onRemove={() => onRemoveCharacter(index)}
                characterNumber={index + 1}
                isLoading={isLoading}
                isRemoveDisabled={characters.length <= 1}
              />
            ))}
          </div>
          <button
            onClick={onAddCharacter}
            disabled={characters.length >= 5 || isLoading}
            className="w-full bg-slate-700 text-slate-300 font-semibold py-2 px-4 rounded-md hover:bg-cyan-600 hover:text-slate-900 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            + Tambah Karakter
          </button>
      </div>
    </div>
  );
};

export default StoryInputForm;
