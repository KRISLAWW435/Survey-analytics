import { LOCATIONS } from '../constants';
import {
  computeAnalytics,
  getSurveyDisplayName,
  isNamedSurvey,
  isPlaceholderIdentity,
  isStrictEmpty,
  isUrgentSurvey,
} from './analytics';
import type { GroupRecord, LocationId, SurveyRecord } from '../types';

export interface AdminReportKpi {
  label: string;
  value: string;
  detail?: string;
  tone?: 'default' | 'good' | 'warn' | 'risk' | 'teal';
}

export interface AdminReportLocationItem {
  id: LocationId;
  name: string;
  count: number;
  happyPct?: number;
  teamGreatPct?: number;
  tutorGreatPct?: number;
  extraYesPct?: number;
  openRiskCount: number;
}

export interface AdminReportRiskItem {
  id: string;
  name: string;
  urgent: boolean;
  statusLabel: string;
  contact?: string;
  attitude?: string;
  note?: string;
}

export interface AdminReportSection {
  id: string;
  title: string;
  advice: string;
  kind:
    | 'kpis'
    | 'locations'
    | 'tutors'
    | 'team'
    | 'risks'
    | 'insights'
    | 'growth'
    | 'feedback'
    | 'comments'
    | 'trends';
  kpis?: AdminReportKpi[];
  locations?: AdminReportLocationItem[];
  tutors?: Array<{
    key: string;
    label: string;
    total: number;
    pGreat: number;
    pNuance: number;
    pImprove: number;
    great: number;
    nuance: number;
    improve: number;
  }>;
  team?: Array<{
    key: string;
    label: string;
    total: number;
    value: number;
    great: number;
    nuance: number;
    improve: number;
  }>;
  risks?: AdminReportRiskItem[];
  insights?: {
    interests: Array<{ label: string; value: number }>;
    barriers: Array<{ label: string; value: number }>;
    goals: Array<{ label: string; value: number }>;
  };
  growth?: {
    yes: number;
    maybe: number;
    no: number;
    total: number;
    pYes: number;
    pMaybe: number;
    pNo: number;
  };
  feedback?: {
    content: Array<{ label: string; value: number }>;
    format: Array<{ label: string; value: number }>;
    channel: Array<{ label: string; value: number }>;
  };
  comments?: Array<{
    id: string;
    name: string;
    text: string;
  }>;
  trends?: Array<{
    monthKey: string;
    label: string;
    total: number;
    happyPct: number;
    teamGreatPct: number;
    issuePct: number;
  }>;
  trendCols?: {
    attitude: boolean;
    team: boolean;
    tutor: boolean;
  };
}

