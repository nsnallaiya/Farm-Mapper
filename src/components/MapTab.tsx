import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Check,
  Copy,
  Crosshair,
  ExternalLink,
  GitBranch,
  Globe2,
  Layers,
  MapPin,
  Maximize2,
  Pentagon,
  Satellite,
  Undo2,
  X,
} from 'lucide-react';
import {
  ASSET_COLORS,
  ASSET_TYPES,
  AssetRecord,
  AssetType,
  BLOCK_COLORS,
  BasemapType,
  DronePhotoRecord,
  FarmBlockRecord,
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
  computeCentroid,
  createUuid,
  findContainingBlock,
  formatCoord,
  formatLength,
  polygonAreaSqMeters,
  polylineLengthMeters,
  sqMetersToAcres,
  sqMetersToCents,
} from '../utils/geodesy';
import {
  BASEMAP_CONFIGS,
  BASEMAP_ORDER,
  buildSatelliteInspectorLinks,
} from '../utils/satelliteLinks';

interface MapTabProps {
  t: Translations;
  activeFarm: FarmRecord | null;
  blocks: FarmBlockRecord[];
  assets: AssetRecord[];
  pipelines: PipelineRecord[];
  photos: DronePhotoRecord[];
  basemap: BasemapType;
  onChangeBasemap: (basemap: BasemapType) => void;
  gpsFix: GpsFix | null;
  onStartLiveGps: () => void;
  drawMode: MapDrawMode;
  onChangeDrawMode: (mode: MapDrawMode) => void;
  onOpenEarthImport: () => void;
  focusTrigger: number;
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
  blocks,
  assets,
  pipelines,
  photos,
  basemap,
  onChangeBasemap,
  gpsFix,
  onStartLiveGps,
  drawMode,
  onChangeDrawMode,
  onOpenEarthImport,
  focusTrigger,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileGroupRef = useRef<L.LayerGroup | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const gpsGroupRef = useRef<L.LayerGroup | null>(null);
  const draftGroupRef = useRef<L.LayerGroup | null>(null);

