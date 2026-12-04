import type { IsometricProjectionMetrics } from './display';
import type { BranchId, PersistentGameState } from './types';

/* ------------------------------------------------------------------ */
/*  الثوابت                                                            */
/* ------------------------------------------------------------------ */

export const WORLD_WIDTH = 96;
export const WORLD_HEIGHT = 64;
export const WORLD_CHUNK_SIZE = 16;
export const WORLD_CHUNKS_X = WORLD_WIDTH / WORLD_CHUNK_SIZE; // 6
export const WORLD_CHUNKS_Y = WORLD_HEIGHT / WORLD_CHUNK_SIZE; // 4

// مكان القهوة في قلب الحي (مساحتها 7 x 5 تايل)
export const CAFE_ORIGIN_WORLD_X = 44;
export const CAFE_ORIGIN_WORLD_Y = 28;
export const CAFE_FOOTPRINT_W = 7;
export const CAFE_FOOTPRINT_H = 5;

/* ------------------------------------------------------------------ */
/*  الأنواع                                                            */
/* ------------------------------------------------------------------ */

export type WorldTileKind =
  | 'void'
  | 'ground'
  | 'road'
  | 'sidewalk'
  | 'plaza'
  | 'building'
  | 'cafe_zone';

export type LandmarkType = 'none' | 'square' | 'mosque' | 'bridge' | 'souq' | 'metro';
export type ActiveLandmarkType = Exclude<LandmarkType, 'none'>;
export type UnlockMethod = 'license' | 'progression';
export type LodLevel = 'far' | 'mid' | 'near';

export interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BlockUnlockRequirement {
  licenseCost: number; // سعر الترخيص (فتح بالفلوس)
  minReputation: number; // السمعة المطلوبة (فتح بالتقدم)
  minChapter: number; // الفصل المطلوب من القصة (فتح بالتقدم)
}

export interface WorldBlock {
  id: string;
  nameAr: string;
  rect: WorldRect;
  landmarkType: LandmarkType;
  unlockedByDefault: boolean;
  unlockRequirement: BlockUnlockRequirement;
}

export interface WorldLandmark {
  blockId: string;
  type: ActiveLandmarkType;
  nameAr: string;
  rect: WorldRect;
}

export interface BuildingModel {
  id: string;
  nameAr: string;
  w: number;
  h: number;
  minFloors: number;
  maxFloors: number;
  palette: { wall: string; trim: string; roof: string; accent: string };
  features: string[];
}

export interface WorldBuilding {
  id: string;
  blockId: string;
  modelId: string;
  wx: number;
  wy: number;
  w: number;
  h: number;
  floors: number;
  variant: number;
  hasShopFront: boolean;
}

