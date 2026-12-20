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

const ANSWER_SECTIONS: Array<{ title: string; keys: SurveyFieldKey[]; wide?: boolean }> = [
  { title: 'Ребёнок и вовлечённость', keys: ['timestamp', 'child_name', 'child_age', 'attitude'] },
  { title: 'Интересы, барьеры и цели', keys: ['interests', 'barriers', 'goals'] },
  { title: 'Работа тьютора', keys: ['tutor_respect', 'tutor_pace', 'tutor_help', 'tutor_info'] },
  {
    title: 'Обратная связь и команда',
    keys: ['fb_content', 'fb_format', 'team_org', 'team_comm', 'team_overall', 'extra_classes', 'channel'],
  },
  { title: 'Комментарий и контакты', keys: ['comment', 'parent_name', 'parent_contact'], wide: true },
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
    return 'text-kiber-ink font-medium';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1a242d]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="surveyModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-line rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header (single close button at the top) */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 border-b border-line bg-white shrink-0">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
              <h2
                id="surveyModalTitle"
                className="text-lg sm:text-xl font-extrabold tracking-tight text-kiber-ink"
              >
                {named ? displayName : 'Анонимная анкета'}
              </h2>
              {named && !hasChildName && (
                <span className="text-xs font-medium text-kiber-muted">
                  {hasParentName ? 'родитель' : 'контакт'}
                </span>
              )}
              <span
                className={`text-xs font-bold ${
                  urgent ? 'text-kiber-coral' : risky ? 'text-[#B45309]' : 'text-kiber-mint'
                }`}
              >
                {urgent ? 'Срочно' : risky ? 'Есть нюансы' : 'Всё отлично'}
              </span>
            </div>
            <div className="text-xs sm:text-[13px] text-kiber-muted tabular-nums flex flex-wrap gap-x-2.5 gap-y-0.5">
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
            className="p-2 rounded-lg text-kiber-muted hover:text-kiber-ink hover:bg-canvas transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Spacious card-grouped body */}
        <div className="px-6 sm:px-7 py-6 overflow-y-auto flex-1 bg-surface-subtle">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ANSWER_SECTIONS.map((sec) => {
              const visibleKeys = sec.keys.filter((k) => !isStrictEmpty(survey[k]));
              if (!visibleKeys.length) return null;
              return (
                <section
                  key={sec.title}
                  className={`bg-white border border-line rounded-xl p-5 space-y-3.5 ${
                    sec.wide ? 'md:col-span-2' : ''
                  }`}
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kiber-muted border-b border-line pb-2">
                    {sec.title}
                  </h3>
                  <dl
                    className={`grid gap-x-6 gap-y-3 ${
                      sec.wide ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {visibleKeys.map((k) => {
                      const isRatingField = k.startsWith('tutor_') || k.startsWith('team_');
                      const isComment = k === 'comment';
                      return (
                        <div
                          key={k}
                          className={`text-sm leading-relaxed ${isComment ? 'md:col-span-2' : ''}`}
                        >
                          <dt className="text-xs font-medium text-kiber-muted mb-0.5">
                            {FIELD_LABELS[k]}
                          </dt>
                          <dd
                            className={
                              isRatingField
                                ? ratingTextClass(survey[k])
                                : 'text-kiber-ink font-medium whitespace-pre-wrap break-words'
                            }
                          >
                            {survey[k]}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </section>
              );
            })}
          </div>
        </div>

        {/* Footer (no duplicate close button) */}
        <div className="px-6 sm:px-7 py-4 border-t border-line bg-white flex items-center justify-between gap-3 flex-wrap shrink-0">
          <div className="flex items-center gap-2 text-xs text-kiber-muted font-mono tabular-nums min-w-0">
            <FileText className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-[380px]">{survey.sourceFile}</span>
            <span>·</span>
            <span className="whitespace-nowrap">{survey.uploadedAt.slice(0, 10)}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInParentsTab(survey.id);
            }}
            className="px-4 py-2 rounded-xl border border-line bg-white hover:bg-canvas text-xs sm:text-[13px] font-semibold text-kiber-ink transition-colors whitespace-nowrap shrink-0"
          >
            Перейти в «Анкеты»
          </button>
        </div>
      </div>
    </div>
  );
}
