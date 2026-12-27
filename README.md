# NSN Farm Mapper (v1.0)

Dedicated local-first **iPhone Safari PWA** and desktop web application for farm boundary surveying, irrigation infrastructure mapping, pipeline routing, drone photograph cataloguing, and open GIS exchange (GeoJSON & KML).

## Key Features
- **NSN Estate Branding & Coat of Arms**: Integrated heraldic crest (`nsn-crest-banner.png`, `nsn-crest.png`, and iOS `apple-touch-icon.png`), Royal Navy & Antique Gold heritage palette, sunlight-readable field cards.
- **Local-First IndexedDB (Dexie)**: Full offline persistence on-device with UUIDs, revision counters, timestamps, and sync-ready metadata (`EPSG:4326` WGS84 + dynamic UTM zone calculation).
- **Foreground GPS Boundary Walk**: Live accuracy badge, Screen Wake Lock, pause/resume, distance-filtered auto-capture, manual vertex drop, desktop walk simulator, and vertex editor.
- **Interactive Leaflet Map**: Esri World Imagery (Satellite) & OpenStreetMap (Street) layers, custom color-coded irrigation markers, tap-to-draw pipelines, tap-to-draw boundaries, and tap-to-place assets.
- **Drone Photographs + EXIF GPS Extraction**: Automatic pure-TypeScript JPEG EXIF GPS/Date parser with image compression for safe iOS storage; photos without GPS stay cleanly in the library without creating false map pins.
- **GIS Exchange & Backup**: RFC 7946 GeoJSON export/import, Google Earth/QGIS KML export, and schema-validated versioned JSON backup/restore.
- **Bilingual UI**: Full English and Tamil (`தமிழ்`) interface toggle.

## Deploy to GitHub Pages
1. Create a new GitHub repository (e.g., `nsn-farm-mapper`).
2. Extract `nsn-farm-mapper-v1.zip` and upload **the contents inside `nsn-farm-mapper/`** to the root of your repository so `package.json`, `index.html`, `src/`, `public/`, and `.github/` sit at the repo root.
3. In GitHub: go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. Push to `main` (or trigger the workflow in the **Actions** tab). GitHub Actions will run `npm run typecheck`, `npm test`, `npm run build`, and publish automatically to `https://<username>.github.io/<repo>/`.
5. Open the HTTPS URL in **iPhone Safari → Share → Add to Home Screen** to install with the NSN Coat of Arms icon.

## Local Development
```bash
npm install
npm run typecheck
npm test
npm run dev
```