export interface WorldRoad {
  id: string;
  axis: 'h' | 'v';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DistrictWorld {
  districtId: string;
  nameAr: string;
  width: number;
  height: number;
  chunkSize: number;
  chunksX: number;
  chunksY: number;
  tiles: WorldTileKind[];
  blockGrid: Uint8Array;
  blocks: WorldBlock[];
  blocksById: Record<string, WorldBlock>;
  buildings: WorldBuilding[];
  roads: WorldRoad[];
  sidewalkTiles: number[];
  landmarks: WorldLandmark[];
}

export interface WorldMapState {
  unlockedBlocksByBranch: Record<BranchId, string[]>;
}

export interface ChunkCoords {
  cx: number;
  cy: number;
  index: number;
}

/* ------------------------------------------------------------------ */
/*  أدوات مساعدة                                                       */
/* ------------------------------------------------------------------ */

function hashSeed(text: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** تحويل إحداثيات العالم (تايل) لإحداثيات الـ isometric المحلية للقهوة */
export function worldToIso(wx: number, wy: number): { ix: number; iy: number } {
  return { ix: wx - CAFE_ORIGIN_WORLD_X, iy: wy - CAFE_ORIGIN_WORLD_Y };
}

export function isoToWorld(ix: number, iy: number): { wx: number; wy: number } {
  return { wx: ix + CAFE_ORIGIN_WORLD_X, wy: iy + CAFE_ORIGIN_WORLD_Y };
}

/* ------------------------------------------------------------------ */
/*  كتالوج المباني (16 طراز معماري مصري)                               */
/* ------------------------------------------------------------------ */

export const BUILDING_MODELS: BuildingModel[] = [
  {
    id: 'downtown_classic',
    nameAr: 'عمارة وسط البلد الكلاسيك',
    w: 5, h: 4, minFloors: 6, maxFloors: 8,
    palette: { wall: '#d9c48f', trim: '#8a6a3b', roof: '#5b4630', accent: '#2f5d4a' },
    features: ['wrought_iron_balconies', 'cornice', 'shutters'],
  },
  {
    id: 'old_baladi_house',
    nameAr: 'بيت بلدي قديم',
    w: 3, h: 3, minFloors: 3, maxFloors: 4,
    palette: { wall: '#c9a37a', trim: '#7a5233', roof: '#8c5a3a', accent: '#3b6b5a' },
    features: ['rooftop_laundry', 'water_tank'],
  },
  {
    id: 'red_brick_block',
    nameAr: 'عمارة طوب أحمر',
    w: 4, h: 3, minFloors: 4, maxFloors: 6,
    palette: { wall: '#a8553f', trim: '#e0c9a6', roof: '#4a3a33', accent: '#d9a441' },
    features: ['brick_facade', 'ac_units'],
  },
  {
    id: 'modern_residential',
    nameAr: 'عمارة سكنية حديثة',
    w: 4, h: 4, minFloors: 5, maxFloors: 8,
    palette: { wall: '#e6dccb', trim: '#9b8f7c', roof: '#6b6258', accent: '#3d7a8c' },
    features: ['glass_balconies', 'satellite_dishes'],
  },
  {
    id: 'mashrabiya_house',
    nameAr: 'عمارة بمشربيات',
    w: 4, h: 3, minFloors: 4, maxFloors: 6,
    palette: { wall: '#d2b48c', trim: '#6e4a2a', roof: '#5a4030', accent: '#2f6f5e' },
    features: ['mashrabiya', 'arched_windows'],
  },
  {
    id: 'residential_tower',
    nameAr: 'برج سكني',
    w: 4, h: 4, minFloors: 7, maxFloors: 8,
    palette: { wall: '#cfc7b8', trim: '#8d8576', roof: '#585047', accent: '#b5651d' },
    features: ['uniform_balconies', 'roof_antenna'],
  },
  {
    id: 'shopfront_block',
    nameAr: 'عمارة بمحلات تجارية',
    w: 5, h: 3, minFloors: 4, maxFloors: 6,
    palette: { wall: '#dbc7a0', trim: '#7d5a3a', roof: '#5f4a38', accent: '#c0392b' },
    features: ['ground_shops', 'awnings', 'signs'],
  },
  {
    id: 'art_deco',
    nameAr: 'عمارة آرت ديكو',
    w: 4, h: 4, minFloors: 5, maxFloors: 7,
    palette: { wall: '#e8d9b5', trim: '#a07c3c', roof: '#6a5a3e', accent: '#1f5a5a' },
    features: ['geometric_cornice', 'rounded_corner'],
  },
  {
    id: 'limestone_block',
    nameAr: 'عمارة حجر جيري',
    w: 4, h: 3, minFloors: 4, maxFloors: 6,
    palette: { wall: '#e3d8bf', trim: '#a39373', roof: '#6e6350', accent: '#4a7a62' },
    features: ['stone_courses', 'tall_windows'],
  },
  {
    id: 'rooftop_baladi',
    nameAr: 'عمارة شعبية بسطح مستخدم',
    w: 3, h: 4, minFloors: 3, maxFloors: 5,
    palette: { wall: '#bf9f78', trim: '#6f4e32', roof: '#8a6342', accent: '#a83a32' },
    features: ['pigeon_loft', 'rooftop_laundry'],
  },
  {
    id: 'islamic_style',
    nameAr: 'عمارة بطابع إسلامي',
    w: 4, h: 3, minFloors: 4, maxFloors: 6,
    palette: { wall: '#dcc9a1', trim: '#7b5a2f', roof: '#4e4030', accent: '#2a6b6b' },
    features: ['pointed_arches', 'stone_lattice'],
  },
  {
    id: 'worn_old_block',
    nameAr: 'عمارة قديمة متهالكة',
    w: 4, h: 3, minFloors: 4, maxFloors: 6,
    palette: { wall: '#b79c80', trim: '#6b5a48', roof: '#554538', accent: '#6c8a6a' },
    features: ['peeling_paint', 'cables', 'ac_units'],
  },
  {
    id: 'glass_facade',
    nameAr: 'مبنى بواجهة زجاج',
    w: 5, h: 4, minFloors: 6, maxFloors: 8,
    palette: { wall: '#9fb7c4', trim: '#5d7380', roof: '#44525a', accent: '#e0b84c' },
    features: ['glass_curtain', 'rooftop_units'],
  },
  {
    id: 'popular_villa',
    nameAr: 'فيلا شعبية',
    w: 3, h: 3, minFloors: 3, maxFloors: 3,
    palette: { wall: '#e0c9a8', trim: '#8c6a45', roof: '#a0522d', accent: '#3a7a5a' },
    features: ['front_garden', 'tiled_roof'],
  },
  {
    id: 'cream_modern',
    nameAr: 'عمارة بيج مودرن',
    w: 4, h: 3, minFloors: 5, maxFloors: 7,
    palette: { wall: '#eadfc8', trim: '#b09a73', roof: '#6d6354', accent: '#2f7f7a' },
    features: ['wide_balconies', 'dishes'],
  },
  {
    id: 'ottoman_revival',
    nameAr: 'عمارة بطراز عثماني قديم',
    w: 5, h: 3, minFloors: 4, maxFloors: 6,
    palette: { wall: '#d6bd8c', trim: '#8b5e34', roof: '#6a4a33', accent: '#26664f' },
    features: ['timber_bays', 'carved_doors'],
  },
];

export const BUILDING_MODELS_BY_ID: Record<string, BuildingModel> = Object.fromEntries(
  BUILDING_MODELS.map((m) => [m.id, m])
);

/* ------------------------------------------------------------------ */
/*  تعريف البلوكات (12 بلوك) وقوالب الأحياء                            */
/* ------------------------------------------------------------------ */

interface BlockDef {
  id: string;
  baseNameAr: string;
  rect: WorldRect;
  landmarkType: LandmarkType;
  unlockedByDefault?: boolean;
  baseLicense: number;
  minReputation: number;
  minChapter: number;
}

// الصف الشمالي y 0..19 — الصف الأوسط y 20..43 — الصف الجنوبي y 44..63
const BLOCK_DEFS: BlockDef[] = [
  { id: 'block_nw', baseNameAr: 'الحتة الشمالية الغربية', rect: { x: 0, y: 0, w: 24, h: 20 }, landmarkType: 'none', baseLicense: 1800, minReputation: 2.5, minChapter: 1 },
  { id: 'block_n', baseNameAr: 'الحتة الشمالية', rect: { x: 24, y: 0, w: 24, h: 20 }, landmarkType: 'mosque', baseLicense: 2500, minReputation: 2.8, minChapter: 1 },
  { id: 'block_nc', baseNameAr: 'شمال الميدان', rect: { x: 48, y: 0, w: 24, h: 20 }, landmarkType: 'none', baseLicense: 2200, minReputation: 3.0, minChapter: 2 },
  { id: 'block_ne', baseNameAr: 'الحتة الشمالية الشرقية', rect: { x: 72, y: 0, w: 24, h: 20 }, landmarkType: 'none', baseLicense: 2600, minReputation: 3.2, minChapter: 3 },

  { id: 'block_fw', baseNameAr: 'أطراف الغرب', rect: { x: 0, y: 20, w: 16, h: 24 }, landmarkType: 'none', baseLicense: 2000, minReputation: 3.0, minChapter: 2 },
  { id: 'block_w', baseNameAr: 'الحتة الغربية', rect: { x: 16, y: 20, w: 16, h: 24 }, landmarkType: 'souq', baseLicense: 2800, minReputation: 3.0, minChapter: 2 },
  { id: 'block_center', baseNameAr: 'قلب الحي', rect: { x: 32, y: 20, w: 32, h: 24 }, landmarkType: 'none', unlockedByDefault: true, baseLicense: 0, minReputation: 0, minChapter: 0 },
  { id: 'block_e', baseNameAr: 'الحتة الشرقية', rect: { x: 64, y: 20, w: 32, h: 24 }, landmarkType: 'square', baseLicense: 3200, minReputation: 3.0, minChapter: 2 },

  { id: 'block_sw', baseNameAr: 'الحتة الجنوبية الغربية', rect: { x: 0, y: 44, w: 24, h: 20 }, landmarkType: 'none', baseLicense: 2100, minReputation: 3.2, minChapter: 3 },
  { id: 'block_s', baseNameAr: 'الحتة الجنوبية', rect: { x: 24, y: 44, w: 24, h: 20 }, landmarkType: 'none', baseLicense: 2400, minReputation: 3.3, minChapter: 3 },
  { id: 'block_sc', baseNameAr: 'جنوب الميدان', rect: { x: 48, y: 44, w: 24, h: 20 }, landmarkType: 'bridge', baseLicense: 4000, minReputation: 3.5, minChapter: 4 },
  { id: 'block_se', baseNameAr: 'الحتة الجنوبية الشرقية', rect: { x: 72, y: 44, w: 24, h: 20 }, landmarkType: 'metro', baseLicense: 5000, minReputation: 3.8, minChapter: 5 },
];

interface DistrictTemplate {
  id: string;
  nameAr: string;
  costMultiplier: number;
  seedSalt: string;
}

const DISTRICT_TEMPLATES: Record<string, DistrictTemplate> = {
  imbaba: { id: 'imbaba', nameAr: 'إمبابة', costMultiplier: 1.0, seedSalt: 'imbaba' },
  downtown: { id: 'downtown', nameAr: 'وسط البلد', costMultiplier: 1.4, seedSalt: 'downtown' },
  warraq: { id: 'warraq', nameAr: 'الوراق', costMultiplier: 0.9, seedSalt: 'warraq' },
  bulaq: { id: 'bulaq', nameAr: 'بولاق', costMultiplier: 1.1, seedSalt: 'bulaq' },
  zamalek: { id: 'zamalek', nameAr: 'الزمالك', costMultiplier: 1.8, seedSalt: 'zamalek' },
};

export const WORLD_DISTRICT_IDS = Object.keys(DISTRICT_TEMPLATES) as BranchId[];

const LANDMARK_LABEL_AR: Record<ActiveLandmarkType, string> = {
  square: 'ميدان',
  mosque: 'مسجد',
  bridge: 'كوبري',
  souq: 'سوق',
  metro: 'محطة مترو',
};

const LANDMARK_SIZE: Record<ActiveLandmarkType, { w: number; h: number }> = {
  mosque: { w: 7, h: 7 },
  square: { w: 10, h: 8 },
  souq: { w: 9, h: 6 },
  bridge: { w: 8, h: 6 },
  metro: { w: 6, h: 6 },
};

const LANDMARK_BONUS: Record<
  ActiveLandmarkType,
  { moodBonus: number; tipMultiplier: number; trafficMultiplier: number }
> = {
  mosque: { moodBonus: 6, tipMultiplier: 1.06, trafficMultiplier: 1.03 },
  square: { moodBonus: 2, tipMultiplier: 1.0, trafficMultiplier: 1.1 },
  souq: { moodBonus: 1, tipMultiplier: 1.03, trafficMultiplier: 1.08 },
  bridge: { moodBonus: 1, tipMultiplier: 1.0, trafficMultiplier: 1.06 },
  metro: { moodBonus: 0, tipMultiplier: 1.02, trafficMultiplier: 1.12 },
};

/* ------------------------------------------------------------------ */
/*  توليد عالم الحي                                                    */
/* ------------------------------------------------------------------ */

const ROAD_H_YS = [20, 42];
const ROAD_V_XS = [30, 62];
const ROAD_THICKNESS = 2;

function tileIndex(x: number, y: number): number {
  return y * WORLD_WIDTH + x;
}

function inWorld(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < WORLD_WIDTH && y < WORLD_HEIGHT;
}

function fillRect(tiles: WorldTileKind[], r: WorldRect, kind: WorldTileKind, onlyIf?: WorldTileKind[]): void {
  for (let y = r.y; y < r.y + r.h; y++) {
    for (let x = r.x; x < r.x + r.w; x++) {
      if (!inWorld(x, y)) continue;
      const i = tileIndex(x, y);
      if (onlyIf && !onlyIf.includes(tiles[i])) continue;
      tiles[i] = kind;
    }
  }
}

function isRectFree(tiles: WorldTileKind[], x: number, y: number, w: number, h: number, within: WorldRect): boolean {
  if (x < within.x || y < within.y || x + w > within.x + within.w || y + h > within.y + within.h) return false;
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      if (!inWorld(xx, yy) || tiles[tileIndex(xx, yy)] !== 'ground') return false;
    }
  }
  return true;
}

