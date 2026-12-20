import { FileText, X } from 'lucide-react';
import { useEffect } from 'react';
import { FIELD_LABELS, LOCATION_MAP } from '../constants';
import {
  classifyRating,
  getSurveyDisplayName,
  hasRiskSurvey,
  isNamedSurvey,
  isPlaceholderIdentity,
  isStrictEmpty,
  isUrgentSurvey,
} from '../lib/analytics';
import type { GroupRecord, SurveyFieldKey, SurveyRecord } from '../types';

const ANSWER_SECTIONS: Array<{ title: string; keys: SurveyFieldKey[] }> = [
  { title: 'Ребёнок и вовлечённость', keys: ['timestamp', 'child_name', 'child_age', 'attitude'] },
  { title: 'Интересы, барьеры и цели', keys: ['interests', 'barriers', 'goals'] },
  { title: 'Работа тьютора', keys: ['tutor_respect', 'tutor_pace', 'tutor_help', 'tutor_info'] },
  {
    title: 'Обратная связь и команда',
    keys: ['fb_content', 'fb_format', 'team_org', 'team_comm', 'team_overall', 'extra_classes', 'channel'],
  },
  { title: 'Комментарий и контакты', keys: ['comment', 'parent_name', 'parent_contact'] },
];

export function SurveyModal({
  survey,
  groups,
  onClose,
  onOpenInParentsTab,
}: {
  survey: SurveyRecord;
  groups: GroupRecord[];
  onClose: () => void;
  onOpenInParentsTab: (surveyId: string) => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const named = isNamedSurvey(survey);
  const displayName = getSurveyDisplayName(survey);
  const hasChildName = !isPlaceholderIdentity(survey.child_name);
  const hasParentName = !isPlaceholderIdentity(survey.parent_name);
  const urgent = isUrgentSurvey(survey);
  const risky = hasRiskSurvey(survey);
  const group = survey.groupId ? groups.find((g) => g.id === survey.groupId) : undefined;

  const ratingTextClass = (val: string) => {
    const c = classifyRating(val);
    if (c === 'improve') return 'text-kiber-coral font-semibold';
    if (c === 'nuance') return 'text-[#B45309] font-semibold';
    if (c === 'great') return 'text-kiber-mint font-semibold';
    return 'text-kiber-ink';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1a242d]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="surveyModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-line rounded-xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-line bg-white shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-0.5">
              <h2 id="surveyModalTitle" className="text-base font-bold text-kiber-ink">
                {named ? displayName : 'Анонимная анкета'}
              </h2>
              {named && !hasChildName && (
                <span className="text-xs text-kiber-muted">
                  {hasParentName ? 'родитель' : 'контакт'}
                </span>
              )}
              <span
                className={`text-xs font-semibold ${
                  urgent ? 'text-kiber-coral' : risky ? 'text-[#B45309]' : 'text-kiber-mint'
                }`}
              >
                {urgent ? 'Срочно' : risky ? 'Есть нюансы' : 'Всё отлично'}
              </span>
            </div>
            <div className="text-xs text-kiber-muted tabular-nums flex flex-wrap gap-x-2 gap-y-0.5">
              <span>
                {!isStrictEmpty(survey.child_age) ? `${survey.child_age} лет` : 'возраст не указан'}
              </span>
              <span>·</span>
              <span>{LOCATION_MAP[survey.location]?.name || survey.location}</span>
              <span>·</span>
              <span>{group ? group.name : 'Без группы'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть анкету"
            className="p-1.5 rounded-lg text-kiber-muted hover:text-kiber-ink hover:bg-canvas transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto flex-1 space-y-5 bg-surface-subtle">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
            {ANSWER_SECTIONS.map((sec) => {
              const visibleKeys = sec.keys.filter((k) => !isStrictEmpty(survey[k]));
              if (!visibleKeys.length) return null;
              return (
                <div key={sec.title} className="space-y-2.5">
                  <h3 className="text-xs font-bold text-kiber-muted border-b border-line pb-1.5">
                    {sec.title}
                  </h3>
                  <dl className="space-y-2">
                    {visibleKeys.map((k) => {
                      const isRatingField = k.startsWith('tutor_') || k.startsWith('team_');
                      return (
                        <div key={k} className="text-[13px] leading-snug">
                          <dt className="text-[11px] text-kiber-muted mb-0.5">
                            {FIELD_LABELS[k]}
                          </dt>
                          <dd
                            className={
                              isRatingField
                                ? ratingTextClass(survey[k])
                                : 'text-kiber-ink font-medium'
                            }
                          >
                            {survey[k]}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-line bg-white flex items-center justify-between gap-3 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-kiber-muted font-mono tabular-nums min-w-0">
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate max-w-[260px]">{survey.sourceFile}</span>
            <span>·</span>
            <span className="whitespace-nowrap">{survey.uploadedAt.slice(0, 10)}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInParentsTab(survey.id);
              }}
              className="px-3.5 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-xs font-semibold text-kiber-ink transition-colors whitespace-nowrap"
            >
              Перейти в «Анкеты»
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
