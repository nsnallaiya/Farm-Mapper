import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Check,
  Crosshair,
  GitBranch,
  Layers,
  MapPin,
  Maximize2,
  Pentagon,
  Undo2,
  X,
} from 'lucide-react';
import {
  ASSET_COLORS,
  ASSET_TYPES,
  AssetRecord,
  AssetType,
  BasemapType,
  DronePhotoRecord,
  FarmRecord,
  GpsFix,
  LngLat,
  MapDrawMode,
  PIPE_MATERIALS,
  PipeMaterial,
  PipelineRecord,
} from '../types/models';
import { Translations } from '../i18n/translations';
import { db } from '../db/database';
import {
  createUuid,
  formatLength,
  polygonAreaSqMeters,
  polylineLengthMeters,
  sqMetersToAcres,
} from '../utils/geodesy';

interface MapTabProps {
  t: Translations;
  activeFarm: FarmRecord | null;
  assets: AssetRecord[];
  pipelines: PipelineRecord[];
  photos: DronePhotoRecord[];
  basemap: BasemapType;
  onChangeBasemap: (basemap: BasemapType) => void;
  gpsFix: GpsFix | null;
  onStartLiveGps: () => void;
  drawMode: MapDrawMode;
  onChangeDrawMode: (mode: MapDrawMode) => void;
}

function makeDivIcon(color: string, label: string): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div class="nsn-marker-pin" style="background:${color}">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

const ASSET_CODES: Record<AssetType, string> = {
  open_well: 'W',
  borewell: 'B',
  pump: 'P',
  gate_valve: 'GV',
  solenoid_valve: 'SV',
  junction: 'J',
  tank: 'T',
  filter: 'F',
  other: '•',
};