function findFreeRectNear(
  tiles: WorldTileKind[],
  within: WorldRect,
  w: number,
  h: number,
  preferX: number,
  preferY: number
): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (let y = within.y; y <= within.y + within.h - h; y++) {
    for (let x = within.x; x <= within.x + within.w - w; x++) {
      if (!isRectFree(tiles, x, y, w, h, within)) continue;
      const dx = x + w / 2 - preferX;
      const dy = y + h / 2 - preferY;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = { x, y };
      }
    }
  }
  return best;
}

export function buildDistrictWorld(districtId: string): DistrictWorld {
  const template = DISTRICT_TEMPLATES[districtId] ?? DISTRICT_TEMPLATES.imbaba;
  const rng = mulberry32(hashSeed(`world:${template.seedSalt}`));

  // 1) البلوكات
  const blocks: WorldBlock[] = BLOCK_DEFS.map((def) => {
    const landmark = def.landmarkType;
    const nameAr =
      landmark !== 'none'
        ? `${LANDMARK_LABEL_AR[landmark]} ${template.nameAr}`
        : `${def.baseNameAr} - ${template.nameAr}`;
    return {
      id: def.id,
      nameAr,
      rect: { ...def.rect },
      landmarkType: landmark,
      unlockedByDefault: Boolean(def.unlockedByDefault),
      unlockRequirement: {
        licenseCost: Math.round((def.baseLicense * template.costMultiplier) / 50) * 50,
        minReputation: def.minReputation,
        minChapter: def.minChapter,
      },
    };
  });
  const blocksById: Record<string, WorldBlock> = {};
  const blockGrid = new Uint8Array(WORLD_WIDTH * WORLD_HEIGHT);
  blocks.forEach((b, index) => {
    blocksById[b.id] = b;
    for (let y = b.rect.y; y < b.rect.y + b.rect.h; y++) {
      for (let x = b.rect.x; x < b.rect.x + b.rect.w; x++) {
        blockGrid[tileIndex(x, y)] = index;
      }
    }
  });

  // 2) الأرض والشوارع والأرصفة
  const tiles: WorldTileKind[] = new Array(WORLD_WIDTH * WORLD_HEIGHT).fill('ground');
  const roads: WorldRoad[] = [];
  for (const y of ROAD_H_YS) {
    const road: WorldRoad = { id: `road_h_${y}`, axis: 'h', x: 0, y, w: WORLD_WIDTH, h: ROAD_THICKNESS };
    roads.push(road);
    fillRect(tiles, road, 'road');
  }
  for (const x of ROAD_V_XS) {
    const road: WorldRoad = { id: `road_v_${x}`, axis: 'v', x, y: 0, w: ROAD_THICKNESS, h: WORLD_HEIGHT };
    roads.push(road);
    fillRect(tiles, road, 'road');
  }

  const sidewalkTiles: number[] = [];
  const toSidewalk: number[] = [];
  for (let y = 0; y < WORLD_HEIGHT; y++) {
    for (let x = 0; x < WORLD_WIDTH; x++) {
      if (tiles[tileIndex(x, y)] !== 'ground') continue;
      const nearRoad =
        (inWorld(x - 1, y) && tiles[tileIndex(x - 1, y)] === 'road') ||
        (inWorld(x + 1, y) && tiles[tileIndex(x + 1, y)] === 'road') ||
        (inWorld(x, y - 1) && tiles[tileIndex(x, y - 1)] === 'road') ||
        (inWorld(x, y + 1) && tiles[tileIndex(x, y + 1)] === 'road');
      if (nearRoad) toSidewalk.push(tileIndex(x, y));
    }
  }
  for (const i of toSidewalk) {
    tiles[i] = 'sidewalk';
    sidewalkTiles.push(i);
  }

  // 3) القهوة ومساحة الميدان حواليها (محدش يبني فيها)
  fillRect(
    tiles,
    { x: CAFE_ORIGIN_WORLD_X - 2, y: CAFE_ORIGIN_WORLD_Y - 2, w: CAFE_FOOTPRINT_W + 4, h: CAFE_FOOTPRINT_H + 4 },
    'plaza',
    ['ground']
  );
  fillRect(
    tiles,
    { x: CAFE_ORIGIN_WORLD_X, y: CAFE_ORIGIN_WORLD_Y, w: CAFE_FOOTPRINT_W, h: CAFE_FOOTPRINT_H },
    'cafe_zone'
  );

  // 4) المعالم (Landmarks)
  const landmarks: WorldLandmark[] = [];
  for (const block of blocks) {
    if (block.landmarkType === 'none') continue;
    const type = block.landmarkType;
    const size = LANDMARK_SIZE[type];
    const spot = findFreeRectNear(
      tiles,
      block.rect,
      size.w,
      size.h,
      block.rect.x + block.rect.w / 2,
      block.rect.y + block.rect.h / 2
    );
    if (!spot) continue;
    const rect: WorldRect = { x: spot.x, y: spot.y, w: size.w, h: size.h };
    fillRect(tiles, rect, 'plaza');
    landmarks.push({ blockId: block.id, type, nameAr: block.nameAr, rect });
  }

  // 5) المباني (توليد ثابت حسب اسم الحي)
  const buildings: WorldBuilding[] = [];
  for (const block of blocks) {
    const r = block.rect;
    for (let ty = r.y; ty < r.y + r.h; ty += 5) {
      for (let tx = r.x; tx < r.x + r.w; tx += 6) {
        const model = BUILDING_MODELS[Math.floor(rng() * BUILDING_MODELS.length)];
        const jx = rng() < 0.5 ? 0 : 1;
        const jy = rng() < 0.5 ? 0 : 1;
        const place = rng() < 0.92;
        const floors = model.minFloors + Math.floor(rng() * (model.maxFloors - model.minFloors + 1));
        const variant = Math.floor(rng() * 4);
        const hasShopFront = rng() < 0.45;
        if (!place) continue;
        const wx = tx + jx;
        const wy = ty + jy;
        if (!isRectFree(tiles, wx, wy, model.w, model.h, r)) continue;
        fillRect(tiles, { x: wx, y: wy, w: model.w, h: model.h }, 'building');
        buildings.push({
          id: `bld_${buildings.length}`,
          blockId: block.id,
          modelId: model.id,
          wx,
          wy,
          w: model.w,
          h: model.h,
          floors: Math.max(3, Math.min(8, floors)),
          variant,
          hasShopFront,
        });
      }
    }
  }

  return {
    districtId: template.id,
    nameAr: template.nameAr,
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    chunkSize: WORLD_CHUNK_SIZE,
    chunksX: WORLD_CHUNKS_X,
    chunksY: WORLD_CHUNKS_Y,
    tiles,
    blockGrid,
    blocks,
    blocksById,
    buildings,
    roads,
    sidewalkTiles,
    landmarks,
  };
}

