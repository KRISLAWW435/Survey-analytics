import { TEAM_FIELDS, TUTOR_FIELDS } from '../constants';
import type { AgeBucket, FilterState, GroupRecord, SurveyFieldKey, SurveyRecord } from '../types';

export type RatingClass = 'great' | 'nuance' | 'improve' | null;

export interface TutorStat {
  key: SurveyFieldKey;
  label: string;
  tip: string;
  total: number;
  great: number;
  nuance: number;
  improve: number;
  pGreat: number;
  pNuance: number;
  pImprove: number;
  issueCount: number;
  issuePct: number;
}

export interface TeamStat {
  key: SurveyFieldKey;
  label: string;
  total: number;
  great: number;
  nuance: number;
  improve: number;
  value: number;
}

export interface PlanCardData {
  id: string;
  prio: 'urgent' | 'month' | 'growth';
  badge: string;
  title: string;
  why: string;
  steps: string[];
  kpi: string;
}

export interface PromptCardData {
  id: string;
  title: string;
  goal: string;
  text: string;
}

export interface CommentNote {
  id: string;
  name: string;
  age: string;
  sourceFile: string;
  text: string;
}

export interface MonthlyTrend {
  monthKey: string;
  label: string;
  total: number;
  happyPct: number;
  issuePct: number;
  teamGreatPct: number;
}

const RU_MONTHS_SHORT: Record<string, string> = {
  янв: '01',
  фев: '02',
  мар: '03',
  апр: '04',
  май: '05',
  мая: '05',
  июн: '06',
  июл: '07',
  авг: '08',
  сен: '09',
  окт: '10',
  ноя: '11',
  дек: '12',
};

const RU_MONTHS_FULL = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

export function getSurveyMonthKey(r: SurveyRecord): string {
  const raw = String(r.timestamp || '').trim();
  if (raw) {
    // YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
    const isoMatch = raw.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
    if (isoMatch) {
      const m = Number(isoMatch[2]);
      if (m >= 1 && m <= 12) return `${isoMatch[1]}-${String(m).padStart(2, '0')}`;
    }
    // DD.MM.YYYY or DD/MM/YYYY or DD-MM-YYYY
    const dmyMatch = raw.match(/(\d{1,2})[-./](\d{1,2})[-./](\d{4})/);
    if (dmyMatch) {
      const m = Number(dmyMatch[2]);
      if (m >= 1 && m <= 12) return `${dmyMatch[3]}-${String(m).padStart(2, '0')}`;
    }
    // Russian month name e.g. "12 декабря 2026"
    const ruMatch = raw.toLowerCase().match(/(янв|фев|мар|апр|май|мая|июн|июл|авг|сен|окт|ноя|дек)[а-я]*\s+(\d{4})/);
    if (ruMatch) {
      return `${ruMatch[2]}-${RU_MONTHS_SHORT[ruMatch[1]]}`;
    }
    // Excel serial date (e.g. 45900)
    if (/^\d{5}(\.\d+)?$/.test(raw)) {
      const serial = Number(raw);
      if (serial > 30000 && serial < 70000) {
        const dt = new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
        if (!Number.isNaN(dt.getTime())) {
          return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
        }
      }
    }
  }
  const uploaded = String(r.uploadedAt || '').slice(0, 7);
  return /^\d{4}-\d{2}$/.test(uploaded) ? uploaded : '';
}

export function formatMonthLabel(monthKey: string): string {
  const m = monthKey.match(/^(\d{4})-(\d{2})$/);
  if (!m) return monthKey;
  const idx = Number(m[2]) - 1;
  return `${RU_MONTHS_FULL[idx] || m[2]} ${m[1]}`;
}

export function getAvailableMonths(surveys: SurveyRecord[]): Array<{ key: string; label: string; count: number }> {
  const counts = new Map<string, number>();
  surveys.forEach((s) => {
    const mk = getSurveyMonthKey(s);
    if (mk) counts.set(mk, (counts.get(mk) || 0) + 1);
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, count]) => ({ key, label: formatMonthLabel(key), count }));
}

export function isEmptyVal(v: unknown): boolean {
  const s = String(v ?? '').trim();
  return !s || s === '—' || s === '-' || s.toLowerCase() === 'нет';
}

export function isStrictEmpty(v: unknown): boolean {
  const s = String(v ?? '').trim();
  return !s || s === '—' || s === '–' || s === '-' || s === '−';
}

