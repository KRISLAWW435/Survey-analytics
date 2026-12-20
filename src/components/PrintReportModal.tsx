import { Check, Copy, FileDown, Lightbulb, Loader2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import logoUrl from '../assets/kiberone-logo.jpg';
import { LOCATIONS } from '../constants';
import { buildAdminReport, formatAdminReportText } from '../lib/adminReport';
import { computeAnalytics } from '../lib/analytics';
import { downloadReportPdf } from '../lib/pdf';
import type { GroupRecord, LocationId, SurveyRecord } from '../types';

export function PrintReportModal({
  allSurveys,
  groups,
  initialLocation = 'ALL',
  ageLabel,
  monthLabel,
  onClose,
}: {
  analytics?: ReturnType<typeof computeAnalytics>;
  allSurveys: SurveyRecord[];
  groups: GroupRecord[];
  scopeLabel?: string;
  initialLocation?: 'ALL' | LocationId;
  ageLabel: string;
  monthLabel: string;
  checks?: Record<string, boolean>;
  onClose: () => void;
}) {
  const availableLocations = useMemo(
    () => LOCATIONS.filter((loc) => allSurveys.some((s) => s.location === loc.id)),
    [allSurveys]
  );

  const defaultScope: 'ALL' | LocationId = useMemo(() => {
    if (
      initialLocation !== 'ALL' &&
      availableLocations.some((l) => l.id === initialLocation)
    ) {
      return initialLocation;
    }
    return availableLocations.length === 1 ? availableLocations[0].id : 'ALL';
  }, [initialLocation, availableLocations]);

  const [selectedScope, setSelectedScope] = useState<'ALL' | LocationId>(defaultScope);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const report = useMemo(
    () => buildAdminReport(allSurveys, groups, selectedScope, monthLabel, ageLabel),
    [allSurveys, groups, selectedScope, monthLabel, ageLabel]
  );

  const isoDate = new Date().toISOString().slice(0, 10);
  const scopeSlug = selectedScope === 'ALL' ? 'vse_lokacii' : selectedScope;

  const handleSavePdf = async () => {
    if (!reportRef.current || saving || report.surveysCount === 0) return;
    setSaving(true);
    setError(null);
    try {
      await downloadReportPdf(
        reportRef.current,
        `KIBERone_Otchet_${scopeSlug}_${isoDate}.pdf`
      );
    } catch {
      setError('Не удалось сформировать PDF-файл. Попробуйте ещё раз.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyText = async () => {
    const text = formatAdminReportText(report);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="print-report-overlay fixed inset-0 z-50 bg-[#1a242d]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adminReportTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="print-report-shell bg-white border border-line rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Action Header */}
        <div className="print:hidden px-6 py-4 border-b border-line bg-white shrink-0 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="adminReportTitle" className="text-lg font-extrabold text-kiber-ink">
                Отчёт администратора по локациям
              </h2>
              <p className="text-xs sm:text-[13px] text-kiber-ink-soft mt-0.5">
                В отчёт попадают только заполненные разделы и советы для улучшений — без пустых строк.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={report.surveysCount === 0}
                onClick={handleCopyText}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line-strong bg-white hover:bg-canvas disabled:opacity-50 text-kiber-ink text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-kiber-mint" />
                ) : (
                  <Copy className="w-4 h-4 text-kiber-ink-soft" />
                )}
                <span className="hidden sm:inline">{copied ? 'Скопировано' : 'Копировать текст'}</span>
              </button>
              <button
                type="button"
                disabled={saving || report.surveysCount === 0}
                onClick={handleSavePdf}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap"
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
                aria-label="Закрыть отчёт"
                className="p-2 rounded-lg text-kiber-muted hover:text-kiber-ink hover:bg-canvas disabled:opacity-50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Location Switcher (only shown if there are 2+ populated locations) */}
          {availableLocations.length >= 2 && (
            <div className="flex items-center gap-1 p-1 bg-canvas border border-line rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setSelectedScope('ALL')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedScope === 'ALL'
                    ? 'bg-kiber-ink text-white'
                    : 'text-kiber-ink-soft hover:text-kiber-ink'
                }`}
              >
                Обе локации ({allSurveys.length})
              </button>
              {availableLocations.map((loc) => {
                const count = allSurveys.filter((s) => s.location === loc.id).length;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setSelectedScope(loc.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      selectedScope === loc.id
                        ? 'bg-kiber-teal-dark text-white'
                        : 'text-kiber-ink-soft hover:text-kiber-ink'
                    }`}
                  >
                    {loc.name} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {error && (
          <div className="px-6 py-2.5 bg-[#fef2f2] border-b border-[#fecaca] text-xs font-medium text-kiber-coral shrink-0">
            {error}
          </div>
        )}

        {/* Report Body */}
        <div className="print-report-body overflow-y-auto flex-1 bg-white text-kiber-ink">
          <div ref={reportRef} className="p-6 sm:p-10 space-y-7 bg-white text-kiber-ink">
            {/* Brand Header */}
            <div
              data-pdf-block
              className="flex items-start justify-between gap-4 pb-5 border-b-2 border-kiber-ink"
            >
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-kiber-teal-dark">
                  Отчёт администратора по обратной связи родителей
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight text-kiber-ink">
                  {report.scopeLabel}
                </h1>
                <p className="text-xs text-kiber-ink-soft tabular-nums">
                  Период: {report.periodLabel} · Возраст: {report.ageLabel} · Сформировано:{' '}
                  {report.generatedAt}
                </p>
              </div>
              <img
                src={logoUrl}
                alt="KIBERone"
                className="h-12 w-auto object-contain rounded shrink-0"
              />
            </div>

            {report.sections.length === 0 && (
              <div className="py-12 text-center text-sm text-kiber-muted">
                Нет заполненных анкет для выбранной локации.
              </div>
            )}

            {report.sections.map((sec, idx) => (
              <section key={sec.id} data-pdf-block className="space-y-3.5">
                <div className="flex items-baseline gap-2.5 border-b border-line pb-2">
                  <span className="font-mono text-xs font-extrabold text-kiber-teal-dark tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="text-base font-extrabold text-kiber-ink">{sec.title}</h3>
                </div>

                {/* KPI Cards */}
                {sec.kind === 'kpis' && sec.kpis && (
                  <div
                    className={`grid gap-3 ${
                      sec.kpis.length >= 4
                        ? 'grid-cols-2 sm:grid-cols-4'
                        : sec.kpis.length === 3
                          ? 'grid-cols-1 sm:grid-cols-3'
                          : 'grid-cols-2'
                    }`}
                  >
                    {sec.kpis.map((k) => (
                      <div key={k.label} className="border border-line rounded-xl p-3.5 bg-surface-subtle">
                        <div className="text-xs font-semibold text-kiber-ink-soft">{k.label}</div>
                        <div
                          className={`text-2xl font-extrabold font-mono tabular-nums mt-1 ${
                            k.tone === 'good'
                              ? 'text-kiber-mint'
                              : k.tone === 'warn'
                                ? 'text-[#92400E]'
                                : k.tone === 'risk'
                                  ? 'text-kiber-coral'
                                  : k.tone === 'teal'
                                    ? 'text-kiber-teal-dark'
                                    : 'text-kiber-ink'
                          }`}
                        >
                          {k.value}
                        </div>
                        {k.detail && (
                          <div className="text-[11px] text-kiber-muted mt-0.5 tabular-nums">
                            {k.detail}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Branch comparison */}
                {sec.kind === 'locations' && sec.locations && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {sec.locations.map((loc) => (
                      <div key={loc.id} className="border border-line rounded-xl p-4 space-y-2 text-sm">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-extrabold text-kiber-ink">{loc.name}</span>
                          <span className="text-xs text-kiber-muted tabular-nums">
                            {loc.count} анкет
                          </span>
                        </div>
                        <div className="space-y-1 text-[13px] tabular-nums">
                          {loc.happyPct !== undefined && (
                            <div className="flex justify-between">
                              <span className="text-kiber-ink-soft">Интерес детей</span>
                              <strong className="font-mono text-kiber-mint">{loc.happyPct}%</strong>
                            </div>
                          )}
                          {loc.tutorGreatPct !== undefined && (
                            <div className="flex justify-between">
                              <span className="text-kiber-ink-soft">Тьюторы «Отлично»</span>
                              <strong className="font-mono text-kiber-teal-dark">
                                {loc.tutorGreatPct}%
                              </strong>
                            </div>
                          )}
                          {loc.teamGreatPct !== undefined && (
                            <div className="flex justify-between">
                              <span className="text-kiber-ink-soft">Команда «Отлично»</span>
                              <strong className="font-mono text-kiber-ink">{loc.teamGreatPct}%</strong>
                            </div>
                          )}
                          {loc.extraYesPct !== undefined && (
                            <div className="flex justify-between">
                              <span className="text-kiber-ink-soft">2 урока/нед. (+30%)</span>
                              <strong className="font-mono text-[#92400E]">{loc.extraYesPct}%</strong>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-kiber-ink-soft">Открытые риски</span>
                            <strong
                              className={`font-mono ${
                                loc.openRiskCount > 0 ? 'text-kiber-coral' : 'text-kiber-mint'
                              }`}
                            >
                              {loc.openRiskCount}
                            </strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tutors */}
                {sec.kind === 'tutors' && sec.tutors && (
                  <table className="w-full text-[13px] border-collapse">
                    <thead>
                      <tr className="border-b border-line text-kiber-ink-soft text-left text-xs">
                        <th className="py-1.5 pr-2">Критерий</th>
                        <th className="py-1.5 px-2 text-right">Отлично</th>
                        <th className="py-1.5 px-2 text-right">Нюансы</th>
                        <th className="py-1.5 pl-2 text-right">Улучшить</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line tabular-nums font-mono">
                      {sec.tutors.map((st) => (
                        <tr key={st.key}>
                          <td className="py-2 pr-2 font-sans font-semibold text-kiber-ink">
                            {st.label}
                          </td>
                          <td className="py-2 px-2 text-right text-kiber-mint font-semibold">
                            {st.pGreat}% ({st.great})
                          </td>
                          <td className="py-2 px-2 text-right text-[#92400E] font-semibold">
                            {st.pNuance}% ({st.nuance})
                          </td>
                          <td className="py-2 pl-2 text-right text-kiber-coral font-semibold">
                            {st.pImprove}% ({st.improve})
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {/* Team */}
                {sec.kind === 'team' && sec.team && (
                  <div className="space-y-2">
                    {sec.team.map((t) => (
                      <div key={t.key} className="space-y-1">
                        <div className="flex justify-between text-[13px]">
                          <span className="font-semibold text-kiber-ink">{t.label}</span>
                          <span className="font-mono font-bold tabular-nums text-kiber-ink">
                            {t.value}% ({t.great} из {t.total})
                          </span>
                        </div>
                        <div className="h-2.5 bg-[#E5EDF2] rounded-full overflow-hidden">
                          {t.value > 0 && (
                            <div
                              className={`h-full rounded-full ${
                                t.value >= 80
                                  ? 'bg-kiber-mint'
                                  : t.value >= 60
                                    ? 'bg-[#F4C914]'
                                    : 'bg-kiber-coral'
                              }`}
                              style={{ width: `${t.value}%` }}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Open Risks */}
                {sec.kind === 'risks' && sec.risks && (
                  <div className="space-y-2">
                    {sec.risks.map((r) => (
                      <div
                        key={r.id}
                        className="text-[13px] border border-line rounded-lg px-3.5 py-2.5 flex flex-wrap justify-between gap-2 bg-surface-subtle"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div>
                            <span
                              className={
                                r.urgent
                                  ? 'font-bold text-kiber-coral'
                                  : 'font-bold text-[#92400E]'
                              }
                            >
                              {r.urgent ? 'Срочно' : 'Нюансы'}
                            </span>
                            {' · '}
                            <span className="font-bold text-kiber-ink">{r.name}</span>
                            {r.contact && (
                              <span className="font-mono text-xs text-kiber-ink-soft">
                                {' · '}
                                {r.contact}
                              </span>
                            )}
                          </div>
                          {r.attitude && (
                            <div className="text-xs text-kiber-ink-soft">{r.attitude}</div>
                          )}
                          {r.note && (
                            <div className="text-xs font-medium text-kiber-teal-dark">
                              Заметка: {r.note}
                            </div>
                          )}
                        </div>
                        <span className="font-mono text-xs font-bold text-kiber-ink-soft shrink-0">
                          {r.statusLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Insights (Interests / Barriers / Goals) */}
                {sec.kind === 'insights' && sec.insights && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                    {sec.insights.interests.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-kiber-teal-dark">
                          Нравится детям
                        </div>
                        <ul className="space-y-1">
                          {sec.insights.interests.map((x) => (
                            <li key={x.label} className="flex justify-between gap-2">
                              <span className="text-kiber-ink">{x.label}</span>
                              <span className="font-mono font-bold tabular-nums shrink-0">
                                {x.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {sec.insights.barriers.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-kiber-coral">Что мешает</div>
                        <ul className="space-y-1">
                          {sec.insights.barriers.map((x) => (
                            <li key={x.label} className="flex justify-between gap-2">
                              <span className="text-kiber-ink">{x.label}</span>
                              <span className="font-mono font-bold tabular-nums shrink-0">
                                {x.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {sec.insights.goals.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-kiber-ink-soft">
                          Ожидания родителей
                        </div>
                        <ul className="space-y-1">
                          {sec.insights.goals.map((x) => (
                            <li key={x.label} className="flex justify-between gap-2">
                              <span className="text-kiber-ink">{x.label}</span>
                              <span className="font-mono font-bold tabular-nums shrink-0">
                                {x.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Growth: 2nd lesson (+30%) */}
                {sec.kind === 'growth' && sec.growth && (
                  <div className="space-y-2.5 text-sm">
                    <div className="h-3.5 rounded-lg overflow-hidden flex bg-[#E5EDF2]">
                      {sec.growth.pYes > 0 && (
                        <div className="bg-kiber-mint h-full" style={{ width: `${sec.growth.pYes}%` }} />
                      )}
                      {sec.growth.pMaybe > 0 && (
                        <div
                          className="bg-[#F4C914] h-full"
                          style={{ width: `${sec.growth.pMaybe}%`, minWidth: '8px' }}
                        />
                      )}
                      {sec.growth.pNo > 0 && (
                        <div
                          className="bg-kiber-slate/65 h-full"
                          style={{ width: `${sec.growth.pNo}%`, minWidth: '8px' }}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] tabular-nums">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <span className="w-3.5 h-3.5 rounded-sm bg-kiber-mint" />
                        Да / скорее да: {sec.growth.yes} ({sec.growth.pYes}%)
                      </span>
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <span className="w-3.5 h-3.5 rounded-sm bg-[#F4C914]" />
                        Думают: {sec.growth.maybe} ({sec.growth.pMaybe}%)
                      </span>
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <span className="w-3.5 h-3.5 rounded-sm bg-kiber-slate/65" />
                        Пока нет: {sec.growth.no} ({sec.growth.pNo}%)
                      </span>
                    </div>
                  </div>
                )}

                {/* Feedback Preferences */}
                {sec.kind === 'feedback' && sec.feedback && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                    {sec.feedback.channel.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-kiber-ink-soft">Канал связи</div>
                        <ul className="space-y-1">
                          {sec.feedback.channel.map((x) => (
                            <li key={x.label} className="flex justify-between gap-2">
                              <span className="text-kiber-ink">{x.label}</span>
                              <span className="font-mono font-bold tabular-nums shrink-0">
                                {x.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {sec.feedback.format.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-kiber-ink-soft">Формат и частота</div>
                        <ul className="space-y-1">
                          {sec.feedback.format.map((x) => (
                            <li key={x.label} className="flex justify-between gap-2">
                              <span className="text-kiber-ink">{x.label}</span>
                              <span className="font-mono font-bold tabular-nums shrink-0">
                                {x.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {sec.feedback.content.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-kiber-ink-soft">Что показывать</div>
                        <ul className="space-y-1">
                          {sec.feedback.content.map((x) => (
                            <li key={x.label} className="flex justify-between gap-2">
                              <span className="text-kiber-ink">{x.label}</span>
                              <span className="font-mono font-bold tabular-nums shrink-0">
                                {x.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Open Comments */}
                {sec.kind === 'comments' && sec.comments && (
                  <div className="space-y-2">
                    {sec.comments.map((c) => (
                      <div
                        key={c.id}
                        className="border border-line rounded-lg px-3.5 py-2.5 text-[13px] bg-surface-subtle"
                      >
                        <span className="font-bold text-kiber-ink mr-1.5">{c.name}:</span>
                        <span className="text-kiber-ink-soft">«{c.text}»</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Monthly Trends */}
                {sec.kind === 'trends' && sec.trends && (() => {
                  const cols = sec.trendCols ?? { attitude: true, team: true, tutor: true };
                  return (
                    <table className="w-full text-[13px] border-collapse">
                      <thead>
                        <tr className="border-b border-line text-xs text-kiber-ink-soft text-left">
                          <th className="py-1.5 pr-2">Месяц</th>
                          <th className="py-1.5 px-2 text-right">Анкет</th>
                          {cols.attitude && <th className="py-1.5 px-2 text-right">Интерес</th>}
                          {cols.team && <th className="py-1.5 px-2 text-right">Команда</th>}
                          {cols.tutor && <th className="py-1.5 pl-2 text-right">Замечания</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line tabular-nums font-mono">
                        {sec.trends.map((t) => (
                          <tr key={t.monthKey}>
                            <td className="py-1.5 pr-2 font-sans font-semibold text-kiber-ink">
                              {t.label}
                            </td>
                            <td className="py-1.5 px-2 text-right text-kiber-ink-soft">{t.total}</td>
                            {cols.attitude && (
                              <td className="py-1.5 px-2 text-right text-kiber-mint font-semibold">
                                {t.happyPct}%
                              </td>
                            )}
                            {cols.team && (
                              <td className="py-1.5 px-2 text-right text-kiber-teal-dark font-semibold">
                                {t.teamGreatPct}%
                              </td>
                            )}
                            {cols.tutor && (
                              <td className="py-1.5 pl-2 text-right text-kiber-coral font-semibold">
                                {t.issuePct}%
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  );
                })()}

                {/* Tailored improvement advice for EVERY section */}
                <div className="rounded-lg bg-kiber-teal-soft/70 border border-kiber-teal/35 px-4 py-2.5 flex items-start gap-2.5 text-[13px] leading-snug text-kiber-ink">
                  <Lightbulb className="w-4 h-4 text-kiber-teal-dark shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-kiber-teal-dark">Совет для улучшения:</strong>{' '}
                    {sec.advice}
                  </div>
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
