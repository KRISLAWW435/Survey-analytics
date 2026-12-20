import { MessageSquare, Pencil } from 'lucide-react';
import { useState } from 'react';
import { TUTOR_FIELDS } from '../constants';
import {
  classifyRating,
  computeAnalytics,
  getSurveyDisplayName,
  isNamedSurvey,
  isUrgentSurvey,
} from '../lib/analytics';
import type { ResolutionStatus } from '../types';
import { TutorStackedList } from './Charts';

type StatusFilter = 'all' | 'open' | 'in_progress' | 'resolved';

const STATUS_META: Record<
  ResolutionStatus,
  { label: string; className: string }
> = {
  open: {
    label: 'Открыта',
    className: 'bg-[#fdf2f3] text-kiber-coral border-[#f5d0d4]',
  },
  in_progress: {
    label: 'В работе',
    className: 'bg-[#fffaf0] text-[#924f06] border-[#f2d399]',
  },
  resolved: {
    label: 'Решена',
    className: 'bg-[#f0fdf8] text-[#065f46] border-[#b7ebd5]',
  },
};

export function ProblemsView({
  analytics,
  onOpenParent,
  onUpdateResolution,
}: {
  analytics: ReturnType<typeof computeAnalytics>;
  onOpenParent: (surveyId: string, orderedIds: string[]) => void;
  onUpdateResolution: (
    surveyId: string,
    patch: { resolutionStatus: ResolutionStatus; adminNote: string }
  ) => void;
}) {
  const [onlyUrgent, setOnlyUrgent] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const problemCriteria = analytics.tutorStats.filter((st) => st.issueCount > 0);
  const shownRisks = analytics.riskRows.filter((r) => {
    if (onlyUrgent && !isUrgentSurvey(r)) return false;
    const st: ResolutionStatus = r.resolutionStatus || 'open';
    if (statusFilter !== 'all' && st !== statusFilter) return false;
    return true;
  });

  const orderedIds = shownRisks.map((r) => r.id);

  const counts = {
    all: analytics.riskRows.length,
    open: analytics.riskRows.filter((r) => (r.resolutionStatus || 'open') === 'open').length,
    in_progress: analytics.riskRows.filter((r) => r.resolutionStatus === 'in_progress').length,
    resolved: analytics.riskRows.filter((r) => r.resolutionStatus === 'resolved').length,
  };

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
        <div className="px-6 py-4 border-b border-line space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-[15px] font-bold text-kiber-ink">Сигналы риска по анкетам</h2>
              <p className="text-xs text-kiber-muted mt-0.5 tabular-nums">
                Показано {shownRisks.length} · нерешённых срочных: {analytics.unresolvedUrgentRows.length} · решено: {counts.resolved}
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

          {/* Status filter bar */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                ['all', `Все статусы (${counts.all})`],
                ['open', `Открытые (${counts.open})`],
                ['in_progress', `В работе (${counts.in_progress})`],
                ['resolved', `Решённые (${counts.resolved})`],
              ] as Array<[StatusFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStatusFilter(id)}
                className={`px-2.5 py-1 rounded-md border font-semibold transition-colors tabular-nums ${
                  statusFilter === id
                    ? 'bg-kiber-ink text-white border-kiber-ink'
                    : 'bg-white text-kiber-ink-soft border-line hover:bg-canvas'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {shownRisks.length === 0 ? (
          <p className="px-6 py-8 text-sm text-kiber-muted">
            В выбранном фильтре сигналов риска нет.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-line text-[11px] font-bold uppercase tracking-wide text-kiber-muted bg-surface-subtle">
                  <th className="py-2.5 px-4">Приоритет</th>
                  <th className="py-2.5 px-4">Статус</th>
                  <th className="py-2.5 px-4">Ребёнок / родитель</th>
                  <th className="py-2.5 px-4">Отношение / барьер</th>
                  <th className="py-2.5 px-4">Замечания по тьютору</th>
                  <th className="py-2.5 px-4 min-w-[200px]">Заметка администратора</th>
                  <th className="py-2.5 px-4 text-right">Анкета</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shownRisks.map((r) => {
                  const urg = isUrgentSurvey(r);
                  const named = isNamedSurvey(r);
                  const displayName = getSurveyDisplayName(r);
                  const currentStatus: ResolutionStatus = r.resolutionStatus || 'open';
                  const isResolved = currentStatus === 'resolved';
                  const isEditing = editingNoteId === r.id;
                  const issues = TUTOR_FIELDS.filter((f) => {
                    const c = classifyRating(r[f.key]);
                    return c === 'improve' || c === 'nuance';
                  }).map((f) => `${f.label}${classifyRating(r[f.key]) === 'improve' ? ' (!)' : ''}`);

                  return (
                    <tr
                      key={r.id}
                      className={`hover:bg-surface-subtle transition-colors align-top ${
                        isResolved ? 'opacity-65' : ''
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            urg ? 'text-kiber-coral' : 'text-[#B45309]'
                          }`}
                        >
                          {urg ? 'Срочно' : 'Нюансы'}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={currentStatus}
                          onChange={(e) =>
                            onUpdateResolution(r.id, {
                              resolutionStatus: e.target.value as ResolutionStatus,
                              adminNote: r.adminNote || '',
                            })
                          }
                          aria-label="Статус отработки"
                          className={`px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer focus:outline-none ${STATUS_META[currentStatus].className}`}
                        >
                          <option value="open">Открыта</option>
                          <option value="in_progress">В работе</option>
                          <option value="resolved">Решена</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 font-medium text-kiber-ink whitespace-nowrap">
                        <div>
                          {named ? displayName : <span className="text-kiber-muted">Анонимно</span>}
                        </div>
                        {r.child_age && (
                          <div className="text-[11px] text-kiber-muted font-mono tabular-nums">
                            {r.child_age} лет
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-kiber-ink-soft min-w-[180px]">
                        <div>{r.attitude || '—'}</div>
                        {r.barriers && (
                          <div className="text-[11px] text-kiber-muted mt-0.5">{r.barriers}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-kiber-ink-soft min-w-[160px]">
                        {issues.length ? issues.join(' · ') : '—'}
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <textarea
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              rows={2}
                              placeholder="Что предпринято..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-line-strong bg-white text-xs text-kiber-ink focus:outline-none focus:border-kiber-teal"
                              autoFocus
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateResolution(r.id, {
                                    resolutionStatus: currentStatus,
                                    adminNote: noteDraft.trim(),
                                  });
                                  setEditingNoteId(null);
                                }}
                                className="px-2.5 py-1 rounded-md bg-kiber-teal-dark text-white text-[11px] font-semibold"
                              >
                                Сохранить
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingNoteId(null)}
                                className="px-2 py-1 text-[11px] text-kiber-muted hover:text-kiber-ink"
                              >
                                Отмена
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(r.id);
                              setNoteDraft(r.adminNote || '');
                            }}
                            className="text-left group w-full"
                          >
                            {r.adminNote ? (
                              <div className="flex items-start gap-1.5 text-xs text-kiber-ink leading-snug">
                                <MessageSquare className="w-3.5 h-3.5 text-kiber-teal-dark shrink-0 mt-0.5" />
                                <span className="break-words">{r.adminNote}</span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-kiber-muted group-hover:text-kiber-teal-dark">
                                <Pencil className="w-3 h-3" />
                                Добавить заметку
                              </span>
                            )}
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenParent(r.id, orderedIds)}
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