export function isPlaceholderIdentity(v: unknown): boolean {
  const s = String(v ?? '').trim().toLowerCase();
  if (!s) return true;
  if (/^[—–−\-_.]+$/.test(s)) return true;
  return /^(анонимно|аноним|не указано|не указан|не указана|без имени|нет|none|n\/a|null|-)$/.test(s);
}

export function isNamedSurvey(r: SurveyRecord): boolean {
  return (
    !isPlaceholderIdentity(r.child_name) ||
    !isPlaceholderIdentity(r.parent_name) ||
    !isPlaceholderIdentity(r.parent_contact)
  );
}

export function getSurveyDisplayName(r: SurveyRecord): string {
  if (!isPlaceholderIdentity(r.child_name)) return r.child_name.trim();
  if (!isPlaceholderIdentity(r.parent_name)) return r.parent_name.trim();
  if (!isPlaceholderIdentity(r.parent_contact)) return r.parent_contact.trim();
  return '';
}

export function classifyRating(raw: string): RatingClass {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || s === '—' || s === '-') return null;
  if (s.includes('отлично')) return 'great';
  if (s.includes('нюанс')) return 'nuance';
  if (s.includes('улучшить')) return 'improve';
  return null;
}

export function inAgeBucket(raw: string, bucket: AgeBucket): boolean {
  if (bucket === 'ALL') return true;
  const num = Number(String(raw || '').replace(',', '.').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return false;
  if (bucket === '6-8') return num >= 6 && num <= 8;
  if (bucket === '9-11') return num >= 9 && num <= 11;
  if (bucket === '12-14') return num >= 12 && num <= 14;
  if (bucket === '15+') return num >= 15;
  return true;
}

export function filterSurveys(surveys: SurveyRecord[], filters: FilterState): SurveyRecord[] {
  return surveys.filter((r) => {
    if (filters.location !== 'ALL' && r.location !== filters.location) return false;
    if (filters.groupId === 'UNASSIGNED' && r.groupId !== null) return false;
    if (filters.groupId !== 'ALL' && filters.groupId !== 'UNASSIGNED' && r.groupId !== filters.groupId) {
      return false;
    }
    if (!inAgeBucket(r.child_age, filters.age)) return false;
    if (filters.month && filters.month !== 'ALL' && getSurveyMonthKey(r) !== filters.month) {
      return false;
    }
    const named = isNamedSurvey(r);
    if (filters.privacy === 'ANON' && named) return false;
    if (filters.privacy === 'NAMED' && !named) return false;
    return true;
  });
}

export function isUrgentSurvey(r: SurveyRecord): boolean {
  const resists = /уговаривать|не хочет/i.test(r.attitude || '');
  const badTutor = TUTOR_FIELDS.some((f) => classifyRating(r[f.key]) === 'improve');
  return resists || badTutor;
}

export function hasRiskSurvey(r: SurveyRecord): boolean {
  const resists = /уговаривать|не хочет/i.test(r.attitude || '');
  const issueTutor = TUTOR_FIELDS.some((f) => {
    const c = classifyRating(r[f.key]);
    return c === 'nuance' || c === 'improve';
  });
  const b = (r.barriers || '').trim();
  const hasB = !isStrictEmpty(b) && !/^всё отлично, ничего не мешает$/i.test(b) && !/^все отлично, ничего не мешает$/i.test(b);
  return resists || issueTutor || hasB;
}

export function countBy(rows: SurveyRecord[], key: SurveyFieldKey): Array<[string, number]> {
  const map = new Map<string, number>();
  rows.forEach((r) => {
    const v = String(r[key] || '').trim();
    if (isStrictEmpty(v)) return;
    map.set(v, (map.get(v) || 0) + 1);
  });
  return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
}

export function countMulti(rows: SurveyRecord[], key: SurveyFieldKey): Array<[string, number]> {
  const map = new Map<string, number>();
  rows.forEach((r) => {
    String(r[key] || '')
      .split(';')
      .map((x) => x.trim())
      .filter((x) => !isStrictEmpty(x))
      .forEach((val) => {
        map.set(val, (map.get(val) || 0) + 1);
      });
  });
  return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
}

export function computeAnalytics(
  rows: SurveyRecord[],
  scopeLabel: string,
  ageLabel: string,
  _groups?: GroupRecord[]
) {
  const n = rows.length;
  const anonCount = rows.filter((r) => !isNamedSurvey(r)).length;
  const namedCount = n - anonCount;
  const happyCount = rows.filter((r) => /удовольствием|охотно/i.test(r.attitude || '')).length;
  const resistCount = rows.filter((r) => /уговаривать|не хочет/i.test(r.attitude || '')).length;
  const extraYesCount = rows.filter((r) => /^(да|скорее да)(?:[\s,.!;:—–-]|$)/i.test((r.extra_classes || '').trim())).length;

  const riskRows = rows.filter(hasRiskSurvey).sort((a, b) => Number(isUrgentSurvey(b)) - Number(isUrgentSurvey(a)));
  const urgentRows = riskRows.filter(isUrgentSurvey);
  const unresolvedRiskRows = riskRows.filter((r) => r.resolutionStatus !== 'resolved');
  const unresolvedUrgentRows = urgentRows.filter((r) => r.resolutionStatus !== 'resolved');
  const resolvedRiskCount = riskRows.length - unresolvedRiskRows.length;
  const contactRows = rows.filter((r) => !isPlaceholderIdentity(r.parent_contact) || !isPlaceholderIdentity(r.parent_name));

  // Monthly trends
  const byMonth = new Map<string, SurveyRecord[]>();
  rows.forEach((r) => {
    const mk = getSurveyMonthKey(r);
    if (!mk) return;
    const arr = byMonth.get(mk) || [];
    arr.push(r);
    byMonth.set(mk, arr);
  });
  const monthlyTrends: MonthlyTrend[] = Array.from(byMonth.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([monthKey, mRows]) => {
      const mTotal = mRows.length;
      const mHappy = mRows.filter((r) => /удовольствием|охотно/i.test(r.attitude || '')).length;
      const mIssues = mRows.filter((r) =>
        TUTOR_FIELDS.some((f) => {
          const c = classifyRating(r[f.key]);
          return c === 'nuance' || c === 'improve';
        })
      ).length;
      let tSum = 0;
      let tGreat = 0;
      TEAM_FIELDS.forEach((f) => {
        mRows.forEach((r) => {
          const c = classifyRating(r[f.key]);
          if (c) {
            tSum++;
            if (c === 'great') tGreat++;
          }
        });
      });
      return {
        monthKey,
        label: formatMonthLabel(monthKey),
        total: mTotal,
        happyPct: mTotal ? Math.round((mHappy / mTotal) * 100) : 0,
        issuePct: mTotal ? Math.round((mIssues / mTotal) * 100) : 0,
        teamGreatPct: tSum ? Math.round((tGreat / tSum) * 100) : 0,
      };
    });

  const happyPct = n ? Math.round((happyCount / n) * 100) : 0;
  const resistPct = n ? Math.round((resistCount / n) * 100) : 0;
  const extraYesPct = n ? Math.round((extraYesCount / n) * 100) : 0;

  let sumG = 0;
  let sumN = 0;
  let sumI = 0;

  const tutorStats: TutorStat[] = TUTOR_FIELDS.map((f) => {
    let great = 0;
    let nuance = 0;
    let improve = 0;
    rows.forEach((r) => {
      const c = classifyRating(r[f.key]);
      if (c === 'great') {
        great++;
        sumG++;
      } else if (c === 'nuance') {
        nuance++;
        sumN++;
      } else if (c === 'improve') {
        improve++;
        sumI++;
      }
    });
    const total = great + nuance + improve;
    const pGreat = total ? Math.round((great / total) * 100) : 0;
    const pImprove = total ? Math.round((improve / total) * 100) : 0;
    const pNuance = total ? Math.max(0, 100 - pGreat - pImprove) : 0;
    const issueCount = nuance + improve;
    const issuePct = total ? Math.round((issueCount / total) * 100) : 0;
    return { ...f, total, great, nuance, improve, pGreat, pNuance, pImprove, issueCount, issuePct };
  }).sort((a, b) => b.pImprove - a.pImprove || b.issuePct - a.issuePct);

  const teamStats: TeamStat[] = TEAM_FIELDS.map((f) => {
    let great = 0;
    let nuance = 0;
    let improve = 0;
    rows.forEach((r) => {
      const c = classifyRating(r[f.key]);
      if (c === 'great') great++;
      else if (c === 'nuance') nuance++;
      else if (c === 'improve') improve++;
    });
    const total = great + nuance + improve;
    const value = total ? Math.round((great / total) * 100) : 0;
    return { ...f, total, great, nuance, improve, value };
  });

  const validTeam = teamStats.filter((t) => t.total > 0);
  const teamGreatPct = validTeam.length
    ? Math.round(validTeam.reduce((acc, t) => acc + t.value, 0) / validTeam.length)
    : 0;

  const interests = countMulti(rows, 'interests');
  const barriers = countMulti(rows, 'barriers');
  const goals = countMulti(rows, 'goals');
  const fbContent = countMulti(rows, 'fb_content');
  const fbFormat = countBy(rows, 'fb_format');
  const extraDist = countBy(rows, 'extra_classes');
  const attitudeDist = countBy(rows, 'attitude');
  const channelDist = countBy(rows, 'channel');

  const topInterest = interests[0];
  const secondInterest = interests[1];
  const topBarrier = barriers.find(([k]) => !/всё отлично|все отлично|ничего не мешает/i.test(k));
  const topGoal = goals[0];
  const topFbContent = fbContent[0];
  const topFbFormat = fbFormat[0];
  const topChannel = channelDist[0];

  const strengths: string[] = [];
  if (n > 0 && happyPct >= 70) {
    strengths.push(`Высокая вовлечённость детей: ${happyPct}% идут охотно или с удовольствием.`);
  }
  tutorStats
    .filter((st) => st.total > 0 && st.pGreat >= 70)
    .forEach((st) => strengths.push(`${st.label}: ${st.pGreat}% «Всё отлично».`));
  teamStats
    .filter((t) => t.total > 0 && t.value >= 80)
    .forEach((t) => strengths.push(`${t.label}: ${t.value}% «Всё отлично».`));

  const notes: CommentNote[] = [];
  rows.forEach((r) => {
    const items: string[] = [];
    if (!isStrictEmpty(r.comment)) items.push(r.comment.trim());
    const customKeys: SurveyFieldKey[] = [
      'attitude',
      'interests',
      'barriers',
      'goals',
      'fb_content',
      'fb_format',
      'extra_classes',
      'channel',
    ];
    customKeys.forEach((k) => {
      const v = String(r[k] || '');
      if (/свой вариант:/i.test(v)) {
        v.split(';').forEach((pt) => {
          if (/^свой вариант:/i.test(pt.trim())) items.push(pt.trim());
        });
      }
    });
    if (items.length) {
      notes.push({
        id: r.id,
        name: getSurveyDisplayName(r),
        age: r.child_age,
        sourceFile: r.sourceFile,
        text: items.join(' · '),
      });
    }
  });

  const worst = tutorStats[0];
  const status: { label: string; tone: 'red' | 'amber' | 'mint' } =
    resistPct >= 20 || (worst && worst.pImprove >= 15)
      ? { label: 'Риск оттока', tone: 'red' }
      : urgentRows.length > 0 || (n > 0 && happyPct < 75)
        ? { label: 'Нужны улучшения', tone: 'amber' }
        : { label: 'Стабильно', tone: 'mint' };

  // Adaptive action plans
  const plans: PlanCardData[] = [];
  if (n > 0) {
    if (riskRows.length || contactRows.length) {
      plans.push({
        id: 'risk',
        prio: 'urgent',
        badge: 'Срочно',
        title: `Разобрать срочные сигналы (${urgentRows.length}) и личные запросы (${contactRows.length})`,
        why: 'Точечная реакция в первые 1–3 дня помогает сохранить учеников до ухода.',
        steps: [
          `Написать родителям с оставленным контактом (${contactRows.length} чел.) через ${topChannel ? topChannel[0] : 'мессенджер'}.`,
          `Сгруппировать анонимные замечания (${riskRows.filter((r) => !isNamedSurvey(r)).length} шт.) по возрасту и барьеру.`,
          'Согласовать с тьютором 1 конкретную правку на ближайшее занятие.',
        ],
        kpi: 'Ориентир: 100% личных запросов закрыты за 3 дня.',
      });
    }

    const infoSt = tutorStats.find((s) => s.key === 'tutor_info');
    plans.push({
      id: 'fb',
      prio: infoSt && infoSt.issuePct >= 40 ? 'urgent' : 'month',
      badge: infoSt && infoSt.issuePct >= 40 ? 'Срочно' : 'В этом месяце',
      title: 'Запустить единый отчёт о прогрессе',
      why: infoSt
        ? `${infoSt.issuePct}% отметили нюансы по информированию родителей.`
        : 'Родители хотят видеть реальный результат обучения.',
      steps: [
        `Закрепить формат: «${topFbFormat ? topFbFormat[0] : 'раз в месяц с фото проекта'}».`,
        `Включать главное: «${topFbContent ? topFbContent[0] : 'тема и готовый результат'}».`,
        `Отправлять в канал ${topChannel ? topChannel[0] : 'Telegram / WhatsApp'} по фиксированному графику.`,
      ],
      kpi: 'Ориентир: снизить долю замечаний по информированию вдвое.',
    });

    if (topBarrier) {
      plans.push({
        id: 'pace',
        prio: 'month',
        badge: 'В этом месяце',
        title: `Снять барьер: «${topBarrier[0]}»`,
        why: 'Если темп или формат не подходит, ребёнок теряет мотивацию быстрее всего.',
        steps: [
          'Добавить к уроку базовый путь и задачу со звёздочкой для сильных учеников.',
          `Встроить темы-лидеры: ${[topInterest?.[0], secondInterest?.[0]].filter(Boolean).join(', ') || 'проектные задания'}.`,
          'Провести короткую встречу с тьюторами по обезличенным выводам.',
        ],
        kpi: 'Ориентир: рост интереса детей до 85%+.',
      });
    }

    plans.push({
      id: 'growth',
      prio: 'growth',
      badge: 'Точка роста',
      title:
        extraYesPct >= 25
          ? `Пилот 2 раза в неделю (потенциал: ${extraYesCount} чел.)`
          : 'Усилить видимость результата',
      why:
        extraYesPct >= 25
          ? `${extraYesPct}% родителей готовы рассмотреть второй урок (+30%).`
          : `Главная цель родителей: «${topGoal ? topGoal[0] : 'польза и навыки'}».`,
      steps: [
        `Связать предложение с интересом детей «${topInterest ? topInterest[0] : 'проекты'}» и целью родителей.`,
        'Провести короткий демо-показ готовых работ в конце модуля.',
        'Сравнить повторный опрос через 1–2 месяца.',
      ],
      kpi: 'Ориентир: рост удержания и выручки без дополнительных затрат на рекламу.',
    });
  }

  // Anonymized AI prompts
  const tLines = tutorStats
    .map(
      (st) =>
        `- ${st.label}: Нужно улучшить ${st.pImprove}% (${st.improve}), Есть нюансы ${st.pNuance}% (${st.nuance}), Всё отлично ${st.pGreat}% (${st.great})`
    )
    .join('\n');
  const tmLines = teamStats
    .map((t) => `- ${t.label}: ${t.total ? `${t.value}% Всё отлично` : 'нет данных'}`)
    .join('\n');
  const anonQuotes =
    notes.map((it) => `- [${it.age || '?'} лет]: ${it.text}`).join('\n') || 'Нет комментариев.';

  const base = `Срез: ${scopeLabel}, возраст: ${ageLabel}, анкет: ${n} (${namedCount} не анонимно, ${anonCount} анонимно).
Интерес детей (охотно/с удовольствием): ${happyPct}%, приходится уговаривать: ${resistPct}%.
Спрос на 2 занятия в неделю (+30%): ${extraYesPct}%.

Работа тьютора:
${tLines}

Команда и организация:
${tmLines}

Топ интересов: ${interests.slice(0, 4).map(([k, v]) => `${k} (${v})`).join(', ') || 'нет'}
Барьеры: ${barriers.slice(0, 4).map(([k, v]) => `${k} (${v})`).join(', ') || 'нет'}
Цели родителей: ${goals.slice(0, 3).map(([k, v]) => `${k} (${v})`).join(', ') || 'нет'}
Формат обратной связи: ${fbFormat.slice(0, 2).map(([k, v]) => `${k} (${v})`).join(', ') || 'нет'}

Обезличенные комментарии:
${anonQuotes}`;

  const prompts: PromptCardData[] = [
    {
      id: 'mgr',
      title: '1. Отчёт для управляющей',
      goal: 'Короткая рабочая сводка: цифры, главные риски и план на 30 дней.',
      text: `Ты — бизнес-аналитик детской IT-школы KIBERone. Составь короткий, понятный отчёт для управляющей школы на основе обезличенного опроса родителей.\n\n${base}\n\nСтруктура:\n1. Главные показатели (2–3 строки).\n2. 3 главных риска и их вероятные причины.\n3. 3 сильные стороны.\n4. План действий на 30 дней с измеримым результатом.`,
    },
    {
      id: 'fb',
      title: '2. Шаблон отчёта родителям о прогрессе',
      goal: 'Короткое сообщение для мессенджера, закрывающее главный запрос родителей.',
      text: `Ты — методист KIBERone. Напиши 2 шаблона ежемесячной обратной связи родителям (${topChannel ? topChannel[0] : 'Telegram/WhatsApp'}): стандартный и для случая, когда ребёнку пока сложно.\n\nЗапрос: ${fbContent.slice(0, 3).map(([k]) => k).join('; ') || 'тема и готовый результат'}.\nФормат: ${topFbFormat ? topFbFormat[0] : 'раз в месяц с фото/видео'}.\nДо 700 знаков, поля [Имя ребёнка], [Тема], [Результат], [Следующий шаг].`,
    },
    {
      id: 'upsell',
      title: '3. Оффер на 2 занятия в неделю (+30%)',
      goal: 'Мягкое предложение второго урока через реальные интересы детей.',
      text: `Ты — маркетолог детской IT-школы KIBERone. Напиши приглашение в пилотную группу 2 раза в неделю (+30%) для заинтересованных родителей (${extraYesPct}%).\n\nЛокация/группа: ${scopeLabel}.\nИнтересы детей: ${interests.slice(0, 3).map(([k]) => k).join(', ') || 'игры и ИИ'}.\nЦели родителей: ${goals.slice(0, 2).map(([k]) => k).join(', ') || 'портфолио и навыки'}.\n\nДай: сообщение до 800 знаков и 3 спокойных ответа на возражения «дорого» / «нет времени».`,
    },
    {
      id: 'tutors',
      title: '4. Сценарий планёрки с тьюторами',
      goal: 'Конструктивный разбор слабых мест без обвинений и переход к простым правилам.',
      text: `Ты — руководитель KIBERone. Подготовь сценарий 25-минутной встречи с тьюторами по обезличенным итогам опроса.\n\n${base}\n\nДай:\n1. За что поблагодарить команду.\n2. Какие 2 проблемные точки разобрать и какие вопросы задать.\n3. 3 простых правила на ближайший месяц.`,
    },
    {
      id: 'chat',
      title: '5. Пост в родительский чат по итогам опроса',
      goal: 'Показать родителям, что их услышали — укрепляет доверие и вовлечённость.',
      text: `Ты — администратор детской IT-школы KIBERone. Напиши тёплое сообщение в родительский чат по итогам опроса (до 700 знаков).\n\nСрез: ${scopeLabel}. Ответили: ${n} семей.\nПопулярные темы детей: ${interests.slice(0, 3).map(([k]) => k).join(', ') || 'игры и проекты'}.\nГлавный запрос родителей: ${fbContent.slice(0, 2).map(([k]) => k).join('; ') || 'видеть готовые работы'}.\n\nСтруктура: спасибо → что услышали → 2 улучшения с этого месяца.`,
    },
    {
      id: 'ideas',
      title: '6. Идеи мини-проектов под интересы детей',
      goal: '5 практических заданий для 2-часового урока с учётом возраста и барьеров.',
      text: `Ты — методист детской IT-школы KIBERone. Предложи 5 мини-проектов для 2-часового урока, чтобы ребёнок уходил с готовым результатом и мог сам его объяснить.\n\nВозраст: ${ageLabel}.\nИнтересы: ${interests.slice(0, 4).map(([k]) => k).join(', ') || 'игры, ИИ, дизайн'}.\nБарьеры: ${barriers.slice(0, 3).map(([k]) => k).join(', ') || 'разный темп'}.\n\nДля каждого: название, что сделает за урок, задание со звёздочкой и вопрос на понимание.`,
    },
  ];

  return {
    n,
    anonCount,
    namedCount,
    happyCount,
    resistCount,
    extraYesCount,
    happyPct,
    resistPct,
    extraYesPct,
    sumG,
    sumN,
    sumI,
    tutorStats,
    teamStats,
    teamGreatPct,
    riskRows,
    urgentRows,
    unresolvedRiskRows,
    unresolvedUrgentRows,
    resolvedRiskCount,
    monthlyTrends,
    contactRows,
    interests,
    barriers,
    goals,
    fbContent,
    fbFormat,
    extraDist,
    attitudeDist,
    channelDist,
    strengths,
    notes,
    status,
    worst,
    topInterest,
    plans,
    prompts,
  };
}
