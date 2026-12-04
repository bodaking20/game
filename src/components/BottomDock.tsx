import React from 'react';
import { Armchair, Car, ClipboardList, Coffee, Map, MessageSquare, Users } from 'lucide-react';
import type { CustomerEntity } from '../game/types';

export type ActivePanel =
  | 'menu'
  | 'staff'
  | 'expansion'
  | 'neighborhood_board'
  | 'secret_kitchen'
  | 'map'
  | 'branches'
  | 'npcs'
  | 'story'
  | 'celebrities'
  | 'events'
  | 'antiques'
  | 'talents'
  | 'season_pass'
  | 'notifications'
  | 'settings'
  | 'weather'
  | 'reports'
  | 'storyboard_gallery'
  | 'inventory'
  | 'research'
  | null;

interface BottomDockProps {
  activePanel: ActivePanel;
  isMobileLayout: boolean;
  onSelectPanel: (panel: ActivePanel) => void;
  unpaidWages: number;
  readyBoardOrdersCount?: number;
  mistakeCustomers: CustomerEntity[];
  onFixMistake: (customerId: string) => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  activePanel,
  isMobileLayout,
  onSelectPanel,
  unpaidWages,
  readyBoardOrdersCount = 0,
  mistakeCustomers,
  onFixMistake,
}) => {
  const buttons: {
    id: Exclude<
      ActivePanel,
      | null
      | 'story'
      | 'celebrities'
      | 'events'
      | 'antiques'
      | 'talents'
      | 'season_pass'
      | 'secret_kitchen'
      | 'notifications'
      | 'settings'
      | 'weather'
      | 'reports'
      | 'storyboard_gallery'
      | 'inventory'
      | 'research'
    >;
    label: string;
    shortLabel: string;
    testId?: string;
    icon: React.ReactNode;
    alert?: boolean;
    badgeCount?: number;
  }[] = [
    {
      id: 'menu',
      label: 'المنيو والتسعير',
      shortLabel: 'المنيو',
      icon: <Coffee className={isMobileLayout ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />,
    },
    {
      id: 'staff',
      label: 'الموظفين',
      shortLabel: 'الطاقم',
      icon: <Users className={isMobileLayout ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />,
      alert: unpaidWages > 0,
    },
    {
      id: 'expansion',
      label: 'التوسع والفرش',
      shortLabel: 'الفرش',
      icon: <Armchair className={isMobileLayout ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />,
    },
    {
      id: 'neighborhood_board',
      label: 'طلبات الحي',
      shortLabel: 'الطلبات',
      testId: 'open-neighborhood-board',
      icon: <ClipboardList className={isMobileLayout ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />,
      badgeCount: readyBoardOrdersCount,
    },
    {
      id: 'map',
      label: 'خريطة القاهرة',
      shortLabel: 'الخريطة',
      icon: <Map className={isMobileLayout ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />,
    },
    {
      id: 'branches',
      label: 'الفروع والعربيات',
      shortLabel: 'الفروع',
      icon: <Car className={isMobileLayout ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />,
    },
    {
      id: 'npcs',
      label: 'أهل الحي',
      shortLabel: 'الحي',
      icon: <MessageSquare className={isMobileLayout ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />,
    },
  ];

  if (isMobileLayout) {
    return (
      <div className="fixed bottom-0 inset-x-0 z-20 pointer-events-none flex flex-col items-stretch">
        {/* Accessible Quick-Fix Mistake Banner above mobile tab bar */}
        {mistakeCustomers.length > 0 && (
          <div className="pointer-events-auto px-2.5 pb-2 flex flex-wrap items-center justify-center gap-1.5">
            {mistakeCustomers.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onFixMistake(c.id)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#991b1b] active:bg-[#b91c1c] border-2 border-[#fde047] text-[#fffbeb] font-bold text-xs shadow-[0_6px_20px_rgba(153,27,27,0.65)] active:scale-95 transition-transform cursor-pointer"
              >
                ابعت الصبي لـ {c.name} ({c.bubbleText})
              </button>
            ))}
          </div>
        )}

        {/* Edge-to-Edge 7-Column Thumb-Zone Bottom Tab Bar */}
        <nav
          aria-label="أدوات إدارة القهوة"
          data-testid="mobile-bottom-tabs"
          className="pointer-events-auto w-full grid grid-cols-7 bg-[#1b120d]/95 border-t border-[#c89b3c]/45 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.55)]"
        >
          {buttons.map((btn) => {
            const isActive = activePanel === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                data-testid={btn.testId}
                onClick={() => onSelectPanel(isActive ? null : btn.id)}
                className={`relative min-h-[54px] py-1.5 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#fde68a] ${
                  isActive
                    ? 'bg-[#d49b38] text-[#1a110b]'
                    : 'bg-transparent active:bg-[#2c1e16] text-[#f0e2ca]'
                }`}
              >
                {btn.icon}
                <span className="leading-none whitespace-nowrap">{btn.shortLabel}</span>
                {btn.alert && !isActive && (
                  <span
                    aria-label="تنبيه يومية مستحقة"
                    className="absolute top-1 left-1 w-4 h-4 rounded-sm bg-[#dc2626] text-white text-[9.5px] font-extrabold flex items-center justify-center"
                  >
                    !
                  </span>
                )}
                {(btn.badgeCount ?? 0) > 0 && !isActive && (
                  <span
                    aria-label={`${btn.badgeCount} طلب جاهز للتسليم`}
                    className="absolute top-1 left-1 min-w-[16px] h-4 px-1 rounded-sm bg-[#22c55e] text-[#052e16] text-[9.5px] font-extrabold flex items-center justify-center tabular-nums"
                  >
                    {btn.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 inset-x-0 z-20 pointer-events-none p-3 md:p-4 flex flex-col items-center gap-2.5">
      {/* Accessible Quick-Fix Mistake Banner (complements direct canvas clicks on the customer bubble) */}
      {mistakeCustomers.length > 0 && (
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          {mistakeCustomers.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onFixMistake(c.id)}
              className="px-4 py-2 rounded-lg bg-[#991b1b] hover:bg-[#b91c1c] border-2 border-[#fde047] text-[#fffbeb] font-bold text-sm shadow-[0_6px_20px_rgba(153,27,27,0.65)] transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              ابعت الصبي لـ {c.name} ({c.bubbleText})
            </button>
          ))}
        </div>
      )}

      {/* Primary Action Strip */}
      <nav
        aria-label="أدوات إدارة القهوة"
        className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-xl bg-[#211610]/95 border border-[#c89b3c]/45 shadow-[0_10px_28px_rgba(0,0,0,0.55)] max-w-full overflow-x-auto"
      >
        {buttons.map((btn) => {
          const isActive = activePanel === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              data-testid={btn.testId}
              onClick={() => onSelectPanel(isActive ? null : btn.id)}
              className={`relative flex items-center gap-2 px-3 sm:px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#fde68a] ${
                isActive
                  ? 'bg-[#d49b38] text-[#1a110b]'
                  : 'bg-[#2c1e16] hover:bg-[#3a281d] text-[#f5ebd8]'
              }`}
            >
              {btn.icon}
              <span>{btn.label}</span>
              {btn.alert && !isActive && (
                <span className="text-[10px] font-extrabold text-[#fca5a5]">!</span>
              )}
              {(btn.badgeCount ?? 0) > 0 && !isActive && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-[#22c55e] text-[#052e16] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {btn.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
