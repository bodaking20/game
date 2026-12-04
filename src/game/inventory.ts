import { MENU_CONFIG } from './config';
import { getResearchBonuses } from './research';
import type {
  GameNotification,
  InventoryState,
  MenuItemId,
  PersistentGameState,
  RawMaterialId,
  SupplierTierId,
} from './types';

export interface RawMaterialConfig {
  id: RawMaterialId;
  name: string;
  unitLabel: string;
  icon: string;
  baseUnitPrice: number;
  batchSize: number;
  initialStock: number;
  baseCapacity: number;
  description: string;
}

export interface SupplierConfig {
  id: SupplierTierId;
  name: string;
  badge: string;
  tagline: string;
  priceMultiplier: number;
  tipMultiplier: number;
  moodBonus: number;
  mistakeDelta: number; // positive = slightly more mistakes, negative = fewer
  accentColor: string;
}

export const RAW_MATERIAL_ORDER: RawMaterialId[] = [
  'tea_leaves',
  'sugar',
  'coffee_beans',
  'mint',
  'charcoal',
  'water',
];

export const RAW_MATERIALS: Record<RawMaterialId, RawMaterialConfig> = {
  tea_leaves: {
    id: 'tea_leaves',
    name: 'شاي خشن وناعم',
    unitLabel: 'عبوة',
    icon: '🫖',
    baseUnitPrice: 2.2,
    batchSize: 15,
    initialStock: 42,
    baseCapacity: 60,
    description: 'أساس الشاي الكشري والبراد والنعناع في القهوة.',
  },
  sugar: {
    id: 'sugar',
    name: 'سكر أبيض',
    unitLabel: 'كيس',
    icon: '🧂',
    baseUnitPrice: 1.8,
    batchSize: 20,
    initialStock: 48,
    baseCapacity: 70,
    description: 'يدخل في الشاي والقهوة والسحلب والعصاير الساقعة.',
  },
  coffee_beans: {
    id: 'coffee_beans',
    name: 'بن تركي محوّج',
    unitLabel: 'علبة',
    icon: '☕',
    baseUnitPrice: 3.4,
    batchSize: 12,
    initialStock: 36,
    baseCapacity: 55,
    description: 'بن محمّص للسبرتاية والفنجان المظبوط والزيادة.',
  },
  mint: {
    id: 'mint',
    name: 'نعناع بلدي فريش',
    unitLabel: 'ربطة',
    icon: '🌿',
    baseUnitPrice: 2.0,
    batchSize: 12,
    initialStock: 30,
    baseCapacity: 50,
    description: 'مطلوب للعصاير الساقعة والليمون بالنعناع وبونص الانتعاش.',
  },
  charcoal: {
    id: 'charcoal',
    name: 'فحم ليمون للشيشة',
    unitLabel: 'كيلو',
    icon: '🔥',
    baseUnitPrice: 4.0,
    batchSize: 10,
    initialStock: 26,
    baseCapacity: 50,
    description: 'فحم طبيعي نضيف لازم لتشغيل ركن الشيشة بأنواعها.',
  },
  water: {
    id: 'water',
    name: 'مياه نضيفة',
    unitLabel: 'جالون',
    icon: '💧',
    baseUnitPrice: 1.2,
    batchSize: 20,
    initialStock: 56,
    baseCapacity: 80,
    description: 'تستخدم في غلي السماور وتحضير كل المشروبات وتنضيف الكوبايات.',
  },
};

export const SUPPLIER_ORDER: SupplierTierId[] = ['budget', 'standard', 'premium'];

export const SUPPLIERS: Record<SupplierTierId, SupplierConfig> = {
  budget: {
    id: 'budget',
    name: 'تاجر السوق الشعبي',
    badge: 'اقتصادي (-٢٨٪ سعر)',
    tagline: 'أوفر سعر في الجملة، بس الخامة متوسطة وبتقلل البقشيش شوية.',
    priceMultiplier: 0.72,
    tipMultiplier: 0.86,
    moodBonus: -3,
    mistakeDelta: 0.02,
    accentColor: '#fbbf24',
  },
  standard: {
    id: 'standard',
    name: 'مورد الحارة الأمين',
    badge: 'عادي (مظبوط)',
    tagline: 'سعر السوق العادل وجودة ثابتة يعتمد عليها كل يوم.',
    priceMultiplier: 1.0,
    tipMultiplier: 1.04,
    moodBonus: 1,
    mistakeDelta: 0,
    accentColor: '#60a5fa',
  },
  premium: {
    id: 'premium',
    name: 'وكالة المحمصة الفاخرة',
    badge: 'ممتاز (+٢٢٪ بقشيش)',
    tagline: 'خامات نخب أول تخلي الزبون يمدح الطعم ويدفع بقشيش سخي!',
    priceMultiplier: 1.4,
    tipMultiplier: 1.22,
    moodBonus: 5,
    mistakeDelta: -0.02,
    accentColor: '#4ade80',
  },
};

