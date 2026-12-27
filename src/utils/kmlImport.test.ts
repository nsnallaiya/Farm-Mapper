import { describe, expect, it } from 'vitest';
import {
  inferAssetTypeFromName,
  inferPipeMetaFromName,
  parseKmlString,
} from './kmlImport';
import { isPointInPolygon } from './geodesy';

const SAMPLE_GOOGLE_EARTH_KML = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>NSN Estate Google Earth Export</name>
    <Folder>
      <name>Blocks</name>
      <Placemark>
        <name>Block A - North Coconut</name>
        <description><![CDATA[Marked on Google Earth Web]]></description>
        <Polygon>
          <outerBoundaryIs>
            <LinearRing>
              <coordinates>
                77.7968,11.2796,0 77.7989,11.2797,0 77.7990,11.2787,0 77.7967,11.2787,0 77.7968,11.2796,0
              </coordinates>
            </LinearRing>
          </outerBoundaryIs>
        </Polygon>
      </Placemark>
      <Placemark>
        <name>Block B - Maize</name>
        <MultiGeometry>
          <Polygon>
            <outerBoundaryIs>
              <LinearRing>
                <coordinates>
                  77.7967,11.2786,0 77.7990,11.2786,0 77.7991,11.2779,0 77.7972,11.2777,0 77.7967,11.2786,0
                </coordinates>
              </LinearRing>
            </outerBoundaryIs>
          </Polygon>
        </MultiGeometry>
      </Placemark>
    </Folder>
    <Folder>
      <name>Pipelines</name>
      <Placemark>
        <name>North Mainline 90mm PVC</name>
        <LineString>
          <coordinates>77.7973,11.2792,0 77.7982,11.2793,0 77.7987,11.2793,0</coordinates>
        </LineString>
      </Placemark>
      <Placemark>
        <name>South Submain 63mm HDPE</name>
        <LineString>
          <coordinates>77.7975,11.2791,0 77.7984,11.2783,0</coordinates>
        </LineString>
      </Placemark>
    </Folder>
    <Folder>
      <name>Assets</name>
      <Placemark>
        <name>GV-1 North</name>
        <Point>
          <coordinates>77.7980,11.2792,0</coordinates>
        </Point>
      </Placemark>
      <Placemark>
        <name>Main Open Well</name>
        <Point>
          <coordinates>77.7973,11.2792,0</coordinates>
        </Point>
      </Placemark>
    </Folder>
  </Document>
</kml>`;

describe('Google Earth KML parser & spatial block association', () => {
  it('parses polygons (including MultiGeometry), pipelines, and points with areas and lengths', () => {
    const parsed = parseKmlString(SAMPLE_GOOGLE_EARTH_KML, 'nsn-estate.kml');
    expect(parsed.polygons).toHaveLength(2);
    expect(parsed.polygons[0].name).toBe('Block A - North Coconut');
    expect(parsed.polygons[0].areaAcres).toBeGreaterThan(4);
    expect(parsed.polygons[0].areaAcres).toBeLessThan(9);

    expect(parsed.pipelines).toHaveLength(2);
    expect(parsed.pipelines[0].inferredMaterial).toBe('PVC');
    expect(parsed.pipelines[0].inferredDiameterMm).toBe(90);
    expect(parsed.pipelines[0].lengthMeters).toBeGreaterThan(130);
    expect(parsed.pipelines[1].inferredMaterial).toBe('HDPE');
    expect(parsed.pipelines[1].inferredDiameterMm).toBe(63);

    expect(parsed.points).toHaveLength(2);
    expect(parsed.points[0].inferredAssetType).toBe('gate_valve');
    expect(parsed.points[1].inferredAssetType).toBe('open_well');
  });

  it('detects whether a marked gate valve sits inside an imported Google Earth block', () => {
    const parsed = parseKmlString(SAMPLE_GOOGLE_EARTH_KML);
    const blockA = parsed.polygons[0].coordinates;
    // GV-1 (77.7980, 11.2792) is inside Block A
    expect(isPointInPolygon([77.798, 11.2792], blockA)).toBe(true);
    // Point far south is outside Block A
    expect(isPointInPolygon([77.798, 11.277], blockA)).toBe(false);
  });

  it('infers irrigation asset types and pipe metadata accurately', () => {
    expect(inferAssetTypeFromName('Solenoid Valve 5')).toBe('solenoid_valve');
    expect(inferAssetTypeFromName('10HP Submersible Pump')).toBe('pump');
    expect(inferAssetTypeFromName('Backup Borewell')).toBe('borewell');
    expect(inferPipeMetaFromName('Drip Lateral 16mm')).toEqual({
      material: 'Drip Lateral',
      diameterMm: 16,
    });
  });

  it('throws cleanly on invalid KML content', () => {
    expect(() => parseKmlString('not xml')).toThrow();
    expect(() => parseKmlString('<kml><Document></Document></kml>')).toThrow();
  });
});
