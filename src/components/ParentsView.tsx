import {
  ChevronDown,
  ChevronUp,
  FileText,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { FIELD_LABELS, LOCATIONS, LOCATION_MAP, TUTOR_FIELDS } from '../constants';
import {
  classifyRating,
  getSurveyDisplayName,
  hasRiskSurvey,
  isNamedSurvey,
  isPlaceholderIdentity,
  isStrictEmpty,
  isUrgentSurvey,
} from '../lib/analytics';
import type { GroupRecord, LocationId, RiskFilter, SurveyFieldKey, SurveyRecord } from '../types';

type SortOption = 'newest' | 'urgent' | 'name' | 'age';

const ANSWER_SECTIONS: Array<{ title: string; keys: SurveyFieldKey[] }> = [
  { title: 'Ребёнок и вовлечённость', keys: ['timestamp', 'child_name', 'child_age', 'attitude'] },
  { title: 'Интересы, барьеры и цели', keys: ['interests', 'barriers', 'goals'] },
  { title: 'Работа тьютора', keys: ['tutor_respect', 'tutor_pace', 'tutor_help', 'tutor_info'] },
  { title: 'Обратная связь и команда', keys: ['fb_content', 'fb_format', 'team_org', 'team_comm', 'team_overall', 'extra_classes', 'channel'] },
  { title: 'Комментарий и контакты', keys: ['comment', 'parent_name', 'parent_contact'] },
];

export function ParentsView({
  surveys,
  groups,
  initialExpandedId,
  onClearInitialExpanded,
  onMoveSurvey,
  onBulkMoveSurveys,
  onUpdateIdentity,
  onDeleteSurvey,
}: {
  surveys: SurveyRecord[];
  groups: GroupRecord[];
  initialExpandedId: string | null;
  onClearInitialExpanded: () => void;
  onMoveSurvey: (surveyId: string, location: LocationId, groupId: string | null) => void;
  onBulkMoveSurveys: (surveyIds: string[], location: LocationId, groupId: string | null) => void;
  onUpdateIdentity: (
    surveyId: string,
    patch: { child_name: string; parent_name: string; parent_contact: string }
  ) => void;
  onDeleteSurvey: (surveyId: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('ALL');
  const [fileFilter, setFileFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkLocation, setBulkLocation] = useState<LocationId>('mongora');
  const [bulkGroupId, setBulkGroupId] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingIdentityId, setEditingIdentityId] = useState<string | null>(null);
  const [identityDraft, setIdentityDraft] = useState({
    child_name: '',
    parent_name: '',
    parent_contact: '',
  });

  useEffect(() => {
    if (initialExpandedId) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.add(initialExpandedId);
        return next;
      });
      onClearInitialExpanded();
    }
  }, [initialExpandedId, onClearInitialExpanded]);

  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const uniqueFiles = useMemo(() => {
    const counts = new Map<string, number>();
    surveys.forEach((s) => counts.set(s.sourceFile, (counts.get(s.sourceFile) || 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'ru'));
  }, [surveys]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = surveys.filter((s) => {
      if (fileFilter !== 'ALL' && s.sourceFile !== fileFilter) return false;
      const urg = isUrgentSurvey(s);
      const rsk = hasRiskSurvey(s);
      if (riskFilter === 'URGENT' && !urg) return false;
      if (riskFilter === 'ISSUES' && (!rsk || urg)) return false;
      if (riskFilter === 'CLEAN' && rsk) return false;
      if (q) {
        const groupName = s.groupId ? groupMap.get(s.groupId)?.name || '' : '';
        const haystack = [
          s.child_name,
          s.parent_name,
          s.parent_contact,
          s.comment,
          s.interests,
          s.barriers,
          s.goals,
          s.attitude,
          s.sourceFile,
          groupName,
          LOCATION_MAP[s.location]?.name || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'urgent') {
        const diff = Number(isUrgentSurvey(b)) - Number(isUrgentSurvey(a));
        if (diff !== 0) return diff;
        return Number(hasRiskSurvey(b)) - Number(hasRiskSurvey(a));
      }
      if (sortBy === 'name') {
        const na = getSurveyDisplayName(a) || 'яяя';
        const nb = getSurveyDisplayName(b) || 'яяя';
        return na.localeCompare(nb, 'ru');
      }
      if (sortBy === 'age') {
        const aa = Number(String(a.child_age || '').replace(',', '.')) || 999;
        const ab = Number(String(b.child_age || '').replace(',', '.')) || 999;
        return aa - ab;
      }
      return b.uploadedAt.localeCompare(a.uploadedAt);
    });
  }, [surveys, search, riskFilter, fileFilter, sortBy, groupMap]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleSelectedCount = filteredList.filter((s) => selectedIds.has(s.id)).length;
  const allVisibleSelected = filteredList.length > 0 && visibleSelectedCount === filteredList.length;

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredList.forEach((s) => next.delete(s.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredList.forEach((s) => next.add(s.id));
        return next;
      });
    }
  };

  const bulkTargetGroups = useMemo(
    () => groups.filter((g) => g.location === bulkLocation),
    [groups, bulkLocation]
  );

  const selectedArray = useMemo(
    () => filteredList.filter((s) => selectedIds.has(s.id)).map((s) => s.id),
    [filteredList, selectedIds]
  );

  const expandAllVisible = () => {
    setExpandedIds(new Set(filteredList.map((s) => s.id)));
  };
  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  const startEditIdentity = (r: SurveyRecord) => {
    setEditingIdentityId(r.id);
    setIdentityDraft({
      child_name: r.child_name || '',
      parent_name: r.parent_name || '',
      parent_contact: r.parent_contact || '',
    });
  };

  const saveEditIdentity = (id: string) => {
    onUpdateIdentity(id, {
      child_name: identityDraft.child_name.trim(),
      parent_name: identityDraft.parent_name.trim(),
      parent_contact: identityDraft.parent_contact.trim(),
    });
    setEditingIdentityId(null);
  };

  const ratingTextClass = (val: string) => {
    const c = classifyRating(val);
    if (c === 'improve') return 'text-kiber-coral font-semibold';
    if (c === 'nuance') return 'text-[#B45309] font-semibold';
    if (c === 'great') return 'text-kiber-mint font-semibold';
    return 'text-kiber-ink';
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-line rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-kiber-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по имени, родителю, контакту, комментарию или файлу…"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-surface-subtle text-sm text-kiber-ink placeholder:text-kiber-muted focus:outline-none focus:bg-white focus:border-kiber-teal focus:ring-2 focus:ring-kiber-teal/25"
            />
          </div>

          <select
            value={fileFilter}
            onChange={(e) => setFileFilter(e.target.value)}
            aria-label="Фильтр по файлу"
            className="px-3 py-2 rounded-lg border border-line bg-white text-xs font-semibold text-kiber-ink max-w-[220px] truncate"
          >
            <option value="ALL">Все файлы ({uniqueFiles.length})</option>
            {uniqueFiles.map(([fname, count]) => (
              <option key={fname} value={fname}>
                {fname} ({count})
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Сортировка"
            className="px-3 py-2 rounded-lg border border-line bg-white text-xs font-semibold text-kiber-ink"
          >
            <option value="newest">Сначала новые</option>
            <option value="urgent">Сначала срочные</option>
            <option value="name">По имени</option>
            <option value="age">По возрасту</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
          <div className="flex items-center gap-1 p-1 bg-canvas rounded-lg border border-line overflow-x-auto">
            {(
              [
                ['ALL', 'Все'],
                ['URGENT', 'Срочные'],
                ['ISSUES', 'Есть нюансы'],
                ['CLEAN', 'Без замечаний'],
              ] as Array<[RiskFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRiskFilter(id)}
                className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  riskFilter === id
                    ? id === 'URGENT'
                      ? 'bg-[#fdf2f3] text-kiber-coral'
                      : 'bg-white text-kiber-ink shadow-sm'
                    : 'text-kiber-muted hover:text-kiber-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-kiber-muted">
            {filteredList.length > 0 && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-kiber-ink select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAllVisible}
                  className="w-3.5 h-3.5 rounded border-line-strong accent-kiber-teal-dark"
                />
                <span>Выбрать все</span>
              </label>
            )}
            <span className="font-mono tabular-nums">
              Показано {filteredList.length} из {surveys.length}
            </span>
            {filteredList.length > 0 && (
              <button
                type="button"
                onClick={expandedIds.size >= filteredList.length ? collapseAll : expandAllVisible}
                className="font-semibold text-kiber-teal-dark hover:underline whitespace-nowrap"
              >
                {expandedIds.size >= filteredList.length ? 'Свернуть все' : 'Развернуть все'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bulk move action bar */}
      {selectedArray.length > 0 && (
        <div className="sticky top-[72px] z-10 bg-kiber-ink text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="text-xs sm:text-[13px] font-semibold tabular-nums">
            Выбрано анкет: <span className="font-mono">{selectedArray.length}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-white/75">Перенести в:</span>
            <select
              value={bulkLocation}
              onChange={(e) => {
                setBulkLocation(e.target.value as LocationId);
                setBulkGroupId('');
              }}
              aria-label="Целевая локация"
              className="px-2.5 py-1.5 rounded-lg bg-white text-kiber-ink font-semibold"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
            <select
              value={bulkGroupId}
              onChange={(e) => setBulkGroupId(e.target.value)}
              aria-label="Целевая группа"
              className="px-2.5 py-1.5 rounded-lg bg-white text-kiber-ink font-semibold max-w-[200px]"
            >
              <option value="">Без группы</option>
              {bulkTargetGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                onBulkMoveSurveys(selectedArray, bulkLocation, bulkGroupId || null);
                setSelectedIds(new Set());
              }}
              className="px-3.5 py-1.5 rounded-lg bg-kiber-teal hover:bg-[#05a2a8] text-white font-bold transition-colors whitespace-nowrap"
            >
              Перенести ({selectedArray.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="px-2 py-1.5 text-white/75 hover:text-white font-medium whitespace-nowrap"
            >
              Снять
            </button>
          </div>
        </div>
      )}

      {/* Records List */}
      {filteredList.length === 0 ? (
        <div className="bg-white border border-line rounded-xl px-6 py-10 text-center">
          <p className="text-sm text-kiber-muted">
            По текущим фильтрам и поиску анкеты не найдены.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-line rounded-xl divide-y divide-line overflow-hidden">
          {filteredList.map((r) => {
            const expanded = expandedIds.has(r.id);
            const urgent = isUrgentSurvey(r);
            const risky = hasRiskSurvey(r);
            const named = isNamedSurvey(r);
            const displayName = getSurveyDisplayName(r);
            const hasChildName = !isPlaceholderIdentity(r.child_name);
            const hasParentName = !isPlaceholderIdentity(r.parent_name);
            const group = r.groupId ? groupMap.get(r.groupId) : undefined;
            const tutorIssues = TUTOR_FIELDS.filter((f) => {
              const c = classifyRating(r[f.key]);
              return c === 'improve' || c === 'nuance';
            });
            const locGroups = groups.filter((g) => g.location === r.location);
            const isEditingId = editingIdentityId === r.id;

            return (
              <article key={r.id} className="transition-colors">
                <div className="flex items-start gap-2 pl-4">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(r.id)}
                    onChange={() => toggleSelect(r.id)}
                    aria-label={`Выбрать анкету ${named ? displayName : 'Анонимная анкета'}`}
                    className="mt-5 w-4 h-4 rounded border-line-strong accent-kiber-teal-dark shrink-0 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => toggleExpand(r.id)}
                    className="flex-1 min-w-0 text-left pr-5 pl-2 py-4 hover:bg-surface-subtle transition-colors flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-0.5">
                        <span className="text-[15px] font-bold text-kiber-ink">
                          {named ? displayName : 'Анонимная анкета'}
                        </span>
                      {named && !hasChildName && (
                        <span className="text-xs text-kiber-muted">
                          {hasParentName ? 'родитель' : 'контакт'}
                        </span>
                      )}
                      <span className="text-xs text-kiber-muted tabular-nums">
                        {!isStrictEmpty(r.child_age) ? `${r.child_age} лет` : 'возраст не указан'}
                        {' · '}
                        {LOCATION_MAP[r.location]?.name || r.location}
                        {' · '}
                        {group ? group.name : 'Без группы'}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          urgent
                            ? 'text-kiber-coral'
                            : risky
                              ? 'text-[#B45309]'
                              : 'text-kiber-mint'
                        }`}
                      >
                        {urgent ? 'Срочно' : risky ? 'Есть нюансы' : 'Всё отлично'}
                      </span>
                    </div>

                    <div className="text-[13px] text-kiber-ink-soft line-clamp-1">
                      {!isStrictEmpty(r.attitude) && <span>{r.attitude}</span>}
                      {!isStrictEmpty(r.comment) && (
                        <span>
                          {!isStrictEmpty(r.attitude) ? ' · ' : ''}«{r.comment}»
                        </span>
                      )}
                    </div>

                    <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 text-xs text-kiber-muted">
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <FileText className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[260px]">{r.sourceFile}</span>
                      </span>
                      {hasChildName && hasParentName && (
                        <span>Родитель: {r.parent_name}</span>
                      )}
                      {tutorIssues.length > 0 && (
                        <span>Замечания по тьютору: {tutorIssues.length}</span>
                      )}
                    </div>
                  </div>

                    <span className="text-kiber-muted shrink-0 mt-1">
                      {expanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>
                </div>

                {expanded && (
                  <div className="px-5 pb-5 pt-2 bg-surface-subtle border-t border-line space-y-5">
                    {/* Actions row: reassign location/group + edit name + delete */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-kiber-muted font-medium">Назначение:</span>
                        <select
                          value={r.location}
                          onChange={(e) => {
                            const nextLoc = e.target.value as LocationId;
                            onMoveSurvey(r.id, nextLoc, null);
                          }}
                          aria-label="Локация анкеты"
                          className="px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs font-semibold text-kiber-ink"
                        >
                          {LOCATIONS.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                              {loc.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={r.groupId || ''}
                          onChange={(e) => {
                            onMoveSurvey(r.id, r.location, e.target.value || null);
                          }}
                          aria-label="Группа анкеты"
                          className="px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs font-semibold text-kiber-ink"
                        >
                          <option value="">Без группы</option>
                          {locGroups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            isEditingId ? setEditingIdentityId(null) : startEditIdentity(r)
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-kiber-teal-dark hover:underline"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {isEditingId ? 'Отменить правку' : 'Изменить имя / контакт'}
                        </button>

                        {confirmDeleteId === r.id ? (
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-kiber-coral font-semibold">Удалить?</span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSurvey(r.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded-md bg-kiber-coral text-white font-semibold"
                            >
                              Да
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-kiber-ink-soft"
                            >
                              Нет
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(r.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-kiber-muted hover:text-kiber-coral transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Удалить анкету
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline identity editor */}
                    {isEditingId && (
                      <div className="bg-white border border-line rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-kiber-muted">
                            Имя ребёнка
                          </label>
                          <input
                            type="text"
                            value={identityDraft.child_name}
                            onChange={(e) =>
                              setIdentityDraft((d) => ({ ...d, child_name: e.target.value }))
                            }
                            placeholder="Например: Артём М."
                            className="w-full px-3 py-1.5 rounded-lg border border-line-strong text-xs text-kiber-ink focus:outline-none focus:border-kiber-teal"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-kiber-muted">
                            Имя родителя
                          </label>
                          <input
                            type="text"
                            value={identityDraft.parent_name}
                            onChange={(e) =>
                              setIdentityDraft((d) => ({ ...d, parent_name: e.target.value }))
                            }
                            placeholder="Например: Анна"
                            className="w-full px-3 py-1.5 rounded-lg border border-line-strong text-xs text-kiber-ink focus:outline-none focus:border-kiber-teal"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-kiber-muted">
                            Контакт для связи
                          </label>
                          <input
                            type="text"
                            value={identityDraft.parent_contact}
                            onChange={(e) =>
                              setIdentityDraft((d) => ({ ...d, parent_contact: e.target.value }))
                            }
                            placeholder="+7… или @username"
                            className="w-full px-3 py-1.5 rounded-lg border border-line-strong text-xs text-kiber-ink focus:outline-none focus:border-kiber-teal"
                          />
                        </div>
                        <div className="sm:col-span-3 flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingIdentityId(null)}
                            className="px-3 py-1.5 rounded-md border border-line bg-white text-xs font-semibold text-kiber-ink-soft hover:bg-canvas"
                          >
                            Отмена
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEditIdentity(r.id)}
                            className="px-3 py-1.5 rounded-md bg-kiber-teal-dark text-white text-xs font-semibold hover:bg-[#036d72]"
                          >
                            Сохранить
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Full Answers Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-5">
                      {ANSWER_SECTIONS.map((sec) => {
                        const visibleKeys = sec.keys.filter((k) => !isStrictEmpty(r[k]));
                        if (!visibleKeys.length) return null;
                        return (
                          <div key={sec.title} className="space-y-2.5">
                            <h4 className="text-xs font-bold text-kiber-muted border-b border-line pb-1.5">
                              {sec.title}
                            </h4>
                            <dl className="space-y-2">
                              {visibleKeys.map((k) => {
                                const isRatingField =
                                  k.startsWith('tutor_') || k.startsWith('team_');
                                return (
                                  <div key={k} className="text-[13px] leading-snug">
                                    <dt className="text-xs text-kiber-muted mb-0.5">
                                      {FIELD_LABELS[k]}
                                    </dt>
                                    <dd
                                      className={
                                        isRatingField
                                          ? ratingTextClass(r[k])
                                          : 'text-kiber-ink font-medium'
                                      }
                                    >
                                      {r[k]}
                                    </dd>
                                  </div>
                                );
                              })}
                            </dl>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-3 border-t border-line flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-kiber-muted font-mono tabular-nums">
                      <span>Файл: {r.sourceFile}</span>
                      <span>Загружено: {r.uploadedAt.slice(0, 10)}</span>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
