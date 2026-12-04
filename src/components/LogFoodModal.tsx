import React, {useMemo, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  Bookmark,
  Check,
  ChevronLeft,
  Flame,
  Plus,
  ScanBarcode,
  Search,
  Star,
  X,
  Zap,
} from 'lucide-react';
import {db} from '../db/database';
import {lookupBarcode} from '../services/openFoodFacts';
import type {FoodCategory, FoodItem, MealType, SavedMeal} from '../types/nutrition';
import {BarcodeScannerPanel} from './BarcodeScannerPanel';

type ModalTab = 'search' | 'scan' | 'meals' | 'quick' | 'custom';

interface LogFoodModalProps {
  isOpen: boolean;
  date: string;
  initialMeal: MealType;
  initialTab?: ModalTab;
  onClose: () => void;
  onLogged?: (message: string) => void;
}

const MEALS: {id: MealType; label: string}[] = [
  {id: 'breakfast', label: 'Breakfast'},
  {id: 'lunch', label: 'Lunch'},
  {id: 'dinner', label: 'Dinner'},
  {id: 'snacks', label: 'Snacks'},
];

const CATEGORIES: FoodCategory[] = [
  'Protein',
  'Grains & Carbs',
  'Produce',
  'Dairy & Eggs',
  'Healthy Fats',
  'Beverages & Pantry',
  'Scanned & Custom',
];

const round1 = (n: number) => Math.round(n * 10) / 10;

