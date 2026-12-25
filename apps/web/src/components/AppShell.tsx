import type { ReactNode } from "react";
import { CalendarDays, Clock, Info, Settings, Share2, Sunrise } from "lucide-react";
import type { Language, TabId } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";
import { KaaloraMonogram } from "./KaaloraMonogram";
import { MotifDefs, OrnamentBand, SideVines, Toran } from "./Ornaments";

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  language: Language;
  onOpenRecord: () => void;
  onOpenMorningCard: () => void;
  children: ReactNode;
}

const TAB_ITEMS: Array<{ id: TabId; Icon: typeof Sunrise }> = [
  { id: "today", Icon: Sunrise },
  { id: "hora", Icon: Clock },
  { id: "anytime", Icon: CalendarDays },
  { id: "settings", Icon: Settings },
];

export function AppShell({
  activeTab,
  onSelectTab,
  language,
  onOpenRecord,
  onOpenMorningCard,
  children,
}: AppShellProps) {
  return (
    <div className="relative min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col text-ink">
      <MotifDefs />
      <SideVines />
      <Toran />
      {/* Masthead: stays at the top while the page scrolls */}
      <header className="sticky top-0 z-30 shrink-0 bg-paper/95 backdrop-blur-sm border-b border-rule-strong">
        <div className="mx-auto flex h-[60px] lg:h-[66px] w-full max-w-7xl items-center justify-between gap-4 px-6 sm:px-8 lg:gap-8">
          {/* Showcased KAALORA wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab("today")}
            className="flex items-center gap-3 shrink-0 cursor-pointer min-h-[48px] group"
          >
            <KaaloraMonogram size={36} />
            <div className="flex flex-col items-start leading-none">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-[24px] lg:text-[30px] font-semibold tracking-[0.09em] text-ink group-hover:text-saffron transition-colors">
                  KAALORA
                </span>
                <span className="hidden sm:inline text-[15px] font-semibold text-saffron">कालोरा</span>
              </div>
              <span className="hidden lg:block text-[11px] font-medium tracking-[0.14em] text-ink-muted mt-0.5">
                {UI_STRINGS.extras.brandKicker[language]}
              </span>
            </div>
          </button>

          {/* Desktop clean typographic nav with flowing underline */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {TAB_ITEMS.map(({ id, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? "page" : undefined}
                  className={`flow-btn relative min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? "bg-pop text-pop-ink" : "text-ink-muted hover:text-ink hover:bg-paper-soft/60"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{UI_STRINGS.tabs[id][language]}</span>
                </button>
              );
            })}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenMorningCard}
              aria-label={UI_STRINGS.extras.morningCardAria[language]}
              title={UI_STRINGS.extras.morningCardAria[language]}
              className="flow-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full flow-tint text-ink px-3 hover:bg-paper-soft cursor-pointer"
            >
              <Share2 className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenRecord}
              aria-label={UI_STRINGS.common.infoAria[language]}
              title={UI_STRINGS.record.title[language]}
              className="flow-btn flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full flow-tint text-ink px-3.5 hover:bg-paper-soft cursor-pointer"
            >
              <Info className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline text-[13px] font-semibold whitespace-nowrap">
                {UI_STRINGS.record.title[language]}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main
        key={activeTab}
        className="animate-k-enter relative z-10 flex-1 min-h-0 mx-auto w-full max-w-7xl px-6 sm:px-8 pt-4 pb-36 lg:py-4 lg:overflow-y-auto flex flex-col"
      >
        {children}
      </main>

      {/* Desktop: lotus and kalash border closes the page */}
      <OrnamentBand className="hidden lg:block" />

      {/* Phone and tablet: lotus and kalash border over a kumkum tab bar */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-paper print:hidden"
      >
        <OrnamentBand />
        <div className="grid grid-cols-4 gap-1 px-2 pt-1.5 pb-safe bg-saffron">
          {TAB_ITEMS.map(({ id, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? "page" : undefined}
                className={`flow-btn flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 cursor-pointer ${
                  active ? "bg-pop text-pop-ink" : "text-accent-contrast hover:bg-saffron-deep"
                }`}
              >
                <Icon
                  className="h-[19px] w-[19px] shrink-0"
                  strokeWidth={active ? 2.4 : 1.9}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold leading-tight whitespace-nowrap truncate max-w-full">
                  {UI_STRINGS.tabs[id][language]}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
