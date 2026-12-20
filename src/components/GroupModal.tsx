import { FileText, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { LOCATIONS } from '../constants';
import type { GroupRecord, LocationId } from '../types';

export function GroupModal({
  mode,
  initialGroup,
  defaultLocation = 'mongora',
  onClose,
  onSave,
}: {
  mode: 'create' | 'edit';
  initialGroup?: GroupRecord;
  defaultLocation?: LocationId;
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
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (list: FileList | null) => {
    if (!list || !list.length) return;
    const incoming = Array.from(list);
    setFiles((prev) => {
      const existingKeys = new Set(prev.map((f) => `${f.name}_${f.size}`));
      const unique = incoming.filter((f) => !existingKeys.has(`${f.name}_${f.size}`));
      return [...prev, ...unique];
    });
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Введите название группы, например «Суббота 12:00 (9–11 лет)».');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSave({ name: trimmed, location, note: note.trim(), files });
      onClose();
    } catch {
      setError('Не удалось сохранить группу. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1a242d]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="groupModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="bg-white border border-line rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-line">
          <h2 id="groupModalTitle" className="text-base font-bold text-kiber-ink">
            {mode === 'create' ? 'Новая группа' : 'Редактировать группу'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="p-1.5 rounded-lg text-kiber-muted hover:text-kiber-ink hover:bg-canvas transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Location selection */}
          <div className="space-y-1.5">
            <label className="block text-[13px] font-semibold text-kiber-ink">Локация</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-canvas rounded-lg border border-line">
              {LOCATIONS.map((loc) => {
                const active = location === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setLocation(loc.id)}
                    className={`py-2 px-3 rounded-md text-sm font-semibold transition-colors ${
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

          {/* Group name */}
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
              className="w-full px-3.5 py-2.5 rounded-lg border border-line-strong bg-white text-sm text-kiber-ink placeholder:text-kiber-muted focus:outline-none focus:ring-2 focus:ring-kiber-teal/40 focus:border-kiber-teal"
              autoFocus
            />
          </div>

          {/* Note */}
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
              className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-white text-sm text-kiber-ink placeholder:text-kiber-muted focus:outline-none focus:ring-2 focus:ring-kiber-teal/40 focus:border-kiber-teal"
            />
          </div>

          {/* Multi-file attach */}
          <div className="space-y-2">
            <label className="block text-[13px] font-semibold text-kiber-ink">
              {mode === 'create'
                ? 'Файлы анкет (можно выбрать сразу несколько)'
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
              className={`border border-dashed rounded-lg px-4 py-5 text-center cursor-pointer transition-colors ${
                dragActive
                  ? 'border-kiber-teal bg-kiber-teal-soft/60'
                  : 'border-line-strong bg-surface-subtle hover:bg-[#eef3f6]'
              }`}
            >
              <Upload className="w-5 h-5 mx-auto text-kiber-teal-dark mb-1.5" />
              <div className="text-sm font-medium text-kiber-ink">
                Перетащите файлы сюда или нажмите для выбора
              </div>
              <div className="text-xs text-kiber-muted mt-1">
                Поддерживаются .doc, .txt, .csv (до нескольких десятков за раз)
              </div>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".doc,.txt,.csv,.html,.htm,application/msword,text/plain,text/csv"
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            {files.length > 0 && (
              <div className="border border-line rounded-lg divide-y divide-line max-h-36 overflow-y-auto">
                {files.map((f, idx) => (
                  <div key={`${f.name}_${idx}`} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0 text-kiber-ink">
                      <FileText className="w-3.5 h-3.5 text-kiber-teal-dark shrink-0" />
                      <span className="truncate">{f.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="text-kiber-muted hover:text-kiber-coral shrink-0 px-1"
                      aria-label={`Убрать ${f.name}`}
                    >
                      Убрать
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="text-xs font-medium text-kiber-coral bg-[#fdf2f3] border border-[#f5d0d4] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-sm font-semibold text-kiber-ink-soft transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {submitting
                ? 'Сохранение…'
                : mode === 'create'
                  ? files.length > 0
                    ? `Создать и загрузить (${files.length})`
                    : 'Создать группу'
                  : 'Сохранить изменения'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
