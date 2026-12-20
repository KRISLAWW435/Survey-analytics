import { FileText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LOCATION_MAP } from '../constants';
import {
  getSurveyDisplayName,
  isNamedSurvey,
  isPlaceholderIdentity,
  isStrictEmpty,
} from '../lib/analytics';
import type { GroupRecord, SurveyFieldKey, SurveyRecord } from '../types';

interface CommentEntry {
  survey: SurveyRecord;
  items: Array<{ label: string; text: string }>;
}

const CUSTOM_ANSWER_FIELDS: Array<{ key: SurveyFieldKey; label: string }> = [
  { key: 'attitude', label: 'Отношение к занятиям' },
  { key: 'interests', label: 'Что нравится' },
  { key: 'barriers', label: 'Что мешает' },
  { key: 'goals', label: 'Чего ждут от школы' },
  { key: 'fb_content', label: 'Важная информация' },
  { key: 'fb_format', label: 'Формат обратной связи' },
  { key: 'extra_classes', label: '2 занятия в неделю' },
  { key: 'channel', label: 'Канал связи' },
];

export function CommentsView({
  surveys,
  groups,
  onOpenParent,
}: {
  surveys: SurveyRecord[];
  groups: GroupRecord[];
  onOpenParent: (surveyId: string, orderedIds: string[]) => void;
}) {
  const [search, setSearch] = useState('');
  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const entries = useMemo<CommentEntry[]>(() => {
    const out: CommentEntry[] = [];
    surveys.forEach((s) => {
      const items: Array<{ label: string; text: string }> = [];
      if (!isStrictEmpty(s.comment)) {
        items.push({ label: 'Комментарий', text: s.comment.trim() });
      }
      CUSTOM_ANSWER_FIELDS.forEach(({ key, label }) => {
        const val = String(s[key] || '');
        if (/свой вариант:/i.test(val)) {
          val.split(';').forEach((part) => {
            const trimmed = part.trim();
            if (/^свой вариант:/i.test(trimmed)) {
              items.push({ label, text: trimmed });
            }
          });
        }
      });
      if (items.length) out.push({ survey: s, items });
    });
    return out;
  }, [surveys]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(({ survey, items }) => {
      const gName = survey.groupId ? groupMap.get(survey.groupId)?.name || '' : '';
      const hay = [
        survey.child_name,
        survey.parent_name,
        survey.parent_contact,
        survey.sourceFile,
        gName,
        LOCATION_MAP[survey.location]?.name || '',
        ...items.map((it) => `${it.label} ${it.text}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [entries, search, groupMap]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-line rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-kiber-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по тексту комментария, имени, контакту или файлу…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-surface-subtle text-sm text-kiber-ink placeholder:text-kiber-muted focus:outline-none focus:bg-white focus:border-kiber-teal focus:ring-2 focus:ring-kiber-teal/25"
          />
        </div>
        <span className="font-mono text-xs text-kiber-muted tabular-nums whitespace-nowrap">
          Показано {filtered.length} из {entries.length}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-line rounded-xl px-6 py-10 text-center">
          <p className="text-sm text-kiber-muted">
            {entries.length === 0
              ? 'В выбранном срезе нет открытых комментариев и своих вариантов ответов.'
              : 'По вашему запросу комментарии не найдены.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-line rounded-xl divide-y divide-line overflow-hidden">
          {filtered.map(({ survey: r, items }) => {
            const named = isNamedSurvey(r);
            const displayName = getSurveyDisplayName(r);
            const group = r.groupId ? groupMap.get(r.groupId) : undefined;
            const hasContact = !isPlaceholderIdentity(r.parent_contact);

            return (
              <article key={r.id} className="px-6 py-4 space-y-2.5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 text-xs text-kiber-muted">
                      <span className="text-[14px] font-bold text-kiber-ink">
                        {named ? displayName : 'Анонимно'}
                      </span>
                      {!isStrictEmpty(r.child_age) && (
                        <span className="tabular-nums">· {r.child_age} лет</span>
                      )}
                      <span>
                        · {LOCATION_MAP[r.location]?.name || r.location}
                        {group ? ` · ${group.name}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 text-xs text-kiber-muted">
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <FileText className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[260px]">{r.sourceFile}</span>
                      </span>
                      {hasContact && (
                        <span className="font-mono text-kiber-ink-soft">
                          Контакт: {r.parent_contact}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenParent(
                        r.id,
                        filtered.map((item) => item.survey.id)
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-line bg-white hover:border-kiber-teal hover:bg-kiber-teal-soft/40 text-xs font-semibold text-kiber-teal-dark transition-colors whitespace-nowrap shrink-0"
                  >
                    Открыть анкету
                  </button>
                </div>

                <div className="space-y-1.5 pt-1">
                  {items.map((it, idx) => (
                    <div key={`${it.label}_${idx}`} className="text-sm text-kiber-ink leading-relaxed">
                      {it.label !== 'Комментарий' && (
                        <span className="text-xs font-semibold text-kiber-muted mr-1.5">
                          {it.label}:
                        </span>
                      )}
                      <span>{it.text}</span>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