const worldCache = new Map<string, DistrictWorld>();

/** نسخة محفوظة (cache) من عالم الحي — تقبل اسم الحي أو حالة اللعبة */
export function getDistrictWorld(
  district?: BranchId | string | { activeBranch?: string } | null
): DistrictWorld {
  let id = 'imbaba';
  if (typeof district === 'string') id = district;
  else if (district && typeof district === 'object' && typeof district.activeBranch === 'string') {
    id = district.activeBranch;
  }
  if (!DISTRICT_TEMPLATES[id]) id = 'imbaba';
  let world = worldCache.get(id);
  if (!world) {
    world = buildDistrictWorld(id);
    worldCache.set(id, world);
  }
  return world;
}

export function getTileAt(world: DistrictWorld, wx: number, wy: number): WorldTileKind {
  const x = Math.floor(wx);
  const y = Math.floor(wy);
  if (!inWorld(x, y)) return 'void';
  return world.tiles[tileIndex(x, y)];
}

export function findBlockAtWorldTile(world: DistrictWorld, wx: number, wy: number): WorldBlock | null {
  const x = Math.floor(wx);
  const y = Math.floor(wy);
  if (!inWorld(x, y)) return null;
  return world.blocks[world.blockGrid[tileIndex(x, y)]] ?? null;
}

