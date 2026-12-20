import { FolderPlus, Upload } from 'lucide-react';
import type { LocationId } from '../types';

export function EmptyState({
  title,
  description,
  onCreateGroup,
  onImportBackup,
  onQuickUpload,
  showActions = true,
}: {
  title: string;
  description: string;
  onCreateGroup?: (location?: LocationId) => void;
  onImportBackup?: () => void;
  onQuickUpload?: () => void;
  showActions?: boolean;
}) {
  return (
    <div className="bg-white border border-line rounded-xl px-6 py-12 text-center max-w-2xl mx-auto w-full">
      <div className="w-12 h-12 rounded-xl bg-kiber-teal-soft text-kiber-teal-dark flex items-center justify-center mx-auto mb-4">
        <FolderPlus className="w-6 h-6" />
      </div>
      <h2 className="text-lg font-bold text-kiber-ink mb-2">{title}</h2>
      <p className="text-sm text-kiber-ink-soft leading-relaxed max-w-md mx-auto mb-6">
        {description}
      </p>

      {showActions && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {onCreateGroup && (
            <button
              type="button"
              onClick={() => onCreateGroup('mongora')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <FolderPlus className="w-4 h-4" />
              Создать группу и загрузить файлы
            </button>
          )}
          {onQuickUpload && (
            <button
              type="button"
              onClick={onQuickUpload}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-line-strong bg-white hover:bg-surface-subtle text-kiber-ink text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Быстрая загрузка файлов
            </button>
          )}
          {onImportBackup && (
            <button
              type="button"
              onClick={onImportBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-line bg-surface-subtle hover:bg-[#eef2f5] text-kiber-ink-soft text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Восстановить резервную копию (JSON)
            </button>
          )}
        </div>
      )}

      <div className="mt-6 pt-5 border-t border-line flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-kiber-muted">
        <span>Локации: Монгора и Победа</span>
        <span aria-hidden="true">·</span>
        <span>Форматы: .doc, .txt, .csv</span>
        <span aria-hidden="true">·</span>
        <span>Хранение: локально в браузере</span>
      </div>
    </div>
  );
}
