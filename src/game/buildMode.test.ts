import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultBranchLayout,
  createInitialBuildModeState,
  FLOOR_THEMES,
  FURNITURE_CATALOG,
  getBuildModeDecorMoodBonus,
  moveFurnitureItem,
  placeNewFurnitureItem,
  popUndoSnapshot,
  pushUndoSnapshot,
  resolveBranchVisualPalette,
  rotateFurnitureItem,
  sellFurnitureItem,
  setBranchFloorTheme,
  setBranchWallTheme,
  snapToBuildGrid,
  syncBranchTablesWithLayout,
  validateBranchLayout,
  WALL_THEMES,
} from './buildMode';
import { createInitialPersistentState } from './economy';
import type { PlacedFurnitureItem } from './types';

test('snapToBuildGrid snaps coordinates onto 0.5-tile grid cleanly', () => {
  assert.deepEqual(snapToBuildGrid(2.3, 4.7), { ix: 2.5, iy: 4.5 });
  assert.deepEqual(snapToBuildGrid(3.1, 3.9), { ix: 3.0, iy: 4.0 });
});

test('createDefaultBranchLayout builds valid, reachable indoor layout for starting tables', () => {
  const layout = createDefaultBranchLayout('imbaba', 3);
  assert.equal(layout.floorThemeId, 'default');
  assert.equal(layout.wallThemeId, 'default');
  assert.equal(layout.items.length, 3);
  const check = validateBranchLayout(layout.items, false);
  assert.equal(check.valid, true);
  assert.deepEqual(check.unreachableTableIds, []);
});

test('moveFurnitureItem enforces bounds, sidewalk permit, collision, and doorway clearance', () => {
  const layout = createDefaultBranchLayout('imbaba', 3);
  const firstId = layout.items[0].id;

  // Valid indoor move to open tile
  const validMove = moveFurnitureItem(layout, firstId, 4.5, 4.0, false);
  assert.equal(validMove.ok, true);
  assert.equal(validMove.layout.items[0].ix, 4.5);
  assert.equal(validMove.layout.items[0].iy, 4.0);

  // Reject placing directly on top of another table (collision)
  const secondItem = validMove.layout.items[1];
  const collide = moveFurnitureItem(validMove.layout, firstId, secondItem.ix, secondItem.iy, false);
  assert.equal(collide.ok, false);
  assert.ok(collide.reason);

  // Reject moving to sidewalk without permit
  const sidewalkNoPermit = moveFurnitureItem(validMove.layout, firstId, 2.0, 5.5, false);
  assert.equal(sidewalkNoPermit.ok, false);

  // Allow moving to sidewalk when permit is owned
  const sidewalkWithPermit = moveFurnitureItem(validMove.layout, firstId, 2.0, 5.5, true);
  assert.equal(sidewalkWithPermit.ok, true);

  // Reject blocking the doorway (entrance is at 3.5, 5.0)
  const blockDoor = moveFurnitureItem(validMove.layout, firstId, 3.5, 4.5, false);
  assert.equal(blockDoor.ok, false);
});

test('validateBranchLayout BFS detects completely walled-off unreachable tables', () => {
  // Surround a table at (4.5, 3.0) with blocking decor on every side so no walkable path reaches it
  const items: PlacedFurnitureItem[] = [
    { id: 'table_slot_0', kind: 'table_baladi', ix: 4.5, iy: 3.0, rotation: 0, tableSlotIndex: 0 },
    { id: 'b1', kind: 'bench_street', ix: 3.5, iy: 2.0, rotation: 0 },
    { id: 'b2', kind: 'bench_street', ix: 3.5, iy: 3.0, rotation: 0 },
    { id: 'b3', kind: 'bench_street', ix: 3.5, iy: 4.0, rotation: 0 },
    { id: 'b4', kind: 'bench_street', ix: 4.5, iy: 4.0, rotation: 0 },
    { id: 'b5', kind: 'bench_street', ix: 5.5, iy: 4.0, rotation: 0 },
    { id: 'b6', kind: 'bench_street', ix: 5.5, iy: 3.0, rotation: 0 },
    { id: 'b7', kind: 'bench_street', ix: 5.5, iy: 2.0, rotation: 0 },
    { id: 'b8', kind: 'bench_street', ix: 4.5, iy: 2.0, rotation: 0 },
  ];

  const check = validateBranchLayout(items, false);
  assert.equal(check.valid, false);
  assert.ok(check.unreachableTableIds.includes('table_slot_0'));
});