/** Required raw materials consumed per served order of each menu item */
export const MENU_MATERIAL_RECIPE: Record<MenuItemId, Partial<Record<RawMaterialId, number>>> = {
  tea: { tea_leaves: 1, sugar: 1, water: 1 },
  coffee: { coffee_beans: 1, sugar: 1, water: 1 },
  sahlab: { sugar: 1, water: 1 },
  cold_drinks: { sugar: 1, mint: 1, water: 1 },
  shisha_regular: { charcoal: 1, water: 1 },
  shisha_fruit: { charcoal: 1, mint: 1, water: 1 },
  shisha_vip: { charcoal: 2, mint: 1, water: 1 },
};

export const MAX_STORAGE_UPGRADE_LEVEL = 5;
export const STORAGE_CAPACITY_PER_LEVEL = 20;
export const LOW_STOCK_RATIO_THRESHOLD = 0.25;

export function createInitialInventoryState(): InventoryState {
  const stock = {} as Record<RawMaterialId, number>;
  const qualityByMaterial = {} as Record<RawMaterialId, SupplierTierId>;
  for (const id of RAW_MATERIAL_ORDER) {
    stock[id] = RAW_MATERIALS[id].initialStock;
    qualityByMaterial[id] = 'standard';
  }
  return {
    stock,
    qualityByMaterial,
    activeSupplier: 'standard',
    storageUpgradeLevel: 0,
    alertedLowMaterials: [],
    totalPurchases: 0,
    totalSpentOnSupplies: 0,
  };
}

export function getMaterialCapacity(state: PersistentGameState, materialId: RawMaterialId): number {
  const base = RAW_MATERIALS[materialId].baseCapacity;
  const upgradeBonus = (state.inventory?.storageUpgradeLevel ?? 0) * STORAGE_CAPACITY_PER_LEVEL;
  const researchBonus = getResearchBonuses(state).storageCapacityBonus;
  return base + upgradeBonus + researchBonus;
}

export function getStorageUpgradeCost(currentLevel: number): number {
  return Math.round(220 * Math.pow(1.65, Math.max(0, currentLevel)));
}

export interface MarketPriceInfo {
  unitPrice: number;
  batchPrice: number;
  batchSize: number;
  crisisMultiplier: number;
  crisisLabel: string | null;
  trend: 'surge' | 'discount' | 'normal';
}

/**
 * Computes live supplier price factoring in:
 * 1) Active / recent economic price crises (sugar_price_spike, coffee_bean_shortage, suppliers_strike, charcoal_crisis, water_cut_street, mint_harvest_boom)
 * 2) Supplier tier multiplier (budget/standard/premium)
 * 3) Research supplier network discount
 * 4) Gentle deterministic daily market drift
 */
