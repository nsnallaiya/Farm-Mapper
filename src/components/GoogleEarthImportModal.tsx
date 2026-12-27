import React, { useRef, useState } from 'react';
import { CheckCircle2, FileUp, GitBranch, Globe2, MapPin, Pentagon, X } from 'lucide-react';
import {
  ASSET_TYPES,
  AssetRecord,
  AssetType,
  BLOCK_COLORS,
  FarmBlockRecord,
  FarmRecord,
  PIPE_MATERIALS,
  PipeMaterial,
  PipelineRecord,
} from '../types/models';
import { Translations } from '../i18n/translations';
import { db } from '../db/database';
import { KmlImportPreview, parseKmlOrKmzFile } from '../utils/kmlImport';
import {
  createUuid,
  findContainingBlock,
  formatLength,
  sqMetersToCents,
} from '../utils/geodesy';

interface GoogleEarthImportModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
  activeFarm: FarmRecord | null;
  existingBlocksCount: number;
  onImportComplete: (summary: string) => void;
}

export const GoogleEarthImportModal: React.FC<GoogleEarthImportModalProps> = ({
  open,
  onClose,
  t,
  activeFarm,
  existingBlocksCount,
  onImportComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<KmlImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [importAsBlocks, setImportAsBlocks] = useState(true);
  const [setOuterBoundary, setSetOuterBoundary] = useState(false);

  // Per-pipeline editable overrides (material + diameter)
  const [pipeMaterials, setPipeMaterials] = useState<PipeMaterial[]>([]);
  const [pipeDiameters, setPipeDiameters] = useState<number[]>([]);
  // Per-point editable asset types
  const [pointTypes, setPointTypes] = useState<AssetType[]>([]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const parsed = await parseKmlOrKmzFile(file);
      setPreview(parsed);
      setPipeMaterials(parsed.pipelines.map((p) => p.inferredMaterial));
      setPipeDiameters(parsed.pipelines.map((p) => p.inferredDiameterMm));
      setPointTypes(parsed.points.map((pt) => pt.inferredAssetType));
      setImportAsBlocks(true);
      setSetOuterBoundary(!activeFarm || activeFarm.boundary.length < 3);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : 'Unable to parse KML/KMZ file.');
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCommitImport = async () => {
    if (!activeFarm || !preview) return;
    const now = new Date().toISOString();

    const newBlocks: FarmBlockRecord[] = [];
    if (importAsBlocks) {
      preview.polygons.forEach((poly, idx) => {
        newBlocks.push({
          id: createUuid(),
          farmId: activeFarm.id,
          name: poly.name,
          color: BLOCK_COLORS[(existingBlocksCount + idx) % BLOCK_COLORS.length],
          coordinates: poly.coordinates,
          areaSqMeters: poly.areaSqMeters,
          areaAcres: poly.areaAcres,
          source: 'google_earth_kml',
          notes: poly.description || `Imported from ${preview.sourceFilename}`,
          createdAt: now,
          updatedAt: now,
          revision: 1,
          syncStatus: 'local-only',
        });
      });
    }

    const newPipelines: PipelineRecord[] = preview.pipelines.map((pipe, idx) => ({
      id: createUuid(),
      farmId: activeFarm.id,
      name: pipe.name,
      material: pipeMaterials[idx] ?? pipe.inferredMaterial,
      diameterMm: Number(pipeDiameters[idx]) || pipe.inferredDiameterMm,
      coordinates: pipe.coordinates,
      lengthMeters: pipe.lengthMeters,
      source: 'google_earth_kml',
      notes: pipe.description || `Imported from ${preview.sourceFilename}`,
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    }));

    const existingBlocks = await db.blocks.where('farmId').equals(activeFarm.id).toArray();
    const combinedBlocks = [...existingBlocks, ...newBlocks];

    const newAssets: AssetRecord[] = preview.points.map((pt, idx) => {
      const matchedBlock = findContainingBlock(pt.latitude, pt.longitude, combinedBlocks);
      return {
        id: createUuid(),
        farmId: activeFarm.id,
        blockId: matchedBlock?.id,
        name: pt.name,
        assetType: pointTypes[idx] ?? pt.inferredAssetType,
        latitude: pt.latitude,
        longitude: pt.longitude,
        zoneGroup: matchedBlock?.name,
        notes: pt.description || `Imported from ${preview.sourceFilename}`,
        photoIds: [],
        createdAt: now,
        updatedAt: now,
        revision: 1,
        syncStatus: 'local-only',
      };
    });

    await db.transaction('rw', [db.farms, db.blocks, db.pipelines, db.assets], async () => {
      if (newBlocks.length > 0) await db.blocks.bulkPut(newBlocks);
      if (newPipelines.length > 0) await db.pipelines.bulkPut(newPipelines);
      if (newAssets.length > 0) await db.assets.bulkPut(newAssets);

      if (setOuterBoundary && preview.polygons.length > 0) {
        const largest = [...preview.polygons].sort((a, b) => b.areaSqMeters - a.areaSqMeters)[0];
        await db.farms.update(activeFarm.id, {
          boundary: largest.coordinates,
          areaSqMeters: largest.areaSqMeters,
          areaAcres: largest.areaAcres,
          updatedAt: now,
          revision: activeFarm.revision + 1,
        });
      }
    });

    const totalAcres = newBlocks.reduce((sum, b) => sum + b.areaAcres, 0);
    const totalPipeM = newPipelines.reduce((sum, p) => sum + p.lengthMeters, 0);
    const parts: string[] = [];
    if (newBlocks.length > 0) {
      parts.push(`${newBlocks.length} block(s) (${totalAcres.toFixed(2)} ac)`);
    }
    if (newPipelines.length > 0) {
      parts.push(`${newPipelines.length} pipeline(s) (${formatLength(totalPipeM)})`);
    }
    if (newAssets.length > 0) {
      parts.push(`${newAssets.length} marker(s)`);
    }
    if (setOuterBoundary && preview.polygons.length > 0 && newBlocks.length === 0) {
      parts.push('farm outer boundary updated');
    }

    setPreview(null);
    onImportComplete(`Imported from Google Earth: ${parts.join(', ')}.`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl border-2 border-nsn-gold shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-nsn-navy text-white px-4 py-3.5 border-b border-nsn-gold/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Globe2 className="w-5 h-5 text-nsn-gold shrink-0" />
            <div>
              <h3 className="font-serif text-base font-bold text-nsn-gold leading-tight">
                {t.earthImport.title}
              </h3>
              <p className="text-[11px] text-slate-300">
                {activeFarm ? `Target Farm: ${activeFarm.name}` : t.earthImport.noActiveFarm}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">{t.earthImport.subtitle}</p>

          {/* How-to guide */}
          <div className="rounded-xl bg-nsn-ivory border border-nsn-gold/40 p-3 text-xs text-slate-700 space-y-1">
            <div className="font-bold text-nsn-navy">{t.earthImport.howToTitle}</div>
            <ol className="list-decimal pl-4 space-y-0.5 text-[11px]">
              <li>
                In <strong>Google Earth</strong> (Web, Desktop Pro, or iOS), use{' '}
                <strong>Add Polygon</strong> for each farm block and <strong>Add Path</strong> for
                pipelines (e.g., name it <em>&quot;Mainline 90mm PVC&quot;</em>).
              </li>
              <li>
                Export your project/folder as <strong>.kml</strong> or <strong>.kmz</strong>.
              </li>
              <li>
                Upload it below — areas (Acres &amp; Cents) and pipe lengths calculate instantly,
                then mark Gate Valves &amp; Wells on the map or via GPS.
              </li>
            </ol>
          </div>

          {/* File Picker */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!activeFarm || loading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-bold shadow disabled:opacity-40"
            >
              <FileUp className="w-4 h-4 text-nsn-gold" />
              <span>{loading ? 'Reading Google Earth file...' : t.earthImport.chooseFile}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".kml,.kmz,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-900 px-3.5 py-2.5 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Parsed Preview */}
          {preview && (
            <div className="space-y-4 pt-2 border-t border-slate-200">
              {/* Polygons / Farm Blocks */}
              {preview.polygons.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-nsn-navy flex items-center gap-1.5">
                      <Pentagon className="w-4 h-4 text-emerald-700" />
                      {t.earthImport.polygonsFound} ({preview.polygons.length})
                    </h4>
                    <span className="text-xs font-bold text-emerald-800">
                      Total:{' '}
                      {preview.polygons.reduce((s, p) => s + p.areaAcres, 0).toFixed(2)} ac
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {preview.polygons.map((poly, idx) => (
                      <div
                        key={`poly-${idx}`}
                        className="flex items-center justify-between gap-2 bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                BLOCK_COLORS[(existingBlocksCount + idx) % BLOCK_COLORS.length],
                            }}
                          />
                          <span className="font-semibold text-nsn-navy truncate">{poly.name}</span>
                        </div>
                        <span className="font-mono text-[11px] text-emerald-900 shrink-0 font-bold">
                          {poly.areaAcres.toFixed(2)} ac ({sqMetersToCents(poly.areaSqMeters).toFixed(0)} c)
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-1 text-xs text-slate-700">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={importAsBlocks}
                        onChange={(e) => setImportAsBlocks(e.target.checked)}
                      />
                      <span>{t.earthImport.importAsBlocks}</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={setOuterBoundary}
                        onChange={(e) => setSetOuterBoundary(e.target.checked)}
                      />
                      <span>{t.earthImport.alsoSetOuterBoundary}</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Pipelines / Paths */}
              {preview.pipelines.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-nsn-navy flex items-center gap-1.5">
                      <GitBranch className="w-4 h-4 text-sky-700" />
                      {t.earthImport.pipelinesFound} ({preview.pipelines.length})
                    </h4>
                    <span className="text-xs font-bold text-sky-900">
                      {formatLength(preview.pipelines.reduce((s, p) => s + p.lengthMeters, 0))}
                    </span>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {preview.pipelines.map((pipe, idx) => (
                      <div
                        key={`pipe-${idx}`}
                        className="bg-sky-50/70 border border-sky-200 rounded-lg p-2.5 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-nsn-navy truncate">{pipe.name}</span>
                          <span className="font-mono text-[11px] font-bold text-sky-900 shrink-0">
                            {formatLength(pipe.lengthMeters)} ({Math.round(pipe.lengthMeters * 3.28084)} ft)
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={pipeMaterials[idx] ?? pipe.inferredMaterial}
                            onChange={(e) =>
                              setPipeMaterials((prev) =>
                                prev.map((v, i) => (i === idx ? (e.target.value as PipeMaterial) : v))
                              )
                            }
                            className="rounded-lg border border-slate-300 px-2 py-1 bg-white text-xs"
                          >
                            {PIPE_MATERIALS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={10}
                              max={600}
                              value={pipeDiameters[idx] ?? pipe.inferredDiameterMm}
                              onChange={(e) =>
                                setPipeDiameters((prev) =>
                                  prev.map((v, i) => (i === idx ? Number(e.target.value) : v))
                                )
                              }
                              className="w-full rounded-lg border border-slate-300 px-2 py-1 bg-white text-xs font-mono"
                            />
                            <span className="text-[11px] text-slate-500">mm</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Point Markers / Assets */}
              {preview.points.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-nsn-navy flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-amber-700" />
                    {t.earthImport.pointsFound} ({preview.points.length})
                  </h4>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {preview.points.map((pt, idx) => (
                      <div
                        key={`pt-${idx}`}
                        className="flex items-center justify-between gap-2 bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-2 text-xs"
                      >
                        <span className="font-semibold text-nsn-navy truncate">{pt.name}</span>
                        <select
                          value={pointTypes[idx] ?? pt.inferredAssetType}
                          onChange={(e) =>
                            setPointTypes((prev) =>
                              prev.map((v, i) => (i === idx ? (e.target.value as AssetType) : v))
                            )
                          }
                          className="rounded-lg border border-slate-300 px-2 py-1 bg-white text-xs shrink-0"
                        >
                          {ASSET_TYPES.map((typeKey) => (
                            <option key={typeKey} value={typeKey}>
                              {t.assets.types[typeKey]}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  {t.earthImport.close}
                </button>
                <button
                  type="button"
                  disabled={
                    preview.polygons.length === 0 &&
                    preview.pipelines.length === 0 &&
                    preview.points.length === 0
                  }
                  onClick={() => void handleCommitImport()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold shadow disabled:opacity-40"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t.earthImport.importNow}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
