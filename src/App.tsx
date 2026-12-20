import { Download, FileDown, Save, Trash2, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AiPromptsView } from './components/AiPromptsView';
import { ChartsView } from './components/ChartsView';
import { CommentsView } from './components/CommentsView';
import { DataTransferModal } from './components/DataTransferModal';
import { EmptyState } from './components/EmptyState';
import { GroupModal } from './components/GroupModal';
import { GroupsView } from './components/GroupsView';
import { ImportResultBanner } from './components/ImportResultBanner';
import { OverviewView } from './components/OverviewView';
import { ParentsView } from './components/ParentsView';
import { PlanView } from './components/PlanView';
import { PrintReportModal } from './components/PrintReportModal';
import { ProblemsView } from './components/ProblemsView';
import { QuickUploadModal } from './components/QuickUploadModal';
import { MobileNav, Sidebar } from './components/Sidebar';
import { SurveyModal } from './components/SurveyModal';
import { LOCATIONS, LOCATION_MAP, TAB_TITLES } from './constants';
import {
  computeAnalytics,
  filterSurveys,
  formatMonthLabel,
  getAvailableMonths,
} from './lib/analytics';
import { buildExistingIndex, buildFingerprint, parseSurveyFiles } from './lib/parser';
import {
  buildCsvExport,
  buildJsonBackup,
  downloadTextFile,
  loadDatabase,
  loadLastBackupAt,
  parseJsonBackup,
  saveDatabase,
  saveLastBackupAt,
} from './lib/storage';
import type {
  AgeBucket,
  FilterState,
  GroupRecord,
  ImportSummary,
  LocationId,
  PrivacyFilter,
  ResolutionStatus,
  SurveyRecord,
  TabId,
} from './types';

const LOCATION_LABELS: Record<LocationId, string> = {
  mongora: LOCATION_MAP.mongora.name,
  pobeda: LOCATION_MAP.pobeda.name,
};