test('rotateFurnitureItem cycles 0 -> 90 -> 180 -> 270 -> 0', () => {
  let layout = createDefaultBranchLayout('imbaba', 2);
  const id = layout.items[0].id;
  for (const expected of [90, 180, 270, 0]) {
    const res = rotateFurnitureItem(layout, id);
    assert.equal(res.ok, true);
    assert.equal(res.rotation, expected);
    layout = res.layout;
  }
});

test('placeNewFurnitureItem and sellFurnitureItem manage decor and protect last table', () => {
  let layout = createDefaultBranchLayout('imbaba', 2);
  const placed = placeNewFurnitureItem(layout, 'plant_pot', 5.5, 4.0, false);
  assert.equal(placed.ok, true);
  assert.ok(placed.item);
  layout = placed.layout;

  // Selling decor refunds cost portion and removes it
  const soldDecor = sellFurnitureItem(layout, placed.item!.id);
  assert.equal(soldDecor.ok, true);
  assert.equal(soldDecor.wasTable, false);
  assert.equal(soldDecor.refund, FURNITURE_CATALOG.plant_pot.sellRefund);
  layout = soldDecor.layout;

  // Selling one of two tables succeeds and re-indexes remaining table to slot 0
  const soldTable1 = sellFurnitureItem(layout, layout.items[0].id);
  assert.equal(soldTable1.ok, true);
  assert.equal(soldTable1.wasTable, true);
  assert.equal(soldTable1.layout.items.length, 1);
  assert.equal(soldTable1.layout.items[0].tableSlotIndex, 0);

  // Selling the very last table is blocked
  const soldLast = sellFurnitureItem(soldTable1.layout, soldTable1.layout.items[0].id);
  assert.equal(soldLast.ok, false);
});

test('floor/wall themes, undo stack, decor mood bonus, and per-branch layouts are isolated', () => {
  const state = createInitialPersistentState(1000);
  const imbabaLayout = state.buildMode.layoutsByBranch.imbaba;
  const zamalekLayout = state.buildMode.layoutsByBranch.zamalek;

  let stack = pushUndoSnapshot([], imbabaLayout);
  const themed = setBranchWallTheme(
    setBranchFloorTheme(imbabaLayout, FLOOR_THEMES[2].id),
    WALL_THEMES[3].id
  );
  state.buildMode.layoutsByBranch.imbaba = themed;

  // Zamalek remains untouched (per-branch isolation)
  assert.equal(state.buildMode.layoutsByBranch.zamalek.floorThemeId, zamalekLayout.floorThemeId);
  assert.equal(state.buildMode.layoutsByBranch.imbaba.floorThemeId, FLOOR_THEMES[2].id);
  assert.equal(state.buildMode.layoutsByBranch.imbaba.wallThemeId, WALL_THEMES[3].id);

  // Visual palette resolves custom theme
  const palette = resolveBranchVisualPalette(state);
  assert.equal(palette.tileA, FLOOR_THEMES[2].tileA);
  assert.equal(palette.wallMain, WALL_THEMES[3].wallMain);

  // Undo restores original theme
  const popped = popUndoSnapshot(stack);
  assert.ok(popped.snapshot);
  assert.equal(popped.snapshot!.floorThemeId, 'default');
  assert.equal(popped.nextStack.length, 0);
  stack = popped.nextStack;

  // Placing decor increases mood bonus
  const withDecor = placeNewFurnitureItem(themed, 'lantern_stand', 5.5, 4.0, false);
  assert.equal(withDecor.ok, true);
  state.buildMode.layoutsByBranch.imbaba = withDecor.layout;
  assert.ok(getBuildModeDecorMoodBonus(state) >= FURNITURE_CATALOG.lantern_stand.moodBonus);

  // Sync tables count adds newly purchased table cleanly
  const synced = syncBranchTablesWithLayout(withDecor.layout, 'imbaba', 5);
  const tableCount = synced.items.filter((it) => FURNITURE_CATALOG[it.kind].isTable).length;
  assert.equal(tableCount, 5);
  assert.ok(createInitialBuildModeState(state.branches).layoutsByBranch.zamalek);
});
