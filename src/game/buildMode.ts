import { BRANCH_CONFIG, BRANCH_ORDER, ECONOMY_CONFIG, TABLE_POSITIONS } from './config';
import type {
  BranchBuildLayout,
  BranchId,
  BranchProgress,
  BuildModeState,
  FurnitureKind,
  FurnitureRotation,
  PersistentGameState,
  PlacedFurnitureItem,
} from './types';

export interface FloorThemeConfig {
  id: string;
  name: string;
  tileA: string;
  tileB: string;
  accent: string;
  tintAlpha: number;
  swatch: string;
}

export interface WallThemeConfig {
  id: string;
  name: string;
  wallMain: string;
  wallTrim: string;
  swatch: string;
}

export interface FurnitureCatalogItem {
  kind: FurnitureKind;
  name: string;
  cost: number;
  sellRefund: number;
  isTable: boolean;
  blocksWalk: boolean;
  moodBonus: number;
  description: string;
}

export const FLOOR_THEMES: FloorThemeConfig[] = [
  {
    id: 'default',
    name: 'بلاط الفرع الأصلي',
    tileA: '#d9c4a3',
    tileB: '#b9976d',
    accent: '#2a6b54',
    tintAlpha: 0.13,
    swatch: '#d9c4a3',
  },
  {
    id: 'terracotta_mosaic',
    name: 'موزاييك فخاري دافي',
    tileA: '#c97a54',
    tileB: '#8e4c32',
    accent: '#d49b38',
    tintAlpha: 0.34,
    swatch: '#c97a54',
  },
  {
    id: 'emerald_tiles',
    name: 'بلاط أخضر إسلامي',
    tileA: '#2d7a5e',
    tileB: '#1c4d3b',
    accent: '#e0b354',
    tintAlpha: 0.36,
    swatch: '#2d7a5e',
  },
  {
    id: 'nile_marble',
    name: 'رخام النيل الفاتح',
    tileA: '#d8e3e6',
    tileB: '#86a2aa',
    accent: '#1f5f6b',
    tintAlpha: 0.34,
    swatch: '#9dc0c9',
  },
  {
    id: 'warm_wood',
    name: 'باركيه خشب بلدي',
    tileA: '#a36b3e',
    tileB: '#6d4426',
    accent: '#d9a441',
    tintAlpha: 0.35,
    swatch: '#8f5931',
  },
  {
    id: 'zamalek_slate',
    name: 'جرانيت الزمالك الفاخر',
    tileA: '#4a433d',
    tileB: '#2b2622',
    accent: '#e0b354',
    tintAlpha: 0.42,
    swatch: '#3e3833',
  },
];

export const WALL_THEMES: WallThemeConfig[] = [
  {
    id: 'default',
    name: 'حيطة الفرع الأصلية',
    wallMain: '#63432e',
    wallTrim: '#c58b32',
    swatch: '#63432e',
  },
  {
    id: 'cairo_sandstone',
    name: 'حجر قاهري أصفر',
    wallMain: '#8c6b43',
    wallTrim: '#e5b95c',
    swatch: '#8c6b43',
  },
  {
    id: 'olive_heritage',
    name: 'أخضر تراثي هادي',
    wallMain: '#2f5241',
    wallTrim: '#d4a24c',
    swatch: '#2f5241',
  },
  {
    id: 'terracotta_brick',
    name: 'طوب أحمر شعبي',
    wallMain: '#733629',
    wallTrim: '#e0a448',
    swatch: '#733629',
  },
  {
    id: 'royal_walnut',
    name: 'خشب جوز ملكي',
    wallMain: '#3d251a',
    wallTrim: '#e6be68',
    swatch: '#3d251a',
  },
  {
    id: 'indigo_night',
    name: 'كحلي ليالي القاهرة',
    wallMain: '#24344d',
    wallTrim: '#e2b857',
    swatch: '#24344d',
  },
];

