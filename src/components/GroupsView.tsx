import {
  Download,
  FileText,
  FolderPlus,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { LOCATIONS, LOCATION_MAP } from '../constants';
import { computeAnalytics } from '../lib/analytics';
import type { GroupRecord, LocationId, SurveyRecord } from '../types';

export function GroupsView({
  groups,
  surveys,
  storageEngine,
  onCreateGroup,
  onEditGroup,
  onDeleteGroup,
  onDeleteGroupsBulk,
  onUploadToTarget,
  onDeleteFileFromGroup,
  onSelectGroupAndOpen,
  onExportJson,
  onImportJson,
  onExportCsv,
  onClearAll,
}: {
  groups: GroupRecord[];
  surveys: SurveyRecord[];
  storageEngine: 'indexeddb' | 'localstorage';
  onCreateGroup: (location: LocationId) => void;
  onEditGroup: (group: GroupRecord) => void;
  onDeleteGroup: (groupId: string, deleteSurveys: boolean) => void;
  onDeleteGroupsBulk: (groupIds: string[], deleteSurveys: boolean) => void;
  onUploadToTarget: (files: FileList, location: LocationId, groupId: string | null) => void;
  onDeleteFileFromGroup: (groupId: string | null, location: LocationId, fileName: string) => void;
  onSelectGroupAndOpen: (location: LocationId, groupId: string | 'UNASSIGNED', tab: 'overview' | 'parents') => void;
  onExportJson: () => void;
  onImportJson: (file: File, mode: 'merge' | 'replace') => void;
  onExportCsv: (scope: 'all' | 'filtered') => void;
  onClearAll: () => void;
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearLocId, setConfirmClearLocId] = useState<LocationId | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [selectedGroupIds, setSelectedGroupIds] = useState<Set<string>>(() => new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [backupMode, setBackupMode] = useState<'merge' | 'replace'>('merge');
  const [expandedFilesGroupId, setExpandedFilesGroupId] = useState<string | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const groupUploadRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const unassignedUploadRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const toggleSelected = (groupId: string) => {
    setSelectedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
    setConfirmBulkDelete(false);
  };

  const selectedArray = Array.from(selectedGroupIds).filter((id) =>
    groups.some((g) => g.id === id)
  );
  const selectedSurveyCount = surveys.filter(
    (s) => s.groupId && selectedGroupIds.has(s.groupId)
  ).length;

  return (
    <div className="space-y-6">
      {/* Bulk Delete Toolbar */}
      {selectedArray.length > 0 && (
        <div className="bg-[#fdf2f3] border border-[#f5d0d4] rounded-xl px-5 py-3 flex items-center justify-between gap-3 flex-wrap text-xs">
          <span className="font-semibold text-kiber-coral tabular-nums">
            Выбрано групп: {selectedArray.length} (анкет внутри: {selectedSurveyCount})
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {!confirmBulkDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedSurveyCount === 0) {
                      onDeleteGroupsBulk(selectedArray, true);
                      setSelectedGroupIds(new Set());
                    } else {
                      setConfirmBulkDelete(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-kiber-coral text-white font-semibold hover:brightness-110"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Удалить выбранные
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGroupIds(new Set());
                    setConfirmBulkDelete(false);
                  }}
                  className="px-2.5 py-1.5 text-kiber-ink-soft font-semibold hover:text-kiber-ink"
                >
                  Снять выбор
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteGroupsBulk(selectedArray, false);
                    setSelectedGroupIds(new Set());
                    setConfirmBulkDelete(false);
                  }}
                  className="px-3 py-1.5 rounded-md bg-white border border-line text-kiber-ink font-semibold hover:bg-canvas"
                >
                  Оставить анкеты без группы
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteGroupsBulk(selectedArray, true);
                    setSelectedGroupIds(new Set());
                    setConfirmBulkDelete(false);
                  }}
                  className="px-3 py-1.5 rounded-md bg-kiber-coral text-white font-semibold hover:brightness-110"
                >
                  Удалить вместе с анкетами
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="px-2 py-1.5 text-kiber-ink-soft font-medium"
                >
                  Отмена
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Locations and groups */}
      {LOCATIONS.map((loc) => {
        const locGroups = groups.filter((g) => g.location === loc.id);
        const unassignedSurveys = surveys.filter((s) => s.location === loc.id && s.groupId === null);
        const locSurveysTotal = surveys.filter((s) => s.location === loc.id).length;
        const locGroupIds = locGroups.map((g) => g.id);
        const locGroupSurveyCount = surveys.filter(
          (s) => s.groupId && locGroupIds.includes(s.groupId)
        ).length;
        const allLocSelected =
          locGroups.length > 0 && locGroups.every((g) => selectedGroupIds.has(g.id));

        return (
          <section key={loc.id} className="bg-white border border-line rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                {locGroups.length > 1 && (
                  <input
                    type="checkbox"
                    checked={allLocSelected}
                    onChange={() => {
                      setSelectedGroupIds((prev) => {
                        const next = new Set(prev);
                        if (allLocSelected) {
                          locGroupIds.forEach((id) => next.delete(id));
                        } else {
                          locGroupIds.forEach((id) => next.add(id));
                        }
                        return next;
                      });
                      setConfirmBulkDelete(false);
                    }}
                    aria-label={`Выбрать все группы локации ${loc.name}`}
                    className="w-4 h-4 accent-[#04868c] cursor-pointer rounded"
                  />
                )}
                <div>
                  <h2 className="text-base font-bold text-kiber-ink">{loc.name}</h2>
                  <p className="text-xs text-kiber-muted mt-0.5 tabular-nums">
                    {locGroups.length} групп · {locSurveysTotal} анкет
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {locGroups.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmClearLocId(confirmClearLocId === loc.id ? null : loc.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-white hover:bg-[#fdf2f3] hover:text-kiber-coral text-xs font-semibold text-kiber-ink-soft transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Удалить все группы
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onCreateGroup(loc.id)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Добавить группу в «{loc.name}»
                </button>
              </div>
            </div>

            {confirmClearLocId === loc.id && (
              <div className="px-6 py-3 bg-[#fdf2f3] border-b border-[#f5d0d4] flex items-center justify-between gap-3 flex-wrap text-xs">
                <span className="text-kiber-coral font-semibold">
                  Удалить все {locGroups.length} групп в «{loc.name}»? (анкет в группах: {locGroupSurveyCount})
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {locGroupSurveyCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteGroupsBulk(locGroupIds, false);
                        setConfirmClearLocId(null);
                      }}
                      className="px-3 py-1.5 rounded-md bg-white border border-line text-kiber-ink font-semibold hover:bg-canvas"
                    >
                      Оставить анкеты без группы
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteGroupsBulk(locGroupIds, true);
                      setConfirmClearLocId(null);
                    }}
                    className="px-3 py-1.5 rounded-md bg-kiber-coral text-white font-semibold hover:brightness-110"
                  >
                    {locGroupSurveyCount > 0 ? 'Удалить вместе с анкетами' : 'Да, удалить все'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearLocId(null)}
                    className="px-2 py-1.5 text-kiber-ink-soft font-medium"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}

            {locGroups.length === 0 && unassignedSurveys.length === 0 ? (
              <div className="px-6 py-8 text-center">
                <p className="text-sm text-kiber-muted mb-3">
                  В локации «{loc.name}» пока нет групп и загруженных анкет.
                </p>
                <button
                  type="button"
                  onClick={() => onCreateGroup(loc.id)}
                  className="text-xs font-semibold text-kiber-teal-dark hover:underline"
                >
                  Создать первую группу для локации {loc.name}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {locGroups.map((group) => {
                  const gSurveys = surveys.filter((s) => s.groupId === group.id);
                  const gData = computeAnalytics(gSurveys, group.name, 'все возрасты');
                  const fileMap = new Map<string, number>();
                  gSurveys.forEach((s) => {
                    fileMap.set(s.sourceFile, (fileMap.get(s.sourceFile) || 0) + 1);
                  });
                  const files = Array.from(fileMap.entries());
                  const filesExpanded = expandedFilesGroupId === group.id;
                  const confirmingDelete = confirmDeleteId === group.id;
                  const isSelected = selectedGroupIds.has(group.id);

                  return (
                    <div
                      key={group.id}
                      className={`px-6 py-4 space-y-3 transition-colors ${
                        isSelected ? 'bg-kiber-teal-soft/35' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelected(group.id)}
                            aria-label={`Выбрать группу ${group.name}`}
                            className="mt-1 w-4 h-4 accent-[#04868c] cursor-pointer rounded shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2.5 flex-wrap">
                              <h3 className="text-[15px] font-bold text-kiber-ink">{group.name}</h3>
                              <span className="text-xs text-kiber-muted tabular-nums">
                                {gSurveys.length} анкет · {files.length} файлов
                                {gSurveys.length > 0 && ` · интерес ${gData.happyPct}%`}
                                {gData.urgentRows.length > 0 && (
                                  <span className="text-kiber-coral font-semibold">
                                    {' '}· срочных: {gData.urgentRows.length}
                                  </span>
                                )}
                              </span>
                            </div>
                            {group.note && (
                              <p className="text-xs text-kiber-muted mt-1">{group.note}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <input
                            ref={(el) => {
                              groupUploadRefs.current[group.id] = el;
                            }}
                            type="file"
                            multiple
                            accept=".doc,.docx,.xlsx,.xls,.txt,.csv,.html,.htm,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/plain,text/csv"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.length) {
                                onUploadToTarget(e.target.files, group.location, group.id);
                              }
                              e.target.value = '';
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => groupUploadRefs.current[group.id]?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-kiber-teal-soft text-kiber-teal-dark hover:bg-[#d3f2f3] text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            Добавить файлы
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectGroupAndOpen(group.location, group.id, 'parents')}
                            className="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-canvas text-xs font-semibold text-kiber-ink transition-colors whitespace-nowrap"
                          >
                            Анкеты
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectGroupAndOpen(group.location, group.id, 'overview')}
                            className="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-canvas text-xs font-semibold text-kiber-ink transition-colors whitespace-nowrap"
                          >
                            Аналитика
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditGroup(group)}
                            aria-label={`Редактировать ${group.name}`}
                            className="p-1.5 rounded-lg border border-line bg-white hover:bg-canvas text-kiber-ink-soft transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (gSurveys.length === 0) {
                                onDeleteGroup(group.id, true);
                              } else {
                                setConfirmDeleteId(confirmingDelete ? null : group.id);
                              }
                            }}
                            aria-label={`Удалить ${group.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line bg-white hover:bg-[#fdf2f3] hover:border-[#f5d0d4] hover:text-kiber-coral text-xs font-semibold text-kiber-ink-soft transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Удалить
                          </button>
                        </div>
                      </div>

                      {/* Inline delete confirmation for non-empty group */}
                      {confirmingDelete && (
                        <div className="bg-[#fdf2f3] border border-[#f5d0d4] rounded-lg px-4 py-3 flex items-center justify-between gap-3 flex-wrap text-xs">
                          <span className="text-kiber-coral font-medium">
                            Удалить группу «{group.name}»? В ней {gSurveys.length} анкет.
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteGroup(group.id, false);
                                setConfirmDeleteId(null);
                              }}
                              className="px-3 py-1.5 rounded-md bg-white border border-line text-kiber-ink font-semibold hover:bg-canvas"
                            >
                              Оставить анкеты без группы
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteGroup(group.id, true);
                                setConfirmDeleteId(null);
                              }}
                              className="px-3 py-1.5 rounded-md bg-kiber-coral text-white font-semibold hover:brightness-110"
                            >
                              Удалить вместе с анкетами
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-kiber-ink-soft hover:text-kiber-ink font-medium"
                            >
                              Отмена
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Files toggle */}
                      {files.length > 0 && (
                        <div className="pt-0.5 pl-7">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFilesGroupId(filesExpanded ? null : group.id)
                            }
                            className="text-xs font-semibold text-kiber-ink-soft hover:text-kiber-teal-dark"
                          >
                            {filesExpanded
                              ? 'Скрыть список файлов'
                              : `Показать загруженные файлы (${files.length})`}
                          </button>
                          {filesExpanded && (
                            <div className="mt-2 border-t border-line divide-y divide-line">
                              {files.map(([fname, count]) => (
                                <div
                                  key={fname}
                                  className="py-2 flex items-center justify-between gap-3 text-xs"
                                >
                                  <span className="flex items-center gap-2 min-w-0 text-kiber-ink">
                                    <FileText className="w-3.5 h-3.5 text-kiber-muted shrink-0" />
                                    <span className="truncate">{fname}</span>
                                    <span className="text-kiber-muted font-mono tabular-nums shrink-0">
                                      ({count} анкет)
                                    </span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onDeleteFileFromGroup(group.id, group.location, fname)
                                    }
                                    className="text-kiber-muted hover:text-kiber-coral font-medium shrink-0"
                                  >
                                    Удалить файл
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Unassigned bucket for this location */}
                {unassignedSurveys.length > 0 && (
                  <div className="px-6 py-4 bg-surface-subtle space-y-2">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <h3 className="text-sm font-semibold text-kiber-ink">
                          Без группы ({LOCATION_MAP[loc.id].name})
                        </h3>
                        <p className="text-xs text-kiber-muted tabular-nums">
                          {unassignedSurveys.length} анкет, ещё не распределённых по группам
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          ref={(el) => {
                            unassignedUploadRefs.current[loc.id] = el;
                          }}
                          type="file"
                          multiple
                          accept=".doc,.docx,.xlsx,.xls,.txt,.csv,.html,.htm,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/plain,text/csv"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              onUploadToTarget(e.target.files, loc.id, null);
                            }
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => unassignedUploadRefs.current[loc.id]?.click()}
                          className="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-canvas text-xs font-semibold text-kiber-ink whitespace-nowrap"
                        >
                          Добавить файлы
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectGroupAndOpen(loc.id, 'UNASSIGNED', 'parents')}
                          className="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-canvas text-xs font-semibold text-kiber-ink whitespace-nowrap"
                        >
                          Распределить анкеты
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}

      {/* Browser Storage & Backup */}
      <section className="bg-white border border-line rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-[15px] font-bold text-kiber-ink">
            Сохранение в браузере и перенос данных
          </h2>
          <p className="text-xs text-kiber-muted mt-0.5">
            Все группы, анкеты и отметки сохраняются локально ({storageEngine === 'indexeddb' ? 'IndexedDB' : 'localStorage'}).
            Выгружайте резервную копию JSON, чтобы перенести базу на другой компьютер или в другой браузер.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-line rounded-xl p-4 space-y-3 bg-surface-subtle">
            <div className="text-sm font-bold text-kiber-ink">Экспорт данных</div>
            <p className="text-xs text-kiber-ink-soft leading-relaxed">
              JSON сохраняет полную базу вместе с группами и прогрессом плана. CSV подходит для Excel и Google Таблиц.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-kiber-ink hover:bg-[#1a2229] text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Резервная копия JSON
              </button>
              <button
                type="button"
                onClick={() => onExportCsv('filtered')}
                className="px-3.5 py-2 rounded-lg border border-line-strong bg-white hover:bg-canvas text-kiber-ink text-xs font-semibold transition-colors whitespace-nowrap"
              >
                CSV (текущий фильтр)
              </button>
              <button
                type="button"
                onClick={() => onExportCsv('all')}
                className="px-3.5 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-kiber-ink-soft text-xs font-semibold transition-colors whitespace-nowrap"
              >
                CSV (вся база)
              </button>
            </div>
          </div>

          <div className="border border-line rounded-xl p-4 space-y-3 bg-surface-subtle">
            <div className="text-sm font-bold text-kiber-ink">Восстановление из JSON</div>
            <div className="flex items-center gap-1 p-1 bg-white border border-line rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setBackupMode('merge')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  backupMode === 'merge'
                    ? 'bg-kiber-ink text-white'
                    : 'text-kiber-muted hover:text-kiber-ink'
                }`}
              >
                Объединить
              </button>
              <button
                type="button"
                onClick={() => setBackupMode('replace')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  backupMode === 'replace'
                    ? 'bg-kiber-ink text-white'
                    : 'text-kiber-muted hover:text-kiber-ink'
                }`}
              >
                Заменить всё
              </button>
            </div>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJson(file, backupMode);
                e.target.value = '';
              }}
            />
            <div>
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line-strong bg-white hover:bg-canvas text-kiber-ink text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                Выбрать файл JSON
              </button>
            </div>
          </div>
        </div>

        {/* Danger zone */}
        {(groups.length > 0 || surveys.length > 0) && (
          <div className="pt-4 border-t border-line flex items-center justify-between gap-3 flex-wrap">
            {!confirmClearAll ? (
              <>
                <span className="text-xs text-kiber-muted">
                  Нужно начать заново? Очистка удалит все локальные группы, анкеты и отметки в этом браузере.
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="text-xs font-semibold text-kiber-coral hover:underline whitespace-nowrap"
                >
                  Очистить все данные
                </button>
              </>
            ) : (
              <div className="w-full bg-[#fdf2f3] border border-[#f5d0d4] rounded-lg px-4 py-3 flex items-center justify-between gap-3 flex-wrap text-xs">
                <span className="text-kiber-coral font-semibold">
                  Точно удалить все {groups.length} групп и {surveys.length} анкет из браузера?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClearAll(false);
                    }}
                    className="px-3 py-1.5 rounded-md bg-kiber-coral text-white font-semibold"
                  >
                    Да, очистить всё
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-2 py-1.5 text-kiber-ink-soft font-medium"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