function makeGroupId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `grp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [storageEngine, setStorageEngine] = useState<'indexeddb' | 'localstorage'>('indexeddb');
  const [groups, setGroups] = useState<GroupRecord[]>([]);
  const [surveys, setSurveys] = useState<SurveyRecord[]>([]);
  const [planChecks, setPlanChecks] = useState<Record<string, Record<string, boolean>>>({});

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [filters, setFilters] = useState<FilterState>({
    location: 'ALL',
    groupId: 'ALL',
    age: 'ALL',
    privacy: 'ALL',
    month: 'ALL',
  });

  const [groupModal, setGroupModal] = useState<{
    mode: 'create' | 'edit';
    location: LocationId;
    group?: GroupRecord;
  } | null>(null);
  const [showQuickUpload, setShowQuickUpload] = useState(false);
  const [quickUploadPreset, setQuickUploadPreset] = useState<{
    location: LocationId;
    groupId: string | null;
    files: File[];
  } | null>(null);
  const [showPrintReport, setShowPrintReport] = useState(false);
  const [showDataTransfer, setShowDataTransfer] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => loadLastBackupAt());
  const [backupReminderDismissed, setBackupReminderDismissed] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [expandedParentId, setExpandedParentId] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{ id: string; orderedIds: string[] } | null>(null);
  const [confirmQuickDeleteGroupId, setConfirmQuickDeleteGroupId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  // Load persisted browser data on boot (no demo files)
  useEffect(() => {
    let active = true;
    loadDatabase()
      .then((db) => {
        if (!active) return;
        setGroups(db.groups);
        setSurveys(db.surveys);
        setPlanChecks(db.planChecks);
        setStorageEngine(db.engine);
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistAll = useCallback(
    async (
      nextGroups: GroupRecord[],
      nextSurveys: SurveyRecord[],
      nextChecks: Record<string, Record<string, boolean>>
    ) => {
      setGroups(nextGroups);
      setSurveys(nextSurveys);
      setPlanChecks(nextChecks);
      try {
        const engine = await saveDatabase(nextGroups, nextSurveys, nextChecks);
        setStorageEngine(engine);
      } catch {
        showToast('Не удалось сохранить данные в браузере (проверьте свободное место)');
      }
    },
    [showToast]
  );

  // Filter options for group dropdown
  const availableGroups = useMemo(() => {
    if (filters.location === 'ALL') return groups;
    return groups.filter((g) => g.location === filters.location);
  }, [groups, filters.location]);

  const availableMonths = useMemo(() => getAvailableMonths(surveys), [surveys]);

  // Keep groupId and month valid when data/location changes
  const effectiveFilters = useMemo<FilterState>(() => {
    let next = filters;
    if (
      filters.groupId !== 'ALL' &&
      filters.groupId !== 'UNASSIGNED' &&
      !availableGroups.some((g) => g.id === filters.groupId)
    ) {
      next = { ...next, groupId: 'ALL' };
    }
    if (
      filters.month !== 'ALL' &&
      !availableMonths.some((m) => m.key === filters.month)
    ) {
      next = { ...next, month: 'ALL' };
    }
    return next;
  }, [filters, availableGroups, availableMonths]);

  const filteredSurveys = useMemo(
    () => filterSurveys(surveys, effectiveFilters),
    [surveys, effectiveFilters]
  );

  const scopeKey = `${effectiveFilters.location}__${effectiveFilters.groupId}`;
  const currentChecks = planChecks[scopeKey] || {};

  const scopeLabel = useMemo(() => {
    const locName =
      effectiveFilters.location === 'ALL'
        ? 'Все локации (Монгора и Победа)'
        : LOCATION_MAP[effectiveFilters.location].name;
    if (effectiveFilters.groupId === 'ALL') return locName;
    if (effectiveFilters.groupId === 'UNASSIGNED') return `${locName} · Без группы`;
    const g = groups.find((x) => x.id === effectiveFilters.groupId);
    return g ? `${LOCATION_MAP[g.location].name} · ${g.name}` : locName;
  }, [effectiveFilters, groups]);

  const ageLabel =
    effectiveFilters.age === 'ALL' ? 'все возрасты' : `${effectiveFilters.age} лет`;

  const monthLabel =
    effectiveFilters.month === 'ALL' ? 'весь период' : formatMonthLabel(effectiveFilters.month);

  const analytics = useMemo(
    () => computeAnalytics(filteredSurveys, scopeLabel, ageLabel, groups),
    [filteredSurveys, scopeLabel, ageLabel, groups]
  );

  // Plan progress count
  const planProgress = useMemo(() => {
    let total = 0;
    let done = 0;
    analytics.plans.forEach((p) => {
      p.steps.forEach((_, idx) => {
        total++;
        if (currentChecks[`${p.id}_${idx}`]) done++;
      });
    });
    return { done, total };
  }, [analytics.plans, currentChecks]);

  // Batch upload helper
  const importFilesInto = useCallback(
    async (
      files: FileList | File[],
      location: LocationId,
      groupId: string | null,
      groupsSnapshot?: GroupRecord[],
      surveysSnapshot?: SurveyRecord[],
      prefixMessage?: string
    ) => {
      const targetGroups = groupsSnapshot ?? groups;
      const baseSurveys = surveysSnapshot ?? surveys;
      const existingIndex = buildExistingIndex(baseSurveys, targetGroups, LOCATION_LABELS);

      const { records, summary } = await parseSurveyFiles(files, {
        location,
        groupId,
        existingFingerprints: existingIndex.fingerprints,
        existingSources: existingIndex.sources,
        skipDuplicates: true,
      });

      setImportSummary(summary);
      const prefix = prefixMessage ? `${prefixMessage} · ` : '';

      if (records.length > 0) {
        // Also upgrade existing matching records if they were missing identity fields
        const nextSurveys = [...baseSurveys];
        const toAdd: SurveyRecord[] = [];
        let updatedCount = 0;
        const contentKey = (r: SurveyRecord) =>
          [r.timestamp, r.child_age, r.attitude, r.interests, r.barriers, r.comment, r.sourceFile]
            .map((x) => String(x || '').trim().toLowerCase())
            .join('|');

        for (const rec of records) {
          const ck = contentKey(rec);
          const hasContentKey = ck.replace(/\|/g, '').length > 0;
          const hasRecIdentity = Boolean(rec.child_name || rec.parent_name || rec.parent_contact);
          const matchIdx =
            hasContentKey && hasRecIdentity
              ? nextSurveys.findIndex(
                  (ex) =>
                    contentKey(ex) === ck && !(ex.child_name || ex.parent_name || ex.parent_contact)
                )
              : -1;
          if (matchIdx !== -1) {
            nextSurveys[matchIdx] = {
              ...nextSurveys[matchIdx],
              child_name: rec.child_name,
              parent_name: rec.parent_name,
              parent_contact: rec.parent_contact,
              fingerprint: rec.fingerprint,
            };
            updatedCount++;
          } else {
            toAdd.push(rec);
          }
        }

        const merged = [...toAdd, ...nextSurveys];
        await persistAll(targetGroups, merged, planChecks);

        const dupSuffix =
          summary.duplicateRecords > 0 ? ` · пропущено дублей: ${summary.duplicateRecords}` : '';
        if (updatedCount > 0 && toAdd.length === 0) {
          showToast(`${prefix}Обновлены имена в анкетах: ${updatedCount}${dupSuffix}`);
        } else if (updatedCount > 0) {
          showToast(`${prefix}Добавлено: ${toAdd.length}, обновлено имён: ${updatedCount}${dupSuffix}`);
        } else {
          showToast(`${prefix}Добавлено анкет: ${toAdd.length}${dupSuffix}`);
        }
      } else if (summary.duplicateRecords > 0 && summary.failedFiles === 0) {
        showToast(
          summary.duplicateRecords === 1
            ? `${prefix}Этот файл/анкета уже присутствует — повторно не добавлена`
            : `${prefix}Повторные файлы/анкеты уже присутствуют (${summary.duplicateRecords}) — не добавлены`
        );
      } else if (summary.failedFiles > 0) {
        showToast(`${prefix}Не удалось распознать выбранные файлы`);
      }
    },
    [groups, surveys, planChecks, persistAll, showToast]
  );

  const handleSaveGroupModal = async (payload: {
    name: string;
    location: LocationId;
    note: string;
    files: File[];
  }) => {
    if (groupModal?.mode === 'edit' && groupModal.group) {
      const oldGroup = groupModal.group;
      const updatedGroup: GroupRecord = {
        ...oldGroup,
        name: payload.name,
        location: payload.location,
        note: payload.note,
      };
      const nextGroups = groups.map((g) => (g.id === oldGroup.id ? updatedGroup : g));
      // Sync location for surveys attached to this group
      const nextSurveys = surveys.map((s) =>
        s.groupId === oldGroup.id ? { ...s, location: payload.location } : s
      );

      if (payload.files.length > 0) {
        await persistAll(nextGroups, nextSurveys, planChecks);
        await importFilesInto(
          payload.files,
          payload.location,
          oldGroup.id,
          nextGroups,
          nextSurveys,
          'Группа обновлена'
        );
      } else {
        await persistAll(nextGroups, nextSurveys, planChecks);
        showToast('Группа обновлена');
      }
      return;
    }

    // Create new group
    const newGroup: GroupRecord = {
      id: makeGroupId(),
      name: payload.name,
      location: payload.location,
      note: payload.note,
      createdAt: new Date().toISOString(),
    };
    const nextGroups = [...groups, newGroup];

    if (payload.files.length > 0) {
      await importFilesInto(payload.files, payload.location, newGroup.id, nextGroups);
    } else {
      await persistAll(nextGroups, surveys, planChecks);
      showToast(`Группа «${newGroup.name}» создана`);
    }
  };

  const handleDeleteGroup = async (groupId: string, deleteSurveys: boolean) => {
    const nextGroups = groups.filter((g) => g.id !== groupId);
    const nextSurveys = deleteSurveys
      ? surveys.filter((s) => s.groupId !== groupId)
      : surveys.map((s) => (s.groupId === groupId ? { ...s, groupId: null } : s));
    await persistAll(nextGroups, nextSurveys, planChecks);
    if (filters.groupId === groupId) {
      setFilters((prev) => ({ ...prev, groupId: 'ALL' }));
    }
    showToast(deleteSurveys ? 'Группа и её анкеты удалены' : 'Группа удалена, анкеты сохранены');
  };

  const handleDeleteGroupsBulk = async (groupIds: string[], deleteSurveys: boolean) => {
    const idSet = new Set(groupIds);
    const nextGroups = groups.filter((g) => !idSet.has(g.id));
    const nextSurveys = deleteSurveys
      ? surveys.filter((s) => !s.groupId || !idSet.has(s.groupId))
      : surveys.map((s) => (s.groupId && idSet.has(s.groupId) ? { ...s, groupId: null } : s));
    await persistAll(nextGroups, nextSurveys, planChecks);
    if (filters.groupId !== 'ALL' && filters.groupId !== 'UNASSIGNED' && idSet.has(filters.groupId)) {
      setFilters((prev) => ({ ...prev, groupId: 'ALL' }));
    }
    setConfirmQuickDeleteGroupId(null);
    showToast(
      deleteSurveys
        ? `Удалено групп: ${groupIds.length} (вместе с анкетами)`
        : `Удалено групп: ${groupIds.length} (анкеты сохранены)`
    );
  };

  const handleDeleteFileFromGroup = async (
    groupId: string | null,
    location: LocationId,
    fileName: string
  ) => {
    const nextSurveys = surveys.filter(
      (s) => !(s.location === location && s.groupId === groupId && s.sourceFile === fileName)
    );
    const removed = surveys.length - nextSurveys.length;
    await persistAll(groups, nextSurveys, planChecks);
    showToast(`Удалён файл «${fileName}» (${removed} анкет)`);
  };

  const handleMoveSurvey = async (
    surveyId: string,
    location: LocationId,
    groupId: string | null
  ) => {
    const nextSurveys = surveys.map((s) =>
      s.id === surveyId ? { ...s, location, groupId } : s
    );
    await persistAll(groups, nextSurveys, planChecks);
    showToast('Анкета перенесена');
  };

  const handleBulkMoveSurveys = async (
    surveyIds: string[],
    location: LocationId,
    groupId: string | null
  ) => {
    const idSet = new Set(surveyIds);
    const nextSurveys = surveys.map((s) =>
      idSet.has(s.id) ? { ...s, location, groupId } : s
    );
    await persistAll(groups, nextSurveys, planChecks);
    const gName = groupId ? groups.find((g) => g.id === groupId)?.name : null;
    showToast(
      `Перенесено анкет (${surveyIds.length}) → ${LOCATION_MAP[location].name}${
        gName ? ` · ${gName}` : ' · Без группы'
      }`
    );
  };

  const handleUpdateResolution = async (
    surveyId: string,
    patch: { resolutionStatus: ResolutionStatus; adminNote: string }
  ) => {
    const nowIso = new Date().toISOString();
    const nextSurveys = surveys.map((s) => {
      if (s.id !== surveyId) return s;
      return {
        ...s,
        resolutionStatus: patch.resolutionStatus,
        adminNote: patch.adminNote,
        resolvedAt:
          patch.resolutionStatus === 'resolved'
            ? s.resolvedAt || nowIso
            : undefined,
      };
    });
    await persistAll(groups, nextSurveys, planChecks);
    showToast(
      patch.resolutionStatus === 'resolved'
        ? 'Анкета отмечена как решённая'
        : patch.resolutionStatus === 'in_progress'
          ? 'Статус обновлён: «В работе»'
          : 'Заметка сохранена'
    );
  };

  const handleUpdateSurveyIdentity = async (
    surveyId: string,
    patch: { child_name: string; parent_name: string; parent_contact: string }
  ) => {
    const nextSurveys = surveys.map((s) => {
      if (s.id !== surveyId) return s;
      const updated = { ...s, ...patch };
      return { ...updated, fingerprint: buildFingerprint(updated) };
    });
    await persistAll(groups, nextSurveys, planChecks);
    showToast('Данные анкеты сохранены');
  };

  const handleDeleteSurvey = async (surveyId: string) => {
    const nextSurveys = surveys.filter((s) => s.id !== surveyId);
    await persistAll(groups, nextSurveys, planChecks);
    showToast('Анкета удалена');
  };

  const handleTogglePlanStep = async (stepKey: string, checked: boolean) => {
    const nextScopeChecks = { ...(planChecks[scopeKey] || {}), [stepKey]: checked };
    const nextChecks = { ...planChecks, [scopeKey]: nextScopeChecks };
    await persistAll(groups, surveys, nextChecks);
  };

  const handleExportJson = () => {
    const nowIso = new Date().toISOString();
    const content = buildJsonBackup(groups, surveys, planChecks);
    const dateStr = nowIso.slice(0, 10);
    downloadTextFile(
      `kiberone-backup-${dateStr}.json`,
      content,
      'application/json;charset=utf-8'
    );
    saveLastBackupAt(nowIso);
    setLastBackupAt(nowIso);
    setBackupReminderDismissed(true);
    showToast('Резервная копия JSON сохранена');
  };

  const handleImportJsonFile = async (file: File, mode: 'merge' | 'replace') => {
    try {
      const text = await file.text();
      const backup = parseJsonBackup(text);

      if (mode === 'replace') {
        await persistAll(backup.groups, backup.surveys, backup.planChecks);
        setFilters({ location: 'ALL', groupId: 'ALL', age: 'ALL', privacy: 'ALL', month: 'ALL' });
        showToast(
          `База восстановлена: ${backup.groups.length} групп, ${backup.surveys.length} анкет`
        );
        return;
      }

      // Merge mode
      const groupById = new Map(groups.map((g) => [g.id, g]));
      let addedGroups = 0;
      backup.groups.forEach((g) => {
        if (!groupById.has(g.id)) {
          groupById.set(g.id, g);
          addedGroups++;
        }
      });

      const seenFp = new Set<string>();
      surveys.forEach((s) => {
        if (s.fingerprint) seenFp.add(s.fingerprint);
        const cfp = buildFingerprint(s);
        if (cfp.replace(/\|/g, '').length > 0) seenFp.add(cfp);
      });
      const newSurveys: SurveyRecord[] = [];
      let skippedDuplicates = 0;
      backup.surveys.forEach((s) => {
        const cfp = buildFingerprint(s);
        if (
          (s.fingerprint && seenFp.has(s.fingerprint)) ||
          (cfp.replace(/\|/g, '').length > 0 && seenFp.has(cfp))
        ) {
          skippedDuplicates++;
          return;
        }
        if (s.fingerprint) seenFp.add(s.fingerprint);
        if (cfp.replace(/\|/g, '').length > 0) seenFp.add(cfp);
        newSurveys.push(s);
      });

      const nextChecks = { ...planChecks, ...backup.planChecks };
      await persistAll(Array.from(groupById.values()), [...newSurveys, ...surveys], nextChecks);
      showToast(
        skippedDuplicates > 0
          ? `Объединено: +${addedGroups} групп, +${newSurveys.length} анкет (пропущено дублей: ${skippedDuplicates})`
          : `Объединено: +${addedGroups} групп, +${newSurveys.length} анкет`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка чтения JSON-файла');
    }
  };

  const handleExportCsv = (scope: 'all' | 'filtered') => {
    const target = scope === 'all' ? surveys : filteredSurveys;
    if (!target.length) {
      showToast('Нет анкет для экспорта');
      return;
    }
    const csv = buildCsvExport(target, groups);
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `kiberone-surveys-${scope}-${dateStr}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    showToast(`Экспортировано анкет: ${target.length}`);
  };

  const handleClearAll = async () => {
    await persistAll([], [], {});
    setFilters({ location: 'ALL', groupId: 'ALL', age: 'ALL', privacy: 'ALL', month: 'ALL' });
    setImportSummary(null);
    showToast('Локальное хранилище очищено');
  };

  const handleCopyText = (text: string) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast('Обезличенный запрос скопирован'))
        .catch(() => showToast('Не удалось скопировать текст'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Обезличенный запрос скопирован');
      } catch {
        showToast('Не удалось скопировать текст');
      }
      document.body.removeChild(ta);
    }
  };

  const headerMeta = TAB_TITLES[activeTab] || TAB_TITLES.overview;
  const hasAnyData = surveys.length > 0;
  const showEmptyForAnalytics = !hasAnyData && activeTab !== 'groups';

  const daysSinceBackup = lastBackupAt
    ? Math.floor((Date.now() - new Date(lastBackupAt).getTime()) / 86400000)
    : null;
  const showBackupReminder =
    ready &&
    hasAnyData &&
    !backupReminderDismissed &&
    (daysSinceBackup === null || daysSinceBackup >= 7);

  return (
    <div className="min-h-screen flex bg-canvas text-kiber-ink">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        riskCount={analytics.unresolvedUrgentRows.length || analytics.unresolvedRiskRows.length}
        openRisksTotal={analytics.unresolvedRiskRows.length}
        commentsCount={analytics.notes.length}
        parentsCount={surveys.length}
        groupsCount={groups.length}
        happyPct={analytics.happyPct}
        extraYesPct={analytics.extraYesPct}
        planDone={planProgress.done}
        planTotal={planProgress.total}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row top bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-line px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[17px] sm:text-lg font-extrabold tracking-tight text-kiber-ink truncate">
              {headerMeta.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowDataTransfer(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-kiber-ink text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
              title="Сохранить данные и перенести в другой браузер или компьютер"
            >
              <Save className="w-4 h-4 text-kiber-teal-dark" />
              <span className="hidden md:inline">Сохранить данные</span>
            </button>
            {hasAnyData && (
              <button
                type="button"
                onClick={() => setShowPrintReport(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-kiber-ink text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <FileDown className="w-4 h-4 text-kiber-ink-soft" />
                <span className="hidden sm:inline">Сохранить PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowQuickUpload(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] text-white text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>Загрузить файлы</span>
            </button>
          </div>
        </header>

        <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />

        {/* Main Workspace */}
        <main className="flex-1 px-4 sm:px-6 py-5 sm:py-6 max-w-[1280px] w-full mx-auto space-y-5">
          {/* Hidden backup file input for empty state */}
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImportJsonFile(file, 'replace');
              e.target.value = '';
            }}
          />

          {/* Contextual Workspace Filter Toolbar */}
          {activeTab !== 'groups' && hasAnyData && (
            <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                {/* Location segmented control */}
                <div className="flex items-center gap-0.5 p-1 bg-white border border-line rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, location: 'ALL', groupId: 'ALL' }))}
                    className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                      effectiveFilters.location === 'ALL'
                        ? 'bg-kiber-ink text-white'
                        : 'text-kiber-muted hover:text-kiber-ink'
                    }`}
                  >
                    Все локации
                  </button>
                  {LOCATIONS.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() =>
                        setFilters((p) => ({ ...p, location: loc.id, groupId: 'ALL' }))
                      }
                      className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                        effectiveFilters.location === loc.id
                          ? 'bg-kiber-ink text-white'
                          : 'text-kiber-muted hover:text-kiber-ink'
                      }`}
                    >
                      {loc.name}
                    </button>
                  ))}
                </div>

                {/* Group selector */}
                <select
                  value={effectiveFilters.groupId}
                  onChange={(e) => {
                    setFilters((p) => ({ ...p, groupId: e.target.value }));
                    setConfirmQuickDeleteGroupId(null);
                  }}
                  aria-label="Фильтр по группе"
                  className="px-3 py-1.5 rounded-lg border border-line bg-white text-xs font-semibold text-kiber-ink max-w-[220px]"
                >
                  <option value="ALL">Все группы</option>
                  {availableGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {effectiveFilters.location === 'ALL'
                        ? `${LOCATION_MAP[g.location].name} · ${g.name}`
                        : g.name}
                    </option>
                  ))}
                  <option value="UNASSIGNED">Без группы</option>
                </select>

                {/* Quick delete button for currently selected group */}
                {effectiveFilters.groupId !== 'ALL' &&
                  effectiveFilters.groupId !== 'UNASSIGNED' &&
                  (() => {
                    const gid = effectiveFilters.groupId;
                    const gCount = surveys.filter((s) => s.groupId === gid).length;
                    if (confirmQuickDeleteGroupId === gid) {
                      return (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#fdf2f3] border border-[#f5d0d4] text-xs">
                          <span className="text-kiber-coral font-semibold whitespace-nowrap">
                            Удалить ({gCount}):
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              handleDeleteGroup(gid, false);
                              setConfirmQuickDeleteGroupId(null);
                            }}
                            className="px-2 py-0.5 rounded bg-white border border-line text-kiber-ink font-semibold whitespace-nowrap"
                          >
                            Без анкет
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleDeleteGroup(gid, true);
                              setConfirmQuickDeleteGroupId(null);
                            }}
                            className="px-2 py-0.5 rounded bg-kiber-coral text-white font-semibold whitespace-nowrap"
                          >
                            С анкетами
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmQuickDeleteGroupId(null)}
                            className="px-1 text-kiber-ink-soft"
                          >
                            Отмена
                          </button>
                        </div>
                      );
                    }
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          if (gCount === 0) {
                            handleDeleteGroup(gid, true);
                          } else {
                            setConfirmQuickDeleteGroupId(gid);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line bg-white hover:bg-[#fdf2f3] hover:border-[#f5d0d4] hover:text-kiber-coral text-xs font-semibold text-kiber-ink-soft transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Удалить группу
                      </button>
                    );
                  })()}

                {/* Age filter */}
                <select
                  value={effectiveFilters.age}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, age: e.target.value as AgeBucket }))
                  }
                  aria-label="Возраст"
                  className="px-3 py-1.5 rounded-lg border border-line bg-white text-xs font-semibold text-kiber-ink"
                >
                  <option value="ALL">Все возрасты</option>
                  <option value="6-8">6–8 лет</option>
                  <option value="9-11">9–11 лет</option>
                  <option value="12-14">12–14 лет</option>
                  <option value="15+">15+ лет</option>
                </select>

                {/* Month filter */}
                {availableMonths.length > 0 && (
                  <select
                    value={effectiveFilters.month}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, month: e.target.value }))
                    }
                    aria-label="Период"
                    className="px-3 py-1.5 rounded-lg border border-line bg-white text-xs font-semibold text-kiber-ink"
                  >
                    <option value="ALL">Весь период</option>
                    {availableMonths.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label} ({m.count})
                      </option>
                    ))}
                  </select>
                )}

                {/* Privacy filter */}
                <select
                  value={effectiveFilters.privacy}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, privacy: e.target.value as PrivacyFilter }))
                  }
                  aria-label="Тип анкеты"
                  className="px-3 py-1.5 rounded-lg border border-line bg-white text-xs font-semibold text-kiber-ink"
                >
                  <option value="ALL">Все анкеты</option>
                  <option value="ANON">Анонимные</option>
                  <option value="NAMED">Не анонимные</option>
                </select>
              </div>

              <div className="text-xs text-kiber-muted font-mono tabular-nums whitespace-nowrap">
                {scopeLabel} · {filteredSurveys.length} анкет
              </div>
            </div>
          )}

          {/* Soft backup reminder banner */}
          {showBackupReminder && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f2d399] bg-[#fffaf0] px-4 py-2.5 text-xs text-[#7c4a03]">
              <span>
                {daysSinceBackup === null
                  ? 'Данные хранятся только в этом браузере. Рекомендуем сохранить первую резервную копию JSON.'
                  : `Последняя резервная копия JSON была ${daysSinceBackup} дн. назад — сохраните свежую копию, чтобы не потерять данные.`}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#f2d399] hover:bg-[#fef3dc] text-[#7c4a03] font-semibold transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Сохранить JSON
                </button>
                <button
                  type="button"
                  onClick={() => setBackupReminderDismissed(true)}
                  aria-label="Скрыть напоминание"
                  className="p-1 rounded-md opacity-70 hover:opacity-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Import result notification */}
          {importSummary && (
            <ImportResultBanner
              summary={importSummary}
              onDismiss={() => setImportSummary(null)}
            />
          )}

          {/* Loading state */}
          {!ready ? (
            <div className="space-y-4 animate-pulse">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-28 bg-white border border-line rounded-xl" />
                ))}
              </div>
              <div className="h-64 bg-white border border-line rounded-xl" />
            </div>
          ) : showEmptyForAnalytics ? (
            <div className="py-6">
              <EmptyState
                title="Пока нет загруженных анкет"
                description="Создайте первую группу для локации «Монгора» или «Победа» и добавьте файлы опросов родителей (.doc, .docx, .xlsx, .txt или .csv). Все данные сохраняются локально в вашем браузере."
                onCreateGroup={(loc) =>
                  setGroupModal({ mode: 'create', location: loc || 'mongora' })
                }
                onQuickUpload={() => setShowQuickUpload(true)}
                onImportBackup={() => backupInputRef.current?.click()}
              />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  analytics={analytics}
                  surveys={filteredSurveys}
                  allSurveys={surveys}
                  groups={groups}
                  activeLocation={effectiveFilters.location}
                  onSelectLocation={(loc) =>
                    setFilters((p) => ({ ...p, location: loc, groupId: 'ALL' }))
                  }
                  onNavigate={setActiveTab}
                  onOpenParent={(id) => {
                    setExpandedParentId(id);
                    setActiveTab('parents');
                  }}
                />
              )}

              {activeTab === 'groups' && (
                <GroupsView
                  groups={groups}
                  surveys={surveys}
                  storageEngine={storageEngine}
                  onCreateGroup={(loc) => setGroupModal({ mode: 'create', location: loc })}
                  onEditGroup={(group) =>
                    setGroupModal({ mode: 'edit', location: group.location, group })
                  }
                  onDeleteGroup={handleDeleteGroup}
                  onDeleteGroupsBulk={handleDeleteGroupsBulk}
                  onUploadToTarget={(files, loc, grpId) => {
                    setQuickUploadPreset({
                      location: loc,
                      groupId: grpId,
                      files: Array.from(files),
                    });
                    setShowQuickUpload(true);
                  }}
                  onDeleteFileFromGroup={handleDeleteFileFromGroup}
                  onSelectGroupAndOpen={(loc, grpId, tab) => {
                    setFilters((p) => ({ ...p, location: loc, groupId: grpId }));
                    setActiveTab(tab);
                  }}
                  onExportJson={handleExportJson}
                  onImportJson={handleImportJsonFile}
                  onExportCsv={handleExportCsv}
                  onClearAll={handleClearAll}
                />
              )}

              {activeTab === 'parents' && (
                <ParentsView
                  surveys={filteredSurveys}
                  groups={groups}
                  initialExpandedId={expandedParentId}
                  onClearInitialExpanded={() => setExpandedParentId(null)}
                  onMoveSurvey={handleMoveSurvey}
                  onBulkMoveSurveys={handleBulkMoveSurveys}
                  onUpdateIdentity={handleUpdateSurveyIdentity}
                  onDeleteSurvey={handleDeleteSurvey}
                />
              )}

              {activeTab === 'problems' && (
                <ProblemsView
                  analytics={analytics}
                  onOpenParent={(id, orderedIds) => setPreviewState({ id, orderedIds })}
                  onUpdateResolution={handleUpdateResolution}
                />
              )}

              {activeTab === 'comments' && (
                <CommentsView
                  surveys={filteredSurveys}
                  groups={groups}
                  onOpenParent={(id, orderedIds) => setPreviewState({ id, orderedIds })}
                />
              )}

              {activeTab === 'plan' && (
                <PlanView
                  plans={analytics.plans}
                  checks={currentChecks}
                  scopeLabel={scopeLabel}
                  onToggleStep={handleTogglePlanStep}
                />
              )}

              {activeTab === 'charts' && (
                <ChartsView analytics={analytics} allSurveys={surveys} groups={groups} />
              )}

              {activeTab === 'ai' && (
                <AiPromptsView prompts={analytics.prompts} onCopy={handleCopyText} />
              )}
            </>
          )}
        </main>
      </div>

      {/* Group Create/Edit Modal */}
      {groupModal && (
        <GroupModal
          mode={groupModal.mode}
          initialGroup={groupModal.group}
          defaultLocation={groupModal.location}
          existingGroups={groups}
          existingSurveys={surveys}
          onClose={() => setGroupModal(null)}
          onSave={handleSaveGroupModal}
        />
      )}

      {/* Quick Multi-File Upload Modal */}
      {showQuickUpload && (
        <QuickUploadModal
          groups={groups}
          existingSurveys={surveys}
          defaultLocation={
            quickUploadPreset
              ? quickUploadPreset.location
              : effectiveFilters.location === 'ALL'
                ? 'mongora'
                : effectiveFilters.location
          }
          defaultGroupId={
            quickUploadPreset
              ? quickUploadPreset.groupId
              : effectiveFilters.groupId !== 'ALL' && effectiveFilters.groupId !== 'UNASSIGNED'
                ? effectiveFilters.groupId
                : null
          }
          initialFiles={quickUploadPreset?.files}
          onClose={() => {
            setShowQuickUpload(false);
            setQuickUploadPreset(null);
          }}
          onUpload={(files, loc, grpId) => importFilesInto(files, loc, grpId)}
          onRequestCreateGroup={(loc) => setGroupModal({ mode: 'create', location: loc })}
        />
      )}

      {/* Survey Preview Popup Modal with Prev/Next navigation */}
      {previewState &&
        (() => {
          const found = surveys.find((s) => s.id === previewState.id);
          if (!found) return null;
          const idx = previewState.orderedIds.indexOf(previewState.id);
          const total = previewState.orderedIds.length;
          return (
            <SurveyModal
              survey={found}
              groups={groups}
              currentIndex={idx >= 0 ? idx : undefined}
              totalCount={idx >= 0 ? total : undefined}
              onPrev={
                idx > 0
                  ? () =>
                      setPreviewState({
                        id: previewState.orderedIds[idx - 1],
                        orderedIds: previewState.orderedIds,
                      })
                  : undefined
              }
              onNext={
                idx >= 0 && idx < total - 1
                  ? () =>
                      setPreviewState({
                        id: previewState.orderedIds[idx + 1],
                        orderedIds: previewState.orderedIds,
                      })
                  : undefined
              }
              onUpdateResolution={handleUpdateResolution}
              onClose={() => setPreviewState(null)}
              onOpenInParentsTab={(id) => {
                setExpandedParentId(id);
                setActiveTab('parents');
              }}
            />
          );
        })()}

      {/* PDF Report Export Modal */}
      {showPrintReport && (
        <PrintReportModal
          analytics={analytics}
          allSurveys={surveys}
          groups={groups}
          scopeLabel={scopeLabel}
          ageLabel={ageLabel}
          monthLabel={monthLabel}
          checks={currentChecks}
          onClose={() => setShowPrintReport(false)}
        />
      )}

      {/* Save & Cross-Browser/PC Data Transfer Modal */}
      {showDataTransfer && (
        <DataTransferModal
          groupsCount={groups.length}
          surveysCount={surveys.length}
          filteredCount={filteredSurveys.length}
          storageEngine={storageEngine}
          lastBackupAt={lastBackupAt}
          onExportJson={handleExportJson}
          onImportJson={handleImportJsonFile}
          onExportCsv={handleExportCsv}
          onClose={() => setShowDataTransfer(false)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-kiber-ink text-white text-[13px] font-semibold px-4 py-2.5 rounded-lg shadow-lg max-w-[calc(100vw-2rem)] text-center leading-snug"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
