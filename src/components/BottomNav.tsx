import React, { useState } from 'react';
import {
  Camera,
  Compass,
  Droplets,
  FileSpreadsheet,
  GitBranch,
  Home,
  Map as MapIcon,
  MoreHorizontal,
  Settings,
  X,
} from 'lucide-react';
import { TabKey } from '../types/models';
import { Translations } from '../i18n/translations';

interface BottomNavProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  t: Translations;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab, t }) => {
  const [moreOpen, setMoreOpen] = useState(false);

  const primaryTabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'dashboard', label: t.tabs.dashboard, icon: <Home className="w-5 h-5" /> },
    { key: 'map', label: t.tabs.map, icon: <MapIcon className="w-5 h-5" /> },
    { key: 'farms', label: t.tabs.farms, icon: <Compass className="w-5 h-5" /> },
    { key: 'assets', label: t.tabs.assets, icon: <Droplets className="w-5 h-5" /> },
  ];

  const secondaryTabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'pipelines', label: t.tabs.pipelines, icon: <GitBranch className="w-5 h-5" /> },
    { key: 'photos', label: t.tabs.photos, icon: <Camera className="w-5 h-5" /> },
    { key: 'reports', label: t.tabs.reports, icon: <FileSpreadsheet className="w-5 h-5" /> },
    { key: 'settings', label: t.tabs.settings, icon: <Settings className="w-5 h-5" /> },
  ];

  const isSecondaryActive = secondaryTabs.some((tab) => tab.key === activeTab);

  return (
    <>
      {moreOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/50 flex items-end justify-center"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-nsn-navy text-white rounded-t-2xl border-t-2 border-nsn-gold p-4 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-serif text-sm font-bold text-nsn-gold tracking-wide">
                {t.appTitle} — {t.tabs.more}
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {secondaryTabs.map((item) => {
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onChangeTab(item.key);
                      setMoreOpen(false);
                    }}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition ${
                      active
                        ? 'bg-nsn-gold/20 border-nsn-gold text-nsn-goldSoft font-semibold'
                        : 'bg-nsn-navyLight border-white/10 text-slate-200 hover:border-nsn-gold/40'
                    }`}
                  >
                    {item.icon}
                    <span className="text-sm">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav className="no-print fixed bottom-0 left-0 right-0 z-30 bg-nsn-navy border-t border-nsn-gold/40 safe-bottom shadow-[0_-4px_16px_rgba(11,25,44,0.2)]">
        <div className="max-w-5xl mx-auto grid grid-cols-5">
          {primaryTabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onChangeTab(tab.key);
                }}
                className={`flex flex-col items-center justify-center py-2.5 min-h-[56px] text-[11px] font-medium transition ${
                  active ? 'text-nsn-gold font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="mt-1 truncate max-w-full px-1">{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center py-2.5 min-h-[56px] text-[11px] font-medium transition ${
              isSecondaryActive || moreOpen
                ? 'text-nsn-gold font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="mt-1">{t.tabs.more}</span>
          </button>
        </div>
      </nav>
    </>
  );
};