export const FURNITURE_CATALOG: Record<FurnitureKind, FurnitureCatalogItem> = {
  table_baladi: {
    kind: 'table_baladi',
    name: 'طربيزة نحاس وبامبو',
    cost: 90,
    sellRefund: 55,
    isTable: true,
    blocksWalk: true,
    moodBonus: 0,
    description: 'طربيزة القهوة الأصلية للزباين.',
  },
  table_luxury: {
    kind: 'table_luxury',
    name: 'طربيزة كافيه فاخرة',
    cost: 160,
    sellRefund: 95,
    isTable: true,
    blocksWalk: true,
    moodBonus: 2,
    description: 'طربيزة شيك ترفع مزاج القعدة.',
  },
  bench_street: {
    kind: 'bench_street',
    name: 'كنبة خشب بلدي',
    cost: 110,
    sellRefund: 65,
    isTable: false,
    blocksWalk: true,
    moodBonus: 2,
    description: 'كنبة مريحة للانتظار وتجميل المكان.',
  },
  lantern_stand: {
    kind: 'lantern_stand',
    name: 'فانوس نحاس قائم',
    cost: 85,
    sellRefund: 50,
    isTable: false,
    blocksWalk: true,
    moodBonus: 2,
    description: 'ينوّر القهوة بدفا ويزود المود +٢.',
  },
  carpet_runner: {
    kind: 'carpet_runner',
    name: 'سجادة كليم حمرا',
    cost: 75,
    sellRefund: 45,
    isTable: false,
    blocksWalk: false,
    moodBonus: 2,
    description: 'سجادة فاخرة الزباين يمشوا عليها عادي.',
  },
  plant_pot: {
    kind: 'plant_pot',
    name: 'أصيص نعناع وريحان',
    cost: 60,
    sellRefund: 35,
    isTable: false,
    blocksWalk: true,
    moodBonus: 1,
    description: 'ريحة نعناع طازة تفتح النفس في القهوة.',
  },
};

export const DECOR_CATALOG_ORDER: FurnitureKind[] = [
  'carpet_runner',
  'plant_pot',
  'lantern_stand',
  'bench_street',
];

export const BUILD_GRID_BOUNDS = {
  minX: 1.0,
  maxX: 6.0,
  minY: 2.0,
  maxIndoorY: 4.5,
  maxSidewalkY: 6.0,
  snapStep: 0.5,
  collisionRadius: 0.92,
  entranceX: 3.5,
  entranceY: 5.0,
} as const;

export const MAX_BUILD_UNDO_STEPS = 20;

export function snapToBuildGrid(ix: number, iy: number): { ix: number; iy: number } {
  const step = BUILD_GRID_BOUNDS.snapStep;
  const snappedX = Math.round(ix / step) * step;
  const snappedY = Math.round(iy / step) * step;
  return {
    ix: Math.max(BUILD_GRID_BOUNDS.minX, Math.min(BUILD_GRID_BOUNDS.maxX, snappedX)),
    iy: Math.max(BUILD_GRID_BOUNDS.minY, Math.min(BUILD_GRID_BOUNDS.maxSidewalkY, snappedY)),
  };
}

export function getDefaultTableKindForBranch(branchId: BranchId): 'table_baladi' | 'table_luxury' {
  const tier = BRANCH_CONFIG[branchId].styleTier;
  return tier === 'luxury' || tier === 'corniche' ? 'table_luxury' : 'table_baladi';
}

export function createDefaultBranchLayout(
  branchId: BranchId,
  tablesOwned: number
): BranchBuildLayout {
  const groundTableCount = Math.min(
    Math.max(1, tablesOwned),
    ECONOMY_CONFIG.maxTotalTablesPerBranch
  );
  const tableKind = getDefaultTableKindForBranch(branchId);
  const items: PlacedFurnitureItem[] = [];

  for (let i = 0; i < groundTableCount; i++) {
    const pos = TABLE_POSITIONS[i];
    if (!pos || pos.isRooftop) continue;
    const snapped = snapToBuildGrid(pos.isoX, pos.isoY);
    items.push({
      id: `table_slot_${i}`,
      kind: tableKind,
      ix: snapped.ix,
      iy: snapped.iy,
      rotation: 0,
      tableSlotIndex: i,
    });
  }

  return {
    floorThemeId: 'default',
    wallThemeId: 'default',
    items,
  };
}

export function createInitialBuildModeState(
  branches: Record<BranchId, BranchProgress>
): BuildModeState {
  const layoutsByBranch = {} as Record<BranchId, BranchBuildLayout>;
  for (const bId of BRANCH_ORDER) {
    layoutsByBranch[bId] = createDefaultBranchLayout(bId, branches[bId]?.tablesOwned ?? 3);
  }
  return { layoutsByBranch };
}

