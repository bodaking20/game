import test from 'node:test';
import assert from 'node:assert/strict';
import { NPC_CONFIG, NPC_ORDER, TABLE_POSITIONS } from './config';
import {
  computeAmbientPedestrians,
  computeAmbientTraffic,
  NEIGHBORHOOD_PROPS,
} from './neighborhoodLayout';
import { SPRITE_URLS } from './sprites';

test('all neighborhood props use valid sprites, have unique IDs, and never intrude on playable café interior, tables, NPCs, or parked car', () => {
  const seen = new Set<string>();
  const requiredNewSprites = [
    'bench_street',
    'building_artdeco',
    'building_khedival',
    'cat_street',
    'fruit_cart',
    'kiosk',
    'lamp_post_pair',
    'palm_tree',
    'rooftop_pigeons',
    'rooftop_tanks',
    'shop_awning',
    'shop_baker',
    'tree_ficus',
  ];

  const used = new Set<string>();
  for (const p of NEIGHBORHOOD_PROPS) {
    assert.equal(seen.has(p.id), false, `Duplicate neighborhood prop id: ${p.id}`);
    seen.add(p.id);
    assert.ok(SPRITE_URLS[p.sprite], `Unknown sprite key on prop ${p.id}`);
    used.add(p.sprite);

    // Must not intrude into café interior floor (0..7 x 0..5)
    const insideCafe = p.ix > -0.2 && p.ix < 7.2 && p.iy > -0.2 && p.iy < 5.15;
    assert.equal(insideCafe, false, `Prop ${p.id} intrudes into playable café interior`);

    // Must not sit on any outdoor table slot
    for (const t of TABLE_POSITIONS) {
      const dist = Math.hypot(p.ix - t.isoX, p.iy - t.isoY);
      assert.ok(dist > 0.9, `Prop ${p.id} overlaps table at (${t.isoX}, ${t.isoY})`);
    }

    // Must not overlap any Story NPC
    for (const npcId of NPC_ORDER) {
      const npc = NPC_CONFIG[npcId];
      const dist = Math.hypot(p.ix - npc.isoX, p.iy - npc.isoY);
      assert.ok(dist > 0.9, `Prop ${p.id} overlaps NPC ${npcId}`);
    }

    // Must not overlap the player's parked car spot (1.8, 8.3)
    const carDist = Math.hypot(p.ix - 1.8, p.iy - 8.3);
    assert.ok(carDist > 1.5, `Prop ${p.id} overlaps parked car spot`);
  }

  for (const req of requiredNewSprites) {
    assert.equal(used.has(req), true, `Expected Cairo prop "${req}" in playable neighborhood`);
  }
});

test('ambient boulevard traffic moves cleanly along far lane without touching parked car', () => {
  const t0 = computeAmbientTraffic(0);
  const t5 = computeAmbientTraffic(5);
  assert.equal(t0.length, 3);
  assert.ok(t0.some((v) => v.sprite === 'microbus'));
  assert.ok(t0.some((v) => v.sprite === 'motorbike_tuktuk'));
  for (let i = 0; i < t0.length; i++) {
    assert.ok(t0[i].iy >= 10.0 && t0[i].iy <= 10.6, 'Traffic stays in far lane away from parked car at y=8.3');
    assert.notEqual(t0[i].ix, t5[i].ix, 'Vehicles advance smoothly with time');
  }
});

test('ambient pedestrians include man, woman, and kid walking smoothly within bounds', () => {
  const peds0 = computeAmbientPedestrians(0);
  const peds4 = computeAmbientPedestrians(4);
  const sprites = new Set(peds0.map((p) => p.sprite));
  assert.equal(sprites.has('person_walker_man'), true);
  assert.equal(sprites.has('person_woman'), true);
  assert.equal(sprites.has('person_kid'), true);

  for (let i = 0; i < peds0.length; i++) {
    assert.notEqual(peds0[i].ix, peds4[i].ix, 'Pedestrians move over time');
  }
});
