import type { TutorStat } from '../lib/analytics';

export function RingProgress({
  pct,
  size = 96,
  stroke = 9,
  color = '#F4C914',
  trackColor = 'rgba(255,255,255,0.2)',
  textColor = '#FFFFFF',
}: {
  pct: number;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  textColor?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (clamped / 100) * c;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      className="block mx-auto"
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={trackColor}
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c.toFixed(2)}
        strokeDashoffset={off.toFixed(2)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="transition-all duration-300"
      />
      <text
        x="50%"
        y="54%"
        textAnchor="middle"
        fill={textColor}
        fontSize={Math.round(size * 0.22)}
        fontWeight="700"
        className="tabular-nums"
      >
        {clamped}%
      </text>
    </svg>
  );
}

export function DonutBreakdown({
  great,
  nuance,
  improve,
}: {
  great: number;
  nuance: number;
  improve: number;
}) {
  const sum = great + nuance + improve;
  const total = Math.max(1, sum);
  const r = 68;
  const cx = 90;
  const cy = 90;
  const stroke = 20;
  const circ = 2 * Math.PI * r;
  const lG = (great / total) * circ;
  const lN = (nuance / total) * circ;
  const lI = (improve / total) * circ;
  const pG = sum ? Math.round((great / total) * 100) : 0;
  const pN = sum ? Math.round((nuance / total) * 100) : 0;
  const pI = sum ? Math.round((improve / total) * 100) : 0;

  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <svg viewBox="0 0 180 180" className="w-[180px] h-[180px]" aria-label="Срез оценок">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#EDF2F6" strokeWidth={stroke} />
        {sum > 0 && (
          <>
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="#059669"
              strokeWidth={stroke}
              strokeDasharray={`${lG.toFixed(2)} ${circ.toFixed(2)}`}
              strokeDashoffset="0"
              transform={`rotate(-90 ${cx} ${cy})`}
            />
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="#D97706"
              strokeWidth={stroke}
              strokeDasharray={`${lN.toFixed(2)} ${circ.toFixed(2)}`}
              strokeDashoffset={(-lG).toFixed(2)}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="#B23A48"
              strokeWidth={stroke}
              strokeDasharray={`${lI.toFixed(2)} ${circ.toFixed(2)}`}
              strokeDashoffset={(-(lG + lN)).toFixed(2)}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          </>
        )}
        <text
          x="90"
          y="88"
          textAnchor="middle"
          fill="#26313B"
          fontSize="28"
          fontWeight="800"
          className="tabular-nums"
        >
          {pG}%
        </text>
        <text x="90" y="108" textAnchor="middle" fill="#6C7D8C" fontSize="11.5" fontWeight="600">
          Всё отлично
        </text>
      </svg>

      <div className="w-full space-y-2 border-t border-line pt-3.5 text-sm">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-kiber-ink-soft">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#059669]" aria-hidden="true" />
            Всё отлично
          </span>
          <span className="font-mono text-xs font-semibold text-kiber-ink tabular-nums">
            {pG}% ({great})
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-kiber-ink-soft">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" aria-hidden="true" />
            Есть нюансы
          </span>
          <span className="font-mono text-xs font-semibold text-kiber-ink tabular-nums">
            {pN}% ({nuance})
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-kiber-ink-soft">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#B23A48]" aria-hidden="true" />
            Нужно улучшить
          </span>
          <span className="font-mono text-xs font-semibold text-kiber-ink tabular-nums">
            {pI}% ({improve})
          </span>
        </div>
      </div>
    </div>
  );
}

