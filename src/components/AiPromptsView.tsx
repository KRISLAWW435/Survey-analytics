import { Copy, Check } from 'lucide-react';
import { useState } from 'react';
import type { PromptCardData } from '../lib/analytics';

export function AiPromptsView({
  prompts,
  onCopy,
}: {
  prompts: PromptCardData[];
  onCopy: (text: string) => void;
}) {
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const togglePreview = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = (p: PromptCardData) => {
    onCopy(p.text);
    setCopiedId(p.id);
    setTimeout(() => {
      setCopiedId((cur) => (cur === p.id ? null : cur));
    }, 1800);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-line rounded-xl px-6 py-4">
        <h2 className="text-[15px] font-bold text-kiber-ink">Готовые запросы для ИИ</h2>
        <p className="text-xs text-kiber-muted mt-0.5">
          Все данные обезличены — без имён детей и контактов родителей. Учитывается текущий фильтр локации и группы.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {prompts.map((p) => {
          const open = openIds.has(p.id);
          const copied = copiedId === p.id;
          return (
            <article key={p.id} className="bg-white border border-line rounded-xl p-5 flex flex-col gap-3">
              <div>
                <h3 className="text-[15px] font-bold text-kiber-ink">{p.title}</h3>
                <p className="text-[13px] text-kiber-ink-soft mt-1 leading-relaxed">{p.goal}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopy(p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-kiber-teal-dark hover:bg-[#036d72] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Скопировано' : 'Скопировать запрос'}
                </button>
                <button
                  type="button"
                  onClick={() => togglePreview(p.id)}
                  className="px-3.5 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-kiber-ink text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {open ? 'Скрыть текст' : 'Показать текст'}
                </button>
              </div>

              {open && (
                <pre className="mt-1 p-3.5 rounded-lg bg-surface-subtle border border-line text-[11.5px] leading-relaxed text-kiber-ink-soft whitespace-pre-wrap max-h-60 overflow-y-auto font-mono">
                  {p.text}
                </pre>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