export interface AdminReportData {
  scopeLabel: string;
  periodLabel: string;
  ageLabel: string;
  generatedAt: string;
  surveysCount: number;
  sections: AdminReportSection[];
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function buildAdminReport(
  surveys: SurveyRecord[],
  groups: GroupRecord[],
  scope: 'ALL' | LocationId,
  periodLabel: string,
  ageLabel: string
): AdminReportData {
  const scopeLabel =
    scope === 'ALL'
      ? 'Обе локации (Монгора и Победа)'
      : LOCATIONS.find((l) => l.id === scope)?.name || scope;

  const generatedAt = new Date().toLocaleDateString('ru-RU');
  const subset = scope === 'ALL' ? surveys : surveys.filter((s) => s.location === scope);
  const analytics = computeAnalytics(subset, scopeLabel, ageLabel, groups);
  const sections: AdminReportSection[] = [];

  if (subset.length === 0) {
    return {
      scopeLabel,
      periodLabel,
      ageLabel,
      generatedAt,
      surveysCount: 0,
      sections,
    };
  }

  // Real answer checks so we NEVER render empty / zero-answer metrics
  const hasAttitude = analytics.attitudeDist.length > 0;
  const answeredTutor = analytics.tutorStats.filter((st) => st.total > 0);
  const answeredTeam = analytics.teamStats.filter((st) => st.total > 0);
  const hasExtra = analytics.extraDist.length > 0;
  const openRisks = analytics.unresolvedRiskRows;
  const openUrgent = analytics.unresolvedUrgentRows;

  // 1. Key KPIs (only metrics that actually have filled answers)
  const kpis: AdminReportKpi[] = [
    {
      label: 'Анкет в отчёте',
      value: `${analytics.n}`,
      detail:
        analytics.namedCount > 0 && analytics.anonCount > 0
          ? `${analytics.namedCount} с именем · ${analytics.anonCount} анон.`
          : analytics.namedCount > 0
            ? 'все с указанным именем'
            : 'анонимные анкеты',
      tone: 'default',
    },
  ];

  if (hasAttitude) {
    kpis.push({
      label: 'Интерес детей',
      value: `${analytics.happyPct}%`,
      detail: `${analytics.happyCount} из ${analytics.n} ходят охотно`,
      tone: analytics.happyPct >= 75 ? 'good' : analytics.happyPct >= 55 ? 'warn' : 'risk',
    });
  }

  if (answeredTeam.length > 0) {
    kpis.push({
      label: 'Команда: отлично',
      value: `${analytics.teamGreatPct}%`,
      detail: `по ${answeredTeam.length} критериям`,
      tone: analytics.teamGreatPct >= 80 ? 'teal' : analytics.teamGreatPct >= 60 ? 'warn' : 'risk',
    });
  }

  if (analytics.riskRows.length > 0) {
    kpis.push({
      label: 'Открытые риски',
      value: `${openRisks.length}`,
      detail:
        analytics.resolvedRiskCount > 0
          ? `срочных: ${openUrgent.length} · решено: ${analytics.resolvedRiskCount}`
          : `срочных: ${openUrgent.length}`,
      tone: openUrgent.length > 0 ? 'risk' : openRisks.length > 0 ? 'warn' : 'good',
    });
  }

  if (hasExtra) {
    kpis.push({
      label: '2 урока/нед. (+30%)',
      value: `${analytics.extraYesPct}%`,
      detail: `${analytics.extraYesCount} готовы на 2-й урок`,
      tone: analytics.extraYesPct >= 35 ? 'good' : 'default',
    });
  }

  let kpiAdvice =
    'Продолжайте собирать анкеты регулярно (раз в месяц), чтобы видеть динамику и быстро замечать изменения настроения в группах.';
  if (openUrgent.length > 0) {
    kpiAdvice = `В первую очередь отработайте ${openUrgent.length} срочных сигналов риска — свяжитесь с семьями в течение 24–48 часов и зафиксируйте итог в заметках.`;
  } else if (hasAttitude && analytics.happyPct < 65) {
    kpiAdvice = `Интерес детей ниже комфортного уровня (${analytics.happyPct}%). Разберите с тьюторами формат уроков и проведите короткий опрос у детей, что им хочется изменить.`;
  } else if (hasExtra && analytics.extraYesPct >= 30) {
    kpiAdvice = `Хорошая база для роста: вовлечённость стабильна, а ${analytics.extraYesPct}% семей готовы рассмотреть второй урок в неделю (+30%) — пора запускать пилотную группу.`;
  } else if (hasAttitude && analytics.happyPct >= 80) {
    kpiAdvice =
      'Высокая вовлечённость учеников — закрепите текущий стандарт занятий и попросите довольных родителей оставить короткий отзыв о школе.';
  }

  sections.push({
    id: 'kpis',
    title: 'Главные показатели',
    advice: kpiAdvice,
    kind: 'kpis',
    kpis,
  });

  // 2. Branch comparison (only when scope === ALL and both branches have surveys)
  if (scope === 'ALL') {
    const locItems: AdminReportLocationItem[] = [];
    for (const loc of LOCATIONS) {
      const rows = subset.filter((s) => s.location === loc.id);
      if (!rows.length) continue;
      const d = computeAnalytics(rows, loc.name, ageLabel, groups);
      const rSum = d.sumG + d.sumN + d.sumI;
      locItems.push({
        id: loc.id,
        name: loc.name,
        count: d.n,
        happyPct: d.attitudeDist.length > 0 ? d.happyPct : undefined,
        teamGreatPct: d.teamStats.some((t) => t.total > 0) ? d.teamGreatPct : undefined,
        tutorGreatPct: rSum > 0 ? pct(d.sumG, rSum) : undefined,
        extraYesPct: d.extraDist.length > 0 ? d.extraYesPct : undefined,
        openRiskCount: d.unresolvedRiskRows.length,
      });
    }

    if (locItems.length >= 2) {
      const [a, b] = locItems;
      let locAdvice =
        'Сравнивайте показатели двух филиалов ежемесячно, чтобы переносить удачные практики из более сильной локации.';
      if (a.happyPct !== undefined && b.happyPct !== undefined && a.happyPct !== b.happyPct) {
        const leader = a.happyPct > b.happyPct ? a : b;
        const lagging = a.happyPct > b.happyPct ? b : a;
        locAdvice = `По интересу детей лидирует «${leader.name}» (${leader.happyPct}% против ${lagging.happyPct}%). Разберите, какие практики уроков и общения с родителями лучше работают в «${leader.name}», и внедрите их в «${lagging.name}».`;
      } else if (a.openRiskCount !== b.openRiskCount) {
        const more = a.openRiskCount > b.openRiskCount ? a : b;
        locAdvice = `Уделите дополнительный контроль локации «${more.name}» — там больше открытых сигналов риска (${more.openRiskCount}).`;
      }

      sections.push({
        id: 'locations',
        title: 'Сравнение локаций',
        advice: locAdvice,
        kind: 'locations',
        locations: locItems,
      });
    }
  }

  // 3. Tutors (ONLY if at least one tutor rating criterion is filled)
  if (answeredTutor.length > 0) {
    const worstTutor = answeredTutor[0]; // already sorted worst -> best
    const tutorAdvice =
      worstTutor && worstTutor.issueCount > 0
        ? `Начните планёрку с критерия «${worstTutor.label}» (${worstTutor.issuePct}% с замечаниями). Практический шаг: ${worstTutor.tip}.`
        : 'Все заполненные критерии работы тьюторов получили высокие оценки — зафиксируйте сильные приёмы в памятке для новых педагогов.';

    sections.push({
      id: 'tutors',
      title: 'Оценка работы тьюторов',
      advice: tutorAdvice,
      kind: 'tutors',
      tutors: answeredTutor.map((st) => ({
        key: st.key,
        label: st.label,
        total: st.total,
        pGreat: st.pGreat,
        pNuance: st.pNuance,
        pImprove: st.pImprove,
        great: st.great,
        nuance: st.nuance,
        improve: st.improve,
      })),
    });
  }

  // 4. Team & Organization (ONLY if at least one team criterion is filled)
  if (answeredTeam.length > 0) {
    const lowestTeam = [...answeredTeam].sort((a, b) => a.value - b.value)[0];
    let teamAdvice =
      'Организация и коммуникация команды оцениваются высоко — поддерживайте единый стандарт ответов родителям.';
    if (lowestTeam && lowestTeam.value < 80) {
      teamAdvice = `Самый слабый административный показатель — «${lowestTeam.label}» (${lowestTeam.value}% отлично). Введите чёткий регламент напоминаний и фиксируйте срок ответа родителям до 2 часов в рабочее время.`;
    }

    sections.push({
      id: 'team',
      title: 'Команда и организация',
      advice: teamAdvice,
      kind: 'team',
      team: answeredTeam.map((t) => ({
        key: t.key,
        label: t.label,
        total: t.total,
        value: t.value,
        great: t.great,
        nuance: t.nuance,
        improve: t.improve,
      })),
    });
  }

  // 5. Open risk signals (ONLY if there are unresolved risks)
  if (openRisks.length > 0) {
    const riskItems: AdminReportRiskItem[] = openRisks.slice(0, 20).map((r) => ({
      id: r.id,
      name: isNamedSurvey(r) ? getSurveyDisplayName(r) : 'Анонимно',
      urgent: isUrgentSurvey(r),
      statusLabel: r.resolutionStatus === 'in_progress' ? 'В работе' : 'Открыта',
      contact: !isPlaceholderIdentity(r.parent_contact) ? r.parent_contact.trim() : undefined,
      attitude: !isStrictEmpty(r.attitude) ? r.attitude.trim() : undefined,
      note: r.adminNote?.trim() || undefined,
    }));

    const withContact = riskItems.filter((r) => r.contact).length;
    const riskAdvice =
      openUrgent.length > 0
        ? `Сначала свяжитесь со срочными сигналами (${openUrgent.length}).${withContact > 0 ? ` Контакт указан у ${withContact} семей из списка.` : ''} После звонка обязательно обновите статус на «В работе» или «Решена» и запишите короткий итог.`
        : `Проверьте ${openRisks.length} сигналов с нюансами на этой неделе — личный короткий звонок или сообщение часто полностью снимают недовольство до следующего платежа.`;

    sections.push({
      id: 'risks',
      title: `Открытые сигналы риска (${openRisks.length})`,
      advice: riskAdvice,
      kind: 'risks',
      risks: riskItems,
    });
  }

  // 6. Interests, barriers, goals (ONLY populated sub-lists)
  const cleanInterests = analytics.interests
    .slice(0, 5)
    .map(([label, value]) => ({ label, value }));
  const cleanBarriers = analytics.barriers
    .filter(([label]) => !/всё отлично|все отлично/i.test(label))
    .slice(0, 5)
    .map(([label, value]) => ({ label, value }));
  const cleanGoals = analytics.goals
    .slice(0, 5)
    .map(([label, value]) => ({ label, value }));

  if (cleanInterests.length > 0 || cleanBarriers.length > 0 || cleanGoals.length > 0) {
    const parts: string[] = [];
    if (cleanInterests[0]) {
      parts.push(
        `делайте упор на тему «${cleanInterests[0].label}» в мини-проектах и приглашениях на занятия`
      );
    }
    if (cleanBarriers[0]) {
      parts.push(`снимите главный барьер «${cleanBarriers[0].label}» через понятный план и поддержку тьютора`);
    }
    if (cleanGoals[0]) {
      parts.push(
        `в разговорах с родителями чаще подсвечивайте результат по запросу «${cleanGoals[0].label}»`
      );
    }
    sections.push({
      id: 'insights',
      title: 'Интересы детей, барьеры и ожидания родителей',
      advice: parts.length
        ? `Рекомендация: ${parts.join('; ')}.`
        : 'Используйте ответы родителей при обновлении тем проектов на следующий месяц.',
      kind: 'insights',
      insights: {
        interests: cleanInterests,
        barriers: cleanBarriers,
        goals: cleanGoals,
      },
    });
  }

  // 7. Growth: 2nd lesson per week (+30%) (ONLY if extraDist is filled)
  if (hasExtra) {
    let yes = 0;
    let maybe = 0;
    let no = 0;
    analytics.extraDist.forEach(([label, val]) => {
      const clean = label.trim();
      if (/^(да|скорее да)(?:[\s,.!;:—–-]|$)/i.test(clean)) yes += val;
      else if (/^(нет|скорее нет|пока нет)(?:[\s,.!;:—–-]|$)/i.test(clean)) no += val;
      else maybe += val;
    });
    const total = yes + maybe + no;
    if (total > 0) {
      const pYes = pct(yes, total);
      let growthAdvice =
        'Большинство семей пока не готовы к второму уроку в неделю — сейчас выгоднее укрепить ценность основного занятия и показать видимый прогресс детей.';
      if (yes >= 3) {
        growthAdvice = `Готовы ${yes} чел. (${pYes}%) — предложите пилотную группу 2 раза в неделю (+30% за второй урок) на ближайший месяц через интерес детей.`;
      } else if (maybe >= yes && maybe > 0) {
        growthAdvice = `Многие сомневаются (${maybe} чел.) — подготовьте спокойный разбор пользы второго урока и предложите пробный месяц без долгого обязательства.`;
      } else if (yes > 0) {
        growthAdvice = `Есть первый спрос (${yes} чел.) — предложите семьям индивидуальный мини-трек или лист ожидания на вторую группу.`;
      }

      sections.push({
        id: 'growth',
        title: 'Спрос на 2 занятия в неделю (+30% за второй урок)',
        advice: growthAdvice,
        kind: 'growth',
        growth: {
          yes,
          maybe,
          no,
          total,
          pYes,
          pMaybe: pct(maybe, total),
          pNo: pct(no, total),
        },
      });
    }
  }

  // 8. Feedback preferences (ONLY populated sub-lists)
  const fbContent = analytics.fbContent.slice(0, 4).map(([label, value]) => ({ label, value }));
  const fbFormat = analytics.fbFormat.slice(0, 4).map(([label, value]) => ({ label, value }));
  const fbChannel = analytics.channelDist.slice(0, 4).map(([label, value]) => ({ label, value }));

  if (fbContent.length > 0 || fbFormat.length > 0 || fbChannel.length > 0) {
    const rule: string[] = [];
    if (fbChannel[0]) rule.push(`канал — ${fbChannel[0].label}`);
    if (fbFormat[0]) rule.push(`формат — ${fbFormat[0].label}`);
    if (fbContent[0]) rule.push(`содержание — обязательно включайте «${fbContent[0].label}»`);
    sections.push({
      id: 'feedback',
      title: 'Обратная связь с родителями',
      advice: `Закрепите единый стандарт отчётов для администраторов и тьюторов: ${rule.join('; ')}.`,
      kind: 'feedback',
      feedback: {
        content: fbContent,
        format: fbFormat,
        channel: fbChannel,
      },
    });
  }

  // 9. Open parent comments (ONLY if there are non-empty comments)
  const filledComments = subset
    .filter((s) => !isStrictEmpty(s.comment))
    .slice(0, 12)
    .map((s) => ({
      id: s.id,
      name: isNamedSurvey(s) ? getSurveyDisplayName(s) : 'Анонимно',
      text: s.comment.trim(),
    }));

  if (filledComments.length > 0) {
    sections.push({
      id: 'comments',
      title: `Открытые комментарии родителей (${subset.filter((s) => !isStrictEmpty(s.comment)).length})`,
      advice:
        'Лично ответьте на каждый комментарий с вопросом или пожеланием, а сильные отзывы (с согласия родителей) сохраните для публикаций и доверия новых семей.',
      kind: 'comments',
      comments: filledComments,
    });
  }

  // 10. Monthly dynamics (ONLY when >= 2 months exist)
  if (analytics.monthlyTrends.length >= 2) {
    const prev = analytics.monthlyTrends[analytics.monthlyTrends.length - 2];
    const last = analytics.monthlyTrends[analytics.monthlyTrends.length - 1];
    const hDiff = last.happyPct - prev.happyPct;
    const iDiff = last.issuePct - prev.issuePct;

    let trendAdvice =
      'Динамика стабильна — удерживайте регулярную обратную связь и контроль открытых рисков.';
    const hasTutorData = answeredTutor.length > 0;
    if (hasAttitude && hDiff > 0 && (!hasTutorData || iDiff <= 0)) {
      trendAdvice = hasTutorData
        ? `Позитивный тренд: интерес вырос на +${hDiff}%, замечаний стало меньше или столько же — зафиксируйте, какие действия в ${prev.label}–${last.label} сработали лучше всего.`
        : `Позитивный тренд: интерес вырос на +${hDiff}% по сравнению с ${prev.label} — зафиксируйте удачные практики занятий.`;
    } else if ((hasAttitude && hDiff < 0) || (hasTutorData && iDiff > 0)) {
      const deltaParts: string[] = [];
      if (hasAttitude) deltaParts.push(`интерес ${hDiff >= 0 ? `+${hDiff}` : hDiff}%`);
      if (hasTutorData) deltaParts.push(`замечания ${iDiff >= 0 ? `+${iDiff}` : iDiff}%`);
      trendAdvice = `Есть просадка по сравнению с ${prev.label} (${deltaParts.join(', ')}). Проверьте группы, где появились новые сигналы риска.`;
    }

    sections.push({
      id: 'trends',
      title: 'Динамика по месяцам',
      advice: trendAdvice,
      kind: 'trends',
      trends: analytics.monthlyTrends,
      trendCols: {
        attitude: hasAttitude,
        team: answeredTeam.length > 0,
        tutor: answeredTutor.length > 0,
      },
    });
  }

  return {
    scopeLabel,
    periodLabel,
    ageLabel,
    generatedAt,
    surveysCount: subset.length,
    sections,
  };
}

export function formatAdminReportText(report: AdminReportData): string {
  const lines: string[] = [
    `ОТЧЁТ АДМИНИСТРАТОРА KIBERone`,
    `Локация: ${report.scopeLabel}`,
    `Период: ${report.periodLabel} · Возраст: ${report.ageLabel} · Дата: ${report.generatedAt}`,
    `Анкет в отчёте: ${report.surveysCount}`,
    '',
  ];

  report.sections.forEach((sec, idx) => {
    lines.push(`${idx + 1}. ${sec.title.toUpperCase()}`);

    if (sec.kind === 'kpis' && sec.kpis) {
      sec.kpis.forEach((k) => {
        lines.push(`• ${k.label}: ${k.value}${k.detail ? ` (${k.detail})` : ''}`);
      });
    }

    if (sec.kind === 'locations' && sec.locations) {
      sec.locations.forEach((loc) => {
        const parts: string[] = [`анкет: ${loc.count}`];
        if (loc.happyPct !== undefined) parts.push(`интерес: ${loc.happyPct}%`);
        if (loc.teamGreatPct !== undefined) parts.push(`команда: ${loc.teamGreatPct}%`);
        if (loc.extraYesPct !== undefined) parts.push(`2-й урок (+30%): ${loc.extraYesPct}%`);
        parts.push(`открытых рисков: ${loc.openRiskCount}`);
        lines.push(`• ${loc.name}: ${parts.join(', ')}`);
      });
    }

    if (sec.kind === 'tutors' && sec.tutors) {
      sec.tutors.forEach((t) => {
        lines.push(
          `• ${t.label}: отлично ${t.pGreat}% (${t.great}), нюансы ${t.pNuance}% (${t.nuance}), улучшить ${t.pImprove}% (${t.improve})`
        );
      });
    }

    if (sec.kind === 'team' && sec.team) {
      sec.team.forEach((t) => {
        lines.push(`• ${t.label}: отлично ${t.value}% (${t.great} из ${t.total})`);
      });
    }

    if (sec.kind === 'risks' && sec.risks) {
      sec.risks.forEach((r) => {
        const meta: string[] = [r.urgent ? 'СРОЧНО' : 'Нюансы', r.statusLabel];
        if (r.contact) meta.push(`тел.: ${r.contact}`);
        let row = `• ${r.name} [${meta.join(' · ')}]`;
        if (r.note) row += ` — Заметка: ${r.note}`;
        lines.push(row);
      });
    }

    if (sec.kind === 'insights' && sec.insights) {
      if (sec.insights.interests.length > 0) {
        lines.push(
          `• Интересы: ${sec.insights.interests.map((x) => `${x.label} (${x.value})`).join(', ')}`
        );
      }
      if (sec.insights.barriers.length > 0) {
        lines.push(
          `• Барьеры: ${sec.insights.barriers.map((x) => `${x.label} (${x.value})`).join(', ')}`
        );
      }
      if (sec.insights.goals.length > 0) {
        lines.push(
          `• Ожидания родителей: ${sec.insights.goals.map((x) => `${x.label} (${x.value})`).join(', ')}`
        );
      }
    }

    if (sec.kind === 'growth' && sec.growth) {
      lines.push(
        `• Да / скорее да: ${sec.growth.yes} (${sec.growth.pYes}%), Думают: ${sec.growth.maybe} (${sec.growth.pMaybe}%), Нет: ${sec.growth.no} (${sec.growth.pNo}%)`
      );
    }

    if (sec.kind === 'feedback' && sec.feedback) {
      if (sec.feedback.channel.length > 0) {
        lines.push(
          `• Каналы: ${sec.feedback.channel.map((x) => `${x.label} (${x.value})`).join(', ')}`
        );
      }
      if (sec.feedback.format.length > 0) {
        lines.push(
          `• Формат: ${sec.feedback.format.map((x) => `${x.label} (${x.value})`).join(', ')}`
        );
      }
      if (sec.feedback.content.length > 0) {
        lines.push(
          `• Содержание: ${sec.feedback.content.map((x) => `${x.label} (${x.value})`).join(', ')}`
        );
      }
    }

    if (sec.kind === 'comments' && sec.comments) {
      sec.comments.forEach((c) => {
        lines.push(`• ${c.name}: «${c.text}»`);
      });
    }

    if (sec.kind === 'trends' && sec.trends) {
      const cols = sec.trendCols ?? { attitude: true, team: true, tutor: true };
      sec.trends.forEach((t) => {
        const parts: string[] = [];
        if (cols.attitude) parts.push(`интерес ${t.happyPct}%`);
        if (cols.team) parts.push(`команда ${t.teamGreatPct}%`);
        if (cols.tutor) parts.push(`замечания ${t.issuePct}%`);
        lines.push(`• ${t.label} (${t.total} анкет)${parts.length ? `: ${parts.join(', ')}` : ''}`);
      });
    }

    lines.push(`→ Совет: ${sec.advice}`);
    lines.push('');
  });

  return lines.join('\n').trim();
}
