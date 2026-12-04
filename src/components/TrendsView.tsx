import React, {useMemo, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {db, DEFAULT_SETTINGS} from '../db/database';
import {
  formatDisplayDate,
  formatShortAxisDate,
  formatWeekdayShort,
  getRecentDateKeys,
} from '../utils/dates';

interface DaySummary {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterGlasses: number;
  completedHabitIds: string[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export const TrendsView: React.FC = () => {
  const [range, setRange] = useState<7 | 30>(7);
  const [activeDate, setActiveDate] = useState<string | null>(null);

  const settings =
    useLiveQuery(() => db.settings.get('default'), []) ?? DEFAULT_SETTINGS;

  const dateKeys = useMemo(() => getRecentDateKeys(range), [range]);

  const summaries: DaySummary[] =
    useLiveQuery(async () => {
      if (dateKeys.length === 0) return [];
      const start = dateKeys[0];
      const end = dateKeys[dateKeys.length - 1];

      const [logs, records] = await Promise.all([
        db.logs.where('date').between(start, end, true, true).toArray(),
        db.dailyRecords.where('date').between(start, end, true, true).toArray(),
      ]);

      const logMap = new Map<
        string,
        {calories: number; protein: number; carbs: number; fat: number}
      >();
      for (const l of logs) {
        const cur = logMap.get(l.date) ?? {
          calories: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
        };
        cur.calories += l.calories;
        cur.protein += l.protein;
        cur.carbs += l.carbs;
        cur.fat += l.fat;
        logMap.set(l.date, cur);
      }

      const recMap = new Map(records.map((r) => [r.date, r]));

      return dateKeys.map((date) => {
        const l = logMap.get(date);
        const r = recMap.get(date);
        return {
          date,
          calories: l?.calories ?? 0,
          protein: round1(l?.protein ?? 0),
          carbs: round1(l?.carbs ?? 0),
          fat: round1(l?.fat ?? 0),
          waterGlasses: r?.waterGlasses ?? 0,
          completedHabitIds: r?.completedHabitIds ?? [],
        };
      });
    }, [dateKeys]) ?? [];

  const stats = useMemo(() => {
    const loggedDays = summaries.filter((d) => d.calories > 0);
    const count = loggedDays.length;
    const avgCalories =
      count > 0
        ? Math.round(
            loggedDays.reduce((s, d) => s + d.calories, 0) / count
          )
        : 0;
    const avgProtein =
      count > 0
        ? round1(loggedDays.reduce((s, d) => s + d.protein, 0) / count)
        : 0;
    const avgCarbs =
      count > 0
        ? round1(loggedDays.reduce((s, d) => s + d.carbs, 0) / count)
        : 0;
    const avgFat =
      count > 0
        ? round1(loggedDays.reduce((s, d) => s + d.fat, 0) / count)
        : 0;

    const onTargetDays = loggedDays.filter(
      (d) =>
        d.calories <= settings.calorieGoal * 1.08 &&
        d.calories >= settings.calorieGoal * 0.75
    ).length;

    const waterDays = summaries.filter((d) => d.waterGlasses > 0);
    const avgWater =
      waterDays.length > 0
        ? round1(
            waterDays.reduce((s, d) => s + d.waterGlasses, 0) /
              waterDays.length
          )
        : 0;

    return {
      loggedDays: count,
      avgCalories,
      avgProtein,
      avgCarbs,
      avgFat,
      onTargetDays,
      avgWater,
    };
  }, [summaries, settings.calorieGoal]);

  // SVG Chart Metrics
  const chartHeight = 200;
  const chartWidth = 640;
  const padTop = 20;
  const padBottom = 30;
  const padLeft = 10;
  const padRight = 10;
  const plotHeight = chartHeight - padTop - padBottom;
  const plotWidth = chartWidth - padLeft - padRight;

  const maxCalorie = Math.max(
    settings.calorieGoal * 1.25,
    ...summaries.map((s) => s.calories),
    500
  );

  const goalY =
    padTop + plotHeight - (settings.calorieGoal / maxCalorie) * plotHeight;

  const focusedDay =
    summaries.find((s) => s.date === activeDate) ??
    summaries[summaries.length - 1];

  // Macro caloric share
  const macroTotalKcal =
    stats.avgProtein * 4 + stats.avgCarbs * 4 + stats.avgFat * 9;
  const proteinPct =
    macroTotalKcal > 0
      ? Math.round(((stats.avgProtein * 4) / macroTotalKcal) * 100)
      : 0;
  const carbsPct =
    macroTotalKcal > 0
      ? Math.round(((stats.avgCarbs * 4) / macroTotalKcal) * 100)
      : 0;
  const fatPct =
    macroTotalKcal > 0 ? Math.max(0, 100 - proteinPct - carbsPct) : 0;

  return (
    <div className="space-y-5">
      {/* Header & Range Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Trends
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Calorie adherence, macro averages, and daily habit consistency
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-900 p-1 w-full sm:w-56">
          <button
            type="button"
            onClick={() => {
              setRange(7);
              setActiveDate(null);
            }}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
              range === 7
                ? 'bg-white dark:bg-[#1F242D] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            7 Days
          </button>
          <button
            type="button"
            onClick={() => {
              setRange(30);
              setActiveDate(null);
            }}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
              range === 30
                ? 'bg-white dark:bg-[#1F242D] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            30 Days
          </button>
        </div>
      </div>

      {/* 4-Column Summary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Avg Daily Intake
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
            {stats.avgCalories.toLocaleString()}
            <span className="ml-1 text-xs font-normal text-zinc-400">kcal</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            Goal {settings.calorieGoal.toLocaleString()} kcal
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            On-Target Days
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
            {stats.onTargetDays}
            <span className="ml-1 text-xs font-normal text-zinc-400">
              / {stats.loggedDays || range} logged
            </span>
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Within goal range
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Avg Protein
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
            {stats.avgProtein}
            <span className="ml-1 text-xs font-normal text-zinc-400">g/day</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            Target {settings.proteinGoal}g
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Avg Hydration
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
            {stats.avgWater}
            <span className="ml-1 text-xs font-normal text-zinc-400">
              glasses
            </span>
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {Math.round(stats.avgWater * 8)} oz/day avg
          </p>
        </div>
      </section>

      {/* Main SVG Calorie Adherence Bar Chart */}
      <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Daily Calorie Adherence ({range}-Day)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tap or hover a bar to inspect that day’s macros
            </p>
          </div>

          {focusedDay && (
            <div className="text-xs sm:text-sm tabular-nums text-zinc-600 dark:text-zinc-300">
              <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
                {formatDisplayDate(focusedDay.date)}
              </strong>{' '}
              · {focusedDay.calories.toLocaleString()} kcal · P{' '}
              {focusedDay.protein}g · C {focusedDay.carbs}g · F {focusedDay.fat}g
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-52 sm:h-60 select-none"
            role="img"
            aria-label={`${range}-day daily calorie chart`}
          >
            {/* Baseline */}
            <line
              x1={padLeft}
              x2={chartWidth - padRight}
              y1={padTop + plotHeight}
              y2={padTop + plotHeight}
              stroke="currentColor"
              className="text-zinc-200 dark:text-zinc-800"
              strokeWidth="1"
            />

            {/* Goal Reference Line */}
            <line
              x1={padLeft}
              x2={chartWidth - padRight}
              y1={goalY}
              y2={goalY}
              stroke="currentColor"
              strokeDasharray="5 5"
              strokeWidth="1.5"
              className="text-emerald-500/70 dark:text-emerald-400/60"
            />
            <text
              x={chartWidth - padRight}
              y={Math.max(13, goalY - 6)}
              textAnchor="end"
              className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-semibold"
            >
              Goal {settings.calorieGoal.toLocaleString()} kcal
            </text>

            {/* Bars */}
            {summaries.map((day, idx) => {
              const slotW = plotWidth / summaries.length;
              const barW = Math.max(
                6,
                Math.min(range === 7 ? 38 : 13, slotW * 0.62)
              );
              const x = padLeft + idx * slotW + (slotW - barW) / 2;
              const barH =
                day.calories > 0
                  ? Math.max(6, (day.calories / maxCalorie) * plotHeight)
                  : 3;
              const y = padTop + plotHeight - barH;
              const isSelected = focusedDay?.date === day.date;
              const isOver = day.calories > settings.calorieGoal * 1.05;

              const showLabel =
                range === 7 ||
                idx === 0 ||
                idx === summaries.length - 1 ||
                idx % 5 === 0;

              return (
                <g
                  key={day.date}
                  className="cursor-pointer"
                  onClick={() => setActiveDate(day.date)}
                  onMouseEnter={() => setActiveDate(day.date)}
                >
                  {/* Invisible wider tap target */}
                  <rect
                    x={padLeft + idx * slotW}
                    y={padTop}
                    width={slotW}
                    height={plotHeight + padBottom}
                    fill="transparent"
                  />
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={Math.min(6, barW / 2)}
                    className={`transition-opacity duration-150 ${
                      day.calories === 0
                        ? 'fill-zinc-200 dark:fill-zinc-800'
                        : isOver
                        ? 'fill-rose-500 dark:fill-rose-400'
                        : 'fill-emerald-500 dark:fill-emerald-400'
                    } ${isSelected ? 'opacity-100' : 'opacity-75 hover:opacity-100'}`}
                  />
                  {showLabel && (
                    <text
                      x={x + barW / 2}
                      y={chartHeight - 8}
                      textAnchor="middle"
                      className={`text-[10px] ${
                        isSelected
                          ? 'fill-zinc-950 dark:fill-zinc-100 font-semibold'
                          : 'fill-zinc-400 dark:fill-zinc-500'
                      }`}
                    >
                      {range === 7
                        ? formatWeekdayShort(day.date)
                        : formatShortAxisDate(day.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
            At or below goal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
            Over daily goal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-zinc-200 dark:bg-zinc-800" />
            No logs
          </span>
        </div>
      </section>

      {/* Bottom 2-Column Split: Macro Averages & Habit Consistency */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Macro Averages */}
        <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Macro Averages
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Calorie split across logged days ({stats.loggedDays} of {range}{' '}
              days)
            </p>
          </div>

          {/* Stacked Energy Split Bar */}
          <div className="space-y-2">
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              {macroTotalKcal > 0 && (
                <>
                  <div
                    className="bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                    style={{width: `${proteinPct}%`}}
                  />
                  <div
                    className="bg-amber-500 dark:bg-amber-400 transition-all duration-300"
                    style={{width: `${carbsPct}%`}}
                  />
                  <div
                    className="bg-rose-500 dark:bg-rose-400 transition-all duration-300"
                    style={{width: `${fatPct}%`}}
                  />
                </>
              )}
            </div>
            <div className="flex justify-between text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
              <span>Protein {proteinPct}%</span>
              <span>Carbs {carbsPct}%</span>
              <span>Fat {fatPct}%</span>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {[
              {
                label: 'Protein',
                avg: stats.avgProtein,
                goal: settings.proteinGoal,
                bar: 'bg-blue-600 dark:bg-blue-500',
              },
              {
                label: 'Carbs',
                avg: stats.avgCarbs,
                goal: settings.carbsGoal,
                bar: 'bg-amber-500 dark:bg-amber-400',
              },
              {
                label: 'Fats',
                avg: stats.avgFat,
                goal: settings.fatGoal,
                bar: 'bg-rose-500 dark:bg-rose-400',
              },
            ].map((m) => {
              const pct =
                m.goal > 0 ? Math.min(100, Math.round((m.avg / m.goal) * 100)) : 0;
              return (
                <div key={m.label} className="space-y-1">
                  <div className="flex justify-between text-xs sm:text-sm tabular-nums">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {m.label}
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-400">
                      <strong className="text-zinc-950 dark:text-zinc-50">
                        {m.avg}g
                      </strong>{' '}
                      / {m.goal}g avg
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.bar}`}
                      style={{width: `${pct}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Habit Consistency */}
        <section className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Habit Consistency
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Days completed in the last {range} days
            </p>
          </div>

          <div className="space-y-3.5">
            {settings.habits.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Add healthy habits on the Today dashboard to track consistency.
              </p>
            ) : (
              settings.habits.map((habit) => {
                const doneDays = summaries.filter((s) =>
                  s.completedHabitIds.includes(habit.id)
                ).length;
                const pct = Math.round((doneDays / range) * 100);

                return (
                  <div key={habit.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                        {habit.label}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                        {doneDays}/{range} days · {pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-300"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
