import {
  ASSET_TYPES,
  AssetRecord,
  AssetType,
  BLOCK_COLORS,
  DronePhotoRecord,
  FarmBlockRecord,
  FarmRecord,
  LngLat,
  PIPE_MATERIALS,
  PipeMaterial,
  PipelineRecord,
} from '../types/models';
import {
  closeRing,
  createUuid,
  polygonAreaSqMeters,
  polylineLengthMeters,
  sqMetersToAcres,
} from './geodesy';

interface GeoJsonFeature {
  type: 'Feature';
  id?: string;
  geometry: {
    type: 'Point' | 'LineString' | 'Polygon';
    coordinates: LngLat | LngLat[] | LngLat[][];
  };
  properties: Record<string, unknown>;
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  name: string;
  crs: { type: 'name'; properties: { name: string } };
  features: GeoJsonFeature[];
}

export function exportFarmToGeoJson(
  farm: FarmRecord,
  assets: AssetRecord[],
  pipelines: PipelineRecord[],
  photos: DronePhotoRecord[],
  blocks: FarmBlockRecord[] = []
): GeoJsonFeatureCollection {
  const features: GeoJsonFeature[] = [];

  if (farm.boundary.length >= 3) {
    features.push({
      type: 'Feature',
      id: farm.id,
      geometry: {
        type: 'Polygon',
        coordinates: [closeRing(farm.boundary)],
      },
      properties: {
        featureCategory: 'farm_boundary',
        name: farm.name,
        areaAcres: Number(farm.areaAcres.toFixed(4)),
        areaSqMeters: Math.round(farm.areaSqMeters),
        notes: farm.notes,
        crs: farm.crs,
        updatedAt: farm.updatedAt,
      },
    });
  }

  for (const block of blocks) {
    if (block.coordinates.length < 3) continue;
    features.push({
      type: 'Feature',
      id: block.id,
      geometry: {
        type: 'Polygon',
        coordinates: [closeRing(block.coordinates)],
      },
      properties: {
        featureCategory: 'farm_block',
        name: block.name,
        color: block.color,
        source: block.source,
        areaAcres: Number(block.areaAcres.toFixed(4)),
        areaSqMeters: Math.round(block.areaSqMeters),
        notes: block.notes,
        updatedAt: block.updatedAt,
      },
    });
  }

  for (const asset of assets) {
    features.push({
      type: 'Feature',
      id: asset.id,
      geometry: {
        type: 'Point',
        coordinates: [asset.longitude, asset.latitude],
      },
      properties: {
        featureCategory: 'infrastructure_asset',
        name: asset.name,
        assetType: asset.assetType,
        zoneGroup: asset.zoneGroup ?? '',
        accuracyMeters: asset.accuracyMeters ?? null,
        notes: asset.notes,
        updatedAt: asset.updatedAt,
      },
    });
  }

  for (const pipe of pipelines) {
    if (pipe.coordinates.length < 2) continue;
    features.push({
      type: 'Feature',
      id: pipe.id,
      geometry: {
        type: 'LineString',
        coordinates: pipe.coordinates,
      },
      properties: {
        featureCategory: 'pipeline',
        name: pipe.name,
        material: pipe.material,
        diameterMm: pipe.diameterMm,
        lengthMeters: Number(pipe.lengthMeters.toFixed(2)),
        notes: pipe.notes,
        updatedAt: pipe.updatedAt,
      },
    });
  }

  for (const photo of photos) {
    if (typeof photo.latitude === 'number' && typeof photo.longitude === 'number') {
      features.push({
        type: 'Feature',
        id: photo.id,
        geometry: {
          type: 'Point',
          coordinates: [photo.longitude, photo.latitude],
        },
        properties: {
          featureCategory: 'drone_photo',
          name: photo.filename,
          capturedAt: photo.capturedAt,
          gpsSource: photo.gpsSource,
          altitudeMeters: photo.altitudeMeters ?? null,
          notes: photo.notes,
        },
      });
    }
  }

  return {
    type: 'FeatureCollection',
    name: farm.name,
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' },
    },
    features,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function exportFarmToKml(
  farm: FarmRecord,
  assets: AssetRecord[],
  pipelines: PipelineRecord[],
  photos: DronePhotoRecord[],
  blocks: FarmBlockRecord[] = []
): string {
  const parts: string[] = [];
  parts.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  parts.push(`<kml xmlns="http://www.opengis.net/kml/2.2">`);
  parts.push(`  <Document>`);
  parts.push(`    <name>${escapeXml(farm.name)} — NSN Farm Mapper</name>`);
  parts.push(
    `    <description>${escapeXml(farm.notes || 'Exported from NSN Farm Mapper (WGS84)')}</description>`
  );
  parts.push(
    `    <Style id="farmBoundaryStyle"><LineStyle><color>ff37afd4</color><width>3</width></LineStyle><PolyStyle><color>3337afd4</color></PolyStyle></Style>`
  );
  parts.push(
    `    <Style id="farmBlockStyle"><LineStyle><color>ff81b910</color><width>2.5</width></LineStyle><PolyStyle><color>4481b910</color></PolyStyle></Style>`
  );
  parts.push(
    `    <Style id="pipelineStyle"><LineStyle><color>fff8bd38</color><width>3</width></LineStyle></Style>`
  );

  if (farm.boundary.length >= 3) {
    const coordStr = closeRing(farm.boundary)
      .map(([lng, lat]) => `${lng},${lat},0`)
      .join(' ');
    parts.push(`    <Placemark>`);
    parts.push(
      `      <name>${escapeXml(farm.name)} Outer Boundary (${farm.areaAcres.toFixed(2)} ac)</name>`
    );
    parts.push(`      <styleUrl>#farmBoundaryStyle</styleUrl>`);
    parts.push(
      `      <Polygon><outerBoundaryIs><LinearRing><coordinates>${coordStr}</coordinates></LinearRing></outerBoundaryIs></Polygon>`
    );
    parts.push(`    </Placemark>`);
  }

  if (blocks.length > 0) {
    parts.push(`    <Folder><name>Farm Blocks</name>`);
    for (const blk of blocks) {
      if (blk.coordinates.length < 3) continue;
      const coordStr = closeRing(blk.coordinates)
        .map(([lng, lat]) => `${lng},${lat},0`)
        .join(' ');
      parts.push(`      <Placemark>`);
      parts.push(`        <name>${escapeXml(blk.name)}</name>`);
      parts.push(
        `        <description>${escapeXml(
          `Area: ${blk.areaAcres.toFixed(2)} ac (${(blk.areaAcres * 100).toFixed(0)} cents)${
            blk.notes ? ` | ${blk.notes}` : ''
          }`
        )}</description>`
      );
      parts.push(`        <styleUrl>#farmBlockStyle</styleUrl>`);
      parts.push(
        `        <Polygon><outerBoundaryIs><LinearRing><coordinates>${coordStr}</coordinates></LinearRing></outerBoundaryIs></Polygon>`
      );
      parts.push(`      </Placemark>`);
    }
    parts.push(`    </Folder>`);
  }

  if (assets.length > 0) {
    parts.push(`    <Folder><name>Infrastructure Assets</name>`);
    for (const a of assets) {
      parts.push(`      <Placemark>`);
      parts.push(`        <name>${escapeXml(a.name)}</name>`);
      parts.push(
        `        <description>${escapeXml(
          `Type: ${a.assetType}${a.zoneGroup ? ` | Zone: ${a.zoneGroup}` : ''}${
            a.notes ? ` | ${a.notes}` : ''
          }`
        )}</description>`
      );
      parts.push(`        <Point><coordinates>${a.longitude},${a.latitude},0</coordinates></Point>`);
      parts.push(`      </Placemark>`);
    }
    parts.push(`    </Folder>`);
  }

  if (pipelines.length > 0) {
    parts.push(`    <Folder><name>Pipelines</name>`);
    for (const p of pipelines) {
      if (p.coordinates.length < 2) continue;
      const coordStr = p.coordinates.map(([lng, lat]) => `${lng},${lat},0`).join(' ');
      parts.push(`      <Placemark>`);
      parts.push(`        <name>${escapeXml(p.name)} (${p.material} ${p.diameterMm}mm)</name>`);
      parts.push(
        `        <description>${escapeXml(
          `Length: ${Math.round(p.lengthMeters)} m${p.notes ? ` | ${p.notes}` : ''}`
        )}</description>`
      );
      parts.push(`        <styleUrl>#pipelineStyle</styleUrl>`);
      parts.push(
        `        <LineString><tessellate>1</tessellate><coordinates>${coordStr}</coordinates></LineString>`
      );
      parts.push(`      </Placemark>`);
    }
    parts.push(`    </Folder>`);
  }

  const geotaggedPhotos = photos.filter(
    (p) => typeof p.latitude === 'number' && typeof p.longitude === 'number'
  );
  if (geotaggedPhotos.length > 0) {
    parts.push(`    <Folder><name>Geotagged Drone Photos</name>`);
    for (const ph of geotaggedPhotos) {
      parts.push(`      <Placemark>`);
      parts.push(`        <name>${escapeXml(ph.filename)}</name>`);
      parts.push(
        `        <description>${escapeXml(
          `Captured: ${ph.capturedAt} | Source: ${ph.gpsSource}`
        )}</description>`
      );
      parts.push(
        `        <Point><coordinates>${ph.longitude},${ph.latitude},${ph.altitudeMeters ?? 0}</coordinates></Point>`
      );
      parts.push(`      </Placemark>`);
    }
    parts.push(`    </Folder>`);
  }

  parts.push(`  </Document>`);
  parts.push(`</kml>`);
  return parts.join('\n');
}

function isLngLat(val: unknown): val is LngLat {
  return (
    Array.isArray(val) &&
    val.length >= 2 &&
    typeof val[0] === 'number' &&
    typeof val[1] === 'number' &&
    Number.isFinite(val[0]) &&
    Number.isFinite(val[1]) &&
    Math.abs(val[0]) <= 180 &&
    Math.abs(val[1]) <= 90
  );
}

export interface GeoJsonImportResult {
  assets: AssetRecord[];
  pipelines: PipelineRecord[];
  blocks: FarmBlockRecord[];
  boundary?: { coordinates: LngLat[]; areaSqMeters: number; areaAcres: number };
  skippedCount: number;
}

export function parseGeoJsonImport(rawText: string, farmId: string): GeoJsonImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Malformed JSON syntax.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('GeoJSON root must be an object.');
  }

  const obj = parsed as Record<string, unknown>;
  let rawFeatures: unknown[] = [];
  if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    rawFeatures = obj.features;
  } else if (obj.type === 'Feature') {
    rawFeatures = [obj];
  } else {
    throw new Error('Unsupported GeoJSON type. Expected FeatureCollection or Feature.');
  }

  const now = new Date().toISOString();
  const assets: AssetRecord[] = [];
  const pipelines: PipelineRecord[] = [];
  const blocks: FarmBlockRecord[] = [];
  let boundary: GeoJsonImportResult['boundary'];
  let skippedCount = 0;

  for (const item of rawFeatures) {
    if (!item || typeof item !== 'object') {
      skippedCount += 1;
      continue;
    }
    const feat = item as Record<string, unknown>;
    const geom = feat.geometry as Record<string, unknown> | undefined;
    const props = (feat.properties && typeof feat.properties === 'object'
      ? feat.properties
      : {}) as Record<string, unknown>;

    if (!geom || typeof geom.type !== 'string') {
      skippedCount += 1;
      continue;
    }

    if (geom.type === 'Point' && isLngLat(geom.coordinates)) {
      const rawType = String(props.assetType ?? 'other') as AssetType;
      const assetType: AssetType = ASSET_TYPES.includes(rawType) ? rawType : 'other';
      assets.push({
        id: createUuid(),
        farmId,
        name: String(props.name ?? `Imported Point ${assets.length + 1}`),
        assetType,
        longitude: geom.coordinates[0],
        latitude: geom.coordinates[1],
        zoneGroup: typeof props.zoneGroup === 'string' ? props.zoneGroup : undefined,
        notes: String(props.notes ?? 'Imported from GeoJSON'),
        photoIds: [],
        createdAt: now,
        updatedAt: now,
        revision: 1,
        syncStatus: 'local-only',
      });
    } else if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
      const coords = geom.coordinates.filter(isLngLat).map((c): LngLat => [c[0], c[1]]);
      if (coords.length >= 2) {
        const rawMat = String(props.material ?? 'PVC') as PipeMaterial;
        const material: PipeMaterial = PIPE_MATERIALS.includes(rawMat) ? rawMat : 'PVC';
        const diameter = Number(props.diameterMm);
        pipelines.push({
          id: createUuid(),
          farmId,
          name: String(props.name ?? `Imported Pipeline ${pipelines.length + 1}`),
          material,
          diameterMm: Number.isFinite(diameter) && diameter > 0 ? diameter : 63,
          coordinates: coords,
          lengthMeters: polylineLengthMeters(coords),
          source: 'geojson',
          notes: String(props.notes ?? 'Imported from GeoJSON'),
          createdAt: now,
          updatedAt: now,
          revision: 1,
          syncStatus: 'local-only',
        });
      } else {
        skippedCount += 1;
      }
    } else if (
      geom.type === 'Polygon' &&
      Array.isArray(geom.coordinates) &&
      Array.isArray(geom.coordinates[0])
    ) {
      const ring = (geom.coordinates[0] as unknown[])
        .filter(isLngLat)
        .map((c): LngLat => [c[0], c[1]]);
      if (ring.length >= 3) {
        const areaSqMeters = polygonAreaSqMeters(ring);
        const areaAcres = sqMetersToAcres(areaSqMeters);
        if (props.featureCategory === 'farm_block') {
          blocks.push({
            id: createUuid(),
            farmId,
            name: String(props.name ?? `Imported Block ${blocks.length + 1}`),
            color:
              typeof props.color === 'string'
                ? props.color
                : BLOCK_COLORS[blocks.length % BLOCK_COLORS.length],
            coordinates: ring,
            areaSqMeters,
            areaAcres,
            source: 'geojson',
            notes: String(props.notes ?? 'Imported from GeoJSON'),
            createdAt: now,
            updatedAt: now,
            revision: 1,
            syncStatus: 'local-only',
          });
        } else {
          boundary = { coordinates: ring, areaSqMeters, areaAcres };
        }
      } else {
        skippedCount += 1;
      }
    } else {
      skippedCount += 1;
    }
  }

  return { assets, pipelines, blocks, boundary, skippedCount };
}