export function cloneBranchLayout(layout: BranchBuildLayout): BranchBuildLayout {
  return {
    floorThemeId: layout.floorThemeId,
    wallThemeId: layout.wallThemeId,
    items: layout.items.map((it) => ({ ...it })),
  };
}

export function syncBranchTablesWithLayout(
  layout: BranchBuildLayout,
  branchId: BranchId,
  tablesOwned: number
): BranchBuildLayout {
  const desiredGroundCount = Math.min(
    Math.max(1, tablesOwned),
    ECONOMY_CONFIG.maxTotalTablesPerBranch
  );
  const tableKind = getDefaultTableKindForBranch(branchId);
  const next = cloneBranchLayout(layout);

  // Keep non-table decor and existing tables within desired count
  const decor = next.items.filter((it) => !FURNITURE_CATALOG[it.kind].isTable);
  const existingTables = next.items
    .filter((it) => FURNITURE_CATALOG[it.kind].isTable && typeof it.tableSlotIndex === 'number')
    .sort((a, b) => (a.tableSlotIndex ?? 0) - (b.tableSlotIndex ?? 0));

  const keptTables: PlacedFurnitureItem[] = [];
  const usedSlots = new Set<number>();
  for (const t of existingTables) {
    const slot = t.tableSlotIndex!;
    if (slot >= 0 && slot < desiredGroundCount && !usedSlots.has(slot)) {
      usedSlots.add(slot);
      keptTables.push(t);
    }
  }

  // Add newly bought table slots at their default position (or first free valid tile)
  for (let slot = 0; slot < desiredGroundCount; slot++) {
    if (usedSlots.has(slot)) continue;
    const def = TABLE_POSITIONS[slot];
    const preferred = def ? snapToBuildGrid(def.isoX, def.isoY) : { ix: 2.0, iy: 3.0 };
    const allCurrent = [...keptTables, ...decor];
    const spot = findNearestOpenSpot(preferred.ix, preferred.iy, allCurrent, slot >= 5);
    keptTables.push({
      id: `table_slot_${slot}`,
      kind: tableKind,
      ix: spot.ix,
      iy: spot.iy,
      rotation: 0,
      tableSlotIndex: slot,
    });
  }

  next.items = [...keptTables, ...decor];
  return next;
}

