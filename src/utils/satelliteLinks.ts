import { BasemapType } from '../types/models';

export interface BasemapConfig {
  id: BasemapType;
  label: string;
  shortLabel: string;
  isOpenSource: boolean;
  licenseNote: string;
  resolutionNote: string;
  tileUrl: string;
  overlayUrl?: string;
  attribution: string;
  maxNativeZoom: number;
  maxZoom: number;
}

export const BASEMAP_CONFIGS: Record<BasemapType, BasemapConfig> = {
  esri_satellite: {
    id: 'esri_satellite',
    label: 'Esri High-Res Satellite',
    shortLabel: 'HD Sat',
    isOpenSource: false,
    licenseNote: 'Free Esri World Imagery tiles (attribution required)',
    resolutionNote: '0.3–1 m detail — best for spotting trees, bunds & wells',
    tileUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
    maxNativeZoom: 19,
    maxZoom: 20,
  },
  esri_hybrid: {
    id: 'esri_hybrid',
    label: 'Satellite + Road Labels',
    shortLabel: 'Hybrid',
    isOpenSource: false,
    licenseNote: 'Esri World Imagery + Reference Labels',
    resolutionNote: 'High-res imagery with villages & roads overlaid',
    tileUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery & Labels © Esri',
    maxNativeZoom: 19,
    maxZoom: 20,
  },
  sentinel2: {
    id: 'sentinel2',
    label: 'Sentinel-2 Cloudless (Open Source)',
    shortLabel: 'Sentinel-2',
    isOpenSource: true,
    licenseNote: 'CC BY-NC-SA 4.0 — ESA Copernicus / EOX 2025 mosaic',
    resolutionNote: '10 m open-source satellite mosaic (cloud-free)',
    tileUrl:
      'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg',
    attribution:
      'Sentinel-2 cloudless 2025 by EOX IT Services GmbH (Contains modified Copernicus Sentinel data)',
    maxNativeZoom: 14,
    maxZoom: 20,
  },
  opentopo: {
    id: 'opentopo',
    label: 'OpenTopoMap Contours (Open Source)',
    shortLabel: 'Topo',
    isOpenSource: true,
    licenseNote: 'CC-BY-SA — SRTM Elevation Contours + OpenStreetMap',
    resolutionNote: 'Terrain elevation & slope contours for pipeline planning',
    tileUrl: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: © OpenStreetMap contributors, SRTM | Style: © OpenTopoMap (CC-BY-SA)',
    maxNativeZoom: 17,
    maxZoom: 20,
  },
  osm_street: {
    id: 'osm_street',
    label: 'OpenStreetMap Street (Open Source)',
    shortLabel: 'OSM',
    isOpenSource: true,
    licenseNote: 'ODbL — OpenStreetMap contributors',
    resolutionNote: 'Roads, canals & local landmarks',
    tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
    maxNativeZoom: 19,
    maxZoom: 20,
  },
};

export const BASEMAP_ORDER: BasemapType[] = [
  'esri_satellite',
  'esri_hybrid',
  'sentinel2',
  'opentopo',
  'osm_street',
];

export interface SatellitePortalLink {
  id: string;
  name: string;
  badge: string;
  description: string;
  url: string;
}

export function buildSatelliteInspectorLinks(lat: number, lng: number): SatellitePortalLink[] {
  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  const pad = 0.025;
  const bbox = `${(lng - pad).toFixed(5)},${(lat - pad).toFixed(5)},${(lng + pad).toFixed(5)},${(
    lat + pad
  ).toFixed(5)}`;

  return [
    {
      id: 'copernicus',
      name: 'ESA Copernicus Browser (Sentinel-2)',
      badge: 'Open Source • 10m • 5-Day + NDVI',
      description:
        'View the newest cloud-free Sentinel-2 satellite passes, crop vigor (NDVI), and soil/canopy moisture (NDWI) for these exact coordinates.',
      url: `https://browser.dataspace.copernicus.eu/?zoom=16&lat=${latStr}&lng=${lngStr}`,
    },
    {
      id: 'nasa_worldview',
      name: 'NASA Worldview (MODIS / VIIRS)',
      badge: 'Public Domain • Daily Archive',
      description:
        'Open-access NASA Earthdata imagery archive for rainfall, land surface temperature, and multi-year historical comparison.',
      url: `https://worldview.earthdata.nasa.gov/?v=${bbox}`,
    },
    {
      id: 'google_earth',
      name: 'Google Earth Web (Mark Blocks & Pipes)',
      badge: 'KML / KMZ Authoring',
      description:
        'Jump straight to this farm in Google Earth to trace block polygons or pipeline paths, export KML/KMZ, and upload back into NSN Farm Mapper.',
      url: `https://earth.google.com/web/@${latStr},${lngStr},200a,900d,35y,0h,0t,0r`,
    },
    {
      id: 'isro_bhuvan',
      name: 'ISRO Bhuvan 2D (Indian Satellite Portal)',
      badge: 'ISRO • LISS-IV / Cartosat',
      description:
        'Indian space agency open imagery portal. Use "Copy Coordinates" below to jump directly to your estate inside Bhuvan.',
      url: 'https://bhuvan-app1.nrsc.gov.in/bhuvan2d/bhuvan/bhuvan2d.php',
    },
  ];
}
