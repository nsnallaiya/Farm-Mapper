import React from 'react';
import { Globe, LocateFixed, Wifi, WifiOff } from 'lucide-react';
import { FarmRecord, GpsFix, Language } from '../types/models';
import { Translations } from '../i18n/translations';

interface HeaderProps {
  t: Translations;
  language: Language;
  onToggleLanguage: () => void;
  isOnline: boolean;
  gpsFix: GpsFix | null;
  gpsError: string | null;
  farms: FarmRecord[];
  activeFarmId: string | null;
  onSelectFarm: (farmId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  language,
  onToggleLanguage,
  isOnline,
  gpsFix,
  gpsError,
  farms,
  activeFarmId,
  onSelectFarm,
}) => {
  const gpsBadgeClass = gpsError
    ? 'bg-red-900/60 text-red-200 border-red-500/40'
    : gpsFix
      ? gpsFix.accuracyMeters <= 8
        ? 'bg-emerald-900/60 text-emerald-200 border-emerald-500/40'
        : 'bg-amber-900/60 text-amber-200 border-amber-500/40'
      : 'bg-slate-800/80 text-slate-300 border-slate-600/50';

  return (
    <header className="no-print sticky top-0 z-30 bg-nsn-navy text-white border-b border-nsn-gold/40 shadow-md safe-top">
      <div className="max-w-5xl mx-auto px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="./nsn-crest.png"
            alt="NSN Coat of Arms"
            className="w-10 h-10 rounded-lg border border-nsn-gold/70 bg-nsn-navy object-cover shrink-0 shadow"
          />
          <div className="min-w-0">
            <h1 className="font-serif text-base font-bold tracking-wide text-nsn-gold leading-tight truncate">
              {t.appTitle}
            </h1>
            <p className="text-[11px] text-slate-300 truncate">{t.appSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium border ${
              isOnline
                ? 'bg-emerald-950/70 text-emerald-200 border-emerald-500/40'
                : 'bg-amber-950/70 text-amber-200 border-amber-500/40'
            }`}
          >
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            <span className="hidden sm:inline">{isOnline ? t.status.online : t.status.offline}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium border ${gpsBadgeClass}`}
            title={gpsError ?? undefined}
          >
            <LocateFixed className="w-3 h-3" />
            <span>
              {gpsError
                ? t.status.gpsDenied
                : gpsFix
                  ? `±${Math.round(gpsFix.accuracyMeters)}m`
                  : t.status.gpsWaiting}
            </span>
          </span>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-nsn-navyLight hover:bg-nsn-gold/20 border border-nsn-gold/40 text-xs font-semibold text-nsn-goldSoft transition"
            aria-label="Toggle language"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'தமிழ்' : 'EN'}</span>
          </button>
        </div>
      </div>

      {farms.length > 0 && (
        <div className="bg-nsn-navyLight/90 border-t border-nsn-gold/20 px-3 py-1.5">
          <div className="max-w-5xl mx-auto flex items-center gap-2">
            <label htmlFor="active-farm-select" className="text-[11px] uppercase tracking-wider text-nsn-goldSoft/90 shrink-0 font-semibold">
              {t.farms.active}:
            </label>
            <select
              id="active-farm-select"
              value={activeFarmId ?? ''}
              onChange={(e) => onSelectFarm(e.target.value)}
              className="flex-1 min-w-0 bg-nsn-navy text-white text-xs font-medium rounded-md border border-nsn-gold/30 px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-nsn-gold"
            >
              {farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.areaAcres > 0 ? `${f.areaAcres.toFixed(2)} ac` : 'No boundary'})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
};
