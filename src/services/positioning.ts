import { GpsFix } from '../types/models';

export interface PositioningCallbacks {
  onFix: (fix: GpsFix) => void;
  onError: (message: string) => void;
}

/**
 * Receiver-independent positioning adapter boundary.
 * v1.0 ships BrowserGpsAdapter (iPhone Safari GPS) + SimulatedWalkAdapter.
 * Future releases can register Bluetooth/TCP NMEA or NTRIP RTK GNSS adapters here.
 */
export interface PositioningAdapter {
  readonly id: string;
  start(callbacks: PositioningCallbacks): void;
  stop(): void;
}

export class BrowserGpsAdapter implements PositioningAdapter {
  readonly id = 'browser-gps';
  private watchId: number | null = null;

  start(callbacks: PositioningCallbacks): void {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      callbacks.onError('Geolocation is not supported on this browser.');
      return;
    }

    this.stop();
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        callbacks.onFix({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyMeters: pos.coords.accuracy,
          altitudeMeters: pos.coords.altitude,
          headingDeg: pos.coords.heading,
          speedMps: pos.coords.speed,
          timestamp: pos.timestamp,
          source: 'browser-gps',
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          callbacks.onError('Location permission denied. Enable Location Services in iPhone Safari Settings.');
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          callbacks.onError('GPS signal unavailable. Move to an open sky area.');
        } else if (err.code === err.TIMEOUT) {
          callbacks.onError('GPS fix timed out. Retrying...');
        } else {
          callbacks.onError(err.message || 'Unable to read GPS coordinates.');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 15000,
      }
    );
  }

  stop(): void {
    if (this.watchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }
}

export class SimulatedWalkAdapter implements PositioningAdapter {
  readonly id = 'simulated-rtk';
  private timer: number | null = null;
  private step = 0;
  private readonly centerLat: number;
  private readonly centerLng: number;

  constructor(centerLat = 11.2788, centerLng = 77.7979) {
    this.centerLat = centerLat;
    this.centerLng = centerLng;
  }

  start(callbacks: PositioningCallbacks): void {
    this.stop();
    this.step = 0;
    const offsets: Array<[number, number]> = [
      [0.0007, -0.0008],
      [0.0008, 0.0008],
      [-0.0006, 0.0009],
      [-0.0007, -0.0006],
      [0.0001, -0.0009],
    ];

    const emit = () => {
      const [dLat, dLng] = offsets[this.step % offsets.length];
      this.step += 1;
      callbacks.onFix({
        latitude: Number((this.centerLat + dLat).toFixed(6)),
        longitude: Number((this.centerLng + dLng).toFixed(6)),
        accuracyMeters: 2.5,
        altitudeMeters: 172,
        headingDeg: 90,
        speedMps: 1.2,
        timestamp: Date.now(),
        source: 'simulated-rtk',
      });
    };

    emit();
    this.timer = window.setInterval(emit, 1800);
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export class WakeLockManager {
  private sentinel: WakeLockSentinelLike | null = null;

  async acquire(): Promise<boolean> {
    try {
      const nav = navigator as unknown as NavigatorWithWakeLock;
      if (!nav.wakeLock) return false;
      this.sentinel = await nav.wakeLock.request('screen');
      return true;
    } catch {
      return false;
    }
  }

  async release(): Promise<void> {
    try {
      if (this.sentinel) {
        await this.sentinel.release();
        this.sentinel = null;
      }
    } catch {
      this.sentinel = null;
    }
  }
}
