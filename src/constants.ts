import type { LocationId, LocationInfo, SurveyFieldKey } from './types';

export const LOCATIONS: LocationInfo[] = [
  { id: 'mongora', name: 'Монгора', shortNote: 'Филиал Монгора' },
  { id: 'pobeda', name: 'Победа', shortNote: 'Филиал Победа' },
];

export const LOCATION_MAP: Record<LocationId, LocationInfo> = {
  mongora: LOCATIONS[0],
  pobeda: LOCATIONS[1],
};

export const TAB_TITLES: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: 'Обзор школы',
    subtitle: 'Ключевые показатели обратной связи родителей и сравнение локаций',
  },
  groups: {
    title: 'Группы и локации',
    subtitle: 'Управление группами Монгоры и Победы, пакетная загрузка файлов и резервные копии',
  },
  parents: {
    title: 'Анкеты родителей',
    subtitle: 'Подробный просмотр каждого ответа из загруженных файлов с поиском и фильтрами',
  },
  problems: {
    title: 'Проблемы',
    subtitle: 'Только критерии с замечаниями и сигналы риска по анкетам',
  },
  comments: {
    title: 'Комментарии',
    subtitle: 'Открытые комментарии, свои варианты ответов и пожелания родителей',
  },
  plan: {
    title: 'План действий',
    subtitle: 'Адаптивные шаги по текущему срезу данных с сохранением прогресса в браузере',
  },
  charts: {
    title: 'Графики и распределение',
    subtitle: 'Полные срезы по всем вопросам анкеты и сравнение филиалов',
  },
  ai: {
    title: 'Запросы для ИИ',
    subtitle: 'Готовые обезличенные формулировки без имён детей и контактов родителей',
  },
};

export const TUTOR_FIELDS: Array<{ key: SurveyFieldKey; label: string; tip: string }> = [
  {
    key: 'tutor_respect',
    label: 'Доброжелательность и уважение',
    tip: 'Разберите тон общения и поддержку на уроке без перехода на личности.',
  },
  {
    key: 'tutor_pace',
    label: 'Учёт темпа и особенностей ребёнка',
    tip: 'Добавьте задание со звёздочкой для быстрых и шаблон-подсказку для тех, кому сложнее.',
  },
  {
    key: 'tutor_help',
    label: 'Помощь и самостоятельность',
    tip: 'Правило: сначала наводящий вопрос, помощь — только если ребёнок реально застрял.',
  },
  {
    key: 'tutor_info',
    label: 'Информирование родителей о прогрессе',
    tip: 'Запустите короткий ежемесячный отчёт в самом удобном формате для родителей.',
  },
];

export const TEAM_FIELDS: Array<{ key: SurveyFieldKey; label: string }> = [
  { key: 'team_org', label: 'Расписание и организация занятий' },
  { key: 'team_comm', label: 'Скорость и понятность общения' },
  { key: 'team_overall', label: 'Общее впечатление от школы' },
];

export const FIELD_LABELS: Record<SurveyFieldKey, string> = {
  timestamp: 'Дата заполнения',
  child_name: 'Имя и фамилия ребёнка',
  child_age: 'Возраст (лет)',
  attitude: 'Отношение к занятиям',
  interests: 'Что больше всего нравится',
  barriers: 'Что снижает интерес / мешает',
  goals: 'Чего ждут от школы',
  fb_content: 'Какая информация о прогрессе важна',
  fb_format: 'Формат и частота обратной связи',
  tutor_respect: 'Доброжелательность и уважение к ребёнку',
  tutor_pace: 'Учёт темпа и особенностей ребёнка',
  tutor_help: 'Помощь при трудностях и самостоятельность',
  tutor_info: 'Информирование родителей о прогрессе',
  team_org: 'Расписание и организация занятий',
  team_comm: 'Скорость и понятность общения',
  team_overall: 'Общее впечатление от школы',
  extra_classes: '2 занятия в неделю (+30%)',
  channel: 'Удобный канал связи',
  comment: 'Комментарий',
  parent_name: 'Имя родителя',
  parent_contact: 'Контакт для связи',
};

