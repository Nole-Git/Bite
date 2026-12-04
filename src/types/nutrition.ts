export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type FoodCategory =
  | 'Protein'
  | 'Grains & Carbs'
  | 'Produce'
  | 'Dairy & Eggs'
  | 'Healthy Fats'
  | 'Beverages & Pantry'
  | 'Scanned & Custom';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface FoodItem {
  id?: number;
  name: string;
  brand?: string;
  barcode?: string;
  category: FoodCategory;
  servingSize: string;
  servingGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  source: 'builtin' | 'openfoodfacts' | 'custom';
  isFavorite?: boolean;
  createdAt: number;
}

export interface FoodLogEntry {
  id?: number;
  date: string; // YYYY-MM-DD (local time)
  meal: MealType;
  foodId?: number;
  name: string;
  brand?: string;
  barcode?: string;
  servingLabel: string;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: number;
}

export interface SavedMealItem {
  foodId?: number;
  name: string;
  servingLabel: string;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface SavedMeal {
  id?: number;
  name: string;
  description?: string;
  items: SavedMealItem[];
  createdAt: number;
}

export interface HabitDefinition {
  id: string;
  label: string;
}

export interface DailyRecord {
  date: string; // YYYY-MM-DD primary key
  waterGlasses: number;
  completedHabitIds: string[];
}

export interface UserSettings {
  id: 'default';
  calorieGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  waterGoalGlasses: number;
  theme: ThemePreference;
  habits: HabitDefinition[];
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  app: 'Bite';
  data: {
    foods: FoodItem[];
    logs: FoodLogEntry[];
    savedMeals: SavedMeal[];
    dailyRecords: DailyRecord[];
    settings: UserSettings[];
  };
}
