import React, { useEffect, useRef, useState } from 'react';
import { CloudOff, Database, Download, ShieldAlert, Sparkles, Trash2, Upload } from 'lucide-react';
import { AppSettings, BasemapType, Language } from '../types/models';
import { Translations } from '../i18n/translations';
import { clearAllData, db, restoreFromBackup } from '../db/database';
import { createBackupPayload, triggerFileDownload, validateBackupJson } from '../utils/backup';
import { BASEMAP_CONFIGS, BASEMAP_ORDER } from '../utils/satelliteLinks';

interface SettingsTabProps {
  t: Translations;
  settings: AppSettings;
  onChangeLanguage: (lang: Language) => void;
  onChangeBasemap: (basemap: BasemapType) => void;
  onLoadSample: () => Promise<void>;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  t,
  settings,
  onChangeLanguage,
  onChangeBasemap,
  onLoadSample,
}) => {
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [storageInfo, setStorageInfo] = useState<string>('Checking local storage...');

  useEffect(() => {
    if ('storage' in navigator && typeof navigator.storage.estimate === 'function') {
      navigator.storage
        .estimate()
        .then((est) => {
          const usedMb = ((est.usage ?? 0) / (1024 * 1024)).toFixed(2);
          const quotaMb = ((est.quota ?? 0) / (1024 * 1024)).toFixed(0);
          setStorageInfo(`Estimated IndexedDB usage: ${usedMb} MB of ${quotaMb} MB available.`);
        })
        .catch(() => setStorageInfo('IndexedDB active on this device.'));
    } else {
      setStorageInfo('IndexedDB active on this device.');
    }
  }, []);

  const handleDownloadBackup = async () => {
    const [farms, blocks, assets, pipelines, photos, currentSettings] = await Promise.all([
      db.farms.toArray(),
      db.blocks.toArray(),
      db.assets.toArray(),
      db.pipelines.toArray(),
      db.photos.toArray(),
      db.settings.get('default'),
    ]);
    const payload = createBackupPayload(
      farms,
      blocks,
      assets,
      pipelines,
      photos,
      currentSettings ?? settings
    );
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `nsn-farm-mapper-backup-${stamp}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    setFeedback({
      ok: true,
      text: `Backup downloaded (${farms.length} farms, ${blocks.length} blocks, ${assets.length} assets, ${pipelines.length} pipelines, ${photos.length} photos).`,
    });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validation = validateBackupJson(text);
      if (!validation.valid || !validation.payload) {
        setFeedback({
          ok: false,
          text: `Backup rejected: ${validation.error ?? 'Invalid backup file.'}`,
        });
        return;
      }
      await restoreFromBackup(validation.payload);
      setFeedback({
        ok: true,
        text: `Restored ${validation.payload.data.farms.length} farm(s), ${
          validation.payload.data.blocks?.length ?? 0
        } block(s), and all linked records successfully.`,
      });
    } catch {
      setFeedback({ ok: false, text: 'Unable to read backup file.' });
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4 pb-6">
      <h2 className="font-serif text-lg font-bold text-nsn-navy">{t.settings.title}</h2>

      {feedback && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            feedback.ok
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-red-50 text-red-900 border border-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Language & Basemap */}
      <section className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold text-nsn-navy">{t.settings.language}</span>
          <div className="inline-flex rounded-xl overflow-hidden border border-slate-300">
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-3.5 py-2 text-xs font-bold ${
                settings.language === 'en'
                  ? 'bg-nsn-navy text-nsn-goldSoft'
                  : 'bg-white text-slate-700'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('ta')}
              className={`px-3.5 py-2 text-xs font-bold ${
                settings.language === 'ta'
                  ? 'bg-nsn-navy text-nsn-goldSoft'
                  : 'bg-white text-slate-700'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t border-slate-100">
          <div className="text-sm font-bold text-nsn-navy">{t.settings.basemap}</div>
          <div className="grid sm:grid-cols-2 gap-2">
            {BASEMAP_ORDER.map((key) => {
              const cfg = BASEMAP_CONFIGS[key];
              const active = settings.basemap === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChangeBasemap(key)}
                  className={`text-left p-2.5 rounded-xl border transition ${
                    active
                      ? 'bg-nsn-navy text-white border-nsn-navy'
                      : 'bg-slate-50 text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between gap-1">
                    <span>{cfg.label}</span>
                    {cfg.isOpenSource && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                          active
                            ? 'bg-emerald-500/30 text-emerald-200'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        OPEN
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}
                  >
                    {cfg.licenseNote}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="bg-white rounded-2xl p-4 border border-nsn-gold/40 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-nsn-navy flex items-center gap-2">
          <Database className="w-4 h-4 text-nsn-crimson" />
          {t.settings.backupRestore}
        </h3>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleDownloadBackup()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-bold"
          >
            <Download className="w-4 h-4 text-nsn-gold" />
            <span>{t.settings.downloadBackup}</span>
          </button>

          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-nsn-gold bg-amber-50 text-nsn-navy text-xs font-bold"
          >
            <Upload className="w-4 h-4 text-amber-700" />
            <span>{t.settings.restoreBackup}</span>
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleRestoreFile(e)}
            className="hidden"
          />
        </div>
        <p className="text-[11px] text-slate-500">{storageInfo}</p>
      </section>

      {/* Local Storage Disclosure & Cloud Status */}
      <section className="rounded-xl bg-amber-50 border border-amber-300 p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-amber-950 uppercase">
            {t.settings.storageDisclosureTitle}
          </h4>
          <p className="text-xs text-amber-900 leading-relaxed">
            {t.settings.storageDisclosureBody}
          </p>
        </div>
      </section>

      <section className="rounded-xl bg-slate-100 border border-slate-200 p-4 flex items-start gap-3">
        <CloudOff className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-slate-800 uppercase">
            {t.settings.cloudStatusTitle}
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed">{t.settings.cloudStatusBody}</p>
        </div>
      </section>

      {/* Sample & Reset */}
      <section className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-nsn-navy">{t.settings.sampleDataTitle}</h3>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void onLoadSample()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-nsn-gold text-nsn-navy text-xs font-bold"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.settings.loadSampleBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Clear all local farms, blocks, assets, pipelines, and photos?')) {
                void clearAllData();
                setFeedback({ ok: true, text: 'All local records cleared.' });
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-300 text-red-700 bg-red-50 text-xs font-bold"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.settings.resetAllBtn}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
