import React, { useRef, useState } from 'react';
import { Camera, Info, LocateFixed, MapPin, Trash2, Upload } from 'lucide-react';
import { DronePhotoRecord, FarmRecord, GpsFix } from '../types/models';
import { Translations } from '../i18n/translations';
import { db } from '../db/database';
import { createUuid, formatCoord } from '../utils/geodesy';
import { compressImageToDataUrl, extractExifFromFile } from '../utils/exif';

interface PhotosTabProps {
  t: Translations;
  activeFarm: FarmRecord | null;
  photos: DronePhotoRecord[];
  gpsFix: GpsFix | null;
  onStartLiveGps: () => void;
}

export const PhotosTab: React.FC<PhotosTabProps> = ({
  t,
  activeFarm,
  photos,
  gpsFix,
  onStartLiveGps,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !activeFarm) return;
    setImporting(true);
    setStatus(null);
    let pinnedCount = 0;

    try {
      for (const file of Array.from(files)) {
        const exif = await extractExifFromFile(file);
        const dataUrl = await compressImageToDataUrl(file);
        const hasGps = typeof exif.latitude === 'number' && typeof exif.longitude === 'number';
        if (hasGps) pinnedCount += 1;

        const now = new Date().toISOString();
        const record: DronePhotoRecord = {
          id: createUuid(),
          farmId: activeFarm.id,
          filename: file.name,
          capturedAt: exif.capturedAt ?? new Date(file.lastModified).toISOString(),
          dataUrl,
          latitude: exif.latitude,
          longitude: exif.longitude,
          altitudeMeters: exif.altitudeMeters,
          gpsSource: hasGps ? 'exif' : 'none',
          notes: '',
          createdAt: now,
          updatedAt: now,
          revision: 1,
          syncStatus: 'local-only',
        };
        await db.photos.put(record);
      }
      setStatus(
        `Imported ${files.length} photo(s). ${pinnedCount} pinned via EXIF GPS; ${
          files.length - pinnedCount
        } stored in library.`
      );
    } catch {
      setStatus('Failed to import one or more photographs.');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAssignCurrentGps = async (photo: DronePhotoRecord) => {
    onStartLiveGps();
    if (!gpsFix) {
      setStatus('Acquiring GPS fix... retry once header shows GPS accuracy.');
      return;
    }
    await db.photos.update(photo.id, {
      latitude: Number(gpsFix.latitude.toFixed(6)),
      longitude: Number(gpsFix.longitude.toFixed(6)),
      altitudeMeters: gpsFix.altitudeMeters ?? undefined,
      gpsSource: 'manual',
      updatedAt: new Date().toISOString(),
      revision: photo.revision + 1,
    });
    setStatus(`Pinned "${photo.filename}" to current GPS coordinates.`);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-bold text-nsn-navy">{t.photos.title}</h2>
        <button
          type="button"
          disabled={!activeFarm || importing}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-bold disabled:opacity-40"
        >
          <Upload className="w-4 h-4 text-nsn-gold" />
          <span>{importing ? 'Importing...' : t.photos.importPhotos}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void handleFilesSelected(e)}
          className="hidden"
        />
      </div>

      <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 flex items-start gap-2.5 text-xs text-sky-950">
        <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
        <p>{t.photos.exifNotice}</p>
      </div>

      {status && (
        <div className="rounded-xl bg-nsn-navy text-nsn-goldSoft px-3.5 py-2.5 text-xs font-medium">
          {status}
        </div>
      )}

      {photos.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200 space-y-2">
          <Camera className="w-8 h-8 mx-auto text-slate-300" />
          <p>{t.photos.noPhotos}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm"
            >
              <img
                src={photo.dataUrl}
                alt={photo.filename}
                className="w-full h-44 object-cover bg-slate-100"
              />
              <div className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-nsn-navy truncate">{photo.filename}</div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(photo.capturedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void db.photos.delete(photo.id)}
                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                    aria-label="Delete photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {photo.gpsSource === 'exif' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                      <MapPin className="w-3 h-3" />
                      {t.photos.exifGpsPinned}
                    </span>
                  ) : photo.gpsSource === 'manual' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                      <MapPin className="w-3 h-3" />
                      {t.photos.manualGpsPinned}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-medium text-slate-600">
                      {t.photos.libraryOnly}
                    </span>
                  )}

                  {photo.gpsSource === 'none' && (
                    <button
                      type="button"
                      onClick={() => void handleAssignCurrentGps(photo)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-nsn-gold/50 text-[11px] font-semibold text-nsn-navy bg-amber-50"
                    >
                      <LocateFixed className="w-3 h-3" />
                      {t.photos.assignGps}
                    </button>
                  )}
                </div>

                {typeof photo.latitude === 'number' && typeof photo.longitude === 'number' && (
                  <div className="text-[11px] font-mono text-slate-500">
                    {formatCoord(photo.latitude)}, {formatCoord(photo.longitude)}
                    {typeof photo.altitudeMeters === 'number' ? ` • ${photo.altitudeMeters}m alt` : ''}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
