# NSN Farm Mapper (v1.1)

Dedicated local-first **iPhone Safari PWA** and desktop web application for hybrid **Google Earth (KML/KMZ) + iPhone GPS** farm block surveying, irrigation infrastructure mapping, pipeline routing, drone photograph cataloguing, and open-source satellite inspection.

## What's New in v1.1
- **Google Earth KML & KMZ Upload**: Mark farm block polygons, pipeline paths, and point pins in Google Earth Desktop, Web, or iOS and upload the `.kml` or `.kmz` file directly into NSN Farm Mapper.
- **Automatic Acreage, Cents & Pipe Metadata**: Computes geodesic area (Acres, Cents, Hectares) for every uploaded block and geodesic length (m / ft) for every pipeline, auto-detecting pipe material/diameter (e.g., `"Mainline 90mm PVC"`) and asset type (e.g., `"GV-1"` → Gate Valve).
- **Point-in-Polygon Block Detection**: Once Google Earth blocks are loaded, marking a Gate Valve, Solenoid, Pump, or Open Well by map tap or live iPhone GPS automatically detects and tags which Farm Block it sits inside.
- **Open-Source Satellite Imagery Layers & Portals**:
  - In-map layers: **Esri High-Res Satellite**, **Satellite + Labels Hybrid**, **EOX Sentinel-2 Cloudless 2025 (Open Source 10 m)**, **OpenTopoMap SRTM Contours (Open Source)**, and **OpenStreetMap Street**.
  - 1-tap coordinate deep-links to **ESA Copernicus Browser (live 5-day Sentinel-2 + NDVI/NDWI)**, **NASA Worldview**, **Google Earth Web**, and **ISRO Bhuvan 2D**.

## Deploy to GitHub Pages
1. Extract `nsn-farm-mapper-v3.zip` and upload the contents inside `nsn-farm-mapper/` to your GitHub repository root.
2. In GitHub: **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. Push to `main`. GitHub Actions runs `npm run typecheck`, `npm test`, `npm run build`, and deploys automatically.
