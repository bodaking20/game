import type { GraphicsQuality } from './types';
import { findBlockAtWorldTile, WORLD_HEIGHT, WORLD_WIDTH } from './worldMap';
import type { DistrictWorld } from './worldMap';

export const MAX_WORLD_VEHICLES = 28;
export const MAX_WORLD_PEDESTRIANS = 72;

export type WorldVehicleKind = 'taxi' | 'microbus' | 'tuk_tuk' | 'car' | 'cart';

export interface WorldVehicle {
  id: number;
  active: boolean;
  kind: WorldVehicleKind;
  wx: number;
  wy: number;
  dirX: number;
  dirY: number;
  speed: number; // تايل في الثانية
  roadId: string;
}

export interface WorldPedestrian {
  id: number;
  active: boolean;
  wx: number;
  wy: number;
  dirX: number;
  dirY: number;
  speed: number;
  skin: number;
  phase: number;
}

const VEHICLE_KINDS: WorldVehicleKind[] = ['taxi', 'microbus', 'tuk_tuk', 'car', 'cart'];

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

function qualityFactor(quality: GraphicsQuality): number {
  if (quality === 'low') return 0.4;
  if (quality === 'medium') return 0.7;
  return 1;
}

function zoomFactor(zoom: number): number {
  if (zoom < 0.55) return 0.55;
  if (zoom < 0.85) return 0.8;
  return 1;
}

/**
 * Pool جاهز من العربيات والمشاة (object pooling = إعادة استخدام نفس الكائنات
 * من غير ما نعمل كائنات جديدة كل فريم، عشان الأداء).
 */
export class WorldTrafficPool {
  vehicles: WorldVehicle[] = [];
  pedestrians: WorldPedestrian[] = [];
  private rng = mulberry32(0x5eed1234);
  private districtId: string | null = null;

  private init(world: DistrictWorld): void {
    this.districtId = world.districtId;
    this.vehicles = [];
    this.pedestrians = [];
    for (let i = 0; i < MAX_WORLD_VEHICLES; i++) {
      this.vehicles.push({
        id: i,
        active: false,
        kind: VEHICLE_KINDS[i % VEHICLE_KINDS.length],
        wx: 0,
        wy: 0,
        dirX: 1,
        dirY: 0,
        speed: 3,
        roadId: '',
      });
    }
    for (let i = 0; i < MAX_WORLD_PEDESTRIANS; i++) {
      this.pedestrians.push({
        id: i,
        active: false,
        wx: 0,
        wy: 0,
        dirX: 1,
        dirY: 0,
        speed: 0.8,
        skin: i % 6,
        phase: this.rng() * Math.PI * 2,
      });
    }
  }

  private isUnlockedAt(world: DistrictWorld, unlocked: ReadonlySet<string>, wx: number, wy: number): boolean {
    const block = findBlockAtWorldTile(world, wx, wy);
    return Boolean(block && unlocked.has(block.id));
  }

  private respawnVehicle(v: WorldVehicle, world: DistrictWorld, unlocked: ReadonlySet<string>): void {
    for (let attempt = 0; attempt < 16; attempt++) {
      const road = world.roads[Math.floor(this.rng() * world.roads.length)];
      const forward = this.rng() < 0.5;
      const lane = forward ? 0.5 : 1.5;
      let wx: number;
      let wy: number;
      if (road.axis === 'h') {
        wx = road.x + this.rng() * road.w;
        wy = road.y + lane;
      } else {
        wx = road.x + lane;
        wy = road.y + this.rng() * road.h;
      }
      if (!this.isUnlockedAt(world, unlocked, wx, wy)) continue;
      v.wx = wx;
      v.wy = wy;
      v.dirX = road.axis === 'h' ? (forward ? 1 : -1) : 0;
      v.dirY = road.axis === 'v' ? (forward ? 1 : -1) : 0;
      v.roadId = road.id;
      v.speed = 2.2 + this.rng() * 2.4;
      return;
    }
    // مفيش مكان متاح: حط العربية على الشارع الرئيسي جنب القهوة
    v.wx = 62.5;
    v.wy = 30 + this.rng() * 4;
    v.dirX = 0;
    v.dirY = 1;
    v.roadId = 'road_v_62';
    v.speed = 2.5;
  }

