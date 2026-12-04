import React, {useMemo, useRef, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Minus,
  Pencil,
  Plus,
  ScanBarcode,
  Trash2,
  X,
} from 'lucide-react';
import {
  db,
  DEFAULT_SETTINGS,
  toggleHabitForDate,
  updateWaterGlasses,
} from '../db/database';
import type {FoodLogEntry, MealType} from '../types/nutrition';
import {
  formatDisplayDate,
  formatFullSubDate,
  formatWeekdayShort,
  getRecentDateKeys,
  getTodayKey,
  parseDateKey,
  shiftDateKey,
} from '../utils/dates';

interface DashboardViewProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onOpenLogModal: (
    meal: MealType,
    tab?: 'search' | 'scan' | 'meals' | 'quick' | 'custom'
  ) => void;
}

const MEAL_SECTIONS: {id: MealType; title: string; emptyHint: string}[] = [
  {id: 'breakfast', title: 'Breakfast', emptyHint: 'Log breakfast'},
  {id: 'lunch', title: 'Lunch', emptyHint: 'Log lunch'},
  {id: 'dinner', title: 'Dinner', emptyHint: 'Log dinner'},
  {id: 'snacks', title: 'Snacks', emptyHint: 'Log a snack'},
];

const round1 = (n: number) => Math.round(n * 10) / 10;

