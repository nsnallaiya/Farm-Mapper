import { AssetRecord, FarmBlockRecord, FarmRecord, LngLat, PipelineRecord } from '../types/models';
import {
  createUuid,
  polygonAreaSqMeters,
  polylineLengthMeters,
  sqMetersToAcres,
} from '../utils/geodesy';
import { db, updateSettings } from './database';

export async function seedSampleEstate(): Promise<FarmRecord> {
  const now = new Date().toISOString();
  const farmId = createUuid();

  // Sample estate near Nanjappagoundenpudur, Modakkurichi Taluk, Erode (~10.5 acres)
  const boundary: LngLat[] = [
    [77.7968, 11.2796],
    [77.7989, 11.2797],
    [77.7991, 11.2779],
    [77.7972, 11.2777],
    [77.7966, 11.2786],
  ];

  const areaSqMeters = polygonAreaSqMeters(boundary);
  const farm: FarmRecord = {
    id: farmId,
    name: 'NSN Farms — Main Coconut & Drip Estate (Sample)',
    notes:
      'Kalingarayan ayacut multi-crop estate sample. Upload your Google Earth KML/KMZ or record live GPS to replace.',
    crs: 'EPSG:4326',
    boundary,
    areaSqMeters,
    areaAcres: sqMetersToAcres(areaSqMeters),
    createdAt: now,
    updatedAt: now,
    revision: 1,
    syncStatus: 'local-only',
  };

  const blockACoords: LngLat[] = [
    [77.7968, 11.2796],
    [77.7989, 11.2797],
    [77.799, 11.2787],
    [77.7967, 11.2787],
  ];
  const blockBCoords: LngLat[] = [
    [77.7967, 11.2786],
    [77.799, 11.2786],
    [77.7991, 11.2779],
    [77.7972, 11.2777],
  ];

  const blockAId = createUuid();
  const blockBId = createUuid();
  const blockASqM = polygonAreaSqMeters(blockACoords);
  const blockBSqM = polygonAreaSqMeters(blockBCoords);

  const blocks: FarmBlockRecord[] = [
    {
      id: blockAId,
      farmId,
      name: 'Block A — North Coconut Palms (GV 1–3)',
      color: '#10B981',
      coordinates: blockACoords,
      areaSqMeters: blockASqM,
      areaAcres: sqMetersToAcres(blockASqM),
      source: 'google_earth_kml',
      notes: 'Sample block traced from Google Earth — 204 live coconut palms',
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
    {
      id: blockBId,
      farmId,
      name: 'Block B — South Drip & Fodder (GV 5–7)',
      color: '#F59E0B',
      coordinates: blockBCoords,
      areaSqMeters: blockBSqM,
      areaAcres: sqMetersToAcres(blockBSqM),
      source: 'google_earth_kml',
      notes: 'Sample block traced from Google Earth — drip fertigation zone',
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
  ];

  const assets: AssetRecord[] = [
    {
      id: createUuid(),
      farmId,
      blockId: blockAId,
      name: 'Main Open Well & 10 HP Submersible',
      assetType: 'open_well',
      latitude: 11.2792,
      longitude: 77.7973,
      accuracyMeters: 4,
      zoneGroup: 'Block A — North Coconut Palms (GV 1–3)',
      notes: '10 HP Karvel submersible with Varun smart starter panel',
      photoIds: [],
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
    {
      id: createUuid(),
      farmId,
      blockId: blockAId,
      name: 'Drip Filter Stage & Fertigation Venturi',
      assetType: 'filter',
      latitude: 11.2791,
      longitude: 77.7975,
      accuracyMeters: 4,
      zoneGroup: 'Block A — North Coconut Palms (GV 1–3)',
      notes: '10x10 ft filter stage with disc & sand filter assembly',
      photoIds: [],
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
    {
      id: createUuid(),
      farmId,
      blockId: blockAId,
      name: 'Gate Valve 1 — North Coconut Palms',
      assetType: 'gate_valve',
      latitude: 11.2793,
      longitude: 77.7982,
      accuracyMeters: 5,
      zoneGroup: 'Block A — North Coconut Palms (GV 1–3)',
      notes: '3-inch irrigation distribution valve',
      photoIds: [],
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
    {
      id: createUuid(),
      farmId,
      blockId: blockBId,
      name: 'Solenoid Valve 5 — South Drip Zone',
      assetType: 'solenoid_valve',
      latitude: 11.2783,
      longitude: 77.7984,
      accuracyMeters: 5,
      zoneGroup: 'Block B — South Drip & Fodder (GV 5–7)',
      notes: '3-inch latching solenoid ready for LoRa/4G controller',
      photoIds: [],
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
    {
      id: createUuid(),
      farmId,
      blockId: blockBId,
      name: 'Backup Borewell',
      assetType: 'borewell',
      latitude: 11.2781,
      longitude: 77.7972,
      accuracyMeters: 6,
      zoneGroup: 'Block B — South Drip & Fodder (GV 5–7)',
      notes: 'Supplemental dry-season water source',
      photoIds: [],
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
  ];

  const mainCoords: LngLat[] = [
    [77.7973, 11.2792],
    [77.7975, 11.2791],
    [77.7982, 11.2793],
    [77.7987, 11.2793],
  ];
  const southCoords: LngLat[] = [
    [77.7975, 11.2791],
    [77.7981, 11.2787],
    [77.7984, 11.2783],
    [77.7986, 11.278],
  ];

  const pipelines: PipelineRecord[] = [
    {
      id: createUuid(),
      farmId,
      name: 'North Mainline Header',
      material: 'PVC',
      diameterMm: 90,
      coordinates: mainCoords,
      lengthMeters: polylineLengthMeters(mainCoords),
      source: 'google_earth_kml',
      notes: '6 kg/cm2 buried PVC mainline serving GV-1 to GV-3',
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
    {
      id: createUuid(),
      farmId,
      name: 'South Sub-Main Distribution',
      material: 'HDPE',
      diameterMm: 63,
      coordinates: southCoords,
      lengthMeters: polylineLengthMeters(southCoords),
      source: 'google_earth_kml',
      notes: 'Feeds south coconut & fodder drip laterals',
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    },
  ];

  await db.transaction('rw', [db.farms, db.blocks, db.assets, db.pipelines], async () => {
    await db.farms.put(farm);
    await db.blocks.bulkPut(blocks);
    await db.assets.bulkPut(assets);
    await db.pipelines.bulkPut(pipelines);
  });

  await updateSettings({ activeFarmId: farmId });
  return farm;
}