export const LogFoodModal: React.FC<LogFoodModalProps> = ({
  isOpen,
  date,
  initialMeal,
  initialTab = 'search',
  onClose,
  onLogged,
}) => {
  const [meal, setMeal] = useState<MealType>(initialMeal);
  const [tab, setTab] = useState<ModalTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Selected food portion adjustment state
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [amountMode, setAmountMode] = useState<'servings' | 'grams'>('servings');
  const [servingsValue, setServingsValue] = useState('1');
  const [gramsValue, setGramsValue] = useState('100');

  // Barcode scan state
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupNotice, setLookupNotice] = useState<{
    type: 'info' | 'success' | 'warning';
    text: string;
  } | null>(null);

  // Quick Add state
  const [quickName, setQuickName] = useState('');
  const [quickCalories, setQuickCalories] = useState('');
  const [quickProtein, setQuickProtein] = useState('');
  const [quickCarbs, setQuickCarbs] = useState('');
  const [quickFat, setQuickFat] = useState('');

  // Custom Food state
  const [customName, setCustomName] = useState('');
  const [customBrand, setCustomBrand] = useState('');
  const [customBarcode, setCustomBarcode] = useState('');
  const [customCategory, setCustomCategory] =
    useState<FoodCategory>('Scanned & Custom');
  const [customServingSize, setCustomServingSize] = useState('1 serving (100g)');
  const [customServingGrams, setCustomServingGrams] = useState('100');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [customBanner, setCustomBanner] = useState<string | null>(null);

  const foods = useLiveQuery(() => db.foods.orderBy('name').toArray(), []) ?? [];
  const savedMeals =
    useLiveQuery(() => db.savedMeals.orderBy('createdAt').reverse().toArray(), []) ??
    [];

  // Sync initialMeal / initialTab when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setMeal(initialMeal);
      setTab(initialTab);
      setSelectedFood(null);
      setLookupNotice(null);
      setCustomBanner(null);
    }
  }, [isOpen, initialMeal, initialTab]);

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return foods.filter((item) => {
      if (onlyFavorites && !item.isFavorite) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.brand?.toLowerCase().includes(q) ?? false) ||
        item.category.toLowerCase().includes(q) ||
        (item.barcode?.includes(q) ?? false)
      );
    });
  }, [foods, searchQuery, onlyFavorites]);

  if (!isOpen) return null;

  const openFoodForPortion = (food: FoodItem) => {
    setSelectedFood(food);
    setAmountMode('servings');
    setServingsValue('1');
    setGramsValue(String(food.servingGrams || 100));
  };

  const computedPortion = (() => {
    if (!selectedFood) return null;
    if (amountMode === 'servings') {
      const qty = Math.max(0.05, parseFloat(servingsValue) || 0);
      return {
        servings: qty,
        servingLabel:
          qty === 1
            ? selectedFood.servingSize
            : `${round1(qty)} × ${selectedFood.servingSize}`,
        calories: Math.round(selectedFood.calories * qty),
        protein: round1(selectedFood.protein * qty),
        carbs: round1(selectedFood.carbs * qty),
        fat: round1(selectedFood.fat * qty),
      };
    } else {
      const grams = Math.max(1, parseFloat(gramsValue) || 0);
      const ratio = grams / 100;
      const equivServings =
        selectedFood.servingGrams > 0 ? grams / selectedFood.servingGrams : ratio;
      return {
        servings: round1(equivServings),
        servingLabel: `${Math.round(grams)}g`,
        calories: Math.round(selectedFood.caloriesPer100g * ratio),
        protein: round1(selectedFood.proteinPer100g * ratio),
        carbs: round1(selectedFood.carbsPer100g * ratio),
        fat: round1(selectedFood.fatPer100g * ratio),
      };
    }
  })();

  const handleLogSelectedFood = async () => {
    if (!selectedFood || !computedPortion) return;
    await db.logs.add({
      date,
      meal,
      foodId: selectedFood.id,
      name: selectedFood.name,
      brand: selectedFood.brand,
      barcode: selectedFood.barcode,
      servingLabel: computedPortion.servingLabel,
      servings: computedPortion.servings,
      calories: computedPortion.calories,
      protein: computedPortion.protein,
      carbs: computedPortion.carbs,
      fat: computedPortion.fat,
      createdAt: Date.now(),
    });
    onLogged?.(`Logged ${selectedFood.name} (${computedPortion.calories} kcal)`);
    onClose();
  };

  const handleBarcodeDetected = async (barcode: string) => {
    setIsLookingUp(true);
    setLookupNotice({
      type: 'info',
      text: `Looking up barcode ${barcode}…`,
    });

    const result = await lookupBarcode(barcode);
    setIsLookingUp(false);

    if (
      (result.status === 'found-local' || result.status === 'found-online') &&
      result.food
    ) {
      setLookupNotice({
        type: 'success',
        text: result.message,
      });
      openFoodForPortion(result.food);
    } else {
      // Offline or unknown: pre-fill barcode into Add Custom Food form
      setCustomBarcode(result.barcode);
      setCustomName('');
      setCustomBrand('');
      setCustomBanner(result.message);
      setTab('custom');
    }
  };

  const handleLogSavedMeal = async (savedMeal: SavedMeal) => {
    const now = Date.now();
    const entries = savedMeal.items.map((item, idx) => ({
      date,
      meal,
      foodId: item.foodId,
      name: item.name,
      servingLabel: item.servingLabel,
      servings: item.servings,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      createdAt: now + idx,
    }));
    await db.logs.bulkAdd(entries);
    const totalKcal = savedMeal.items.reduce((acc, i) => acc + i.calories, 0);
    onLogged?.(`Logged ${savedMeal.name} (${totalKcal} kcal)`);
    onClose();
  };

  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cal = Math.max(0, Math.round(parseFloat(quickCalories) || 0));
    if (!cal) return;
    await db.logs.add({
      date,
      meal,
      name: quickName.trim() || 'Quick Add Calories',
      servingLabel: 'Quick Add',
      servings: 1,
      calories: cal,
      protein: round1(Math.max(0, parseFloat(quickProtein) || 0)),
      carbs: round1(Math.max(0, parseFloat(quickCarbs) || 0)),
      fat: round1(Math.max(0, parseFloat(quickFat) || 0)),
      createdAt: Date.now(),
    });
    onLogged?.(`Logged ${quickName.trim() || 'Quick Add'} (${cal} kcal)`);
    onClose();
  };

  const handleCustomFoodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    const calories = Math.max(0, Math.round(parseFloat(customCalories) || 0));
    if (!name) return;

    const grams = Math.max(1, parseFloat(customServingGrams) || 100);
    const protein = round1(Math.max(0, parseFloat(customProtein) || 0));
    const carbs = round1(Math.max(0, parseFloat(customCarbs) || 0));
    const fat = round1(Math.max(0, parseFloat(customFat) || 0));
    const factor = 100 / grams;

    const newFood: Omit<FoodItem, 'id'> = {
      name,
      brand: customBrand.trim() || undefined,
      barcode: customBarcode.trim() || undefined,
      category: customCategory,
      servingSize: customServingSize.trim() || `${grams}g`,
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
    };

    const foodId = await db.foods.add(newFood);
    await db.logs.add({
      date,
      meal,
      foodId,
      name: newFood.name,
      brand: newFood.brand,
      barcode: newFood.barcode,
      servingLabel: newFood.servingSize,
      servings: 1,
      calories: newFood.calories,
      protein: newFood.protein,
      carbs: newFood.carbs,
      fat: newFood.fat,
      createdAt: Date.now(),
    });
    onLogged?.(`Saved & logged ${newFood.name} (${newFood.calories} kcal)`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Log Food"
    >
      <div className="flex max-h-[92dvh] w-full sm:max-w-xl flex-col rounded-t-3xl sm:rounded-3xl bg-[#F5F6F8] dark:bg-[#0E1116] shadow-2xl border-t sm:border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        {/* Sheet Drag Handle (Mobile) */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-white dark:bg-[#15181E]">
          <div className="h-1.5 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-white dark:bg-[#15181E] px-5 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800">
          <div className="flex items-center gap-2 min-w-0">
            {selectedFood && (
              <button
                type="button"
                onClick={() => setSelectedFood(null)}
                aria-label="Back to search"
                className="flex h-11 w-11 -ml-2 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <h2 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
              {selectedFood ? 'Adjust Portion' : 'Log Food'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!selectedFood && tab !== 'scan' && (
              <button
                type="button"
                onClick={() => {
                  setLookupNotice(null);
                  setTab('scan');
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
              >
                <ScanBarcode className="h-4 w-4" />
                Scan Barcode
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Meal Selector Strip */}
        <div className="bg-white dark:bg-[#15181E] px-5 pt-3 pb-3 border-b border-zinc-200/80 dark:border-zinc-800 space-y-3">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 p-1">
            {MEALS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMeal(m.id)}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  meal === m.id
                    ? 'bg-white dark:bg-[#1F242D] text-zinc-950 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Mode Tabs (hidden when adjusting a selected food) */}
          {!selectedFood && (
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {[
                {id: 'search' as const, label: 'Search', icon: Search},
                {id: 'scan' as const, label: 'Barcode', icon: ScanBarcode},
                {id: 'meals' as const, label: 'Saved Meals', icon: Bookmark},
                {id: 'quick' as const, label: 'Quick Add', icon: Zap},
                {id: 'custom' as const, label: 'Custom', icon: Plus},
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/80'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 pb-safe">
          {selectedFood && computedPortion ? (
            <div className="space-y-4">
              {lookupNotice && lookupNotice.type === 'success' && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                  {lookupNotice.text}
                </div>
              )}

              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                    {selectedFood.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                    {[
                      selectedFood.brand,
                      selectedFood.category,
                      selectedFood.barcode ? `UPC ${selectedFood.barcode}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>

                {/* Servings vs Grams Switch */}
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 p-1">
                  <button
                    type="button"
                    onClick={() => setAmountMode('servings')}
                    className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                      amountMode === 'servings'
                        ? 'bg-white dark:bg-[#1F242D] text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    By Serving ({selectedFood.servingSize})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmountMode('grams')}
                    className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                      amountMode === 'grams'
                        ? 'bg-white dark:bg-[#1F242D] text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    By Weight (g)
                  </button>
                </div>

                {amountMode === 'servings' ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.25"
                        min="0.1"
                        inputMode="decimal"
                        value={servingsValue}
                        onChange={(e) => setServingsValue(e.target.value)}
                        className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-4 text-[16px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                      <span className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400">
                        × {selectedFood.servingSize}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['0.5', '1', '1.5', '2'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setServingsValue(preset)}
                          className={`min-h-[40px] min-w-[52px] rounded-xl border px-3 text-sm font-medium tabular-nums transition-colors ${
                            servingsValue === preset
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {preset}×
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="5"
                        min="1"
                        inputMode="decimal"
                        value={gramsValue}
                        onChange={(e) => setGramsValue(e.target.value)}
                        className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-4 text-[16px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                      <span className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400">
                        grams
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['50', '100', '150', '200'].map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGramsValue(g)}
                          className={`min-h-[40px] min-w-[56px] rounded-xl border px-3 text-sm font-medium tabular-nums transition-colors ${
                            gramsValue === g
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {g}g
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Nutrition Preview */}
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Calories
                    </p>
                    <p className="mt-0.5 text-xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                      {computedPortion.calories}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      Protein
                    </p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                      {computedPortion.protein}g
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Carbs
                    </p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                      {computedPortion.carbs}g
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      Fat
                    </p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                      {computedPortion.fat}g
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogSelectedFood}
                className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-base font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.99]"
              >
                <Check className="h-5 w-5" />
                Add to {MEALS.find((m) => m.id === meal)?.label}
              </button>
            </div>
          ) : tab === 'search' ? (
            <div className="space-y-3">
              {/* Search Bar + Favorites Toggle */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="search"
                    placeholder="Search foods, brands, or barcodes…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#15181E] pl-10 pr-3.5 text-[16px] text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyFavorites((v) => !v)}
                  aria-label="Filter favorites"
                  aria-pressed={onlyFavorites}
                  className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    onlyFavorites
                      ? 'border-amber-500 bg-amber-500/12 text-amber-600 dark:text-amber-400'
                      : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#15181E] text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <Star
                    className={`h-4 w-4 ${onlyFavorites ? 'fill-current' : ''}`}
                  />
                </button>
              </div>

              {/* Food List */}
              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
                {filteredFoods.length === 0 ? (
                  <div className="px-5 py-8 text-center space-y-3">
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      No matching foods found in your offline library.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomName(searchQuery.trim());
                        setTab('custom');
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-zinc-950 dark:bg-zinc-100 px-4 text-sm font-medium text-white dark:text-zinc-950"
                    >
                      <Plus className="h-4 w-4" />
                      Create “{searchQuery.trim() || 'Custom Food'}”
                    </button>
                  </div>
                ) : (
                  filteredFoods.slice(0, 60).map((food) => (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => openFoodForPortion(food)}
                      className="flex w-full min-h-[62px] items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                          {food.name}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {food.servingSize} · P {food.protein}g · C {food.carbs}
                          g · F {food.fat}g
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                          {food.calories}
                        </p>
                        <p className="text-[11px] text-zinc-400">kcal</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : tab === 'scan' ? (
            <BarcodeScannerPanel
              onBarcodeDetected={handleBarcodeDetected}
              isLookingUp={isLookingUp}
              lookupNotice={lookupNotice}
            />
          ) : tab === 'meals' ? (
            <div className="space-y-3">
              {savedMeals.length === 0 ? (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No saved meals yet. Create reusable meal bundles in the Food
                  Library tab.
                </div>
              ) : (
                savedMeals.map((sm) => {
                  const totals = sm.items.reduce(
                    (acc, item) => ({
                      calories: acc.calories + item.calories,
                      protein: acc.protein + item.protein,
                      carbs: acc.carbs + item.carbs,
                      fat: acc.fat + item.fat,
                    }),
                    {calories: 0, protein: 0, carbs: 0, fat: 0}
                  );

                  return (
                    <div
                      key={sm.id}
                      className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                          {sm.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                          {sm.items.length} items · {totals.calories} kcal · P{' '}
                          {round1(totals.protein)}g · C {round1(totals.carbs)}g
                          · F {round1(totals.fat)}g
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLogSavedMeal(sm)}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
                      >
                        <Plus className="h-4 w-4" />
                        Log All
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          ) : tab === 'quick' ? (
            <form onSubmit={handleQuickAddSubmit} className="space-y-4">
              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Description (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Bistro lunch, coffee with cream"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Calories (kcal) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    inputMode="numeric"
                    placeholder="450"
                    value={quickCalories}
                    onChange={(e) => setQuickCalories(e.target.value)}
                    className="w-full min-h-[46px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">
                      Protein (g)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      placeholder="0"
                      value={quickProtein}
                      onChange={(e) => setQuickProtein(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-amber-600 dark:text-amber-400 mb-1">
                      Carbs (g)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      placeholder="0"
                      value={quickCarbs}
                      onChange={(e) => setQuickCarbs(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-rose-600 dark:text-rose-400 mb-1">
                      Fat (g)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      placeholder="0"
                      value={quickFat}
                      onChange={(e) => setQuickFat(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-base font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <Flame className="h-4 w-4" />
                Quick Add to {MEALS.find((m) => m.id === meal)?.label}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCustomFoodSubmit} className="space-y-4">
              {customBanner && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  {customBanner}
                </div>
              )}

              <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#15181E] p-4 space-y-3.5">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Food Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Organic Protein Bar"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Brand (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Trader Joe's"
                      value={customBrand}
                      onChange={(e) => setCustomBrand(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Barcode (optional)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="UPC / EAN"
                      value={customBarcode}
                      onChange={(e) => setCustomBarcode(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] font-mono text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Serving Label
                    </label>
                    <input
                      type="text"
                      value={customServingSize}
                      onChange={(e) => setCustomServingSize(e.target.value)}
                      placeholder="1 bar (60g)"
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Serving Weight (g)
                    </label>
                    <input
                      type="number"
                      min="1"
                      inputMode="decimal"
                      value={customServingGrams}
                      onChange={(e) => setCustomServingGrams(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Category
                  </label>
                  <select
                    value={customCategory}
                    onChange={(e) =>
                      setCustomCategory(e.target.value as FoodCategory)
                    }
                    className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] text-zinc-950 dark:text-zinc-50"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Calories *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      inputMode="numeric"
                      placeholder="210"
                      value={customCalories}
                      onChange={(e) => setCustomCalories(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">
                      Protein (g)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      placeholder="20"
                      value={customProtein}
                      onChange={(e) => setCustomProtein(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-amber-600 dark:text-amber-400 mb-1">
                      Carbs (g)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      placeholder="22"
                      value={customCarbs}
                      onChange={(e) => setCustomCarbs(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-rose-600 dark:text-rose-400 mb-1">
                      Fat (g)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      placeholder="7"
                      value={customFat}
                      onChange={(e) => setCustomFat(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 text-[16px] tabular-nums text-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-base font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <Check className="h-5 w-5" />
                Save Locally & Log to {MEALS.find((m) => m.id === meal)?.label}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
