import Dexie, {type Table} from 'dexie';
import type {
  BackupPayload,
  DailyRecord,
  FoodItem,
  FoodLogEntry,
  SavedMeal,
  UserSettings,
} from '../types/nutrition';
import {buildSeedFoods, INITIAL_SAVED_MEALS} from '../data/seedFoods';

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'default',
  calorieGoal: 2100,
  proteinGoal: 150,
  carbsGoal: 220,
  fatGoal: 68,
  waterGoalGlasses: 8,
  theme: 'system',
  habits: [
    {id: 'veggies', label: 'Ate 3+ servings of veggies'},
    {id: 'protein', label: 'Hit daily protein goal'},
    {id: 'nosugar', label: 'No added sugar'},
    {id: 'water', label: '8 glasses of water'},
  ],
};

class BiteDatabase extends Dexie {
  foods!: Table<FoodItem, number>;
  logs!: Table<FoodLogEntry, number>;
  savedMeals!: Table<SavedMeal, number>;
  dailyRecords!: Table<DailyRecord, string>;
  settings!: Table<UserSettings, string>;

  constructor() {
    super('BiteNutritionDB');
    this.version(1).stores({
      foods: '++id, name, barcode, category, source, isFavorite, createdAt',
      logs: '++id, date, meal, [date+meal], createdAt',
      savedMeals: '++id, name, createdAt',
      dailyRecords: 'date',
      settings: 'id',
    });
  }
}

export const db = new BiteDatabase();

let initPromise: Promise<void> | null = null;

export function ensureDatabaseSeeded(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const [foodCount, settingsRecord, mealCount] = await Promise.all([
      db.foods.count(),
      db.settings.get('default'),
      db.savedMeals.count(),
    ]);

    if (foodCount === 0) {
      await db.foods.bulkAdd(buildSeedFoods());
    }

    if (!settingsRecord) {
      await db.settings.put(DEFAULT_SETTINGS);
    }

    if (mealCount === 0) {
      await db.savedMeals.bulkAdd(INITIAL_SAVED_MEALS);
    }
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

export async function getOrCreateDailyRecord(date: string): Promise<DailyRecord> {
  const existing = await db.dailyRecords.get(date);
  if (existing) return existing;
  const fresh: DailyRecord = {
    date,
    waterGlasses: 0,
    completedHabitIds: [],
  };
  await db.dailyRecords.put(fresh);
  return fresh;
}

export async function updateWaterGlasses(date: string, delta: number): Promise<void> {
  await db.transaction('rw', db.dailyRecords, async () => {
    const existing = await db.dailyRecords.get(date);
    const current = existing?.waterGlasses ?? 0;
    const next = Math.max(0, Math.min(30, current + delta));
    await db.dailyRecords.put({
      date,
      waterGlasses: next,
      completedHabitIds: existing?.completedHabitIds ?? [],
    });
  });
}

export async function toggleHabitForDate(date: string, habitId: string): Promise<void> {
  await db.transaction('rw', db.dailyRecords, async () => {
    const existing = await db.dailyRecords.get(date);
    const currentHabits = existing?.completedHabitIds ?? [];
    const nextHabits = currentHabits.includes(habitId)
      ? currentHabits.filter((id) => id !== habitId)
      : [...currentHabits, habitId];
    await db.dailyRecords.put({
      date,
      waterGlasses: existing?.waterGlasses ?? 0,
      completedHabitIds: nextHabits,
    });
  });
}

export async function exportAllDataAsJson(): Promise<BackupPayload> {
  const [foods, logs, savedMeals, dailyRecords, settings] = await Promise.all([
    db.foods.toArray(),
    db.logs.toArray(),
    db.savedMeals.toArray(),
    db.dailyRecords.toArray(),
    db.settings.toArray(),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'Bite',
    data: {
      foods,
      logs,
      savedMeals,
      dailyRecords,
      settings,
    },
  };
}

export async function importDataFromJson(raw: unknown): Promise<{
  foodsCount: number;
  logsCount: number;
  mealsCount: number;
}> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup file format.');
  }

  const payload = raw as Partial<BackupPayload>;
  if (!payload.data || typeof payload.data !== 'object') {
    throw new Error('Backup file is missing data payload.');
  }

  const {foods = [], logs = [], savedMeals = [], dailyRecords = [], settings = []} =
    payload.data;

  if (!Array.isArray(foods) || !Array.isArray(logs) || !Array.isArray(savedMeals)) {
    throw new Error('Backup data tables are corrupted.');
  }

  await db.transaction(
    'rw',
    [db.foods, db.logs, db.savedMeals, db.dailyRecords, db.settings],
    async () => {
      await Promise.all([
        db.foods.clear(),
        db.logs.clear(),
        db.savedMeals.clear(),
        db.dailyRecords.clear(),
        db.settings.clear(),
      ]);

      if (foods.length > 0) await db.foods.bulkPut(foods);
      if (logs.length > 0) await db.logs.bulkPut(logs);
      if (savedMeals.length > 0) await db.savedMeals.bulkPut(savedMeals);
      if (dailyRecords.length > 0) await db.dailyRecords.bulkPut(dailyRecords);
      if (settings.length > 0) {
        await db.settings.bulkPut(settings);
      } else {
        await db.settings.put(DEFAULT_SETTINGS);
      }
    }
  );

  return {
    foodsCount: foods.length,
    logsCount: logs.length,
    mealsCount: savedMeals.length,
  };
}
