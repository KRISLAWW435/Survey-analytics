import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Smile,
  TrendingUp,
  Users,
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
import { DonutBreakdown, TutorStackedList } from './Charts';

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
  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const statusColor =
    analytics.status.tone === 'red'
      ? 'text-kiber-coral'
      : analytics.status.tone === 'amber'
        ? 'text-[#B45309]'
        : 'text-kiber-mint';

  const locStats = LOCATIONS.map((loc) => {
    const rows = allSurveys.filter((s) => s.location === loc.id);
    const locGroups = groups.filter((g) => g.location === loc.id);
    const data = computeAnalytics(rows, loc.name, 'все возрасты', locGroups);
    return {
      ...loc,
      groupCount: locGroups.length,
      count: data.n,
      happyPct: data.happyPct,
      urgentCount: data.urgentRows.length,
      extraYesPct: data.extraYesPct,
    };
  });

  return (
    <div className="space-y-6">
      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-line rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-kiber-muted">Всего анкет</div>
            <div className="mt-1.5 text-3xl font-extrabold text-kiber-ink font-mono tabular-nums tracking-tight">
              {analytics.n}
            </div>
            <div className="mt-1 text-xs text-kiber-muted tabular-nums">
              {analytics.namedCount} не анонимно · {analytics.anonCount} анонимно
            </div>
          </div>
          <span className="w-10 h-10 rounded-lg bg-kiber-teal-soft text-kiber-teal-dark flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white border border-line rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-kiber-muted">Срочные риски</div>
            <div
              className={`mt-1.5 text-3xl font-extrabold font-mono tabular-nums tracking-tight ${
                analytics.urgentRows.length > 0 ? 'text-kiber-coral' : 'text-kiber-ink'
              }`}
            >
              {analytics.urgentRows.length}
            </div>
            <div className="mt-1 text-xs text-kiber-muted tabular-nums">
              Всего сигналов: {analytics.riskRows.length}
            </div>
          </div>
          <span
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              analytics.urgentRows.length > 0
                ? 'bg-[#fdf2f3] text-kiber-coral'
                : 'bg-canvas text-kiber-muted'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white border border-line rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-kiber-muted">Интерес детей</div>
            <div className="mt-1.5 text-3xl font-extrabold text-kiber-ink font-mono tabular-nums tracking-tight">
              {analytics.happyPct}%
            </div>
            <div className="mt-1 text-xs text-kiber-muted">охотно или с удовольствием</div>
          </div>
          <span className="w-10 h-10 rounded-lg bg-[#ecfdf5] text-kiber-mint flex items-center justify-center shrink-0">
            <Smile className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white border border-line rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-kiber-muted">Спрос 2 раза/нед.</div>
            <div className="mt-1.5 text-3xl font-extrabold text-kiber-ink font-mono tabular-nums tracking-tight">
              {analytics.extraYesPct}%
            </div>
            <div className="mt-1 text-xs text-kiber-muted">готовы рассмотреть (+30%)</div>
          </div>
          <span className="w-10 h-10 rounded-lg bg-[#fef9e7] text-[#a07d00] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Location comparison strip */}
      <div className="bg-white border border-line rounded-xl p-5">
        <div className="flex items-baseline justify-between gap-3 flex-wrap mb-4">
          <div>
            <h2 className="text-[15px] font-bold text-kiber-ink">Сравнение локаций</h2>
            <p className="text-xs text-kiber-muted mt-0.5">
              Нажмите на филиал, чтобы отфильтровать все разделы аналитики
            </p>
          </div>
          {activeLocation !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectLocation('ALL')}
              className="text-xs font-semibold text-kiber-teal-dark hover:underline whitespace-nowrap"
            >
              Показать обе локации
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
                    : 'bg-surface-subtle border-line hover:border-line-strong'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-base font-bold text-kiber-ink">{loc.name}</span>
                  <span className="text-xs text-kiber-muted tabular-nums">
                    {loc.groupCount} групп · {loc.count} анкет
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
                    <div className="text-kiber-muted">Срочные риски</div>
                    <div
                      className={`mt-0.5 text-sm font-bold font-mono tabular-nums ${
                        loc.urgentCount > 0 ? 'text-kiber-coral' : 'text-kiber-ink'
                      }`}
                    >
                      {loc.count ? loc.urgentCount : '—'}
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
      </div>

      {/* Main grid: Tutor bars + Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-5">
        <div className="bg-white border border-line rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-3 flex-wrap mb-3">
            <div>
              <h2 className="text-[15px] font-bold text-kiber-ink">Качество работы тьюторов</h2>
              <p className="text-xs text-kiber-muted mt-0.5">
                От самых острых критериев к благополучным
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
        </div>

        <div className="bg-white border border-line rounded-xl p-6 flex flex-col">
          <h2 className="text-[15px] font-bold text-kiber-ink">Общий срез оценок</h2>
          <p className="text-xs text-kiber-muted mt-0.5 mb-2">
            Сумма ответов родителей по всем критериям тьютора
          </p>
          <div className="flex-1 flex items-center justify-center">
            <div className="w-full max-w-[260px]">
              <DonutBreakdown
                great={analytics.sumG}
                nuance={analytics.sumN}
                improve={analytics.sumI}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 2-col: Summary + Strengths */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-line rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-bold text-kiber-ink">Краткая сводка</h2>
            <span className={`text-xs font-bold ${statusColor}`}>{analytics.status.label}</span>
          </div>
          <p className="text-sm text-kiber-ink-soft leading-relaxed">
            Проанализировано{' '}
            <strong className="text-kiber-ink tabular-nums">{analytics.n} анкет</strong> (
            {analytics.namedCount} не анонимно, {analytics.anonCount} анонимно). Срочного внимания
            требуют{' '}
            <strong className="text-kiber-ink tabular-nums">{analytics.urgentRows.length}</strong>.{' '}
            {analytics.worst && analytics.worst.issueCount > 0 ? (
              <>
                Самая острая точка по тьютору —{' '}
                <strong className="text-kiber-ink">{analytics.worst.label}</strong> (
                {analytics.worst.issuePct}% с замечаниями).{' '}
              </>
            ) : (
              'Критичных замечаний по тьютору нет. '
            )}
            {analytics.topInterest && (
              <>
                Главный интерес детей —{' '}
                <strong className="text-kiber-ink">{analytics.topInterest[0]}</strong>.{' '}
              </>
            )}
            Спрос на 2 занятия в неделю (+30%):{' '}
            <strong className="text-kiber-ink tabular-nums">{analytics.extraYesPct}%</strong>.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-2 mt-auto">
            <button
              type="button"
              onClick={() => onNavigate('parents')}
              className="px-4 py-2 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Открыть анкеты родителей
            </button>
            <button
              type="button"
              onClick={() => onNavigate('plan')}
              className="px-4 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-kiber-ink text-xs font-semibold transition-colors whitespace-nowrap"
            >
              План действий
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className="px-4 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-kiber-ink text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Запросы для ИИ
            </button>
          </div>
        </div>

        <div className="bg-white border border-line rounded-xl p-6">
          <h2 className="text-[15px] font-bold text-kiber-ink">Сильные стороны школы</h2>
          <p className="text-xs text-kiber-muted mt-0.5 mb-4">
            Пункты, где родители чаще всего ставят «Всё отлично»
          </p>
          {analytics.strengths.length > 0 ? (
            <ul className="space-y-3">
              {analytics.strengths.map((txt) => (
                <li key={txt} className="flex items-start gap-3 text-sm text-kiber-ink leading-snug">
                  <span className="w-5 h-5 rounded-full bg-[#ecfdf5] text-kiber-mint flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span>{txt}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-kiber-muted">
              Пока недостаточно данных для выделения сильных сторон.
            </p>
          )}
        </div>
      </div>

      {/* Expandable Full Surveys Preview inside Overview */}
      {surveys.length > 0 && (
        <section className="bg-white border border-line rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-line flex items-baseline justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-[15px] font-bold text-kiber-ink">
                Анкеты в текущем срезе ({surveys.length})
              </h2>
              <p className="text-xs text-kiber-muted mt-0.5">
                Нажмите на любую строку, чтобы посмотреть полную анкету со всеми ответами родителя
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('parents')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-kiber-teal-dark hover:underline whitespace-nowrap"
            >
              Открыть с поиском и фильтрами <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-line">
            {surveys.map((r) => {
              const expanded = expandedId === r.id;
              const named = isNamedSurvey(r);
              const displayName = getSurveyDisplayName(r);
              const urgent = isUrgentSurvey(r);
              const risky = hasRiskSurvey(r);
              const group = r.groupId ? groupMap.get(r.groupId) : undefined;
              const filledKeys = SURVEY_FIELD_ORDER.filter((k) => !isStrictEmpty(r[k]));

              return (
                <div key={r.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : r.id)}
                    className="w-full text-left px-6 py-3.5 hover:bg-surface-subtle transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="text-sm font-bold text-kiber-ink">
                        {named ? displayName : 'Анонимно'}
                      </span>
                      <span className="text-xs text-kiber-muted tabular-nums">
                        {!isStrictEmpty(r.child_age) ? `${r.child_age} лет` : 'возраст не указан'}
                        {' · '}
                        {LOCATION_MAP[r.location]?.name || r.location}
                        {' · '}
                        {group ? group.name : 'Без группы'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-kiber-muted truncate max-w-[220px]">
                        <FileText className="w-3 h-3 shrink-0" />
                        <span className="truncate">{r.sourceFile}</span>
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
                          Редактировать или перенести анкету
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