export const MapTab: React.FC<MapTabProps> = ({
  t,
  activeFarm,
  assets,
  pipelines,
  photos,
  basemap,
  onChangeBasemap,
  gpsFix,
  onStartLiveGps,
  drawMode,
  onChangeDrawMode,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const gpsGroupRef = useRef<L.LayerGroup | null>(null);
  const draftGroupRef = useRef<L.LayerGroup | null>(null);

  const [draftVertices, setDraftVertices] = useState<LngLat[]>([]);
  const [pendingAssetPoint, setPendingAssetPoint] = useState<LngLat | null>(null);
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const [layersVisible, setLayersVisible] = useState({
    boundary: true,
    assets: true,
    pipelines: true,
    photos: true,
  });

  // Save modal state for drawn pipeline or tapped asset
  const [showSavePipelineModal, setShowSavePipelineModal] = useState(false);
  const [pipeName, setPipeName] = useState('');
  const [pipeMaterial, setPipeMaterial] = useState<PipeMaterial>('PVC');
  const [pipeDiameter, setPipeDiameter] = useState(63);
  const [pipeNotes, setPipeNotes] = useState('');

  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('gate_valve');
  const [assetZone, setAssetZone] = useState('');
  const [assetNotes, setAssetNotes] = useState('');

  const drawModeRef = useRef<MapDrawMode>(drawMode);
  drawModeRef.current = drawMode;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [11.2788, 77.7979],
      zoom: 17,
      zoomControl: true,
    });
    mapRef.current = map;
    overlayGroupRef.current = L.layerGroup().addTo(map);
    gpsGroupRef.current = L.layerGroup().addTo(map);
    draftGroupRef.current = L.layerGroup().addTo(map);

    map.on('click', (ev: L.LeafletMouseEvent) => {
      const pt: LngLat = [Number(ev.latlng.lng.toFixed(7)), Number(ev.latlng.lat.toFixed(7))];
      if (drawModeRef.current === 'draw_pipeline' || drawModeRef.current === 'draw_boundary') {
        setDraftVertices((prev) => [...prev, pt]);
      } else if (drawModeRef.current === 'place_asset') {
        setPendingAssetPoint(pt);
      }
    });

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 250);
    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch basemap tiles cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const tileUrl =
      basemap === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const attribution =
      basemap === 'satellite'
        ? 'Imagery © Esri'
        : '© OpenStreetMap contributors';

    tileLayerRef.current = L.tileLayer(tileUrl, {
      maxZoom: 20,
      attribution,
    }).addTo(map);
  }, [basemap]);

  // Render farm boundary, assets, pipelines, and geotagged photos
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (activeFarm && layersVisible.boundary && activeFarm.boundary.length >= 3) {
      const latLngs = activeFarm.boundary.map(([lng, lat]): [number, number] => [lat, lng]);
      L.polygon(latLngs, {
        color: '#D4AF37',
        weight: 3,
        fillColor: '#D4AF37',
        fillOpacity: 0.16,
      })
        .bindPopup(
          `<strong>${activeFarm.name}</strong><br/>Area: ${activeFarm.areaAcres.toFixed(2)} acres`
        )
        .addTo(group);
    }

    if (layersVisible.pipelines) {
      for (const pipe of pipelines) {
        if (pipe.coordinates.length < 2) continue;
        const latLngs = pipe.coordinates.map(([lng, lat]): [number, number] => [lat, lng]);
        L.polyline(latLngs, {
          color: '#38BDF8',
          weight: 4,
          opacity: 0.92,
        })
          .bindPopup(
            `<strong>${pipe.name}</strong><br/>${pipe.material} • ${pipe.diameterMm} mm<br/>Length: ${formatLength(pipe.lengthMeters)}`
          )
          .addTo(group);
      }
    }

    if (layersVisible.assets) {
      for (const asset of assets) {
        L.marker([asset.latitude, asset.longitude], {
          icon: makeDivIcon(ASSET_COLORS[asset.assetType], ASSET_CODES[asset.assetType]),
        })
          .bindPopup(
            `<strong>${asset.name}</strong><br/>${t.assets.types[asset.assetType]}${
              asset.zoneGroup ? `<br/>Zone: ${asset.zoneGroup}` : ''
            }${asset.notes ? `<br/>${asset.notes}` : ''}`
          )
          .addTo(group);
      }
    }

    if (layersVisible.photos) {
      for (const photo of photos) {
        if (typeof photo.latitude !== 'number' || typeof photo.longitude !== 'number') continue;
        L.marker([photo.latitude, photo.longitude], {
          icon: makeDivIcon('#B45309', '📷'),
        })
          .bindPopup(
            `<div style="max-width:180px"><strong>${photo.filename}</strong><br/><img src="${photo.dataUrl}" style="width:100%;border-radius:6px;margin-top:4px"/></div>`
          )
          .addTo(group);
      }
    }
  }, [activeFarm, assets, pipelines, photos, layersVisible, t.assets.types]);

  // Fit bounds when active farm changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeFarm || activeFarm.boundary.length < 3) return;
    const bounds = L.latLngBounds(
      activeFarm.boundary.map(([lng, lat]): [number, number] => [lat, lng])
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18 });
  }, [activeFarm?.id]);

  // Render live GPS fix & accuracy circle
  useEffect(() => {
    const group = gpsGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!gpsFix) return;
    L.circle([gpsFix.latitude, gpsFix.longitude], {
      radius: Math.max(gpsFix.accuracyMeters, 2),
      color: '#2563EB',
      fillColor: '#3B82F6',
      fillOpacity: 0.18,
      weight: 1.5,
    }).addTo(group);

    L.circleMarker([gpsFix.latitude, gpsFix.longitude], {
      radius: 7,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#2563EB',
      fillOpacity: 1,
    }).addTo(group);
  }, [gpsFix]);

  // Render interactive draft geometry
  useEffect(() => {
    const group = draftGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (draftVertices.length > 0) {
      const latLngs = draftVertices.map(([lng, lat]): [number, number] => [lat, lng]);
      if (drawMode === 'draw_boundary' && latLngs.length >= 3) {
        L.polygon(latLngs, {
          color: '#F59E0B',
          dashArray: '6 4',
          weight: 3,
          fillOpacity: 0.2,
        }).addTo(group);
      } else if (latLngs.length >= 2) {
        L.polyline(latLngs, {
          color: '#F59E0B',
          dashArray: '6 4',
          weight: 3.5,
        }).addTo(group);
      }
      latLngs.forEach((pt, idx) => {
        L.circleMarker(pt, {
          radius: 6,
          color: '#0B192C',
          fillColor: '#D4AF37',
          fillOpacity: 1,
          weight: 2,
        })
          .bindTooltip(`#${idx + 1}`, { direction: 'top' })
          .addTo(group);
      });
    }
  }, [draftVertices, drawMode]);

  const handleFitFarm = () => {
    const map = mapRef.current;
    if (!map || !activeFarm || activeFarm.boundary.length < 3) return;
    const bounds = L.latLngBounds(
      activeFarm.boundary.map(([lng, lat]): [number, number] => [lat, lng])
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18 });
  };

  const handleRecenterGps = () => {
    onStartLiveGps();
    if (mapRef.current && gpsFix) {
      mapRef.current.setView([gpsFix.latitude, gpsFix.longitude], 18);
    }
  };

  const handleFinishDraft = async () => {
    if (!activeFarm) return;
    if (drawMode === 'draw_boundary') {
      if (draftVertices.length < 3) return;
      const areaSqMeters = polygonAreaSqMeters(draftVertices);
      await db.farms.update(activeFarm.id, {
        boundary: draftVertices,
        areaSqMeters,
        areaAcres: sqMetersToAcres(areaSqMeters),
        updatedAt: new Date().toISOString(),
        revision: activeFarm.revision + 1,
      });
      setDraftVertices([]);
      onChangeDrawMode('view');
    } else if (drawMode === 'draw_pipeline') {
      if (draftVertices.length < 2) return;
      setShowSavePipelineModal(true);
    }
  };

  const handleSavePipeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFarm || draftVertices.length < 2) return;
    const now = new Date().toISOString();
    const record: PipelineRecord = {
      id: createUuid(),
      farmId: activeFarm.id,
      name: pipeName.trim() || `Pipeline ${pipelines.length + 1}`,
      material: pipeMaterial,
      diameterMm: Number(pipeDiameter) || 63,
      coordinates: draftVertices,
      lengthMeters: polylineLengthMeters(draftVertices),
      notes: pipeNotes.trim(),
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    };
    await db.pipelines.put(record);
    setPipeName('');
    setPipeNotes('');
    setDraftVertices([]);
    setShowSavePipelineModal(false);
    onChangeDrawMode('view');
  };

  const handleSaveTappedAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFarm || !pendingAssetPoint) return;
    const now = new Date().toISOString();
    const record: AssetRecord = {
      id: createUuid(),
      farmId: activeFarm.id,
      name: assetName.trim() || `${t.assets.types[assetType]} ${assets.length + 1}`,
      assetType,
      longitude: pendingAssetPoint[0],
      latitude: pendingAssetPoint[1],
      zoneGroup: assetZone.trim() || undefined,
      notes: assetNotes.trim(),
      photoIds: [],
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    };
    await db.assets.put(record);
    setAssetName('');
    setAssetZone('');
    setAssetNotes('');
    setPendingAssetPoint(null);
    onChangeDrawMode('view');
  };

  return (
    <div className="space-y-2.5 pb-4">
      {/* Map Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
        <div className="inline-flex rounded-lg overflow-hidden border border-slate-300">
          <button
            type="button"
            onClick={() => onChangeBasemap('satellite')}
            className={`px-3 py-1.5 text-xs font-semibold ${
              basemap === 'satellite' ? 'bg-nsn-navy text-nsn-goldSoft' : 'bg-white text-slate-700'
            }`}
          >
            {t.map.satellite}
          </button>
          <button
            type="button"
            onClick={() => onChangeBasemap('street')}
            className={`px-3 py-1.5 text-xs font-semibold ${
              basemap === 'street' ? 'bg-nsn-navy text-nsn-goldSoft' : 'bg-white text-slate-700'
            }`}
          >
            {t.map.street}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowLayerPanel((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-slate-50"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t.map.layers}</span>
          </button>
          <button
            type="button"
            onClick={handleFitFarm}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-slate-50"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{t.map.recenterFarm}</span>
          </button>
          <button
            type="button"
            onClick={handleRecenterGps}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-nsn-navy text-nsn-goldSoft text-xs font-semibold"
          >
            <Crosshair className="w-3.5 h-3.5 text-nsn-gold" />
            <span>{t.map.recenterGps}</span>
          </button>
        </div>
      </div>

      {/* Draw Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setDraftVertices([]);
            onChangeDrawMode(drawMode === 'draw_pipeline' ? 'view' : 'draw_pipeline');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
            drawMode === 'draw_pipeline'
              ? 'bg-nsn-crimson text-white border-nsn-crimson'
              : 'bg-white text-nsn-navy border-slate-300'
          }`}
        >
          <GitBranch className="w-3.5 h-3.5" />
          <span>{t.map.drawPipeline}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setDraftVertices([]);
            onChangeDrawMode(drawMode === 'draw_boundary' ? 'view' : 'draw_boundary');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
            drawMode === 'draw_boundary'
              ? 'bg-nsn-crimson text-white border-nsn-crimson'
              : 'bg-white text-nsn-navy border-slate-300'
          }`}
        >
          <Pentagon className="w-3.5 h-3.5" />
          <span>{t.map.drawBoundary}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPendingAssetPoint(null);
            onChangeDrawMode(drawMode === 'place_asset' ? 'view' : 'place_asset');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
            drawMode === 'place_asset'
              ? 'bg-nsn-crimson text-white border-nsn-crimson'
              : 'bg-white text-nsn-navy border-slate-300'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>{t.map.placeAsset}</span>
        </button>
      </div>

      {showLayerPanel && (
        <div className="bg-white rounded-xl p-3 border border-nsn-gold/40 flex flex-wrap gap-3 text-xs font-medium text-slate-700">
          {(['boundary', 'assets', 'pipelines', 'photos'] as const).map((key) => (
            <label key={key} className="inline-flex items-center gap-1.5 capitalize">
              <input
                type="checkbox"
                checked={layersVisible[key]}
                onChange={(e) =>
                  setLayersVisible((prev) => ({ ...prev, [key]: e.target.checked }))
                }
              />
              {key}
            </label>
          ))}
        </div>
      )}

      {drawMode !== 'view' && (
        <div className="bg-nsn-navy text-nsn-goldSoft rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 border border-nsn-gold/50">
          <div className="text-xs">
            <span className="font-bold text-nsn-gold mr-1.5">
              {drawMode === 'place_asset' ? t.map.tapToPlaceAssetHint : t.map.tapToDrawHint}
            </span>
            {drawMode === 'draw_pipeline' && draftVertices.length >= 2 && (
              <span>({formatLength(polylineLengthMeters(draftVertices))})</span>
            )}
            {drawMode === 'draw_boundary' && draftVertices.length >= 3 && (
              <span>({sqMetersToAcres(polygonAreaSqMeters(draftVertices)).toFixed(2)} ac)</span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {draftVertices.length > 0 && (
              <button
                type="button"
                onClick={() => setDraftVertices((p) => p.slice(0, -1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 text-white text-xs"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            )}
            {((drawMode === 'draw_pipeline' && draftVertices.length >= 2) ||
              (drawMode === 'draw_boundary' && draftVertices.length >= 3)) && (
              <button
                type="button"
                onClick={() => void handleFinishDraft()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setDraftVertices([]);
                setPendingAssetPoint(null);
                onChangeDrawMode('view');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-900/70 text-red-100 text-xs"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t.map.cancelMode}</span>
            </button>
          </div>
        </div>
      )}

      {/* Map Container */}
      <div className="rounded-2xl overflow-hidden border-2 border-nsn-navy/20 shadow-md bg-slate-200">
        <div ref={mapContainerRef} className="w-full h-[56vh] min-h-[360px]" />
      </div>

      <p className="text-[11px] text-slate-500 text-center">{t.map.cadastralDisclaimer}</p>

      {/* Save Pipeline Modal */}
      {showSavePipelineModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSavePipeline(e)}
            className="w-full max-w-md bg-white rounded-2xl p-5 space-y-3 border-2 border-nsn-gold shadow-2xl"
          >
            <h3 className="font-serif text-base font-bold text-nsn-navy">
              {t.pipelines.addPipeline} ({formatLength(polylineLengthMeters(draftVertices))})
            </h3>
            <input
              type="text"
              required
              value={pipeName}
              onChange={(e) => setPipeName(e.target.value)}
              placeholder={t.pipelines.name}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={pipeMaterial}
                onChange={(e) => setPipeMaterial(e.target.value as PipeMaterial)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {PIPE_MATERIALS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={10}
                max={600}
                value={pipeDiameter}
                onChange={(e) => setPipeDiameter(Number(e.target.value))}
                placeholder={t.pipelines.diameterMm}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              value={pipeNotes}
              onChange={(e) => setPipeNotes(e.target.value)}
              placeholder={t.pipelines.notes}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSavePipelineModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                {t.map.cancelMode}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-bold"
              >
                Save Pipeline
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Place Asset Modal */}
      {pendingAssetPoint && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSaveTappedAsset(e)}
            className="w-full max-w-md bg-white rounded-2xl p-5 space-y-3 border-2 border-nsn-gold shadow-2xl"
          >
            <h3 className="font-serif text-base font-bold text-nsn-navy">{t.assets.addAsset}</h3>
            <p className="text-xs font-mono text-slate-500">
              {pendingAssetPoint[1].toFixed(6)}, {pendingAssetPoint[0].toFixed(6)}
            </p>
            <input
              type="text"
              required
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              placeholder={t.assets.name}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={assetType}
              onChange={(e) => setAssetType(e.target.value as AssetType)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {ASSET_TYPES.map((typeKey) => (
                <option key={typeKey} value={typeKey}>
                  {t.assets.types[typeKey]}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={assetZone}
              onChange={(e) => setAssetZone(e.target.value)}
              placeholder={t.assets.zoneGroup}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={assetNotes}
              onChange={(e) => setAssetNotes(e.target.value)}
              placeholder={t.assets.notes}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingAssetPoint(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                {t.map.cancelMode}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-bold"
              >
                {t.assets.saveAsset}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