function findNearestOpenSpot(
  prefX: number,
  prefY: number,
  existing: PlacedFurnitureItem[],
  allowSidewalk: boolean
): { ix: number; iy: number } {
  const maxY = allowSidewalk ? BUILD_GRID_BOUNDS.maxSidewalkY : BUILD_GRID_BOUNDS.maxIndoorY;
  const candidates: { ix: number; iy: number; dist: number }[] = [];
  for (let x = BUILD_GRID_BOUNDS.minX; x <= BUILD_GRID_BOUNDS.maxX; x += 0.5) {
    for (let y = BUILD_GRID_BOUNDS.minY; y <= maxY; y += 0.5) {
      if (isEntranceBlocked(x, y)) continue;
      const collides = existing.some(
        (it) =>
          FURNITURE_CATALOG[it.kind].blocksWalk &&
          Math.hypot(it.ix - x, it.iy - y) < BUILD_GRID_BOUNDS.collisionRadius
      );
      if (!collides) {
        candidates.push({ ix: x, iy: y, dist: Math.hypot(x - prefX, y - prefY) });
      }
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0] ? { ix: candidates[0].ix, iy: candidates[0].iy } : { ix: prefX, iy: prefY };
}

function isEntranceBlocked(ix: number, iy: number): boolean {
  return Math.hypot(ix - BUILD_GRID_BOUNDS.entranceX, iy - BUILD_GRID_BOUNDS.entranceY) < 0.72;
}

export interface LayoutValidationResult {
  valid: boolean;
  reason?: string;
  unreachableTableIds: string[];
}

/**
 * Validates grid bounds, fixed station clearance, item collision, and
 * 4-directional BFS reachability from the café entrance to every table.
 */
export function validateBranchLayout(
  items: PlacedFurnitureItem[],
  hasSidewalkPermit: boolean
): LayoutValidationResult {
  // 1. Check bounds, doorway clearance & pairwise collision
  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    const cfgA = FURNITURE_CATALOG[a.kind];
    if (!cfgA) {
      return { valid: false, reason: 'قطعة فرش غير معروفة.', unreachableTableIds: [] };
    }
    if (
      a.ix < BUILD_GRID_BOUNDS.minX - 0.01 ||
      a.ix > BUILD_GRID_BOUNDS.maxX + 0.01 ||
      a.iy < BUILD_GRID_BOUNDS.minY - 0.01 ||
      a.iy > BUILD_GRID_BOUNDS.maxSidewalkY + 0.01
    ) {
      return {
        valid: false,
        reason: 'المكان ده بره حدود القهوة أو قريب من النصبة!',
        unreachableTableIds: [],
      };
    }

    const isSidewalkSpot = a.iy > BUILD_GRID_BOUNDS.maxIndoorY + 0.01;
    const isExistingSidewalkTable = cfgA.isTable && (a.tableSlotIndex ?? 0) >= 5;
    if (isSidewalkSpot && !hasSidewalkPermit && !isExistingSidewalkTable) {
      return {
        valid: false,
        reason: 'محتاج رخصة إشغال طريق عشان تفرش القطعة دي على الرصيف!',
        unreachableTableIds: [],
      };
    }

    if (cfgA.blocksWalk && isEntranceBlocked(a.ix, a.iy)) {
      return {
        valid: false,
        reason: 'مينفعش تقفل مدخل القهوة قدام الزباين!',
        unreachableTableIds: [],
      };
    }

    if (cfgA.blocksWalk) {
      for (let j = i + 1; j < items.length; j++) {
        const b = items[j];
        const cfgB = FURNITURE_CATALOG[b.kind];
        if (!cfgB.blocksWalk) continue;
        if (Math.hypot(a.ix - b.ix, a.iy - b.iy) < BUILD_GRID_BOUNDS.collisionRadius) {
          return {
            valid: false,
            reason: 'في تصادم بين قطعتين فرش! وسّع بينهم شوية.',
            unreachableTableIds: [],
          };
        }
      }
    }
  }

  // 2. BFS reachability on 0.5-tile grid (x: 0.5..6.5 -> 13 cols, y: 1.5..6.5 -> 11 rows)
  const cols = 13;
  const rows = 11;
  const toCol = (ix: number) => Math.round((ix - 0.5) * 2);
  const toRow = (iy: number) => Math.round((iy - 1.5) * 2);
  const fromCol = (c: number) => 0.5 + c * 0.5;
  const fromRow = (r: number) => 1.5 + r * 0.5;

  const blocked = new Uint8Array(cols * rows);
  const blockingItems = items.filter((it) => FURNITURE_CATALOG[it.kind].blocksWalk);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const gx = fromCol(c);
      const gy = fromRow(r);
      for (const it of blockingItems) {
        if (Math.hypot(gx - it.ix, gy - it.iy) < 0.52) {
          blocked[r * cols + c] = 1;
          break;
        }
      }
    }
  }

  const startC = toCol(BUILD_GRID_BOUNDS.entranceX);
  const startR = toRow(BUILD_GRID_BOUNDS.entranceY);
  const visited = new Uint8Array(cols * rows);
  const queue: number[] = [];

  if (startC >= 0 && startC < cols && startR >= 0 && startR < rows && !blocked[startR * cols + startC]) {
    const startIdx = startR * cols + startC;
    visited[startIdx] = 1;
    queue.push(startIdx);
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const cr = Math.floor(cur / cols);
    const cc = cur % cols;
    for (const [dc, dr] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (visited[nIdx] || blocked[nIdx]) continue;
      visited[nIdx] = 1;
      queue.push(nIdx);
    }
  }

  // Verify every table has at least one reachable adjacent walkable cell
  const unreachableTableIds: string[] = [];
  for (const it of items) {
    if (!FURNITURE_CATALOG[it.kind].isTable) continue;
    let reachable = false;
    for (let r = 0; r < rows && !reachable; r++) {
      for (let c = 0; c < cols; c++) {
        if (!visited[r * cols + c]) continue;
        const gx = fromCol(c);
        const gy = fromRow(r);
        if (Math.hypot(gx - it.ix, gy - it.iy) <= 0.9) {
          reachable = true;
          break;
        }
      }
    }
    if (!reachable) {
      unreachableTableIds.push(it.id);
    }
  }

  if (unreachableTableIds.length > 0) {
    return {
      valid: false,
      reason: 'الطريق مسدود! الزباين لازم يقدروا يوصلوا لكل طربيزة.',
      unreachableTableIds,
    };
  }

  return { valid: true, unreachableTableIds: [] };
}

