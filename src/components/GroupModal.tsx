import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LOCATIONS, LOCATION_MAP } from '../constants';
import { buildExistingIndex, parseSurveyFiles } from '../lib/parser';
import type { FileImportDetail, GroupRecord, ImportSummary, LocationId, SurveyRecord } from '../types';

const LOCATION_LABELS: Record<LocationId, string> = {
  mongora: LOCATION_MAP.mongora.name,
  pobeda: LOCATION_MAP.pobeda.name,
};

type ListFilter = 'all' | 'ok' | 'duplicate' | 'error';

export function GroupModal({
  mode,
  initialGroup,
  defaultLocation = 'mongora',
  existingGroups = [],
  existingSurveys = [],
  onClose,
  onSave,
}: {
  mode: 'create' | 'edit';
  initialGroup?: GroupRecord;
  defaultLocation?: LocationId;
  existingGroups?: GroupRecord[];
  existingSurveys?: SurveyRecord[];
  onClose: () => void;
  onSave: (payload: {
    name: string;
    location: LocationId;
    note: string;
    files: File[];
  }) => Promise<void> | void;
}) {
  const [name, setName] = useState(initialGroup?.name || '');
  const [location, setLocation] = useState<LocationId>(initialGroup?.location || defaultLocation);
  const [note, setNote] = useState(initialGroup?.note || '');
  const [files, setFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [checking, setChecking] = useState(false);
  const [previewSummary, setPreviewSummary] = useState<ImportSummary | null>(null);
  const [listFilter, setListFilter] = useState<ListFilter>('all');
  const [error, setError] = useState('');
  const [queueWarning, setQueueWarning] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const existingIndex = useMemo(
    () => buildExistingIndex(existingSurveys, existingGroups, LOCATION_LABELS),
    [existingSurveys, existingGroups]
  );

  // Immediately inspect attached files to exclude duplicates BEFORE saving
  useEffect(() => {
    if (!files.length) {
      setPreviewSummary(null);
      setChecking(false);
      setListFilter('all');
      return;
    }

    let cancelled = false;
    setChecking(true);

    parseSurveyFiles(files, {
      location,
      groupId: initialGroup?.id || null,
      existingFingerprints: existingIndex.fingerprints,
      existingSources: existingIndex.sources,
      skipDuplicates: true,
    })
      .then(({ summary }) => {
        if (!cancelled) {
          setPreviewSummary(summary);
          setChecking(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewSummary(null);
          setChecking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [files, existingIndex, location, initialGroup?.id]);

  const fileStatuses: FileImportDetail[] = previewSummary?.details || [];
  const validFiles = useMemo(() => {
    if (!previewSummary) return files;
    return files.filter((_, idx) => previewSummary.details[idx]?.status === 'ok');
  }, [files, previewSummary]);

  const duplicateFilesCount = previewSummary?.duplicateFiles || 0;
  const duplicateRecordsCount = previewSummary?.duplicateRecords || 0;
  const failedFilesCount = previewSummary?.failedFiles || 0;
  const addedRecordsCount = previewSummary?.addedRecords || 0;

  const indexedFiles = useMemo(() => {
    return files
      .map((file, idx) => ({ file, idx, detail: fileStatuses[idx] }))
      .filter((item) => {
        if (listFilter === 'all' || !item.detail) return true;
        return item.detail.status === listFilter;
      });
  }, [files, fileStatuses, listFilter]);

  const addFiles = (list: FileList | null) => {
    if (!list || !list.length) return;
    const incoming = Array.from(list);
    const skippedNames: string[] = [];
    setFiles((prev) => {
      const existingKeys = new Set(prev.map((f) => `${f.name.toLowerCase()}_${f.size}`));
      const unique: File[] = [];
      incoming.forEach((f) => {
        const key = `${f.name.toLowerCase()}_${f.size}`;
        if (existingKeys.has(key)) {
          skippedNames.push(f.name);
        } else {
          existingKeys.add(key);
          unique.push(f);
        }
      });
      return [...prev, ...unique];
    });
    if (skippedNames.length > 0) {
      setQueueWarning(
        `Повторно выбранные файлы автоматически не добавлены в список: ${skippedNames.join(', ')}`
      );
    } else {
      setQueueWarning('');
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const removeDuplicatesFromList = () => {
    if (!previewSummary) return;
    setFiles((prev) => prev.filter((_, idx) => previewSummary.details[idx]?.status !== 'duplicate'));
    setQueueWarning('');
    if (listFilter === 'duplicate') setListFilter('all');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Введите название группы, например «Суббота 12:00 (9–11 лет)».');
      return;
    }
    if (checking) return;
    setError('');
    setSubmitting(true);
    try {
      await onSave({ name: trimmed, location, note: note.trim(), files: validFiles });
      onClose();
    } catch {
      setError('Не удалось сохранить группу. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1a242d]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="groupModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-line rounded-2xl w-full max-w-5xl max-h-[92vh] lg:h-[min(86vh,740px)] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-4 border-b border-line bg-white shrink-0">
          <div className="min-w-0">
            <h2 id="groupModalTitle" className="text-lg font-extrabold tracking-tight text-kiber-ink">
              {mode === 'create' ? 'Новая группа' : 'Редактировать группу'}
            </h2>
            <p className="text-xs sm:text-[13px] text-kiber-muted mt-0.5">
              Укажите параметры группы и при необходимости сразу прикрепите файлы анкет
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="p-2 rounded-lg text-kiber-muted hover:text-kiber-ink hover:bg-canvas transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main 2-column content */}
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left column: group metadata & dropzone */}
          <div className="lg:col-span-5 p-6 sm:p-7 space-y-4 border-b lg:border-b-0 lg:border-r border-line bg-white flex flex-col lg:overflow-y-auto">
            <div className="space-y-1.5">
              <label className="block text-[13px] font-semibold text-kiber-ink">Локация</label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-canvas rounded-xl border border-line">
                {LOCATIONS.map((loc) => {
                  const active = location === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setLocation(loc.id)}
                      className={`py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-white text-kiber-ink shadow-sm border border-line'
                          : 'text-kiber-muted hover:text-kiber-ink border border-transparent'
                      }`}
                    >
                      {loc.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="groupNameInput" className="block text-[13px] font-semibold text-kiber-ink">
                Название группы
              </label>
              <input
                id="groupNameInput"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например: Суббота 12:00 · 9–11 лет"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line-strong bg-white text-sm text-kiber-ink placeholder:text-kiber-muted focus:outline-none focus:ring-2 focus:ring-kiber-teal/40 focus:border-kiber-teal"
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="groupNoteInput" className="block text-[13px] font-semibold text-kiber-ink">
                Примечание <span className="text-kiber-muted font-normal">(необязательно)</span>
              </label>
              <input
                id="groupNoteInput"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Тьютор, расписание или номер модуля"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-white text-sm text-kiber-ink placeholder:text-kiber-muted focus:outline-none focus:ring-2 focus:ring-kiber-teal/40 focus:border-kiber-teal"
              />
            </div>

            <div className="space-y-1.5 flex-1 flex flex-col">
              <label className="block text-[13px] font-semibold text-kiber-ink">
                {mode === 'create'
                  ? 'Файлы анкет (необязательно)'
                  : 'Добавить новые файлы в эту группу'}
              </label>
              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  addFiles(e.dataTransfer.files);
                }}
                onClick={() => inputRef.current?.click()}
                className={`flex-1 min-h-[160px] border-2 border-dashed rounded-xl px-5 py-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-kiber-teal bg-kiber-teal-soft/70'
                    : 'border-line-strong bg-surface-subtle hover:bg-[#eef3f6] hover:border-kiber-teal/70'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-kiber-teal-soft flex items-center justify-center mb-2.5">
                  <Upload className="w-5 h-5 text-kiber-teal-dark" />
                </div>
                <div className="text-sm font-bold text-kiber-ink">
                  Перетащите файлы или нажмите для выбора
                </div>
                <div className="text-xs text-kiber-muted mt-1 leading-relaxed">
                  Поддерживаются .doc, .docx, .xlsx, .xls, .txt и .csv
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  accept=".doc,.docx,.xlsx,.xls,.txt,.csv,.html,.htm,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/plain,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {queueWarning && (
              <p className="flex items-start gap-2 text-xs font-medium text-[#7c4a03] bg-[#fffaf0] border border-[#f2d399] rounded-xl px-3.5 py-2.5 leading-snug">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#b4690e]" />
                <span>{queueWarning}</span>
              </p>
            )}

            {error && (
              <p className="flex items-start gap-2 text-xs font-medium text-kiber-coral bg-[#fdf2f3] border border-[#f5d0d4] rounded-xl px-3.5 py-2.5 leading-snug">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}
          </div>

          {/* Right column: spacious file preview & duplicate check */}
          <div className="lg:col-span-7 p-6 sm:p-7 bg-surface-subtle flex flex-col min-h-[260px] lg:min-h-0">
            {!files.length ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12 border border-line border-dashed rounded-xl bg-white/70">
                <FileText className="w-10 h-10 text-line-strong mb-3" />
                <div className="text-sm font-bold text-kiber-ink">Файлы не прикреплены</div>
                <p className="text-xs text-kiber-muted mt-1.5 max-w-sm leading-relaxed">
                  Можно сохранить группу сейчас и загрузить анкеты позже, либо перетащить файлы
                  слева — дубликаты проверятся автоматически.
                </p>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col gap-4">
                {/* Summary KPI strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
                  <div className="bg-white border border-line rounded-xl px-3.5 py-2.5">
                    <div className="text-[11px] font-medium text-kiber-muted">Выбрано</div>
                    <div className="text-xl font-extrabold font-mono tabular-nums text-kiber-ink leading-tight mt-0.5">
                      {files.length}
                    </div>
                  </div>
                  <div className="bg-[#f0fdf8] border border-[#b7ebd5] rounded-xl px-3.5 py-2.5">
                    <div className="text-[11px] font-medium text-[#065f46]">К добавлению</div>
                    <div className="text-xl font-extrabold font-mono tabular-nums text-[#065f46] leading-tight mt-0.5">
                      {checking ? '…' : validFiles.length}
                    </div>
                  </div>
                  <div
                    className={`border rounded-xl px-3.5 py-2.5 ${
                      duplicateFilesCount > 0
                        ? 'bg-[#fffaf0] border-[#f2d399]'
                        : 'bg-white border-line'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium ${
                        duplicateFilesCount > 0 ? 'text-[#924f06]' : 'text-kiber-muted'
                      }`}
                    >
                      Дубликаты
                    </div>
                    <div
                      className={`text-xl font-extrabold font-mono tabular-nums leading-tight mt-0.5 ${
                        duplicateFilesCount > 0 ? 'text-[#b4690e]' : 'text-kiber-ink'
                      }`}
                    >
                      {checking ? '…' : duplicateFilesCount}
                    </div>
                  </div>
                  <div
                    className={`border rounded-xl px-3.5 py-2.5 ${
                      failedFilesCount > 0
                        ? 'bg-[#fdf2f3] border-[#f5d0d4]'
                        : 'bg-white border-line'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium ${
                        failedFilesCount > 0 ? 'text-kiber-coral' : 'text-kiber-muted'
                      }`}
                    >
                      Ошибки
                    </div>
                    <div
                      className={`text-xl font-extrabold font-mono tabular-nums leading-tight mt-0.5 ${
                        failedFilesCount > 0 ? 'text-kiber-coral' : 'text-kiber-ink'
                      }`}
                    >
                      {checking ? '…' : failedFilesCount}
                    </div>
                  </div>
                </div>

                {/* Filter tabs & bulk actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-line rounded-lg text-xs">
                    {(
                      [
                        { id: 'all', label: `Все (${files.length})` },
                        { id: 'ok', label: `Новые (${validFiles.length})` },
                        { id: 'duplicate', label: `Дубли (${duplicateFilesCount})` },
                        { id: 'error', label: `Ошибки (${failedFilesCount})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setListFilter(tab.id)}
                        className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap tabular-nums ${
                          listFilter === tab.id
                            ? 'bg-kiber-ink text-white'
                            : 'text-kiber-muted hover:text-kiber-ink'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {duplicateFilesCount > 0 && !checking && (
                      <button
                        type="button"
                        onClick={removeDuplicatesFromList}
                        className="font-semibold text-[#924f06] hover:underline whitespace-nowrap"
                      >
                        Убрать дубликаты
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setFiles([]);
                        setQueueWarning('');
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-kiber-muted hover:text-kiber-coral whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Очистить всё
                    </button>
                  </div>
                </div>

                {checking && (
                  <div className="flex items-center gap-2 text-xs font-medium text-kiber-ink-soft bg-white border border-line rounded-xl px-4 py-2.5 shrink-0">
                    <Loader2 className="w-4 h-4 animate-spin text-kiber-teal-dark shrink-0" />
                    <span>Проверка файлов на дубликаты…</span>
                  </div>
                )}

                {/* Spacious scrollable list */}
                <div className="flex-1 min-h-[180px] overflow-y-auto bg-white border border-line rounded-xl divide-y divide-line">
                  {indexedFiles.length === 0 ? (
                    <div className="px-4 py-10 text-center text-xs text-kiber-muted">
                      В этом фильтре нет файлов.
                    </div>
                  ) : (
                    indexedFiles.map(({ file: f, idx, detail }) => {
                      const isDup = detail?.status === 'duplicate';
                      const isErr = detail?.status === 'error';
                      const hasPartialDup = detail?.status === 'ok' && detail.duplicates > 0;
                      const sizeKb = Math.max(1, Math.round(f.size / 1024));
                      return (
                        <div
                          key={`${f.name}_${f.size}_${idx}`}
                          className={`flex items-start justify-between gap-3 px-4 py-3 text-[13px] transition-colors ${
                            isErr
                              ? 'bg-[#fdf2f3]/70'
                              : isDup
                                ? 'bg-[#fffaf0]/80'
                                : 'hover:bg-surface-subtle'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="mt-0.5 shrink-0">
                              {isErr ? (
                                <AlertCircle className="w-4 h-4 text-kiber-coral" />
                              ) : isDup ? (
                                <AlertTriangle className="w-4 h-4 text-[#b4690e]" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                                <span
                                  className={`font-semibold break-all ${
                                    isDup
                                      ? 'text-[#924f06] line-through opacity-85'
                                      : isErr
                                        ? 'text-kiber-coral'
                                        : 'text-kiber-ink'
                                  }`}
                                >
                                  {f.name}
                                </span>
                                <span className="text-[11px] font-mono text-kiber-muted tabular-nums whitespace-nowrap">
                                  {sizeKb} КБ
                                </span>
                              </div>
                              {detail && (
                                <p
                                  className={`text-xs mt-0.5 leading-snug ${
                                    isErr
                                      ? 'text-kiber-coral'
                                      : isDup || hasPartialDup
                                        ? 'text-[#924f06]'
                                        : 'text-[#065f46]'
                                  }`}
                                >
                                  {isDup
                                    ? detail.message || 'Дубликат — автоматически исключён'
                                    : isErr
                                      ? detail.message || 'Не удалось распознать файл'
                                      : hasPartialDup
                                        ? detail.message
                                        : `Будет добавлен${detail.added > 1 ? ` (анкет: ${detail.added})` : ''}`}
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFile(idx)}
                            className="p-1.5 rounded-lg text-kiber-muted hover:text-kiber-coral hover:bg-white transition-colors shrink-0"
                            aria-label={`Убрать ${f.name}`}
                            title="Убрать файл из списка"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pinned footer */}
        <div className="px-6 sm:px-7 py-4 border-t border-line bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs sm:text-[13px] min-w-0">
            {!files.length ? (
              <span className="text-kiber-muted">
                {mode === 'create' ? 'Готово к созданию группы' : 'Измените поля или добавьте файлы'}
              </span>
            ) : checking ? (
              <span className="text-kiber-ink-soft font-medium">Идёт проверка на дубликаты…</span>
            ) : validFiles.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span className="font-bold text-kiber-ink">
                  Будет добавлено файлов без дубликатов:{' '}
                  <span className="font-mono tabular-nums text-[#065f46]">{validFiles.length}</span>
                  {addedRecordsCount !== validFiles.length
                    ? ` (анкет: ${addedRecordsCount})`
                    : ''}
                </span>
                {(duplicateFilesCount > 0 || duplicateRecordsCount > 0) && (
                  <span className="text-xs font-medium text-[#924f06] tabular-nums">
                    · исключено дубликатов:{' '}
                    {duplicateFilesCount > 0 ? duplicateFilesCount : duplicateRecordsCount}
                  </span>
                )}
              </div>
            ) : (
              <span className="font-semibold text-[#924f06]">
                Новых файлов для добавления нет (0) — все дубликаты автоматически исключены
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl border border-line bg-white hover:bg-canvas text-sm font-semibold text-kiber-ink-soft transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={submitting || checking}
              className="px-5 py-2.5 rounded-xl bg-kiber-teal-dark hover:bg-[#036d72] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {submitting
                ? 'Сохранение…'
                : checking
                  ? 'Проверка…'
                  : mode === 'create'
                    ? validFiles.length > 0
                      ? duplicateRecordsCount > 0 || failedFilesCount > 0
                        ? `Создать и добавить без дублей (${validFiles.length})`
                        : `Создать и добавить (${validFiles.length})`
                      : 'Создать группу'
                    : validFiles.length > 0
                      ? duplicateRecordsCount > 0 || failedFilesCount > 0
                        ? `Сохранить и добавить без дублей (${validFiles.length})`
                        : `Сохранить и добавить (${validFiles.length})`
                      : 'Сохранить изменения'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
