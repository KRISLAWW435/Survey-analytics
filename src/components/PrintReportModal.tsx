import { CheckCircle2, FileDown, Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import logoUrl from '../assets/kiberone-logo.jpg';
import { LOCATIONS } from '../constants';
import {
  computeAnalytics,
  getSurveyDisplayName,
  isNamedSurvey,
  isUrgentSurvey,
} from '../lib/analytics';
import { downloadReportPdf } from '../lib/pdf';
import type { GroupRecord, SurveyRecord } from '../types';

export function PrintReportModal({
  analytics,
  allSurveys,
  groups,
  scopeLabel,
  ageLabel,
  monthLabel,
  checks,
  onClose,
}: {
  analytics: ReturnType<typeof computeAnalytics>;
  allSurveys: SurveyRecord[];
  groups: GroupRecord[];
  scopeLabel: string;
  ageLabel: string;
  monthLabel: string;
  checks: Record<string, boolean>;
  onClose: () => void;
}) {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const dateStr = new Date().toLocaleDateString('ru-RU');
  const isoDate = new Date().toISOString().slice(0, 10);
  const problemCriteria = analytics.tutorStats.filter((st) => st.issueCount > 0);
  const locationRows = LOCATIONS.map((loc) => {
    const subset = allSurveys.filter((s) => s.location === loc.id);
    const data = computeAnalytics(subset, loc.name, ageLabel, groups);
    return { loc, data };
  });

  const handleSavePdf = async () => {
    if (!reportRef.current || saving) return;
    setSaving(true);
    setError(null);
    try {
      await downloadReportPdf(reportRef.current, `KIBERone_Otchet_${isoDate}.pdf`);
    } catch {
      setError('Не удалось сформировать PDF-файл. Попробуйте ещё раз.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="print-report-overlay fixed inset-0 z-50 bg-[#1a242d]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="printReportTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="print-report-shell bg-white border border-line rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Action header */}
        <div className="print:hidden flex items-center justify-between gap-4 px-6 py-4 border-b border-line bg-white shrink-0">
          <div>
            <h2 id="printReportTitle" className="text-base font-extrabold text-kiber-ink">
              Сохранение отчёта в PDF
            </h2>
            <p className="text-xs text-kiber-muted mt-0.5">
              Предпросмотр документа в формате A4 перед скачиванием
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={handleSavePdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs sm:text-[13px] font-semibold transition-colors"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              {saving ? 'Сохраняем PDF…' : 'Сохранить PDF'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              aria-label="Закрыть предпросмотр"
              className="p-2 rounded-lg text-kiber-muted hover:text-kiber-ink hover:bg-canvas disabled:opacity-50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="px-6 py-2.5 bg-[#fef2f2] border-b border-[#fecaca] text-xs font-medium text-kiber-coral shrink-0">
            {error}
          </div>
        )}

        {/* Report document */}
        <div className="print-report-body overflow-y-auto flex-1 bg-white text-kiber-ink">
          <div ref={reportRef} className="p-6 sm:p-10 space-y-6 bg-white text-kiber-ink">
          {/* Brand Header */}
          <div data-pdf-block className="flex items-start justify-between gap-4 pb-5 border-b-2 border-kiber-ink">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-kiber-teal-dark">
                Сводный отчёт по обратной связи родителей
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-kiber-ink">
                {scopeLabel}
              </h1>
              <p className="text-xs text-kiber-muted tabular-nums">
                Возраст: {ageLabel} · Период: {monthLabel} · Сформировано: {dateStr}
              </p>
            </div>
            <img
              src={logoUrl}
              alt="KIBERone"
              className="h-12 w-auto object-contain rounded shrink-0"
            />
          </div>

          {/* 4 KPI cards */}
          <div data-pdf-block className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-line rounded-xl p-3.5">
              <div className="text-[11px] text-kiber-muted font-medium">Анкет в срезе</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">
                {analytics.n}
              </div>
              <div className="text-[11px] text-kiber-muted mt-0.5 tabular-nums">
                {analytics.namedCount} с именем · {analytics.anonCount} анон.
              </div>
            </div>
            <div className="border border-line rounded-xl p-3.5">
              <div className="text-[11px] text-kiber-muted font-medium">Интерес детей</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-kiber-mint mt-1">
                {analytics.happyPct}%
              </div>
              <div className="text-[11px] text-kiber-muted mt-0.5 tabular-nums">
                {analytics.happyCount} из {analytics.n} охотно
              </div>
            </div>
            <div className="border border-line rounded-xl p-3.5">
              <div className="text-[11px] text-kiber-muted font-medium">Команда: отлично</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-kiber-teal-dark mt-1">
                {analytics.teamGreatPct}%
              </div>
              <div className="text-[11px] text-kiber-muted mt-0.5">среднее по 3 критериям</div>
            </div>
            <div className="border border-line rounded-xl p-3.5">
              <div className="text-[11px] text-kiber-muted font-medium">Открытые риски</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-kiber-coral mt-1">
                {analytics.unresolvedRiskRows.length}
              </div>
              <div className="text-[11px] text-kiber-muted mt-0.5 tabular-nums">
                срочных: {analytics.unresolvedUrgentRows.length} · решено: {analytics.resolvedRiskCount}
              </div>
            </div>
          </div>

          {/* Location comparison */}
          <div data-pdf-block className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kiber-muted border-b border-line pb-1">
              Сравнение локаций (общая база)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {locationRows.map(({ loc, data }) => (
                <div key={loc.id} className="border border-line rounded-lg px-4 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-kiber-ink">{loc.name}</div>
                    <div className="text-kiber-muted tabular-nums">Анкет: {data.n} · рисков: {data.unresolvedRiskRows.length}</div>
                  </div>
                  <div className="font-mono tabular-nums font-extrabold text-sm text-kiber-teal-dark">
                    {data.n ? `${data.happyPct}% интерес` : '—'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tutor criteria */}
          <div data-pdf-block className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kiber-muted border-b border-line pb-1">
              Оценка работы тьютора
            </h3>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-line text-kiber-muted text-left">
                  <th className="py-1.5 pr-2">Критерий</th>
                  <th className="py-1.5 px-2 text-right">Отлично</th>
                  <th className="py-1.5 px-2 text-right">Нюансы</th>
                  <th className="py-1.5 pl-2 text-right">Улучшить</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums font-mono">
                {analytics.tutorStats.map((st) => (
                  <tr key={st.key}>
                    <td className="py-2 pr-2 font-sans font-semibold text-kiber-ink">{st.label}</td>
                    <td className="py-2 px-2 text-right text-kiber-mint">{st.pGreat}% ({st.great})</td>
                    <td className="py-2 px-2 text-right text-[#B45309]">{st.pNuance}% ({st.nuance})</td>
                    <td className="py-2 pl-2 text-right text-kiber-coral">{st.pImprove}% ({st.improve})</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Strengths & key issues */}
          <div data-pdf-block className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-kiber-muted border-b border-line pb-1">
                Сильные стороны
              </h3>
              {analytics.strengths.length > 0 ? (
                <ul className="space-y-1.5 text-xs leading-snug">
                  {analytics.strengths.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-kiber-mint shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-kiber-muted">Недостаточно данных для выделения.</p>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-kiber-muted border-b border-line pb-1">
                Фокус улучшений
              </h3>
              {problemCriteria.length > 0 ? (
                <ul className="space-y-1.5 text-xs leading-snug">
                  {problemCriteria.map((st) => (
                    <li key={st.key}>
                      <span className="font-semibold text-kiber-ink">{st.label}</span> —{' '}
                      <span className="text-kiber-coral font-mono tabular-nums">{st.issuePct}%</span> замечаний ({st.tip})
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-kiber-muted">Замечаний по критериям тьютора нет.</p>
              )}
            </div>
          </div>

          {/* Unresolved Risk Table */}
          {analytics.riskRows.length > 0 && (
            <div data-pdf-block className="space-y-2 break-inside-avoid">
              <h3 className="text-xs font-bold uppercase tracking-wider text-kiber-muted border-b border-line pb-1">
                Сигналы риска ({analytics.unresolvedRiskRows.length} открытых / {analytics.riskRows.length} всего)
              </h3>
              <div className="space-y-1.5">
                {analytics.riskRows.slice(0, 20).map((r) => {
                  const stLabel =
                    r.resolutionStatus === 'resolved'
                      ? 'Решена'
                      : r.resolutionStatus === 'in_progress'
                        ? 'В работе'
                        : 'Открыта';
                  return (
                    <div
                      key={r.id}
                      className="text-xs border border-line rounded-lg px-3 py-2 flex flex-wrap justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className={isUrgentSurvey(r) ? 'font-bold text-kiber-coral' : 'font-bold text-[#B45309]'}>
                          {isUrgentSurvey(r) ? 'Срочно' : 'Нюансы'}
                        </span>
                        {' · '}
                        <span className="font-semibold text-kiber-ink">
                          {isNamedSurvey(r) ? getSurveyDisplayName(r) : 'Анонимно'}
                        </span>
                        {r.attitude && <span className="text-kiber-ink-soft"> · {r.attitude}</span>}
                        {r.adminNote && (
                          <div className="text-[11px] text-kiber-teal-dark mt-0.5">
                            Заметка: {r.adminNote}
                          </div>
                        )}
                      </div>
                      <span className="font-mono text-[11px] font-bold text-kiber-muted shrink-0">
                        {stLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Plan */}
          {analytics.plans.length > 0 && (
            <div data-pdf-block className="space-y-2 break-inside-avoid">
              <h3 className="text-xs font-bold uppercase tracking-wider text-kiber-muted border-b border-line pb-1">
                План действий
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {analytics.plans.map((p) => (
                  <div key={p.id} className="border border-line rounded-lg p-3 space-y-1.5 text-xs">
                    <div className="font-bold text-kiber-ink">{p.title}</div>
                    <ul className="space-y-1 text-kiber-ink-soft">
                      {p.steps.map((step, idx) => {
                        const done = Boolean(checks[`${p.id}_${idx}`]);
                        return (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="font-mono shrink-0">{done ? '☑' : '☐'}</span>
                            <span className={done ? 'line-through opacity-70' : ''}>{step}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
