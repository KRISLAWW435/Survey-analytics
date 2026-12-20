import { LOCATIONS } from '../constants';
import { computeAnalytics } from '../lib/analytics';
import type { GroupRecord, SurveyRecord } from '../types';
import { ArcGauge, HorizontalBarList } from './Charts';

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

  const locationBars = LOCATIONS.map((loc) => {
    const rows = allSurveys.filter((s) => s.location === loc.id);
    const data = computeAnalytics(rows, loc.name, 'все возрасты', groups);
    return {
      label: `${loc.name} (${data.n} анкет)`,
      value: data.happyPct,
      rightText: data.n ? `${data.happyPct}% интерес` : 'нет анкет',
      colorClass: loc.id === 'mongora' ? 'bg-kiber-teal' : 'bg-kiber-slate',
    };
  });

  return (
    <div className="space-y-6">
      {/* Top 3 Arc Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ArcGauge
          pct={analytics.happyPct}
          label="Высокий интерес детей"
          color="#059669"
          subtitle="охотно или с удовольствием"
        />
        <ArcGauge
          pct={analytics.teamGreatPct}
          label="«Всё отлично» по команде"
          color="#06B8BE"
          subtitle="среднее по 3 критериям"
        />
        <ArcGauge
          pct={analytics.extraYesPct}
          label="Спрос 2 раза/нед. (+30%)"
          color="#D97706"
          subtitle="да / скорее да"
        />
      </div>

      {/* Location comparison bar */}
      <div className="bg-white border border-line rounded-xl p-6">
        <h2 className="text-[15px] font-bold text-kiber-ink mb-1">
          Сравнение интереса детей: Монгора и Победа
        </h2>
        <p className="text-xs text-kiber-muted mb-4">
          Показывает долю детей, которые идут на занятия охотно или с удовольствием (по всей базе)
        </p>
        <HorizontalBarList items={locationBars} maxVal={100} />
      </div>

      {/* Main distribution grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-[15px] font-bold text-kiber-ink">Что больше всего нравится детям</h2>
          <HorizontalBarList
            items={analytics.interests.map(([label, value]) => ({ label, value }))}
            maxVal={n}
            defaultColor="bg-kiber-teal"
          />
        </div>

        <div className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-[15px] font-bold text-kiber-ink">Что снижает интерес / мешает</h2>
          <HorizontalBarList
            items={analytics.barriers.map(([label, value]) => ({
              label,
              value,
              colorClass: /всё отлично|все отлично/i.test(label) ? 'bg-kiber-mint' : 'bg-kiber-coral',
            }))}
            maxVal={n}
          />
        </div>

        <div className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-[15px] font-bold text-kiber-ink">Чего родители ждут от школы</h2>
          <HorizontalBarList
            items={analytics.goals.map(([label, value]) => ({ label, value }))}
            maxVal={n}
            defaultColor="bg-kiber-slate"
          />
        </div>

        <div className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-[15px] font-bold text-kiber-ink">
            Какая информация о прогрессе важна
          </h2>
          <HorizontalBarList
            items={analytics.fbContent.map(([label, value]) => ({ label, value }))}
            maxVal={n}
            defaultColor="bg-kiber-mint"
          />
        </div>

        <div className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-[15px] font-bold text-kiber-ink">Формат и частота обратной связи</h2>
          <HorizontalBarList
            items={analytics.fbFormat.map(([label, value]) => ({ label, value }))}
            maxVal={n}
            defaultColor="bg-kiber-teal"
          />
        </div>

        <div className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-[15px] font-bold text-kiber-ink">Спрос на 2 занятия в неделю (+30%)</h2>
          <HorizontalBarList
            items={analytics.extraDist.map(([label, value]) => ({
              label,
              value,
              colorClass: /^да|^скорее да/i.test(label) ? 'bg-kiber-mint' : 'bg-[#D97706]',
            }))}
            maxVal={n}
          />
        </div>

        <div className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-[15px] font-bold text-kiber-ink">Оценка команды и организации</h2>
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

        <div className="bg-white border border-line rounded-xl p-6 space-y-5">
          <div className="space-y-4">
            <h2 className="text-[15px] font-bold text-kiber-ink">Отношение детей к занятиям</h2>
            <HorizontalBarList
              items={analytics.attitudeDist.map(([label, value]) => ({
                label,
                value,
                colorClass: /удовольствием|охотно/i.test(label)
                  ? 'bg-kiber-mint'
                  : /уговаривать|не хочет/i.test(label)
                    ? 'bg-kiber-coral'
                    : 'bg-[#D97706]',
              }))}
              maxVal={n}
            />
          </div>

          <div className="pt-4 border-t border-line space-y-3">
            <h3 className="text-xs font-bold text-kiber-muted">Удобный канал связи</h3>
            <HorizontalBarList
              items={analytics.channelDist.map(([label, value]) => ({ label, value }))}
              maxVal={n}
              defaultColor="bg-kiber-slate"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
