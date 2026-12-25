/**
 * KAALORA web app (R1.6). SPDX-License-Identifier: AGPL-3.0-only
 * Design from the Google AI Studio export (docs/handoff/AI_STUDIO_REVIEW.md); data from the engine.
 */
import { useEffect, useState } from "react";
import type { Engine } from "@kaalora/engine/engine";
import { AppShell } from "./components/AppShell";
import { CalculationRecordSheet } from "./components/CalculationRecordSheet";
import { CityCompareModal } from "./components/CityCompareModal";
import { MorningCardModal } from "./components/MorningCardModal";
import { loadBrowserEngine } from "./engine/browserEngine";
import { THEME_IDS, useKaalora } from "./hooks/useKaalora";
import type { TabId } from "./i18n/strings";
import { UI_STRINGS } from "./i18n/strings";
import { AnyTimeScreen } from "./screens/AnyTimeScreen";
import { HoraLagnaScreen } from "./screens/HoraLagnaScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { TodayScreen } from "./screens/TodayScreen";

export default function App() {
  const [engine, setEngine] = useState<Engine | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadBrowserEngine().then(
      (e) => {
        if (!cancelled) setEngine(e);
      },
      (e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <main className="min-h-dvh flex flex-col items-center justify-center gap-3 p-6 text-center text-ink">
        <h1 className="font-display text-[24px] font-semibold">{UI_STRINGS.app.loadError.en}</h1>
        <p className="text-[16px]">{UI_STRINGS.app.loadError.mr}</p>
        <p className="font-mono text-[13px] text-ink-muted break-all">{error}</p>
      </main>
    );
  }
  if (!engine) {
    return (
      <main
        className="min-h-dvh flex flex-col items-center justify-center gap-2 p-6 text-center text-ink"
        aria-busy="true"
      >
        <p className="font-display text-[24px] font-semibold tracking-[0.09em]">KAALORA</p>
        <p className="text-[16px] text-ink-muted">
          {UI_STRINGS.app.loading.en} · {UI_STRINGS.app.loading.mr}
        </p>
      </main>
    );
  }
  return <KaaloraApp engine={engine} />;
}

function KaaloraApp({ engine }: { engine: Engine }) {
  const [activeTab, setActiveTab] = useState<TabId>("today");
  const kaalora = useKaalora(engine);

  const handleOpenRecord = () => {
    kaalora.openRecord(activeTab === "anytime" ? "moment" : "day");
  };

  const handleCycleTheme = () => {
    if (kaalora.autoTheme) {
      kaalora.setTheme(THEME_IDS[0] ?? "marigold");
      return;
    }
    const idx = THEME_IDS.indexOf(kaalora.selectedTheme);
    const next = THEME_IDS[idx + 1];
    if (next) kaalora.setTheme(next);
    else kaalora.setAutoTheme(true);
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        language={kaalora.language}
        theme={kaalora.theme}
        autoTheme={kaalora.autoTheme}
        dayPhase={kaalora.dayPhase}
        onCycleTheme={handleCycleTheme}
        onOpenRecord={handleOpenRecord}
      >
        {activeTab === "today" && <TodayScreen state={kaalora} />}
        {activeTab === "hora" && <HoraLagnaScreen state={kaalora} />}
        {activeTab === "anytime" && <AnyTimeScreen state={kaalora} />}
        {activeTab === "settings" && <SettingsScreen state={kaalora} />}
      </AppShell>

      <CalculationRecordSheet
        open={kaalora.recordOpen}
        mode={kaalora.recordMode}
        onModeChange={kaalora.setRecordMode}
        state={kaalora}
        onClose={kaalora.closeRecord}
      />

      <CityCompareModal open={kaalora.compareOpen} onClose={kaalora.closeCompare} state={kaalora} />

      <MorningCardModal open={kaalora.morningCardOpen} onClose={kaalora.closeMorningCard} state={kaalora} />
    </>
  );
}