export function getMaterialMarketPrice(
  state: PersistentGameState,
  materialId: RawMaterialId,
  supplierId: SupplierTierId = state.inventory?.activeSupplier ?? 'standard'
): MarketPriceInfo {
  const cfg = RAW_MATERIALS[materialId];
  const supplier = SUPPLIERS[supplierId];
  const activeEventId = state.economicEvents?.activeEventId ?? null;
  const activeEffectSources = new Set(
    (state.economicEvents?.activeEffects ?? [])
      .filter((ef) => ef.remainingSeconds > 0)
      .map((ef) => ef.sourceEventId)
  );
  const hasCrisis = (id: string) => activeEventId === id || activeEffectSources.has(id);

  let crisisMultiplier = 1.0;
  let crisisLabel: string | null = null;

  if (materialId === 'sugar' && hasCrisis('sugar_price_spike')) {
    crisisMultiplier = 1.65;
    crisisLabel = 'أزمة غلاء السكر (+٦٥٪)';
  } else if (materialId === 'coffee_beans' && hasCrisis('coffee_bean_shortage')) {
    crisisMultiplier = 1.7;
    crisisLabel = 'أزمة البن المحوّج (+٧٠٪)';
  } else if (
    (materialId === 'coffee_beans' || materialId === 'tea_leaves') &&
    hasCrisis('suppliers_strike')
  ) {
    crisisMultiplier = 1.55;
    crisisLabel = 'إضراب الموردين (+٥٥٪)';
  } else if (materialId === 'charcoal' && hasCrisis('charcoal_crisis')) {
    crisisMultiplier = 1.75;
    crisisLabel = 'أزمة فحم الشيشة (+٧٥٪)';
  } else if (materialId === 'water' && hasCrisis('water_cut_street')) {
    crisisMultiplier = 1.6;
    crisisLabel = 'انقطاع المياه (+٦٠٪)';
  } else if (materialId === 'mint' && hasCrisis('mint_harvest_boom')) {
    crisisMultiplier = 0.6;
    crisisLabel = 'موسم النعناع (-٤٠٪)';
  }

  // Deterministic mild daily market variation (±8%)
  const daySeed = (state.dayNumber ?? 1) * 17 + RAW_MATERIAL_ORDER.indexOf(materialId) * 31;
  const dailyWave = 1 + (Math.sin(daySeed) * 0.08);

  const researchDiscount = getResearchBonuses(state).supplierDiscountMultiplier;
  const unitPrice = Math.max(
    0.6,
    Math.round(cfg.baseUnitPrice * supplier.priceMultiplier * crisisMultiplier * dailyWave * researchDiscount * 10) / 10
  );
  const batchPrice = Math.max(5, Math.round(unitPrice * cfg.batchSize));
  const trend: MarketPriceInfo['trend'] =
    crisisMultiplier >= 1.15 ? 'surge' : crisisMultiplier <= 0.85 ? 'discount' : 'normal';

  return {
    unitPrice,
    batchPrice,
    batchSize: cfg.batchSize,
    crisisMultiplier,
    crisisLabel,
    trend,
  };
}

export function getMenuItemStockStatus(
  state: PersistentGameState,
  itemId: MenuItemId
): { inStock: boolean; missingMaterials: RawMaterialId[]; lowMaterials: RawMaterialId[] } {
  const inv = state.inventory;
  if (!inv) return { inStock: true, missingMaterials: [], lowMaterials: [] };
  const recipe = MENU_MATERIAL_RECIPE[itemId];
  const missingMaterials: RawMaterialId[] = [];
  const lowMaterials: RawMaterialId[] = [];

  for (const [mat, qty] of Object.entries(recipe) as [RawMaterialId, number][]) {
    const have = inv.stock[mat] ?? 0;
    const cap = getMaterialCapacity(state, mat);
    if (have < qty) {
      missingMaterials.push(mat);
    } else if (have <= Math.ceil(cap * LOW_STOCK_RATIO_THRESHOLD)) {
      lowMaterials.push(mat);
    }
  }

  return {
    inStock: missingMaterials.length === 0,
    missingMaterials,
    lowMaterials,
  };
}

export function getLockedMenuItemsByShortage(state: PersistentGameState): MenuItemId[] {
  const locked: MenuItemId[] = [];
  for (const itemId of Object.keys(MENU_CONFIG) as MenuItemId[]) {
    if (!state.unlockedMenuItems[itemId]) continue;
    if (MENU_CONFIG[itemId].requiresShishaMaster && state.staffLevels.shisha_master <= 0) continue;
    if (!getMenuItemStockStatus(state, itemId).inStock) {
      locked.push(itemId);
    }
  }
  return locked;
}

/**
 * Returns materials currently low or empty that are actually needed by currently unlocked menu items.
 */
export function getInventoryAlerts(state: PersistentGameState): {
  empty: RawMaterialId[];
  low: RawMaterialId[];
} {
  const inv = state.inventory;
  if (!inv) return { empty: [], low: [] };

  const neededSet = new Set<RawMaterialId>();
  for (const itemId of Object.keys(MENU_CONFIG) as MenuItemId[]) {
    if (!state.unlockedMenuItems[itemId]) continue;
    if (MENU_CONFIG[itemId].requiresShishaMaster && state.staffLevels.shisha_master <= 0) continue;
    for (const mat of Object.keys(MENU_MATERIAL_RECIPE[itemId]) as RawMaterialId[]) {
      neededSet.add(mat);
    }
  }

  const empty: RawMaterialId[] = [];
  const low: RawMaterialId[] = [];
  for (const mat of RAW_MATERIAL_ORDER) {
    if (!neededSet.has(mat)) continue;
    const have = inv.stock[mat] ?? 0;
    const cap = getMaterialCapacity(state, mat);
    if (have <= 0) {
      empty.push(mat);
    } else if (have <= Math.ceil(cap * LOW_STOCK_RATIO_THRESHOLD)) {
      low.push(mat);
    }
  }

  return { empty, low };
}

