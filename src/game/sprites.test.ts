import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CAR_ORDER, MENU_ORDER, NPC_ORDER } from './config';
import {
  ANIMATED_SPRITE_KEYS,
  ANIMATED_SPRITE_SHEETS,
  computeAnimFrameIndex,
  getAnimFrameRect,
  getCarSpriteUrl,
  getCelebrityCategoryIconUrl,
  getCelebrityRarityIconUrl,
  getCustomerSpriteKey,
  getDialogueCharacterSpriteUrl,
  getMenuSpriteUrl,
  getNpcSpriteKey,
  getStaffSpriteUrl,
  getWalkingCustomerSpriteKey,
  SPRITE_URLS,
  type SpriteKey,
} from './sprites';
import type { CelebrityCategory, CelebrityRarity, DialogueCharacterId, StaffRole } from './types';

test('all 97 sprite URLs point to existing extracted PNG files in public/assets/sprites', () => {
  const keys = Object.keys(SPRITE_URLS) as SpriteKey[];
  assert.equal(keys.length, 97);
  for (const key of keys) {
    const rel = SPRITE_URLS[key].replace(/^\//, '');
    const full = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `Missing extracted sprite file: ${full}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 500, `Sprite file looks empty: ${full}`);
  }
});

test('all 14 newly extracted Cairo neighborhood character sprites exist and are mapped', () => {
  const newCharKeys: SpriteKey[] = [
    'char_asta_mohsen',
    'char_doctor_neighborhood',
    'char_fruit_seller_fakahani',
    'char_grocer_baqqal',
    'char_haj_abdelhamid',
    'char_kiosk_owner',
    'char_lawyer',
    'char_microbus_driver',
    'char_moallem_hassan',
    'char_neighbor_woman',
    'char_neighbor_woman_balcony',
    'char_rival_owner',
    'char_sheikh_hay',
    'char_taxi_driver',
  ];
  for (const key of newCharKeys) {
    assert.ok(SPRITE_URLS[key], `Missing key in SPRITE_URLS: ${key}`);
    const rel = SPRITE_URLS[key].replace(/^\//, '');
    const full = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `Missing extracted character file: ${full}`);
  }

  const dialogueChars: DialogueCharacterId[] = [
    'hajj',
    'moallem',
    'sabi',
    'inspector',
    'grocer',
    'fruiterer',
    'neighbor',
    'kiosk',
    'hassan',
    'sheikh',
  ];
  for (const id of dialogueChars) {
    const url = getDialogueCharacterSpriteUrl(id);
    assert.ok(url.startsWith('/assets/sprites/char_'), `Expected char sprite for dialogue ${id}`);
  }
});

test('all menu items, staff roles, cars, NPCs, and customer archetypes map cleanly to sprites', () => {
  for (const itemId of MENU_ORDER) {
    const url = getMenuSpriteUrl(itemId);
    assert.ok(url.startsWith('/assets/sprites/icon_'), `Expected icon sprite for ${itemId}`);
  }
  assert.equal(getMenuSpriteUrl('cold_drinks', 'ليمون بالنعناع'), '/assets/sprites/icon_lemon.png');

  const roles: StaffRole[] = ['barista', 'sabi', 'floor_keeper', 'shisha_master'];
  for (const role of roles) {
    assert.ok(getStaffSpriteUrl(role).startsWith('/assets/sprites/char_'));
  }

  for (const carId of CAR_ORDER) {
    const url = getCarSpriteUrl(carId);
    assert.ok(url && url.startsWith('/assets/sprites/car_'), `Expected car sprite for ${carId}`);
  }
  assert.equal(getCarSpriteUrl('none'), null);

  for (const npcId of NPC_ORDER) {
    assert.ok(SPRITE_URLS[getNpcSpriteKey(npcId)].startsWith('/assets/sprites/'));
  }

  assert.equal(getCustomerSpriteKey('student'), 'customer_student');
  assert.equal(getCustomerSpriteKey('hajj'), 'customer_hajj');
  assert.equal(getCustomerSpriteKey('effendi'), 'customer_employee');
  assert.equal(getCustomerSpriteKey('shab'), 'customer_tourist');

  assert.equal(getWalkingCustomerSpriteKey('student'), 'person_kid');
  assert.equal(getWalkingCustomerSpriteKey('shab'), 'person_woman');
  assert.equal(getWalkingCustomerSpriteKey('hajj'), 'person_walker_man');
  assert.equal(getWalkingCustomerSpriteKey('effendi', 'microbus_driver'), 'char_microbus_driver');
  assert.equal(getWalkingCustomerSpriteKey('ustaz', 'vip'), 'char_lawyer');
  assert.equal(getWalkingCustomerSpriteKey('hajj', 'elder'), 'char_haj_abdelhamid');
  assert.equal(getWalkingCustomerSpriteKey('shab', 'girl'), 'char_neighbor_woman');
});

test('all 22 newly extracted celebrity sprites, category medallions, rarity gems, and entrance props exist and map cleanly', () => {
  const celebKeys: SpriteKey[] = [
    'celeb_blue_keeper',
    'celeb_coach',
    'celeb_comedian',
    'celeb_drama_actress',
    'celeb_film_star',
    'celeb_mahraganat',
    'celeb_oud_master',
    'celeb_red_striker',
    'celeb_tarab_singer',
    'celeb_tv_chef',
    'celeb_weightlifter',
    'celeb_white_striker',
    'icon_cat_acting',
    'icon_cat_football',
    'icon_cat_other',
    'icon_cat_singing',
    'icon_rarity_common',
    'icon_rarity_epic',
    'icon_rarity_legendary',
    'icon_rarity_rare',
    'prop_camera_flash',
    'prop_red_carpet',
  ];
  for (const key of celebKeys) {
    assert.ok(SPRITE_URLS[key], `Missing celebrity sprite key: ${key}`);
    const rel = SPRITE_URLS[key].replace(/^\//, '');
    const full = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `Missing extracted celebrity sprite file: ${full}`);
  }

  const categories: CelebrityCategory[] = ['football', 'actors', 'singers', 'others'];
  for (const cat of categories) {
    assert.ok(getCelebrityCategoryIconUrl(cat).startsWith('/assets/sprites/icon_cat_'));
  }

  const rarities: CelebrityRarity[] = ['common', 'rare', 'legendary'];
  for (const rar of rarities) {
    assert.ok(getCelebrityRarityIconUrl(rar).startsWith('/assets/sprites/icon_rarity_'));
  }
});

test('all 14 Batch 2 unique celebrity & Season Pass guest sprites exist in static and animated catalogs', () => {
  const batch2ExclusiveKeys: SpriteKey[] = [
    'celeb_action_star',
    'celeb_famous_director',
    'celeb_famous_referee',
    'celeb_fast_winger',
    'celeb_local_politician',
    'celeb_music_producer',
    'celeb_trending_actress',
    'celeb_tv_analyst',
    'celeb_tycoon_mogul',
    'celeb_ultras_fan',
    'celeb_youtuber',
    'season_guest_commentator',
    'season_guest_hakawati',
    'season_guest_winter_poet',
  ];
  for (const key of batch2ExclusiveKeys) {
    assert.ok(SPRITE_URLS[key], `Missing static URL for ${key}`);
    assert.ok(ANIMATED_SPRITE_SHEETS[key], `Missing animated sheet spec for ${key}`);
  }
});

test('all 60 12-frame animated sprite sheets exist on disk and frame math wraps cleanly', () => {
  assert.equal(ANIMATED_SPRITE_KEYS.length, 60);
  const uniqueKeys = new Set(ANIMATED_SPRITE_KEYS);
  assert.equal(uniqueKeys.size, 60);

  for (const key of ANIMATED_SPRITE_KEYS) {
    const spec = ANIMATED_SPRITE_SHEETS[key];
    assert.ok(spec, `Missing animated sprite spec for ${key}`);
    assert.equal(spec.cols, 6);
    assert.equal(spec.rows, 2);
    assert.equal(spec.frameCount, 12);
    const rel = spec.url.replace(/^\//, '');
    const full = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `Missing extracted 12-frame animated PNG: ${full}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 10_000, `Animated PNG looks unexpectedly small: ${full}`);
  }

  assert.equal(computeAnimFrameIndex(0, 1, 12), 0);
  assert.equal(computeAnimFrameIndex(5.9, 1, 12), 5);
  assert.equal(computeAnimFrameIndex(12, 1, 12), 0);
  assert.equal(computeAnimFrameIndex(13.2, 1, 12), 1);
  assert.equal(computeAnimFrameIndex(-1, 1, 12), 11);
  assert.equal(computeAnimFrameIndex(Number.NaN, 1, 12), 0);

  const f0 = getAnimFrameRect(1140, 496, 6, 2, 0);
  assert.deepEqual(f0, { sx: 0, sy: 0, sw: 190, sh: 248 });
  const f5 = getAnimFrameRect(1140, 496, 6, 2, 5);
  assert.deepEqual(f5, { sx: 950, sy: 0, sw: 190, sh: 248 });
  const f6 = getAnimFrameRect(1140, 496, 6, 2, 6);
  assert.deepEqual(f6, { sx: 0, sy: 248, sw: 190, sh: 248 });
  const f11 = getAnimFrameRect(1140, 496, 6, 2, 11);
  assert.deepEqual(f11, { sx: 950, sy: 248, sw: 190, sh: 248 });
  const f12 = getAnimFrameRect(1140, 496, 6, 2, 12);
  assert.deepEqual(f12, f0);
});
