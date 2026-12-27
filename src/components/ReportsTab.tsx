import React, { useRef, useState } from 'react';
import { Download, ExternalLink, FileUp, Globe2, Printer, Satellite } from 'lucide-react';
import {
  ASSET_TYPES,
  AssetRecord,
  DronePhotoRecord,
  FarmBlockRecord,
  FarmRecord,
  LngLat,
  PipelineRecord,
} from '../types/models';
import { Translations } from '../i18n/translations';
import { db } from '../db/database';
import { exportFarmToGeoJson, exportFarmToKml, parseGeoJsonImport } from '../utils/gisExchange';
import { triggerFileDownload } from '../utils/backup';
import {
  computeCentroid,
  formatLength,
  sqMetersToCents,
  sqMetersToHectares,
} from '../utils/geodesy';
import { buildSatelliteInspectorLinks } from '../utils/satelliteLinks';

interface ReportsTabProps {
  t: Translations;
  activeFarm: FarmRecord | null;
  blocks: FarmBlockRecord[];
  assets: AssetRecord[];
  pipelines: PipelineRecord[];
  photos: DronePhotoRecord[];
  onOpenEarthImport: () => void;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  t,
  activeFarm,
  blocks,
  assets,
  pipelines,
  photos,
  onOpenEarthImport,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const totalPipeMeters = pipelines.reduce((sum, p) => sum + p.lengthMeters, 0);
  const totalBlockAcres = blocks.reduce((sum, b) => sum + b.areaAcres, 0);

  const handleExportGeoJson = () => {
    if (!activeFarm) return;
    const fc = exportFarmToGeoJson(activeFarm, assets, pipelines, photos, blocks);
    const slug = activeFarm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    triggerFileDownload(
      `${slug || 'nsn-farm'}.geojson`,
      JSON.stringify(fc, null, 2),
      'application/geo+json'
    );
  };

  const handleExportKml = () => {
    if (!activeFarm) return;
    const kml = exportFarmToKml(activeFarm, assets, pipelines, photos, blocks);
    const slug = activeFarm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    triggerFileDownload(
      `${slug || 'nsn-farm'}.kml`,
      kml,
      'application/vnd.google-earth.kml+xml'
    );
  };