/* ------------------------------------------------------------------ */
/*  الـ Chunks والـ LOD والـ Culling                                   */
/* ------------------------------------------------------------------ */

export function getChunkCoords(wx: number, wy: number): ChunkCoords {
  const cx = Math.max(0, Math.min(WORLD_CHUNKS_X - 1, Math.floor(wx / WORLD_CHUNK_SIZE)));
  const cy = Math.max(0, Math.min(WORLD_CHUNKS_Y - 1, Math.floor(wy / WORLD_CHUNK_SIZE)));
  return { cx, cy, index: cy * WORLD_CHUNKS_X + cx };
}

/**
 * بترجع الـ chunks اللي ظاهرة فعلاً على الشاشة.
 * marginPx = هامش إضافي بالبكسل حوالين الشاشة.
 */
export function getVisibleChunks(
  proj: IsometricProjectionMetrics,
  viewWidth: number,
  viewHeight: number,
  marginPx: number = 0
): ChunkCoords[] {
  const halfW = proj.tileW / 2;
  const halfH = proj.tileH / 2;
  // المباني العالية بتطلع لفوق على الشاشة، فنزوّد هامش من تحت
  const bottomPad = proj.tileH * 5;
  const corners: Array<[number, number]> = [
    [-marginPx, -marginPx],
    [viewWidth + marginPx, -marginPx],
    [-marginPx, viewHeight + marginPx + bottomPad],
    [viewWidth + marginPx, viewHeight + marginPx + bottomPad],
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [sx, sy] of corners) {
    const a = (sx - proj.originX) / halfW; // ix - iy
    const b = (sy - proj.originY) / halfH; // ix + iy
    const ix = (a + b) / 2;
    const iy = (b - a) / 2;
    const { wx, wy } = isoToWorld(ix, iy);
    minX = Math.min(minX, wx);
    maxX = Math.max(maxX, wx);
    minY = Math.min(minY, wy);
    maxY = Math.max(maxY, wy);
  }
  if (maxX < 0 || maxY < 0 || minX >= WORLD_WIDTH || minY >= WORLD_HEIGHT) return [];
  const c0 = getChunkCoords(Math.max(0, minX), Math.max(0, minY));
  const c1 = getChunkCoords(Math.min(WORLD_WIDTH - 1, maxX), Math.min(WORLD_HEIGHT - 1, maxY));
  const out: ChunkCoords[] = [];
  for (let cy = c0.cy; cy <= c1.cy; cy++) {
    for (let cx = c0.cx; cx <= c1.cx; cx++) {
      out.push({ cx, cy, index: cy * WORLD_CHUNKS_X + cx });
    }
  }
  return out;
}

