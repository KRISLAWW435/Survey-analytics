import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Laptop,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function DataTransferModal({
  groupsCount,
  surveysCount,
  filteredCount,
  storageEngine,
  lastBackupAt,
  onExportJson,
  onImportJson,
  onExportCsv,
  onClose,
}: {
  groupsCount: number;
  surveysCount: number;
  filteredCount: number;
  storageEngine: 'indexeddb' | 'localstorage';
  lastBackupAt: string | null;
  onExportJson: () => void;
  onImportJson: (file: File, mode: 'merge' | 'replace') => Promise<void>;
  onExportCsv: (scope: 'all' | 'filtered') => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'merge' | 'replace'>(surveysCount > 0 ? 'merge' : 'replace');
  const [isDragging, setIsDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exportedJustNow, setExportedJustNow] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !importing) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, importing]);

  const formattedBackupDate = lastBackupAt
    ? new Date(lastBackupAt).toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const handleFile = async (file: File | undefined) => {
    if (!file || importing) return;
    setImporting(true);
    try {
      await onImportJson(file, mode);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1a242d]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dataTransferTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !importing) onClose();
      }}
    >
      <div className="bg-white border border-line rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-line bg-white shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-kiber-teal-dark/10 text-kiber-teal-dark flex items-center justify-center shrink-0">
              <Save className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="dataTransferTitle"
                className="text-base sm:text-[17px] font-extrabold text-kiber-ink"
              >
                Сохранение и перенос данных
              </h2>
              <p className="text-xs text-kiber-muted mt-0.5 tabular-nums">
                В этом браузере: {groupsCount} групп · {surveysCount} анкет ·{' '}
                {storageEngine === 'indexeddb' ? 'IndexedDB' : 'localStorage'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            aria-label="Закрыть окно"
            className="p-2 rounded-lg text-kiber-muted hover:text-kiber-ink hover:bg-canvas disabled:opacity-50 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-5 bg-surface-subtle">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Export / Save */}
            <div className="bg-white border border-line rounded-xl p-5 flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-extrabold text-kiber-ink">
                  Сохранить копию (Экспорт)
                </h3>
                <p className="text-xs text-kiber-muted mt-1 leading-relaxed">
                  Выгрузит все локации, группы, анкеты, статусы отработки, заметки и чекбоксы плана в один файл JSON.
                </p>
              </div>

              <button
                type="button"
                disabled={groupsCount === 0 && surveysCount === 0}
                onClick={() => {
                  onExportJson();
                  setExportedJustNow(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                Сохранить JSON
              </button>

              {exportedJustNow ? (
                <div className="flex items-center gap-2 text-xs font-semibold text-kiber-mint bg-[#ecfdf5] border border-[#bbf7d0] rounded-lg px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Файл резервной копии скачан
                </div>
              ) : (
                <div className="text-[11px] text-kiber-muted tabular-nums">
                  {formattedBackupDate
                    ? `Последняя копия: ${formattedBackupDate}`
                    : 'Резервная копия ещё не сохранялась'}
                </div>
              )}

              <div className="pt-3 border-t border-line space-y-2 mt-auto">
                <div className="text-[11px] font-bold uppercase tracking-wider text-kiber-muted flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Таблица для Excel (CSV)
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={filteredCount === 0}
                    onClick={() => onExportCsv('filtered')}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-line-strong bg-white hover:bg-canvas disabled:opacity-45 disabled:cursor-not-allowed text-kiber-ink text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Фильтр ({filteredCount})
                  </button>
                  <button
                    type="button"
                    disabled={surveysCount === 0}
                    onClick={() => onExportCsv('all')}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-canvas disabled:opacity-45 disabled:cursor-not-allowed text-kiber-ink-soft text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Вся база ({surveysCount})
                  </button>
                </div>
              </div>
            </div>

            {/* Import / Transfer */}
            <div className="bg-white border border-line rounded-xl p-5 flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-extrabold text-kiber-ink">
                  Загрузить из копии (Импорт)
                </h3>
                <p className="text-xs text-kiber-muted mt-1 leading-relaxed">
                  Откройте файл <span className="font-mono text-kiber-ink">.json</span>, сохранённый в другом браузере или на другом компьютере.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1 p-1 bg-canvas border border-line rounded-lg w-full">
                  <button
                    type="button"
                    onClick={() => setMode('merge')}
                    className={`flex-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      mode === 'merge'
                        ? 'bg-kiber-ink text-white shadow-xs'
                        : 'text-kiber-muted hover:text-kiber-ink'
                    }`}
                  >
                    Объединить
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('replace')}
                    className={`flex-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      mode === 'replace'
                        ? 'bg-kiber-coral text-white shadow-xs'
                        : 'text-kiber-muted hover:text-kiber-ink'
                    }`}
                  >
                    Заменить всё
                  </button>
                </div>
                <p className="text-[11px] text-kiber-muted">
                  {mode === 'merge'
                    ? 'Добавит только новые группы и анкеты, дубликаты пропустятся.'
                    : 'Текущие данные в этом браузере будут заменены данными из файла.'}
                </p>
              </div>

              <input
                ref={inputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  void handleFile(file);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                disabled={importing}
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  void handleFile(file);
                }}
                className={`mt-auto w-full rounded-xl border-2 border-dashed px-4 py-6 flex flex-col items-center justify-center gap-2 text-center transition-colors ${
                  isDragging
                    ? 'border-kiber-teal-dark bg-kiber-teal-dark/5'
                    : 'border-line-strong bg-surface-subtle hover:border-kiber-teal-dark hover:bg-kiber-teal-dark/5'
                } ${importing ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}
              >
                <Upload className="w-5 h-5 text-kiber-teal-dark" />
                <div className="text-xs font-bold text-kiber-ink">
                  {importing ? 'Загружаем копию…' : 'Выбрать или перетащить файл JSON'}
                </div>
                <div className="text-[11px] text-kiber-muted">
                  Формат kiberone-backup-*.json
                </div>
              </button>
            </div>
          </div>

          {/* 3-step transfer guide */}
          <div className="bg-white border border-line rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-kiber-ink">
              <Laptop className="w-4 h-4 text-kiber-teal-dark" />
              Как перенести данные в другой браузер или на другой компьютер
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="flex items-start gap-2.5 bg-surface-subtle border border-line rounded-lg p-3">
                <span className="w-5 h-5 rounded-full bg-kiber-ink text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="text-kiber-ink-soft leading-snug">
                  Нажмите <strong className="text-kiber-ink">«Сохранить JSON»</strong> здесь, чтобы скачать файл с базой.
                </span>
              </div>
              <div className="flex items-start gap-2.5 bg-surface-subtle border border-line rounded-lg p-3">
                <span className="w-5 h-5 rounded-full bg-kiber-ink text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="text-kiber-ink-soft leading-snug">
                  Отправьте файл на нужное устройство (флешка, почта, облако или мессенджер).
                </span>
              </div>
              <div className="flex items-start gap-2.5 bg-surface-subtle border border-line rounded-lg p-3">
                <span className="w-5 h-5 rounded-full bg-kiber-ink text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="text-kiber-ink-soft leading-snug">
                  В новом браузере откройте <strong className="text-kiber-ink">«Сохранить данные»</strong> и выберите этот JSON-файл.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