export const TXT_MAP: Record<string, SurveyFieldKey> = {
  'дата заполнения': 'timestamp',
  'дата': 'timestamp',
  'время': 'timestamp',
  'отметка времени': 'timestamp',
  'timestamp': 'timestamp',
  'имя и фамилия ребёнка': 'child_name',
  'имя и фамилия ребенка': 'child_name',
  'фамилия и имя ребёнка': 'child_name',
  'фамилия и имя ребенка': 'child_name',
  'имя и фамилия': 'child_name',
  'фамилия и имя': 'child_name',
  'имя фамилия': 'child_name',
  'имя ребёнка': 'child_name',
  'имя ребенка': 'child_name',
  'фио ребёнка': 'child_name',
  'фио ребенка': 'child_name',
  'имя и фамилия ученика': 'child_name',
  'имя ученика': 'child_name',
  'фио ученика': 'child_name',
  'ребёнок': 'child_name',
  'ребенок': 'child_name',
  'ученик': 'child_name',
  'имя': 'child_name',
  'фио': 'child_name',
  'child_name': 'child_name',
  'child name': 'child_name',
  'student_name': 'child_name',
  'возраст (лет)': 'child_age',
  'возраст ребёнка': 'child_age',
  'возраст ребенка': 'child_age',
  'возраст': 'child_age',
  'child_age': 'child_age',
  'отношение к занятиям': 'attitude',
  'как ребёнок ходит на занятия': 'attitude',
  'как ребенок ходит на занятия': 'attitude',
  'attitude': 'attitude',
  'что больше всего нравится': 'interests',
  'что нравится': 'interests',
  'interests': 'interests',
  'что снижает интерес / мешает': 'barriers',
  'что мешает': 'barriers',
  'barriers': 'barriers',
  'чего ждут от школы': 'goals',
  'чего ждёте от школы': 'goals',
  'чего ждете от школы': 'goals',
  'goals': 'goals',
  'какая информация о прогрессе важна': 'fb_content',
  'fb_content': 'fb_content',
  'формат и частота обратной связи': 'fb_format',
  'fb_format': 'fb_format',
  'доброжелательность и уважение к ребёнку': 'tutor_respect',
  'доброжелательность и уважение к ребенку': 'tutor_respect',
  'доброжелательность и уважение': 'tutor_respect',
  'tutor_respect': 'tutor_respect',
  'учёт темпа и особенностей ребёнка': 'tutor_pace',
  'учет темпа и особенностей ребенка': 'tutor_pace',
  'учёт темпа и особенностей ребенка': 'tutor_pace',
  'tutor_pace': 'tutor_pace',
  'помощь при трудностях и самостоятельность': 'tutor_help',
  'помощь и самостоятельность': 'tutor_help',
  'tutor_help': 'tutor_help',
  'информирование родителей о прогрессе': 'tutor_info',
  'tutor_info': 'tutor_info',
  'расписание и организация занятий': 'team_org',
  'team_org': 'team_org',
  'скорость и понятность общения': 'team_comm',
  'team_comm': 'team_comm',
  'общее впечатление от школы': 'team_overall',
  'team_overall': 'team_overall',
  '2 занятия в неделю (+30%)': 'extra_classes',
  '2 занятия в неделю': 'extra_classes',
  'extra_classes': 'extra_classes',
  'удобный канал связи': 'channel',
  'канал связи': 'channel',
  'channel': 'channel',
  'комментарий': 'comment',
  'комментарии': 'comment',
  'пожелания': 'comment',
  'comment': 'comment',
  'имя родителя': 'parent_name',
  'фио родителя': 'parent_name',
  'родитель': 'parent_name',
  'ваше имя': 'parent_name',
  'как к вам обращаться': 'parent_name',
  'parent_name': 'parent_name',
  'parent name': 'parent_name',
  'контакт для связи': 'parent_contact',
  'контакт': 'parent_contact',
  'контакты': 'parent_contact',
  'контакты для связи': 'parent_contact',
  'телефон для связи': 'parent_contact',
  'телефон': 'parent_contact',
  'номер телефона': 'parent_contact',
  'контактный телефон': 'parent_contact',
  'связь': 'parent_contact',
  'telegram': 'parent_contact',
  'whatsapp': 'parent_contact',
  'телеграм': 'parent_contact',
  'ватсап': 'parent_contact',
  'email': 'parent_contact',
  'e-mail': 'parent_contact',
  'почта': 'parent_contact',
  'как с вами связаться': 'parent_contact',
  'parent_contact': 'parent_contact',
  'contact': 'parent_contact',
};

export function normalizeHeaderKey(raw: string): string {
  return String(raw ?? '')
    .replace(/[\u00a0\u200b\u200c\u200d\ufeff\u00ad]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/^[•\-—–]\s+/, '')
    .replace(/[:*;.,—–-]+$/g, '')
    .trim();
}