export function getLodLevel(zoom: number): LodLevel {
  if (zoom < 0.55) return 'far';
  if (zoom < 0.85) return 'mid';
  return 'near';
}

export function shouldShowEntityLabels(zoom: number, forced: boolean = false): boolean {
  if (forced) return true;
  return zoom >= 0.7;
}

export interface XRayBuildingInput {
  ix: number;
  iy: number;
  w: number;
  h: number;
  floors: number;
  depth?: number;
}

export interface XRayTarget {
  ix: number;
  iy: number;
  radiusIso: number;
}

/**
 * شفافية المبنى: لو المبنى واقف "قدام" القهوة (أو الهدف المختار) من زاوية الكاميرا
 * وبيحجبها، بيبقى شفاف (حوالي 0.28). غير كده بيفضل مصمت (1).
 */
export function computeBuildingXRayAlpha(building: XRayBuildingInput, targets: XRayTarget[]): number {
  const bcx = building.ix + building.w / 2;
  const bcy = building.iy + building.h / 2;
  const bDepth = bcx + bcy;
  const halfWScreen = (building.w + building.h) / 2;
  const halfDDepth = (building.w + building.h) / 2;
  const lift = building.floors * 1.1; // ارتفاع المبنى بوحدات العمق
  let coverage = 0;
  for (const t of targets) {
    const tDepth = t.ix + t.iy;
    if (bDepth - tDepth <= 0) continue; // المبنى ورا الهدف
    const dx = Math.abs(bcx - bcy - (t.ix - t.iy));
    const reachX = halfWScreen + t.radiusIso * 0.8;
    if (dx >= reachX) continue;
    const top = bDepth - halfDDepth - lift;
    if (tDepth < top) continue;
    coverage = Math.max(coverage, 1 - dx / reachX);
  }
  if (coverage <= 0) return 1;
  return Math.round((1 - 0.72 * Math.min(1, coverage * 1.6)) * 100) / 100;
}

