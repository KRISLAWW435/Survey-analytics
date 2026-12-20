import { useState } from 'react';
import { TUTOR_FIELDS } from '../constants';
import {
  classifyRating,
  computeAnalytics,
  getSurveyDisplayName,
  isNamedSurvey,
  isUrgentSurvey,
} from '../lib/analytics';
import { TutorStackedList } from './Charts';

export function ProblemsView({
  analytics,
  onOpenParent,
}: {
  analytics: ReturnType<typeof computeAnalytics>;
  onOpenParent: (surveyId: string) => void;
}) {
  const [onlyUrgent, setOnlyUrgent] = useState(false);

  const problemCriteria = analytics.tutorStats.filter((st) => st.issueCount > 0);
  const shownRisks = onlyUrgent
    ? analytics.riskRows.filter(isUrgentSurvey)
    : analytics.riskRows;

  return (
    <div className="space-y-6">
      {/* Only problematic tutor criteria */}
      <section className="bg-white border border-line rounded-xl p-6">
        <div className="flex items-baseline justify-between gap-3 flex-wrap mb-3">
          <div>
            <h2 className="text-[15px] font-bold text-kiber-ink">Замечания по работе тьютора</h2>
            <p className="text-xs text-kiber-muted mt-0.5">
              Показаны только критерии, где есть оценки «Есть нюансы» или «Нужно улучшить»
            </p>
          </div>
          {problemCriteria.length > 0 && (
            <div className="flex items-center gap-3 text-xs text-kiber-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#B23A48]" />
                Нужно улучшить
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" />
                Есть нюансы
              </span>
            </div>
          )}
        </div>

        {problemCriteria.length > 0 ? (
          <TutorStackedList stats={problemCriteria} withTips />
        ) : (
          <p className="text-sm text-kiber-muted py-2">
            По критериям работы тьюторов замечаний нет.
          </p>
        )}
      </section>

      {/* Risk Table */}
      <section className="bg-white border border-line rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-[15px] font-bold text-kiber-ink">Сигналы риска по анкетам</h2>
            <p className="text-xs text-kiber-muted mt-0.5 tabular-nums">
              Показано {shownRisks.length} · срочных: {analytics.urgentRows.length}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-canvas rounded-lg border border-line">
            <button
              type="button"
              onClick={() => setOnlyUrgent(false)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                !onlyUrgent ? 'bg-white text-kiber-ink shadow-sm' : 'text-kiber-muted hover:text-kiber-ink'
              }`}
            >
              Все
            </button>
            <button
              type="button"
              onClick={() => setOnlyUrgent(true)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                onlyUrgent ? 'bg-[#fdf2f3] text-kiber-coral shadow-sm' : 'text-kiber-muted hover:text-kiber-ink'
              }`}
            >
              Только срочные
            </button>
          </div>
        </div>

        {shownRisks.length === 0 ? (
          <p className="px-6 py-8 text-sm text-kiber-muted">
            В выбранном срезе сигналов риска нет.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-line text-[11px] font-bold uppercase tracking-wide text-kiber-muted bg-surface-subtle">
                  <th className="py-2.5 px-4">Приоритет</th>
                  <th className="py-2.5 px-4">Ребёнок / родитель</th>
                  <th className="py-2.5 px-4">Возраст</th>
                  <th className="py-2.5 px-4">Отношение</th>
                  <th className="py-2.5 px-4">Барьер</th>
                  <th className="py-2.5 px-4">Замечания по тьютору</th>
                  <th className="py-2.5 px-4 text-right">Анкета</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shownRisks.map((r) => {
                  const urg = isUrgentSurvey(r);
                  const named = isNamedSurvey(r);
                  const displayName = getSurveyDisplayName(r);
                  const issues = TUTOR_FIELDS.filter((f) => {
                    const c = classifyRating(r[f.key]);
                    return c === 'improve' || c === 'nuance';
                  }).map((f) => `${f.label}${classifyRating(r[f.key]) === 'improve' ? ' (!)' : ''}`);

                  return (
                    <tr key={r.id} className="hover:bg-surface-subtle transition-colors align-top">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            urg ? 'text-kiber-coral' : 'text-[#B45309]'
                          }`}
                        >
                          {urg ? 'Срочно' : 'Нюансы'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-kiber-ink whitespace-nowrap">
                        {named ? displayName : <span className="text-kiber-muted">Анонимно</span>}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-kiber-ink-soft whitespace-nowrap">
                        {r.child_age || '—'}
                      </td>
                      <td className="py-3 px-4 text-kiber-ink-soft min-w-[180px]">
                        {r.attitude || '—'}
                      </td>
                      <td className="py-3 px-4 text-kiber-ink-soft min-w-[170px]">
                        {r.barriers || '—'}
                      </td>
                      <td className="py-3 px-4 text-kiber-ink-soft min-w-[180px]">
                        {issues.length ? issues.join(' · ') : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenParent(r.id)}
                          className="text-xs font-semibold text-kiber-teal-dark hover:underline"
                        >
                          Открыть
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
