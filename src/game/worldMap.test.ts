import test from 'node:test';
import assert from 'node:assert/strict';
import { computeIsometricProjection } from './display';
import { createInitialPersistentState } from './economy';
import { migrateGameState } from './persistence';
import {
  BUILDING_MODELS,
  buildDistrictWorld,
  CAFE_ORIGIN_WORLD_X,
  CAFE_ORIGIN_WORLD_Y,
  computeBuildingXRayAlpha,
  evaluateBlockUnlock,
  findBlockAtWorldTile,
  getActiveDistrictLandmarkBonuses,
  getChunkCoords,
  getLodLevel,
  getTileAt,
  getVisibleChunks,
  isWorldBlockUnlocked,
  shouldShowEntityLabels,
  unlockWorldBlock,
  WORLD_CHUNK_SIZE,
  WORLD_CHUNKS_X,
  WORLD_CHUNKS_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './worldMap';
import { MAX_WORLD_PEDESTRIANS, MAX_WORLD_VEHICLES, WorldTrafficPool } from './worldTraffic';

test('Imbaba 96x64 world has 12 city blocks, 5 landmark types, and preserves the centered café footprint', () => {
  const world = buildDistrictWorld('imbaba');
  assert.equal(world.width, 96);
  assert.equal(world.height, 64);
  assert.equal(world.chunkSize, 16);
  assert.equal(world.chunksX, 6);
  assert.equal(world.chunksY, 4);
  assert.equal(world.blocks.length, 12);

  // Café footprint sits cleanly inside preserved central zone
  assert.equal(getTileAt(world, CAFE_ORIGIN_WORLD_X + 2, CAFE_ORIGIN_WORLD_Y + 2), 'cafe_zone');
  const centerBlock = findBlockAtWorldTile(world, CAFE_ORIGIN_WORLD_X + 2, CAFE_ORIGIN_WORLD_Y + 2);
  assert.equal(centerBlock?.id, 'block_center');
  assert.equal(centerBlock?.unlockedByDefault, true);

  // Zero procedural world buildings overlap the café footprint (44..51, 28..33)
  for (const b of world.buildings) {
    const overlapsCafe =
      b.wx < CAFE_ORIGIN_WORLD_X + 7 &&
      b.wx + b.w > CAFE_ORIGIN_WORLD_X &&
      b.wy < CAFE_ORIGIN_WORLD_Y + 5 &&
      b.wy + b.h > CAFE_ORIGIN_WORLD_Y;
    assert.equal(overlapsCafe, false, `Building ${b.id} must not overlap the café`);
  }

  // All 5 landmarks exist in the district
  const landmarks = new Set(world.blocks.map((b) => b.landmarkType).filter((t) => t !== 'none'));
  assert.deepEqual(landmarks, new Set(['square', 'mosque', 'bridge', 'souq', 'metro']));

  // Data-driven district templates work for other Cairo districts without code changes
  const zamalek = buildDistrictWorld('zamalek');
  assert.equal(zamalek.blocks.length, 12);
  assert.notEqual(zamalek.blocksById.block_e.nameAr, world.blocksById.block_e.nameAr);
  assert.ok(
    zamalek.blocksById.block_e.unlockRequirement.licenseCost >
      world.blocksById.block_e.unlockRequirement.licenseCost
  );
});

test('Architectural catalog provides 16 distinct data-driven Egyptian styles with valid 3-8 floor variation', () => {
  assert.ok(BUILDING_MODELS.length >= 14 && BUILDING_MODELS.length <= 20);
  assert.equal(BUILDING_MODELS.length, 16);

  const worldA = buildDistrictWorld('imbaba');
  const worldB = buildDistrictWorld('imbaba');
  assert.equal(worldA.buildings.length, worldB.buildings.length);
  assert.ok(worldA.buildings.length >= 40, 'Should populate the 96x64 district richly');

  // Seed determinism
  assert.equal(worldA.buildings[0].modelId, worldB.buildings[0].modelId);
  assert.equal(worldA.buildings[0].floors, worldB.buildings[0].floors);

  for (const b of worldA.buildings) {
    assert.ok(b.floors >= 3 && b.floors <= 8, `Building ${b.id} floors (${b.floors}) out of 3..8 range`);
  }
});

test('16x16 chunk frustum culling returns tight visible subset when zoomed in and widens when zoomed out', () => {
  const c0 = getChunkCoords(0, 0);
  assert.deepEqual(c0, { cx: 0, cy: 0, index: 0 });
  const cMax = getChunkCoords(WORLD_WIDTH - 1, WORLD_HEIGHT - 1);
  assert.equal(cMax.cx, WORLD_CHUNKS_X - 1);
  assert.equal(cMax.cy, WORLD_CHUNKS_Y - 1);

  const nearProj = computeIsometricProjection(390, 844, true, { panX: 0, panY: 0, zoom: 1.25 });
  const farProj = computeIsometricProjection(1440, 900, false, { panX: 0, panY: 0, zoom: 0.36 });

  const nearChunks = getVisibleChunks(nearProj, 390, 844, 0);
  const farChunks = getVisibleChunks(farProj, 1440, 900, 0);

  assert.ok(nearChunks.length >= 1 && nearChunks.length < WORLD_CHUNKS_X * WORLD_CHUNKS_Y);
  assert.ok(farChunks.length > nearChunks.length, 'Zooming out should expose more 16x16 chunks');
});

test('LOD levels and entity label visibility rules gate labels cleanly at far zoom', () => {
  assert.equal(getLodLevel(0.4), 'far');
  assert.equal(getLodLevel(0.7), 'mid');
  assert.equal(getLodLevel(1.0), 'near');

  assert.equal(shouldShowEntityLabels(0.45, false), false);
  assert.equal(shouldShowEntityLabels(0.45, true), true);
  assert.equal(shouldShowEntityLabels(0.95, false), true);
});

test('X-Ray occlusion fades buildings standing visually in front of the café or selected target', () => {
  const cafeTarget = [{ ix: 3.5, iy: 3.0, radiusIso: 3.2 }];

  // Building directly in front of café along isometric camera ray (+ix, +iy)
  const frontOccluder = { ix: 5, iy: 5, w: 4, h: 3, floors: 6, depth: 17 };
  assert.ok(computeBuildingXRayAlpha(frontOccluder, cafeTarget) < 0.5);

  // Building behind café (-ix, -iy) must remain fully opaque
  const behindBuilding = { ix: -6, iy: -6, w: 4, h: 3, floors: 6, depth: -5 };
  assert.equal(computeBuildingXRayAlpha(behindBuilding, cafeTarget), 1);

  // Distant building far to the east must remain fully opaque
  const farBuilding = { ix: 32, iy: -12, w: 4, h: 3, floors: 6, depth: 27 };
  assert.equal(computeBuildingXRayAlpha(farBuilding, cafeTarget), 1);
});

test('Block unlocks work via license fee or chapter/reputation progression and grant landmark bonuses', () => {
  let state = createInitialPersistentState(1000);
  assert.equal(isWorldBlockUnlocked(state, 'imbaba', 'block_center'), true);
  assert.equal(isWorldBlockUnlocked(state, 'imbaba', 'block_n'), false);

  const baseBonus = getActiveDistrictLandmarkBonuses(state);
  assert.equal(baseBonus.trafficMultiplier, 1);
  assert.equal(baseBonus.moodBonus, 0);

  // Unlock Mosque block via license fee
  state = { ...state, money: 5000 };
  const evalN = evaluateBlockUnlock(state, 'imbaba', 'block_n');
  assert.equal(evalN.canUnlockByLicense, true);
  const resLicense = unlockWorldBlock(state, 'imbaba', 'block_n', 'license');
  assert.equal(resLicense.ok, true);
  assert.equal(resLicense.costPaid, evalN.licenseCost);
  state = resLicense.state;
  assert.equal(isWorldBlockUnlocked(state, 'imbaba', 'block_n'), true);

  // Mosque landmark now actively boosts mood, tips, and traffic
  const afterMosque = getActiveDistrictLandmarkBonuses(state);
  assert.ok(afterMosque.moodBonus >= 6);
  assert.ok(afterMosque.tipMultiplier > 1);
  assert.equal(afterMosque.activeLandmarks.length, 1);

  // Unlock East Square block for free once Chapter & Reputation requirements are met
  state = {
    ...state,
    reputation: 3.0,
    story: { ...state.story, currentChapter: 2 },
  };
  const resProg = unlockWorldBlock(state, 'imbaba', 'block_e', 'progression');
  assert.equal(resProg.ok, true);
  assert.equal(resProg.costPaid, 0);
  state = resProg.state;
  assert.equal(isWorldBlockUnlocked(state, 'imbaba', 'block_e'), true);

  const afterSquare = getActiveDistrictLandmarkBonuses(state);
  assert.equal(afterSquare.activeLandmarks.length, 2);
  assert.ok(afterSquare.trafficMultiplier > afterMosque.trafficMultiplier);
});

test('WorldTrafficPool moves pooled vehicles and pedestrians with zero overflow and LOD density scaling', () => {
  const world = buildDistrictWorld('imbaba');
  const pool = new WorldTrafficPool();
  const unlocked = new Set(['block_center', 'block_e', 'block_w']);

  pool.step(0.5, world, 1.0, 'high', unlocked);
  assert.equal(pool.vehicles.length, MAX_WORLD_VEHICLES);
  assert.equal(pool.pedestrians.length, MAX_WORLD_PEDESTRIANS);

  const highActivePeds = pool.pedestrians.filter((p) => p.active).length;
  const firstVehX = pool.vehicles[0].wx;
  const firstVehY = pool.vehicles[0].wy;

  pool.step(1.0, world, 0.4, 'low', unlocked);
  const lowFarActivePeds = pool.pedestrians.filter((p) => p.active).length;
  assert.ok(lowFarActivePeds <= highActivePeds, 'Far zoom + low quality should reduce pedestrian density');
  assert.ok(
    pool.vehicles[0].wx !== firstVehX || pool.vehicles[0].wy !== firstVehY,
    'Pooled vehicles should advance along road waypoints'
  );
});

test('Save migration v12 -> v13 preserves legacy fields and initializes worldMap cleanly', () => {
  const v12Save = {
    version: 12,
    money: 9876,
    dayNumber: 14,
    activeBranch: 'imbaba' as const,
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migrated = migrateGameState(v12Save as any, 555555);
  assert.equal(migrated.version, 13);
  assert.equal(migrated.money, 9876);
  assert.equal(migrated.dayNumber, 14);
  assert.deepEqual(migrated.worldMap.unlockedBlocksByBranch.imbaba, ['block_center']);
  assert.equal(WORLD_CHUNK_SIZE, 16);
});