/* ------------------------------------------------------------------ */
/*  حالة الخريطة (الحفظ) وفتح البلوكات                                 */
/* ------------------------------------------------------------------ */

const VALID_BLOCK_IDS = new Set(BLOCK_DEFS.map((b) => b.id));
const DEFAULT_UNLOCKED_IDS = BLOCK_DEFS.filter((b) => b.unlockedByDefault).map((b) => b.id);

export function normalizeWorldMapState(raw: unknown): WorldMapState {
  const source =
    raw && typeof raw === 'object'
      ? ((raw as { unlockedBlocksByBranch?: Record<string, unknown> }).unlockedBlocksByBranch ?? {})
      : {};
  const out = {} as Record<string, string[]>;
  for (const districtId of WORLD_DISTRICT_IDS) {
    const list = Array.isArray((source as Record<string, unknown>)[districtId])
      ? ((source as Record<string, unknown>)[districtId] as unknown[])
      : [];
    const valid = list.filter((id): id is string => typeof id === 'string' && VALID_BLOCK_IDS.has(id));
    out[districtId] = Array.from(new Set([...DEFAULT_UNLOCKED_IDS, ...valid]));
  }
  return { unlockedBlocksByBranch: out as Record<BranchId, string[]> };
}

export function createInitialWorldMapState(): WorldMapState {
  return normalizeWorldMapState(undefined);
}

function getSavedUnlocked(state: PersistentGameState, districtId: string): string[] {
  const map = (state as unknown as { worldMap?: Partial<WorldMapState> }).worldMap;
  const list = (map?.unlockedBlocksByBranch as Record<string, string[]> | undefined)?.[districtId];
  return Array.isArray(list) ? list : [];
}

export function isWorldBlockUnlocked(state: PersistentGameState, districtId: string, blockId: string): boolean {
  const block = getDistrictWorld(districtId).blocksById[blockId];
  if (!block) return false;
  if (block.unlockedByDefault) return true;
  return getSavedUnlocked(state, districtId).includes(blockId);
}

export function getUnlockedBlockIds(state: PersistentGameState, districtId: string): Set<string> {
  const world = getDistrictWorld(districtId);
  const set = new Set<string>();
  for (const b of world.blocks) {
    if (isWorldBlockUnlocked(state, districtId, b.id)) set.add(b.id);
  }
  return set;
}

export interface BlockUnlockEvaluation {
  blockId: string;
  exists: boolean;
  alreadyUnlocked: boolean;
  licenseCost: number;
  minReputation: number;
  minChapter: number;
  reputationOk: boolean;
  chapterOk: boolean;
  canUnlockByLicense: boolean;
  canUnlockByProgression: boolean;
}

function readChapter(state: PersistentGameState): number {
  const c = (state as unknown as { story?: { currentChapter?: unknown } }).story?.currentChapter;
  return typeof c === 'number' && Number.isFinite(c) ? c : 0;
}

