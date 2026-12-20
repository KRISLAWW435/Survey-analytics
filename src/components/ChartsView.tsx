import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import React, { useMemo } from 'react';
import { LOCATIONS } from '../constants';
import { computeAnalytics } from '../lib/analytics';
import type { GroupRecord, SurveyRecord } from '../types';
import { HorizontalBarList, TutorStackedList } from './Charts';

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function TrendDelta({ current, prev, invert }: { current: number; prev: number; invert?: boolean }) {
  const diff = current - prev;
  if (diff === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-mono text-kiber-muted">
        <Minus className="w-3 h-3" /> 0%
      </span>
    );
  }
  const good = invert ? diff < 0 : diff > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-mono font-bold tabular-nums ${
        good ? 'text-kiber-mint' : 'text-kiber-coral'
      }`}
    >
      {diff > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
      {diff > 0 ? `+${diff}%` : `${diff}%`}
    </span>
  );
}

function SectionHeader({
  index,
  title,
  subtitle,
}: {
  index: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-start gap-3.5 pb-4 border-b border-line">
      <span className="text-sm font-mono font-extrabold text-kiber-teal-dark bg-white border border-line-strong rounded-lg px-2.5 py-1.5 shrink-0 tabular-nums">
        {index}
      </span>
      <div className="min-w-0">
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-kiber-ink leading-tight">
          {title}
        </h2>
        <p className="text-sm text-kiber-ink-soft mt-1 leading-snug">{subtitle}</p>
      </div>
    </div>
  );
}

function SummaryCallout({
  tone = 'neutral',
  children,
}: {
  tone?: 'good' | 'warn' | 'risk' | 'neutral';
  children: React.ReactNode;
}) {
  const toneClass =
    tone === 'good'
      ? 'bg-[#ecfdf5] border-[#a7f3d0] text-kiber-ink'
      : tone === 'warn'
        ? 'bg-[#fffbeb] border-[#fcd34d] text-kiber-ink'
        : tone === 'risk'
          ? 'bg-[#fef2f2] border-[#fca5a5] text-kiber-ink'
          : 'bg-kiber-teal-soft/75 border-kiber-teal/40 text-kiber-ink';
  const labelClass =
    tone === 'good'
      ? 'text-kiber-mint'
      : tone === 'warn'
        ? 'text-[#92400E]'
        : tone === 'risk'
          ? 'text-kiber-coral'
          : 'text-kiber-teal-dark';

  return (
    <div className={`rounded-xl border px-4 sm:px-5 py-3.5 text-sm leading-relaxed ${toneClass}`}>
      <span className={`font-extrabold mr-1.5 ${labelClass}`}>Короткий вывод:</span>
      {children}
    </div>
  );
}

function MonthlyLineChart({
  trends,
}: {
  trends: ReturnType<typeof computeAnalytics>['monthlyTrends'];
}) {
  if (trends.length === 0) {
    return <p className="text-sm text-kiber-muted">Данных по месяцам пока нет.</p>;
  }

  if (trends.length === 1) {
    const t = trends[0];
    const bars = [
      { label: 'Интерес детей', pct: t.happyPct, color: 'bg-kiber-mint' },
      { label: 'Команда «Отлично»', pct: t.teamGreatPct, color: 'bg-kiber-teal' },
      { label: 'Есть замечания', pct: t.issuePct, color: 'bg-kiber-coral' },
    ];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-4 items-end h-44 pt-6 px-2 border-b border-line">
          {bars.map((b) => (
            <div key={b.label} className="flex flex-col items-center justify-end h-full">
              <span className="text-sm font-mono font-extrabold tabular-nums text-kiber-ink mb-1.5">
                {b.pct}%
              </span>
              <div className="w-14 sm:w-20 flex-1 flex items-end bg-canvas/80 rounded-t-lg overflow-hidden">
                {b.pct > 0 && (
                  <div
                    className={`w-full rounded-t-lg ${b.color} transition-all duration-300`}
                    style={{ height: `${Math.max(4, b.pct)}%` }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4 text-center text-xs font-semibold text-kiber-ink-soft">
          {bars.map((b) => (
            <div key={b.label}>{b.label}</div>
          ))}
        </div>
        <p className="text-xs text-kiber-muted text-center">
          Сейчас загружен 1 месяц ({t.label}, {t.total} анкет). Добавьте анкеты за другой месяц,
          чтобы увидеть линию роста и спада.
        </p>
      </div>
    );
  }

  const width = 720;
  const height = 225;
  const padL = 40;
  const padR = 26;
  const padT = 24;
  const padB = 36;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const xStep = innerW / Math.max(1, trends.length - 1);

  const toX = (i: number) => padL + i * xStep;
  const toY = (val: number) => padT + innerH - (Math.max(0, Math.min(100, val)) / 100) * innerH;

  const series = [
    { key: 'happyPct' as const, color: '#059669', label: 'Интерес детей (выше — лучше)' },
    { key: 'teamGreatPct' as const, color: '#06B8BE', label: 'Команда «Отлично» (выше — лучше)' },
    { key: 'issuePct' as const, color: '#B23A48', label: 'Есть замечания (ниже — лучше)' },
  ];

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-auto"
          role="img"
          aria-label="Динамика показателей по месяцам"
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = toY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#E5ECF1"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10.5"
                  fill="#6C7D8C"
                  className="font-mono"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {series.map((s) => {
            const points = trends.map((t, i) => `${toX(i)},${toY(t[s.key])}`).join(' ');
            return (
              <g key={s.key}>
                <polyline
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={points}
                />
                {trends.map((t, i) => {
                  const x = toX(i);
                  const y = toY(t[s.key]);
                  return (
                    <g key={`${s.key}-${t.monthKey}`}>
                      <circle cx={x} cy={y} r="4.5" fill="#ffffff" stroke={s.color} strokeWidth="2.5" />
                      <text
                        x={x}
                        y={Math.max(12, y - 9)}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill={s.color}
                        className="font-mono"
                      >
                        {t[s.key]}%
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {trends.map((t, i) => (
            <text
              key={t.monthKey}
              x={toX(i)}
              y={height - 10}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="600"
              fill="#26313B"
            >
              {t.label}
            </text>
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-kiber-ink-soft">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 h-1.5 rounded-full"
              style={{ backgroundColor: s.color }}
              aria-hidden="true"
            />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const JUMP_ITEMS = [
  { id: 'sec-overview', num: '01', title: 'Главные цифры', desc: 'Интерес, риски и +30%' },
  { id: 'sec-branches', num: '02', title: 'Филиалы и тьюторы', desc: 'Монгора, Победа и оценки' },
  { id: 'sec-growth', num: '03', title: 'Интересы и барьеры', desc: 'Что нравится и мешает' },
  { id: 'sec-feedback', num: '04', title: 'Обратная связь', desc: 'Формат и каналы связи' },
  { id: 'sec-trends', num: '05', title: 'Динамика', desc: 'Изменения по месяцам' },
];

export function ChartsView({
  analytics,
  allSurveys,
  groups,
}: {
  analytics: ReturnType<typeof computeAnalytics>;
  allSurveys: SurveyRecord[];
  groups: GroupRecord[];
}) {
  const n = analytics.n;
  const cleanCount = Math.max(0, n - analytics.riskRows.length);
  const cleanPct = pct(cleanCount, n);

  const attitudeBuckets = useMemo(() => {
    let great = 0;
    let neutral = 0;
    let hard = 0;
    analytics.attitudeDist.forEach(([label, val]) => {
      if (/удовольствием|охотно/i.test(label)) great += val;
      else if (/уговаривать|не хочет|отказ/i.test(label)) hard += val;
      else neutral += val;
    });
    const sum = great + neutral + hard;
    return {
      great,
      neutral,
      hard,
      sum,
      pGreat: pct(great, sum),
      pNeutral: pct(neutral, sum),
      pHard: pct(hard, sum),
    };
  }, [analytics.attitudeDist]);

  const extraBuckets = useMemo(() => {
    let yes = 0;
    let maybe = 0;
    let no = 0;
    analytics.extraDist.forEach(([label, val]) => {
      if (/^да|^скорее да/i.test(label)) yes += val;
      else if (/^нет|^скорее нет/i.test(label)) no += val;
      else maybe += val;
    });
    const sum = yes + maybe + no;
    return {
      yes,
      maybe,
      no,
      sum,
      pYes: pct(yes, sum),
      pMaybe: pct(maybe, sum),
      pNo: pct(no, sum),
    };
  }, [analytics.extraDist]);

  const branchCards = useMemo(
    () =>
      LOCATIONS.map((loc) => {
        const rows = allSurveys.filter((s) => s.location === loc.id);
        const data = computeAnalytics(rows, loc.name, 'все возрасты', groups);
        const rSum = data.sumG + data.sumN + data.sumI;
        return {
          id: loc.id,
          name: loc.name,
          count: data.n,
          happyPct: data.happyPct,
          teamGreatPct: data.teamGreatPct,
          tutorGreatPct: pct(data.sumG, rSum),
          extraYesPct: data.extraYesPct,
          openRiskCount: data.unresolvedRiskRows.length,
        };
      }),
    [allSurveys, groups]
  );

  const hasTutorRatings = analytics.tutorStats.some((s) => s.total > 0);
  const topInterest = analytics.interests[0];
  const topBarrier = analytics.barriers.find(([label]) => !/всё отлично|все отлично/i.test(label));
  const topGoal = analytics.goals[0];
  const topFbContent = analytics.fbContent[0];
  const topChannel = analytics.channelDist[0];
  const topFormat = analytics.fbFormat[0];

  const trends = analytics.monthlyTrends;
  const lastTrend = trends[trends.length - 1];
  const prevTrend = trends.length >= 2 ? trends[trends.length - 2] : null;

  const bothBranchesHaveData = branchCards.length >= 2 && branchCards[0].count > 0 && branchCards[1].count > 0;
  const branchLeader = bothBranchesHaveData
    ? branchCards[0].happyPct === branchCards[1].happyPct
      ? null
      : branchCards[0].happyPct > branchCards[1].happyPct
        ? branchCards[0]
        : branchCards[1]
    : null;
  const branchWithMoreRisks = bothBranchesHaveData
    ? branchCards[0].openRiskCount === branchCards[1].openRiskCount
      ? null
      : branchCards[0].openRiskCount > branchCards[1].openRiskCount
        ? branchCards[0]
        : branchCards[1]
    : null;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-8">
      {/* Large Clear Intro + Permanent Color Legend */}
      <div className="bg-white border border-line rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-kiber-ink">
              Статистика школы по разделам
            </h1>
            <p className="text-sm text-kiber-muted mt-1">
              Все графики сгруппированы ниже — можно пролистать подряд или перейти к нужному разделу.
            </p>
          </div>
          <div className="text-xs font-semibold text-kiber-ink-soft tabular-nums shrink-0">
            В текущем срезе: <strong className="text-kiber-ink">{n}</strong> анкет
          </div>
        </div>

        {/* Always-visible Color Meaning Legend */}
        <div className="bg-surface-subtle border border-line rounded-xl px-4 py-4 space-y-2.5">
          <div className="text-sm font-bold text-kiber-ink">
            Что означают цвета на графиках:
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-kiber-ink-soft">
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-kiber-mint shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-kiber-ink">Зелёный</strong> — отлично / высокий интерес / согласны
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#F4C914] shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-kiber-ink">Жёлтый</strong> — есть нюансы / нейтрально / думают
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-kiber-coral shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-kiber-ink">Красный</strong> — нужно улучшить / мешает / риск
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-kiber-teal shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-kiber-ink">Бирюзовый</strong> — Монгора / команда / интересы
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-kiber-slate shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-kiber-ink">Сине-серый</strong> — Победа / общие ответы
              </span>
            </span>
          </div>
        </div>

        {/* Big Clear Section Jump Cards */}
        <nav
          aria-label="Быстрый переход к разделам графиков"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
        >
          {JUMP_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="text-left rounded-xl border border-line bg-white hover:border-kiber-teal hover:bg-kiber-teal-soft/35 px-3.5 py-3 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-extrabold text-kiber-teal-dark tabular-nums">
                  {item.num}
                </span>
                <span className="text-sm font-bold text-kiber-ink leading-tight">{item.title}</span>
              </div>
              <div className="text-xs text-kiber-muted mt-1 leading-snug">{item.desc}</div>
            </button>
          ))}
        </nav>
      </div>

      {/* ─── SECTION 01: KEY INDICATORS ─── */}
      <section
        id="sec-overview"
        className="scroll-mt-20 bg-white border border-line rounded-2xl p-5 sm:p-6 space-y-6"
      >
        <SectionHeader
          index="01"
          title="Главные цифры школы"
          subtitle="Самые важные показатели в одном месте: вовлечённость детей, качество анкет, оценка команды и спрос на второй урок в неделю."
        />

        <SummaryCallout
          tone={
            analytics.happyPct < 55
              ? 'risk'
              : analytics.happyPct >= 75 && cleanPct >= 60
                ? 'good'
                : 'warn'
          }
        >
          {analytics.happyPct >= 75
            ? `Интерес детей высокий — ${analytics.happyPct}% (${analytics.happyCount} из ${n}) ходят охотно.`
            : analytics.happyPct >= 55
              ? `Интерес детей умеренный — ${analytics.happyPct}% (${analytics.happyCount} из ${n}) ходят охотно, есть потенциал для роста.`
              : `Низкий интерес детей (${analytics.happyPct}%) — стоит в первую очередь разобраться с причинами в разделе «Проблемы».`}{' '}
          Чистых анкет без замечаний — <strong>{cleanPct}%</strong>.{' '}
          {analytics.extraYesCount > 0 ? (
            <>
              На второй урок в неделю (+30%) готовы <strong>{analytics.extraYesPct}%</strong> ({analytics.extraYesCount} чел.) — можно собирать пилотную группу.
            </>
          ) : (
            'Запроса на второй урок в неделю (+30%) пока нет.'
          )}
        </SummaryCallout>

        {/* Convenient 4-KPI Strip with Progress Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-line rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-line overflow-hidden">
          <div className="p-5 space-y-2">
            <div className="text-xs font-semibold text-kiber-muted">Высокий интерес детей</div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-kiber-mint tracking-tight">
              {analytics.happyPct}%
            </div>
            <div className="h-2 bg-canvas rounded-full overflow-hidden">
              <div
                className="h-full bg-kiber-mint rounded-full transition-all duration-300"
                style={{ width: `${analytics.happyPct}%` }}
              />
            </div>
            <div className="text-xs text-kiber-muted tabular-nums">
              {analytics.happyCount} из {n} ходят охотно
            </div>
          </div>

          <div className="p-5 space-y-2">
            <div className="text-xs font-semibold text-kiber-muted">Анкеты без замечаний</div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-kiber-ink tracking-tight">
              {cleanPct}%
            </div>
            <div className="h-2 bg-canvas rounded-full overflow-hidden">
              <div
                className="h-full bg-kiber-slate rounded-full transition-all duration-300"
                style={{ width: `${cleanPct}%` }}
              />
            </div>
            <div className="text-xs text-kiber-muted tabular-nums">
              {cleanCount} из {n} чистых анкет
            </div>
          </div>

          <div className="p-5 space-y-2">
            <div className="text-xs font-semibold text-kiber-muted">Команда: «Всё отлично»</div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-kiber-teal-dark tracking-tight">
              {analytics.teamGreatPct}%
            </div>
            <div className="h-2 bg-canvas rounded-full overflow-hidden">
              <div
                className="h-full bg-kiber-teal rounded-full transition-all duration-300"
                style={{ width: `${analytics.teamGreatPct}%` }}
              />
            </div>
            <div className="text-xs text-kiber-muted">среднее по 3 критериям</div>
          </div>

          <div className="p-5 space-y-2">
            <div className="text-xs font-semibold text-kiber-muted">
              2 раза в неделю (+30% за второй урок)
            </div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-[#B45309] tracking-tight">
              {analytics.extraYesPct}%
            </div>
            <div className="h-2 bg-canvas rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D97706] rounded-full transition-all duration-300"
                style={{ width: `${analytics.extraYesPct}%` }}
              />
            </div>
            <div className="text-xs text-kiber-muted tabular-nums">
              {analytics.extraYesCount} из {n} готовы платить за 2-й урок
            </div>
          </div>
        </div>

        {/* Visual Breakdown Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-surface-subtle border border-line rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-base sm:text-[17px] font-extrabold text-kiber-ink">
                Отношение детей к занятиям
              </h3>
              <p className="text-[13px] text-kiber-ink-soft mt-1 tabular-nums">
                Из {attitudeBuckets.sum} ответов: <strong className="text-kiber-mint">{attitudeBuckets.pGreat}%</strong> детей идут с удовольствием или охотно
              </p>
            </div>
            {attitudeBuckets.sum > 0 ? (
              <div className="space-y-4">
                <div className="h-10 rounded-lg overflow-hidden flex bg-[#E5EDF2]">
                  {attitudeBuckets.pGreat > 0 && (
                    <div
                      className="bg-kiber-mint h-full flex items-center justify-center text-white text-sm font-mono font-bold tabular-nums"
                      style={{ width: `${attitudeBuckets.pGreat}%` }}
                    >
                      {attitudeBuckets.pGreat >= 12 ? `${attitudeBuckets.pGreat}%` : ''}
                    </div>
                  )}
                  {attitudeBuckets.pNeutral > 0 && (
                    <div
                      className="bg-[#F4C914] h-full flex items-center justify-center text-kiber-ink text-xs font-mono font-bold tabular-nums"
                      style={{ width: `${attitudeBuckets.pNeutral}%`, minWidth: '10px' }}
                    >
                      {attitudeBuckets.pNeutral >= 12 ? `${attitudeBuckets.pNeutral}%` : ''}
                    </div>
                  )}
                  {attitudeBuckets.pHard > 0 && (
                    <div
                      className="bg-kiber-coral h-full flex items-center justify-center text-white text-xs font-mono font-bold tabular-nums"
                      style={{ width: `${attitudeBuckets.pHard}%`, minWidth: '10px' }}
                    >
                      {attitudeBuckets.pHard >= 12 ? `${attitudeBuckets.pHard}%` : ''}
                    </div>
                  )}
                </div>

                {/* Clear color swatch legend right next to each label */}
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2.5 font-semibold text-kiber-ink">
                      <span className="w-4 h-4 rounded bg-kiber-mint shrink-0" aria-hidden="true" />
                      Охотно / с удовольствием
                    </span>
                    <span className="font-mono font-bold tabular-nums text-kiber-ink whitespace-nowrap">
                      {attitudeBuckets.great} чел. ({attitudeBuckets.pGreat}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2.5 font-semibold text-kiber-ink">
                      <span className="w-4 h-4 rounded bg-[#F4C914] shrink-0" aria-hidden="true" />
                      Нейтрально / по-разному
                    </span>
                    <span className="font-mono font-bold tabular-nums text-kiber-ink whitespace-nowrap">
                      {attitudeBuckets.neutral} чел. ({attitudeBuckets.pNeutral}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2.5 font-semibold text-kiber-ink">
                      <span className="w-4 h-4 rounded bg-kiber-coral shrink-0" aria-hidden="true" />
                      Трудно / не хочет идти
                    </span>
                    <span className="font-mono font-bold tabular-nums text-kiber-ink whitespace-nowrap">
                      {attitudeBuckets.hard} чел. ({attitudeBuckets.pHard}%)
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-kiber-muted">Ответов пока нет.</p>
            )}
          </div>

          <div className="bg-surface-subtle border border-line rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-base sm:text-[17px] font-extrabold text-kiber-ink">
                Спрос на 2 занятия в неделю (+30% за второй урок)
              </h3>
              <p className="text-[13px] text-kiber-ink-soft mt-1 tabular-nums">
                <strong className="text-kiber-mint">{extraBuckets.yes}</strong> из {extraBuckets.sum || n} семей готовы рассмотреть второй урок
              </p>
            </div>
            {extraBuckets.sum > 0 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4 items-end h-28 pt-2 px-2 border-b border-line-strong">
                  {[
                    { label: 'Да / скорее да', p: extraBuckets.pYes, color: 'bg-kiber-mint' },
                    { label: 'Думают', p: extraBuckets.pMaybe, color: 'bg-[#F4C914]' },
                    { label: 'Пока нет', p: extraBuckets.pNo, color: 'bg-kiber-slate/65' },
                  ].map((col) => (
                    <div key={col.label} className="flex flex-col items-center justify-end h-full">
                      <span className="text-[13px] font-mono font-extrabold tabular-nums text-kiber-ink mb-1">
                        {col.p}%
                      </span>
                      <div className="w-12 sm:w-16 flex-1 flex items-end bg-white rounded-t-lg overflow-hidden border border-line border-b-0">
                        {col.p > 0 && (
                          <div
                            className={`w-full rounded-t-lg ${col.color} transition-all duration-300`}
                            style={{ height: `${Math.max(5, col.p)}%` }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2.5 font-semibold text-kiber-ink">
                      <span className="w-4 h-4 rounded bg-kiber-mint shrink-0" aria-hidden="true" />
                      Да / скорее да
                    </span>
                    <span className="font-mono font-bold tabular-nums text-kiber-ink">
                      {extraBuckets.yes} чел. ({extraBuckets.pYes}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2.5 font-semibold text-kiber-ink">
                      <span className="w-4 h-4 rounded bg-[#F4C914] shrink-0" aria-hidden="true" />
                      Сомневаются / думают
                    </span>
                    <span className="font-mono font-bold tabular-nums text-kiber-ink">
                      {extraBuckets.maybe} чел. ({extraBuckets.pMaybe}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2.5 font-semibold text-kiber-ink">
                      <span className="w-4 h-4 rounded bg-kiber-slate/65 shrink-0" aria-hidden="true" />
                      Пока нет
                    </span>
                    <span className="font-mono font-bold tabular-nums text-kiber-ink">
                      {extraBuckets.no} чел. ({extraBuckets.pNo}%)
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-kiber-muted">Ответов пока нет.</p>
            )}
          </div>
        </div>
      </section>

      {/* ─── SECTION 02: BRANCHES, GROUPS & TUTORS ─── */}
      <section
        id="sec-branches"
        className="scroll-mt-20 bg-[#f1f6f9] border border-line rounded-2xl p-5 sm:p-6 space-y-6"
      >
        <SectionHeader
          index="02"
          title="Филиалы и работа тьюторов"
          subtitle="Прямое сравнение Монгоры и Победы, оценка команды и критерии работы тьюторов (показываются при наличии оценок)."
        />

        <SummaryCallout
          tone={
            hasTutorRatings && analytics.worst && analytics.worst.issuePct >= 30
              ? 'risk'
              : hasTutorRatings && analytics.worst && analytics.worst.issueCount > 0
                ? 'warn'
                : 'good'
          }
        >
          {bothBranchesHaveData ? (
            <>
              {branchLeader ? (
                <>
                  По интересу детей лидирует <strong>{branchLeader.name}</strong> ({branchLeader.happyPct}%).{' '}
                </>
              ) : (
                <>
                  В обоих филиалах одинаковый уровень интереса ({branchCards[0].happyPct}%).{' '}
                </>
              )}
              {branchWithMoreRisks && (
                <>
                  Больше открытых рисков сейчас в филиале <strong>{branchWithMoreRisks.name}</strong> ({branchWithMoreRisks.openRiskCount}).{' '}
                </>
              )}
            </>
          ) : (
            'Сравнение филиалов станет точнее, когда будут анкеты из обеих локаций. '
          )}
          {hasTutorRatings &&
            (analytics.worst && analytics.worst.issueCount > 0 ? (
              <>
                Главный вопрос к тьюторам на планёрку — <strong>{analytics.worst.label}</strong> ({analytics.worst.issuePct}% с замечаниями).
              </>
            ) : (
              'Критических замечаний по критериям тьюторов нет.'
            ))}
        </SummaryCallout>

        {/* Branch cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branchCards.map((b, idx) => (
            <div key={b.id} className="bg-white border border-line rounded-xl p-5 space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-3 h-3 rounded-sm shrink-0 ${
                      idx === 0 ? 'bg-kiber-teal' : 'bg-kiber-slate'
                    }`}
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-extrabold text-kiber-ink">{b.name}</h3>
                </div>
                <span className="text-xs text-kiber-muted tabular-nums">
                  {b.count} анкет · открытых рисков:{' '}
                  <strong className={b.openRiskCount > 0 ? 'text-kiber-coral' : 'text-kiber-ink'}>
                    {b.openRiskCount}
                  </strong>
                </span>
              </div>
              <HorizontalBarList
                maxVal={100}
                displayMode="pct"
                items={[
                  {
                    label: 'Интерес детей',
                    value: b.happyPct,
                    rightText: b.count ? `${b.happyPct}%` : '—',
                    colorClass: 'bg-kiber-mint',
                  },
                  ...(hasTutorRatings
                    ? [
                        {
                          label: 'Тьюторы «Всё отлично»',
                          value: b.tutorGreatPct,
                          rightText: b.count ? `${b.tutorGreatPct}%` : '—',
                          colorClass: idx === 0 ? 'bg-kiber-teal' : 'bg-kiber-slate',
                        },
                      ]
                    : []),
                  {
                    label: 'Команда «Всё отлично»',
                    value: b.teamGreatPct,
                    rightText: b.count ? `${b.teamGreatPct}%` : '—',
                    colorClass: 'bg-kiber-teal-dark',
                  },
                  {
                    label: '2 раза в неделю (+30% за 2-й урок)',
                    value: b.extraYesPct,
                    rightText: b.count ? `${b.extraYesPct}%` : '—',
                    colorClass: 'bg-[#D97706]',
                  },
                ]}
              />
            </div>
          ))}
        </div>

        <div className={`grid grid-cols-1 gap-4 ${hasTutorRatings ? 'lg:grid-cols-2' : ''}`}>
          {hasTutorRatings && (
            <div className="bg-white border border-line rounded-xl p-5 space-y-3">
              <div>
                <h3 className="text-base font-bold text-kiber-ink">Критерии работы тьюторов</h3>
                <p className="text-[13px] text-kiber-ink-soft mt-0.5">
                  Красный — нужно улучшить · жёлтый — есть нюансы · зелёный — всё отлично
                </p>
              </div>
              <TutorStackedList stats={analytics.tutorStats} withTips />
            </div>
          )}

          <div className="bg-white border border-line rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-kiber-ink">Оценка команды и организации</h3>
              <p className="text-[13px] text-kiber-ink-soft mt-0.5">
                Доля ответов «Всё отлично» по административным критериям
              </p>
            </div>
            <HorizontalBarList
              items={analytics.teamStats.map((t) => ({
                label: t.label,
                value: t.value,
                rightText: `${t.value}%`,
                colorClass:
                  t.value >= 80
                    ? 'bg-kiber-mint'
                    : t.value >= 60
                      ? 'bg-[#D97706]'
                      : 'bg-kiber-coral',
              }))}
              maxVal={100}
            />
          </div>
        </div>
      </section>

      {/* ─── SECTION 03: INTERESTS & BARRIERS ─── */}
      <section
        id="sec-growth"
        className="scroll-mt-20 bg-[#f2f8f6] border border-line rounded-2xl p-5 sm:p-6 space-y-6"
      >
        <SectionHeader
          index="03"
          title="Интересы детей, барьеры и цели родителей"
          subtitle="Помогает понять, что удерживает учеников, что мешает занятиям и какие результаты ждут семьи."
        />

        <SummaryCallout tone={topBarrier ? 'neutral' : 'good'}>
          {topInterest ? (
            <>
              Сильнее всего детей увлекает <strong>{topInterest[0]}</strong> ({topInterest[1]} отв.) — опирайтесь на это в проектах и рекламе.{' '}
            </>
          ) : (
            'Ответы об интересах детей пока не заполнены. '
          )}
          {topBarrier ? (
            <>
              Основная помеха — <strong>{topBarrier[0]}</strong> ({topBarrier[1]} отв.).{' '}
            </>
          ) : (
            'Значимых барьеров родители не указали. '
          )}
          {topGoal && (
            <>
              Главное ожидание родителей — <strong>{topGoal[0]}</strong>.
            </>
          )}
        </SummaryCallout>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-line rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-kiber-ink">
                {topInterest ? `Главный интерес — ${topInterest[0]}` : 'Что нравится детям'}
              </h3>
              <p className="text-xs text-kiber-muted mt-0.5">
                Темы для проектов, рекламы и вторых уроков в неделю
              </p>
            </div>
            <HorizontalBarList
              items={analytics.interests.map(([label, value]) => ({ label, value }))}
              maxVal={n}
              defaultColor="bg-kiber-teal"
            />
          </div>

          <div className="bg-white border border-line rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-kiber-ink">
                {topBarrier ? `Главный барьер — ${topBarrier[0]}` : 'Что снижает интерес / мешает'}
              </h3>
              <p className="text-xs text-kiber-muted mt-0.5">
                Красные полосы показывают помехи, зелёные — «всё отлично»
              </p>
            </div>
            <HorizontalBarList
              items={analytics.barriers.map(([label, value]) => ({
                label,
                value,
                colorClass: /всё отлично|все отлично/i.test(label)
                  ? 'bg-kiber-mint'
                  : 'bg-kiber-coral',
              }))}
              maxVal={n}
            />
          </div>

          <div className="bg-white border border-line rounded-xl p-5 space-y-4 lg:col-span-2">
            <div>
              <h3 className="text-base font-bold text-kiber-ink">
                Чего родители ждут от обучения в KIBERone
              </h3>
              <p className="text-xs text-kiber-muted mt-0.5">
                Ориентир для встреч с семьями и отчётов об успехах детей
              </p>
            </div>
            <HorizontalBarList
              items={analytics.goals.map(([label, value]) => ({ label, value }))}
              maxVal={n}
              defaultColor="bg-kiber-slate"
            />
          </div>
        </div>
      </section>

      {/* ─── SECTION 04: FEEDBACK PREFERENCES ─── */}
      <section
        id="sec-feedback"
        className="scroll-mt-20 bg-white border border-line rounded-2xl p-5 sm:p-6 space-y-6"
      >
        <SectionHeader
          index="04"
          title="Обратная связь с родителями"
          subtitle="Какую информацию о прогрессе хотят получать родители, в каком формате и в каком мессенджере."
        />

        <SummaryCallout tone="neutral">
          {topChannel || topFormat || topFbContent ? (
            <>
              {topChannel && (
                <>
                  Лучший канал для связи — <strong>{topChannel[0]}</strong>.{' '}
                </>
              )}
              {topFormat && (
                <>
                  Родителям удобнее получать отчёты в формате <strong>{topFormat[0]}</strong>.{' '}
                </>
              )}
              {topFbContent && (
                <>
                  Главное, что хотят видеть — <strong>{topFbContent[0]}</strong>.
                </>
              )}
            </>
          ) : (
            'Предпочтения по обратной связи пока не заполнены.'
          )}
        </SummaryCallout>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-surface-subtle border border-line rounded-xl p-5 space-y-4">
            <h3 className="text-base font-bold text-kiber-ink">
              Какая информация о прогрессе важна
            </h3>
            <HorizontalBarList
              items={analytics.fbContent.map(([label, value]) => ({ label, value }))}
              maxVal={n}
              defaultColor="bg-kiber-mint"
            />
          </div>

          <div className="bg-surface-subtle border border-line rounded-xl p-5 space-y-5">
            <div className="space-y-3">
              <h3 className="text-base font-bold text-kiber-ink">
                Формат и частота обратной связи
              </h3>
              <HorizontalBarList
                items={analytics.fbFormat.map(([label, value]) => ({ label, value }))}
                maxVal={n}
                defaultColor="bg-kiber-teal"
              />
            </div>

            <div className="pt-4 border-t border-line space-y-3">
              <h3 className="text-sm font-bold text-kiber-ink">Удобный канал связи</h3>
              <HorizontalBarList
                items={analytics.channelDist.map(([label, value]) => ({ label, value }))}
                maxVal={n}
                defaultColor="bg-kiber-slate"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 05: MONTHLY TRENDS ─── */}
      <section
        id="sec-trends"
        className="scroll-mt-20 bg-white border border-line rounded-2xl p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-line">
          <div className="flex items-start gap-3.5">
            <span className="text-sm font-mono font-extrabold text-kiber-teal-dark bg-surface-subtle border border-line-strong rounded-lg px-2.5 py-1.5 shrink-0 tabular-nums">
              05
            </span>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-kiber-ink leading-tight">
                Динамика по месяцам
              </h2>
              <p className="text-sm text-kiber-ink-soft mt-1 leading-snug">
                Показывает, улучшается ли ситуация со школой от месяца к месяцу.
              </p>
            </div>
          </div>

          {prevTrend && lastTrend && (
            <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
              <span className="inline-flex items-center gap-1.5 text-kiber-ink-soft font-semibold">
                Интерес:
                <TrendDelta current={lastTrend.happyPct} prev={prevTrend.happyPct} />
              </span>
              <span className="inline-flex items-center gap-1.5 text-kiber-ink-soft font-semibold">
                Замечания:
                <TrendDelta current={lastTrend.issuePct} prev={prevTrend.issuePct} invert />
              </span>
            </div>
          )}
        </div>

        <SummaryCallout
          tone={
            prevTrend && lastTrend
              ? lastTrend.happyPct >= prevTrend.happyPct && lastTrend.issuePct <= prevTrend.issuePct
                ? 'good'
                : lastTrend.happyPct < prevTrend.happyPct || lastTrend.issuePct > prevTrend.issuePct
                  ? 'warn'
                  : 'neutral'
              : 'neutral'
          }
        >
          {prevTrend && lastTrend ? (
            <>
              По сравнению с <strong>{prevTrend.label}</strong> в <strong>{lastTrend.label}</strong> интерес детей{' '}
              {lastTrend.happyPct > prevTrend.happyPct
                ? `вырос на +${lastTrend.happyPct - prevTrend.happyPct}%`
                : lastTrend.happyPct < prevTrend.happyPct
                  ? `снизился на ${lastTrend.happyPct - prevTrend.happyPct}%`
                  : 'не изменился'}{' '}
              (сейчас {lastTrend.happyPct}%), а доля анкет с замечаниями{' '}
              {lastTrend.issuePct < prevTrend.issuePct
                ? `снизилась на ${lastTrend.issuePct - prevTrend.issuePct}%`
                : lastTrend.issuePct > prevTrend.issuePct
                  ? `выросла на +${lastTrend.issuePct - prevTrend.issuePct}%`
                  : 'осталась прежней'}{' '}
              (сейчас {lastTrend.issuePct}%).
            </>
          ) : lastTrend ? (
            <>
              Базовая точка — <strong>{lastTrend.label}</strong> ({lastTrend.total} анкет): интерес детей{' '}
              <strong>{lastTrend.happyPct}%</strong>, команда «Отлично» <strong>{lastTrend.teamGreatPct}%</strong>, замечаний{' '}
              <strong>{lastTrend.issuePct}%</strong>. Загрузите анкеты за следующий месяц, чтобы автоматически сравнить рост и спад.
            </>
          ) : (
            'Загрузите анкеты с датами, чтобы увидеть динамику по месяцам.'
          )}
        </SummaryCallout>

        <MonthlyLineChart trends={trends} />

        {trends.length > 0 && (
          <div className="overflow-x-auto pt-2 border-t border-line">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-bold text-kiber-ink-soft">
                  <th className="py-2 pr-3">Месяц</th>
                  <th className="py-2 px-3 text-right">Анкет</th>
                  <th className="py-2 px-3 text-right">Интерес детей</th>
                  <th className="py-2 px-3 text-right">Команда «Отлично»</th>
                  <th className="py-2 pl-3 text-right">С замечаниями</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums font-mono">
                {trends.map((t) => (
                  <tr key={t.monthKey}>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-kiber-ink whitespace-nowrap">
                      {t.label}
                    </td>
                    <td className="py-2.5 px-3 text-right text-kiber-ink-soft">{t.total}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-kiber-mint">
                      {t.happyPct}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-kiber-teal-dark">
                      {t.teamGreatPct}%
                    </td>
                    <td className="py-2.5 pl-3 text-right font-semibold text-kiber-coral">
                      {t.issuePct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
