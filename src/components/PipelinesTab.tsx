import React from 'react';
import { GitBranch, Map as MapIcon, Trash2 } from 'lucide-react';
import { PipelineRecord } from '../types/models';
import { Translations } from '../i18n/translations';
import { db } from '../db/database';
import { formatLength } from '../utils/geodesy';

interface PipelinesTabProps {
  t: Translations;
  pipelines: PipelineRecord[];
  onDrawPipelineOnMap: () => void;
}

export const PipelinesTab: React.FC<PipelinesTabProps> = ({
  t,
  pipelines,
  onDrawPipelineOnMap,
}) => {
  const totalMeters = pipelines.reduce((sum, p) => sum + p.lengthMeters, 0);

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-bold text-nsn-navy">{t.pipelines.title}</h2>
          <p className="text-xs text-slate-500">
            Total mapped length: <strong className="text-nsn-navy">{formatLength(totalMeters)}</strong> (
            {Math.round(totalMeters * 3.28084)} ft)
          </p>
        </div>
        <button
          type="button"
          onClick={onDrawPipelineOnMap}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-nsn-navy text-nsn-goldSoft text-xs font-bold shadow"
        >
          <MapIcon className="w-4 h-4 text-nsn-gold" />
          <span>{t.pipelines.drawOnMap}</span>
        </button>
      </div>

      {pipelines.length === 0 ? (
        <div className="bg-white rounded-2xl p-6 text-center text-sm text-slate-500 border border-slate-200">
          {t.pipelines.noPipelines}
        </div>
      ) : (
        <div className="space-y-2.5">
          {pipelines.map((pipe) => (
            <div
              key={pipe.id}
              className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-sky-700 shrink-0" />
                  <h3 className="font-bold text-sm text-nsn-navy truncate">{pipe.name}</h3>
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-slate-700">
                  <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 font-semibold text-sky-900">
                    {pipe.material} • {pipe.diameterMm} mm
                  </span>
                  <span className="px-2 py-0.5 rounded bg-nsn-ivory border border-nsn-gold/30 font-semibold">
                    {formatLength(pipe.lengthMeters)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100">
                    {pipe.coordinates.length} {t.pipelines.vertices}
                  </span>
                </div>
                {pipe.notes && <p className="text-xs text-slate-500">{pipe.notes}</p>}
              </div>

              <button
                type="button"
                onClick={() => void db.pipelines.delete(pipe.id)}
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                aria-label="Delete pipeline"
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
