import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BasemapType,
  GpsFix,
  Language,
  MapDrawMode,
  TabKey,
  normalizeBasemap,
} from './types/models';
import { TRANSLATIONS } from './i18n/translations';
import { DEFAULT_SETTINGS, db, ensureSettings, updateSettings } from './db/database';
import { seedSampleEstate } from './db/sampleData';
import { BrowserGpsAdapter } from './services/positioning';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { DashboardTab } from './components/DashboardTab';
import { FarmsTab } from './components/FarmsTab';
import { MapTab } from './components/MapTab';
import { AssetsTab } from './components/AssetsTab';
import { PipelinesTab } from './components/PipelinesTab';
import { PhotosTab } from './components/PhotosTab';
import { ReportsTab } from './components/ReportsTab';
import { SettingsTab } from './components/SettingsTab';
import { GoogleEarthImportModal } from './components/GoogleEarthImportModal';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [drawMode, setDrawMode] = useState<MapDrawMode>('view');
  const [earthModalOpen, setEarthModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mapFocusTrigger, setMapFocusTrigger] = useState(0);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [gpsFix, setGpsFix] = useState<GpsFix | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const gpsAdapterRef = useRef<BrowserGpsAdapter>(new BrowserGpsAdapter());

  const rawSettings =
    useLiveQuery(() => db.settings.get('default'), [], DEFAULT_SETTINGS) ?? DEFAULT_SETTINGS;
  const settings = {
    ...rawSettings,
    basemap: normalizeBasemap(rawSettings.basemap),
  };

  const farms = useLiveQuery(() => db.farms.orderBy('updatedAt').reverse().toArray(), [], []) ?? [];
  const allBlocks = useLiveQuery(() => db.blocks.toArray(), [], []) ?? [];
  const allAssets = useLiveQuery(() => db.assets.toArray(), [], []) ?? [];
  const allPipelines = useLiveQuery(() => db.pipelines.toArray(), [], []) ?? [];
  const allPhotos = useLiveQuery(() => db.photos.toArray(), [], []) ?? [];

  useEffect(() => {
    void ensureSettings();
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      gpsAdapterRef.current.stop();
    };
  }, []);

  const activeFarm = farms.find((f) => f.id === settings.activeFarmId) ?? farms[0] ?? null;

  const activeBlocks = activeFarm ? allBlocks.filter((b) => b.farmId === activeFarm.id) : [];
  const activeAssets = activeFarm ? allAssets.filter((a) => a.farmId === activeFarm.id) : [];
  const activePipelines = activeFarm
    ? allPipelines.filter((p) => p.farmId === activeFarm.id)
    : [];
  const activePhotos = activeFarm ? allPhotos.filter((ph) => ph.farmId === activeFarm.id) : [];

  const t = TRANSLATIONS[settings.language];

  const handleStartLiveGps = useCallback(() => {
    setGpsError(null);
    gpsAdapterRef.current.start({
      onFix: (fix) => {
        setGpsError(null);
        setGpsFix(fix);
      },
      onError: (msg) => setGpsError(msg),
    });
  }, []);

  const handleSelectFarm = useCallback((farmId: string) => {
    void updateSettings({ activeFarmId: farmId });
  }, []);

  const handleChangeLanguage = useCallback((language: Language) => {
    void updateSettings({ language });
  }, []);

  const handleChangeBasemap = useCallback((basemap: BasemapType) => {
    void updateSettings({ basemap });
  }, []);

  const handleNavigate = useCallback((tab: TabKey, nextDrawMode?: MapDrawMode) => {
    setActiveTab(tab);
    if (nextDrawMode) setDrawMode(nextDrawMode);
  }, []);

  const handleLoadSample = useCallback(async () => {
    await seedSampleEstate();
    setMapFocusTrigger((n) => n + 1);
  }, []);

  const handleOpenEarthImport = useCallback(() => {
    setEarthModalOpen(true);
  }, []);

  const handleEarthImportComplete = useCallback((summary: string) => {
    setToastMsg(summary);
    setActiveTab('map');
    setDrawMode('view');
    setMapFocusTrigger((n) => n + 1);
    window.setTimeout(() => setToastMsg(null), 6000);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-nsn-ivory text-slate-900">
      <Header
        t={t}
        language={settings.language}
        onToggleLanguage={() => handleChangeLanguage(settings.language === 'en' ? 'ta' : 'en')}
        isOnline={isOnline}
        gpsFix={gpsFix}
        gpsError={gpsError}
        farms={farms}
        activeFarmId={activeFarm?.id ?? null}
        onSelectFarm={handleSelectFarm}
      />

      {toastMsg && (
        <div className="no-print max-w-5xl w-full mx-auto px-3 pt-2">
          <div className="rounded-xl bg-emerald-800 text-white px-4 py-2.5 text-xs font-semibold shadow flex items-center justify-between gap-2">
            <span>{toastMsg}</span>
            <button
              type="button"
              onClick={() => setToastMsg(null)}
              className="text-emerald-200 hover:text-white text-xs font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-5xl mx-auto px-3 pt-3 pb-24">
        {activeTab === 'dashboard' && (
          <DashboardTab
            t={t}
            farms={farms}
            allBlocks={allBlocks}
            allAssets={allAssets}
            allPipelines={allPipelines}
            allPhotos={allPhotos}
            onNavigate={handleNavigate}
            onOpenEarthImport={handleOpenEarthImport}
            onLoadSample={handleLoadSample}
          />
        )}

        {activeTab === 'map' && (
          <MapTab
            t={t}
            activeFarm={activeFarm}
            blocks={activeBlocks}
            assets={activeAssets}
            pipelines={activePipelines}
            photos={activePhotos}
            basemap={settings.basemap}
            onChangeBasemap={handleChangeBasemap}
            gpsFix={gpsFix}
            onStartLiveGps={handleStartLiveGps}
            drawMode={drawMode}
            onChangeDrawMode={setDrawMode}
            onOpenEarthImport={handleOpenEarthImport}
            focusTrigger={mapFocusTrigger}
          />
        )}

        {activeTab === 'farms' && (
          <FarmsTab
            t={t}
            farms={farms}
            activeFarm={activeFarm}
            blocks={activeBlocks}
            gpsFix={gpsFix}
            onSelectFarm={handleSelectFarm}
            onStartLiveGps={handleStartLiveGps}
            onOpenEarthImport={handleOpenEarthImport}
          />
        )}

        {activeTab === 'assets' && (
          <AssetsTab
            t={t}
            activeFarm={activeFarm}
            blocks={activeBlocks}
            assets={activeAssets}
            gpsFix={gpsFix}
            onStartLiveGps={handleStartLiveGps}
          />
        )}

        {activeTab === 'pipelines' && (
          <PipelinesTab
            t={t}
            pipelines={activePipelines}
            onDrawPipelineOnMap={() => handleNavigate('map', 'draw_pipeline')}
            onOpenEarthImport={handleOpenEarthImport}
          />
        )}

        {activeTab === 'photos' && (
          <PhotosTab
            t={t}
            activeFarm={activeFarm}
            photos={activePhotos}
            gpsFix={gpsFix}
            onStartLiveGps={handleStartLiveGps}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsTab
            t={t}
            activeFarm={activeFarm}
            blocks={activeBlocks}
            assets={activeAssets}
            pipelines={activePipelines}
            photos={activePhotos}
            onOpenEarthImport={handleOpenEarthImport}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            t={t}
            settings={settings}
            onChangeLanguage={handleChangeLanguage}
            onChangeBasemap={handleChangeBasemap}
            onLoadSample={handleLoadSample}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} t={t} />

      <GoogleEarthImportModal
        open={earthModalOpen}
        onClose={() => setEarthModalOpen(false)}
        t={t}
        activeFarm={activeFarm}
        existingBlocksCount={activeBlocks.length}
        onImportComplete={handleEarthImportComplete}
      />
    </div>
  );
};
