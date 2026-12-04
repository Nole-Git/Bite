import React, {useMemo, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  Bookmark,
  Check,
  Plus,
  ScanBarcode,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {db} from '../db/database';
import type {
  FoodCategory,
  FoodItem,
  MealType,
  SavedMeal,
  SavedMealItem,
} from '../types/nutrition';

interface FoodLibraryViewProps {
  selectedDate: string;
  onOpenScanner: () => void;
  onNotify: (message: string) => void;
}

const CATEGORIES: ('All' | FoodCategory)[] = [
  'All',
  'Protein',
  'Grains & Carbs',
  'Produce',
  'Dairy & Eggs',
  'Healthy Fats',
  'Beverages & Pantry',
  'Scanned & Custom',
];

const round1 = (n: number) => Math.round(n * 10) / 10;

export const FoodLibraryView: React.FC<FoodLibraryViewProps> = ({
  selectedDate,
  onOpenScanner,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'foods' | 'meals'>('foods');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | FoodCategory>('All');
  const [targetMeal, setTargetMeal] = useState<MealType>('lunch');

  // Create custom food drawer state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [fName, setFName] = useState('');
  const [fBrand, setFBrand] = useState('');
  const [fBarcode, setFBarcode] = useState('');
  const [fCategory, setFCategory] = useState<FoodCategory>('Scanned & Custom');
  const [fServing, setFServing] = useState('1 serving (100g)');
  const [fGrams, setFGrams] = useState('100');
  const [fCalories, setFCalories] = useState('');
  const [fProtein, setFProtein] = useState('');
  const [fCarbs, setFCarbs] = useState('');
  const [fFat, setFFat] = useState('');

  // Create Saved Meal builder state
  const [showMealBuilder, setShowMealBuilder] = useState(false);
  const [mealName, setMealName] = useState('');
  const [mealDesc, setMealDesc] = useState('');
  const [mealItems, setMealItems] = useState<SavedMealItem[]>([]);
  const [builderSearch, setBuilderSearch] = useState('');

  const foods = useLiveQuery(() => db.foods.orderBy('name').toArray(), []) ?? [];
  const savedMeals =
    useLiveQuery(() => db.savedMeals.orderBy('createdAt').reverse().toArray(), []) ??
    [];

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.brand?.toLowerCase().includes(q) ?? false) ||
        (item.barcode?.includes(q) ?? false)
      );
    });
  }, [foods, search, category]);

  const builderCandidates = useMemo(() => {
    const q = builderSearch.trim().toLowerCase();
    if (!q) return foods.slice(0, 8);
    return foods
      .filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.brand?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 12);
  }, [foods, builderSearch]);

  const toggleFavorite = async (food: FoodItem) => {
    if (!food.id) return;
    await db.foods.update(food.id, {isFavorite: !food.isFavorite});
  };

  const quickLogFood = async (food: FoodItem) => {
    await db.logs.add({
      date: selectedDate,
      meal: targetMeal,
      foodId: food.id,
      name: food.name,
      brand: food.brand,
      barcode: food.barcode,
      servingLabel: food.servingSize,
      servings: 1,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      createdAt: Date.now(),
    });
    onNotify(`Logged ${food.name} to ${targetMeal}`);
  };

  const deleteFood = async (id?: number) => {
    if (!id) return;
    await db.foods.delete(id);
    onNotify('Removed item from library');
  };

  const handleSaveCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = fName.trim();
    if (!name) return;

    const grams = Math.max(1, parseFloat(fGrams) || 100);
    const calories = Math.max(0, Math.round(parseFloat(fCalories) || 0));
    const protein = round1(Math.max(0, parseFloat(fProtein) || 0));
    const carbs = round1(Math.max(0, parseFloat(fCarbs) || 0));
    const fat = round1(Math.max(0, parseFloat(fFat) || 0));
    const factor = 100 / grams;

    await db.foods.add({
      name,
      brand: fBrand.trim() || undefined,
      barcode: fBarcode.trim() || undefined,
      category: fCategory,
      servingSize: fServing.trim() || `${grams}g`,
      servingGrams: grams,
      calories,
      protein,
      carbs,
      fat,
      caloriesPer100g: Math.round(calories * factor),
      proteinPer100g: round1(protein * factor),
      carbsPer100g: round1(carbs * factor),
      fatPer100g: round1(fat * factor),
      source: 'custom',
      isFavorite: false,
      createdAt: Date.now(),
    });

    setFName('');
    setFBrand('');
    setFBarcode('');
    setFCalories('');
    setFProtein('');
    setFCarbs('');
    setFFat('');
    setShowCustomForm(false);
    onNotify(`Saved ${name} to offline library`);
  };

  const addFoodToBuilder = (food: FoodItem) => {
    setMealItems((prev) => [
      ...prev,
      {
        foodId: food.id,
        name: food.name,
        servingLabel: food.servingSize,
        servings: 1,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
      },
    ]);
  };

  const updateBuilderItemServings = (index: number, nextServings: number) => {
    const qty = Math.max(0.25, nextServings);
    setMealItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const baseCal = item.calories / item.servings;
        const baseP = item.protein / item.servings;
        const baseC = item.carbs / item.servings;
        const baseF = item.fat / item.servings;
        return {
          ...item,
          servings: qty,
          calories: Math.round(baseCal * qty),
          protein: round1(baseP * qty),
          carbs: round1(baseC * qty),
          fat: round1(baseF * qty),
        };
      })
    );
  };

  const handleSaveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim() || mealItems.length === 0) return;

    await db.savedMeals.add({
      name: mealName.trim(),
      description: mealDesc.trim() || undefined,
      items: mealItems,
      createdAt: Date.now(),
    });

    setMealName('');
    setMealDesc('');
    setMealItems([]);
    setBuilderSearch('');
    setShowMealBuilder(false);
    onNotify('Saved meal bundle locally');
  };

  const handleLogSavedMeal = async (meal: SavedMeal) => {
    const now = Date.now();
    await db.logs.bulkAdd(
      meal.items.map((item, idx) => ({
        date: selectedDate,
        meal: targetMeal,
        foodId: item.foodId,
        name: item.name,
        servingLabel:
          item.servings === 1
            ? item.servingLabel
            : `${round1(item.servings)} × ${item.servingLabel}`,
        servings: item.servings,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        createdAt: now + idx,
      }))
    );
    onNotify(`Logged ${meal.name} to ${targetMeal}`);
  };

  const handleDeleteSavedMeal = async (id?: number) => {
    if (!id) return;
    await db.savedMeals.delete(id);
    onNotify('Deleted saved meal');
  };

  const builderTotals = mealItems.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    {calories: 0, protein: 0, carbs: 0, fat: 0}
  );

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Food Library
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 tabular-nums">
            {foods.length} offline foods · {savedMeals.length} saved meals
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] px-3.5 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <ScanBarcode className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Scan Barcode
          </button>
          <button
            type="button"
            onClick={() =>
              subTab === 'foods'
                ? setShowCustomForm((v) => !v)
                : setShowMealBuilder((v) => !v)
            }
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {subTab === 'foods' ? 'New Food' : 'New Meal'}
          </button>
        </div>
      </div>

      {/* Sub-tab Switcher + Quick Log Target Meal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-900 p-1 sm:w-72">
          <button
            type="button"
            onClick={() => setSubTab('foods')}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
              subTab === 'foods'
                ? 'bg-white dark:bg-[#1F242D] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Foods ({foods.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('meals')}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
              subTab === 'meals'
                ? 'bg-white dark:bg-[#1F242D] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Saved Meals ({savedMeals.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="quick-log-meal-select"
            className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap"
          >
            Quick log into:
          </label>
          <select
            id="quick-log-meal-select"
            value={targetMeal}
            onChange={(e) => setTargetMeal(e.target.value as MealType)}
            className="min-h-[42px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] px-3 text-[16px] sm:text-sm font-medium text-zinc-900 dark:text-zinc-100"
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snacks">Snacks</option>
          </select>
        </div>
      </div>

      {/* FOODS TAB */}
      {subTab === 'foods' ? (
        <div className="space-y-4">
          {showCustomForm && (
            <form
              onSubmit={handleSaveCustomFood}
              className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                  Add Custom Food to Offline Library
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  aria-label="Close form"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Food name *"
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50"
                />
                <input
                  type="text"
                  placeholder="Brand (optional)"
                  value={fBrand}
                  onChange={(e) => setFBrand(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50"
                />
                <input
                  type="text"
                  placeholder="Serving label (e.g. 1 cup)"
                  value={fServing}
                  onChange={(e) => setFServing(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50"
                />
                <input
                  type="number"
                  min="1"
                  inputMode="decimal"
                  placeholder="Serving grams (100)"
                  value={fGrams}
                  onChange={(e) => setFGrams(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Barcode (optional)"
                  value={fBarcode}
                  onChange={(e) => setFBarcode(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] font-mono text-zinc-950 dark:text-zinc-50"
                />
                <select
                  value={fCategory}
                  onChange={(e) => setFCategory(e.target.value as FoodCategory)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] text-zinc-950 dark:text-zinc-50"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <input
                  type="number"
                  required
                  min="0"
                  inputMode="numeric"
                  placeholder="Calories *"
                  value={fCalories}
                  onChange={(e) => setFCalories(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  inputMode="decimal"
                  placeholder="Protein (g)"
                  value={fProtein}
                  onChange={(e) => setFProtein(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  inputMode="decimal"
                  placeholder="Carbs (g)"
                  value={fCarbs}
                  onChange={(e) => setFCarbs(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  inputMode="decimal"
                  placeholder="Fat (g)"
                  value={fFat}
                  onChange={(e) => setFFat(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-zinc-600 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-4 w-4" />
                  Save Food
                </button>
              </div>
            </form>
          )}

          {/* Search & Category Filter */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                placeholder="Search 75+ whole foods, cached barcodes, or custom items…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[46px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] pl-10 pr-4 text-[16px] text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[38px] shrink-0 rounded-xl px-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    category === cat
                      ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'bg-white dark:bg-[#15181E] border border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Food Table / List */}
          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
            {filteredFoods.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                No foods match your filter.
              </div>
            ) : (
              filteredFoods.map((food) => (
                <div
                  key={food.id}
                  className="flex min-h-[68px] items-center justify-between gap-3 px-4 sm:px-5 py-3"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(food)}
                      aria-label={
                        food.isFavorite
                          ? `Remove ${food.name} from favorites`
                          : `Add ${food.name} to favorites`
                      }
                      className="flex h-11 w-11 -ml-2 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:text-amber-500 transition-colors"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          food.isFavorite
                            ? 'fill-amber-400 text-amber-400'
                            : ''
                        }`}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                        {food.name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
                        {[
                          food.servingSize,
                          `P ${food.protein}g`,
                          `C ${food.carbs}g`,
                          `F ${food.fat}g`,
                          food.barcode ? `UPC ${food.barcode}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right hidden xs:block">
                      <p className="text-sm font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                        {food.calories} kcal
                      </p>
                      <p className="text-[11px] tabular-nums text-zinc-400">
                        {food.caloriesPer100g} / 100g
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => quickLogFood(food)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 px-3 text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 transition-colors whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Log
                    </button>

                    {food.source !== 'builtin' && (
                      <button
                        type="button"
                        onClick={() => deleteFood(food.id)}
                        aria-label={`Delete ${food.name}`}
                        className="flex h-11 w-11 -mr-1 items-center justify-center rounded-xl text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* SAVED MEALS TAB */
        <div className="space-y-4">
          {showMealBuilder && (
            <form
              onSubmit={handleSaveMeal}
              className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                  Create Saved Meal Bundle
                </h2>
                <button
                  type="button"
                  onClick={() => setShowMealBuilder(false)}
                  aria-label="Close meal builder"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Meal name (e.g., Morning Smoothie) *"
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50"
                />
                <input
                  type="text"
                  placeholder="Short note (optional)"
                  value={mealDesc}
                  onChange={(e) => setMealDesc(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50"
                />
              </div>

              {/* Pick ingredients */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  Add ingredients from library
                </label>
                <input
                  type="search"
                  placeholder="Search foods to add…"
                  value={builderSearch}
                  onChange={(e) => setBuilderSearch(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50"
                />
                <div className="max-h-44 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {builderCandidates.map((food) => (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => addFoodToBuilder(food)}
                      className="flex w-full min-h-[46px] items-center justify-between px-3.5 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                    >
                      <span className="truncate text-zinc-900 dark:text-zinc-100">
                        {food.name}{' '}
                        <span className="text-xs text-zinc-400">
                          ({food.servingSize})
                        </span>
                      </span>
                      <span className="ml-2 shrink-0 text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        + {food.calories} kcal
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Meal Items */}
              {mealItems.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                      Included Items ({mealItems.length})
                    </span>
                    <span>
                      Total {builderTotals.calories} kcal · P{' '}
                      {round1(builderTotals.protein)}g · C{' '}
                      {round1(builderTotals.carbs)}g · F{' '}
                      {round1(builderTotals.fat)}g
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {mealItems.map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-zinc-500 tabular-nums">
                            {item.calories} kcal · {item.servingLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            step="0.25"
                            min="0.25"
                            inputMode="decimal"
                            value={item.servings}
                            onChange={(e) =>
                              updateBuilderItemServings(
                                idx,
                                parseFloat(e.target.value) || 0.25
                              )
                            }
                            aria-label={`Servings for ${item.name}`}
                            className="w-16 min-h-[38px] rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 text-center text-[16px] tabular-nums text-zinc-900 dark:text-zinc-100"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setMealItems((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            aria-label={`Remove ${item.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:text-rose-500"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowMealBuilder(false)}
                  className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-zinc-600 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!mealName.trim() || mealItems.length === 0}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  <Bookmark className="h-4 w-4" />
                  Save Meal
                </button>
              </div>
            </form>
          )}

          {/* Saved Meals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedMeals.map((meal) => {
              const totals = meal.items.reduce(
                (acc, item) => ({
                  calories: acc.calories + item.calories,
                  protein: acc.protein + item.protein,
                  carbs: acc.carbs + item.carbs,
                  fat: acc.fat + item.fat,
                }),
                {calories: 0, protein: 0, carbs: 0, fat: 0}
              );

              return (
                <article
                  key={meal.id}
                  className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50 truncate">
                          {meal.name}
                        </h3>
                        {meal.description && (
                          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {meal.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedMeal(meal.id)}
                        aria-label={`Delete saved meal ${meal.name}`}
                        className="flex h-11 w-11 -mt-1.5 -mr-2 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="text-xs text-zinc-600 dark:text-zinc-300 tabular-nums font-medium">
                      {totals.calories} kcal · P {round1(totals.protein)}g · C{' '}
                      {round1(totals.carbs)}g · F {round1(totals.fat)}g
                    </div>

                    <ul className="space-y-1 border-t border-zinc-100 dark:border-zinc-800/80 pt-3">
                      {meal.items.map((it, idx) => (
                        <li
                          key={`${it.name}-${idx}`}
                          className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400"
                        >
                          <span className="truncate pr-2">
                            {it.servings !== 1 ? `${round1(it.servings)}× ` : ''}
                            {it.name}
                          </span>
                          <span className="tabular-nums shrink-0">
                            {it.calories} kcal
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLogSavedMeal(meal)}
                    className="flex w-full min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    Log All to{' '}
                    {targetMeal.charAt(0).toUpperCase() + targetMeal.slice(1)}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
