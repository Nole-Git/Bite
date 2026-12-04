import React, {useCallback, useEffect, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  BarChart3,
  BookOpen,
  CalendarCheck2,
  Plus,
  ScanBarcode,
  Settings,
  WifiOff,
} from 'lucide-react';
import {db, DEFAULT_SETTINGS, ensureDatabaseSeeded} from './db/database';
import {useOnlineStatus} from './hooks/usePWA';
import type {MealType, ThemePreference} from './types/nutrition';
import {getTodayKey} from './utils/dates';
import {DashboardView} from './components/DashboardView';
import {FoodLibraryView} from './components/FoodLibraryView';
import {LogFoodModal} from './components/LogFoodModal';
import {SettingsView} from './components/SettingsView';
import {TrendsView} from './components/TrendsView';

type AppTab = 'today' | 'library' | 'trends' | 'settings';

const NAV_ITEMS: {id: AppTab; label: string; shortLabel: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'today', label: 'Today', shortLabel: 'Today', icon: CalendarCheck2},
  {id: 'library', label: 'Food Library', shortLabel: 'Library', icon: BookOpen},
  {id: 'trends', label: 'Trends', shortLabel: 'Trends', icon: BarChart3},
  {id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings},
];

function applyThemeToDocument(theme: ThemePreference) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = theme === 'dark' || (theme === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldBeDark);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [dbReady, setDbReady] = useState(false);

  // Log Food Modal state
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logModalMeal, setLogModalMeal] = useState<MealType>('breakfast');
  const [logModalTab, setLogModalTab] = useState<
    'search' | 'scan' | 'meals' | 'quick' | 'custom'
  >('search');

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const isOnline = useOnlineStatus();

  const settings =
    useLiveQuery(() => db.settings.get('default'), []) ?? DEFAULT_SETTINGS;

  // Seed IndexedDB once on first launch
  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded()
      .then(() => {
        if (active) setDbReady(true);
      })
      .catch(() => {
        if (active) setDbReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Apply and watch theme preference (System / Light / Dark)
  useEffect(() => {
    applyThemeToDocument(settings.theme);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (settings.theme === 'system') {
        applyThemeToDocument('system');
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [settings.theme]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  const openLogModal = useCallback(
    (
      meal: MealType = 'breakfast',
      tab: 'search' | 'scan' | 'meals' | 'quick' | 'custom' = 'search'
    ) => {
      setLogModalMeal(meal);
      setLogModalTab(tab);
      setLogModalOpen(true);
    },
    []
  );

  return (
    <div className="min-h-[100dvh] bg-[#F5F6F8] dark:bg-[#0B0D10] text-zinc-950 dark:text-zinc-50 flex flex-col">
      {/* Top Bar: Clean 3-Zone Contract on Desktop, Compact Safe-Area Header on Mobile */}
      <header className="sticky top-0 z-30 pt-safe bg-[#F5F6F8]/88 dark:bg-[#0B0D10]/88 backdrop-blur-md border-b border-zinc-200/70 dark:border-zinc-800/80">
        <div className="mx-auto flex h-[52px] lg:h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand wordmark (single text element) */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0"
          >
            Bite
          </button>

          {/* Zone 2: Desktop 4 clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-400"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-zinc-950 dark:text-zinc-50 font-semibold'
                      : 'hover:text-zinc-950 dark:hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openLogModal('snacks', 'scan')}
              aria-label="Scan barcode"
              className="lg:hidden flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
            >
              <ScanBarcode className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => openLogModal('breakfast', 'search')}
              className="inline-flex min-h-[40px] lg:min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 lg:px-4 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Log Food
            </button>
          </div>
        </div>
      </header>

      {/* Non-intrusive Offline Banner when disconnected */}
      {!isOnline && (
        <div
          role="status"
          className="bg-amber-500/12 dark:bg-amber-500/15 border-b border-amber-500/20 px-4 py-2 text-center text-xs font-medium text-amber-800 dark:text-amber-200"
        >
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            Offline mode — all logs, cached barcodes, and foods save locally on
            this device.
          </span>
        </div>
      )}

      {/* Main Content Canvas */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pt-5 pb-nav-safe lg:pb-12">
        {!dbReady ? (
          <div className="py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Preparing your offline nutrition database…
          </div>
        ) : activeTab === 'today' ? (
          <DashboardView
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onOpenLogModal={openLogModal}
          />
        ) : activeTab === 'library' ? (
          <FoodLibraryView
            selectedDate={selectedDate}
            onOpenScanner={() => openLogModal('snacks', 'scan')}
            onNotify={showToast}
          />
        ) : activeTab === 'trends' ? (
          <TrendsView />
        ) : (
          <SettingsView
            onThemeChange={applyThemeToDocument}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Sticky Bottom Navigation Bar (Mobile & Tablet, 44px+ tap targets + safe area) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-white/92 dark:bg-[#12151B]/92 backdrop-blur-md border-t border-zinc-200/80 dark:border-zinc-800/90"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 items-center px-2 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                <Icon
                  className={`h-[21px] w-[21px] ${
                    active ? 'stroke-[2.3]' : 'stroke-[1.8]'
                  }`}
                />
                <span className="text-[11px] font-medium leading-none tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Food Logging & Barcode Scanner Modal */}
      <LogFoodModal
        isOpen={logModalOpen}
        date={selectedDate}
        initialMeal={logModalMeal}
        initialTab={logModalTab}
        onClose={() => setLogModalOpen(false)}
        onLogged={showToast}
      />

      {/* Action Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-zinc-950 dark:bg-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-medium text-white dark:text-zinc-950 shadow-lg whitespace-nowrap max-w-[90vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