export function ArcGauge({
  pct,
  label,
  color,
  subtitle,
}: {
  pct: number;
  label: string;
  color: string;
  subtitle?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 52;
  const cx = 70;
  const cy = 68;
  const len = Math.PI * r;
  const dash = len - (clamped / 100) * len;

  return (
    <div className="bg-white border border-line rounded-xl p-5 flex flex-col items-center text-center gap-2">
      <svg viewBox="0 0 140 82" className="w-[144px] h-[84px]" aria-hidden="true">
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#E8EEF3"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={len.toFixed(2)}
          strokeDashoffset={dash.toFixed(2)}
          className="transition-all duration-300"
        />
        <text
          x="70"
          y="64"
          textAnchor="middle"
          fill="#26313B"
          fontSize="22"
          fontWeight="800"
          className="tabular-nums"
        >
          {clamped}%
        </text>
      </svg>
      <div className="text-sm font-semibold text-kiber-ink">{label}</div>
      {subtitle && <div className="text-xs text-kiber-muted">{subtitle}</div>}
    </div>
  );
}

export interface BarItem {
  label: string;
  value: number;
  rightText?: string;
  colorClass?: string;
}

export function HorizontalBarList({
  items,
  maxVal,
  defaultColor = 'bg-kiber-teal',
  displayMode = 'both',
}: {
  items: BarItem[];
  maxVal: number;
  defaultColor?: string;
  displayMode?: 'both' | 'pct' | 'count';
}) {
  if (!items.length || maxVal <= 0) {
    return <p className="text-sm text-kiber-muted">Данных пока нет.</p>;
  }

  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const rawPct = Math.round((item.value / maxVal) * 100);
        const barPct = item.value <= 0 ? 0 : Math.max(2, Math.min(100, rawPct));
        const right =
          item.rightText ??
          (displayMode === 'pct'
            ? `${rawPct}%`
            : displayMode === 'count'
              ? `${item.value}`
              : `${item.value} (${rawPct}%)`);
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-kiber-ink font-medium leading-snug">{item.label}</span>
              <span className="font-mono text-[13px] font-bold text-kiber-ink whitespace-nowrap shrink-0 tabular-nums">
                {right}
              </span>
            </div>
            <div className="h-3 w-full bg-[#E5EDF2] rounded-full overflow-hidden">
              {barPct > 0 && (
                <div
                  className={`h-full rounded-full transition-all duration-300 ${item.colorClass || defaultColor}`}
                  style={{ width: `${barPct}%` }}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TutorStackedList({
  stats,
  withTips,
}: {
  stats: TutorStat[];
  withTips?: boolean;
}) {
  if (!stats.some((s) => s.total > 0)) {
    return <p className="text-sm text-kiber-muted">Пока нет оценок по выбранному фильтру.</p>;
  }

  return (
    <div className="divide-y divide-line">
      {stats.map((st) => {
        const urgent = st.pImprove >= 10 || st.issuePct >= 40;
        const labelTone = urgent
          ? 'text-kiber-coral'
          : st.issuePct >= 15
            ? 'text-[#92400E]'
            : 'text-kiber-mint';
        const statusText =
          st.issueCount > 0
            ? `Внимание: ${st.issuePct}% (${st.issueCount}/${st.total})`
            : 'Всё отлично';

        return (
          <div key={st.key} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <span className="text-[15px] font-bold text-kiber-ink">{st.label}</span>
              <span className={`text-[13px] font-bold tabular-nums whitespace-nowrap ${labelTone}`}>
                {statusText}
              </span>
            </div>

            <div className="h-3 w-full rounded-full bg-[#E5EDF2] overflow-hidden flex">
              {st.pImprove > 0 && (
                <div className="bg-kiber-coral h-full" style={{ width: `${st.pImprove}%` }} />
              )}
              {st.pNuance > 0 && (
                <div className="bg-[#F4C914] h-full" style={{ width: `${st.pNuance}%` }} />
              )}
              {st.pGreat > 0 && (
                <div className="bg-kiber-mint h-full" style={{ width: `${st.pGreat}%` }} />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-kiber-ink-soft tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-kiber-coral shrink-0" aria-hidden="true" />
                <span>
                  Нужно улучшить: <strong className="text-kiber-ink">{st.pImprove}%</strong> ({st.improve})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#F4C914] shrink-0" aria-hidden="true" />
                <span>
                  Есть нюансы: <strong className="text-kiber-ink">{st.pNuance}%</strong> ({st.nuance})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-kiber-mint shrink-0" aria-hidden="true" />
                <span>
                  Всё отлично: <strong className="text-kiber-ink">{st.pGreat}%</strong> ({st.great})
                </span>
              </span>
            </div>

            {withTips && st.issueCount > 0 && (
              <p className="text-sm text-kiber-ink-soft leading-relaxed pt-0.5">
                <strong className="text-kiber-ink">Рекомендация:</strong> {st.tip}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
