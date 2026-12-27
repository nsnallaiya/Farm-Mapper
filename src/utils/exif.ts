export interface ExtractedExif {
  latitude?: number;
  longitude?: number;
  altitudeMeters?: number;
  capturedAt?: string;
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number {
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  if (den === 0) return 0;
  return num / den;
}

function dmsToDecimal(deg: number, min: number, sec: number, ref: string): number {
  const value = deg + min / 60 + sec / 3600;
  return ref === 'S' || ref === 'W' ? -value : value;
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    if (offset + i >= view.byteLength) break;
    const code = view.getUint8(offset + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

/**
 * Pure TypeScript JPEG EXIF GPS & DateTime extractor.
 * Never throws on non-JPEG or stripped images; returns {} cleanly when EXIF GPS is absent.
 */
export function parseJpegExif(buffer: ArrayBuffer): ExtractedExif {
  try {
    const view = new DataView(buffer);
    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
      return {};
    }

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      if (view.getUint8(offset) !== 0xff) break;
      const marker = view.getUint8(offset + 1);
      if (marker === 0xda || marker === 0xd9) break;
      const segmentLength = view.getUint16(offset + 2, false);
      if (segmentLength < 2) break;

      if (marker === 0xe1 && offset + 10 < view.byteLength) {
        const header = readAscii(view, offset + 4, 6);
        if (header.startsWith('Exif')) {
          const tiffStart = offset + 10;
          const endianMark = view.getUint16(tiffStart, false);
          const littleEndian = endianMark === 0x4949;
          if (!littleEndian && endianMark !== 0x4d4d) return {};

          const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
          const ifd0 = tiffStart + firstIfdOffset;
          if (ifd0 + 2 >= view.byteLength) return {};

          const entries = view.getUint16(ifd0, littleEndian);
          let gpsIfdPointer = 0;
          let exifIfdPointer = 0;
          let dateTimeStr: string | undefined;

          for (let i = 0; i < entries; i += 1) {
            const entryOffset = ifd0 + 2 + i * 12;
            if (entryOffset + 12 > view.byteLength) break;
            const tag = view.getUint16(entryOffset, littleEndian);
            const count = view.getUint32(entryOffset + 4, littleEndian);
            const valueOffset = view.getUint32(entryOffset + 8, littleEndian);

            if (tag === 0x8825) {
              gpsIfdPointer = tiffStart + valueOffset;
            } else if (tag === 0x8769) {
              exifIfdPointer = tiffStart + valueOffset;
            } else if (tag === 0x0132 && count >= 19) {
              dateTimeStr = readAscii(view, tiffStart + valueOffset, count);
            }
          }

          if (exifIfdPointer > tiffStart && exifIfdPointer + 2 < view.byteLength) {
            const exifCount = view.getUint16(exifIfdPointer, littleEndian);
            for (let i = 0; i < exifCount; i += 1) {
              const eOff = exifIfdPointer + 2 + i * 12;
              if (eOff + 12 > view.byteLength) break;
              const tag = view.getUint16(eOff, littleEndian);
              const count = view.getUint32(eOff + 4, littleEndian);
              const valOff = view.getUint32(eOff + 8, littleEndian);
              if (tag === 0x9003 && count >= 19) {
                dateTimeStr = readAscii(view, tiffStart + valOff, count);
              }
            }
          }

          let capturedAt: string | undefined;
          if (dateTimeStr && /^\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}/.test(dateTimeStr)) {
            const isoCandidate = dateTimeStr.slice(0, 10).replace(/:/g, '-') + 'T' + dateTimeStr.slice(11, 19) + 'Z';
            if (!Number.isNaN(Date.parse(isoCandidate))) {
              capturedAt = isoCandidate;
            }
          }

          if (gpsIfdPointer <= tiffStart || gpsIfdPointer + 2 >= view.byteLength) {
            return capturedAt ? { capturedAt } : {};
          }

          const gpsEntries = view.getUint16(gpsIfdPointer, littleEndian);
          let latRef = 'N';
          let lngRef = 'E';
          let latVals: [number, number, number] | null = null;
          let lngVals: [number, number, number] | null = null;
          let altitudeMeters: number | undefined;
          let altRef = 0;

          for (let i = 0; i < gpsEntries; i += 1) {
            const gOff = gpsIfdPointer + 2 + i * 12;
            if (gOff + 12 > view.byteLength) break;
            const tag = view.getUint16(gOff, littleEndian);
            const valueOffset = view.getUint32(gOff + 8, littleEndian);

            if (tag === 0x0001) {
              latRef = String.fromCharCode(view.getUint8(gOff + 8));
            } else if (tag === 0x0003) {
              lngRef = String.fromCharCode(view.getUint8(gOff + 8));
            } else if (tag === 0x0002) {
              const ptr = tiffStart + valueOffset;
              if (ptr + 24 <= view.byteLength) {
                latVals = [
                  readRational(view, ptr, littleEndian),
                  readRational(view, ptr + 8, littleEndian),
                  readRational(view, ptr + 16, littleEndian),
                ];
              }
            } else if (tag === 0x0004) {
              const ptr = tiffStart + valueOffset;
              if (ptr + 24 <= view.byteLength) {
                lngVals = [
                  readRational(view, ptr, littleEndian),
                  readRational(view, ptr + 8, littleEndian),
                  readRational(view, ptr + 16, littleEndian),
                ];
              }
            } else if (tag === 0x0005) {
              altRef = view.getUint8(gOff + 8);
            } else if (tag === 0x0006) {
              const ptr = tiffStart + valueOffset;
              if (ptr + 8 <= view.byteLength) {
                altitudeMeters = readRational(view, ptr, littleEndian);
              }
            }
          }

          const result: ExtractedExif = {};
          if (capturedAt) result.capturedAt = capturedAt;
          if (latVals && lngVals) {
            const lat = dmsToDecimal(latVals[0], latVals[1], latVals[2], latRef);
            const lng = dmsToDecimal(lngVals[0], lngVals[1], lngVals[2], lngRef);
            if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat !== 0 || lng !== 0)) {
              result.latitude = Number(lat.toFixed(7));
              result.longitude = Number(lng.toFixed(7));
            }
          }
          if (typeof altitudeMeters === 'number') {
            result.altitudeMeters = Number((altRef === 1 ? -altitudeMeters : altitudeMeters).toFixed(1));
          }
          return result;
        }
      }
      offset += 2 + segmentLength;
    }
    return {};
  } catch {
    return {};
  }
}

export async function extractExifFromFile(file: File): Promise<ExtractedExif> {
  const slice = file.slice(0, 262144);
  const buffer = await slice.arrayBuffer();
  return parseJpegExif(buffer);
}

/** Compress image to mobile-safe data URL (max 1024px) to protect iPhone Safari IndexedDB quotas */
export async function compressImageToDataUrl(file: File, maxDim = 1024, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawUrl = String(reader.result ?? '');
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
