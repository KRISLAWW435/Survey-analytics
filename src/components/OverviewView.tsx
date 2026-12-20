import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { FIELD_LABELS, LOCATIONS, LOCATION_MAP, SURVEY_FIELD_ORDER } from '../constants';
import {
  classifyRating,
  computeAnalytics,
  getSurveyDisplayName,
  hasRiskSurvey,
  isNamedSurvey,
  isStrictEmpty,
  isUrgentSurvey,
} from '../lib/analytics';
import type { GroupRecord, LocationId, SurveyRecord, TabId } from '../types';
import { TutorStackedList } from './Charts';

const INITIAL_SURVEY_LIMIT = 8;

export function OverviewView({
  analytics,
  surveys,
  allSurveys,
  groups,
  activeLocation,
  onSelectLocation,
  onNavigate,
  onOpenParent,
}: {
  analytics: ReturnType<typeof computeAnalytics>;
  surveys: SurveyRecord[];
  allSurveys: SurveyRecord[];
  groups: GroupRecord[];
  activeLocation: 'ALL' | LocationId;
  onSelectLocation: (loc: 'ALL' | LocationId) => void;
  onNavigate: (tab: TabId) => void;
  onOpenParent: (surveyId: string) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAllSurveys, setShowAllSurveys] = useState(false);

  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const openUrgentCount = analytics.unresolvedUrgentRows.length;
  const openRiskCount = analytics.unresolvedRiskRows.length;
  const resolvedCount = analytics.resolvedRiskCount;

  const totalRatings = analytics.sumG + analytics.sumN + analytics.sumI;
  const hasTutorRatings = analytics.tutorStats.some((s) => s.total > 0);
  const pGreatAll = totalRatings > 0 ? Math.round((analytics.sumG / totalRatings) * 100) : 0;
  const pNuanceAll = totalRatings > 0 ? Math.round((analytics.sumN / totalRatings) * 100) : 0;
  const pImproveAll = totalRatings > 0 ? Math.max(0, 100 - pGreatAll - pNuanceAll) : 0;

  const locStats = LOCATIONS.map((loc) => {
    const rows = allSurveys.filter((s) => s.location === loc.id);
    const locGroups = groups.filter((g) => g.location === loc.id);
    const data = computeAnalytics(rows, loc.name, 'все возрасты', locGroups);
    return {
      ...loc,
      groupCount: locGroups.length,
      count: data.n,
      happyPct: data.happyPct,
      openUrgent: data.unresolvedUrgentRows.length,
      openRisk: data.unresolvedRiskRows.length,
      extraYesPct: data.extraYesPct,
    };
  });

  // Sort surveys so unresolved urgent & risk signals appear first
  const orderedSurveys = useMemo(() => {
    return [...surveys].sort((a, b) => {
      const score = (r: SurveyRecord) => {
        if (r.resolutionStatus === 'resolved') return 0;
        if (isUrgentSurvey(r)) return 3;
        if (hasRiskSurvey(r)) return 2;
        return 1;
      };
      return score(b) - score(a);
    });
  }, [surveys]);

  const visibleSurveys = showAllSurveys
    ? orderedSurveys
    : orderedSurveys.slice(0, INITIAL_SURVEY_LIMIT);

  const hasUrgent = openUrgentCount > 0;
  const hasAnyOpenRisk = openRiskCount > 0;

  return (
    <div className="space-y-6">
      {/* ─── LEVEL 1: Executive Focus Banner (single dominant anchor) ─── */}
      <section
        className={`rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 ${
          hasUrgent
            ? 'bg-[#fef2f2] border border-[#f5c2c2] text-kiber-ink'
            : hasAnyOpenRisk
              ? 'bg-[#fffbeb] border border-[#f5dfa0] text-kiber-ink'
              : 'bg-kiber-ink text-white'
        }`}
      >
        <div className="space-y-2 max-w-2xl">
          <div
            className={`text-xs font-semibold flex items-center gap-1.5 ${
              hasUrgent
                ? 'text-kiber-coral'
                : hasAnyOpenRisk
                  ? 'text-[#B45309]'
                  : 'text-kiber-teal'
            }`}
          >
            {hasUrgent && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
            <span>
              {hasUrgent
                ? 'Требует внимания руководителя сейчас'
                : hasAnyOpenRisk
                  ? 'Есть вопросы на контроле'
                  : 'Стабильная ситуация в школе'}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug text-balance">
            {hasUrgent
              ? `${openUrgentCount} ${openUrgentCount === 1 ? 'семья в зоне срочного риска' : 'семей в зоне срочного риска'}`
              : hasAnyOpenRisk
                ? `${openRiskCount} ${openRiskCount === 1 ? 'сигнал с нюансами' : 'сигналов с нюансами'} ждут отработки`
                : 'Открытых рисков и критических жалоб нет'}
          </h2>

          <p
            className={`text-sm leading-relaxed ${
              hasUrgent || hasAnyOpenRisk ? 'text-kiber-ink-soft' : 'text-white/75'
            }`}
          >
            {analytics.worst && analytics.worst.issueCount > 0 ? (
              <>
                Самая острая точка по тьютору —{' '}
                <strong className={hasUrgent || hasAnyOpenRisk ? 'text-kiber-ink' : 'text-white'}>
                  {analytics.worst.label}
                </strong>{' '}
                (<span className="tabular-nums">{analytics.worst.issuePct}%</span> замечаний).{' '}
              </>
            ) : (
              'По всем критериям тьютора серьёзных замечаний нет. '
            )}
            Интерес детей:{' '}
            <strong
              className={`tabular-nums ${hasUrgent || hasAnyOpenRisk ? 'text-kiber-ink' : 'text-white'}`}
            >
              {analytics.happyPct}%
            </strong>
            . Спрос на 2 раза в неделю (+30% за 2-й урок):{' '}
            <strong
              className={`tabular-nums ${hasUrgent || hasAnyOpenRisk ? 'text-kiber-ink' : 'text-white'}`}
            >
              {analytics.extraYesPct}%
            </strong>
            {resolvedCount > 0 && (
              <>
                {' · '}Отработано: <span className="tabular-nums">{resolvedCount}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {hasAnyOpenRisk ? (
            <button
              type="button"
              onClick={() => onNavigate('problems')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                hasUrgent
                  ? 'bg-kiber-coral hover:bg-[#9b2f3c] text-white'
                  : 'bg-kiber-ink hover:bg-[#1a2229] text-white'
              }`}
            >
              Разобрать риски ({openRiskCount})
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('parents')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-kiber-teal hover:bg-[#05a3a8] text-kiber-ink text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Открыть анкеты
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('plan')}
            className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap border ${
              hasUrgent || hasAnyOpenRisk
                ? 'border-line-strong bg-white hover:bg-canvas text-kiber-ink'
                : 'border-white/25 bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            План действий
          </button>
        </div>
      </section>

      {/* Unified hairline-divided 4-KPI strip (quiet supporting metrics) */}
      <section className="bg-white border border-line rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-line overflow-hidden">
        <div className="p-5">
          <div className="text-xs font-medium text-kiber-muted">Анкет в срезе</div>
          <div className="mt-1.5 text-3xl font-extrabold text-kiber-ink font-mono tabular-nums tracking-tight">
            {analytics.n}
          </div>
          <div className="mt-1 text-xs text-kiber-muted tabular-nums">
            {analytics.namedCount} с именем · {analytics.anonCount} анон.
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('problems')}
          className="text-left p-5 hover:bg-surface-subtle transition-colors"
        >
          <div className="text-xs font-medium text-kiber-muted">Открытые риски</div>
          <div
            className={`mt-1.5 text-3xl font-extrabold font-mono tabular-nums tracking-tight ${
              openUrgentCount > 0
                ? 'text-kiber-coral'
                : openRiskCount > 0
                  ? 'text-[#B45309]'
                  : 'text-kiber-mint'
            }`}
          >
            {openRiskCount}
          </div>
          <div className="mt-1 text-xs text-kiber-muted tabular-nums">
            Срочных: {openUrgentCount} · решено: {resolvedCount}
          </div>
        </button>

        <div className="p-5">
          <div className="text-xs font-medium text-kiber-muted">Интерес детей</div>
          <div className="mt-1.5 text-3xl font-extrabold text-kiber-ink font-mono tabular-nums tracking-tight">
            {analytics.happyPct}%
          </div>
          <div className="mt-1 text-xs text-kiber-muted tabular-nums">
            {analytics.happyCount} из {analytics.n} ходят охотно
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('charts')}
          className="text-left p-5 hover:bg-surface-subtle transition-colors"
        >
          <div className="text-xs font-medium text-kiber-muted">2 раза/нед. (+30%)</div>
          <div className="mt-1.5 text-3xl font-extrabold text-kiber-teal-dark font-mono tabular-nums tracking-tight">
            {analytics.extraYesPct}%
          </div>
          <div className="mt-1 text-xs text-kiber-muted tabular-nums">
            {analytics.extraYesCount} готовы на второй урок (+30%)
          </div>
        </button>
      </section>

      {/* ─── LEVEL 2: Primary Analytics vs Operational Insights ─── */}
      <div
        className={`grid grid-cols-1 gap-5 items-stretch ${
          hasTutorRatings ? 'xl:grid-cols-[1.5fr_1fr]' : ''
        }`}
      >
        {/* Left: Primary diagnostic chart (shown only when tutor ratings exist) */}
        {hasTutorRatings && (
          <section className="bg-white border border-line rounded-xl p-6 flex flex-col">
            <div className="flex items-baseline justify-between gap-3 flex-wrap mb-4">
              <div>
                <h2 className="text-[16px] font-bold text-kiber-ink">Качество работы тьюторов</h2>
                <p className="text-[13px] text-kiber-ink-soft mt-0.5">
                  Отсортировано от самых проблемных критериев к лучшим
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('problems')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-kiber-teal-dark hover:underline whitespace-nowrap"
              >
                Все проблемы <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <TutorStackedList stats={analytics.tutorStats} />
          </section>
        )}

        {/* Right: Quieter tinted summary panel */}
        <section className="bg-surface-subtle border border-line rounded-xl p-6 flex flex-col gap-5">
          {totalRatings > 0 && (
          <div>
            <h2 className="text-base font-bold text-kiber-ink">Общий баланс оценок</h2>
            <p className="text-[13px] text-kiber-ink-soft mt-0.5 tabular-nums">
              По всем {totalRatings} ответам родителей о тьюторе
            </p>
            <div className="mt-3 h-4 rounded-lg overflow-hidden flex bg-[#E5EDF2]">
              {pGreatAll > 0 && (
                <div
                  className="bg-kiber-mint h-full"
                  style={{ width: `${pGreatAll}%` }}
                  title={`Отлично: ${pGreatAll}%`}
                />
              )}
              {pNuanceAll > 0 && (
                <div
                  className="bg-[#F4C914] h-full"
                  style={{ width: `${pNuanceAll}%`, minWidth: '8px' }}
                  title={`Нюансы: ${pNuanceAll}%`}
                />
              )}
              {pImproveAll > 0 && (
                <div
                  className="bg-kiber-coral h-full"
                  style={{ width: `${pImproveAll}%`, minWidth: '8px' }}
                  title={`Улучшить: ${pImproveAll}%`}
                />
              )}
            </div>
            <div className="mt-3 space-y-2 text-sm tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-semibold text-kiber-ink">
                  <span className="w-3.5 h-3.5 rounded-sm bg-kiber-mint shrink-0" aria-hidden="true" />
                  Всё отлично
                </span>
                <span className="font-mono font-bold text-kiber-ink">{pGreatAll}%</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-semibold text-kiber-ink">
                  <span className="w-3.5 h-3.5 rounded-sm bg-[#F4C914] shrink-0" aria-hidden="true" />
                  Есть нюансы
                </span>
                <span className="font-mono font-bold text-kiber-ink">{pNuanceAll}%</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-semibold text-kiber-ink">
                  <span className="w-3.5 h-3.5 rounded-sm bg-kiber-coral shrink-0" aria-hidden="true" />
                  Нужно улучшить
                </span>
                <span className="font-mono font-bold text-kiber-ink">{pImproveAll}%</span>
              </div>
            </div>
          </div>
          )}

          <div className={totalRatings > 0 ? 'border-t border-line pt-4 space-y-2.5' : 'space-y-2.5'}>
            <h3 className="text-xs font-bold text-kiber-ink">Сильные стороны</h3>
            {analytics.strengths.length > 0 ? (
              <ul className="space-y-2">
                {analytics.strengths.slice(0, 3).map((txt) => (
                  <li key={txt} className="flex items-start gap-2.5 text-[13px] text-kiber-ink-soft leading-snug">
                    <Check className="w-4 h-4 text-kiber-mint shrink-0 mt-0.5" />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-kiber-muted">
                Пока недостаточно данных для выделения сильных сторон.
              </p>
            )}
          </div>

          {(analytics.interests.length > 0 || analytics.barriers.length > 0) && (
            <div className="border-t border-line pt-4 space-y-2.5 text-[13px] mt-auto">
              {analytics.interests.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-kiber-muted">
                    Главный интерес детей:
                  </span>
                  <div className="font-semibold text-kiber-ink mt-0.5">
                    {analytics.interests
                      .slice(0, 2)
                      .map(([label]) => label)
                      .join(' · ')}
                  </div>
                </div>
              )}
              {analytics.barriers.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-kiber-muted">
                    Что мешает детям:
                  </span>
                  <div className="font-medium text-kiber-ink-soft mt-0.5">
                    {analytics.barriers
                      .slice(0, 2)
                      .map(([label]) => label)
                      .join(' · ')}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* ─── LEVEL 3: Branch Comparison Switcher ─── */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-[15px] font-bold text-kiber-ink">Филиалы школы</h2>
            <p className="text-xs text-kiber-muted">
              Нажмите на филиал, чтобы сфокусировать всю аналитику на нём
            </p>
          </div>
          {activeLocation !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectLocation('ALL')}
              className="text-xs font-semibold text-kiber-teal-dark hover:underline whitespace-nowrap"
            >
              Показать оба филиала
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {locStats.map((loc) => {
            const selected = activeLocation === loc.id;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => onSelectLocation(selected ? 'ALL' : loc.id)}
                className={`text-left rounded-xl p-4 transition-colors border ${
                  selected
                    ? 'bg-kiber-teal-soft/55 border-kiber-teal'
                    : 'bg-white border-line hover:border-line-strong'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[15px] font-bold text-kiber-ink">{loc.name}</span>
                  <span className="text-xs text-kiber-muted tabular-nums">
                    {loc.groupCount > 0 ? `${loc.groupCount} групп · ` : ''}
                    {loc.count} анкет
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 pt-3 border-t border-line/80 text-xs">
                  <div>
                    <div className="text-kiber-muted">Интерес</div>
                    <div className="mt-0.5 text-sm font-bold text-kiber-ink font-mono tabular-nums">
                      {loc.count ? `${loc.happyPct}%` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-kiber-muted">Открытые риски</div>
                    <div
                      className={`mt-0.5 text-sm font-bold font-mono tabular-nums ${
                        loc.openUrgent > 0
                          ? 'text-kiber-coral'
                          : loc.openRisk > 0
                            ? 'text-[#B45309]'
                            : 'text-kiber-ink'
                      }`}
                    >
                      {loc.count ? loc.openRisk : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-kiber-muted">2 раза/нед.</div>
                    <div className="mt-0.5 text-sm font-bold text-kiber-ink font-mono tabular-nums">
                      {loc.count ? `${loc.extraYesPct}%` : '—'}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ─── LEVEL 4: Reference Survey Preview (quiet, capped, risks first) ─── */}
      {surveys.length > 0 && (
        <section className="bg-white border border-line rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-line flex items-baseline justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-[14px] font-bold text-kiber-ink">
                Последние и проблемные анкеты ({surveys.length})
              </h2>
              <p className="text-xs text-kiber-muted mt-0.5">
                Сначала показаны неотработанные сигналы риска
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('parents')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-kiber-teal-dark hover:underline whitespace-nowrap"
            >
              Все анкеты с фильтрами <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-line">
            {visibleSurveys.map((r) => {
              const expanded = expandedId === r.id;
              const named = isNamedSurvey(r);
              const displayName = getSurveyDisplayName(r);
              const urgent = isUrgentSurvey(r);
              const risky = hasRiskSurvey(r);
              const resolved = r.resolutionStatus === 'resolved';
              const group = r.groupId ? groupMap.get(r.groupId) : undefined;
              const filledKeys = SURVEY_FIELD_ORDER.filter((k) => !isStrictEmpty(r[k]));

              return (
                <div key={r.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : r.id)}
                    className="w-full text-left px-6 py-3 hover:bg-surface-subtle transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="text-[13px] font-bold text-kiber-ink">
                        {named ? displayName : 'Анонимно'}
                      </span>
                      <span className="text-xs text-kiber-muted tabular-nums">
                        {!isStrictEmpty(r.child_age) ? `${r.child_age} лет` : 'возраст не указан'}
                        {' · '}
                        {LOCATION_MAP[r.location]?.name || r.location}
                        {group ? ` · ${group.name}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-kiber-muted truncate max-w-[200px]">
                        <FileText className="w-3 h-3 shrink-0" />
                        <span className="truncate">{r.sourceFile}</span>
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          resolved
                            ? 'text-kiber-mint'
                            : urgent
                              ? 'text-kiber-coral'
                              : risky
                                ? 'text-[#B45309]'
                                : 'text-kiber-mint'
                        }`}
                      >
                        {resolved
                          ? 'Отработана'
                          : urgent
                            ? 'Срочно'
                            : risky
                              ? 'Есть нюансы'
                              : 'Всё отлично'}
                      </span>
                    </div>
                    <span className="text-kiber-muted shrink-0">
                      {expanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {expanded && (
                    <div className="px-6 pb-5 pt-3 bg-surface-subtle border-t border-line space-y-4">
                      <dl className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
                        {filledKeys.map((k) => {
                          const isRating = k.startsWith('tutor_') || k.startsWith('team_');
                          const ratingClass = isRating
                            ? classifyRating(r[k]) === 'improve'
                              ? 'text-kiber-coral font-semibold'
                              : classifyRating(r[k]) === 'nuance'
                                ? 'text-[#B45309] font-semibold'
                                : 'text-kiber-mint font-semibold'
                            : 'text-kiber-ink font-medium';
                          return (
                            <div key={k} className="text-[13px] leading-snug">
                              <dt className="text-[11px] text-kiber-muted mb-0.5">
                                {FIELD_LABELS[k]}
                              </dt>
                              <dd className={ratingClass}>{r[k]}</dd>
                            </div>
                          );
                        })}
                      </dl>
                      <div className="pt-2 border-t border-line flex items-center justify-between gap-3 flex-wrap text-xs text-kiber-muted">
                        <span className="font-mono tabular-nums">
                          Файл: {r.sourceFile} · Заполнено полей: {filledKeys.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenParent(r.id)}
                          className="font-semibold text-kiber-teal-dark hover:underline whitespace-nowrap"
                        >
                          Открыть полную анкету
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {orderedSurveys.length > INITIAL_SURVEY_LIMIT && (
            <div className="px-6 py-3 border-t border-line bg-surface-subtle flex items-center justify-center">
              <button
                type="button"
                onClick={() => setShowAllSurveys((prev) => !prev)}
                className="text-xs font-semibold text-kiber-teal-dark hover:underline"
              >
                {showAllSurveys
                  ? 'Свернуть список'
                  : `Показать все ${orderedSurveys.length} анкет`}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