export interface InventoryQualityBonuses {
  tipMultiplier: number;
  moodBonus: number;
  mistakeDelta: number;
  dominantTier: SupplierTierId;
}

/**
 * Computes quality impact on tips, mood, and mistake chance based on the supplier quality
 * of stocked materials (weighted across all stocked ingredients, or for a specific menu item).
 */
export function getInventoryQualityBonuses(
  state: PersistentGameState,
  itemId?: MenuItemId
): InventoryQualityBonuses {
  const inv = state.inventory;
  if (!inv) {
    return { tipMultiplier: 1, moodBonus: 0, mistakeDelta: 0, dominantTier: 'standard' };
  }

  const materials: RawMaterialId[] = itemId
    ? (Object.keys(MENU_MATERIAL_RECIPE[itemId]) as RawMaterialId[])
    : RAW_MATERIAL_ORDER.filter((m) => (inv.stock[m] ?? 0) > 0);

  if (materials.length === 0) {
    return { tipMultiplier: 1, moodBonus: 0, mistakeDelta: 0, dominantTier: inv.activeSupplier };
  }

  let tipSum = 0;
  let moodSum = 0;
  let mistakeSum = 0;
  const counts: Record<SupplierTierId, number> = { budget: 0, standard: 0, premium: 0 };

  for (const mat of materials) {
    const tier = inv.qualityByMaterial[mat] ?? 'standard';
    const cfg = SUPPLIERS[tier];
    tipSum += cfg.tipMultiplier;
    moodSum += cfg.moodBonus;
    mistakeSum += cfg.mistakeDelta;
    counts[tier] += 1;
  }

  const dominantTier: SupplierTierId =
    counts.premium >= counts.standard && counts.premium >= counts.budget
      ? 'premium'
      : counts.budget > counts.standard
      ? 'budget'
      : 'standard';

  return {
    tipMultiplier: Math.round((tipSum / materials.length) * 1000) / 1000,
    moodBonus: Math.round(moodSum / materials.length),
    mistakeDelta: Math.round((mistakeSum / materials.length) * 1000) / 1000,
    dominantTier,
  };
}

/**
 * Consumes ingredients for a served order (respecting research conservation chances),
 * and generates a low-stock/empty warning notification once per shortage cycle.
 */
export function consumeMaterialsForOrder(
  state: PersistentGameState,
  itemId: MenuItemId,
  rng: () => number = Math.random,
  now: number = Date.now()
): { consumed: Partial<Record<RawMaterialId, number>>; notification: GameNotification | null } {
  if (!state.inventory) {
    state.inventory = createInitialInventoryState();
  }
  const inv = state.inventory;
  const recipe = MENU_MATERIAL_RECIPE[itemId];
  const researchBonuses = getResearchBonuses(state);
  const consumed: Partial<Record<RawMaterialId, number>> = {};
  let newlyLow: RawMaterialId | null = null;
  let newlyEmpty: RawMaterialId | null = null;

  for (const [mat, qty] of Object.entries(recipe) as [RawMaterialId, number][]) {
    // Research conservation chance (e.g., water filter or mint infusion saves a unit occasionally)
    const saveChance =
      mat === 'water'
        ? researchBonuses.waterSaveChance
        : mat === 'mint'
        ? researchBonuses.mintSaveChance
        : 0;
    if (saveChance > 0 && rng() < saveChance) {
      continue;
    }

    const before = inv.stock[mat] ?? 0;
    const after = Math.max(0, before - qty);
    inv.stock[mat] = after;
    consumed[mat] = before - after;

    const cap = getMaterialCapacity(state, mat);
    const lowThreshold = Math.ceil(cap * LOW_STOCK_RATIO_THRESHOLD);
    if (after === 0 && before > 0) {
      newlyEmpty = mat;
    } else if (after <= lowThreshold && !inv.alertedLowMaterials.includes(mat)) {
      inv.alertedLowMaterials = [...inv.alertedLowMaterials, mat];
      newlyLow = mat;
    }
  }

  let notification: GameNotification | null = null;
  if (newlyEmpty) {
    const matCfg = RAW_MATERIALS[newlyEmpty];
    notification = {
      id: `inv_empty_${newlyEmpty}_${now}`,
      timestamp: now,
      category: 'inspector',
      title: `نفاد ${matCfg.name}!`,
      message: `${matCfg.name} خلص من المخزن والأصناف المرتبطة بيه اتقفلت مؤقتاً — اطلب توريد فوراً!`,
      read: false,
    };
    state.notifications = [notification, ...state.notifications].slice(0, 30);
  } else if (newlyLow) {
    const matCfg = RAW_MATERIALS[newlyLow];
    notification = {
      id: `inv_low_${newlyLow}_${now}`,
      timestamp: now,
      category: 'customers',
      title: `تنبيه مخزون: ${matCfg.name} قرب يخلص`,
      message: `باقي ${inv.stock[newlyLow]} ${matCfg.unitLabel} من ${matCfg.name} — افتح المخزون واطلب من المورد قبل ما يخلص.`,
      read: false,
    };
    state.notifications = [notification, ...state.notifications].slice(0, 30);
  }

  return { consumed, notification };
}

