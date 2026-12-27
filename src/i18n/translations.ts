import { AssetType, Language } from '../types/models';

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  tabs: {
    dashboard: string;
    map: string;
    farms: string;
    assets: string;
    pipelines: string;
    photos: string;
    reports: string;
    settings: string;
    more: string;
  };
  status: {
    online: string;
    offline: string;
    gpsWaiting: string;
    gpsDenied: string;
    gpsActive: string;
    noFarmSelected: string;
  };
  dashboard: {
    estateOverview: string;
    registeredFarms: string;
    mappedAcreage: string;
    farmBlocks: string;
    infrastructureCount: string;
    pipelineLength: string;
    dronePhotos: string;
    quickActions: string;
    newFarm: string;
    importGoogleEarth: string;
    startGpsWalk: string;
    openMap: string;
    addAsset: string;
    drawPipeline: string;
    fieldAdvisoryTitle: string;
    fieldAdvisoryBody: string;
    loadSample: string;
  };
  farms: {
    title: string;
    createFarm: string;
    farmName: string;
    notes: string;
    saveFarm: string;
    selectFarm: string;
    active: string;
    farmBlocksTitle: string;
    noBlocksYet: string;
    importEarthBtn: string;
    gpsBoundaryWalk: string;
    startWalk: string;
    pauseWalk: string;
    resumeWalk: string;
    recordPoint: string;
    simulateWalk: string;
    undoPoint: string;
    finishSavePolygon: string;
    clearDraft: string;
    minThreePoints: string;
    vertices: string;
    areaAcres: string;
    areaCents: string;
    areaHectares: string;
    fieldChecklist: string;
    deleteConfirm: string;
  };
  earthImport: {
    title: string;
    subtitle: string;
    howToTitle: string;
    chooseFile: string;
    polygonsFound: string;
    pipelinesFound: string;
    pointsFound: string;
    importAsBlocks: string;
    alsoSetOuterBoundary: string;
    importNow: string;
    close: string;
    noActiveFarm: string;
  };
  map: {
    layers: string;
    satellitePortals: string;
    importEarth: string;
    recenterFarm: string;
    recenterGps: string;
    drawPipeline: string;
    drawBlock: string;
    drawBoundary: string;
    placeAsset: string;
    cancelMode: string;
    tapToDrawHint: string;
    tapToPlaceAssetHint: string;
    cadastralDisclaimer: string;
    copyCoords: string;
    copied: string;
  };
  assets: {
    title: string;
    addAsset: string;
    name: string;
    type: string;
    latitude: string;
    longitude: string;
    zoneGroup: string;
    notes: string;
    captureGps: string;
    saveAsset: string;
    allTypes: string;
    noAssets: string;
    insideBlock: string;
    types: Record<AssetType, string>;
  };
  pipelines: {
    title: string;
    addPipeline: string;
    drawOnMap: string;
    importFromEarth: string;
    name: string;
    material: string;
    diameterMm: string;
    length: string;
    vertices: string;
    notes: string;
    noPipelines: string;
  };
  photos: {
    title: string;
    importPhotos: string;
    exifGpsPinned: string;
    manualGpsPinned: string;
    libraryOnly: string;
    noPhotos: string;
    exifNotice: string;
    assignGps: string;
  };
  reports: {
    title: string;
    exportGeoJson: string;
    exportKml: string;
    importGeoJson: string;
    importKmlKmz: string;
    printReport: string;
    gisExchange: string;
    summary: string;
    importSuccess: string;
    importError: string;
  };
  settings: {
    title: string;
    language: string;
    basemap: string;
    backupRestore: string;
    downloadBackup: string;
    restoreBackup: string;
    storageDisclosureTitle: string;
    storageDisclosureBody: string;
    cloudStatusTitle: string;
    cloudStatusBody: string;
    sampleDataTitle: string;
    loadSampleBtn: string;
    resetAllBtn: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appTitle: 'NSN Farm Mapper',
    appSubtitle: 'Estate Survey & Irrigation GIS',
    tabs: {
      dashboard: 'Home',
      map: 'Map',
      farms: 'Survey',
      assets: 'Assets',
      pipelines: 'Pipes',
      photos: 'Drone',
      reports: 'GIS',
      settings: 'Settings',
      more: 'More',
    },
    status: {
      online: 'Online',
      offline: 'Offline',
      gpsWaiting: 'GPS Idle',
      gpsDenied: 'GPS Denied',
      gpsActive: 'GPS',
      noFarmSelected: 'Select Farm',
    },
    dashboard: {
      estateOverview: 'NSN Estate Survey Overview',
      registeredFarms: 'Farms',
      mappedAcreage: 'Mapped Acres',
      farmBlocks: 'Blocks',
      infrastructureCount: 'Assets',
      pipelineLength: 'Pipelines',
      dronePhotos: 'Drone Photos',
      quickActions: 'Field Quick Actions',
      newFarm: 'New Farm',
      importGoogleEarth: 'Import Google Earth (KML/KMZ)',
      startGpsWalk: 'GPS Boundary Walk',
      openMap: 'Open Farm Map',
      addAsset: 'Log Gate Valve / Asset',
      drawPipeline: 'Draw Pipeline',
      fieldAdvisoryTitle: 'Hybrid Google Earth + iPhone GPS Workflow',
      fieldAdvisoryBody:
        'Trace large estate blocks & pipelines in Google Earth (.kml/.kmz) for crisp visual alignment, upload them here for instant acreage & length calculation, then use iPhone GPS or map taps to mark Gate Valves, Solenoids, and Wells inside each block.',
      loadSample: 'Load NSN Farms Sample Estate',
    },
    farms: {
      title: 'Farms, Blocks & GPS Survey',
      createFarm: 'Create New Farm',
      farmName: 'Farm / Estate Name',
      notes: 'Survey Notes (Soil, Canal, Crops)',
      saveFarm: 'Save Farm',
      selectFarm: 'Select',
      active: 'Active Farm',
      farmBlocksTitle: 'Mapped Farm Blocks (Google Earth / Drawn)',
      noBlocksYet:
        'No sub-blocks mapped yet. Upload a Google Earth KML/KMZ file or draw blocks on the Map tab.',
      importEarthBtn: 'Upload Google Earth (KML/KMZ)',
      gpsBoundaryWalk: 'Foreground GPS Boundary Walk',
      startWalk: 'Start GPS Walk',
      pauseWalk: 'Pause',
      resumeWalk: 'Resume',
      recordPoint: 'Mark Vertex Here',
      simulateWalk: 'Simulate Walk',
      undoPoint: 'Undo',
      finishSavePolygon: 'Finish & Save Boundary',
      clearDraft: 'Clear',
      minThreePoints: 'At least 3 vertices are required to close a farm polygon.',
      vertices: 'Vertices',
      areaAcres: 'Acres',
      areaCents: 'Cents',
      areaHectares: 'Hectares',
      fieldChecklist: 'Field Survey Checklist',
      deleteConfirm: 'Delete this farm and all its blocks, assets, pipelines, and photos?',
    },
    earthImport: {
      title: 'Import Google Earth KML / KMZ',
      subtitle:
        'Upload Polygons (farm blocks), Paths (pipelines), and Pins (wells/valves) marked in Google Earth Desktop, Web, or iOS.',
      howToTitle: 'Quick Google Earth Workflow',
      chooseFile: 'Select .kml or .kmz File',
      polygonsFound: 'Block Polygons Detected',
      pipelinesFound: 'Pipeline Paths Detected',
      pointsFound: 'Point Markers Detected',
      importAsBlocks: 'Save polygons as color-coded Farm Blocks (calculates Acres & Cents)',
      alsoSetOuterBoundary: 'Also set largest polygon as Main Farm Outer Boundary',
      importNow: 'Import into Farm & View Map',
      close: 'Close',
      noActiveFarm: 'Please create or select a farm before importing a Google Earth file.',
    },
    map: {
      layers: 'Layers',
      satellitePortals: 'Open-Source Satellite',
      importEarth: 'KML/KMZ',
      recenterFarm: 'Fit Farm',
      recenterGps: 'My GPS',
      drawPipeline: 'Draw Pipe',
      drawBlock: 'Draw Block',
      drawBoundary: 'Outer Boundary',
      placeAsset: 'Mark Valve/Asset',
      cancelMode: 'Cancel',
      tapToDrawHint: 'Tap map to add vertices (2+ for pipeline, 3+ for block/boundary).',
      tapToPlaceAssetHint: 'Tap inside any block to mark a Gate Valve, Well, Solenoid, or Pump.',
      cadastralDisclaimer:
        'Operational farm mapping only — not a legal cadastral land survey certification.',
      copyCoords: 'Copy Coordinates',
      copied: 'Copied!',
    },
    assets: {
      title: 'Irrigation & Farm Infrastructure',
      addAsset: 'Add Infrastructure Asset',
      name: 'Asset Name (e.g., Gate Valve 1)',
      type: 'Asset Type',
      latitude: 'Latitude (WGS84)',
      longitude: 'Longitude (WGS84)',
      zoneGroup: 'Block / Irrigation Zone (auto-detected if inside a block)',
      notes: 'Notes (HP, depth, make/model)',
      captureGps: 'Capture Current GPS Fix',
      saveAsset: 'Save Asset',
      allTypes: 'All Types',
      noAssets: 'No infrastructure assets logged for this farm yet.',
      insideBlock: 'Detected inside block',
      types: {
        open_well: 'Open Well',
        borewell: 'Borewell',
        pump: 'Pump / Motor',
        gate_valve: 'Gate Valve',
        solenoid_valve: 'Solenoid Valve',
        junction: 'Pipe Junction',
        tank: 'Water Tank / Sump',
        filter: 'Drip Filter Unit',
        other: 'Other Asset',
      },
    },
    pipelines: {
      title: 'Irrigation Pipelines',
      addPipeline: 'Add Pipeline',
      drawOnMap: 'Draw on Map',
      importFromEarth: 'Upload KML / KMZ',
      name: 'Pipeline Name (e.g., Mainline North)',
      material: 'Pipe Material',
      diameterMm: 'Nominal Diameter (mm)',
      length: 'Geodesic Length',
      vertices: 'Vertices',
      notes: 'Notes (Pressure rating, trench depth)',
      noPipelines:
        'No pipelines mapped yet. Upload paths from Google Earth (KML/KMZ) or draw directly on the map.',
    },
    photos: {
      title: 'Drone & Field Photographs',
      importPhotos: 'Import Drone / Field Photos',
      exifGpsPinned: 'EXIF GPS Pinned',
      manualGpsPinned: 'Manual GPS Pin',
      libraryOnly: 'Library Only (No GPS)',
      noPhotos: 'No photographs imported for this farm yet.',
      exifNotice:
        'JPEG EXIF GPS coordinates are extracted when embedded (e.g., DJI Mini 2 originals). Images without GPS stay safely in the local photo library without creating false map pins.',
      assignGps: 'Tag Current GPS',
    },
    reports: {
      title: 'Reports & GIS Exchange',
      exportGeoJson: 'Export GeoJSON (.geojson)',
      exportKml: 'Export Google Earth KML (.kml)',
      importGeoJson: 'Import GeoJSON',
      importKmlKmz: 'Import Google Earth (KML/KMZ)',
      printReport: 'Print Field Summary',
      gisExchange: 'GIS Data Exchange (WGS84 / EPSG:4326)',
      summary: 'Active Farm Survey Summary',
      importSuccess: 'GeoJSON imported successfully.',
      importError: 'Invalid or unsupported GeoJSON file.',
    },
    settings: {
      title: 'Settings, Backup & Storage',
      language: 'Language / மொழி',
      basemap: 'Default Map / Satellite Layer',
      backupRestore: 'Local JSON Backup & Restore',
      downloadBackup: 'Download Full JSON Backup',
      restoreBackup: 'Restore from JSON Backup',
      storageDisclosureTitle: 'Local-First Storage & iOS Eviction Warning',
      storageDisclosureBody:
        'All farm boundaries, Google Earth blocks, assets, pipelines, and photos are stored exclusively in browser IndexedDB on this device. Safari/iOS may clear site storage if unused or low on disk space. Always keep external JSON backups in iCloud Drive or Files.',
      cloudStatusTitle: 'Cloud Sync & RTK GNSS Status (v1.1)',
      cloudStatusBody:
        'Cloud sync is inactive in v1.1. Every record carries UUID, revision, and sync metadata ready for future Row-Level-Security sync and external RTK GNSS receivers.',
      sampleDataTitle: 'Sample Estate & Reset',
      loadSampleBtn: 'Load NSN Farms Sample Estate',
      resetAllBtn: 'Clear All Local Data',
    },
  },
  ta: {
    appTitle: 'NSN பண்ணை வரைபடம்',
    appSubtitle: 'பண்ணை அளவீடு & நீர்ப்பாசன GIS',
    tabs: {
      dashboard: 'முகப்பு',
      map: 'வரைபடம்',
      farms: 'அளவீடு',
      assets: 'சொத்துகள்',
      pipelines: 'குழாய்கள்',
      photos: 'ட்ரோன்',
      reports: 'GIS',
      settings: 'அமைப்புகள்',
      more: 'மேலும்',
    },
    status: {
      online: 'இணையம் உண்டு',
      offline: 'இணையம் இல்லை',
      gpsWaiting: 'GPS காத்திருப்பு',
      gpsDenied: 'GPS அனுமதி இல்லை',
      gpsActive: 'GPS',
      noFarmSelected: 'பண்ணை தேர்வு',
    },
    dashboard: {
      estateOverview: 'NSN பண்ணை அளவீட்டு சுருக்கம்',
      registeredFarms: 'பண்ணைகள்',
      mappedAcreage: 'மொத்த ஏக்கர்',
      farmBlocks: 'பிளாக்குகள்',
      infrastructureCount: 'கட்டமைப்புகள்',
      pipelineLength: 'குழாய் நீளம்',
      dronePhotos: 'ட்ரோன் படங்கள்',
      quickActions: 'விரைவு செயல்கள்',
      newFarm: 'புதிய பண்ணை',
      importGoogleEarth: 'Google Earth (KML/KMZ) பதிவேற்று',
      startGpsWalk: 'GPS எல்லை நடை',
      openMap: 'வரைபடம் திற',
      addAsset: 'வால்வு / சொத்து சேர்',
      drawPipeline: 'குழாய் வரை',
      fieldAdvisoryTitle: 'Google Earth + iPhone GPS கலப்பு முறை',
      fieldAdvisoryBody:
        'பெரிய பண்ணை பிளாக்குகள் மற்றும் குழாய்களை Google Earth-இல் (.kml/.kmz) குறித்து இங்கு பதிவேற்றவும்; பரப்பளவு தானாக கணக்கிடப்படும். பிறகு வரைபடத்தில் அல்லது GPS மூலம் கேட் வால்வு, கிணறு ஆகியவற்றை குறிக்கலாம்.',
      loadSample: 'NSN மாதிரி பண்ணை ஏற்று',
    },
    farms: {
      title: 'பண்ணைகள், பிளாக்குகள் & GPS அளவீடு',
      createFarm: 'புதிய பண்ணை உருவாக்கு',
      farmName: 'பண்ணை பெயர்',
      notes: 'குறிப்புகள் (மண், வாய்க்கால், பயிர்)',
      saveFarm: 'பண்ணை சேமி',
      selectFarm: 'தேர்வு',
      active: 'செயலில் உள்ள பண்ணை',
      farmBlocksTitle: 'பண்ணை பிளாக்குகள் (Google Earth / வரைபடம்)',
      noBlocksYet:
        'இன்னும் பிளாக்குகள் இல்லை. Google Earth KML/KMZ கோப்பை பதிவேற்றவும் அல்லது வரைபடத்தில் வரையவும்.',
      importEarthBtn: 'Google Earth (KML/KMZ) பதிவேற்று',
      gpsBoundaryWalk: 'நேரடி GPS எல்லை நடை',
      startWalk: 'GPS நடை தொடங்கு',
      pauseWalk: 'இடைநிறுத்து',
      resumeWalk: 'தொடர்',
      recordPoint: 'இங்கு புள்ளி குறி',
      simulateWalk: 'மாதிரி நடை',
      undoPoint: 'பின்செல்',
      finishSavePolygon: 'எல்லை முடித்து சேமி',
      clearDraft: 'அழி',
      minThreePoints: 'பண்ணை எல்லையை மூட குறைந்தது 3 புள்ளிகள் தேவை.',
      vertices: 'புள்ளிகள்',
      areaAcres: 'ஏக்கர்',
      areaCents: 'சென்ட்',
      areaHectares: 'ஹெக்டேர்',
      fieldChecklist: 'கள அளவீட்டு சரிபார்ப்பு',
      deleteConfirm: 'இந்த பண்ணை மற்றும் இணைக்கப்பட்ட அனைத்து தரவுகளையும் நீக்கவா?',
    },
    earthImport: {
      title: 'Google Earth KML / KMZ பதிவேற்றம்',
      subtitle:
        'Google Earth-இல் குறிக்கப்பட்ட பண்ணை பிளாக்குகள், குழாய் பாதைகள் மற்றும் புள்ளிகளை இங்கு பதிவேற்றவும்.',
      howToTitle: 'Google Earth எளிய வழிமுறை',
      chooseFile: '.kml அல்லது .kmz கோப்பைத் தேர்ந்தெடு',
      polygonsFound: 'கண்டறியப்பட்ட பிளாக்குகள்',
      pipelinesFound: 'கண்டறியப்பட்ட குழாய் பாதைகள்',
      pointsFound: 'கண்டறியப்பட்ட புள்ளிகள்',
      importAsBlocks: 'வண்ண பிளாக்குகளாக சேமி (ஏக்கர் & சென்ட் தானாக கணக்கிடப்படும்)',
      alsoSetOuterBoundary: 'மிகப்பெரிய பகுதியை முதன்மை பண்ணை எல்லையாக அமை',
      importNow: 'சேமித்து வரைபடத்தில் பார்',
      close: 'மூடு',
      noActiveFarm: 'முதலில் ஒரு பண்ணையை உருவாக்கவும் அல்லது தேர்வு செய்யவும்.',
    },
    map: {
      layers: 'அடுக்குகள்',
      satellitePortals: 'திறந்த மூல செயற்கைக்கோள்',
      importEarth: 'KML/KMZ',
      recenterFarm: 'பண்ணை காட்டு',
      recenterGps: 'என் GPS',
      drawPipeline: 'குழாய் வரை',
      drawBlock: 'பிளாக் வரை',
      drawBoundary: 'வெளி எல்லை',
      placeAsset: 'வால்வு / சொத்து வை',
      cancelMode: 'ரத்து',
      tapToDrawHint: 'புள்ளிகளைச் சேர்க்க வரைபடத்தைத் தட்டவும் (குழாய் 2+, பிளாக் 3+).',
      tapToPlaceAssetHint: 'கேட் வால்வு, கிணறு அல்லது பம்ப் வைக்க பிளாக்கின் உள்ளே தட்டவும்.',
      cadastralDisclaimer:
        'பண்ணை நிர்வாக வரைபடம் மட்டுமே — சட்டப்பூர்வ நில அளவீட்டு சான்று அல்ல.',
      copyCoords: 'ஆயத்தொலைவு நகலெடு',
      copied: 'நகலெடுக்கப்பட்டது!',
    },
    assets: {
      title: 'நீர்ப்பாசன கட்டமைப்புகள்',
      addAsset: 'புதிய கட்டமைப்பு சேர்',
      name: 'சொத்து பெயர் (எ.கா: கேட் வால்வு 1)',
      type: 'வகை',
      latitude: 'அட்சரேகை (Lat)',
      longitude: 'தீர்க்கரேகை (Lng)',
      zoneGroup: 'பிளாக் / நீர்ப்பாசன மண்டலம்',
      notes: 'குறிப்புகள் (HP, ஆழம், மாடல்)',
      captureGps: 'தற்போதைய GPS எடு',
      saveAsset: 'சேமி',
      allTypes: 'அனைத்தும்',
      noAssets: 'இந்த பண்ணையில் இன்னும் கட்டமைப்புகள் சேர்க்கப்படவில்லை.',
      insideBlock: 'கண்டறியப்பட்ட பிளாக்',
      types: {
        open_well: 'திறந்தவெளி கிணறு',
        borewell: 'ஆழ்துளை கிணறு',
        pump: 'பம்ப் / மோட்டார்',
        gate_valve: 'கேட் வால்வு',
        solenoid_valve: 'சோலனாய்டு வால்வு',
        junction: 'குழாய் இணைப்பு',
        tank: 'நீர் தொட்டி',
        filter: 'சொட்டுநீர் வடிகட்டி',
        other: 'மற்றவை',
      },
    },
    pipelines: {
      title: 'நீர்ப்பாசன குழாய்கள்',
      addPipeline: 'குழாய் சேர்',
      drawOnMap: 'வரைபடத்தில் வரை',
      importFromEarth: 'KML / KMZ பதிவேற்று',
      name: 'குழாய் பெயர்',
      material: 'குழாய் வகை',
      diameterMm: 'விட்டம் (மி.மீ)',
      length: 'மொத்த நீளம்',
      vertices: 'புள்ளிகள்',
      notes: 'குறிப்புகள்',
      noPipelines:
        'இன்னும் குழாய்கள் இல்லை. Google Earth-இல் குழாய் பாதை வரைந்து KML/KMZ பதிவேற்றவும் அல்லது வரைபடத்தில் வரையவும்.',
    },
    photos: {
      title: 'ட்ரோன் & கள புகைப்படங்கள்',
      importPhotos: 'ட்ரோன் படங்கள் பதிவேற்று',
      exifGpsPinned: 'EXIF GPS இணைக்கப்பட்டது',
      manualGpsPinned: 'கைமுறை GPS',
      libraryOnly: 'பட நூலகம் மட்டும் (GPS இல்லை)',
      noPhotos: 'இன்னும் புகைப்படங்கள் பதிவேற்றப்படவில்லை.',
      exifNotice:
        'JPEG EXIF GPS தரவு இருந்தால் (எ.கா: DJI Mini 2) தானாக வரைபடத்தில் குறிக்கப்படும். GPS இல்லாத படங்கள் நூலகத்தில் மட்டும் பாதுகாப்பாக சேமிக்கப்படும்.',
      assignGps: 'தற்போதைய GPS இணை',
    },
    reports: {
      title: 'அறிக்கைகள் & GIS பரிமாற்றம்',
      exportGeoJson: 'GeoJSON பதிவிறக்கு',
      exportKml: 'Google Earth KML பதிவிறக்கு',
      importGeoJson: 'GeoJSON உள்ளிடு',
      importKmlKmz: 'Google Earth (KML/KMZ) உள்ளிடு',
      printReport: 'அறிக்கை அச்சிடு',
      gisExchange: 'GIS தரவு பரிமாற்றம் (WGS84 / EPSG:4326)',
      summary: 'பண்ணை அளவீட்டு சுருக்கம்',
      importSuccess: 'GeoJSON வெற்றிகரமாக உள்ளிடப்பட்டது.',
      importError: 'தவறான அல்லது ஆதரிக்கப்படாத GeoJSON கோப்பு.',
    },
    settings: {
      title: 'அமைப்புகள், காப்புப் பிரதி & சேமிப்பு',
      language: 'மொழி / Language',
      basemap: 'இயல்புநிலை வரைபடம் / செயற்கைக்கோள்',
      backupRestore: 'JSON காப்புப் பிரதி & மீட்டெடுப்பு',
      downloadBackup: 'முழு JSON காப்புப் பிரதி பதிவிறக்கு',
      restoreBackup: 'JSON காப்புப் பிரதியிலிருந்து மீட்டெடு',
      storageDisclosureTitle: 'உள்ளூர் சேமிப்பு & iOS எச்சரிக்கை',
      storageDisclosureBody:
        'அனைத்து பண்ணை தரவுகளும் இந்த சாதனத்தின் IndexedDB-இல் மட்டுமே சேமிக்கப்படுகின்றன. Safari/iOS சேமிப்பை நீக்க வாய்ப்புள்ளதால் iCloud Drive-இல் JSON காப்புப் பிரதி வைக்கவும்.',
      cloudStatusTitle: 'மேக ஒத்திசைவு & RTK நிலை (v1.1)',
      cloudStatusBody:
        'v1.1-இல் கிளவுட் சிங்க் செயலற்றது. எதிர்கால பாதுகாப்பான கிளவுட் சிங்க் மற்றும் RTK GNSS-க்கு தேவையான UUID மற்றும் பதிப்புத் தரவுகள் தயாராக உள்ளன.',
      sampleDataTitle: 'மாதிரி தரவு & மீட்டமைப்பு',
      loadSampleBtn: 'NSN மாதிரி பண்ணை ஏற்று',
      resetAllBtn: 'அனைத்து தரவுகளையும் அழி',
    },
  },
};