export function moveFurnitureItem(
  layout: BranchBuildLayout,
  itemId: string,
  targetIx: number,
  targetIy: number,
  hasSidewalkPermit: boolean
): { ok: boolean; layout: BranchBuildLayout; reason?: string } {
  const idx = layout.items.findIndex((it) => it.id === itemId);
  if (idx === -1) return { ok: false, layout, reason: 'القطعة مش موجودة.' };

  const snapped = snapToBuildGrid(targetIx, targetIy);
  const next = cloneBranchLayout(layout);
  next.items[idx] = {
    ...next.items[idx],
    ix: snapped.ix,
    iy: snapped.iy,
  };

  const validation = validateBranchLayout(next.items, hasSidewalkPermit);
  if (!validation.valid) {
    return { ok: false, layout, reason: validation.reason };
  }
  return { ok: true, layout: next };
}

export function rotateFurnitureItem(
  layout: BranchBuildLayout,
  itemId: string
): { ok: boolean; layout: BranchBuildLayout; rotation?: FurnitureRotation } {
  const idx = layout.items.findIndex((it) => it.id === itemId);
  if (idx === -1) return { ok: false, layout };

  const next = cloneBranchLayout(layout);
  const current = next.items[idx].rotation;
  const nextRot = ((current + 90) % 360) as FurnitureRotation;
  next.items[idx] = {
    ...next.items[idx],
    rotation: nextRot,
  };
  return { ok: true, layout: next, rotation: nextRot };
}