export function setActiveSupplier(state: PersistentGameState, supplierId: SupplierTierId): void {
  if (!state.inventory) {
    state.inventory = createInitialInventoryState();
  }
  state.inventory = {
    ...state.inventory,
    activeSupplier: supplierId,
  };
}

export function buyMaterialStock(
  state: PersistentGameState,
  materialId: RawMaterialId,
  mode: 'batch' | 'fill' = 'batch',
  supplierId: SupplierTierId = state.inventory?.activeSupplier ?? 'standard'
): { ok: true; unitsBought: number; cost: number } | { ok: false; reason: string } {
  if (!state.inventory) {
    state.inventory = createInitialInventoryState();
  }
  const inv = state.inventory;
  const cap = getMaterialCapacity(state, materialId);
  const current = inv.stock[materialId] ?? 0;
  const room = Math.max(0, cap - current);
  if (room <= 0) {
    return { ok: false, reason: 'المخزن مليان على آخره من الصنف ده!' };
  }

  const market = getMaterialMarketPrice(state, materialId, supplierId);
  const unitsToBuy = mode === 'fill' ? room : Math.min(room, market.batchSize);
  const cost = Math.max(1, Math.round(unitsToBuy * market.unitPrice));

  if (state.money < cost) {
    return { ok: false, reason: `محتاج ${cost.toLocaleString('ar-EG')} ج للشراء.` };
  }

  state.money -= cost;
  inv.stock[materialId] = current + unitsToBuy;
  inv.qualityByMaterial[materialId] = supplierId;
  inv.totalPurchases += 1;
  inv.totalSpentOnSupplies += cost;

  if (inv.stock[materialId] > Math.ceil(cap * LOW_STOCK_RATIO_THRESHOLD)) {
    inv.alertedLowMaterials = inv.alertedLowMaterials.filter((m) => m !== materialId);
  }

  return { ok: true, unitsBought: unitsToBuy, cost };
}

export function restockAllLowMaterials(
  state: PersistentGameState,
  supplierId: SupplierTierId = state.inventory?.activeSupplier ?? 'standard'
): { ok: boolean; boughtCount: number; totalCost: number; message: string } {
  if (!state.inventory) {
    state.inventory = createInitialInventoryState();
  }
  let boughtCount = 0;
  let totalCost = 0;

  for (const mat of RAW_MATERIAL_ORDER) {
    const cap = getMaterialCapacity(state, mat);
    const have = state.inventory.stock[mat] ?? 0;
    if (have <= Math.ceil(cap * 0.5)) {
      const res = buyMaterialStock(state, mat, 'batch', supplierId);
      if (res.ok) {
        boughtCount += 1;
        totalCost += res.cost;
      }
    }
  }

  if (boughtCount === 0) {
    return {
      ok: false,
      boughtCount: 0,
      totalCost: 0,
      message: 'مفيش نواقص محتاجة توريد أو الخزنة مش مكفية دلوقتي.',
    };
  }

  return {
    ok: true,
    boughtCount,
    totalCost,
    message: `تم توريد ${boughtCount} خامات بنجاح بتكلفة ${totalCost.toLocaleString('ar-EG')} ج!`,
  };
}

export function upgradeInventoryStorage(
  state: PersistentGameState
): { ok: true; newLevel: number; cost: number } | { ok: false; reason: string } {
  if (!state.inventory) {
    state.inventory = createInitialInventoryState();
  }
  const level = state.inventory.storageUpgradeLevel ?? 0;
  if (level >= MAX_STORAGE_UPGRADE_LEVEL) {
    return { ok: false, reason: 'المخزن وصل لأقصى سعة!' };
  }
  const cost = getStorageUpgradeCost(level);
  if (state.money < cost) {
    return { ok: false, reason: `محتاج ${cost.toLocaleString('ar-EG')} ج لتوسيع المخزن.` };
  }
  state.money -= cost;
  state.inventory.storageUpgradeLevel = level + 1;
  return { ok: true, newLevel: level + 1, cost };
}
