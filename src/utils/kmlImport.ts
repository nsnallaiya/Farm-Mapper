import JSZip from 'jszip';
import { AssetType, LngLat, PipeMaterial } from '../types/models';
import { polygonAreaSqMeters, polylineLengthMeters, sqMetersToAcres } from './geodesy';

export interface ParsedKmlPolygon {
  name: string;
  description: string;
  coordinates: LngLat[];
  areaSqMeters: number;
  areaAcres: number;
}

export interface ParsedKmlPipeline {
  name: string;
  description: string;
  coordinates: LngLat[];
  lengthMeters: number;
  inferredMaterial: PipeMaterial;
  inferredDiameterMm: number;
}

export interface ParsedKmlPoint {
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  inferredAssetType: AssetType;
}

export interface KmlImportPreview {
  sourceFilename: string;
  polygons: ParsedKmlPolygon[];
  pipelines: ParsedKmlPipeline[];
  points: ParsedKmlPoint[];
  skippedCount: number;
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTagText(xml: string, tagName: string): string {
  const re = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = xml.match(re);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractAllTagBlocks(xml: string, tagName: string): string[] {
  const re = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  const out: string[] = [];
  let m: RegExpExecArray | null = re.exec(xml);
  while (m !== null) {
    out.push(m[1]);
    m = re.exec(xml);
  }
  return out;
}

/** Parse KML <coordinates> text ("lng,lat[,alt] lng,lat[,alt] ...") into valid WGS84 LngLat[] */
export function parseKmlCoordinateText(coordText: string): LngLat[] {
  const cleaned = coordText.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
  if (!cleaned) return [];
  const tokens = cleaned.split(/\s+/);
  const out: LngLat[] = [];
  for (const token of tokens) {
    const parts = token.split(',');
    if (parts.length < 2) continue;
    const lng = Number(parts[0]);
    const lat = Number(parts[1]);
    if (
      Number.isFinite(lng) &&
      Number.isFinite(lat) &&
      Math.abs(lng) <= 180 &&
      Math.abs(lat) <= 90
    ) {
      out.push([Number(lng.toFixed(7)), Number(lat.toFixed(7))]);
    }
  }
  return out;
}

/** Remove duplicate closing vertex if last === first for clean polygon vertex storage */
function stripDuplicateClosingVertex(coords: LngLat[]): LngLat[] {
  if (coords.length < 2) return coords;
  const first = coords[0];
  const last = coords[coords.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) {
    return coords.slice(0, -1);
  }
  return coords;
}

/** Smartly infer irrigation asset type from Google Earth Placemark name or notes */
export function inferAssetTypeFromName(name: string, description = ''): AssetType {
  const text = `${name} ${description}`.toLowerCase();
  if (/\b(sv|solenoid|auto\s*valve)\b/.test(text)) return 'solenoid_valve';
  if (/\b(gv|gate\s*valve|valve\s*\d)\b/.test(text)) return 'gate_valve';
  if (/\b(bore|borewell|tubewell)\b/.test(text)) return 'borewell';
  if (/\b(open\s*well|well|kinaru)\b/.test(text)) return 'open_well';
  if (/\b(pump|motor|submersible|starter)\b/.test(text)) return 'pump';
  if (/\b(filter|venturi|fertigation|screen|disc)\b/.test(text)) return 'filter';
  if (/\b(tank|sump|overhead|reservoir)\b/.test(text)) return 'tank';
  if (/\b(junction|tee|elbow|manifold|joint)\b/.test(text)) return 'junction';
  return 'other';
}

/** Smartly infer pipe material & diameter (mm) from Google Earth Path name or notes */
export function inferPipeMetaFromName(
  name: string,
  description = ''
): { material: PipeMaterial; diameterMm: number } {
  const text = `${name} ${description}`.toLowerCase();

  let material: PipeMaterial = 'PVC';
  if (/\bhdpe\b/.test(text)) material = 'HDPE';
  else if (/\bupvc\b/.test(text)) material = 'UPVC';
  else if (/\b(gi|galvanized|steel|iron)\b/.test(text)) material = 'GI';
  else if (/\b(drip|lateral|inline|16\s*mm|12\s*mm)\b/.test(text)) material = 'Drip Lateral';
  else if (/\bpvc\b/.test(text)) material = 'PVC';

  let diameterMm = material === 'Drip Lateral' ? 16 : 63;
  const mmMatch = text.match(/(\d{2,3})\s*mm\b/);
  if (mmMatch) {
    const parsed = Number(mmMatch[1]);
    if (parsed >= 10 && parsed <= 600) diameterMm = parsed;
  } else {
    const inchMatch = text.match(/(\d(?:\.\d)?)\s*(?:inch|in|")/);
    if (inchMatch) {
      const inches = Number(inchMatch[1]);
      if (inches > 0 && inches <= 12) {
        diameterMm = Math.round(inches * 25.4);
      }
    }
  }

  return { material, diameterMm };
}

/**
 * Pure TypeScript KML parser compatible with Google Earth Desktop, Google Earth Web,
 * Google Earth Mobile, and QGIS exports. Runs cleanly in both Browser and Node/Vitest.
 */
export function parseKmlString(kmlText: string, sourceFilename = 'google-earth.kml'): KmlImportPreview {
  const trimmed = kmlText.trim();
  if (!trimmed || !/<kml\b/i.test(trimmed)) {
    throw new Error('File does not appear to be a valid Google Earth KML document.');
  }

  const placemarks = extractAllTagBlocks(trimmed, 'Placemark');
  if (placemarks.length === 0) {
    throw new Error('No Placemarks (Polygons, Paths, or Points) found inside this KML file.');
  }

  const polygons: ParsedKmlPolygon[] = [];
  const pipelines: ParsedKmlPipeline[] = [];
  const points: ParsedKmlPoint[] = [];
  let skippedCount = 0;

  for (const pm of placemarks) {
    const baseName = extractTagText(pm, 'name');
    const description = extractTagText(pm, 'description');

    const polyBlocks = extractAllTagBlocks(pm, 'Polygon');
    const lineBlocks = extractAllTagBlocks(pm, 'LineString');
    const pointBlocks = extractAllTagBlocks(pm, 'Point');
    const gxTrackBlocks = extractAllTagBlocks(pm, 'gx:Track');

    let matchedAny = false;

    polyBlocks.forEach((polyXml, idx) => {
      const outerRing = extractAllTagBlocks(polyXml, 'outerBoundaryIs')[0] ?? polyXml;
      const coordBlocks = extractAllTagBlocks(outerRing, 'coordinates');
      if (coordBlocks.length === 0) return;
      const coords = stripDuplicateClosingVertex(parseKmlCoordinateText(coordBlocks[0]));
      if (coords.length >= 3) {
        const areaSqMeters = polygonAreaSqMeters(coords);
        const suffix = polyBlocks.length > 1 ? ` (Part ${idx + 1})` : '';
        polygons.push({
          name: (baseName || `Earth Block ${polygons.length + 1}`) + suffix,
          description,
          coordinates: coords,
          areaSqMeters,
          areaAcres: sqMetersToAcres(areaSqMeters),
        });
        matchedAny = true;
      }
    });

    lineBlocks.forEach((lineXml, idx) => {
      const coordBlocks = extractAllTagBlocks(lineXml, 'coordinates');
      if (coordBlocks.length === 0) return;
      const coords = parseKmlCoordinateText(coordBlocks[0]);
      if (coords.length >= 2) {
        const suffix = lineBlocks.length > 1 ? ` (Seg ${idx + 1})` : '';
        const pipeName = (baseName || `Earth Pipeline ${pipelines.length + 1}`) + suffix;
        const meta = inferPipeMetaFromName(pipeName, description);
        pipelines.push({
          name: pipeName,
          description,
          coordinates: coords,
          lengthMeters: polylineLengthMeters(coords),
          inferredMaterial: meta.material,
          inferredDiameterMm: meta.diameterMm,
        });
        matchedAny = true;
      }
    });

    gxTrackBlocks.forEach((trackXml, idx) => {
      const gxCoords = extractAllTagBlocks(trackXml, 'gx:coord');
      const coords: LngLat[] = [];
      for (const item of gxCoords) {
        const parts = item.trim().split(/\s+/);
        if (parts.length >= 2) {
          const lng = Number(parts[0]);
          const lat = Number(parts[1]);
          if (Number.isFinite(lng) && Number.isFinite(lat)) {
            coords.push([Number(lng.toFixed(7)), Number(lat.toFixed(7))]);
          }
        }
      }
      if (coords.length >= 2) {
        const suffix = gxTrackBlocks.length > 1 ? ` (Track ${idx + 1})` : '';
        const pipeName = (baseName || `Earth Track ${pipelines.length + 1}`) + suffix;
        const meta = inferPipeMetaFromName(pipeName, description);
        pipelines.push({
          name: pipeName,
          description,
          coordinates: coords,
          lengthMeters: polylineLengthMeters(coords),
          inferredMaterial: meta.material,
          inferredDiameterMm: meta.diameterMm,
        });
        matchedAny = true;
      }
    });

    pointBlocks.forEach((ptXml, idx) => {
      const coordBlocks = extractAllTagBlocks(ptXml, 'coordinates');
      if (coordBlocks.length === 0) return;
      const coords = parseKmlCoordinateText(coordBlocks[0]);
      if (coords.length >= 1) {
        const suffix = pointBlocks.length > 1 ? ` #${idx + 1}` : '';
        const ptName = (baseName || `Earth Marker ${points.length + 1}`) + suffix;
        points.push({
          name: ptName,
          description,
          longitude: coords[0][0],
          latitude: coords[0][1],
          inferredAssetType: inferAssetTypeFromName(ptName, description),
        });
        matchedAny = true;
      }
    });

    if (!matchedAny) {
      skippedCount += 1;
    }
  }

  return {
    sourceFilename,
    polygons,
    pipelines,
    points,
    skippedCount,
  };
}

/**
 * Accepts either a plain .kml file or a zipped Google Earth .kmz archive.
 */
export async function parseKmlOrKmzFile(file: File): Promise<KmlImportPreview> {
  const lower = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const isZipMagic = bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;

  if (lower.endsWith('.kmz') || isZipMagic) {
    const zip = await JSZip.loadAsync(buffer);
    const kmlEntries = Object.values(zip.files).filter(
      (entry) => !entry.dir && entry.name.toLowerCase().endsWith('.kml')
    );
    if (kmlEntries.length === 0) {
      throw new Error('KMZ archive does not contain a .kml file.');
    }
    const primary =
      kmlEntries.find((e) => e.name.toLowerCase() === 'doc.kml') ?? kmlEntries[0];
    const kmlText = await primary.async('string');
    return parseKmlString(kmlText, file.name);
  }

  const decoder = new TextDecoder('utf-8');
  const text = decoder.decode(buffer);
  return parseKmlString(text, file.name);
}