export function placeNewFurnitureItem(
  layout: BranchBuildLayout,
  kind: FurnitureKind,
  targetIx: number,
  targetIy: number,
  hasSidewalkPermit: boolean,
  idPrefix: string = 'decor'
): { ok: boolean; layout: BranchBuildLayout; item?: PlacedFurnitureItem; reason?: string } {
  const cfg = FURNITURE_CATALOG[kind];
  if (!cfg || cfg.isTable) {
    return { ok: false, layout, reason: 'الطربيزات بتتشرى من قائمة التوسع والفرش.' };
  }
  const snapped = snapToBuildGrid(targetIx, targetIy);
  const newItem: PlacedFurnitureItem = {
    id: `${idPrefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    kind,
    ix: snapped.ix,
    iy: snapped.iy,
    rotation: 0,
  };

  const next = cloneBranchLayout(layout);
  next.items.push(newItem);

  const validation = validateBranchLayout(next.items, hasSidewalkPermit);
  if (!validation.valid) {
    return { ok: false, layout, reason: validation.reason };
  }
  return { ok: true, layout: next, item: newItem };
}

export function sellFurnitureItem(
  layout: BranchBuildLayout,
  itemId: string
): {
  ok: boolean;
  layout: BranchBuildLayout;
  refund: number;
  wasTable: boolean;
  reason?: string;
} {
  const idx = layout.items.findIndex((it) => it.id === itemId);
  if (idx === -1) {
    return { ok: false, layout, refund: 0, wasTable: false, reason: 'القطعة مش موجودة.' };
  }

  const target = layout.items[idx];
  const cfg = FURNITURE_CATALOG[target.kind];
  const tablesCount = layout.items.filter((it) => FURNITURE_CATALOG[it.kind].isTable).length;
  if (cfg.isTable && tablesCount <= 1) {
    return {
      ok: false,
      layout,
      refund: 0,
      wasTable: true,
      reason: 'لازم تسيب طربيزة واحدة على الأقل في القهوة!',
    };
  }

  const next = cloneBranchLayout(layout);
  next.items.splice(idx, 1);

  // Re-index remaining ground table slots cleanly 0..n-1 so seating stays contiguous
  if (cfg.isTable) {
    let slot = 0;
    for (const item of next.items) {
      if (FURNITURE_CATALOG[item.kind].isTable) {
        item.tableSlotIndex = slot;
        item.id = `table_slot_${slot}`;
        slot += 1;
      }
    }
  }

  return {
    ok: true,
    layout: next,
    refund: cfg.sellRefund,
    wasTable: cfg.isTable,
  };
}

export function setBranchFloorTheme(
  layout: BranchBuildLayout,
  themeId: string
): BranchBuildLayout {
  const valid = FLOOR_THEMES.some((t) => t.id === themeId);
  if (!valid) return layout;
  return { ...cloneBranchLayout(layout), floorThemeId: themeId };
}

export function setBranchWallTheme(
  layout: BranchBuildLayout,
  themeId: string
): BranchBuildLayout {
  const valid = WALL_THEMES.some((t) => t.id === themeId);
  if (!valid) return layout;
  return { ...cloneBranchLayout(layout), wallThemeId: themeId };
}

export function pushUndoSnapshot(
  stack: BranchBuildLayout[],
  snapshot: BranchBuildLayout
): BranchBuildLayout[] {
  const next = [...stack, cloneBranchLayout(snapshot)];
  return next.length > MAX_BUILD_UNDO_STEPS ? next.slice(next.length - MAX_BUILD_UNDO_STEPS) : next;
}

export function popUndoSnapshot(
  stack: BranchBuildLayout[]
): { snapshot: BranchBuildLayout | null; nextStack: BranchBuildLayout[] } {
  if (stack.length === 0) return { snapshot: null, nextStack: stack };
  const nextStack = stack.slice(0, stack.length - 1);
  return { snapshot: cloneBranchLayout(stack[stack.length - 1]), nextStack };
}

export function getActiveBranchLayout(state: PersistentGameState): BranchBuildLayout {
  const branchId = state.activeBranch;
  const existing = state.buildMode?.layoutsByBranch?.[branchId];
  if (existing && Array.isArray(existing.items)) {
    return existing;
  }
  return createDefaultBranchLayout(branchId, state.branches[branchId]?.tablesOwned ?? 3);
}

/**
 * Resolves the live world coordinates of a given table seat index, honoring
 * custom positions from Build Mode for ground/sidewalk slots (0..7) and
 * preserving rooftop slots (8..10).
 */
export function resolveActiveTablePosition(
  state: PersistentGameState,
  seatIndex: number
): {
  isoX: number;
  isoY: number;
  isOutdoor: boolean;
  isRooftop?: boolean;
  rotation: FurnitureRotation;
  kind?: FurnitureKind;
  itemId?: string;
} {
  const fallback = TABLE_POSITIONS[seatIndex] ?? TABLE_POSITIONS[0];
  if (fallback.isRooftop) {
    return { ...fallback, rotation: 0 };
  }
  const layout = getActiveBranchLayout(state);
  const placed = layout.items.find((it) => it.tableSlotIndex === seatIndex);
  if (placed) {
    return {
      isoX: placed.ix,
      isoY: placed.iy,
      isOutdoor: placed.iy > BUILD_GRID_BOUNDS.maxIndoorY + 0.01,
      isRooftop: false,
      rotation: placed.rotation,
      kind: placed.kind,
      itemId: placed.id,
    };
  }
  return { ...fallback, rotation: 0 };
}

export function resolveBranchVisualPalette(state: PersistentGameState): {
  tileA: string;
  tileB: string;
  accent: string;
  wallMain: string;
  wallTrim: string;
  sidewalk: string;
  signBg: string;
  floorTintAlpha: number;
} {
  const base = BRANCH_CONFIG[state.activeBranch].floorPalette;
  const layout = getActiveBranchLayout(state);
  const floorTheme = FLOOR_THEMES.find((t) => t.id === layout.floorThemeId);
  const wallTheme = WALL_THEMES.find((t) => t.id === layout.wallThemeId);

  const useCustomFloor = Boolean(floorTheme && floorTheme.id !== 'default');
  const useCustomWall = Boolean(wallTheme && wallTheme.id !== 'default');

  return {
    tileA: useCustomFloor ? floorTheme!.tileA : base.tileA,
    tileB: useCustomFloor ? floorTheme!.tileB : base.tileB,
    accent: useCustomFloor ? floorTheme!.accent : base.accent,
    wallMain: useCustomWall ? wallTheme!.wallMain : base.wallMain,
    wallTrim: useCustomWall ? wallTheme!.wallTrim : base.wallTrim,
    sidewalk: base.sidewalk,
    signBg: base.signBg,
    floorTintAlpha: useCustomFloor ? floorTheme!.tintAlpha : 0.13,
  };
}

export function getBuildModeDecorMoodBonus(state: PersistentGameState): number {
  const layout = getActiveBranchLayout(state);
  let bonus = 0;
  for (const it of layout.items) {
    const cfg = FURNITURE_CATALOG[it.kind];
    if (cfg && !cfg.isTable) {
      bonus += cfg.moodBonus;
    }
  }
  return Math.min(12, bonus);
}