  const [draftVertices, setDraftVertices] = useState<LngLat[]>([]);
  const [pendingAssetPoint, setPendingAssetPoint] = useState<LngLat | null>(null);
  const [pendingMatchedBlock, setPendingMatchedBlock] = useState<FarmBlockRecord | null>(null);
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const [showSatPortals, setShowSatPortals] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);

  const [layersVisible, setLayersVisible] = useState({
    boundary: true,
    blocks: true,
    assets: true,
    pipelines: true,
    photos: true,
  });

  // Save modals
  const [showSavePipelineModal, setShowSavePipelineModal] = useState(false);
  const [pipeName, setPipeName] = useState('');
  const [pipeMaterial, setPipeMaterial] = useState<PipeMaterial>('PVC');
  const [pipeDiameter, setPipeDiameter] = useState(63);
  const [pipeNotes, setPipeNotes] = useState('');

  const [showSaveBlockModal, setShowSaveBlockModal] = useState(false);
  const [blockName, setBlockName] = useState('');
  const [blockNotes, setBlockNotes] = useState('');

  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('gate_valve');
  const [assetZone, setAssetZone] = useState('');
  const [assetNotes, setAssetNotes] = useState('');

  const drawModeRef = useRef<MapDrawMode>(drawMode);
  drawModeRef.current = drawMode;
  const blocksRef = useRef<FarmBlockRecord[]>(blocks);
  blocksRef.current = blocks;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [11.2788, 77.7979],
      zoom: 17,
      zoomControl: true,
    });
    mapRef.current = map;
    tileGroupRef.current = L.layerGroup().addTo(map);
    overlayGroupRef.current = L.layerGroup().addTo(map);
    gpsGroupRef.current = L.layerGroup().addTo(map);
    draftGroupRef.current = L.layerGroup().addTo(map);

    map.on('click', (ev: L.LeafletMouseEvent) => {
      const pt: LngLat = [Number(ev.latlng.lng.toFixed(7)), Number(ev.latlng.lat.toFixed(7))];
      if (
        drawModeRef.current === 'draw_pipeline' ||
        drawModeRef.current === 'draw_boundary' ||
        drawModeRef.current === 'draw_block'
      ) {
        setDraftVertices((prev) => [...prev, pt]);
      } else if (drawModeRef.current === 'place_asset') {
        const hit = findContainingBlock(pt[1], pt[0], blocksRef.current);
        setPendingMatchedBlock(hit);
        setAssetZone(hit?.name ?? '');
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

  // Switch basemap layers (including Esri Hybrid + Open-Source Sentinel-2 & OpenTopoMap)
  useEffect(() => {
    const group = tileGroupRef.current;
    if (!group) return;
    group.clearLayers();
    const cfg = BASEMAP_CONFIGS[basemap] ?? BASEMAP_CONFIGS.esri_satellite;
    L.tileLayer(cfg.tileUrl, {
      maxNativeZoom: cfg.maxNativeZoom,
      maxZoom: cfg.maxZoom,
      attribution: cfg.attribution,
    }).addTo(group);
    if (cfg.overlayUrl) {
      L.tileLayer(cfg.overlayUrl, {
        maxNativeZoom: cfg.maxNativeZoom,
        maxZoom: cfg.maxZoom,
        opacity: 0.9,
      }).addTo(group);
    }
  }, [basemap]);

  // Render outer boundary, farm blocks, pipelines, assets, and photos
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (activeFarm && layersVisible.boundary && activeFarm.boundary.length >= 3) {
      const latLngs = activeFarm.boundary.map(([lng, lat]): [number, number] => [lat, lng]);
      L.polygon(latLngs, {
        color: '#D4AF37',
        weight: 3,
        dashArray: blocks.length > 0 ? '8 5' : undefined,
        fillColor: '#D4AF37',
        fillOpacity: blocks.length > 0 ? 0.06 : 0.16,
      })
        .bindPopup(
          `<strong>${activeFarm.name}</strong><br/>Outer Boundary: ${activeFarm.areaAcres.toFixed(
            2
          )} ac (${sqMetersToCents(activeFarm.areaSqMeters).toFixed(0)} cents)`
        )
        .addTo(group);
    }

    if (layersVisible.blocks) {
      for (const blk of blocks) {
        if (blk.coordinates.length < 3) continue;
        const latLngs = blk.coordinates.map(([lng, lat]): [number, number] => [lat, lng]);
        L.polygon(latLngs, {
          color: blk.color,
          weight: 2.5,
          fillColor: blk.color,
          fillOpacity: 0.24,
        })
          .bindTooltip(`${blk.name} (${blk.areaAcres.toFixed(2)} ac)`, {
            direction: 'center',
            sticky: false,
          })
          .bindPopup(
            `<strong>${blk.name}</strong><br/>Area: ${blk.areaAcres.toFixed(
              2
            )} acres (${sqMetersToCents(blk.areaSqMeters).toFixed(0)} cents)<br/>Source: ${
              blk.source === 'google_earth_kml' ? 'Google Earth KML/KMZ' : blk.source
            }${blk.notes ? `<br/>${blk.notes}` : ''}`
          )
          .addTo(group);
      }
    }

    if (layersVisible.pipelines) {
      for (const pipe of pipelines) {
        if (pipe.coordinates.length < 2) continue;
        const latLngs = pipe.coordinates.map(([lng, lat]): [number, number] => [lat, lng]);
        L.polyline(latLngs, {
          color: '#38BDF8',
          weight: 4,
          opacity: 0.95,
        })
          .bindPopup(
            `<strong>${pipe.name}</strong><br/>${pipe.material} • ${pipe.diameterMm} mm<br/>Length: ${formatLength(
              pipe.lengthMeters
            )} (${Math.round(pipe.lengthMeters * 3.28084)} ft)`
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
              asset.zoneGroup ? `<br/>Block/Zone: ${asset.zoneGroup}` : ''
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
  }, [activeFarm, blocks, assets, pipelines, photos, layersVisible, t.assets.types]);

  const collectAllFarmLatLngs = (): Array<[number, number]> => {
    const pts: Array<[number, number]> = [];
    if (activeFarm) {
      for (const [lng, lat] of activeFarm.boundary) pts.push([lat, lng]);
    }
    for (const blk of blocks) {
      for (const [lng, lat] of blk.coordinates) pts.push([lat, lng]);
    }
    for (const pipe of pipelines) {
      for (const [lng, lat] of pipe.coordinates) pts.push([lat, lng]);
    }
    for (const asset of assets) {
      pts.push([asset.latitude, asset.longitude]);
    }
    return pts;
  };

  // Fit map when active farm switches or after Google Earth import
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const pts = collectAllFarmLatLngs();
    if (pts.length === 0) return;
    const bounds = L.latLngBounds(pts);
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18 });
  }, [activeFarm?.id, focusTrigger]);

  // Render live GPS fix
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

  // Render interactive draft vertices
  useEffect(() => {
    const group = draftGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (draftVertices.length > 0) {
      const latLngs = draftVertices.map(([lng, lat]): [number, number] => [lat, lng]);
      if ((drawMode === 'draw_boundary' || drawMode === 'draw_block') && latLngs.length >= 3) {
        L.polygon(latLngs, {
          color: '#F59E0B',
          dashArray: '6 4',
          weight: 3,
          fillOpacity: 0.22,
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
    if (!map) return;
    const pts = collectAllFarmLatLngs();
    if (pts.length === 0) return;
    map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 18 });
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
    } else if (drawMode === 'draw_block') {
      if (draftVertices.length < 3) return;
      setShowSaveBlockModal(true);
    } else if (drawMode === 'draw_pipeline') {
      if (draftVertices.length < 2) return;
      setShowSavePipelineModal(true);
    }
  };

  const handleSaveBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFarm || draftVertices.length < 3) return;
    const now = new Date().toISOString();
    const areaSqMeters = polygonAreaSqMeters(draftVertices);
    const record: FarmBlockRecord = {
      id: createUuid(),
      farmId: activeFarm.id,
      name: blockName.trim() || `Block ${blocks.length + 1}`,
      color: BLOCK_COLORS[blocks.length % BLOCK_COLORS.length],
      coordinates: draftVertices,
      areaSqMeters,
      areaAcres: sqMetersToAcres(areaSqMeters),
      source: 'map_draw',
      notes: blockNotes.trim(),
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    };
    await db.blocks.put(record);
    setBlockName('');
    setBlockNotes('');
    setDraftVertices([]);
    setShowSaveBlockModal(false);
    onChangeDrawMode('view');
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
      source: 'map_draw',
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
      blockId: pendingMatchedBlock?.id,
      name: assetName.trim() || `${t.assets.types[assetType]} ${assets.length + 1}`,
      assetType,
      longitude: pendingAssetPoint[0],
      latitude: pendingAssetPoint[1],
      zoneGroup: assetZone.trim() || pendingMatchedBlock?.name || undefined,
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
    setPendingMatchedBlock(null);
    onChangeDrawMode('view');
  };

  // Compute centroid of active farm or blocks for Open-Source Satellite Inspector links
  const allCoords: LngLat[] = [
    ...(activeFarm?.boundary ?? []),
    ...blocks.flatMap((b) => b.coordinates),
    ...pipelines.flatMap((p) => p.coordinates),
  ];
  const centerLngLat =
    computeCentroid(allCoords) ??
    (gpsFix ? ([gpsFix.longitude, gpsFix.latitude] as LngLat) : ([77.7979, 11.2788] as LngLat));
  const satelliteLinks = buildSatelliteInspectorLinks(centerLngLat[1], centerLngLat[0]);
  const activeBasemapCfg = BASEMAP_CONFIGS[basemap] ?? BASEMAP_CONFIGS.esri_satellite;

  const handleCopyCoords = async () => {
    const coordStr = `${formatCoord(centerLngLat[1])}, ${formatCoord(centerLngLat[0])}`;
    try {
      await navigator.clipboard.writeText(coordStr);
      setCopiedCoords(true);
      window.setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      setCopiedCoords(false);
    }
  };

  return (
    <div className="space-y-2.5 pb-4">
      {/* Basemap Selector (5 sources incl. Open-Source Sentinel-2 & OpenTopoMap) */}
      <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {BASEMAP_ORDER.map((key) => {
            const cfg = BASEMAP_CONFIGS[key];
            const active = basemap === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeBasemap(key)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 border transition ${
                  active
                    ? 'bg-nsn-navy text-nsn-goldSoft border-nsn-navy'
                    : 'bg-slate-50 text-slate-700 border-slate-300'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-slate-600">
          <span className="truncate">
            {activeBasemapCfg.isOpenSource && (
              <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-[10px]">
                OPEN SOURCE
              </span>
            )}
            {activeBasemapCfg.resolutionNote}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowSatPortals((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                showSatPortals
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50 text-emerald-900 border-emerald-300'
              }`}
            >
              <Satellite className="w-3.5 h-3.5" />
              <span>{t.map.satellitePortals}</span>
            </button>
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
      </div>

      {/* Open-Source Satellite Imagery Inspector Panel */}
      {showSatPortals && (
        <div className="bg-nsn-navy text-white rounded-2xl p-3.5 border border-nsn-gold/60 shadow-lg space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-sm font-bold text-nsn-gold flex items-center gap-1.5">
                <Satellite className="w-4 h-4" />
                Open-Source Satellite Imagery for Marked Coordinates
              </h3>
              <p className="text-[11px] font-mono text-slate-300">
                Center: {formatCoord(centerLngLat[1])}, {formatCoord(centerLngLat[0])} (WGS84)
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCoords()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-nsn-goldSoft"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedCoords ? t.map.copied : t.map.copyCoords}</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-2">
            {satelliteLinks.map((portal) => (
              <a
                key={portal.id}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl bg-nsn-navyLight hover:bg-white/10 border border-nsn-gold/30 p-3 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-xs text-nsn-goldSoft">{portal.name}</div>
                  <ExternalLink className="w-3.5 h-3.5 text-nsn-gold shrink-0 mt-0.5" />
                </div>
                <div className="text-[10px] font-semibold text-emerald-300 mt-0.5">
                  {portal.badge}
                </div>
                <p className="text-[11px] text-slate-300 mt-1 leading-snug">{portal.description}</p>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Draw & Import Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenEarthImport}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-700 text-white shadow"
        >
          <Globe2 className="w-3.5 h-3.5" />
          <span>{t.map.importEarth}</span>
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
            onChangeDrawMode(drawMode === 'draw_block' ? 'view' : 'draw_block');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
            drawMode === 'draw_block'
              ? 'bg-nsn-crimson text-white border-nsn-crimson'
              : 'bg-white text-nsn-navy border-slate-300'
          }`}
        >
          <Pentagon className="w-3.5 h-3.5" />
          <span>{t.map.drawBlock}</span>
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
      </div>

      {showLayerPanel && (
        <div className="bg-white rounded-xl p-3 border border-nsn-gold/40 flex flex-wrap gap-3 text-xs font-medium text-slate-700">
          {(['boundary', 'blocks', 'assets', 'pipelines', 'photos'] as const).map((key) => (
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
            {(drawMode === 'draw_boundary' || drawMode === 'draw_block') &&
              draftVertices.length >= 3 && (
                <span>
                  ({sqMetersToAcres(polygonAreaSqMeters(draftVertices)).toFixed(2)} ac /{' '}
                  {sqMetersToCents(polygonAreaSqMeters(draftVertices)).toFixed(0)} cents)
                </span>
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
              ((drawMode === 'draw_boundary' || drawMode === 'draw_block') &&
                draftVertices.length >= 3)) && (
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
                setPendingMatchedBlock(null);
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

      {/* Save Drawn Block Modal */}
      {showSaveBlockModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSaveBlock(e)}
            className="w-full max-w-md bg-white rounded-2xl p-5 space-y-3 border-2 border-nsn-gold shadow-2xl"
          >
            <h3 className="font-serif text-base font-bold text-nsn-navy">
              Save Farm Block ({sqMetersToAcres(polygonAreaSqMeters(draftVertices)).toFixed(2)} ac)
            </h3>
            <input
              type="text"
              required
              value={blockName}
              onChange={(e) => setBlockName(e.target.value)}
              placeholder="Block Name (e.g., Block C — Turmeric / GV-4)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={blockNotes}
              onChange={(e) => setBlockNotes(e.target.value)}
              placeholder="Crop / irrigation notes"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveBlockModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                {t.map.cancelMode}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-bold"
              >
                Save Block
              </button>
            </div>
          </form>
        </div>
      )}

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

      {/* Place Asset Modal (auto-tagged with containing Google Earth block!) */}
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
            {pendingMatchedBlock && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-xs text-emerald-900 font-semibold">
                {t.assets.insideBlock}: {pendingMatchedBlock.name}
              </div>
            )}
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
                onClick={() => {
                  setPendingAssetPoint(null);
                  setPendingMatchedBlock(null);
                }}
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
