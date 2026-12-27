import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Globe2,
  MapPin,
  Pause,
  Pentagon,
  Play,
  Plus,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { FarmBlockRecord, FarmRecord, GpsFix, LngLat } from '../types/models';
import { Translations } from '../i18n/translations';
import { db, deleteFarmCascade, updateSettings } from '../db/database';
import {
  computeCentroid,
  createUuid,
  distanceMeters,
  formatCoord,
  getUtmZoneLabel,
  polygonAreaSqMeters,
  sqMetersToAcres,
  sqMetersToCents,
  sqMetersToHectares,
} from '../utils/geodesy';
import { SimulatedWalkAdapter, WakeLockManager } from '../services/positioning';

interface FarmsTabProps {
  t: Translations;
  farms: FarmRecord[];
  activeFarm: FarmRecord | null;
  blocks: FarmBlockRecord[];
  gpsFix: GpsFix | null;
  onSelectFarm: (farmId: string) => void;
  onStartLiveGps: () => void;
  onOpenEarthImport: () => void;
}

export const FarmsTab: React.FC<FarmsTabProps> = ({
  t,
  farms,
  activeFarm,
  blocks,
  gpsFix,
  onSelectFarm,
  onStartLiveGps,
  onOpenEarthImport,
}) => {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [draftPoints, setDraftPoints] = useState<LngLat[]>([]);
  const [walkState, setWalkState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [autoCapture, setAutoCapture] = useState(true);
  const [minStepMeters, setMinStepMeters] = useState(5);
  const [simulating, setSimulating] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const wakeLockRef = useRef<WakeLockManager>(new WakeLockManager());
  const simAdapterRef = useRef<SimulatedWalkAdapter | null>(null);

  useEffect(() => {
    if (walkState !== 'recording' || !autoCapture || !gpsFix || simulating) return;
    const nextPt: LngLat = [gpsFix.longitude, gpsFix.latitude];
    setDraftPoints((prev) => {
      if (prev.length === 0) return [nextPt];
      const last = prev[prev.length - 1];
      if (distanceMeters(last, nextPt) >= minStepMeters) {
        return [...prev, nextPt];
      }
      return prev;
    });
  }, [gpsFix, walkState, autoCapture, minStepMeters, simulating]);

  useEffect(() => {
    return () => {
      simAdapterRef.current?.stop();
      void wakeLockRef.current.release();
    };
  }, []);

  const handleCreateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const farm: FarmRecord = {
      id: createUuid(),
      name: trimmed,
      notes: notes.trim(),
      crs: 'EPSG:4326',
      boundary: [],
      areaAcres: 0,
      areaSqMeters: 0,
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    };
    await db.farms.put(farm);
    await updateSettings({ activeFarmId: farm.id });
    onSelectFarm(farm.id);
    setName('');
    setNotes('');
    setStatusMsg(`Created farm "${farm.name}". You can now upload a Google Earth KML/KMZ or start a GPS walk.`);
  };

  const handleStartWalk = async () => {
    if (!activeFarm) {
      setStatusMsg('Create or select a farm first.');
      return;
    }
    simAdapterRef.current?.stop();
    setSimulating(false);
    onStartLiveGps();
    await wakeLockRef.current.acquire();
    setWalkState('recording');
    setStatusMsg('GPS boundary walk active. Keep screen awake while walking perimeter.');
  };

  const handleSimulateWalk = () => {
    if (!activeFarm) {
      setStatusMsg('Create or select a farm first.');
      return;
    }
    setDraftPoints([]);
    setSimulating(true);
    setWalkState('recording');
    const center = activeFarm.boundary.length > 0 ? computeCentroid(activeFarm.boundary) : null;
    const adapter = new SimulatedWalkAdapter(
      center ? center[1] : 11.2788,
      center ? center[0] : 77.7979
    );
    simAdapterRef.current = adapter;
    adapter.start({
      onFix: (fix) => {
        setDraftPoints((prev) => {
          if (prev.length >= 5) {
            adapter.stop();
            setSimulating(false);
            setWalkState('paused');
            return prev;
          }
          return [...prev, [fix.longitude, fix.latitude]];
        });
      },
      onError: (msg) => setStatusMsg(msg),
    });
  };

  const handleDropManualVertex = () => {
    if (!gpsFix) {
      onStartLiveGps();
      setStatusMsg('Waiting for live GPS fix...');
      return;
    }
    setDraftPoints((prev) => [...prev, [gpsFix.longitude, gpsFix.latitude]]);
  };

  const handleFinishPolygon = async () => {
    if (!activeFarm) return;
    if (draftPoints.length < 3) {
      setStatusMsg(t.farms.minThreePoints);
      return;
    }
    simAdapterRef.current?.stop();
    setSimulating(false);
    await wakeLockRef.current.release();
    const areaSqMeters = polygonAreaSqMeters(draftPoints);
    const areaAcres = sqMetersToAcres(areaSqMeters);
    await db.farms.update(activeFarm.id, {
      boundary: draftPoints,
      areaSqMeters,
      areaAcres,
      updatedAt: new Date().toISOString(),
      revision: activeFarm.revision + 1,
    });
    setWalkState('idle');
    setDraftPoints([]);
    setStatusMsg(
      `Saved boundary (${areaAcres.toFixed(2)} acres / ${sqMetersToCents(areaSqMeters).toFixed(0)} cents).`
    );
  };

  const handleDeleteVertexFromSaved = async (idx: number) => {
    if (!activeFarm) return;
    const next = activeFarm.boundary.filter((_, i) => i !== idx);
    const areaSqMeters = next.length >= 3 ? polygonAreaSqMeters(next) : 0;
    await db.farms.update(activeFarm.id, {
      boundary: next,
      areaSqMeters,
      areaAcres: sqMetersToAcres(areaSqMeters),
      updatedAt: new Date().toISOString(),
      revision: activeFarm.revision + 1,
    });
  };

  const draftSqM = polygonAreaSqMeters(draftPoints);
  const activeCentroid = activeFarm ? computeCentroid(activeFarm.boundary) : null;
  const totalBlockAcres = blocks.reduce((sum, b) => sum + b.areaAcres, 0);
  const totalBlockSqM = blocks.reduce((sum, b) => sum + b.areaSqMeters, 0);

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-bold text-nsn-navy">{t.farms.title}</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenEarthImport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold shadow"
          >
            <Globe2 className="w-4 h-4" />
            <span>{t.farms.importEarthBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowChecklist((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-nsn-gold/60 bg-amber-50 text-xs font-semibold text-nsn-navy"
          >
            <ClipboardCheck className="w-4 h-4 text-amber-700" />
            <span className="hidden sm:inline">{t.farms.fieldChecklist}</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-nsn-navy text-nsn-goldSoft px-3.5 py-2.5 text-xs font-medium border border-nsn-gold/40">
          {statusMsg}
        </div>
      )}

      {showChecklist && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 text-xs text-amber-950 space-y-1.5">
          <div className="font-bold uppercase tracking-wide text-amber-900">
            {t.farms.fieldChecklist}
          </div>
          <ol className="list-decimal pl-4 space-y-1">
            <li>For large blocks &amp; clear bunds, trace polygons &amp; pipelines in Google Earth and import the .kml/.kmz file here.</li>
            <li>For live GPS walks, enable iPhone Location Services and allow Safari access on HTTPS.</li>
            <li>Keep screen awake while walking steadily around the perimeter with clear sky view.</li>
            <li>Review polygon shape and acreage (Acres &amp; Cents), then save a JSON backup.</li>
            <li>For legal boundary demarcation, engage a licensed surveyor with survey-grade RTK.</li>
          </ol>
        </div>
      )}

      {/* Mapped Farm Blocks (Google Earth / Drawn) */}
      <section className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-nsn-navy flex items-center gap-1.5">
              <Pentagon className="w-4 h-4 text-emerald-700" />
              <span>{t.farms.farmBlocksTitle}</span>
            </h3>
            {blocks.length > 0 && (
              <p className="text-xs text-slate-600 mt-0.5">
                {blocks.length} block(s) • Total:{' '}
                <strong className="text-emerald-900">{totalBlockAcres.toFixed(2)} acres</strong> (
                {sqMetersToCents(totalBlockSqM).toFixed(0)} cents /{' '}
                {sqMetersToHectares(totalBlockSqM).toFixed(2)} ha)
              </p>
            )}
          </div>
        </div>

        {blocks.length === 0 ? (
          <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 border border-slate-200">
            {t.farms.noBlocksYet}
          </p>
        ) : (
          <div className="space-y-2">
            {blocks.map((blk) => (
              <div
                key={blk.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3 bg-nsn-ivory/60"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full mt-1 shrink-0 border border-white shadow-sm"
                    style={{ backgroundColor: blk.color }}
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-nsn-navy truncate">{blk.name}</div>
                    <div className="flex flex-wrap gap-1.5 mt-1 text-[11px] font-medium">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold">
                        {blk.areaAcres.toFixed(2)} {t.farms.areaAcres}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                        {sqMetersToCents(blk.areaSqMeters).toFixed(0)} {t.farms.areaCents}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                        {sqMetersToHectares(blk.areaSqMeters).toFixed(2)} ha
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-900">
                        {blk.source === 'google_earth_kml' ? 'Google Earth' : blk.source}
                      </span>
                    </div>
                    {blk.notes && <p className="text-xs text-slate-500 mt-1">{blk.notes}</p>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void db.blocks.delete(blk.id)}
                  className="p-2 rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                  aria-label="Delete block"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Create Farm Form */}
      <form
        onSubmit={(e) => void handleCreateFarm(e)}
        className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3"
      >
        <h3 className="text-sm font-bold text-nsn-navy flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-nsn-crimson" />
          {t.farms.createFarm}
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.farms.farmName}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-nsn-gold"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.farms.notes}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-nsn-gold"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-nsn-navy text-nsn-goldSoft text-sm font-semibold hover:bg-nsn-navyLight transition"
        >
          <Save className="w-4 h-4 text-nsn-gold" />
          <span>{t.farms.saveFarm}</span>
        </button>
      </form>

      {/* Live GPS Boundary Walk Session */}
      <section className="bg-white rounded-2xl p-4 border border-nsn-gold/50 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-nsn-navy flex items-center gap-2">
            <Compass className="w-4 h-4 text-nsn-crimson" />
            <span>{t.farms.gpsBoundaryWalk}</span>
          </h3>
          {activeFarm && (
            <span className="text-xs px-2.5 py-1 rounded-full bg-nsn-navy/10 text-nsn-navy font-semibold">
              {activeFarm.name}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center bg-nsn-ivory rounded-xl p-3 border border-nsn-gold/30">
          <div>
            <div className="text-[11px] text-slate-500">{t.farms.vertices}</div>
            <div className="text-lg font-bold text-nsn-navy">{draftPoints.length}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">{t.farms.areaAcres}</div>
            <div className="text-lg font-bold text-nsn-navy">
              {sqMetersToAcres(draftSqM).toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">{t.farms.areaCents}</div>
            <div className="text-lg font-bold text-nsn-navy">
              {sqMetersToCents(draftSqM).toFixed(0)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
            <input
              type="checkbox"
              checked={autoCapture}
              onChange={(e) => setAutoCapture(e.target.checked)}
              className="rounded border-slate-300"
            />
            Auto-capture every
          </label>
          <select
            value={minStepMeters}
            onChange={(e) => setMinStepMeters(Number(e.target.value))}
            className="rounded-lg border border-slate-300 px-2 py-1 bg-white"
          >
            <option value={3}>3 m</option>
            <option value={5}>5 m</option>
            <option value={10}>10 m</option>
            <option value={15}>15 m</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {walkState === 'idle' ? (
            <button
              type="button"
              onClick={() => void handleStartWalk()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-nsn-crimson text-white text-xs font-bold shadow"
            >
              <Play className="w-4 h-4" />
              <span>{t.farms.startWalk}</span>
            </button>
          ) : walkState === 'recording' ? (
            <button
              type="button"
              onClick={() => {
                simAdapterRef.current?.stop();
                setSimulating(false);
                setWalkState('paused');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold"
            >
              <Pause className="w-4 h-4" />
              <span>{t.farms.pauseWalk}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setWalkState('recording')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold"
            >
              <Play className="w-4 h-4" />
              <span>{t.farms.resumeWalk}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDropManualVertex}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-semibold"
          >
            <MapPin className="w-4 h-4 text-nsn-gold" />
            <span>{t.farms.recordPoint}</span>
          </button>

          <button
            type="button"
            onClick={handleSimulateWalk}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <span>{t.farms.simulateWalk}</span>
          </button>

          {draftPoints.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setDraftPoints((p) => p.slice(0, -1))}
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>{t.farms.undoPoint}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleFinishPolygon()}
                disabled={draftPoints.length < 3}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.farms.finishSavePolygon}</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Registered Farms List */}
      <section className="space-y-2.5">
        {farms.map((farm) => {
          const isActive = activeFarm?.id === farm.id;
          return (
            <div
              key={farm.id}
              className={`rounded-2xl p-4 bg-white border shadow-sm transition ${
                isActive ? 'border-nsn-gold ring-1 ring-nsn-gold/40' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-nsn-navy text-sm">{farm.name}</h4>
                  {farm.notes && <p className="text-xs text-slate-500 mt-0.5">{farm.notes}</p>}
                  <div className="flex flex-wrap gap-2 mt-2 text-xs font-medium text-slate-700">
                    <span className="px-2 py-0.5 rounded bg-nsn-ivory border border-nsn-gold/30">
                      {farm.areaAcres.toFixed(2)} {t.farms.areaAcres}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100">
                      {sqMetersToCents(farm.areaSqMeters).toFixed(0)} {t.farms.areaCents}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100">
                      {sqMetersToHectares(farm.areaSqMeters).toFixed(2)} ha
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100">
                      {farm.boundary.length} {t.farms.vertices}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSelectFarm(farm.id)}
                      className="px-3 py-1.5 rounded-lg bg-nsn-navy text-nsn-goldSoft text-xs font-semibold"
                    >
                      {t.farms.selectFarm}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t.farms.deleteConfirm)) {
                        void deleteFarmCascade(farm.id);
                      }
                    }}
                    className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    aria-label="Delete farm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {isActive && farm.boundary.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                    <span>CRS: {farm.crs}</span>
                    {activeCentroid && (
                      <span>{getUtmZoneLabel(activeCentroid[1], activeCentroid[0])}</span>
                    )}
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {farm.boundary.map((pt, idx) => (
                      <div
                        key={`${farm.id}-v-${idx}`}
                        className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-2.5 py-1.5"
                      >
                        <span className="font-mono text-slate-700">
                          #{idx + 1}: {formatCoord(pt[1])}, {formatCoord(pt[0])}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteVertexFromSaved(idx)}
                          className="text-red-600 hover:underline text-[11px]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
