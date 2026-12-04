import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BRANCH_CONFIG, BRANCH_ORDER } from './config';
import {
  ADJACENT_DISTRICTS,
  CAIRO_MAP_ARTWORK_URL,
  CAIRO_MAP_LANDMARKS,
  CAIRO_MAP_PROPS,
  clampMapTransform,
  getDefaultLandmarkForBranch,
  getLandmarkById,
  getLandmarksForBranch,
  getSortedCairoMapProps,
  NEW_CAIRO_CITY_SPRITES,
  TITLE_SAFE_ZONE,
} from './cairoMap';

test('Cairo map clean artwork exists on disk in public directory', () => {
  const relPath = CAIRO_MAP_ARTWORK_URL.replace(/^\//, '');
  const fullPath = path.resolve(process.cwd(), 'public', relPath);
  assert.equal(fs.existsSync(fullPath), true, `Missing map artwork: ${fullPath}`);
  const stat = fs.statSync(fullPath);
  assert.ok(stat.size > 10_000, 'Map artwork file should be a valid non-empty image');
});

test('all 9 Downtown Cairo landmarks have valid coordinates, unique IDs, and cover all 5 branches', () => {
  assert.equal(CAIRO_MAP_LANDMARKS.length, 9);
  assert.deepEqual(ADJACENT_DISTRICTS, ['عابدين', 'باب اللوق', 'الأزبكية']);

  const seenIds = new Set<string>();
  for (const lm of CAIRO_MAP_LANDMARKS) {
    assert.equal(seenIds.has(lm.id), false, `Duplicate landmark id: ${lm.id}`);
    seenIds.add(lm.id);
    assert.ok(lm.xPct > 5 && lm.xPct < 95, `xPct out of bounds for ${lm.id}`);
    assert.ok(lm.yPct > 10 && lm.yPct < 90, `yPct out of bounds for ${lm.id}`);
    assert.ok(BRANCH_CONFIG[lm.linkedBranchId], `Invalid branch link on ${lm.id}`);
    assert.equal(getLandmarkById(lm.id)?.name, lm.name);
  }

  for (const branchId of BRANCH_ORDER) {
    const linked = getLandmarksForBranch(branchId);
    assert.ok(linked.length >= 1, `Branch ${branchId} should be reachable from the Cairo map`);
    assert.equal(getDefaultLandmarkForBranch(branchId).linkedBranchId, branchId);
  }
});

test('all 18 extracted Cairo city sprites exist on disk and are used on the map', () => {
  assert.equal(NEW_CAIRO_CITY_SPRITES.length, 18);
  const usedSprites = new Set(CAIRO_MAP_PROPS.map((p) => p.sprite));

  for (const sprite of NEW_CAIRO_CITY_SPRITES) {
    const filePath = path.resolve(process.cwd(), 'public', 'assets', 'sprites', `${sprite}.png`);
    assert.equal(fs.existsSync(filePath), true, `Missing extracted city sprite: ${filePath}`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 1_000, `Sprite ${sprite}.png is unexpectedly small`);
    assert.equal(usedSprites.has(sprite), true, `New city sprite "${sprite}" should be placed on the map`);
  }
});

test('all Cairo map props have unique IDs, valid bounds, existing sprites, and respect title safe zone', () => {
  const seenIds = new Set<string>();
  for (const prop of CAIRO_MAP_PROPS) {
    assert.equal(seenIds.has(prop.id), false, `Duplicate prop id: ${prop.id}`);
    seenIds.add(prop.id);

    const filePath = path.resolve(process.cwd(), 'public', 'assets', 'sprites', `${prop.sprite}.png`);
    assert.equal(fs.existsSync(filePath), true, `Missing sprite for prop ${prop.id}: ${filePath}`);
    assert.ok(prop.xPct >= 2 && prop.xPct <= 98, `xPct out of bounds for ${prop.id}`);
    assert.ok(prop.yPct >= 4 && prop.yPct <= 98, `yPct out of bounds for ${prop.id}`);
    assert.ok(prop.widthPct >= 1 && prop.widthPct <= 12, `widthPct out of bounds for ${prop.id}`);

    const overlapsTitle =
      prop.xPct <= TITLE_SAFE_ZONE.maxXPct && prop.yPct <= TITLE_SAFE_ZONE.maxYPct;
    assert.equal(overlapsTitle, false, `Prop ${prop.id} intrudes into the top-left title safe zone`);
  }

  const sorted = getSortedCairoMapProps();
  assert.equal(sorted.length, CAIRO_MAP_PROPS.length);
  for (let i = 1; i < sorted.length; i++) {
    const prevZ = Math.round(sorted[i - 1].yPct * 10) + (sorted[i - 1].zOffset ?? 0);
    const currZ = Math.round(sorted[i].yPct * 10) + (sorted[i].zOffset ?? 0);
    assert.ok(currZ >= prevZ, 'Sorted props must be ordered non-decreasing by isometric depth');
  }
});

test('clampMapTransform restricts zoom and pan safely within viewport limits', () => {
  const atOne = clampMapTransform(0.4, 500, -500, 1000, 600);
  assert.equal(atOne.zoom, 1);
  assert.equal(atOne.panX, 0);
  assert.equal(atOne.panY, 0);

  const zoomed = clampMapTransform(5.0, 9999, -9999, 1000, 600);
  assert.equal(zoomed.zoom, 2.4);
  assert.ok(zoomed.panX > 0 && zoomed.panX <= 700);
  assert.ok(zoomed.panY < 0 && zoomed.panY >= -420);
});
