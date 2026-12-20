import {
  AlertTriangle,
  BarChart3,
  CheckSquare,
  FolderKanban,
  LayoutGrid,
  MessageSquare,
  Sparkles,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import logoUrl from '../assets/kiberone-logo.jpg';
import type { TabId } from '../types';

interface NavItem {
  id: TabId;
  label: string;
  icon: ReactNode;
  badge?: number;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  riskCount,
  openRisksTotal,
  commentsCount,
  parentsCount,
  groupsCount,
  happyPct,
  extraYesPct,
  planDone,
  planTotal,
}: {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  riskCount: number;
  openRisksTotal: number;
  commentsCount: number;
  parentsCount: number;
  groupsCount: number;
  happyPct: number;
  extraYesPct: number;
  planDone: number;
  planTotal: number;
}) {
  const navItems: NavItem[] = [
    { id: 'overview', label: 'Обзор', icon: <LayoutGrid className="w-[18px] h-[18px]" /> },
    {
      id: 'groups',
      label: 'Группы и локации',
      icon: <FolderKanban className="w-[18px] h-[18px]" />,
      badge: groupsCount > 0 ? groupsCount : undefined,
    },
    {
      id: 'parents',
      label: 'Анкеты',
      icon: <Users className="w-[18px] h-[18px]" />,
      badge: parentsCount > 0 ? parentsCount : undefined,
    },
    {
      id: 'problems',
      label: 'Проблемы',
      icon: <AlertTriangle className="w-[18px] h-[18px]" />,
      badge: riskCount > 0 ? riskCount : undefined,
    },
    {
      id: 'comments',
      label: 'Комментарии',
      icon: <MessageSquare className="w-[18px] h-[18px]" />,
      badge: commentsCount > 0 ? commentsCount : undefined,
    },
    { id: 'plan', label: 'План действий', icon: <CheckSquare className="w-[18px] h-[18px]" /> },
    { id: 'charts', label: 'Графики', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
    { id: 'ai', label: 'Для ИИ', icon: <Sparkles className="w-[18px] h-[18px]" /> },
  ];

  return (
    <aside className="hidden lg:flex w-[256px] shrink-0 flex-col bg-gradient-to-b from-[#202b34] via-[#194656] to-[#0f646d] text-white sticky top-0 h-screen overflow-y-auto px-4 py-5 select-none">
      {/* Brand mark */}
      <div className="bg-white rounded-xl px-4 py-2.5 flex items-center justify-center mb-6 shadow-sm">
        <img
          src={logoUrl}
          alt="KIBERone"
          className="h-9 w-auto object-contain"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="text-[11px] font-semibold tracking-wide text-white/55 px-3 mb-2">
        Разделы
      </div>

      <nav className="flex flex-col gap-1" aria-label="Разделы аналитики">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          const isRisk = item.id === 'problems' && (item.badge ?? 0) > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`group flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiber-teal ${
                active
                  ? 'bg-kiber-teal/25 text-white font-semibold'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              <span className={active ? 'text-kiber-teal' : 'text-white/65 group-hover:text-white'}>
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`ml-auto font-mono text-[11px] font-semibold tabular-nums ${
                    isRisk ? 'text-[#FCA5A5]' : 'text-white/60'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* School Pulse Summary */}
      <div className="mt-auto pt-6">
        <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-2.5">
          <div className="text-[11px] font-semibold tracking-wide text-white/65">
            Пульс школы
          </div>

          {parentsCount > 0 ? (
            <>
              <div className="space-y-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => onSelectTab('overview')}
                  className="w-full flex items-center justify-between gap-2 px-2 py-1.5 -mx-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <span className="text-white/80">Интерес детей</span>
                  <span className="font-mono font-bold tabular-nums text-[#86EFAC]">
                    {happyPct}%
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTab('problems')}
                  className="w-full flex items-center justify-between gap-2 px-2 py-1.5 -mx-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <span className="text-white/80">Открытых рисков</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      openRisksTotal > 0 ? 'text-[#FCA5A5]' : 'text-white'
                    }`}
                  >
                    {openRisksTotal}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTab('charts')}
                  className="w-full flex items-center justify-between gap-2 px-2 py-1.5 -mx-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <span className="text-white/80">Спрос 2 раза/нед.</span>
                  <span className="font-mono font-bold tabular-nums text-[#FDE68A]">
                    {extraYesPct}%
                  </span>
                </button>
              </div>

              <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[11px] text-white/75 tabular-nums">
                <span>Анкет: {parentsCount}</span>
                {groupsCount > 0 && <span>Групп: {groupsCount}</span>}
              </div>

              {planDone > 0 && planTotal > 0 && (
                <button
                  type="button"
                  onClick={() => onSelectTab('plan')}
                  className="w-full text-left text-[11px] text-kiber-teal hover:underline font-medium tabular-nums"
                >
                  План: {planDone} из {planTotal} шагов
                </button>
              )}
            </>
          ) : (
            <p className="text-xs text-white/65 leading-snug">
              Загрузите анкеты, чтобы увидеть показатели школы.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}

export function MobileNav({
  activeTab,
  onSelectTab,
}: {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}) {
  const items: Array<{ id: TabId; label: string }> = [
    { id: 'overview', label: 'Обзор' },
    { id: 'groups', label: 'Группы' },
    { id: 'parents', label: 'Анкеты' },
    { id: 'problems', label: 'Проблемы' },
    { id: 'comments', label: 'Комментарии' },
    { id: 'plan', label: 'План' },
    { id: 'charts', label: 'Графики' },
    { id: 'ai', label: 'Для ИИ' },
  ];

  return (
    <nav
      className="flex lg:hidden items-center gap-1.5 px-4 py-2 bg-white border-b border-line overflow-x-auto"
      aria-label="Разделы"
    >
      {items.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
              active
                ? 'bg-kiber-ink text-white'
                : 'text-kiber-ink-soft hover:bg-canvas hover:text-kiber-ink'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
