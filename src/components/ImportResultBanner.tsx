import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useState } from 'react';
import type { ImportSummary } from '../types';

export function ImportResultBanner({
  summary,
  onDismiss,
}: {
  summary: ImportSummary;
  onDismiss: () => void;
}) {
  const [expanded, setExpanded] = useState(summary.failedFiles > 0);
  const hasErrors = summary.failedFiles > 0;

  return (
    <div
      className={`rounded-xl border px-4 py-3.5 text-sm ${
        hasErrors
          ? 'bg-[#fffaf0] border-[#f2d399] text-[#7c4a03]'
          : 'bg-[#f0fdf8] border-[#b7ebd5] text-[#065f46]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {hasErrors ? (
            <AlertCircle className="w-[18px] h-[18px] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-[18px] h-[18px] shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-semibold">
              Импорт завершён: добавлено анкет — <span className="font-mono tabular-nums">{summary.addedRecords}</span>
              {' '}из файлов — <span className="font-mono tabular-nums">{summary.totalFiles}</span>
            </div>
            <div className="text-xs opacity-85 mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
              {summary.duplicateRecords > 0 && (
                <span>Пропущено дубликатов: {summary.duplicateRecords}</span>
              )}
              {summary.failedFiles > 0 && (
                <span>Не распознано файлов: {summary.failedFiles}</span>
              )}
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="underline font-semibold hover:opacity-80"
              >
                {expanded ? 'Скрыть детали' : 'Подробнее по файлам'}
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Скрыть отчёт"
          className="p-1 rounded-md opacity-70 hover:opacity-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-2.5 border-t border-black/10 space-y-1 max-h-40 overflow-y-auto text-xs">
          {summary.details.map((d, idx) => (
            <div key={`${d.fileName}_${idx}`} className="flex items-center justify-between gap-3">
              <span className="truncate font-medium">{d.fileName}</span>
              <span className="font-mono whitespace-nowrap shrink-0 tabular-nums">
                {d.status === 'error'
                  ? d.message || 'Ошибка'
                  : d.status === 'duplicate'
                    ? `дубль (${d.duplicates})`
                    : `+${d.added}${d.duplicates > 0 ? ` · дублей: ${d.duplicates}` : ''}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
