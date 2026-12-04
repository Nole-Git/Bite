import type {FoodCategory, FoodItem, SavedMeal} from '../types/nutrition';

interface RawSeedFood {
  name: string;
  category: FoodCategory;
  servingSize: string;
  servingGrams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

const RAW_SEED_FOODS: RawSeedFood[] = [
  // Protein (16)
  {name: 'Chicken Breast (Cooked)', category: 'Protein', servingSize: '100g', servingGrams: 100, caloriesPer100g: 165, proteinPer100g: 31, carbsPer100g: 0, fatPer100g: 3.6},
  {name: 'Chicken Thigh (Skinless, Cooked)', category: 'Protein', servingSize: '100g', servingGrams: 100, caloriesPer100g: 179, proteinPer100g: 24.8, carbsPer100g: 0, fatPer100g: 8.2},
  {name: 'Atlantic Salmon (Cooked)', category: 'Protein', servingSize: '120g fillet', servingGrams: 120, caloriesPer100g: 206, proteinPer100g: 22.1, carbsPer100g: 0, fatPer100g: 12.4},
  {name: 'Lean Ground Turkey (93/7, Cooked)', category: 'Protein', servingSize: '100g', servingGrams: 100, caloriesPer100g: 176, proteinPer100g: 26, carbsPer100g: 0, fatPer100g: 7.5},
  {name: 'Lean Ground Beef (90/10, Cooked)', category: 'Protein', servingSize: '100g', servingGrams: 100, caloriesPer100g: 214, proteinPer100g: 26.1, carbsPer100g: 0, fatPer100g: 11.4},
  {name: 'Sirloin Steak (Trimmed, Cooked)', category: 'Protein', servingSize: '150g', servingGrams: 150, caloriesPer100g: 201, proteinPer100g: 29.5, carbsPer100g: 0, fatPer100g: 8.4},
  {name: 'Canned Light Tuna (in Water)', category: 'Protein', servingSize: '1 can (112g)', servingGrams: 112, caloriesPer100g: 116, proteinPer100g: 25.5, carbsPer100g: 0, fatPer100g: 0.8},
  {name: 'Shrimp (Cooked)', category: 'Protein', servingSize: '100g', servingGrams: 100, caloriesPer100g: 99, proteinPer100g: 24, carbsPer100g: 0.2, fatPer100g: 0.3},
  {name: 'Cod Fillet (Baked)', category: 'Protein', servingSize: '120g', servingGrams: 120, caloriesPer100g: 105, proteinPer100g: 22.8, carbsPer100g: 0, fatPer100g: 0.9},
  {name: 'Firm Tofu', category: 'Protein', servingSize: '100g', servingGrams: 100, caloriesPer100g: 144, proteinPer100g: 17.3, carbsPer100g: 2.8, fatPer100g: 8.7},
  {name: 'Tempeh', category: 'Protein', servingSize: '85g', servingGrams: 85, caloriesPer100g: 192, proteinPer100g: 20.3, carbsPer100g: 7.6, fatPer100g: 10.8},
  {name: 'Edamame (Shelled, Cooked)', category: 'Protein', servingSize: '1 cup (155g)', servingGrams: 155, caloriesPer100g: 121, proteinPer100g: 11.9, carbsPer100g: 8.9, fatPer100g: 5.2},
  {name: 'Whey Protein Isolate', category: 'Protein', servingSize: '1 scoop (30g)', servingGrams: 30, caloriesPer100g: 370, proteinPer100g: 83.3, carbsPer100g: 3.3, fatPer100g: 1.7},
  {name: 'Turkey Breast Deli Slices', category: 'Protein', servingSize: '56g (2 oz)', servingGrams: 56, caloriesPer100g: 104, proteinPer100g: 21.8, carbsPer100g: 1.8, fatPer100g: 1},
  {name: 'Cooked Lentils', category: 'Protein', servingSize: '1 cup (198g)', servingGrams: 198, caloriesPer100g: 116, proteinPer100g: 9, carbsPer100g: 20.1, fatPer100g: 0.4},
  {name: 'Chickpeas (Cooked)', category: 'Protein', servingSize: '1/2 cup (82g)', servingGrams: 82, caloriesPer100g: 164, proteinPer100g: 8.9, carbsPer100g: 27.4, fatPer100g: 2.6},

  // Dairy & Eggs (11)
  {name: 'Whole Egg (Large)', category: 'Dairy & Eggs', servingSize: '1 large egg (50g)', servingGrams: 50, caloriesPer100g: 143, proteinPer100g: 12.6, carbsPer100g: 0.7, fatPer100g: 9.5},
  {name: 'Liquid Egg Whites', category: 'Dairy & Eggs', servingSize: '100g (~3 whites)', servingGrams: 100, caloriesPer100g: 52, proteinPer100g: 10.9, carbsPer100g: 0.7, fatPer100g: 0.2},
  {name: 'Greek Yogurt (Plain, 0% Fat)', category: 'Dairy & Eggs', servingSize: '170g (3/4 cup)', servingGrams: 170, caloriesPer100g: 59, proteinPer100g: 10.2, carbsPer100g: 3.6, fatPer100g: 0.4},
  {name: 'Greek Yogurt (Plain, 2% Fat)', category: 'Dairy & Eggs', servingSize: '170g (3/4 cup)', servingGrams: 170, caloriesPer100g: 73, proteinPer100g: 9.9, carbsPer100g: 3.9, fatPer100g: 1.9},
  {name: 'Cottage Cheese (Low Fat, 2%)', category: 'Dairy & Eggs', servingSize: '1/2 cup (113g)', servingGrams: 113, caloriesPer100g: 81, proteinPer100g: 11.1, carbsPer100g: 3.6, fatPer100g: 2.3},
  {name: 'Cheddar Cheese', category: 'Dairy & Eggs', servingSize: '28g (1 oz)', servingGrams: 28, caloriesPer100g: 403, proteinPer100g: 24.9, carbsPer100g: 1.3, fatPer100g: 33.1},
  {name: 'Part-Skim Mozzarella', category: 'Dairy & Eggs', servingSize: '28g (1 oz)', servingGrams: 28, caloriesPer100g: 254, proteinPer100g: 24.3, carbsPer100g: 2.8, fatPer100g: 15.9},
  {name: 'Feta Cheese', category: 'Dairy & Eggs', servingSize: '28g (1 oz)', servingGrams: 28, caloriesPer100g: 264, proteinPer100g: 14.2, carbsPer100g: 4.1, fatPer100g: 21.3},
  {name: '2% Reduced-Fat Milk', category: 'Dairy & Eggs', servingSize: '1 cup (244g)', servingGrams: 244, caloriesPer100g: 50, proteinPer100g: 3.3, carbsPer100g: 4.8, fatPer100g: 2},
  {name: 'Unsweetened Almond Milk', category: 'Dairy & Eggs', servingSize: '1 cup (240g)', servingGrams: 240, caloriesPer100g: 13, proteinPer100g: 0.4, carbsPer100g: 0.4, fatPer100g: 1.1},
  {name: 'Oat Milk (Unsweetened)', category: 'Dairy & Eggs', servingSize: '1 cup (240g)', servingGrams: 240, caloriesPer100g: 42, proteinPer100g: 1.2, carbsPer100g: 6.7, fatPer100g: 1.5},

  // Grains & Carbs (14)
  {name: 'Rolled Oats (Dry)', category: 'Grains & Carbs', servingSize: '1/2 cup (40g)', servingGrams: 40, caloriesPer100g: 379, proteinPer100g: 13.2, carbsPer100g: 67.7, fatPer100g: 6.5},
  {name: 'White Rice (Cooked)', category: 'Grains & Carbs', servingSize: '1 cup (158g)', servingGrams: 158, caloriesPer100g: 130, proteinPer100g: 2.7, carbsPer100g: 28.2, fatPer100g: 0.3},
  {name: 'Brown Rice (Cooked)', category: 'Grains & Carbs', servingSize: '1 cup (195g)', servingGrams: 195, caloriesPer100g: 123, proteinPer100g: 2.7, carbsPer100g: 25.6, fatPer100g: 1},
  {name: 'Quinoa (Cooked)', category: 'Grains & Carbs', servingSize: '1 cup (185g)', servingGrams: 185, caloriesPer100g: 120, proteinPer100g: 4.4, carbsPer100g: 21.3, fatPer100g: 1.9},
  {name: 'Sweet Potato (Baked)', category: 'Grains & Carbs', servingSize: '1 medium (114g)', servingGrams: 114, caloriesPer100g: 90, proteinPer100g: 2, carbsPer100g: 20.7, fatPer100g: 0.2},
  {name: 'Russet Potato (Baked)', category: 'Grains & Carbs', servingSize: '1 medium (173g)', servingGrams: 173, caloriesPer100g: 97, proteinPer100g: 2.6, carbsPer100g: 21.4, fatPer100g: 0.1},
  {name: 'Whole Wheat Bread', category: 'Grains & Carbs', servingSize: '1 slice (32g)', servingGrams: 32, caloriesPer100g: 247, proteinPer100g: 13, carbsPer100g: 41.3, fatPer100g: 3.4},
  {name: 'Sourdough Bread', category: 'Grains & Carbs', servingSize: '1 slice (50g)', servingGrams: 50, caloriesPer100g: 274, proteinPer100g: 10.8, carbsPer100g: 51.9, fatPer100g: 2.1},
  {name: 'Whole Wheat Pasta (Cooked)', category: 'Grains & Carbs', servingSize: '1 cup (140g)', servingGrams: 140, caloriesPer100g: 124, proteinPer100g: 5.3, carbsPer100g: 26.5, fatPer100g: 0.5},
  {name: 'Black Beans (Cooked)', category: 'Grains & Carbs', servingSize: '1/2 cup (86g)', servingGrams: 86, caloriesPer100g: 132, proteinPer100g: 8.9, carbsPer100g: 23.7, fatPer100g: 0.5},
  {name: 'Corn Tortilla', category: 'Grains & Carbs', servingSize: '1 tortilla (26g)', servingGrams: 26, caloriesPer100g: 218, proteinPer100g: 5.7, carbsPer100g: 44.6, fatPer100g: 2.9},
  {name: 'Whole Wheat Tortilla', category: 'Grains & Carbs', servingSize: '1 medium (45g)', servingGrams: 45, caloriesPer100g: 310, proteinPer100g: 8.9, carbsPer100g: 53.3, fatPer100g: 6.7},
  {name: 'Rice Cakes (Plain)', category: 'Grains & Carbs', servingSize: '1 cake (9g)', servingGrams: 9, caloriesPer100g: 387, proteinPer100g: 8.2, carbsPer100g: 81.5, fatPer100g: 2.8},
  {name: 'Plain Bagel', category: 'Grains & Carbs', servingSize: '1 bagel (98g)', servingGrams: 98, caloriesPer100g: 257, proteinPer100g: 10, carbsPer100g: 50.5, fatPer100g: 1.6},

  // Produce (20)
  {name: 'Banana', category: 'Produce', servingSize: '1 medium (118g)', servingGrams: 118, caloriesPer100g: 89, proteinPer100g: 1.1, carbsPer100g: 22.8, fatPer100g: 0.3},
  {name: 'Honeycrisp Apple', category: 'Produce', servingSize: '1 medium (182g)', servingGrams: 182, caloriesPer100g: 52, proteinPer100g: 0.3, carbsPer100g: 13.8, fatPer100g: 0.2},
  {name: 'Blueberries (Fresh)', category: 'Produce', servingSize: '1 cup (148g)', servingGrams: 148, caloriesPer100g: 57, proteinPer100g: 0.7, carbsPer100g: 14.5, fatPer100g: 0.3},
  {name: 'Strawberries (Fresh)', category: 'Produce', servingSize: '1 cup (152g)', servingGrams: 152, caloriesPer100g: 32, proteinPer100g: 0.7, carbsPer100g: 7.7, fatPer100g: 0.3},
  {name: 'Raspberries', category: 'Produce', servingSize: '1 cup (123g)', servingGrams: 123, caloriesPer100g: 52, proteinPer100g: 1.2, carbsPer100g: 11.9, fatPer100g: 0.7},
  {name: 'Orange', category: 'Produce', servingSize: '1 medium (131g)', servingGrams: 131, caloriesPer100g: 47, proteinPer100g: 0.9, carbsPer100g: 11.8, fatPer100g: 0.1},
  {name: 'Grapes (Red or Green)', category: 'Produce', servingSize: '1 cup (151g)', servingGrams: 151, caloriesPer100g: 69, proteinPer100g: 0.7, carbsPer100g: 18.1, fatPer100g: 0.2},
  {name: 'Mango (Chunks)', category: 'Produce', servingSize: '1 cup (165g)', servingGrams: 165, caloriesPer100g: 60, proteinPer100g: 0.8, carbsPer100g: 15, fatPer100g: 0.4},
  {name: 'Watermelon', category: 'Produce', servingSize: '1 cup (152g)', servingGrams: 152, caloriesPer100g: 30, proteinPer100g: 0.6, carbsPer100g: 7.6, fatPer100g: 0.2},
  {name: 'Broccoli (Steamed)', category: 'Produce', servingSize: '1 cup (156g)', servingGrams: 156, caloriesPer100g: 35, proteinPer100g: 2.4, carbsPer100g: 7.2, fatPer100g: 0.4},
  {name: 'Baby Spinach (Raw)', category: 'Produce', servingSize: '2 cups (60g)', servingGrams: 60, caloriesPer100g: 23, proteinPer100g: 2.9, carbsPer100g: 3.6, fatPer100g: 0.4},
  {name: 'Kale (Raw)', category: 'Produce', servingSize: '1 cup (67g)', servingGrams: 67, caloriesPer100g: 35, proteinPer100g: 2.9, carbsPer100g: 4.4, fatPer100g: 1.5},
  {name: 'Mixed Salad Greens', category: 'Produce', servingSize: '2 cups (85g)', servingGrams: 85, caloriesPer100g: 17, proteinPer100g: 1.4, carbsPer100g: 3.3, fatPer100g: 0.2},
  {name: 'Carrots (Raw)', category: 'Produce', servingSize: '1 medium (61g)', servingGrams: 61, caloriesPer100g: 41, proteinPer100g: 0.9, carbsPer100g: 9.6, fatPer100g: 0.2},
  {name: 'Bell Pepper (Red)', category: 'Produce', servingSize: '1 medium (119g)', servingGrams: 119, caloriesPer100g: 31, proteinPer100g: 1, carbsPer100g: 6, fatPer100g: 0.3},
  {name: 'Cherry Tomatoes', category: 'Produce', servingSize: '1 cup (149g)', servingGrams: 149, caloriesPer100g: 18, proteinPer100g: 0.9, carbsPer100g: 3.9, fatPer100g: 0.2},
  {name: 'Cucumber (Sliced)', category: 'Produce', servingSize: '1 cup (104g)', servingGrams: 104, caloriesPer100g: 15, proteinPer100g: 0.7, carbsPer100g: 3.6, fatPer100g: 0.1},
  {name: 'Asparagus (Roasted)', category: 'Produce', servingSize: '6 spears (90g)', servingGrams: 90, caloriesPer100g: 22, proteinPer100g: 2.4, carbsPer100g: 4.1, fatPer100g: 0.2},
  {name: 'Brussels Sprouts (Roasted)', category: 'Produce', servingSize: '1 cup (100g)', servingGrams: 100, caloriesPer100g: 43, proteinPer100g: 3.4, carbsPer100g: 9, fatPer100g: 0.3},
  {name: 'Zucchini (Cooked)', category: 'Produce', servingSize: '1 cup (180g)', servingGrams: 180, caloriesPer100g: 17, proteinPer100g: 1.2, carbsPer100g: 3.1, fatPer100g: 0.3},

  // Healthy Fats (10)
  {name: 'Avocado', category: 'Healthy Fats', servingSize: '1/2 medium (75g)', servingGrams: 75, caloriesPer100g: 160, proteinPer100g: 2, carbsPer100g: 8.5, fatPer100g: 14.7},
  {name: 'Extra Virgin Olive Oil', category: 'Healthy Fats', servingSize: '1 tbsp (14g)', servingGrams: 14, caloriesPer100g: 884, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 100},
  {name: 'Almonds (Raw)', category: 'Healthy Fats', servingSize: '28g (~23 nuts)', servingGrams: 28, caloriesPer100g: 579, proteinPer100g: 21.2, carbsPer100g: 21.6, fatPer100g: 49.9},
  {name: 'Walnuts', category: 'Healthy Fats', servingSize: '28g (1 oz)', servingGrams: 28, caloriesPer100g: 654, proteinPer100g: 15.2, carbsPer100g: 13.7, fatPer100g: 65.2},
  {name: 'Natural Peanut Butter', category: 'Healthy Fats', servingSize: '2 tbsp (32g)', servingGrams: 32, caloriesPer100g: 588, proteinPer100g: 25, carbsPer100g: 20, fatPer100g: 50},
  {name: 'Almond Butter', category: 'Healthy Fats', servingSize: '1 tbsp (16g)', servingGrams: 16, caloriesPer100g: 614, proteinPer100g: 21, carbsPer100g: 18.8, fatPer100g: 55.5},
  {name: 'Chia Seeds', category: 'Healthy Fats', servingSize: '2 tbsp (28g)', servingGrams: 28, caloriesPer100g: 486, proteinPer100g: 16.5, carbsPer100g: 42.1, fatPer100g: 30.7},
  {name: 'Ground Flaxseed', category: 'Healthy Fats', servingSize: '2 tbsp (14g)', servingGrams: 14, caloriesPer100g: 534, proteinPer100g: 18.3, carbsPer100g: 28.9, fatPer100g: 42.2},
  {name: 'Hummus', category: 'Healthy Fats', servingSize: '2 tbsp (30g)', servingGrams: 30, caloriesPer100g: 237, proteinPer100g: 7.9, carbsPer100g: 14.3, fatPer100g: 17.1},
  {name: 'Grass-Fed Butter', category: 'Healthy Fats', servingSize: '1 tbsp (14g)', servingGrams: 14, caloriesPer100g: 717, proteinPer100g: 0.9, carbsPer100g: 0.1, fatPer100g: 81.1},

  // Beverages & Pantry (6)
  {name: 'Raw Honey', category: 'Beverages & Pantry', servingSize: '1 tbsp (21g)', servingGrams: 21, caloriesPer100g: 304, proteinPer100g: 0.3, carbsPer100g: 82.4, fatPer100g: 0},
  {name: 'Pure Maple Syrup', category: 'Beverages & Pantry', servingSize: '1 tbsp (20g)', servingGrams: 20, caloriesPer100g: 260, proteinPer100g: 0, carbsPer100g: 67, fatPer100g: 0.1},
  {name: 'Dark Chocolate (70–85% Cacao)', category: 'Beverages & Pantry', servingSize: '28g (3 squares)', servingGrams: 28, caloriesPer100g: 598, proteinPer100g: 7.8, carbsPer100g: 45.9, fatPer100g: 42.6},
  {name: 'Black Coffee (Brewed)', category: 'Beverages & Pantry', servingSize: '1 cup (240ml)', servingGrams: 240, caloriesPer100g: 1, proteinPer100g: 0.1, carbsPer100g: 0, fatPer100g: 0},
  {name: 'Matcha Latte (with Oat Milk)', category: 'Beverages & Pantry', servingSize: '12 oz (355ml)', servingGrams: 355, caloriesPer100g: 34, proteinPer100g: 1.1, carbsPer100g: 5.4, fatPer100g: 1},
  {name: 'Coconut Water', category: 'Beverages & Pantry', servingSize: '1 cup (240ml)', servingGrams: 240, caloriesPer100g: 19, proteinPer100g: 0.7, carbsPer100g: 3.7, fatPer100g: 0.2},
];

const round1 = (n: number) => Math.round(n * 10) / 10;

export function buildSeedFoods(): Omit<FoodItem, 'id'>[] {
  const now = Date.now();
  return RAW_SEED_FOODS.map((item, index) => {
    const ratio = item.servingGrams / 100;
    return {
      name: item.name,
      category: item.category,
      servingSize: item.servingSize,
      servingGrams: item.servingGrams,
      calories: Math.round(item.caloriesPer100g * ratio),
      protein: round1(item.proteinPer100g * ratio),
      carbs: round1(item.carbsPer100g * ratio),
      fat: round1(item.fatPer100g * ratio),
      caloriesPer100g: item.caloriesPer100g,
      proteinPer100g: item.proteinPer100g,
      carbsPer100g: item.carbsPer100g,
      fatPer100g: item.fatPer100g,
      source: 'builtin',
      isFavorite: index < 8,
      createdAt: now - (RAW_SEED_FOODS.length - index) * 1000,
    };
  });
}

export const INITIAL_SAVED_MEALS: Omit<SavedMeal, 'id'>[] = [
  {
    name: 'Morning Protein Oats',
    description: 'Rolled oats, whey isolate, blueberries & chia',
    createdAt: Date.now() - 2000,
    items: [
      {name: 'Rolled Oats (Dry)', servingLabel: '1/2 cup (40g)', servings: 1, calories: 152, protein: 5.3, carbs: 27.1, fat: 2.6},
      {name: 'Whey Protein Isolate', servingLabel: '1 scoop (30g)', servings: 1, calories: 111, protein: 25, carbs: 1, fat: 0.5},
      {name: 'Blueberries (Fresh)', servingLabel: '1/2 cup (74g)', servings: 0.5, calories: 42, protein: 0.5, carbs: 10.7, fat: 0.2},
      {name: 'Chia Seeds', servingLabel: '1 tbsp (14g)', servings: 0.5, calories: 68, protein: 2.3, carbs: 5.9, fat: 4.3},
    ],
  },
  {
    name: 'Balanced Salmon Bowl',
    description: 'Atlantic salmon, brown rice, broccoli & avocado',
    createdAt: Date.now() - 1000,
    items: [
      {name: 'Atlantic Salmon (Cooked)', servingLabel: '120g fillet', servings: 1, calories: 247, protein: 26.5, carbs: 0, fat: 14.9},
      {name: 'Brown Rice (Cooked)', servingLabel: '1 cup (195g)', servings: 1, calories: 240, protein: 5.3, carbs: 49.9, fat: 2},
      {name: 'Broccoli (Steamed)', servingLabel: '1 cup (156g)', servings: 1, calories: 55, protein: 3.7, carbs: 11.2, fat: 0.6},
      {name: 'Avocado', servingLabel: '1/2 medium (75g)', servings: 1, calories: 120, protein: 1.5, carbs: 6.4, fat: 11},
    ],
  },
];
