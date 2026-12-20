import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ImportSummary } from '../types';

export function ImportResultBanner({
  summary,
  onDismiss,
}: {
  summary: ImportSummary;
  onDismiss: () => void;
}) {
  const hasErrors = summary.failedFiles > 0;
  const hasDuplicates = summary.duplicateRecords > 0;
  const hasWarnings = hasErrors || hasDuplicates;
  const [expanded, setExpanded] = useState(hasWarnings);

  useEffect(() => {
    setExpanded(hasErrors || hasDuplicates);
  }, [summary, hasErrors, hasDuplicates]);

  return (
    <div
      role={hasWarnings ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3.5 text-sm ${
        hasWarnings
          ? 'bg-[#fffaf0] border-[#f2d399] text-[#7c4a03]'
          : 'bg-[#f0fdf8] border-[#b7ebd5] text-[#065f46]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          {hasErrors ? (
            <AlertCircle className="w-[18px] h-[18px] shrink-0 mt-0.5 text-kiber-coral" />
          ) : hasDuplicates ? (
            <AlertTriangle className="w-[18px] h-[18px] shrink-0 mt-0.5 text-[#b4690e]" />
          ) : (
            <CheckCircle2 className="w-[18px] h-[18px] shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <div className="font-semibold">
              {summary.addedRecords === 0 && hasDuplicates && !hasErrors ? (
                <>
                  Повторная загрузка: все выбранные анкеты уже присутствуют и не были добавлены
                </>
              ) : (
                <>
                  Импорт завершён: добавлено анкет —{' '}
                  <span className="font-mono tabular-nums">{summary.addedRecords}</span> из файлов —{' '}
                  <span className="font-mono tabular-nums">{summary.totalFiles}</span>
                </>
              )}
            </div>
            <div className="text-xs opacity-90 mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
              {hasDuplicates && (
                <span className="font-medium">
                  Пропущено дубликатов: {summary.duplicateRecords}
                  {summary.duplicateFiles > 0 ? ` (файлов: ${summary.duplicateFiles})` : ''}
                </span>
              )}
              {hasErrors && (
                <span className="font-medium text-kiber-coral">
                  Не распознано файлов: {summary.failedFiles}
                </span>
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
          className="p-1 rounded-md opacity-70 hover:opacity-100 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-2.5 border-t border-black/10 space-y-2 max-h-56 overflow-y-auto text-xs">
          {summary.details.map((d, idx) => (
            <div
              key={`${d.fileName}_${idx}`}
              className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3"
            >
              <div className="min-w-0">
                <span className="font-semibold break-all">{d.fileName}</span>
                {d.message && (
                  <p
                    className={`mt-0.5 leading-snug ${
                      d.status === 'error'
                        ? 'text-kiber-coral'
                        : d.status === 'duplicate'
                          ? 'text-[#924f06]'
                          : 'opacity-85'
                    }`}
                  >
                    {d.message}
                  </p>
                )}
              </div>
              <span
                className={`font-mono whitespace-nowrap shrink-0 tabular-nums font-semibold ${
                  d.status === 'error'
                    ? 'text-kiber-coral'
                    : d.status === 'duplicate'
                      ? 'text-[#b4690e]'
                      : 'text-[#065f46]'
                }`}
              >
                {d.status === 'error'
                  ? 'ошибка'
                  : d.status === 'duplicate'
                    ? `уже есть (${d.duplicates})`
                    : `+${d.added}${d.duplicates > 0 ? ` · дублей: ${d.duplicates}` : ''}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
