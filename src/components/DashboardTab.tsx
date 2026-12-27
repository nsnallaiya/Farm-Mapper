import React from 'react';
import {
  AlertTriangle,
  Compass,
  Droplets,
  GitBranch,
  Globe2,
  Map as MapIcon,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import {
  AssetRecord,
  DronePhotoRecord,
  FarmBlockRecord,
  FarmRecord,
  MapDrawMode,
  PipelineRecord,
  TabKey,
} from '../types/models';
import { Translations } from '../i18n/translations';
import { formatLength, sqMetersToCents } from '../utils/geodesy';

interface DashboardTabProps {
  t: Translations;
  farms: FarmRecord[];
  allBlocks: FarmBlockRecord[];
  allAssets: AssetRecord[];
  allPipelines: PipelineRecord[];
  allPhotos: DronePhotoRecord[];
  onNavigate: (tab: TabKey, drawMode?: MapDrawMode) => void;
  onOpenEarthImport: () => void;
  onLoadSample: () => Promise<void>;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  t,
  farms,
  allBlocks,
  allAssets,
  allPipelines,
  allPhotos,
  onNavigate,
  onOpenEarthImport,
  onLoadSample,
}) => {
  const totalBlockAcres = allBlocks.reduce((sum, b) => sum + b.areaAcres, 0);
  const totalBlockSqM = allBlocks.reduce((sum, b) => sum + b.areaSqMeters, 0);
  const totalFarmAcres = farms.reduce((sum, f) => sum + f.areaAcres, 0);
  const totalFarmSqM = farms.reduce((sum, f) => sum + f.areaSqMeters, 0);
  const displayAcres = totalFarmAcres > 0 ? totalFarmAcres : totalBlockAcres;
  const displaySqM = totalFarmSqM > 0 ? totalFarmSqM : totalBlockSqM;
  const totalPipeMeters = allPipelines.reduce((sum, p) => sum + p.lengthMeters, 0);

  return (
    <div className="space-y-4 pb-6">
      {/* NSN Heritage Crest Hero Banner */}
      <section className="rounded-2xl overflow-hidden bg-nsn-navy text-white border border-nsn-gold/50 shadow-lg">
        <div className="relative">
          <img
            src="./nsn-crest-banner.png"
            alt="NSN Estate Coat of Arms"
            className="w-full h-44 sm:h-56 object-contain bg-[#061326] p-2"
          />
          <div className="bg-gradient-to-r from-nsn-navy via-nsn-navyLight to-nsn-navy px-4 py-3 border-t border-nsn-gold/30 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-bold text-nsn-gold tracking-wide">
                {t.dashboard.estateOverview}
              </h2>
              <p className="text-xs text-slate-300">
                Google Earth KML/KMZ • Open-Source Satellite • iPhone GPS PWA
              </p>
            </div>
            {farms.length === 0 && (
              <button
                type="button"
                onClick={() => void onLoadSample()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-nsn-gold text-nsn-navy text-xs font-bold shadow hover:bg-nsn-goldSoft transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t.dashboard.loadSample}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* KPI Metrics Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <div className="bg-white rounded-xl p-3 border border-nsn-gold/30 shadow-sm">
          <div className="text-[11px] text-slate-500 font-medium">{t.dashboard.registeredFarms}</div>
          <div className="mt-1 text-2xl font-bold text-nsn-navy">{farms.length}</div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-nsn-gold/30 shadow-sm">
          <div className="text-[11px] text-slate-500 font-medium">{t.dashboard.farmBlocks}</div>
          <div className="mt-1 text-2xl font-bold text-emerald-800">{allBlocks.length}</div>
          <div className="text-[11px] text-slate-500">{totalBlockAcres.toFixed(2)} ac</div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-nsn-gold/30 shadow-sm">
          <div className="text-[11px] text-slate-500 font-medium">{t.dashboard.mappedAcreage}</div>
          <div className="mt-1 text-2xl font-bold text-nsn-navy">{displayAcres.toFixed(2)}</div>
          <div className="text-[11px] text-slate-500">{sqMetersToCents(displaySqM).toFixed(0)} cents</div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-nsn-gold/30 shadow-sm">
          <div className="text-[11px] text-slate-500 font-medium">{t.dashboard.infrastructureCount}</div>
          <div className="mt-1 text-2xl font-bold text-nsn-navy">{allAssets.length}</div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-nsn-gold/30 shadow-sm">
          <div className="text-[11px] text-slate-500 font-medium">{t.dashboard.pipelineLength}</div>
          <div className="mt-1 text-2xl font-bold text-nsn-navy">{allPipelines.length}</div>
          <div className="text-[11px] text-slate-500">{formatLength(totalPipeMeters)}</div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-nsn-gold/30 shadow-sm">
          <div className="text-[11px] text-slate-500 font-medium">{t.dashboard.dronePhotos}</div>
          <div className="mt-1 text-2xl font-bold text-nsn-navy">{allPhotos.length}</div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
        <h3 className="font-serif text-sm font-bold text-nsn-navy uppercase tracking-wider mb-3">
          {t.dashboard.quickActions}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onOpenEarthImport}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-700 text-white font-semibold text-sm hover:bg-emerald-800 transition min-h-[52px] shadow-sm"
          >
            <Globe2 className="w-5 h-5 text-emerald-100 shrink-0" />
            <span className="text-left leading-tight">{t.dashboard.importGoogleEarth}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('map', 'place_asset')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-nsn-navy text-nsn-goldSoft font-semibold text-sm hover:bg-nsn-navyLight transition min-h-[52px]"
          >
            <Droplets className="w-5 h-5 text-nsn-gold shrink-0" />
            <span className="text-left leading-tight">{t.dashboard.addAsset}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('map', 'view')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 border border-nsn-gold/50 text-nsn-navy font-semibold text-sm hover:bg-amber-100/70 transition min-h-[52px]"
          >
            <MapIcon className="w-5 h-5 text-amber-700 shrink-0" />
            <span className="text-left leading-tight">{t.dashboard.openMap}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('farms')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-nsn-crimson text-white font-semibold text-sm hover:opacity-95 transition min-h-[52px]"
          >
            <Compass className="w-5 h-5 text-nsn-goldSoft shrink-0" />
            <span className="text-left leading-tight">{t.dashboard.startGpsWalk}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('map', 'draw_pipeline')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-nsn-navy font-semibold text-sm hover:bg-slate-100 transition min-h-[52px]"
          >
            <GitBranch className="w-5 h-5 text-sky-700 shrink-0" />
            <span className="text-left leading-tight">{t.dashboard.drawPipeline}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('farms')}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-nsn-navy font-semibold text-sm hover:bg-slate-100 transition min-h-[52px]"
          >
            <PlusCircle className="w-5 h-5 text-nsn-navy shrink-0" />
            <span className="text-left leading-tight">{t.dashboard.newFarm}</span>
          </button>
        </div>
      </section>

      {/* Hybrid Workflow Advisory */}
      <section className="rounded-xl bg-amber-50 border border-amber-300/80 p-3.5 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wide text-amber-900">
            {t.dashboard.fieldAdvisoryTitle}
          </h4>
          <p className="text-xs text-amber-900/90 mt-1 leading-relaxed">
            {t.dashboard.fieldAdvisoryBody}
          </p>
        </div>
      </section>
    </div>
  );
};
