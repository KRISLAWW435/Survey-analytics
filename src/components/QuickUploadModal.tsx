import { FileText, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { LOCATIONS } from '../constants';
import type { GroupRecord, LocationId } from '../types';

export function QuickUploadModal({
  groups,
  defaultLocation,
  defaultGroupId,
  onClose,
  onUpload,
  onRequestCreateGroup,
}: {
  groups: GroupRecord[];
  defaultLocation: LocationId;
  defaultGroupId: string | null;
  onClose: () => void;
  onUpload: (files: File[], location: LocationId, groupId: string | null) => Promise<void> | void;
  onRequestCreateGroup: (location: LocationId) => void;
}) {
  const [location, setLocation] = useState<LocationId>(defaultLocation);
  const [groupId, setGroupId] = useState<string>(defaultGroupId || '');
  const [files, setFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const locationGroups = groups.filter((g) => g.location === location);

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const incoming = Array.from(list);
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}_${f.size}`));
      return [...prev, ...incoming.filter((f) => !seen.has(`${f.name}_${f.size}`))];
    });
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!files.length) {
      setError('Выберите хотя бы один файл анкеты (.doc, .txt или .csv).');
      return;
    }
    setSubmitting(true);
    try {
      await onUpload(files, location, groupId || null);
      onClose();
    } catch {
      setError('Не удалось обработать файлы.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1a242d]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickUploadTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="bg-white border border-line rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-line">
          <h2 id="quickUploadTitle" className="text-base font-bold text-kiber-ink">
            Загрузить файлы анкет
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
          <div className="space-y-1.5">
            <label className="block text-[13px] font-semibold text-kiber-ink">Локация</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-canvas rounded-lg border border-line">
              {LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    setLocation(loc.id);
                    setGroupId('');
                  }}
                  className={`py-2 px-3 rounded-md text-sm font-semibold transition-colors ${
                    location === loc.id
                      ? 'bg-white text-kiber-ink shadow-sm border border-line'
                      : 'text-kiber-muted hover:text-kiber-ink border border-transparent'
                  }`}
                >
                  {loc.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="uploadGroupSelect" className="text-[13px] font-semibold text-kiber-ink">
                Группа
              </label>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestCreateGroup(location);
                }}
                className="text-xs font-semibold text-kiber-teal-dark hover:underline"
              >
                + Создать новую группу
              </button>
            </div>
            <select
              id="uploadGroupSelect"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-line-strong bg-white text-sm text-kiber-ink"
            >
              <option value="">Без группы (распределить позже)</option>
              {locationGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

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
            className={`border border-dashed rounded-lg px-4 py-6 text-center cursor-pointer transition-colors ${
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
              Можно выбрать несколько файлов .doc, .txt или .csv сразу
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
            <div className="border border-line rounded-lg divide-y divide-line max-h-40 overflow-y-auto">
              {files.map((f, idx) => (
                <div key={`${f.name}_${idx}`} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <span className="flex items-center gap-2 min-w-0 text-kiber-ink">
                    <FileText className="w-3.5 h-3.5 text-kiber-teal-dark shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-kiber-muted hover:text-kiber-coral shrink-0"
                  >
                    Убрать
                  </button>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-kiber-coral bg-[#fdf2f3] border border-[#f5d0d4] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-sm font-semibold text-kiber-ink-soft"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] disabled:opacity-60 text-white text-sm font-semibold"
            >
              {submitting ? 'Обработка…' : `Загрузить${files.length ? ` (${files.length})` : ''}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