export const DashboardView: React.FC<DashboardViewProps> = ({
  selectedDate,
  onSelectDate,
  onOpenLogModal,
}) => {
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const [editingHabits, setEditingHabits] = useState(false);
  const [newHabitLabel, setNewHabitLabel] = useState('');

  const settings =
    useLiveQuery(() => db.settings.get('default'), []) ?? DEFAULT_SETTINGS;

  const dayLogs =
    useLiveQuery(
      () => db.logs.where('date').equals(selectedDate).sortBy('createdAt'),
      [selectedDate]
    ) ?? [];

  const dailyRecord = useLiveQuery(
    () => db.dailyRecords.get(selectedDate),
    [selectedDate]
  );

  // Build 7-day strip anchored so selectedDate is visible
  const todayKey = getTodayKey();
  const weekDates = useMemo(() => {
    const anchor = selectedDate > todayKey ? selectedDate : todayKey;
    const recent = getRecentDateKeys(7, anchor);
    if (recent.includes(selectedDate)) return recent;
    return getRecentDateKeys(7, shiftDateKey(selectedDate, 3));
  }, [selectedDate, todayKey]);

  const weekCaloriesMap = useLiveQuery(async () => {
    if (weekDates.length === 0) return {} as Record<string, number>;
    const start = weekDates[0];
    const end = weekDates[weekDates.length - 1];
    const entries = await db.logs
      .where('date')
      .between(start, end, true, true)
      .toArray();
    const map: Record<string, number> = {};
    for (const e of entries) {
      map[e.date] = (map[e.date] ?? 0) + e.calories;
    }
    return map;
  }, [weekDates]) ?? {};

  const totals = useMemo(() => {
    return dayLogs.reduce(
      (acc, entry) => ({
        calories: acc.calories + entry.calories,
        protein: acc.protein + entry.protein,
        carbs: acc.carbs + entry.carbs,
        fat: acc.fat + entry.fat,
      }),
      {calories: 0, protein: 0, carbs: 0, fat: 0}
    );
  }, [dayLogs]);

  const logsByMeal = useMemo(() => {
    const grouped: Record<MealType, FoodLogEntry[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snacks: [],
    };
    for (const entry of dayLogs) {
      grouped[entry.meal].push(entry);
    }
    return grouped;
  }, [dayLogs]);

  const remainingCalories = settings.calorieGoal - totals.calories;
  const isOverGoal = remainingCalories < 0;
  const calorieRatio = Math.min(
    1,
    settings.calorieGoal > 0 ? totals.calories / settings.calorieGoal : 0
  );

  // SVG Ring geometry
  const ringSize = 156;
  const strokeWidth = 13;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - calorieRatio);

  const waterGlasses = dailyRecord?.waterGlasses ?? 0;
  const waterOz = waterGlasses * 8;
  const completedHabits = dailyRecord?.completedHabitIds ?? [];

  const handleDeleteLog = async (id?: number) => {
    if (!id) return;
    await db.logs.delete(id);
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newHabitLabel.trim();
    if (!label) return;
    const nextHabits = [
      ...settings.habits,
      {id: `habit-${Date.now()}`, label},
    ];
    await db.settings.put({...settings, habits: nextHabits});
    setNewHabitLabel('');
  };

  const handleRemoveHabit = async (habitId: string) => {
    const nextHabits = settings.habits.filter((h) => h.id !== habitId);
    await db.settings.put({...settings, habits: nextHabits});
  };

  const openNativeDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;
    if ('showPicker' in input && typeof input.showPicker === 'function') {
      try {
        input.showPicker();
        return;
      } catch {
        // Fallback to focus/click
      }
    }
    input.focus();
    input.click();
  };

  return (
    <div className="space-y-5">
      {/* Date Switcher Header */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
              {formatDisplayDate(selectedDate)}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {formatFullSubDate(selectedDate)}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {selectedDate !== todayKey && (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="min-h-[44px] rounded-xl px-3 text-xs sm:text-sm font-semibold text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50 transition-colors whitespace-nowrap"
              >
                Today
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectDate(shiftDateKey(selectedDate, -1))}
              aria-label="Previous day"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={openNativeDatePicker}
                aria-label="Choose date from calendar"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors"
              >
                <Calendar className="h-4 w-4" />
              </button>
              <input
                ref={dateInputRef}
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) onSelectDate(e.target.value);
                }}
                aria-label="Pick calendar date"
                className="sr-only"
              />
            </div>

            <button
              type="button"
              onClick={() => onSelectDate(shiftDateKey(selectedDate, 1))}
              aria-label="Next day"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 7-Day Horizontal Selector Strip */}
        <div className="grid grid-cols-7 gap-1.5">
          {weekDates.map((dk) => {
            const active = dk === selectedDate;
            const dayNum = parseDateKey(dk).getDate();
            const cals = weekCaloriesMap[dk] ?? 0;
            const hasLogs = cals > 0;
            const onTarget =
              hasLogs &&
              cals >= settings.calorieGoal * 0.8 &&
              cals <= settings.calorieGoal * 1.1;

            return (
              <button
                key={dk}
                type="button"
                onClick={() => onSelectDate(dk)}
                className={`flex min-h-[58px] flex-col items-center justify-center rounded-2xl transition-colors ${
                  active
                    ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'bg-white dark:bg-[#15181E] border border-zinc-200/70 dark:border-zinc-800/90 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/70'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    active
                      ? 'text-zinc-300 dark:text-zinc-600'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {formatWeekdayShort(dk)}
                </span>
                <span className="mt-0.5 text-sm font-bold tabular-nums">
                  {dayNum}
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-1 h-1 w-4 rounded-full ${
                    !hasLogs
                      ? 'bg-transparent'
                      : onTarget
                      ? active
                        ? 'bg-emerald-400 dark:bg-emerald-600'
                        : 'bg-emerald-500'
                      : active
                      ? 'bg-zinc-400 dark:bg-zinc-500'
                      : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Responsive 12-Col Grid on Desktop, Single-Column Flow on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (5 cols): Calories Ring, Macros, Water, Habits */}
        <div className="lg:col-span-5 space-y-5">
          {/* Focal Anchor: Daily Calorie Progress Ring & Macro Breakdown */}
          <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                  Daily Energy
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  Goal {settings.calorieGoal.toLocaleString()} kcal
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLogModal('snacks', 'scan')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/15 px-3.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/15 dark:hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
              >
                <ScanBarcode className="h-4 w-4" />
                Scan
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* SVG Progress Ring */}
              <div className="relative flex shrink-0 items-center justify-center">
                <svg
                  width={ringSize}
                  height={ringSize}
                  viewBox={`0 0 ${ringSize} ${ringSize}`}
                  className="-rotate-90"
                  role="img"
                  aria-label={`${totals.calories} of ${settings.calorieGoal} calories consumed`}
                >
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    className="text-zinc-100 dark:text-zinc-800/90"
                  />
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className={`transition-[stroke-dashoffset] duration-300 ease-out ${
                      isOverGoal
                        ? 'text-rose-500'
                        : 'text-emerald-500 dark:text-emerald-400'
                    }`}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                  <span className="text-3xl font-extrabold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
                    {Math.abs(remainingCalories).toLocaleString()}
                  </span>
                  <span
                    className={`text-xs font-medium mt-0.5 ${
                      isOverGoal
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {isOverGoal ? 'kcal over' : 'kcal left'}
                  </span>
                </div>
              </div>

              {/* Consumed vs Goal Metrics */}
              <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-1 gap-3">
                <div className="flex sm:flex-col justify-between sm:justify-start border-b sm:border-b border-zinc-100 dark:border-zinc-800/80 pb-2.5">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Consumed
                  </span>
                  <span className="text-xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                    {totals.calories.toLocaleString()}{' '}
                    <span className="text-xs font-normal text-zinc-400">
                      kcal
                    </span>
                  </span>
                </div>
                <div className="flex sm:flex-col justify-between sm:justify-start pb-1">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Progress
                  </span>
                  <span className="text-xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                    {settings.calorieGoal > 0
                      ? Math.round((totals.calories / settings.calorieGoal) * 100)
                      : 0}
                    %{' '}
                    <span className="text-xs font-normal text-zinc-400">
                      of goal
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Macro Progress Bars */}
            <div className="space-y-3.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
              {[
                {
                  label: 'Protein',
                  value: round1(totals.protein),
                  goal: settings.proteinGoal,
                  barClass: 'bg-blue-600 dark:bg-blue-500',
                  labelClass: 'text-blue-700 dark:text-blue-400',
                },
                {
                  label: 'Carbs',
                  value: round1(totals.carbs),
                  goal: settings.carbsGoal,
                  barClass: 'bg-amber-500 dark:bg-amber-400',
                  labelClass: 'text-amber-700 dark:text-amber-400',
                },
                {
                  label: 'Fats',
                  value: round1(totals.fat),
                  goal: settings.fatGoal,
                  barClass: 'bg-rose-500 dark:bg-rose-400',
                  labelClass: 'text-rose-700 dark:text-rose-400',
                },
              ].map((macro) => {
                const pct =
                  macro.goal > 0
                    ? Math.min(100, Math.round((macro.value / macro.goal) * 100))
                    : 0;
                return (
                  <div key={macro.label} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className={`font-semibold ${macro.labelClass}`}>
                        {macro.label}
                      </span>
                      <span className="tabular-nums text-xs text-zinc-600 dark:text-zinc-300">
                        <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
                          {macro.value}g
                        </strong>{' '}
                        / {macro.goal}g · {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${macro.barClass}`}
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Water Intake Tracker */}
          <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
                  <Droplets className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                    Hydration
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {waterGlasses} / {settings.waterGoalGlasses} glasses ·{' '}
                    {waterOz} oz
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateWaterGlasses(selectedDate, -1)}
                  disabled={waterGlasses <= 0}
                  aria-label="Remove one glass of water"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => updateWaterGlasses(selectedDate, 1)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 text-sm font-semibold text-white hover:bg-sky-700 active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  1 Glass (8oz)
                </button>
              </div>
            </div>

            {/* Glass Step Indicators */}
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${Math.min(
                  12,
                  Math.max(4, settings.waterGoalGlasses)
                )}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({length: Math.min(12, Math.max(4, settings.waterGoalGlasses))}).map(
                (_, i) => {
                  const filled = i < waterGlasses;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        updateWaterGlasses(
                          selectedDate,
                          filled && i + 1 === waterGlasses
                            ? -1
                            : i + 1 - waterGlasses
                        )
                      }
                      aria-label={`Set water intake to ${i + 1} glasses`}
                      className={`h-3 rounded-full transition-colors ${
                        filled
                          ? 'bg-sky-500 dark:bg-sky-400'
                          : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-sky-200 dark:hover:bg-sky-900/50'
                      }`}
                    />
                  );
                }
              )}
            </div>
          </section>

          {/* Daily Healthy Habits Checklist */}
          <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                  Healthy Habits
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {
                    settings.habits.filter((h) =>
                      completedHabits.includes(h.id)
                    ).length
                  }{' '}
                  of {settings.habits.length} completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingHabits((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
              >
                {editingHabits ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Done
                  </>
                ) : (
                  <>
                    <Pencil className="h-3.5 w-3.5" />
                    Customize
                  </>
                )}
              </button>
            </div>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {settings.habits.map((habit) => {
                const checked = completedHabits.includes(habit.id);
                return (
                  <div
                    key={habit.id}
                    className="flex min-h-[48px] items-center justify-between gap-2 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleHabitForDate(selectedDate, habit.id)}
                      className="flex flex-1 min-h-[44px] items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          checked
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-zinc-300 dark:border-zinc-600 bg-transparent'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      </span>
                      <span
                        className={`text-sm font-medium transition-colors ${
                          checked
                            ? 'text-zinc-400 dark:text-zinc-500 line-through'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {habit.label}
                      </span>
                    </button>

                    {editingHabits && (
                      <button
                        type="button"
                        onClick={() => handleRemoveHabit(habit.id)}
                        aria-label={`Remove habit ${habit.label}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {editingHabits && (
              <form onSubmit={handleAddHabit} className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Add a daily habit…"
                  value={newHabitLabel}
                  onChange={(e) => setNewHabitLabel(e.target.value)}
                  className="flex-1 min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!newHabitLabel.trim()}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-zinc-950 dark:bg-zinc-100 px-4 text-sm font-semibold text-white dark:text-zinc-950 disabled:opacity-40"
                >
                  Add
                </button>
              </form>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (7 cols): Meal Sections */}
        <div className="lg:col-span-7 space-y-4">
          {/* Quick Action Strip for Mobile/Desktop */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              Meals
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenLogModal('snacks', 'quick')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] px-3.5 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors whitespace-nowrap"
              >
                Quick Add
              </button>
              <button
                type="button"
                onClick={() => onOpenLogModal('breakfast', 'search')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Log Food
              </button>
            </div>
          </div>

          {MEAL_SECTIONS.map((section) => {
            const items = logsByMeal[section.id];
            const sectionCals = items.reduce((s, i) => s + i.calories, 0);
            const sectionProtein = round1(
              items.reduce((s, i) => s + i.protein, 0)
            );

            return (
              <section
                key={section.id}
                className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] overflow-hidden"
              >
                <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800/80">
                  <div>
                    <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                      {section.title}
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {items.length === 0
                        ? 'No items logged'
                        : `${items.length} ${
                            items.length === 1 ? 'item' : 'items'
                          } · ${sectionCals.toLocaleString()} kcal · ${sectionProtein}g protein`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenLogModal(section.id, 'search')}
                    aria-label={`Add food to ${section.title}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-800/90 px-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 transition-colors whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">Add</span>
                  </button>
                </div>

                {items.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => onOpenLogModal(section.id, 'search')}
                    className="flex w-full min-h-[52px] items-center justify-between px-5 py-3 text-left text-sm text-zinc-400 dark:text-zinc-500 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 transition-colors"
                  >
                    <span>{section.emptyHint}</span>
                    <Plus className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex min-h-[60px] items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
                            {item.servingLabel} · P {item.protein}g · C{' '}
                            {item.carbs}g · F {item.fat}g
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <span className="text-sm font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                              {item.calories}
                            </span>
                            <span className="ml-1 text-xs text-zinc-400">
                              kcal
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="flex h-11 w-11 -mr-2 items-center justify-center rounded-xl text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