const NORMALIZED_TXT_MAP: Record<string, SurveyFieldKey> = Object.entries(TXT_MAP).reduce(
  (acc, [k, v]) => {
    acc[normalizeHeaderKey(k)] = v;
    return acc;
  },
  {} as Record<string, SurveyFieldKey>
);

export function resolveFieldKey(raw: string): SurveyFieldKey | undefined {
  const norm = normalizeHeaderKey(raw);
  if (!norm) return undefined;

  if (NORMALIZED_TXT_MAP[norm]) return NORMALIZED_TXT_MAP[norm];

  // Try removing parenthetical notes like "(по желанию)", "(необязательно)", "(если хотите)"
  const withoutParens = norm
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[:*;.,—–-]+$/g, '')
    .trim();
  if (withoutParens && NORMALIZED_TXT_MAP[withoutParens]) {
    return NORMALIZED_TXT_MAP[withoutParens];
  }

  // Smart fallback matching for common Russian wording variations
  if (
    /^(дата|отметка времени)/.test(norm) ||
    /дата заполнен/.test(norm)
  ) {
    return 'timestamp';
  }
  if (
    /(имя|фио|фамили).*(родител|мам|пап)/.test(norm) ||
    /(родител|мам|пап).*(имя|фио|фамили)/.test(norm) ||
    /как к вам обращаться|от кого|подпись|кто заполн/.test(norm)
  ) {
    return 'parent_name';
  }
  if (
    /(имя|фио|фамили).*(ребен|ученик)/.test(norm) ||
    /(ребен|ученик).*(имя|фио|фамили)/.test(norm) ||
    /как зовут/.test(norm) ||
    /^(имя и фамилия|фамилия и имя|фио|имя\b|ребен|ученик)/.test(norm)
  ) {
    return 'child_name';
  }
  if (/контакт|телефон|telegram|whatsapp|телеграм|ватсап|e-?mail|как с вами связаться/.test(norm)) {
    if (!/канал связи/.test(norm)) return 'parent_contact';
  }
  if (/^возраст/.test(norm)) return 'child_age';
  if (/отношени.*занят|как.*ходит на занят/.test(norm)) return 'attitude';
  if (/больше всего нравит/.test(norm)) return 'interests';
  if (/снижает интерес|мешает/.test(norm)) return 'barriers';
  if (/чего.*жд[еу]т.*школ/.test(norm)) return 'goals';
  if (/информаци.*прогресс.*важн/.test(norm)) return 'fb_content';
  if (/формат.*частот.*обратн/.test(norm)) return 'fb_format';
  if (/доброжелательн|уважени.*ребен/.test(norm)) return 'tutor_respect';
  if (/учет темпа|особенност.*ребен/.test(norm)) return 'tutor_pace';
  if (/помощ.*трудност|самостоятельн/.test(norm)) return 'tutor_help';
  if (/информирован.*родител/.test(norm)) return 'tutor_info';
  if (/расписани.*организац/.test(norm)) return 'team_org';
  if (/скорост.*понятн.*общен/.test(norm)) return 'team_comm';
  if (/общее впечатлени/.test(norm)) return 'team_overall';
  if (/2 заняти|дополнительн.*занят/.test(norm)) return 'extra_classes';
  if (/канал связи/.test(norm)) return 'channel';
  if (/^комментари|^пожелани/.test(norm)) return 'comment';

  return undefined;
}

export const SURVEY_FIELD_ORDER: SurveyFieldKey[] = [
  'timestamp',
  'child_name',
  'child_age',
  'attitude',
  'interests',
  'barriers',
  'goals',
  'fb_content',
  'fb_format',
  'tutor_respect',
  'tutor_pace',
  'tutor_help',
  'tutor_info',
  'team_org',
  'team_comm',
  'team_overall',
  'extra_classes',
  'channel',
  'comment',
  'parent_name',
  'parent_contact',
];

export const EMPTY_SURVEY_FIELDS: Record<SurveyFieldKey, string> = {
  timestamp: '',
  child_name: '',
  child_age: '',
  attitude: '',
  interests: '',
  barriers: '',
  goals: '',
  fb_content: '',
  fb_format: '',
  tutor_respect: '',
  tutor_pace: '',
  tutor_help: '',
  tutor_info: '',
  team_org: '',
  team_comm: '',
  team_overall: '',
  extra_classes: '',
  channel: '',
  comment: '',
  parent_name: '',
  parent_contact: '',
};
