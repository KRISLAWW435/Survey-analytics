import type { PlanCardData } from '../lib/analytics';

export function PlanView({
  plans,
  checks,
  scopeLabel,
  onToggleStep,
}: {
  plans: PlanCardData[];
  checks: Record<string, boolean>;
  scopeLabel: string;
  onToggleStep: (stepKey: string, checked: boolean) => void;
}) {
  let total = 0;
  let done = 0;
  plans.forEach((p) => {
    p.steps.forEach((_, idx) => {
      total++;
      if (checks[`${p.id}_${idx}`]) done++;
    });
  });

  const prioTextClass = (prio: PlanCardData['prio']) => {
    if (prio === 'urgent') return 'text-kiber-coral';
    if (prio === 'month') return 'text-[#B45309]';
    return 'text-kiber-teal-dark';
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-line rounded-xl px-6 py-4 flex items-baseline justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-[15px] font-bold text-kiber-ink">Пошаговый план действий</h2>
          <p className="text-xs text-kiber-muted mt-0.5">
            Прогресс сохраняется в браузере для среза: {scopeLabel}
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-kiber-ink tabular-nums">
          Выполнено {done} из {total}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {plans.map((p) => (
          <article
            key={p.id}
            className="bg-white border border-line rounded-xl p-6 flex flex-col gap-4"
          >
            <div className="space-y-1.5">
              <div className={`text-xs font-bold ${prioTextClass(p.prio)}`}>{p.badge}</div>
              <h3 className="text-[15px] font-bold text-kiber-ink leading-snug">{p.title}</h3>
              <p className="text-[13px] text-kiber-ink-soft leading-relaxed">{p.why}</p>
            </div>

            <ul className="space-y-2.5 flex-1">
              {p.steps.map((step, idx) => {
                const key = `${p.id}_${idx}`;
                const checked = !!checks[key];
                return (
                  <li key={key}>
                    <label className="flex items-start gap-2.5 text-[13px] leading-snug cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => onToggleStep(key, e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[#04868c] cursor-pointer shrink-0 rounded"
                      />
                      <span
                        className={
                          checked
                            ? 'line-through text-kiber-muted'
                            : 'text-kiber-ink group-hover:text-kiber-teal-dark transition-colors'
                        }
                      >
                        {idx + 1}. {step}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <div className="pt-3 border-t border-line text-xs font-semibold text-kiber-teal-dark">
              {p.kpi}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