  const handleImportGeoJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeFarm) return;
    try {
      const text = await file.text();
      const result = parseGeoJsonImport(text, activeFarm.id);
      await db.transaction('rw', [db.farms, db.blocks, db.assets, db.pipelines], async () => {
        if (result.blocks.length > 0) await db.blocks.bulkPut(result.blocks);
        if (result.assets.length > 0) await db.assets.bulkPut(result.assets);
        if (result.pipelines.length > 0) await db.pipelines.bulkPut(result.pipelines);
        if (result.boundary) {
          await db.farms.update(activeFarm.id, {
            boundary: result.boundary.coordinates,
            areaSqMeters: result.boundary.areaSqMeters,
            areaAcres: result.boundary.areaAcres,
            updatedAt: new Date().toISOString(),
            revision: activeFarm.revision + 1,
          });
        }
      });
      setImportMsg({
        ok: true,
        text: `${t.reports.importSuccess} (+${result.blocks.length} blocks, +${result.assets.length} assets, +${result.pipelines.length} pipelines${
          result.boundary ? ', boundary updated' : ''
        }).`,
      });
    } catch (err) {
      setImportMsg({
        ok: false,
        text: `${t.reports.importError} (${err instanceof Error ? err.message : 'Parse error'})`,
      });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const allCoords: LngLat[] = [
    ...(activeFarm?.boundary ?? []),
    ...blocks.flatMap((b) => b.coordinates),
  ];
  const center = computeCentroid(allCoords);
  const satLinks = center ? buildSatelliteInspectorLinks(center[1], center[0]) : [];

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-bold text-nsn-navy">{t.reports.title}</h2>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-nsn-navy"
        >
          <Printer className="w-4 h-4" />
          <span>{t.reports.printReport}</span>
        </button>
      </div>

      {/* GIS Export & Import Actions */}
      <section className="no-print bg-white rounded-2xl p-4 border border-nsn-gold/40 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-nsn-navy">{t.reports.gisExchange}</h3>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={!activeFarm}
            onClick={onOpenEarthImport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 shadow"
          >
            <Globe2 className="w-4 h-4" />
            <span>{t.reports.importKmlKmz}</span>
          </button>

          <button
            type="button"
            disabled={!activeFarm}
            onClick={handleExportKml}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-nsn-crimson text-white text-xs font-bold disabled:opacity-40"
          >
            <Download className="w-4 h-4 text-nsn-goldSoft" />
            <span>{t.reports.exportKml}</span>
          </button>

          <button
            type="button"
            disabled={!activeFarm}
            onClick={handleExportGeoJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-bold disabled:opacity-40"
          >
            <Download className="w-4 h-4 text-nsn-gold" />
            <span>{t.reports.exportGeoJson}</span>
          </button>

          <button
            type="button"
            disabled={!activeFarm}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-nsn-gold bg-amber-50 text-nsn-navy text-xs font-bold disabled:opacity-40"
          >
            <FileUp className="w-4 h-4 text-amber-700" />
            <span>{t.reports.importGeoJson}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".geojson,.json,application/geo+json,application/json"
            onChange={(e) => void handleImportGeoJson(e)}
            className="hidden"
          />
        </div>

        {importMsg && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
              importMsg.ok
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-red-50 text-red-900 border border-red-200'
            }`}
          >
            {importMsg.text}
          </div>
        )}
      </section>

      {/* Open-Source Satellite Portals for Marked Coordinates */}
      {satLinks.length > 0 && (
        <section className="no-print bg-nsn-navy text-white rounded-2xl p-4 border border-nsn-gold/50 space-y-2.5">
          <h3 className="font-serif text-sm font-bold text-nsn-gold flex items-center gap-1.5">
            <Satellite className="w-4 h-4" />
            Open-Source Satellite &amp; NDVI Imagery for Active Estate
          </h3>
          <div className="grid sm:grid-cols-2 gap-2">
            {satLinks.map((portal) => (
              <a
                key={portal.id}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between gap-2 rounded-xl bg-nsn-navyLight hover:bg-white/10 border border-nsn-gold/30 p-3 transition"
              >
                <div>
                  <div className="text-xs font-bold text-nsn-goldSoft">{portal.name}</div>
                  <div className="text-[10px] text-emerald-300 font-semibold">{portal.badge}</div>
                </div>
                <ExternalLink className="w-4 h-4 text-nsn-gold shrink-0" />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Printable Estate Survey Report */}
      {activeFarm && (
        <section className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-nsn-gold/40">
            <img
              src="./nsn-crest.png"
              alt="NSN Crest"
              className="w-12 h-12 rounded-lg border border-nsn-gold bg-nsn-navy"
            />
            <div>
              <h3 className="font-serif text-base font-bold text-nsn-navy">{activeFarm.name}</h3>
              <p className="text-xs text-slate-500">
                {t.reports.summary} • CRS: {activeFarm.crs} • Generated{' '}
                {new Date().toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-nsn-ivory rounded-xl p-3 border border-nsn-gold/30">
              <div className="text-[11px] text-slate-500">Outer / Block Area</div>
              <div className="text-lg font-bold text-nsn-navy">
                {(activeFarm.areaAcres > 0 ? activeFarm.areaAcres : totalBlockAcres).toFixed(2)} ac
              </div>
              <div className="text-[11px] text-slate-500">
                {sqMetersToCents(activeFarm.areaSqMeters).toFixed(0)} cents • {blocks.length} blocks
              </div>
            </div>
            <div className="bg-nsn-ivory rounded-xl p-3 border border-nsn-gold/30">
              <div className="text-[11px] text-slate-500">Pipeline Length</div>
              <div className="text-lg font-bold text-nsn-navy">{formatLength(totalPipeMeters)}</div>
              <div className="text-[11px] text-slate-500">{pipelines.length} routes</div>
            </div>
            <div className="bg-nsn-ivory rounded-xl p-3 border border-nsn-gold/30">
              <div className="text-[11px] text-slate-500">Infrastructure</div>
              <div className="text-lg font-bold text-nsn-navy">{assets.length}</div>
              <div className="text-[11px] text-slate-500">mapped points</div>
            </div>
            <div className="bg-nsn-ivory rounded-xl p-3 border border-nsn-gold/30">
              <div className="text-[11px] text-slate-500">Drone Photos</div>
              <div className="text-lg font-bold text-nsn-navy">{photos.length}</div>
              <div className="text-[11px] text-slate-500">
                {photos.filter((p) => p.gpsSource !== 'none').length} GPS pinned
              </div>
            </div>
          </div>

          {/* Farm Blocks Breakdown */}
          {blocks.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Farm Block Acreage Breakdown
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-2">Block Name</th>
                      <th className="py-2 px-2 text-right">Acres</th>
                      <th className="py-2 px-2 text-right">Cents</th>
                      <th className="py-2 pl-2 text-right">Hectares</th>
                    </tr>
                  </thead>
                  <tbody>
                    {blocks.map((blk) => (
                      <tr key={blk.id} className="border-b border-slate-100">
                        <td className="py-2 pr-2 font-semibold text-nsn-navy">{blk.name}</td>
                        <td className="py-2 px-2 text-right font-mono">{blk.areaAcres.toFixed(2)}</td>
                        <td className="py-2 px-2 text-right font-mono">
                          {sqMetersToCents(blk.areaSqMeters).toFixed(0)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono">
                          {sqMetersToHectares(blk.areaSqMeters).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Infrastructure Breakdown
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ASSET_TYPES.map((typeKey) => {
                const count = assets.filter((a) => a.assetType === typeKey).length;
                if (count === 0) return null;
                return (
                  <div
                    key={typeKey}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 text-xs"
                  >
                    <span className="text-slate-700">{t.assets.types[typeKey]}</span>
                    <span className="font-bold text-nsn-navy">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
