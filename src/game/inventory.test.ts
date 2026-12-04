import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState, getAvailableMenuItems, calculateTipAmount } from './economy';
import {
  buyMaterialStock,
  consumeMaterialsForOrder,
  getInventoryAlerts,
  getInventoryQualityBonuses,
  getLockedMenuItemsByShortage,
  getMaterialCapacity,
  getMaterialMarketPrice,
  getMenuItemStockStatus,
  RAW_MATERIAL_ORDER,
  RAW_MATERIALS,
  restockAllLowMaterials,
  setActiveSupplier,
  STORAGE_CAPACITY_PER_LEVEL,
  SUPPLIERS,
  upgradeInventoryStorage,
} from './inventory';

test('inventory initializes all 6 raw materials within capacity with standard supplier', () => {
  const state = createInitialPersistentState(1000);
  assert.equal(RAW_MATERIAL_ORDER.length, 6);
  assert.equal(state.inventory.activeSupplier, 'standard');
  for (const mat of RAW_MATERIAL_ORDER) {
    assert.equal(state.inventory.stock[mat], RAW_MATERIALS[mat].initialStock);
    assert.ok(state.inventory.stock[mat] <= getMaterialCapacity(state, mat));
  }
});

test('shortage locks affected menu items and removes them from available items', () => {
  const state = createInitialPersistentState(1000);
  state.unlockedMenuItems.tea = true;
  state.unlockedMenuItems.coffee = true;
  state.inventory.stock.coffee_beans = 0;

  assert.equal(getMenuItemStockStatus(state, 'coffee').inStock, false);
  assert.deepEqual(getMenuItemStockStatus(state, 'coffee').missingMaterials, ['coffee_beans']);
  assert.equal(getMenuItemStockStatus(state, 'tea').inStock, true);

  const locked = getLockedMenuItemsByShortage(state);
  assert.ok(locked.includes('coffee'));
  assert.ok(!locked.includes('tea'));

  const available = getAvailableMenuItems(state);
  assert.ok(!available.includes('coffee'));
  assert.ok(available.includes('tea'));

  const alerts = getInventoryAlerts(state);
  assert.ok(alerts.empty.includes('coffee_beans'));
});

test('consuming materials generates low-stock alert before shortage and empty alert at 0', () => {
  const state = createInitialPersistentState(1000);
  const teaCap = getMaterialCapacity(state, 'tea_leaves');
  const lowThreshold = Math.ceil(teaCap * 0.25);

  state.inventory.stock.tea_leaves = lowThreshold + 1;
  const resLow = consumeMaterialsForOrder(state, 'tea', () => 0.99, 2000);
  assert.equal(state.inventory.stock.tea_leaves, lowThreshold);
  assert.ok(resLow.notification !== null);
  assert.ok(resLow.notification.title.includes('تنبيه مخزون'));

  state.inventory.stock.tea_leaves = 1;
  const resEmpty = consumeMaterialsForOrder(state, 'tea', () => 0.99, 3000);
  assert.equal(state.inventory.stock.tea_leaves, 0);
  assert.ok(resEmpty.notification !== null);
  assert.ok(resEmpty.notification.title.includes('نفاد'));
});

test('3 suppliers affect purchase price and quality bonuses (tips, mood, mistakes)', () => {
  const state = createInitialPersistentState(1000);
  state.money = 5000;
  state.inventory.stock.tea_leaves = 10;
  state.inventory.stock.sugar = 10;
  state.inventory.stock.water = 10;

  const budgetPrice = getMaterialMarketPrice(state, 'tea_leaves', 'budget').unitPrice;
  const standardPrice = getMaterialMarketPrice(state, 'tea_leaves', 'standard').unitPrice;
  const premiumPrice = getMaterialMarketPrice(state, 'tea_leaves', 'premium').unitPrice;

  assert.ok(budgetPrice < standardPrice);
  assert.ok(standardPrice < premiumPrice);

  setActiveSupplier(state, 'premium');
  assert.equal(buyMaterialStock(state, 'tea_leaves', 'batch').ok, true);
  assert.equal(buyMaterialStock(state, 'sugar', 'batch').ok, true);
  assert.equal(buyMaterialStock(state, 'water', 'batch').ok, true);

  const premiumBonuses = getInventoryQualityBonuses(state, 'tea');
  assert.equal(premiumBonuses.dominantTier, 'premium');
  assert.equal(premiumBonuses.tipMultiplier, SUPPLIERS.premium.tipMultiplier);

  const premiumTip = calculateTipAmount(state, 100, 'tea');

  setActiveSupplier(state, 'budget');
  state.inventory.stock.tea_leaves = 5;
  state.inventory.stock.sugar = 5;
  state.inventory.stock.water = 5;
  assert.equal(buyMaterialStock(state, 'tea_leaves', 'batch').ok, true);
  assert.equal(buyMaterialStock(state, 'sugar', 'batch').ok, true);
  assert.equal(buyMaterialStock(state, 'water', 'batch').ok, true);

  const budgetTip = calculateTipAmount(state, 100, 'tea');
  assert.ok(premiumTip > budgetTip);
});

test('dynamic market prices react to existing economic price crises and mint harvest boom', () => {
  const state = createInitialPersistentState(1000);
  const normalSugar = getMaterialMarketPrice(state, 'sugar', 'standard');
  assert.equal(normalSugar.crisisMultiplier, 1);

  state.economicEvents.activeEventId = 'sugar_price_spike';
  const spikeSugar = getMaterialMarketPrice(state, 'sugar', 'standard');
  assert.equal(spikeSugar.crisisMultiplier, 1.65);
  assert.equal(spikeSugar.trend, 'surge');
  assert.ok(spikeSugar.unitPrice > normalSugar.unitPrice);

  state.economicEvents.activeEventId = 'mint_harvest_boom';
  const cheapMint = getMaterialMarketPrice(state, 'mint', 'standard');
  assert.equal(cheapMint.crisisMultiplier, 0.6);
  assert.equal(cheapMint.trend, 'discount');

  state.economicEvents.activeEventId = 'suppliers_strike';
  const strikeCoffee = getMaterialMarketPrice(state, 'coffee_beans', 'standard');
  const strikeTea = getMaterialMarketPrice(state, 'tea_leaves', 'standard');
  assert.equal(strikeCoffee.crisisMultiplier, 1.55);
  assert.equal(strikeTea.crisisMultiplier, 1.55);
});

test('storage upgrade increases capacity and restockAllLowMaterials replenishes low stock', () => {
  const state = createInitialPersistentState(1000);
  state.money = 3000;
  const capBefore = getMaterialCapacity(state, 'tea_leaves');

  const upg = upgradeInventoryStorage(state);
  assert.equal(upg.ok, true);
  const capAfter = getMaterialCapacity(state, 'tea_leaves');
  assert.equal(capAfter, capBefore + STORAGE_CAPACITY_PER_LEVEL);

  state.inventory.stock.tea_leaves = 2;
  state.inventory.stock.sugar = 3;
  const restock = restockAllLowMaterials(state);
  assert.equal(restock.ok, true);
  assert.ok(restock.boughtCount >= 2);
  assert.ok(state.inventory.stock.tea_leaves > 2);
  assert.ok(state.inventory.stock.sugar > 3);
});