export function evaluateBlockUnlock(
  state: PersistentGameState,
  districtId: string,
  blockId: string
): BlockUnlockEvaluation {
  const block = getDistrictWorld(districtId).blocksById[blockId];
  if (!block) {
    return {
      blockId,
      exists: false,
      alreadyUnlocked: false,
      licenseCost: 0,
      minReputation: 0,
      minChapter: 0,
      reputationOk: false,
      chapterOk: false,
      canUnlockByLicense: false,
      canUnlockByProgression: false,
    };
  }
  const already = isWorldBlockUnlocked(state, districtId, blockId);
  const req = block.unlockRequirement;
  const money = typeof state.money === 'number' ? state.money : 0;
  const rep = typeof state.reputation === 'number' ? state.reputation : 0;
  const reputationOk = rep >= req.minReputation;
  const chapterOk = readChapter(state) >= req.minChapter;
  return {
    blockId,
    exists: true,
    alreadyUnlocked: already,
    licenseCost: req.licenseCost,
    minReputation: req.minReputation,
    minChapter: req.minChapter,
    reputationOk,
    chapterOk,
    canUnlockByLicense: !already && money >= req.licenseCost,
    canUnlockByProgression: !already && reputationOk && chapterOk,
  };
}

export interface UnlockWorldBlockResult {
  ok: boolean;
  costPaid: number;
  state: PersistentGameState;
  reason?: string;
  message?: string;
}

export function unlockWorldBlock(
  state: PersistentGameState,
  districtId: string,
  blockId: string,
  method: UnlockMethod = 'license'
): UnlockWorldBlockResult {
  const evaluation = evaluateBlockUnlock(state, districtId, blockId);
  const fail = (reason: string, message: string): UnlockWorldBlockResult => ({
    ok: false,
    costPaid: 0,
    state,
    reason,
    message,
  });

  if (!evaluation.exists) return fail('not_found', 'البلوك ده مش موجود.');
  if (evaluation.alreadyUnlocked) return fail('already_unlocked', 'البلوك ده مفتوح قبل كده.');

  let costPaid = 0;
  if (method === 'license') {
    if (!evaluation.canUnlockByLicense) {
      return fail('not_enough_money', `محتاج ${evaluation.licenseCost} ج لاستخراج الترخيص.`);
    }
    costPaid = evaluation.licenseCost;
  } else {
    if (!evaluation.canUnlockByProgression) {
      return fail('requirements_not_met', 'لسه مخلصتش شروط السمعة أو الفصل المطلوبة لفتح البلوك.');
    }
  }

  const current = getSavedUnlocked(state, districtId);
  const prevMap = (state as unknown as { worldMap?: WorldMapState }).worldMap;
  const nextWorldMap = {
    ...(prevMap ?? createInitialWorldMapState()),
    unlockedBlocksByBranch: {
      ...(prevMap?.unlockedBlocksByBranch ?? createInitialWorldMapState().unlockedBlocksByBranch),
      [districtId]: Array.from(new Set([...current, blockId])),
    },
  };
  const nextState = {
    ...state,
    money: state.money - costPaid,
    worldMap: nextWorldMap,
  } as unknown as PersistentGameState;

  return {
    ok: true,
    costPaid,
    state: nextState,
    message: costPaid > 0 ? `تم فتح البلوك بترخيص بـ ${costPaid} ج.` : 'تم فتح البلوك بالتقدم في اللعبة.',
  };
}

/* ------------------------------------------------------------------ */
/*  مكافآت المعالم                                                     */
/* ------------------------------------------------------------------ */

export interface DistrictLandmarkBonuses {
  trafficMultiplier: number;
  tipMultiplier: number;
  moodBonus: number;
  activeLandmarks: Array<{ blockId: string; type: ActiveLandmarkType; nameAr: string }>;
}

export function getActiveDistrictLandmarkBonuses(state: PersistentGameState): DistrictLandmarkBonuses {
  const districtId = (state as unknown as { activeBranch?: string }).activeBranch ?? 'imbaba';
  const world = getDistrictWorld(districtId);
  const result: DistrictLandmarkBonuses = {
    trafficMultiplier: 1,
    tipMultiplier: 1,
    moodBonus: 0,
    activeLandmarks: [],
  };
  for (const lm of world.landmarks) {
    if (!isWorldBlockUnlocked(state, world.districtId, lm.blockId)) continue;
    const bonus = LANDMARK_BONUS[lm.type];
    result.trafficMultiplier *= bonus.trafficMultiplier;
    result.tipMultiplier *= bonus.tipMultiplier;
    result.moodBonus += bonus.moodBonus;
    result.activeLandmarks.push({ blockId: lm.blockId, type: lm.type, nameAr: lm.nameAr });
  }
  result.trafficMultiplier = Math.round(result.trafficMultiplier * 1000) / 1000;
  result.tipMultiplier = Math.round(result.tipMultiplier * 1000) / 1000;
  return result;
}
