import React, {useEffect, useRef, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  Check,
  Database,
  Download,
  Monitor,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  db,
  DEFAULT_SETTINGS,
  exportAllDataAsJson,
  importDataFromJson,
} from '../db/database';
import type {ThemePreference} from '../types/nutrition';
import {getTodayKey} from '../utils/dates';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsViewProps {
  onThemeChange: (theme: ThemePreference) => void;
  onNotify: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  onThemeChange,
  onNotify,
}) => {
  const settings =
    useLiveQuery(() => db.settings.get('default'), []) ?? DEFAULT_SETTINGS;
  const foodsCount = useLiveQuery(() => db.foods.count(), []) ?? 0;
  const logsCount = useLiveQuery(() => db.logs.count(), []) ?? 0;
  const savedMealsCount = useLiveQuery(() => db.savedMeals.count(), []) ?? 0;

  const [calorieGoal, setCalorieGoal] = useState(String(settings.calorieGoal));
  const [proteinGoal, setProteinGoal] = useState(String(settings.proteinGoal));
  const [carbsGoal, setCarbsGoal] = useState(String(settings.carbsGoal));
  const [fatGoal, setFatGoal] = useState(String(settings.fatGoal));
  const [waterGoal, setWaterGoal] = useState(String(settings.waterGoalGlasses));

  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCalorieGoal(String(settings.calorieGoal));
    setProteinGoal(String(settings.proteinGoal));
    setCarbsGoal(String(settings.carbsGoal));
    setFatGoal(String(settings.fatGoal));
    setWaterGoal(String(settings.waterGoalGlasses));
  }, [
    settings.calorieGoal,
    settings.proteinGoal,
    settings.carbsGoal,
    settings.fatGoal,
    settings.waterGoalGlasses,
  ]);

  const estimatedMacroKcal =
    Math.max(0, parseInt(proteinGoal, 10) || 0) * 4 +
    Math.max(0, parseInt(carbsGoal, 10) || 0) * 4 +
    Math.max(0, parseInt(fatGoal, 10) || 0) * 9;

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      ...settings,
      calorieGoal: Math.max(800, parseInt(calorieGoal, 10) || 2100),
      proteinGoal: Math.max(20, parseInt(proteinGoal, 10) || 150),
      carbsGoal: Math.max(20, parseInt(carbsGoal, 10) || 220),
      fatGoal: Math.max(15, parseInt(fatGoal, 10) || 68),
      waterGoalGlasses: Math.max(4, Math.min(20, parseInt(waterGoal, 10) || 8)),
    };
    await db.settings.put(next);
    onNotify('Daily targets updated');
  };

  const handleThemeSelect = async (theme: ThemePreference) => {
    await db.settings.put({...settings, theme});
    onThemeChange(theme);
  };

  const handleExportJson = async () => {
    try {
      const payload = await exportAllDataAsJson();
      const jsonString = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonString], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bite-backup-${getTodayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify('Backup JSON downloaded');
    } catch {
      setImportStatus({
        type: 'error',
        text: 'Could not create backup file.',
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = await importDataFromJson(parsed);
      setImportStatus({
        type: 'success',
        text: `Restored ${result.foodsCount} foods, ${result.logsCount} food logs, and ${result.mealsCount} saved meals.`,
      });
      onNotify('Data restored from backup');
    } catch (err) {
      setImportStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Invalid JSON backup file. No existing data was changed.',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClearLogs = async () => {
    await db.transaction('rw', [db.logs, db.dailyRecords], async () => {
      await db.logs.clear();
      await db.dailyRecords.clear();
    });
    setConfirmClearLogs(false);
    onNotify('Cleared all daily logs and water records');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Settings
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Daily nutrition targets, appearance, offline storage, and JSON backups
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Daily Goals Form */}
        <form
          onSubmit={handleSaveTargets}
          className="lg:col-span-7 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Daily Nutrition Targets
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              Macro calories estimate: {estimatedMacroKcal.toLocaleString()}{' '}
              kcal
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="goal-calories"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
              >
                Daily Calorie Goal (kcal)
              </label>
              <input
                id="goal-calories"
                type="number"
                min="800"
                max="8000"
                inputMode="numeric"
                value={calorieGoal}
                onChange={(e) => setCalorieGoal(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="goal-water"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
              >
                Hydration Goal (8oz glasses)
              </label>
              <input
                id="goal-water"
                type="number"
                min="4"
                max="20"
                inputMode="numeric"
                value={waterGoal}
                onChange={(e) => setWaterGoal(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="goal-protein"
                className="block text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1"
              >
                Protein (g)
              </label>
              <input
                id="goal-protein"
                type="number"
                min="20"
                max="500"
                inputMode="numeric"
                value={proteinGoal}
                onChange={(e) => setProteinGoal(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50"
              />
            </div>

            <div>
              <label
                htmlFor="goal-carbs"
                className="block text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1"
              >
                Carbs (g)
              </label>
              <input
                id="goal-carbs"
                type="number"
                min="20"
                max="700"
                inputMode="numeric"
                value={carbsGoal}
                onChange={(e) => setCarbsGoal(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50"
              />
            </div>

            <div>
              <label
                htmlFor="goal-fat"
                className="block text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1"
              >
                Fats (g)
              </label>
              <input
                id="goal-fat"
                type="number"
                min="15"
                max="300"
                inputMode="numeric"
                value={fatGoal}
                onChange={(e) => setFatGoal(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full sm:w-auto min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            <Check className="h-4 w-4" />
            Save Targets
          </button>
        </form>

        {/* Right Column: Appearance, PWA Install, Data Portability */}
        <div className="lg:col-span-5 space-y-5">
          {/* Appearance */}
          <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-3.5">
            <div>
              <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                Appearance
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Automatically adapts to iOS Light and Dark Mode
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 p-1">
              {[
                {id: 'system' as const, label: 'Auto', icon: Monitor},
                {id: 'light' as const, label: 'Light', icon: Sun},
                {id: 'dark' as const, label: 'Dark', icon: Moon},
              ].map((opt) => {
                const Icon = opt.icon;
                const active = settings.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleThemeSelect(opt.id)}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#1F242D] text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Offline Storage & PWA Install */}
          <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                  Offline App & Storage
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  100% local IndexedDB database — no account or cloud required
                </p>
              </div>
              <Database className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            </div>

            <div className="text-xs text-zinc-600 dark:text-zinc-300 tabular-nums">
              {foodsCount} foods cached · {logsCount} logged entries ·{' '}
              {savedMealsCount} saved meals
            </div>

            <div className="flex flex-wrap gap-2">
              <PWAInstallButton alwaysShowGuideOption />
            </div>
          </section>

          {/* Backup & Restore (JSON) */}
          <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                Data Portability
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Save local JSON backups to your iPhone Files app or restore an
                earlier snapshot
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-xl bg-zinc-950 dark:bg-zinc-100 px-4 text-sm font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                Backup / Export (JSON)
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                <Upload className="h-4 w-4" />
                Restore Data
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Restore JSON backup file"
              />
            </div>

            {importStatus && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm ${
                  importStatus.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {importStatus.text}
              </div>
            )}

            {/* Reset daily logs (inline two-step confirmation) */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
              {!confirmClearLogs ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearLogs(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear daily food & hydration logs
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 p-3">
                  <span className="text-xs font-medium text-rose-800 dark:text-rose-200">
                    Delete all logged entries? (Food library stays intact)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClearLogs(false)}
                      className="min-h-[38px] rounded-lg px-3 text-xs font-medium text-zinc-600 dark:text-zinc-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleClearLogs}
                      className="min-h-[38px] rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Confirm Clear
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
