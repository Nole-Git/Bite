import {db} from '../db/database';
import type {FoodItem} from '../types/nutrition';

export interface BarcodeLookupResult {
  status: 'found-local' | 'found-online' | 'not-found' | 'offline';
  barcode: string;
  food?: FoodItem;
  message: string;
}

interface OpenFoodFactsResponse {
  status?: number;
  product?: {
    product_name?: string;
    brands?: string;
    serving_size?: string;
    serving_quantity?: number | string;
    nutriments?: Record<string, number | string | undefined>;
  };
}

const toNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

function parseServingGrams(servingSize?: string, servingQty?: number | string): number {
  const qty = toNumber(servingQty);
  if (qty && qty > 0 && qty <= 2000) return Math.round(qty);

  if (servingSize) {
    const match = servingSize.match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/i);
    if (match) {
      const parsed = parseFloat(match[1]);
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= 2000) {
        return Math.round(parsed);
      }
    }
  }
  return 100;
}

export async function lookupBarcode(rawBarcode: string): Promise<BarcodeLookupResult> {
  const barcode = rawBarcode.trim().replace(/\s+/g, '');
  if (!barcode) {
    return {
      status: 'not-found',
      barcode: '',
      message: 'Please enter a valid barcode number.',
    };
  }

  // Step 1: Check local IndexedDB cache first (instant & 100% offline)
  const cached = await db.foods.where('barcode').equals(barcode).first();
  if (cached) {
    return {
      status: 'found-local',
      barcode,
      food: cached,
      message: 'Loaded instantaneously from your offline food cache.',
    };
  }

  // Step 2: Check connectivity before fetching Open Food Facts
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: 'offline',
      barcode,
      message: 'You are currently offline. Enter the nutrition label once to save this barcode locally.',
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
      barcode
    )}.json?fields=product_name,brands,serving_size,serving_quantity,nutriments`;

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        status: 'not-found',
        barcode,
        message: 'Product not found in Open Food Facts. Enter the label below to save it locally.',
      };
    }

    const json = (await response.json()) as OpenFoodFactsResponse;
    if (json.status !== 1 || !json.product) {
      return {
        status: 'not-found',
        barcode,
        message: 'Barcode not recognized in Open Food Facts. Add it once to cache it offline.',
      };
    }

    const {product} = json;
    const nutriments = product.nutriments ?? {};

    const kcal100 =
      toNumber(nutriments['energy-kcal_100g']) ??
      toNumber(nutriments['energy-kcal']) ??
      (toNumber(nutriments['energy_100g']) ? (toNumber(nutriments['energy_100g'])! / 4.184) : undefined);

    const kcalServing = toNumber(nutriments['energy-kcal_serving']);
    const servingGrams = parseServingGrams(product.serving_size, product.serving_quantity);
    const ratio = servingGrams / 100;

    const protein100 =
      toNumber(nutriments['proteins_100g']) ??
      toNumber(nutriments['proteins']) ??
      0;
    const carbs100 =
      toNumber(nutriments['carbohydrates_100g']) ??
      toNumber(nutriments['carbohydrates']) ??
      0;
    const fat100 =
      toNumber(nutriments['fat_100g']) ??
      toNumber(nutriments['fat']) ??
      0;

    const resolvedKcal100 = Math.max(
      0,
      Math.round(
        kcal100 ??
          (kcalServing !== undefined && servingGrams > 0 ? (kcalServing / servingGrams) * 100 : 0)
      )
    );

    const calories = Math.max(
      0,
      Math.round(kcalServing ?? resolvedKcal100 * ratio)
    );
    const protein = round1(
      toNumber(nutriments['proteins_serving']) ?? protein100 * ratio
    );
    const carbs = round1(
      toNumber(nutriments['carbohydrates_serving']) ?? carbs100 * ratio
    );
    const fat = round1(
      toNumber(nutriments['fat_serving']) ?? fat100 * ratio
    );

    const name = product.product_name?.trim() || `Scanned Item (${barcode})`;
    const brand = product.brands?.split(',')[0]?.trim() || undefined;
    const servingSize = product.serving_size?.trim() || `${servingGrams}g`;

    const newFood: Omit<FoodItem, 'id'> = {
      name,
      brand,
      barcode,
      category: 'Scanned & Custom',
      servingSize,
      servingGrams,
      calories,
      protein,
      carbs,
      fat,
      caloriesPer100g: resolvedKcal100,
      proteinPer100g: round1(protein100),
      carbsPer100g: round1(carbs100),
      fatPer100g: round1(fat100),
      source: 'openfoodfacts',
      isFavorite: false,
      createdAt: Date.now(),
    };

    const id = await db.foods.add(newFood);

    return {
      status: 'found-online',
      barcode,
      food: {...newFood, id},
      message: 'Fetched from Open Food Facts and cached locally for offline use.',
    };
  } catch {
    return {
      status: 'offline',
      barcode,
      message:
        'Could not reach Open Food Facts right now. Enter the label details once to save it offline.',
    };
  }
}