  private respawnPedestrian(p: WorldPedestrian, world: DistrictWorld, unlocked: ReadonlySet<string>): void {
    const tiles = world.sidewalkTiles;
    for (let attempt = 0; attempt < 24 && tiles.length > 0; attempt++) {
      const idx = tiles[Math.floor(this.rng() * tiles.length)];
      const x = idx % WORLD_WIDTH;
      const y = Math.floor(idx / WORLD_WIDTH);
      if (!this.isUnlockedAt(world, unlocked, x, y)) continue;
      p.wx = x + 0.5;
      p.wy = y + 0.5;
      // الشخص بيمشي موازي للشارع اللي جنبه
      const roadAbove = world.tiles[(y - 1) * WORLD_WIDTH + x] === 'road' || world.tiles[(y + 1) * WORLD_WIDTH + x] === 'road';
      const forward = this.rng() < 0.5 ? 1 : -1;
      p.dirX = roadAbove ? forward : 0;
      p.dirY = roadAbove ? 0 : forward;
      p.speed = 0.6 + this.rng() * 0.7;
      return;
    }
    p.wx = 46.5;
    p.wy = 35.5;
    p.dirX = 1;
    p.dirY = 0;
    p.speed = 0.8;
  }

  private canWalk(world: DistrictWorld, wx: number, wy: number): boolean {
    const x = Math.floor(wx);
    const y = Math.floor(wy);
    if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) return false;
    const kind = world.tiles[y * WORLD_WIDTH + x];
    return kind === 'sidewalk' || kind === 'plaza';
  }

  step(
    dt: number,
    world: DistrictWorld,
    zoom: number,
    quality: GraphicsQuality,
    unlockedBlockIds: ReadonlySet<string>
  ): void {
    if (this.districtId !== world.districtId || this.vehicles.length === 0) {
      this.init(world);
    }
    const delta = Math.max(0, Math.min(0.5, dt));
    const density = qualityFactor(quality) * zoomFactor(zoom);
    const vehicleTarget = Math.max(1, Math.round(MAX_WORLD_VEHICLES * density));
    const pedTarget = Math.max(1, Math.round(MAX_WORLD_PEDESTRIANS * density));

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const shouldBeActive = i < vehicleTarget;
      if (shouldBeActive && !v.active) {
        v.active = true;
        this.respawnVehicle(v, world, unlockedBlockIds);
      } else if (!shouldBeActive) {
        v.active = false;
        continue;
      }
      v.wx += v.dirX * v.speed * delta;
      v.wy += v.dirY * v.speed * delta;
      const outside =
        v.wx < 0 || v.wy < 0 || v.wx >= WORLD_WIDTH || v.wy >= WORLD_HEIGHT ||
        !this.isUnlockedAt(world, unlockedBlockIds, v.wx, v.wy);
      if (outside) this.respawnVehicle(v, world, unlockedBlockIds);
    }

    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      const shouldBeActive = i < pedTarget;
      if (shouldBeActive && !p.active) {
        p.active = true;
        this.respawnPedestrian(p, world, unlockedBlockIds);
      } else if (!shouldBeActive) {
        p.active = false;
        continue;
      }
      const nx = p.wx + p.dirX * p.speed * delta;
      const ny = p.wy + p.dirY * p.speed * delta;
      if (this.canWalk(world, nx, ny) && this.isUnlockedAt(world, unlockedBlockIds, nx, ny)) {
        p.wx = nx;
        p.wy = ny;
      } else {
        // وصل نهاية الرصيف: يلف ويمشي في الاتجاه المعاكس
        p.dirX = -p.dirX;
        p.dirY = -p.dirY;
      }
      p.phase += delta * p.speed * 6;
    }
  }
}
