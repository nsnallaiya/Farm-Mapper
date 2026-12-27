import React, { useState } from 'react';
import { LocateFixed, MapPin, Plus, Trash2 } from 'lucide-react';
import {
  ASSET_COLORS,
  ASSET_TYPES,
  AssetRecord,
  AssetType,
  FarmBlockRecord,
  FarmRecord,
  GpsFix,
} from '../types/models';
import { Translations } from '../i18n/translations';
import { db } from '../db/database';
import { createUuid, findContainingBlock, formatCoord } from '../utils/geodesy';

interface AssetsTabProps {
  t: Translations;
  activeFarm: FarmRecord | null;
  blocks: FarmBlockRecord[];
  assets: AssetRecord[];
  gpsFix: GpsFix | null;
  onStartLiveGps: () => void;
}

export const AssetsTab: React.FC<AssetsTabProps> = ({
  t,
  activeFarm,
  blocks,
  assets,
  gpsFix,
  onStartLiveGps,
}) => {
  const [name, setName] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('gate_valve');
  const [latStr, setLatStr] = useState('');
  const [lngStr, setLngStr] = useState('');
  const [zoneGroup, setZoneGroup] = useState('');
  const [matchedBlockId, setMatchedBlockId] = useState<string | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [filterType, setFilterType] = useState<AssetType | 'all'>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCaptureGps = () => {
    onStartLiveGps();
    if (!gpsFix) {
      setFeedback('Acquiring GPS fix... tap again once coordinates appear in the header.');
      return;
    }
    setLatStr(gpsFix.latitude.toFixed(6));
    setLngStr(gpsFix.longitude.toFixed(6));
    const hit = findContainingBlock(gpsFix.latitude, gpsFix.longitude, blocks);
    if (hit) {
      setMatchedBlockId(hit.id);
      setZoneGroup(hit.name);
      setFeedback(
        `Captured GPS (±${Math.round(gpsFix.accuracyMeters)} m) — ${t.assets.insideBlock}: ${hit.name}.`
      );
    } else {
      setMatchedBlockId(undefined);
      setFeedback(`Captured GPS fix (±${Math.round(gpsFix.accuracyMeters)} m accuracy).`);
    }
  };

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFarm) {
      setFeedback('Select or create a farm first.');
      return;
    }
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setFeedback('Enter valid WGS84 latitude and longitude coordinates.');
      return;
    }
    const hit = findContainingBlock(lat, lng, blocks);
    const now = new Date().toISOString();
    const record: AssetRecord = {
      id: createUuid(),
      farmId: activeFarm.id,
      blockId: matchedBlockId ?? hit?.id,
      name: name.trim(),
      assetType,
      latitude: lat,
      longitude: lng,
      accuracyMeters: gpsFix ? Math.round(gpsFix.accuracyMeters) : undefined,
      zoneGroup: zoneGroup.trim() || hit?.name || undefined,
      notes: notes.trim(),
      photoIds: [],
      createdAt: now,
      updatedAt: now,
      revision: 1,
      syncStatus: 'local-only',
    };
    await db.assets.put(record);
    setName('');
    setZoneGroup('');
    setMatchedBlockId(undefined);
    setNotes('');
    setFeedback(
      `Saved "${record.name}" at ${formatCoord(lat)}, ${formatCoord(lng)}${
        record.zoneGroup ? ` (${record.zoneGroup})` : ''
      }.`
    );
  };

  const filtered =
    filterType === 'all' ? assets : assets.filter((a) => a.assetType === filterType);

  return (
    <div className="space-y-4 pb-6">
      <h2 className="font-serif text-lg font-bold text-nsn-navy">{t.assets.title}</h2>

      {feedback && (
        <div className="rounded-xl bg-nsn-navy text-nsn-goldSoft px-3.5 py-2.5 text-xs font-medium">
          {feedback}
        </div>
      )}

      <form
        onSubmit={(e) => void handleAddAsset(e)}
        className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-nsn-navy flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-nsn-crimson" />
            {t.assets.addAsset}
          </h3>
          <button
            type="button"
            onClick={handleCaptureGps}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-nsn-crimson text-white text-xs font-semibold"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{t.assets.captureGps}</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.assets.name}
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
          />
          <select
            value={assetType}
            onChange={(e) => setAssetType(e.target.value as AssetType)}
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
          >
            {ASSET_TYPES.map((typeKey) => (
              <option key={typeKey} value={typeKey}>
                {t.assets.types[typeKey]}
              </option>
            ))}
          </select>
          <input
            type="number"
            step="any"
            required
            value={latStr}
            onChange={(e) => setLatStr(e.target.value)}
            placeholder={t.assets.latitude}
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono"
          />
          <input
            type="number"
            step="any"
            required
            value={lngStr}
            onChange={(e) => setLngStr(e.target.value)}
            placeholder={t.assets.longitude}
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono"
          />
          <input
            type="text"
            value={zoneGroup}
            onChange={(e) => setZoneGroup(e.target.value)}
            placeholder={t.assets.zoneGroup}
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.assets.notes}
            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-nsn-navy text-nsn-goldSoft text-sm font-semibold"
        >
          {t.assets.saveAsset}
        </button>
      </form>

      {/* Filter Bar */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterType('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 border ${
            filterType === 'all'
              ? 'bg-nsn-navy text-nsn-goldSoft border-nsn-navy'
              : 'bg-white text-slate-700 border-slate-300'
          }`}
        >
          {t.assets.allTypes} ({assets.length})
        </button>
        {ASSET_TYPES.map((typeKey) => {
          const count = assets.filter((a) => a.assetType === typeKey).length;
          if (count === 0) return null;
          return (
            <button
              key={typeKey}
              type="button"
              onClick={() => setFilterType(typeKey)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 border ${
                filterType === typeKey
                  ? 'bg-nsn-navy text-nsn-goldSoft border-nsn-navy'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {t.assets.types[typeKey]} ({count})
            </button>
          );
        })}
      </div>

      {/* Asset List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-6 text-center text-sm text-slate-500 border border-slate-200">
          {t.assets.noAssets}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-sm flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                  style={{ backgroundColor: ASSET_COLORS[asset.assetType] }}
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-nsn-navy truncate">{asset.name}</div>
                  <div className="text-xs text-slate-600">
                    {t.assets.types[asset.assetType]}
                    {asset.zoneGroup ? ` • ${asset.zoneGroup}` : ''}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-1">
                    <MapPin className="w-3 h-3" />
                    <span>
                      {formatCoord(asset.latitude)}, {formatCoord(asset.longitude)}
                      {asset.accuracyMeters ? ` (±${asset.accuracyMeters}m)` : ''}
                    </span>
                  </div>
                  {asset.notes && <p className="text-xs text-slate-500 mt-1">{asset.notes}</p>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void db.assets.delete(asset.id)}
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                aria-label="Delete asset"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
