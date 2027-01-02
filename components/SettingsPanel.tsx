import React, { useState, useEffect } from 'react';
import { NineRouterSettings, listModels, testConnection, saveSettings, clearSavedSettings, DEFAULT_SETTINGS } from '../services/nineRouterService';

interface Props {
  settings: NineRouterSettings;
  onChange: (s: NineRouterSettings) => void;
  rememberKey: boolean;
  onRememberKeyChange: (v: boolean) => void;
}

const inputCls = "w-full bg-slate-700/50 border border-slate-600 rounded-md px-3 py-2 text-white text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none transition";

const ModelField = ({ label, value, options, onValue, id, hint }: { label: string; value: string; options: string[]; onValue: (v: string) => void; id: string; hint: string }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-slate-300 mb-1">{label}</label>
    <input id={id} list={`${id}-list`} value={value} onChange={e => onValue(e.target.value)} placeholder={hint} className={inputCls} autoComplete="off" />
    <datalist id={`${id}-list`}>{options.filter(m => /^(cx|xevo)\/gpt-/.test(m)).map(m => <option key={m} value={m} />)}</datalist>
  </div>
);


const SettingsPanel: React.FC<Props> = ({ settings, onChange, rememberKey, onRememberKeyChange }) => {
  const [serverKeyConfigured, setServerKeyConfigured] = useState<boolean | null>(null);
  const isReady = !!(settings.textModel && settings.imageModel && serverKeyConfigured);
  const [open, setOpen] = useState(!isReady);
  const [replaceKey, setReplaceKey] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [chatModels, setChatModels] = useState<string[]>([]);
  const [imageModels, setImageModels] = useState<string[]>([]);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/settings').then(async response => {
      if (!response.ok) throw new Error('Status API key server gagal dibaca.');
      const result = await response.json() as { configured: boolean };
      if (active) { setServerKeyConfigured(result.configured); setOpen(!result.configured); }
    }).catch(error => { if (active) setStatus({ ok: false, msg: error.message }); });
    return () => { active = false; };
  }, []);

  const set = (patch: Partial<NineRouterSettings>) => onChange({ ...settings, ...patch });

  const handleLoadModels = async () => {
    setBusy(true); setStatus(null);
    try {
      const [c, i] = await Promise.all([listModels(settings, 'chat'), listModels(settings, 'image').catch(() => [] as string[])]);
      setChatModels(c); setImageModels(i);
      const patch: Partial<NineRouterSettings> = {};
      if (!c.includes(settings.textModel)) patch.textModel = c.includes(DEFAULT_SETTINGS.textModel) ? DEFAULT_SETTINGS.textModel : c.find(m => /^(cx|xevo)\/gpt-/.test(m)) || '';
      if (!i.includes(settings.imageModel)) patch.imageModel = i.includes(DEFAULT_SETTINGS.imageModel) ? DEFAULT_SETTINGS.imageModel : i.find(m => /^(cx|xevo)\/gpt-/.test(m)) || '';
      if (Object.keys(patch).length) set(patch);
      setStatus({ ok: true, msg: `Terhubung. ${c.length} model teks, ${i.length} model gambar tersedia.` });
    } catch (e) {
      setStatus({ ok: false, msg: (e as Error).message });
    } finally { setBusy(false); }
  };

  const handleSave = async () => {
    setBusy(true); setStatus(null);
    try {
      if (settings.apiKey.trim()) {
        const response = await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apiKey: settings.apiKey }) });
        if (!response.ok) {
          const result = await response.json() as { message?: string };
          throw new Error(result.message || 'API key gagal disimpan.');
        }
        setServerKeyConfigured(true);
        setReplaceKey(false);
      }
      saveSettings(settings, false);
      set({ apiKey: '' });
      setStatus({ ok: true, msg: 'Pengaturan tersimpan. API key dikelola di server.' });
    } catch (error) { setStatus({ ok: false, msg: (error as Error).message }); }
    finally { setBusy(false); }
  };

  const handleClear = () => {
    clearSavedSettings();
    onChange({ ...DEFAULT_SETTINGS });
    setChatModels([]); setImageModels([]);
    setStatus({ ok: true, msg: 'Pengaturan dan API key dihapus dari browser ini.' });
  };

  return (
    <div className="mb-6 rounded-xl border border-slate-600 bg-slate-900/60">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 text-left">
        <span className="min-w-0 font-semibold text-slate-200 flex flex-wrap items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-cyan-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" /></svg>
          <span>Pengaturan 9Router</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${isReady ? 'bg-emerald-900/60 text-emerald-300' : 'bg-amber-900/60 text-amber-300'}`}>
            {isReady ? 'Siap' : 'Belum lengkap'}
          </span>
        </span>
        <span className="text-slate-400 text-sm">{open ? 'Tutup' : 'Buka'}</span>
      </button>

      {open && (
        <div className="px-4 pb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {serverKeyConfigured && !replaceKey ? <div className="md:col-span-2 text-sm text-emerald-300"><p>API key tersimpan di server dan otomatis dipakai setelah login. Tidak perlu mengisinya lagi, termasuk dari perangkat lain.</p><button type="button" onClick={() => setReplaceKey(true)} className="mt-2 min-h-[44px] text-cyan-300 underline">Ganti API key</button></div> : <div className="md:col-span-2">
            <label htmlFor="nr-key" className="block text-sm font-medium text-slate-300 mb-1">API Key 9Router</label>
            <div className="flex gap-2">
              <input id="nr-key" type={showKey ? 'text' : 'password'} value={settings.apiKey} onChange={e => set({ apiKey: e.target.value })}
                placeholder="Tempel API key 9Router di sini" className={inputCls} autoComplete="off" spellCheck={false} />
              <button onClick={() => setShowKey(!showKey)} className="shrink-0 bg-slate-700 text-slate-300 text-sm px-3 rounded-md hover:bg-slate-600">
                {showKey ? 'Sembunyikan' : 'Lihat'}
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-300">{serverKeyConfigured === null ? 'Memeriksa API key server...' : serverKeyConfigured ? 'Key server tersedia. Kosongkan kolom ini untuk tetap memakainya.' : 'Key server belum diisi. Masukkan API key lalu klik Simpan sebelum memuat model.'}</p>
          </div>}

          <div className="md:col-span-2">
            <label htmlFor="nr-url" className="block text-sm font-medium text-slate-300 mb-1">Endpoint</label>
            <p className="text-sm text-slate-300">Koneksi 9Router dikelola di server. Pilih model untuk membuat cerita dan keyframe.</p>
          </div>

          <ModelField id="nr-text" label="Model teks (cerita & prompt)" value={settings.textModel} options={chatModels}
            onValue={v => set({ textModel: v })} hint="Klik 'Muat model' atau ketik id model" />
          <ModelField id="nr-image" label="Model gambar (keyframe)" value={settings.imageModel} options={imageModels}
            onValue={v => set({ imageModel: v })} hint="Model yang mendukung gambar referensi" />

          <div>
            <label htmlFor="nr-size" className="block text-sm font-medium text-slate-300 mb-1">Ukuran gambar</label>
            <select id="nr-size" value={/^cx\/gpt-/.test(settings.imageModel) ? 'auto' : settings.imageSize} disabled={/^cx\/gpt-/.test(settings.imageModel)} onChange={e => set({ imageSize: e.target.value })} className={inputCls}>
              <option value="auto">Otomatis (ukuran native GPT)</option>
              <option value="1024x1536">1024x1536 (potret)</option>
              <option value="1024x1792">1024x1792 (potret tinggi)</option>
              <option value="1024x1024">1024x1024 (persegi)</option>
              <option value="1536x1024">1536x1024 (lanskap)</option>
              <option value="1792x1024">1792x1024 (lanskap lebar)</option>
            </select>
          </div>
          <div>
            <label htmlFor="nr-conc" className="block text-sm font-medium text-slate-300 mb-1">Gambar dibuat bersamaan</label>
            <input id="nr-conc" type="number" min={1} max={6} value={settings.concurrency}
              onChange={e => set({ concurrency: Math.max(1, Math.min(6, Number(e.target.value) || 1)) })} className={inputCls} />
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-2">
            <button onClick={handleLoadModels} disabled={busy}
              className="bg-cyan-600 text-slate-900 font-semibold text-sm py-2 px-4 rounded-md hover:bg-cyan-500 disabled:opacity-50">
              {busy ? 'Menghubungkan...' : 'Tes koneksi & muat model'}
            </button>
            <button onClick={handleSave} disabled={busy} className="bg-slate-100 text-slate-950 font-semibold text-sm py-2 px-4 rounded-md hover:bg-white disabled:opacity-50">Simpan</button>
            <button onClick={handleClear} className="bg-slate-700 text-slate-300 font-semibold text-sm py-2 px-4 rounded-md hover:bg-red-700 hover:text-white">Hapus dari browser</button>
          </div>
          {status && (
            <p className={`md:col-span-2 text-sm ${status.ok ? 'text-emerald-300' : 'text-red-300'}`}>{status.msg}</p>
          )}
          <p className="md:col-span-2 text-xs text-slate-500">
            API key tersimpan terenkripsi di server. Permintaan cerita dan gambar diteruskan melalui Worker ke 9Router.
          </p>
        </div>
      )}
    </div>
  );
};

export default SettingsPanel;
