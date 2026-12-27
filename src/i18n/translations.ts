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
    infrastructureCount: string;
    pipelineLength: string;
    dronePhotos: string;
    quickActions: string;
    newFarm: string;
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
  map: {
    satellite: string;
    street: string;
    layers: string;
    recenterFarm: string;
    recenterGps: string;
    drawPipeline: string;
    drawBoundary: string;
    placeAsset: string;
    cancelMode: string;
    tapToDrawHint: string;
    tapToPlaceAssetHint: string;
    cadastralDisclaimer: string;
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
    types: Record<AssetType, string>;
  };
  pipelines: {
    title: string;
    addPipeline: string;
    drawOnMap: string;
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
      infrastructureCount: 'Assets',
      pipelineLength: 'Pipelines',
      dronePhotos: 'Drone Photos',
      quickActions: 'Field Quick Actions',
      newFarm: 'New Farm',
      startGpsWalk: 'GPS Boundary Walk',
      openMap: 'Open Farm Map',
      addAsset: 'Log Asset at GPS',
      drawPipeline: 'Draw Pipeline',
      fieldAdvisoryTitle: 'iPhone Field Survey Advisory',
      fieldAdvisoryBody:
        'Keep Safari open and screen awake during GPS boundary walks. Phone GPS is suitable for operational farm planning (not legal cadastral certification). Download JSON backups after every survey.',
      loadSample: 'Load NSN Farms Sample Estate',
    },
    farms: {
      title: 'Farms & GPS Boundary Survey',
      createFarm: 'Create New Farm',
      farmName: 'Farm / Block Name',
      notes: 'Survey Notes (Soil, Canal, Crops)',
      saveFarm: 'Save Farm',
      selectFarm: 'Select',
      active: 'Active Farm',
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
      deleteConfirm: 'Delete this farm and all its linked assets, pipelines, and photos?',
    },
    map: {
      satellite: 'Satellite',
      street: 'Street',
      layers: 'Layers',
      recenterFarm: 'Fit Farm',
      recenterGps: 'My GPS',
      drawPipeline: 'Draw Pipe',
      drawBoundary: 'Draw Boundary',
      placeAsset: 'Place Asset',
      cancelMode: 'Cancel',
      tapToDrawHint: 'Tap map to add vertices. Need 2+ for pipeline or 3+ for boundary.',
      tapToPlaceAssetHint: 'Tap anywhere on the map to place a new irrigation asset.',
      cadastralDisclaimer:
        'Operational farm mapping only — not a legal cadastral land survey certification.',
    },
    assets: {
      title: 'Irrigation & Farm Infrastructure',
      addAsset: 'Add Infrastructure Asset',
      name: 'Asset Name (e.g., Gate Valve 1)',
      type: 'Asset Type',
      latitude: 'Latitude (WGS84)',
      longitude: 'Longitude (WGS84)',
      zoneGroup: 'Irrigation Zone / Valve Group (optional)',
      notes: 'Notes (HP, depth, make/model)',
      captureGps: 'Capture Current GPS Fix',
      saveAsset: 'Save Asset',
      allTypes: 'All Types',
      noAssets: 'No infrastructure assets logged for this farm yet.',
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
      drawOnMap: 'Draw Pipeline on Map',
      name: 'Pipeline Name (e.g., Mainline North)',
      material: 'Pipe Material',
      diameterMm: 'Nominal Diameter (mm)',
      length: 'Geodesic Length',
      vertices: 'Vertices',
      notes: 'Notes (Pressure rating, trench depth)',
      noPipelines: 'No pipelines mapped yet. Tap "Draw Pipeline on Map" to trace routes.',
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
      printReport: 'Print Field Summary',
      gisExchange: 'GIS Data Exchange (WGS84 / EPSG:4326)',
      summary: 'Active Farm Survey Summary',
      importSuccess: 'GeoJSON imported successfully.',
      importError: 'Invalid or unsupported GeoJSON file.',
    },
    settings: {
      title: 'Settings, Backup & Storage',
      language: 'Language / மொழி',
      basemap: 'Default Basemap Layer',
      backupRestore: 'Local JSON Backup & Restore',
      downloadBackup: 'Download Full JSON Backup',
      restoreBackup: 'Restore from JSON Backup',
      storageDisclosureTitle: 'Local-First Storage & iOS Eviction Warning',
      storageDisclosureBody:
        'All farm polygons, assets, pipelines, and photos are stored exclusively in browser IndexedDB on this device. Safari/iOS may clear site storage if unused or low on disk space. Always keep external JSON backups in iCloud Drive or Files.',
      cloudStatusTitle: 'Cloud Sync & RTK GNSS Status (v1.0)',
      cloudStatusBody:
        'Cloud sync is inactive in v1.0. Every record carries UUID, revision, and sync metadata ready for future Row-Level-Security sync and external RTK GNSS receivers.',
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
      infrastructureCount: 'கட்டமைப்புகள்',
      pipelineLength: 'குழாய் நீளம்',
      dronePhotos: 'ட்ரோன் படங்கள்',
      quickActions: 'விரைவு செயல்கள்',
      newFarm: 'புதிய பண்ணை',
      startGpsWalk: 'GPS எல்லை நடை',
      openMap: 'வரைபடம் திற',
      addAsset: 'GPS சொத்து சேர்',
      drawPipeline: 'குழாய் வரை',
      fieldAdvisoryTitle: 'iPhone கள அளவீட்டு அறிவுரை',
      fieldAdvisoryBody:
        'GPS எல்லை அளவீட்டின் போது Safari திரையை அணைக்காமல் வைத்திருக்கவும். இது பண்ணை நிர்வாகத்திற்கு மட்டுமே; சட்டப்பூர்வ நில அளவீடு அல்ல. ஒவ்வொரு அளவீட்டிற்குப் பிறகும் JSON காப்புப் பிரதி எடுக்கவும்.',
      loadSample: 'NSN மாதிரி பண்ணை ஏற்று',
    },
    farms: {
      title: 'பண்ணைகள் & GPS எல்லை அளவீடு',
      createFarm: 'புதிய பண்ணை உருவாக்கு',
      farmName: 'பண்ணை / பிளாக் பெயர்',
      notes: 'குறிப்புகள் (மண், வாய்க்கால், பயிர்)',
      saveFarm: 'பண்ணை சேமி',
      selectFarm: 'தேர்வு',
      active: 'செயலில் உள்ள பண்ணை',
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
    map: {
      satellite: 'செயற்கைக்கோள்',
      street: 'சாலை',
      layers: 'அடுக்குகள்',
      recenterFarm: 'பண்ணை காட்டு',
      recenterGps: 'என் GPS',
      drawPipeline: 'குழாய் வரை',
      drawBoundary: 'எல்லை வரை',
      placeAsset: 'சொத்து வை',
      cancelMode: 'ரத்து',
      tapToDrawHint: 'புள்ளிகளைச் சேர்க்க வரைபடத்தைத் தட்டவும் (குழாய் 2+, எல்லை 3+).',
      tapToPlaceAssetHint: 'புதிய நீர்ப்பாசன சொத்து வைக்க வரைபடத்தைத் தட்டவும்.',
      cadastralDisclaimer:
        'பண்ணை நிர்வாக வரைபடம் மட்டுமே — சட்டப்பூர்வ நில அளவீட்டு சான்று அல்ல.',
    },
    assets: {
      title: 'நீர்ப்பாசன கட்டமைப்புகள்',
      addAsset: 'புதிய கட்டமைப்பு சேர்',
      name: 'சொத்து பெயர் (எ.கா: கேட் வால்வு 1)',
      type: 'வகை',
      latitude: 'அட்சரேகை (Lat)',
      longitude: 'தீர்க்கரேகை (Lng)',
      zoneGroup: 'நீர்ப்பாசன மண்டலம் / வால்வு குழு',
      notes: 'குறிப்புகள் (HP, ஆழம், மாடல்)',
      captureGps: 'தற்போதைய GPS எடு',
      saveAsset: 'சேமி',
      allTypes: 'அனைத்தும்',
      noAssets: 'இந்த பண்ணையில் இன்னும் கட்டமைப்புகள் சேர்க்கப்படவில்லை.',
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
      drawOnMap: 'வரைபடத்தில் குழாய் வரை',
      name: 'குழாய் பெயர்',
      material: 'குழாய் வகை',
      diameterMm: 'விட்டம் (மி.மீ)',
      length: 'மொத்த நீளம்',
      vertices: 'புள்ளிகள்',
      notes: 'குறிப்புகள்',
      noPipelines: 'இன்னும் குழாய்கள் வரையப்படவில்லை. வரைபடத்தில் குழாய் வரையவும்.',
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
      printReport: 'அறிக்கை அச்சிடு',
      gisExchange: 'GIS தரவு பரிமாற்றம் (WGS84 / EPSG:4326)',
      summary: 'பண்ணை அளவீட்டு சுருக்கம்',
      importSuccess: 'GeoJSON வெற்றிகரமாக உள்ளிடப்பட்டது.',
      importError: 'தவறான அல்லது ஆதரிக்கப்படாத GeoJSON கோப்பு.',
    },
    settings: {
      title: 'அமைப்புகள், காப்புப் பிரதி & சேமிப்பு',
      language: 'மொழி / Language',
      basemap: 'இயல்புநிலை வரைபடம்',
      backupRestore: 'JSON காப்புப் பிரதி & மீட்டெடுப்பு',
      downloadBackup: 'முழு JSON காப்புப் பிரதி பதிவிறக்கு',
      restoreBackup: 'JSON காப்புப் பிரதியிலிருந்து மீட்டெடு',
      storageDisclosureTitle: 'உள்ளூர் சேமிப்பு & iOS எச்சரிக்கை',
      storageDisclosureBody:
        'அனைத்து பண்ணை தரவுகளும் இந்த சாதனத்தின் IndexedDB-இல் மட்டுமே சேமிக்கப்படுகின்றன. Safari/iOS சேமிப்பை நீக்க வாய்ப்புள்ளதால் iCloud Drive-இல் JSON காப்புப் பிரதி வைக்கவும்.',
      cloudStatusTitle: 'மேக ஒத்திசைவு & RTK நிலை (v1.0)',
      cloudStatusBody:
        'v1.0-இல் கிளவுட் சிங்க் செயலற்றது. எதிர்கால பாதுகாப்பான கிளவுட் சிங்க் மற்றும் RTK GNSS-க்கு தேவையான UUID மற்றும் பதிப்புத் தரவுகள் தயாராக உள்ளன.',
      sampleDataTitle: 'மாதிரி தரவு & மீட்டமைப்பு',
      loadSampleBtn: 'NSN மாதிரி பண்ணை ஏற்று',
      resetAllBtn: 'அனைத்து தரவுகளையும் அழி',
    },
  },
};
