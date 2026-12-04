import {
  BRANCH_CONFIG,
  CAR_CONFIG,
  MENU_CONFIG,
  NPC_CONFIG,
  NPC_ORDER,
  TABLE_POSITIONS,
} from './config';
import type { CameraState } from './camera';
import { computeIsometricProjection, type IsometricProjectionMetrics } from './display';
import { isEncroachingSidewalk } from './economy';
import { resolveOverlayBoxes, type OverlayBoxInput } from './labelLayout';
import {
  computeAmbientPedestrians,
  computeAmbientTraffic,
  NEIGHBORHOOD_PROPS,
  type NeighborhoodProp,
} from './neighborhoodLayout';
import { MOALLEM_POS, NASBA_POS, SHISHA_POS, type SimRuntime } from './simulation';
import {
  AhwaSpriteAtlas,
  computeAnimFrameIndex,
  getAnimFrameRect,
  getCarSpriteKey,
  getCustomerSpriteKey,
  getMenuSpriteKey,
  getNpcSpriteKey,
  getStaffSpriteKey,
  getWalkingCustomerSpriteKey,
  type SpriteKey,
} from './sprites';
import { WEATHER_CONFIG } from './weather';
import { getCelebrityById } from './celebrities';
import { getSeasonConfig, getStaffProfile } from './phase2';
import {
  BUILD_GRID_BOUNDS,
  FURNITURE_CATALOG,
  getActiveBranchLayout,
  resolveActiveTablePosition,
  resolveBranchVisualPalette,
} from './buildMode';
import { EgyptianBuildingSpriteCache } from './buildingSprites';
import { WorldChunkGroundCache } from './worldChunkCache';
import {
  computeBuildingXRayAlpha,
  getDistrictWorld,
  getLodLevel,
  getVisibleChunks,
  LANDMARK_SPECS,
  shouldShowEntityLabels,
  WORLD_CHUNK_SIZE,
  worldToCafeIso,
  type DistrictWorld,
  type LodLevel,
  type WorldBuildingInstance,
  type XRayTarget,
} from './worldMap';
import { WorldTrafficPool } from './worldTraffic';
import type {
  CarId,
  CustomerEntity,
  FurnitureKind,
  NpcId,
  PersistentGameState,
  PlacedFurnitureItem,
  SeasonId,
  WeatherConfig,
} from './types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  age: number;
  maxAge: number;
  kind: 'steam' | 'shisha' | 'sparkle';
}

export interface HitTarget {
  kind:
    | 'mistake_customer'
    | 'npc'
    | 'pet_cat'
    | 'pet_birds'
    | 'celebrity'
    | 'furniture'
    | 'locked_block';
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface BuildModeRenderOverlay {
  active: boolean;
  selectedItemId: string | null;
  placingKind: FurnitureKind | null;
}

type PendingCanvasOverlay =
  | {
      kind: 'label';
      id: string;
      x: number;
      y: number;
      text: string;
      color: string;
      fontSize: number;
      priority: number;
      allowHide: boolean;
    }
  | {
      kind: 'npc_tag';
      id: string;
      npcId: NpcId;
      x: number;
      y: number;
      isWarning: boolean;
      priority: number;
    }
  | {
      kind: 'pet_tag';
      id: string;
      pet: 'cat' | 'birds';
      text: string;
      x: number;
      y: number;
      priority: number;
    }
  | {
      kind: 'celebrity_tag';
      id: string;
      guestId: string;
      text: string;
      accentColor: string;
      x: number;
      y: number;
      priority: number;
    }
  | {
      kind: 'customer_overlay';
      id: string;
      customer: CustomerEntity;
      x: number;
      y: number;
      priority: number;
    };

const PARTICLE_POOL_SIZE = 72;

export class IsometricAhwaRenderer {
  private sprites = new AhwaSpriteAtlas();
  private buildingSprites = new EgyptianBuildingSpriteCache();
  private chunkGroundCache = new WorldChunkGroundCache();
  private worldTraffic = new WorldTrafficPool();
  private particles: Particle[] = [];
  private particleCursor = 0;
  private particleEmitAcc = 0;
  private hitTargets: HitTarget[] = [];
  private pendingOverlays: PendingCanvasOverlay[] = [];
  private originX = 0;
  private originY = 0;
  private tileW = 86;
  private tileH = 43;
  private baseTileW = 86;
  private baseTileH = 43;
  private scale = 1;
  private baseScale = 1;
  private currentZoom = 1;
  private isMobileLayout = false;
  private lastWidth = 0;
  private lastHeight = 0;

  constructor() {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        alpha: 0,
        age: 0,
        maxAge: 1,
        kind: 'steam',
      });
    }
  }

  public getProjectionMetrics(): IsometricProjectionMetrics {
    return {
      tileW: this.tileW,
      tileH: this.tileH,
      baseTileW: this.baseTileW,
      baseTileH: this.baseTileH,
      originX: this.originX,
      originY: this.originY,
      scale: this.scale,
      baseScale: this.baseScale,
    };
  }

  private computeProjection(
    width: number,
    height: number,
    isMobileLayout: boolean,
    camera?: Partial<CameraState>,
    centerYFraction?: number
  ) {
    this.lastWidth = width;
    this.lastHeight = height;
    this.isMobileLayout = isMobileLayout;
    const metrics = computeIsometricProjection(width, height, isMobileLayout, camera, centerYFraction);
    this.tileW = metrics.tileW;
    this.tileH = metrics.tileH;
    this.baseTileW = metrics.baseTileW;
    this.baseTileH = metrics.baseTileH;
    this.originX = metrics.originX;
    this.originY = metrics.originY;
    this.scale = metrics.scale;
    this.baseScale = metrics.baseScale;
  }

  public isoToScreen(ix: number, iy: number, iz: number = 0): { x: number; y: number } {
    const sx = this.originX + (ix - iy) * (this.tileW * 0.5);
    const sy = this.originY + (ix + iy) * (this.tileH * 0.5) - iz * (this.tileH * 0.72);
    return { x: sx, y: sy };
  }

  public screenToIso(px: number, py: number): { ix: number; iy: number } {
    const halfW = Math.max(1, this.tileW * 0.5);
    const halfH = Math.max(1, this.tileH * 0.5);
    const dx = (px - this.originX) / halfW;
    const dy = (py - this.originY) / halfH;
    return {
      ix: (dx + dy) * 0.5,
      iy: (dy - dx) * 0.5,
    };
  }

  private drawSpriteAnchored(
    ctx: CanvasRenderingContext2D,
    key: SpriteKey,
    screenX: number,
    screenY: number,
    opts: {
      targetW?: number;
      targetH?: number;
      anchorX?: number;
      anchorY?: number;
      bob?: number;
      tilt?: number;
      alpha?: number;
      flipX?: boolean;
      animFrame?: number;
      shadowRx?: number;
      shadowRy?: number;
      shadowAlpha?: number;
    } = {}
  ): { drawW: number; drawH: number; usedAnim: boolean } | null {
    const animEntry = opts.animFrame !== undefined ? this.sprites.getAnimated(key) : null;
    const staticImg = animEntry ? null : this.sprites.get(key);
    if (!animEntry && !staticImg) return null;

    let srcImg: HTMLImageElement;
    let sx = 0;
    let sy = 0;
    let sw = 0;
    let sh = 0;
    let usedAnim = false;

    if (animEntry) {
      srcImg = animEntry.img;
      const rect = getAnimFrameRect(
        srcImg.naturalWidth,
        srcImg.naturalHeight,
        animEntry.spec.cols,
        animEntry.spec.rows,
        opts.animFrame ?? animEntry.spec.idleFrame
      );
      sx = rect.sx;
      sy = rect.sy;
      sw = rect.sw;
      sh = rect.sh;
      usedAnim = true;
    } else {
      srcImg = staticImg!;
      sw = srcImg.naturalWidth;
      sh = srcImg.naturalHeight;
    }

    const aspect = sw / Math.max(1, sh);
    let drawW: number;
    let drawH: number;
    if (opts.targetW !== undefined && opts.targetH !== undefined) {
      drawW = opts.targetW;
      drawH = opts.targetH;
    } else if (opts.targetH !== undefined) {
      drawH = opts.targetH;
      drawW = drawH * aspect;
    } else if (opts.targetW !== undefined) {
      drawW = opts.targetW;
      drawH = drawW / aspect;
    } else {
      drawW = this.tileW;
      drawH = drawW / aspect;
    }

    const anchorX = opts.anchorX ?? 0.5;
    const anchorY = opts.anchorY ?? (usedAnim ? 0.96 : 0.88);
    const bob = opts.bob ?? 0;

    // Fast viewport frustum culling — skips off-screen neighborhood props on phones & zoomed views
    const left = screenX - drawW * anchorX;
    const top = screenY - bob - drawH * anchorY;
    if (
      left > this.lastWidth + 32 ||
      left + drawW < -32 ||
      top > this.lastHeight + 32 ||
      top + drawH < -32
    ) {
      return null;
    }

    if (opts.shadowRx && opts.shadowRy) {
      ctx.fillStyle = `rgba(15, 9, 5, ${opts.shadowAlpha ?? 0.3})`;
      ctx.beginPath();
      ctx.ellipse(screenX, screenY + 2, opts.shadowRx, opts.shadowRy, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    if (opts.alpha !== undefined) {
      ctx.globalAlpha = opts.alpha;
    }
    ctx.translate(screenX, screenY - bob);
    if (opts.tilt) {
      ctx.rotate(opts.tilt);
    }
    if (opts.flipX) {
      ctx.scale(-1, 1);
    }
    if (usedAnim) {
      ctx.drawImage(srcImg, sx, sy, sw, sh, -drawW * anchorX, -drawH * anchorY, drawW, drawH);
    } else {
      ctx.drawImage(srcImg, -drawW * anchorX, -drawH * anchorY, drawW, drawH);
    }
    ctx.restore();

    return { drawW, drawH, usedAnim };
  }

  private computePatrolState(
    time: number,
    phase: number,
    halfSpan: number,
    walkSeconds: number,
    pauseSeconds: number
  ): { offset: number; isWalking: boolean; flipX: boolean; walkCycle: number } {
    const leg = walkSeconds + pauseSeconds;
    const period = leg * 2;
    const t = ((time + phase) % period + period) % period;
    if (t < walkSeconds) {
      const p = t / walkSeconds;
      return {
        offset: -halfSpan + p * halfSpan * 2,
        isWalking: true,
        flipX: false,
        walkCycle: t * 5.2,
      };
    }
    if (t < leg) {
      return { offset: halfSpan, isWalking: false, flipX: false, walkCycle: 0 };
    }
    if (t < leg + walkSeconds) {
      const p = (t - leg) / walkSeconds;
      return {
        offset: halfSpan - p * halfSpan * 2,
        isWalking: true,
        flipX: true,
        walkCycle: (t - leg) * 5.2,
      };
    }
    return { offset: -halfSpan, isWalking: false, flipX: true, walkCycle: 0 };
  }

  public hitTest(clientX: number, clientY: number, rect: DOMRect): HitTarget | null {
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    // Check mistake targets first (highest interaction priority)
    for (let i = this.hitTargets.length - 1; i >= 0; i--) {
      const t = this.hitTargets[i];
      if (t.kind === 'mistake_customer' && Math.hypot(px - t.x, py - t.y) <= t.radius) {
        return t;
      }
    }
    for (let i = this.hitTargets.length - 1; i >= 0; i--) {
      const t = this.hitTargets[i];
      if (Math.hypot(px - t.x, py - t.y) <= t.radius) {
        return t;
      }
    }
    return null;
  }

  private emitParticle(
    x: number,
    y: number,
    kind: Particle['kind']
  ) {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 10;
    p.y = y;
    p.vx = (Math.random() - 0.5) * (kind === 'shisha' ? 14 : 7);
    p.vy = kind === 'sparkle' ? -18 - Math.random() * 14 : -22 - Math.random() * 18;
    p.size = kind === 'shisha' ? 6 + Math.random() * 5 : kind === 'steam' ? 4 + Math.random() * 3 : 3;
    p.alpha = kind === 'shisha' ? 0.52 : 0.48;
    p.age = 0;
    p.maxAge = kind === 'shisha' ? 1.8 : 1.2;
    p.kind = kind;
  }

  private updateParticles(dt: number, state: PersistentGameState) {
    const quality = state.graphicsQuality ?? 'high';
    const emitInterval = quality === 'low' ? 0.42 : quality === 'medium' ? 0.24 : 0.16;
    this.particleEmitAcc += dt;
    if (this.particleEmitAcc >= emitInterval) {
      this.particleEmitAcc = 0;
      const nasbaScreen = this.isoToScreen(NASBA_POS.x, NASBA_POS.y - 0.25, 1.35);
      this.emitParticle(nasbaScreen.x, nasbaScreen.y, 'steam');
      if (state.staffLevels.shisha_master > 0) {
        const shishaScreen = this.isoToScreen(SHISHA_POS.x, SHISHA_POS.y - 0.2, 1.4);
        this.emitParticle(shishaScreen.x, shishaScreen.y, 'shisha');
      }
    }

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size += dt * (p.kind === 'shisha' ? 7 : 4);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: PersistentGameState,
    runtime: SimRuntime,
    dt: number,
    showInteractiveTags: boolean = true,
    isMobileLayout: boolean = false,
    camera?: Partial<CameraState>,
    centerYFraction?: number,
    buildOverlay?: BuildModeRenderOverlay
  ) {
    this.currentZoom = camera?.zoom ?? 1;
    this.computeProjection(width, height, isMobileLayout, camera, centerYFraction);
    this.updateParticles(dt, state);
    this.hitTargets = [];
    this.pendingOverlays = [];

    const branchCfg = BRANCH_CONFIG[state.activeBranch];
    const branchProg = state.branches[state.activeBranch];
    const weatherCfg = WEATHER_CONFIG[state.weather ?? 'sunny'];
    const lighting = weatherCfg.lighting;
    const pal = resolveBranchVisualPalette(state);
    const time = runtime.elapsedSimTime;
    const quality = state.graphicsQuality ?? 'high';
    const isNight = weatherCfg.id === 'ramadan_night';
    const seasonCfg = getSeasonConfig(state.season);
    const isFestive =
      weatherCfg.lighting.showRamadanDecor ||
      seasonCfg.visualTheme === 'lanterns' ||
      seasonCfg.visualTheme === 'moulid_lights';
    const lod = getLodLevel(this.currentZoom);

    const world = getDistrictWorld(state.activeBranch);
    const unlockedIds = state.worldMap?.unlockedBlocksByBranch?.[state.activeBranch] ?? [
      'block_center',
    ];
    const unlockedSet = new Set(unlockedIds);
    const unlockedKey = [...unlockedIds].sort().join(',');

    this.worldTraffic.step(dt, world, this.currentZoom, quality, unlockedSet);

    // Compute visible 16x16 chunks via pure frustum culler
    const visibleChunks = getVisibleChunks(this.getProjectionMetrics(), width, height, 0);

    // 1. Dynamic weather sky/street backdrop
    ctx.fillStyle = lighting.backdrop;
    ctx.fillRect(0, 0, width, height);

    // Subtle stars & Ramadan crescent moon in the calm upper sky during Ramadan Night
    if (lighting.showStars) {
      this.drawRamadanSky(ctx, width, height, time);
    }

    // 1a. Cached 16x16 Isometric World Chunks (96x64 district roads, sidewalks, squares & alleys)
    this.drawVisibleWorldGroundChunks(ctx, world, visibleChunks, isNight, unlockedKey, unlockedSet);

    // Collect visible cached Egyptian buildings and split back (behind café walls) vs main depth-sorted list
    this.buildingSprites.beginFrame();
    const visibleWorldBuildings = this.collectVisibleWorldBuildings(world, visibleChunks);
    const xRayTargets = this.buildXRayTargets(state, runtime, buildOverlay);

    // Draw far-north world buildings & far-north avenue traffic sitting behind the café back alley
    for (const b of visibleWorldBuildings) {
      if (b.depth < -4) {
        this.drawCachedWorldBuilding(ctx, b, unlockedSet, xRayTargets, isNight, isFestive, lod);
      }
    }
    for (const v of this.worldTraffic.vehicles) {
      if (!v.active) continue;
      if (v.wx > 31.5 && v.wx < 63.5 && v.wy > 16.5 && v.wy < 45.5) continue;
      if (v.ix + v.iy < -2) {
        const base = this.isoToScreen(v.ix, v.iy, 0);
        this.drawSpriteAnchored(ctx, v.sprite, base.x, base.y, {
          targetW: this.tileW * v.widthTiles,
          anchorY: 0.78,
          bob: v.bob,
          flipX: v.flipX,
          shadowRx: this.tileW * (v.widthTiles * 0.42),
          shadowRy: this.tileH * (v.widthTiles * 0.24),
          shadowAlpha: 0.34,
        });
      }
    }
    for (const ped of this.worldTraffic.pedestrians) {
      if (!ped.active) continue;
      if (ped.wx > 31.5 && ped.wx < 63.5 && ped.wy > 16.5 && ped.wy < 45.5) continue;
      if (ped.ix + ped.iy < -2) {
        const base = this.isoToScreen(ped.ix, ped.iy, 0);
        const hasAnim = Boolean(this.sprites.getAnimated(ped.sprite));
        this.drawSpriteAnchored(ctx, ped.sprite, base.x, base.y, {
          targetH: this.tileH * ped.heightTiles,
          anchorY: hasAnim ? 0.96 : 0.92,
          bob: hasAnim ? 0 : Math.abs(Math.sin(ped.walkCycle)) * 2.5,
          flipX: ped.flipX,
          animFrame: computeAnimFrameIndex(ped.walkCycle, 1.85, 12),
          shadowRx: this.tileW * 0.2,
          shadowRy: this.tileH * 0.16,
          shadowAlpha: 0.26,
        });
      }
    }

    // 1b. Preserved Immediate Cairo Café Courtyard, Back Alley, North Heritage Apartments & Rooftop Props
    this.drawCairoNeighborhoodBackdrop(ctx, pal, weatherCfg, time);

    // Warm golden ambient glow pooling around the ahwa (stronger during Ramadan Night!)
    const centerPt = this.isoToScreen(3.5, 3.5, 0);
    ctx.fillStyle = `rgba(${lighting.ambientGlowColor}, ${lighting.ambientGlowAlpha * 0.85})`;
    ctx.beginPath();
    ctx.ellipse(centerPt.x, centerPt.y - 20, this.tileW * 6.4, this.tileH * 6.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(${lighting.ambientGlowColor}, ${lighting.ambientGlowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(centerPt.x, centerPt.y - 30, this.tileW * 3.8, this.tileH * 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Preserved Café Front Boulevard Asphalt (connects seamlessly to West Ave x=-9 and East Ave x=17)
    this.drawIsoQuad(ctx, -9.2, 7.2, 17.2, 11.4, isNight ? '#1b1c26' : '#2d2926', '#211e1c');
    // Road dashed centerline running smoothly through café boulevard
    ctx.save();
    ctx.strokeStyle = 'rgba(240, 210, 140, 0.38)';
    ctx.lineWidth = Math.max(1.8, 2.2 * Math.min(1.2, this.scale));
    ctx.setLineDash([16, 14]);
    const roadA = this.isoToScreen(-9, 9.25, 0);
    const roadB = this.isoToScreen(17, 9.25, 0);
    ctx.beginPath();
    ctx.moveTo(roadA.x, roadA.y);
    ctx.lineTo(roadB.x, roadB.y);
    ctx.stroke();
    ctx.restore();

    // Opposite Sidewalk & South Promenade across the Cairo street (y = 11.4 .. 17.2)
    this.drawIsoQuad(ctx, -9.2, 11.4, 17.2, 17.2, isNight ? '#3a374b' : '#8d7f6c', '#63584b');
    this.drawIsoBevel(ctx, -9.2, 11.4, 17.2, 11.4, -0.18, '#5a4f43');
    // Subtle paving seams along opposite promenade
    ctx.strokeStyle = 'rgba(42, 26, 16, 0.13)';
    ctx.lineWidth = 1;
    for (let sx = -8; sx <= 16; sx += 2) {
      const pA = this.isoToScreen(sx, 11.4, 0);
      const pB = this.isoToScreen(sx, 17.0, 0);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }

    // 3. Extended Ahwa Sidewalk (الرصيف) x = -9.2..17.2, y = 5.0 .. 7.2
    this.drawIsoQuad(ctx, -9.2, 5.0, 17.2, 7.2, pal.sidewalk, '#756858');
    // Curb edge bevel along the full sidewalk
    this.drawIsoBevel(ctx, -9.2, 7.2, 17.2, 7.2, 0.24, '#5e5347');
    // Subtle sidewalk paving seams
    ctx.strokeStyle = 'rgba(42, 26, 16, 0.14)';
    ctx.lineWidth = 1;
    for (let sx = -8; sx <= 16; sx += 2) {
      const sA = this.isoToScreen(sx, 5.0, 0);
      const sB = this.isoToScreen(sx, 7.2, 0);
      ctx.beginPath();
      ctx.moveTo(sA.x, sA.y);
      ctx.lineTo(sB.x, sB.y);
      ctx.stroke();
    }

    // 4. Indoor Egyptian Mosaic Floor (0..7 x 0..5)
    this.drawInteriorFloor(ctx, pal, pal.floorTintAlpha);

    // 4b. Interactive Build Mode isometric snap grid overlay
    if (buildOverlay?.active) {
      this.drawBuildModeGrid(ctx, branchProg.hasSidewalkPermit, time);
    }

    // Sidewalk boundary line (حدود المحل القانونية)
    const encroaching = isEncroachingSidewalk(state);
    const bStart = this.isoToScreen(0, 5.05, 0.02);
    const bEnd = this.isoToScreen(7, 5.05, 0.02);
    ctx.save();
    ctx.strokeStyle = encroaching
      ? 'rgba(239, 68, 68, 0.85)'
      : branchProg.hasSidewalkPermit
      ? 'rgba(74, 222, 128, 0.55)'
      : 'rgba(212, 155, 56, 0.45)';
    ctx.lineWidth = encroaching ? 3 : 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(bStart.x, bStart.y);
    ctx.lineTo(bEnd.x, bEnd.y);
    ctx.stroke();
    ctx.restore();

    // 5. Back Walls (y = 0 and x = 0) with Mashrabiya windows, Arabic Signboard, Wall TV & Weather/Season Lanterns
    this.drawBackWalls(
      ctx,
      pal,
      branchCfg.name,
      time,
      weatherCfg,
      state.season,
      Boolean(branchProg.hasRooftopLounge),
      Boolean(branchProg.hasTv),
      Boolean(state.derbyMatch?.active)
    );

    // 6. Depth-sorted Isometric Entities (Interior Stations, Props, Tables, Characters, Staff, Story NPCs, Car)
    type DrawItem = { depth: number; draw: () => void };
    const drawList: DrawItem[] = [];

    // Neighborhood props on café entrance corners (depth-sorted cleanly in front of floor & walls)
    drawList.push({
      depth: 0.25 + 5.25,
      draw: () => this.drawPottedPlant(ctx, 0.25, 5.25),
    });
    drawList.push({
      depth: 6.75 + 5.25,
      draw: () => this.drawPottedPlant(ctx, 6.75, 5.25),
    });

    // Fixed Interior Stations: Nasba (Barista counter), Moallem desk, Shisha Corner
    drawList.push({
      depth: 1.45 + 0.92,
      draw: () => this.drawNasbaStation(ctx, branchProg.nasbaUpgradeLevel, time),
    });
    drawList.push({
      depth: 3.55 + 0.92,
      draw: () => this.drawMoallemDesk(ctx),
    });
    drawList.push({
      depth: 5.75 + 0.92,
      draw: () => this.drawShishaCorner(ctx, state.staffLevels.shisha_master > 0, time),
    });

    // Moallem (Player Avatar welcoming guests & strolling briefly by his desk)
    const moallemPatrol = this.computePatrolState(time, 0.8, 0.24, 2.0, 3.2);
    const moallemX = MOALLEM_POS.x + moallemPatrol.offset;
    drawList.push({
      depth: moallemX + MOALLEM_POS.y,
      draw: () =>
        this.drawCharacter(ctx, moallemX, MOALLEM_POS.y, {
          shirt: '#2a4d3e',
          pants: '#1f2421',
          skin: '#cf976d',
          hat: 'fez',
          walkCycle: moallemPatrol.walkCycle,
          animFrame: moallemPatrol.isWalking
            ? computeAnimFrameIndex(moallemPatrol.walkCycle, 1.85, 12)
            : 2,
          flipX: moallemPatrol.flipX,
          isSeated: false,
          spriteKey: 'char_moallem',
          spriteHeightTiles: 1.98,
          label: 'المعلم',
          labelColor: '#facc15',
        }),
    });

    // Barista
    const barista = runtime.staff.barista;
    const baristaStrike = getStaffProfile(state, 'barista').onStrike;
    const baristaWorking = barista.state === 'working' && !baristaStrike;
    drawList.push({
      depth: barista.x + barista.y,
      draw: () =>
        this.drawCharacter(ctx, barista.x, barista.y, {
          shirt: '#f5efe6',
          pants: '#3a2d24',
          skin: '#c99166',
          hat: 'cap',
          walkCycle: baristaWorking ? time * 6 : 0,
          animFrame: baristaWorking ? computeAnimFrameIndex(time, 8.5, 12) : 2,
          apron: '#7c2d12',
          spriteKey: getStaffSpriteKey('barista'),
          spriteHeightTiles: 1.9,
          label: baristaStrike ? 'الباريستا (إضراب!)' : 'الباريستا',
          labelColor: baristaStrike ? '#f87171' : undefined,
        }),
    });

    // Shisha Master (if hired)
    if (state.staffLevels.shisha_master > 0) {
      const sm = runtime.staff.shisha_master;
      const smStrike = getStaffProfile(state, 'shisha_master').onStrike;
      const smWorking = sm.state === 'working' && !smStrike;
      drawList.push({
        depth: sm.x + sm.y,
        draw: () =>
          this.drawCharacter(ctx, sm.x, sm.y, {
            shirt: '#581c2b',
            pants: '#2b221e',
            skin: '#c48d65',
            hat: 'taqiya',
            walkCycle: smWorking ? time * 5 : 0,
            animFrame: smWorking ? computeAnimFrameIndex(time, 7.5, 12) : 2,
            spriteKey: getStaffSpriteKey('shisha_master'),
            spriteHeightTiles: 1.92,
            label: smStrike ? 'معلم الشيشة (إضراب!)' : 'معلم الشيشة',
            labelColor: smStrike ? '#f87171' : undefined,
          }),
      });
    }

    // Sabi (Waiter running with brass tray)
    const sabi = runtime.staff.sabi;
    const sabiStrike = getStaffProfile(state, 'sabi').onStrike;
    const sabiDxScreen = (sabi.targetX - sabi.x) - (sabi.targetY - sabi.y);
    const sabiMoving = !sabiStrike && Math.hypot(sabi.targetX - sabi.x, sabi.targetY - sabi.y) > 0.08;
    drawList.push({
      depth: sabi.x + sabi.y,
      draw: () =>
        this.drawCharacter(ctx, sabi.x, sabi.y, {
          shirt: '#d97706',
          pants: '#292524',
          skin: '#d49d74',
          hat: 'none',
          walkCycle: sabi.walkCycle,
          animFrame: sabiMoving ? computeAnimFrameIndex(sabi.walkCycle, 1.9, 12) : 2,
          flipX: sabiMoving && sabiDxScreen < -0.04,
          carryingTray: sabi.carryingTray,
          carryingShisha: sabi.carryingShisha,
          spriteKey: getStaffSpriteKey('sabi'),
          spriteHeightTiles: 1.94,
          label: sabiStrike ? 'الصبي (إضراب!)' : 'الصبي',
          labelColor: sabiStrike ? '#f87171' : undefined,
        }),
    });

    // Floor Keeper with broom
    const fk = runtime.staff.floor_keeper;
    const fkStrike = getStaffProfile(state, 'floor_keeper').onStrike;
    const fkDxScreen = (fk.targetX - fk.x) - (fk.targetY - fk.y);
    const fkMoving = !fkStrike && Math.hypot(fk.targetX - fk.x, fk.targetY - fk.y) > 0.08;
    drawList.push({
      depth: fk.x + fk.y,
      draw: () =>
        this.drawCharacter(ctx, fk.x, fk.y, {
          shirt: '#2e6f73',
          pants: '#2d3748',
          skin: '#c9946d',
          hat: 'taqiya',
          walkCycle: fk.walkCycle,
          animFrame: fkMoving ? computeAnimFrameIndex(fk.walkCycle, 1.9, 12) : 2,
          flipX: fkMoving && fkDxScreen < -0.04,
          holdingBroom: true,
          spriteKey: getStaffSpriteKey('floor_keeper'),
          spriteHeightTiles: 1.9,
          label: fkStrike ? 'ماسك الأرضية (إضراب!)' : 'ماسك الأرضية',
          labelColor: fkStrike ? '#f87171' : undefined,
        }),
    });

    // Build Mode floor-level decor (carpets rendered underneath tables) & standing decor
    const activeLayout = getActiveBranchLayout(state);
    for (const decorItem of activeLayout.items) {
      const cfg = FURNITURE_CATALOG[decorItem.kind];
      if (!cfg || cfg.isTable) continue;
      const isSelected = Boolean(buildOverlay?.active && buildOverlay.selectedItemId === decorItem.id);
      drawList.push({
        depth: decorItem.kind === 'carpet_runner' ? decorItem.ix + decorItem.iy - 1.5 : decorItem.ix + decorItem.iy,
        draw: () => {
          this.drawBuildDecorItem(ctx, decorItem, isSelected, time);
          if (buildOverlay?.active) {
            const pt = this.isoToScreen(decorItem.ix, decorItem.iy, 0.2);
            this.hitTargets.push({
              kind: 'furniture',
              id: decorItem.id,
              x: pt.x,
              y: pt.y,
              radius: this.tileW * 0.44,
            });
          }
        },
      });
    }

    // Tables & Seated Customer Vignettes (honoring Build Mode custom positions + Rooftop Lounge!)
    const tablesCount = Math.min(branchProg.tablesOwned, TABLE_POSITIONS.length);
    for (let i = 0; i < tablesCount; i++) {
      const tPos = resolveActiveTablePosition(state, i);
      if (tPos.isRooftop && !branchProg.hasRooftopLounge) continue;
      const occupant = runtime.customers.find(
        (c) => c.seatIndex === i && c.status !== 'entering' && c.status !== 'leaving_happy' && c.status !== 'leaving_angry'
      );
      const isSelected = Boolean(
        buildOverlay?.active && tPos.itemId && buildOverlay.selectedItemId === tPos.itemId
      );
      drawList.push({
        depth: tPos.isRooftop ? tPos.isoX + tPos.isoY - 2.2 : tPos.isoX + tPos.isoY,
        draw: () => {
          if (isSelected) {
            this.drawBuildSelectionRing(ctx, tPos.isoX, tPos.isoY, time);
          }
          this.drawAhwaTable(
            ctx,
            tPos.isoX,
            tPos.isoY,
            branchCfg.styleTier,
            time,
            occupant,
            tPos.isRooftop ? 2.57 : 0,
            tPos.rotation
          );
          if (buildOverlay?.active && !tPos.isRooftop && tPos.itemId) {
            const pt = this.isoToScreen(tPos.isoX, tPos.isoY, 0.25);
            this.hitTargets.push({
              kind: 'furniture',
              id: tPos.itemId,
              x: pt.x,
              y: pt.y,
              radius: this.tileW * 0.48,
            });
          }
        },
      });
    }

    // Customers (walking customers use crisp 12-frame animated walker & neighborhood character sprites)
    for (const c of runtime.customers) {
      const isSeated =
        c.status !== 'entering' && c.status !== 'leaving_happy' && c.status !== 'leaving_angry';
      if (isSeated && this.sprites.get(getCustomerSpriteKey(c.archetype))) {
        continue;
      }
      const cDxScreen = (c.targetX - c.x) - (c.targetY - c.y);
      drawList.push({
        depth: c.x + c.y + 0.08,
        draw: () => {
          this.drawCharacter(ctx, c.x, c.y, {
            shirt: c.shirtColor,
            pants: c.pantsColor,
            skin: c.skinTone,
            hat: c.archetype === 'hajj' ? 'taqiya' : 'none',
            walkCycle: isSeated ? 0 : c.walkCycle,
            animFrame: isSeated ? undefined : computeAnimFrameIndex(c.walkCycle, 1.9, 12),
            flipX: !isSeated && cDxScreen < -0.04,
            isSeated,
            spriteKey: isSeated ? undefined : getWalkingCustomerSpriteKey(c.archetype, c.customerType),
            spriteHeightTiles: c.archetype === 'student' ? 1.66 : 1.84,
          });
        },
      });
    }

    // Story NPCs along the alley (gentle sidewalk patrol with live 12-frame walk animation!)
    for (let npcIdx = 0; npcIdx < NPC_ORDER.length; npcIdx++) {
      const npcId = NPC_ORDER[npcIdx];
      const npc = NPC_CONFIG[npcId];
      const isWarning = npcId === 'inspector' && encroaching;
      const npcSpriteKey = getNpcSpriteKey(npcId);
      const patrol = this.computePatrolState(time, npcIdx * 2.3, 0.38, 2.6, 2.2);
      const nx = npc.isoX + patrol.offset;
      const ny = npc.isoY;
      drawList.push({
        depth: nx + ny,
        draw: () => {
          this.drawCharacter(ctx, nx, ny, {
            shirt: npc.shirtColor,
            pants: npc.pantsColor,
            skin: npc.skinTone,
            hat: npc.hasHat ?? 'none',
            walkCycle: patrol.walkCycle,
            animFrame: patrol.isWalking
              ? computeAnimFrameIndex(patrol.walkCycle, 1.85, 12)
              : 2,
            flipX: patrol.flipX,
            spriteKey: npcSpriteKey,
            spriteHeightTiles: npcId === 'inspector' ? 1.94 : 1.85,
            label: npc.id === 'inspector' ? 'موظف الحي' : npc.name.split(' ').slice(0, 2).join(' '),
            labelColor: isWarning ? '#f87171' : '#e5d3b3',
          });
          const pos = this.isoToScreen(nx, ny, 2.08);
          if (showInteractiveTags) {
            this.drawNpcTag(ctx, pos.x, pos.y, npcId, isWarning, time);
          }
        },
      });
    }

    // Player's Prestige Car parked on the street
    if (state.activeCar !== 'none') {
      const carCfg = CAR_CONFIG[state.activeCar];
      drawList.push({
        depth: 1.6 + 8.3,
        draw: () =>
          this.drawParkedCar(ctx, 1.8, 8.3, state.activeCar, carCfg.color, carCfg.accentColor, carCfg.name),
      });
    }

    // Streetlamps framing the Ahwa front sidewalk
    for (const lx of [-2.4, 7.6]) {
      drawList.push({
        depth: lx + 6.9,
        draw: () => this.drawStreetLamp(ctx, lx, 6.9, weatherCfg, time),
      });
    }

    // Coordinated Cairo Neighborhood Shops, Trees, Benches, Kiosks, Fruit Carts, Cats & Promenade
    for (const prop of NEIGHBORHOOD_PROPS) {
      if (prop.layer !== 'street') continue;
      drawList.push({
        depth: prop.ix + prop.iy + (prop.depthBias ?? 0),
        draw: () => this.drawNeighborhoodProp(ctx, prop, weatherCfg, time),
      });
    }

    // Live Animated Egyptian Traffic on the far lane (scaled by Graphics Quality for smooth mobile 60fps)
    const ambientVehicles = computeAmbientTraffic(time);
    const vehicleStep = quality === 'low' ? 2 : 1;
    for (let vi = 0; vi < ambientVehicles.length; vi += vehicleStep) {
      const vehicle = ambientVehicles[vi];
      drawList.push({
        depth: vehicle.ix + vehicle.iy,
        draw: () => this.drawAmbientVehicle(ctx, vehicle, weatherCfg, time),
      });
    }

    // Live Strolling Cairo Pedestrians along the opposite promenade (12-frame walk animations!)
    const ambientPeds = computeAmbientPedestrians(time).filter((p) => p.layer === 'street');
    const pedStep = quality === 'low' ? 2 : 1;
    for (let pi = 0; pi < ambientPeds.length; pi += pedStep) {
      const ped = ambientPeds[pi];
      drawList.push({
        depth: ped.ix + ped.iy,
        draw: () => {
          const base = this.isoToScreen(ped.ix, ped.iy, 0);
          const hasAnim = Boolean(this.sprites.getAnimated(ped.sprite));
          const bob = hasAnim ? 0 : Math.abs(Math.sin(ped.walkCycle)) * 3.2;
          const tilt = hasAnim ? 0 : Math.sin(ped.walkCycle) * 0.035;
          this.drawSpriteAnchored(ctx, ped.sprite, base.x, base.y, {
            targetH: this.tileH * ped.heightTiles,
            anchorY: hasAnim ? 0.96 : 0.92,
            bob,
            tilt,
            flipX: ped.flipX,
            animFrame: computeAnimFrameIndex(ped.walkCycle, 1.85, 12),
            shadowRx: this.tileW * 0.22,
            shadowRy: this.tileH * 0.19,
            shadowAlpha: 0.3,
          });
        },
      });
    }

    // Active Celebrity Guest VIP Spotlight & Entrance Scene on Café Entrance Terrace
    const activeCelebrity = getCelebrityById(state.celebrities?.activeVisit?.guestId);
    if (activeCelebrity) {
      const cx = 5.35;
      const cy = 5.15;
      drawList.push({
        depth: cx + cy + 0.12,
        draw: () => {
          const base = this.isoToScreen(cx, cy, 0);
          const pulse = 0.85 + Math.sin(time * 4.2) * 0.15;
          ctx.save();
          // Golden VIP carpet / spotlight aura
          ctx.beginPath();
          ctx.ellipse(base.x, base.y + 2, this.tileW * 0.62 * pulse, this.tileH * 0.44 * pulse, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
          ctx.fill();
          ctx.strokeStyle = activeCelebrity.shirtColor || '#facc15';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Entrance camera flash / sparkle shimmer
          for (let i = 0; i < 4; i++) {
            const ang = time * 2.1 + (i * Math.PI) / 2;
            const sx = base.x + Math.cos(ang) * this.tileW * 0.54;
            const sy = base.y - this.tileH * 0.85 + Math.sin(ang * 1.4) * this.tileH * 0.35;
            const r = 2.2 + Math.sin(time * 7 + i * 2) * 1.4;
            ctx.fillStyle = i % 2 === 0 ? '#fef08a' : activeCelebrity.accentColor;
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(1, r), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Red carpet prop under VIP guest
          this.drawSpriteAnchored(ctx, 'prop_red_carpet', base.x + 2, base.y + 8, {
            targetH: this.tileH * 1.45,
            anchorY: 0.72,
            shadowAlpha: 0.2,
          });

          // Paparazzi / camera flash tripod prop on entrance
          if (
            activeCelebrity.entranceScene.type === 'camera_crew' ||
            activeCelebrity.entranceScene.type === 'crowd' ||
            activeCelebrity.rarity === 'legendary'
          ) {
            this.drawSpriteAnchored(
              ctx,
              'prop_camera_flash',
              base.x - this.tileW * 0.56,
              base.y + 4,
              {
                targetH: this.tileH * 1.55,
                anchorY: 0.9,
                shadowRx: this.tileW * 0.2,
                shadowRy: this.tileH * 0.14,
                shadowAlpha: 0.28,
              }
            );
          }

          const celebHasAnim = Boolean(this.sprites.getAnimated(activeCelebrity.spriteKey));
          this.drawSpriteAnchored(ctx, activeCelebrity.spriteKey, base.x, base.y, {
            targetH: this.tileH * 2.38,
            anchorY: celebHasAnim ? 0.96 : 0.92,
            bob: celebHasAnim ? 0 : Math.abs(Math.sin(time * 2.4)) * 2.2,
            animFrame: computeAnimFrameIndex(time, 8.0, 12),
            shadowRx: this.tileW * 0.34,
            shadowRy: this.tileH * 0.24,
            shadowAlpha: 0.42,
          });

          if (showInteractiveTags) {
            const tagX = base.x;
            const tagY = base.y - this.tileH * 2.58 + Math.sin(time * 3.4) * 2.2;
            if (tagX >= 12 && tagX <= width - 12 && tagY >= 12 && tagY <= height - 12) {
              this.pendingOverlays.push({
                kind: 'celebrity_tag',
                id: `celeb_tag_${activeCelebrity.id}`,
                guestId: activeCelebrity.id,
                text: `⭐ ${activeCelebrity.title}`,
                accentColor: activeCelebrity.accentColor,
                x: tagX,
                y: tagY,
                priority: 95,
              });
            }
          }
        },
      });
    }

    // Visible Cached World Buildings (all 16 Egyptian styles, depth-sorted with X-ray transparency!)
    for (const b of visibleWorldBuildings) {
      if (b.depth >= -4) {
        drawList.push({
          depth: b.depth,
          draw: () =>
            this.drawCachedWorldBuilding(
              ctx,
              b,
              unlockedSet,
              xRayTargets,
              isNight,
              isFestive,
              lod
            ),
        });
      }
    }

    // Object-Pooled District Waypoint Traffic (avenues & far boulevards outside immediate café zone)
    for (const v of this.worldTraffic.vehicles) {
      if (!v.active) continue;
      if (v.wx > 31.5 && v.wx < 63.5 && v.wy > 16.5 && v.wy < 45.5) continue;
      if (v.ix + v.iy < -2) continue;
      drawList.push({
        depth: v.ix + v.iy,
        draw: () => {
          const base = this.isoToScreen(v.ix, v.iy, 0);
          this.drawSpriteAnchored(ctx, v.sprite, base.x, base.y, {
            targetW: this.tileW * v.widthTiles,
            anchorY: 0.78,
            bob: v.bob,
            flipX: v.flipX,
            shadowRx: this.tileW * (v.widthTiles * 0.42),
            shadowRy: this.tileH * (v.widthTiles * 0.24),
            shadowAlpha: 0.34,
          });
        },
      });
    }

    // Object-Pooled District Waypoint Pedestrians (scaled by LOD & graphicsQuality)
    for (const ped of this.worldTraffic.pedestrians) {
      if (!ped.active) continue;
      if (ped.wx > 31.5 && ped.wx < 63.5 && ped.wy > 16.5 && ped.wy < 45.5) continue;
      if (ped.ix + ped.iy < -2) continue;
      drawList.push({
        depth: ped.ix + ped.iy,
        draw: () => {
          const base = this.isoToScreen(ped.ix, ped.iy, 0);
          const hasAnim = Boolean(this.sprites.getAnimated(ped.sprite));
          this.drawSpriteAnchored(ctx, ped.sprite, base.x, base.y, {
            targetH: this.tileH * ped.heightTiles,
            anchorY: hasAnim ? 0.96 : 0.92,
            bob: hasAnim ? 0 : Math.abs(Math.sin(ped.walkCycle)) * 2.5,
            flipX: ped.flipX,
            animFrame: computeAnimFrameIndex(ped.walkCycle, 1.85, 12),
            shadowRx: this.tileW * 0.2,
            shadowRy: this.tileH * 0.16,
            shadowAlpha: 0.26,
          });
        },
      });
    }

    // Sort back-to-front by isometric depth
    drawList.sort((a, b) => a.depth - b.depth);
    for (const item of drawList) {
      item.draw();
    }

    // 7b. Locked-block atmospheric mist & interactive Block License badges + Unlocked Landmark pins
    this.drawWorldBlockOverlays(ctx, world, unlockedSet, isNight, lod, showInteractiveTags);

    // 8. Ceiling Fan overhead (subtle translucent shadow + spinning brass blades)
    this.drawCeilingFan(ctx, 3.4, 2.7, time);

    // 9. Pooled Steam & Shisha Smoke Particles
    this.drawParticles(ctx);

    // 9b. Atmospheric Weather Overlay (Sunny light shafts, Ramadan extra awning lights, Khamasin sand haze)
    this.drawWeatherAtmosphere(ctx, width, height, weatherCfg, time);

    // 10. Collect Customer Speech Bubbles, Prep Bars, Interactive Pet Prompts & Mistake Alerts, then resolve all overlaps!
    if (showInteractiveTags && state.pets) {
      if (state.pets.catCooldown <= 0) {
        const catPt = this.isoToScreen(8.55, 5.95, 1.05);
        if (catPt.x > -40 && catPt.x < width + 40 && catPt.y > -40 && catPt.y < height + 40) {
          this.pendingOverlays.push({
            kind: 'pet_tag',
            id: 'pet_tag_cat',
            pet: 'cat',
            text: 'أكّل القطة 🐱',
            x: catPt.x,
            y: catPt.y - 10 + Math.sin(time * 3.1) * 2,
            priority: 62,
          });
        }
      }
      if (state.pets.birdsCooldown <= 0) {
        const birdPt = this.isoToScreen(1.7, -1.35, 3.6);
        if (birdPt.x > -40 && birdPt.x < width + 40 && birdPt.y > -40 && birdPt.y < height + 40) {
          this.pendingOverlays.push({
            kind: 'pet_tag',
            id: 'pet_tag_birds',
            pet: 'birds',
            text: 'أكّل الحمام 🕊️',
            x: birdPt.x,
            y: birdPt.y - 10 + Math.sin(time * 2.7 + 1) * 2,
            priority: 60,
          });
        }
      }
    }

    for (const c of runtime.customers) {
      this.enqueueCustomerOverlay(c, time);
    }
    this.flushResolvedOverlays(ctx, width, height, time);

    // 11. Floating Money & Feedback Texts
    for (const fb of runtime.feedbacks) {
      const pt = this.isoToScreen(fb.x, fb.y, 1.7 + fb.age * 0.75);
      const alpha = Math.max(0, 1 - fb.age / fb.maxAge);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 14px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(20, 12, 8, 0.9)';
      ctx.strokeText(fb.text, pt.x, pt.y);
      ctx.fillStyle = fb.color;
      ctx.fillText(fb.text, pt.x, pt.y);
      ctx.restore();
    }
  }

  private drawInteriorFloor(
    ctx: CanvasRenderingContext2D,
    pal: (typeof BRANCH_CONFIG)['imbaba']['floorPalette'],
    tintAlpha: number = 0.13
  ) {
    const pattern = this.sprites.getFloorPattern(ctx);
    const tileImg = this.sprites.get('floor_mosaic_tile');
    if (pattern && tileImg) {
      const p0 = this.isoToScreen(0, 0);
      const p1 = this.isoToScreen(7, 0);
      const p2 = this.isoToScreen(7, 5);
      const p3 = this.isoToScreen(0, 5);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.clip();

      const scaleFactor = (this.tileW * 1.45) / Math.max(1, tileImg.naturalWidth);
      if (typeof DOMMatrix !== 'undefined' && typeof pattern.setTransform === 'function') {
        pattern.setTransform(
          new DOMMatrix().translate(this.originX, this.originY).scale(scaleFactor, scaleFactor)
        );
      }
      ctx.fillStyle = pattern;
      ctx.fill();

      // District or Build Mode custom floor color tint
      ctx.globalAlpha = tintAlpha;
      ctx.fillStyle = pal.tileA;
      ctx.fill();
      ctx.restore();

      // Crisp border around interior floor
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(42, 26, 16, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Fallback mosaic tiles before texture finishes decoding
    for (let gx = 0; gx < 7; gx++) {
      for (let gy = 0; gy < 5; gy++) {
        const isAlt = (gx + gy) % 2 === 0;
        const fill = isAlt ? pal.tileA : pal.tileB;
        this.drawIsoTile(ctx, gx, gy, fill, 'rgba(42, 26, 16, 0.16)');
        if (isAlt) {
          this.drawMosaicInlay(ctx, gx + 0.5, gy + 0.5, pal.accent);
        }
      }
    }
  }

  private drawIsoTile(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    fill: string,
    stroke: string
  ) {
    const p1 = this.isoToScreen(gx, gy);
    const p2 = this.isoToScreen(gx + 1, gy);
    const p3 = this.isoToScreen(gx + 1, gy + 1);
    const p4 = this.isoToScreen(gx, gy + 1);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private drawMosaicInlay(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
    const r = 0.2;
    const p1 = this.isoToScreen(cx, cy - r);
    const p2 = this.isoToScreen(cx + r, cy);
    const p3 = this.isoToScreen(cx, cy + r);
    const p4 = this.isoToScreen(cx - r, cy);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private drawIsoQuad(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    fill: string,
    stroke?: string
  ) {
    const p1 = this.isoToScreen(x1, y1);
    const p2 = this.isoToScreen(x2, y1);
    const p3 = this.isoToScreen(x2, y2);
    const p4 = this.isoToScreen(x1, y2);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  private drawIsoBevel(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    depthZ: number,
    color: string
  ) {
    const top1 = this.isoToScreen(x1, y1, 0);
    const top2 = this.isoToScreen(x2, y2, 0);
    const bot2 = this.isoToScreen(x2, y2, -depthZ);
    const bot1 = this.isoToScreen(x1, y1, -depthZ);
    ctx.beginPath();
    ctx.moveTo(top1.x, top1.y);
    ctx.lineTo(top2.x, top2.y);
    ctx.lineTo(bot2.x, bot2.y);
    ctx.lineTo(bot1.x, bot1.y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  private drawBackWalls(
    ctx: CanvasRenderingContext2D,
    pal: (typeof BRANCH_CONFIG)['imbaba']['floorPalette'],
    branchName: string,
    time: number,
    weatherCfg: WeatherConfig,
    seasonId: SeasonId = 'ordinary',
    hasRooftopLounge: boolean = false,
    hasTv: boolean = false,
    derbyActive: boolean = false
  ) {
    const wallH = 2.85;
    const seasonCfg = getSeasonConfig(seasonId);
    const showFestiveBunting =
      weatherCfg.lighting.showRamadanDecor ||
      seasonCfg.visualTheme === 'lanterns' ||
      seasonCfg.visualTheme === 'red_banners' ||
      seasonCfg.visualTheme === 'moulid_lights' ||
      seasonCfg.visualTheme === 'flowers';

    // Right-back wall (y = 0, x = 0..7)
    const r0 = this.isoToScreen(0, 0, 0);
    const r1 = this.isoToScreen(7, 0, 0);
    const r2 = this.isoToScreen(7, 0, wallH);
    const r3 = this.isoToScreen(0, 0, wallH);
    ctx.beginPath();
    ctx.moveTo(r0.x, r0.y);
    ctx.lineTo(r1.x, r1.y);
    ctx.lineTo(r2.x, r2.y);
    ctx.lineTo(r3.x, r3.y);
    ctx.closePath();
    ctx.fillStyle = pal.wallMain;
    ctx.fill();
    ctx.strokeStyle = pal.wallTrim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left-back wall (x = 0, y = 0..5)
    const l0 = this.isoToScreen(0, 0, 0);
    const l1 = this.isoToScreen(0, 5, 0);
    const l2 = this.isoToScreen(0, 5, wallH);
    const l3 = this.isoToScreen(0, 0, wallH);
    ctx.beginPath();
    ctx.moveTo(l0.x, l0.y);
    ctx.lineTo(l1.x, l1.y);
    ctx.lineTo(l2.x, l2.y);
    ctx.lineTo(l3.x, l3.y);
    ctx.closePath();
    ctx.fillStyle = '#4a3121';
    ctx.fill();
    ctx.strokeStyle = pal.wallTrim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Wainscoting wooden dado rail along both walls
    const d1 = this.isoToScreen(0, 0, 0.9);
    const d2 = this.isoToScreen(7, 0, 0.9);
    const d3 = this.isoToScreen(0, 5, 0.9);
    ctx.strokeStyle = pal.wallTrim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(d3.x, d3.y);
    ctx.lineTo(d1.x, d1.y);
    ctx.lineTo(d2.x, d2.y);
    ctx.stroke();

    // Mashrabiya arched window on left wall
    const wA = this.isoToScreen(0.03, 1.5, 1.15);
    const wB = this.isoToScreen(0.03, 3.2, 1.15);
    const wC = this.isoToScreen(0.03, 3.2, 2.25);
    const wD = this.isoToScreen(0.03, 1.5, 2.25);
    ctx.beginPath();
    ctx.moveTo(wA.x, wA.y);
    ctx.lineTo(wB.x, wB.y);
    ctx.lineTo(wC.x, wC.y);
    ctx.lineTo(wD.x, wD.y);
    ctx.closePath();
    ctx.fillStyle = '#2d1c13';
    ctx.fill();
    ctx.strokeStyle = pal.wallTrim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Warm lattice lines inside Mashrabiya
    ctx.strokeStyle = 'rgba(218, 165, 68, 0.45)';
    ctx.lineWidth = 1;
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      const pTop = this.isoToScreen(0.04, 1.5 + t * 1.7, 2.25);
      const pBot = this.isoToScreen(0.04, 1.5 + t * 1.7, 1.15);
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.stroke();
    }

    // Optional Wall-Mounted Café 55" TV on left-back wall (y = 3.55..4.75)
    if (hasTv) {
      const tvA = this.isoToScreen(0.06, 3.55, 1.28);
      const tvB = this.isoToScreen(0.06, 4.72, 1.28);
      const tvC = this.isoToScreen(0.06, 4.72, 2.22);
      const tvD = this.isoToScreen(0.06, 3.55, 2.22);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tvA.x, tvA.y);
      ctx.lineTo(tvB.x, tvB.y);
      ctx.lineTo(tvC.x, tvC.y);
      ctx.lineTo(tvD.x, tvD.y);
      ctx.closePath();
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = derbyActive ? '#facc15' : '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner glowing pitch screen
      const sA = this.isoToScreen(0.07, 3.63, 1.36);
      const sB = this.isoToScreen(0.07, 4.64, 1.36);
      const sC = this.isoToScreen(0.07, 4.64, 2.14);
      const sD = this.isoToScreen(0.07, 3.63, 2.14);
      ctx.beginPath();
      ctx.moveTo(sA.x, sA.y);
      ctx.lineTo(sB.x, sB.y);
      ctx.lineTo(sC.x, sC.y);
      ctx.lineTo(sD.x, sD.y);
      ctx.closePath();
      ctx.fillStyle = derbyActive ? '#15803d' : '#166534';
      ctx.fill();

      // Midfield white line & animated match ball dot
      const mTop = this.isoToScreen(0.08, 4.14, 2.1);
      const mBot = this.isoToScreen(0.08, 4.14, 1.4);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mTop.x, mTop.y);
      ctx.lineTo(mBot.x, mBot.y);
      ctx.stroke();

      const ballY = 4.14 + Math.sin(time * (derbyActive ? 4.2 : 1.8)) * 0.34;
      const ballZ = 1.75 + Math.cos(time * 3.1) * 0.16;
      const ballPt = this.isoToScreen(0.09, ballY, ballZ);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ballPt.x, ballPt.y, derbyActive ? 3.0 : 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Iconic Traditional Arabic Signboard ("قهوة المعلم") mounted high on the back wall
    const signCenter = this.isoToScreen(3.55, 0.04, 2.25);
    const signW = this.tileW * 2.35;
    const signH = this.tileH * 0.98;
    ctx.save();
    ctx.translate(signCenter.x, signCenter.y);
    // Subtle isometric skew to sit flat against the right-back wall
    ctx.transform(1, 0.25, 0, 1, 0, 0);

    // Ornate wooden + gold plaque
    ctx.fillStyle = pal.signBg;
    ctx.strokeStyle = '#e2b34c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-signW / 2, -signH / 2, signW, signH, 8);
    ctx.fill();
    ctx.stroke();

    // Inner gold hairline border
    ctx.strokeStyle = 'rgba(246, 211, 118, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-signW / 2 + 5, -signH / 2 + 5, signW - 10, signH - 10, 5);
    ctx.stroke();

    // Arabic Calligraphy Title
    ctx.fillStyle = '#fde68a';
    ctx.font = `700 ${Math.round(this.tileH * 0.46)}px "Aref Ruqaa", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('قهوة المعلم', 0, -4);

    ctx.fillStyle = '#e7d5b5';
    ctx.font = `600 ${Math.round(this.tileH * 0.2)}px Cairo, sans-serif`;
    ctx.fillText(branchName, 0, signH * 0.28);
    ctx.restore();

    // Hanging Brass Lanterns (فوانيس نحاس) along the wall eaves framing the signboard
    const lanternPositions = [1.95, 5.2];
    for (const lx of lanternPositions) {
      const top = this.isoToScreen(lx, 0.15, wallH);
      const sway = Math.sin(time * 1.8 + lx) * 2.5;
      const bulbX = top.x + sway;
      const bulbY = top.y + 18;
      ctx.strokeStyle = '#d4a348';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bulbX, bulbY - 6);
      ctx.stroke();

      // Warm lantern glow scaled by weather lanternBoost (dramatic in Ramadan Night!)
      const boost = weatherCfg.lighting.lanternBoost;
      ctx.fillStyle = `rgba(253, 210, 68, ${Math.min(0.42, 0.16 * boost)})`;
      ctx.beginPath();
      ctx.arc(bulbX, bulbY + 4, 24 * Math.sqrt(boost), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(253, 224, 71, ${Math.min(0.55, 0.25 * boost)})`;
      ctx.beginPath();
      ctx.arc(bulbX, bulbY + 4, 13 * Math.sqrt(boost), 0, Math.PI * 2);
      ctx.fill();

      const hasLanternAnim = Boolean(this.sprites.getAnimated('lantern_hanging'));
      const drewLantern = this.drawSpriteAnchored(ctx, 'lantern_hanging', hasLanternAnim ? top.x : bulbX, top.y + 7, {
        targetH: Math.max(24, this.tileH * 0.92),
        anchorY: 0.08,
        tilt: hasLanternAnim ? 0 : sway * 0.025,
        animFrame: computeAnimFrameIndex(time + lx * 0.4, 6.5, 12),
      });

      if (!drewLantern) {
        ctx.fillStyle = weatherCfg.lighting.showRamadanDecor ? '#fbbf24' : '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bulbX, bulbY - 8);
        ctx.lineTo(bulbX + 6, bulbY - 1);
        ctx.lineTo(bulbX + 4, bulbY + 7);
        ctx.lineTo(bulbX - 4, bulbY + 7);
        ctx.lineTo(bulbX - 6, bulbY - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Festive Egyptian warm string bulbs along upper eave (زينة القهوة والمواسم)
    const bulbStart = this.isoToScreen(0.2, 4.9, wallH - 0.15);
    const bulbMid = this.isoToScreen(0.2, 0.2, wallH - 0.15);
    const bulbEnd = this.isoToScreen(6.8, 0.2, wallH - 0.15);
    ctx.strokeStyle = showFestiveBunting
      ? 'rgba(253, 224, 71, 0.78)'
      : 'rgba(218, 165, 68, 0.45)';
    ctx.lineWidth = showFestiveBunting ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.moveTo(bulbStart.x, bulbStart.y);
    ctx.lineTo(bulbMid.x, bulbMid.y);
    ctx.lineTo(bulbEnd.x, bulbEnd.y);
    ctx.stroke();

    const seasonPalette =
      seasonCfg.visualTheme === 'red_banners'
        ? ['#dc2626', '#ffffff', '#ef4444', '#facc15', '#b91c1c']
        : seasonCfg.visualTheme === 'flowers'
        ? ['#4ade80', '#f472b6', '#fde047', '#38bdf8', '#fb923c']
        : ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f97316'];

    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      const bx = bulbMid.x + (bulbEnd.x - bulbMid.x) * t;
      const by = bulbMid.y + (bulbEnd.y - bulbMid.y) * t + Math.sin(t * Math.PI) * 5;
      if (showFestiveBunting) {
        ctx.fillStyle = seasonPalette[i % seasonPalette.length];
        ctx.beginPath();
        ctx.moveTo(bx - 6, by);
        ctx.lineTo(bx + 6, by);
        ctx.lineTo(bx, by + 11);
        ctx.closePath();
        ctx.fill();

        const pulse = 0.25 + 0.12 * Math.sin(time * 4 + i);
        ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
      ctx.beginPath();
      ctx.arc(bx, by, showFestiveBunting ? 3.6 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (showFestiveBunting) {
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const lx = bulbStart.x + (bulbMid.x - bulbStart.x) * t;
        const ly = bulbStart.y + (bulbMid.y - bulbStart.y) * t + Math.sin(t * Math.PI) * 4;
        ctx.fillStyle = seasonPalette[(i + 2) % seasonPalette.length];
        ctx.beginPath();
        ctx.moveTo(lx - 5, ly);
        ctx.lineTo(lx + 5, ly);
        ctx.lineTo(lx, ly + 10);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Rooftop Lounge festive fairy-light pergola above the café roof when unlocked!
    if (hasRooftopLounge) {
      const rpA = this.isoToScreen(0.25, -2.1, 3.65);
      const rpB = this.isoToScreen(6.75, -2.1, 3.65);
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rpA.x, rpA.y);
      ctx.lineTo(rpB.x, rpB.y);
      ctx.stroke();
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        const px = rpA.x + (rpB.x - rpA.x) * t;
        const py = rpA.y + (rpB.y - rpA.y) * t + Math.sin(t * Math.PI) * 4;
        const glow = 0.28 + 0.14 * Math.sin(time * 3.5 + k);
        ctx.fillStyle = `rgba(253, 224, 71, ${glow})`;
        ctx.beginPath();
        ctx.arc(px, py, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawRamadanSky(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
    // Twinkling stars in top sky margins
    const stars = [
      [0.08, 0.14], [0.15, 0.09], [0.22, 0.18], [0.31, 0.1], [0.76, 0.12],
      [0.84, 0.19], [0.91, 0.11], [0.68, 0.08], [0.11, 0.28], [0.88, 0.27],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy] = stars[i];
      const twinkle = 0.35 + 0.45 * Math.abs(Math.sin(time * 1.8 + i * 1.3));
      ctx.fillStyle = `rgba(254, 240, 138, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(width * sx, height * sy, i % 3 === 0 ? 2 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden Ramadan Crescent Moon (هلال رمضان) in upper-left sky space
    const mx = width * 0.14;
    const my = height * 0.17;
    ctx.save();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
    ctx.beginPath();
    ctx.arc(mx, my, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(mx, my, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141526';
    ctx.beginPath();
    ctx.arc(mx + 6, my - 3, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawWeatherAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    weatherCfg: WeatherConfig,
    time: number
  ) {
    const l = weatherCfg.lighting;

    // Warm sunlit shafts during Sunny / Breeze weather
    if (l.sunBeamAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 226, 154, ${l.sunBeamAlpha})`;
      const p1 = this.isoToScreen(1.2, 0.4, 2.6);
      const p2 = this.isoToScreen(3.6, 0.4, 2.6);
      const p3 = this.isoToScreen(5.2, 4.8, 0);
      const p4 = this.isoToScreen(2.2, 4.8, 0);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Festive extra hanging Ramadan lantern glow over the street entrance
    if (l.showRamadanDecor) {
      const entTop = this.isoToScreen(3.5, 5.1, 2.35);
      const sway = Math.sin(time * 2.1) * 3;
      const fx = entTop.x + sway;
      const fy = entTop.y + 18;
      ctx.save();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.beginPath();
      ctx.arc(fx, fy + 4, 34, 0, Math.PI * 2);
      ctx.fill();
      const hasRamadanAnim = Boolean(this.sprites.getAnimated('lantern_hanging'));
      const drewRamadan = this.drawSpriteAnchored(ctx, 'lantern_hanging', hasRamadanAnim ? entTop.x : fx, entTop.y + 4, {
        targetH: Math.max(28, this.tileH * 1.1),
        anchorY: 0.08,
        tilt: hasRamadanAnim ? 0 : sway * 0.025,
        animFrame: computeAnimFrameIndex(time + 1.1, 6.5, 12),
      });
      if (!drewRamadan) {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 11);
        ctx.lineTo(fx + 8, fy - 2);
        ctx.lineTo(fx + 5, fy + 10);
        ctx.lineTo(fx - 5, fy + 10);
        ctx.lineTo(fx - 8, fy - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Khamasin sand haze + drifting diagonal wind streaks
    if (l.hazeColor) {
      ctx.save();
      ctx.fillStyle = l.hazeColor;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(235, 188, 118, 0.28)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const offset = ((time * 160 + i * 210) % (width + 240)) - 120;
        const y = ((i * 117) % Math.max(200, height - 80)) + 40;
        ctx.beginPath();
        ctx.moveTo(offset, y);
        ctx.lineTo(offset + 75, y + 14);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawCairoNeighborhoodBackdrop(
    ctx: CanvasRenderingContext2D,
    pal: (typeof BRANCH_CONFIG)['imbaba']['floorPalette'],
    weatherCfg: WeatherConfig,
    time: number
  ) {
    const isNight = weatherCfg.id === 'ramadan_night';
    const groundFill = isNight ? '#1e2033' : '#534334';
    const alleyFill = isNight ? '#2a283c' : '#735f4a';
    const courtyardStroke = isNight ? 'rgba(180, 195, 220, 0.08)' : 'rgba(235, 206, 162, 0.12)';

    // Broad Cairo neighborhood stone ground for the preserved central café block (stops cleanly at West/East avenues!)
    this.drawIsoQuad(ctx, -9.2, -10.5, 17.2, 17.2, groundFill);

    // Warm cobblestone Back Alley ("حارة السطوح") separating the café from north Cairo apartments
    this.drawIsoQuad(ctx, -9.2, -4.4, 17.2, -1.6, alleyFill, isNight ? '#3c3650' : '#8f775c');

    // Subtle stone paving grid lines on the neighborhood ground
    ctx.save();
    ctx.strokeStyle = courtyardStroke;
    ctx.lineWidth = 1;
    for (let gx = -8; gx <= 16; gx += 2) {
      const a = this.isoToScreen(gx, -10, 0);
      const b = this.isoToScreen(gx, 5, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (let gy = -10; gy <= 4; gy += 2) {
      const a = this.isoToScreen(-9, gy, 0);
      const b = this.isoToScreen(17, gy, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    // Warm Cairo sandstone rooftop terrace directly behind the café back wall (hosts pigeon coop & tanks!)
    const drawCafeRooftopBlock = () => {
      this.drawIsoBox(
        ctx,
        -0.1,
        -2.45,
        7.2,
        2.4,
        2.55,
        isNight ? '#3f3548' : '#b28e64',
        pal.wallMain,
        '#4a3121'
      );
      // Warm stone parapet inner ledge on top of the café roof
      const r0 = this.isoToScreen(0.18, -2.2, 2.57);
      const r1 = this.isoToScreen(6.82, -2.2, 2.57);
      const r2 = this.isoToScreen(6.82, -0.25, 2.57);
      const r3 = this.isoToScreen(0.18, -0.25, 2.57);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(r0.x, r0.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.lineTo(r2.x, r2.y);
      ctx.lineTo(r3.x, r3.y);
      ctx.closePath();
      ctx.fillStyle = isNight ? '#342c3e' : '#9c7952';
      ctx.fill();
      ctx.strokeStyle = isNight ? 'rgba(218, 178, 96, 0.25)' : 'rgba(72, 48, 28, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    };

    // Depth-sort all north Cairo apartments, alley shops, trees, lamps, walkers, and café rooftop terrace
    type BackItem = { depth: number; draw: () => void };
    const backList: BackItem[] = [
      { depth: 3.5 + -1.2, draw: drawCafeRooftopBlock },
    ];

    for (const prop of NEIGHBORHOOD_PROPS) {
      if (prop.layer !== 'back') continue;
      backList.push({
        depth: prop.ix + prop.iy + (prop.depthBias ?? 0),
        draw: () => this.drawNeighborhoodProp(ctx, prop, weatherCfg, time),
      });
    }

    for (const ped of computeAmbientPedestrians(time)) {
      if (ped.layer !== 'back') continue;
      backList.push({
        depth: ped.ix + ped.iy,
        draw: () => {
          const base = this.isoToScreen(ped.ix, ped.iy, 0);
          const hasAnim = Boolean(this.sprites.getAnimated(ped.sprite));
          const bob = hasAnim ? 0 : Math.abs(Math.sin(ped.walkCycle)) * 2.8;
          this.drawSpriteAnchored(ctx, ped.sprite, base.x, base.y, {
            targetH: this.tileH * ped.heightTiles,
            anchorY: hasAnim ? 0.96 : 0.92,
            bob,
            flipX: ped.flipX,
            animFrame: computeAnimFrameIndex(ped.walkCycle, 1.85, 12),
            shadowRx: this.tileW * 0.2,
            shadowRy: this.tileH * 0.17,
            shadowAlpha: 0.26,
          });
        },
      });
    }

    backList.sort((a, b) => a.depth - b.depth);
    for (const item of backList) {
      item.draw();
    }
  }

  private drawNeighborhoodProp(
    ctx: CanvasRenderingContext2D,
    prop: NeighborhoodProp,
    weatherCfg: WeatherConfig,
    time: number
  ) {
    const base = this.isoToScreen(prop.ix, prop.iy, prop.iz ?? 0);
    let animFrame: number | undefined;
    if (prop.sprite === 'char_neighbor_woman_balcony') {
      animFrame = computeAnimFrameIndex(time + 0.5, 5.0, 12);
    } else if (prop.sprite === 'cat_street') {
      animFrame = computeAnimFrameIndex(time + prop.ix * 0.6, 5.5, 12);
    } else if (prop.sprite === 'rooftop_pigeons') {
      animFrame = computeAnimFrameIndex(time, 6.5, 12);
    }
    const drew = this.drawSpriteAnchored(ctx, prop.sprite, base.x, base.y, {
      targetW: prop.widthTiles ? this.tileW * prop.widthTiles : undefined,
      targetH: prop.heightTiles ? this.tileH * prop.heightTiles : undefined,
      anchorX: prop.anchorX ?? 0.5,
      anchorY: prop.anchorY ?? 0.88,
      flipX: prop.flipX,
      animFrame,
      shadowRx: prop.shadowRxTiles ? this.tileW * prop.shadowRxTiles : undefined,
      shadowRy: prop.shadowRyTiles ? this.tileH * prop.shadowRyTiles : undefined,
      shadowAlpha: 0.28,
    });

    // Warm glowing amber halos on twin Cairo lamp posts (extra dramatic on Ramadan Night!)
    if (drew && prop.hasLampGlow) {
      const boost = weatherCfg.lighting.lanternBoost;
      const pulse = 0.92 + Math.sin(time * 2.4 + prop.ix) * 0.08;
      const glowAlpha = Math.min(0.42, 0.14 * boost * pulse);
      const radius = this.tileW * 0.34 * Math.sqrt(boost);
      ctx.save();
      ctx.fillStyle = `rgba(253, 214, 86, ${glowAlpha})`;
      ctx.beginPath();
      ctx.arc(base.x - drew.drawW * 0.18, base.y - drew.drawH * 0.72, radius, 0, Math.PI * 2);
      ctx.arc(base.x + drew.drawW * 0.22, base.y - drew.drawH * 0.58, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAmbientVehicle(
    ctx: CanvasRenderingContext2D,
    vehicle: ReturnType<typeof computeAmbientTraffic>[number],
    weatherCfg: WeatherConfig,
    time: number
  ) {
    const base = this.isoToScreen(vehicle.ix, vehicle.iy, 0);
    const hasAnim = Boolean(this.sprites.getAnimated(vehicle.sprite));
    const drew = this.drawSpriteAnchored(ctx, vehicle.sprite, base.x, base.y, {
      targetW: this.tileW * vehicle.widthTiles,
      anchorY: 0.78,
      bob: hasAnim ? 0 : vehicle.bob,
      animFrame: computeAnimFrameIndex(time, 10.0, 12),
      shadowRx: this.tileW * (vehicle.widthTiles * 0.42),
      shadowRy: this.tileH * (vehicle.widthTiles * 0.26),
      shadowAlpha: 0.34,
    });

    // Subtle warm headlight cone on Ramadan Night
    if (drew && weatherCfg.id === 'ramadan_night') {
      ctx.save();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
      ctx.beginPath();
      ctx.ellipse(
        base.x + drew.drawW * 0.52,
        base.y + drew.drawH * 0.06,
        this.tileW * 0.42,
        this.tileH * 0.26,
        0.35,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }
  }

  private drawStreetLamp(
    ctx: CanvasRenderingContext2D,
    ix: number,
    iy: number,
    weatherCfg: WeatherConfig,
    time: number
  ) {
    const base = this.isoToScreen(ix, iy, 0);
    const boost = weatherCfg.lighting.lanternBoost;
    const pulse = 0.92 + Math.sin(time * 2.5 + ix) * 0.08;
    const s = Math.max(0.75, Math.min(1.15, this.scale));

    const drew = this.drawSpriteAnchored(ctx, 'street_lamp', base.x, base.y, {
      targetH: this.tileH * 2.65,
      anchorX: 0.34,
      anchorY: 0.95,
      shadowRx: this.tileW * 0.2,
      shadowRy: this.tileH * 0.2,
      shadowAlpha: 0.28,
    });

    if (drew) {
      const globeX = base.x + drew.drawW * 0.42;
      const globeY = base.y - drew.drawH * 0.64;
      ctx.fillStyle = `rgba(253, 210, 80, ${Math.min(0.45, 0.17 * boost * pulse)})`;
      ctx.beginPath();
      ctx.arc(globeX, globeY, 28 * s * Math.sqrt(boost), 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const top = this.isoToScreen(ix, iy, 2.4);
    ctx.fillStyle = 'rgba(15, 9, 5, 0.28)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 2, 10 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#29221d';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();

    ctx.fillStyle = `rgba(253, 210, 80, ${Math.min(0.45, 0.16 * boost * pulse)})`;
    ctx.beginPath();
    ctx.arc(top.x, top.y, 26 * s * Math.sqrt(boost), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(top.x, top.y, 6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private drawStreetTree(ctx: CanvasRenderingContext2D, ix: number, iy: number) {
    const base = this.isoToScreen(ix, iy, 0);
    const crown = this.isoToScreen(ix, iy, 1.55);
    const s = Math.max(0.75, Math.min(1.15, this.scale));

    // Shadow
    ctx.fillStyle = 'rgba(15, 9, 5, 0.26)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 3, 22 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.strokeStyle = '#5c3c24';
    ctx.lineWidth = 6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(crown.x, crown.y + 8 * s);
    ctx.stroke();

    // Lush Mediterranean ficus canopy
    ctx.fillStyle = '#1f5e3b';
    ctx.beginPath();
    ctx.arc(crown.x - 10 * s, crown.y + 4 * s, 15 * s, 0, Math.PI * 2);
    ctx.arc(crown.x + 11 * s, crown.y + 3 * s, 14 * s, 0, Math.PI * 2);
    ctx.arc(crown.x, crown.y - 6 * s, 17 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f855a';
    ctx.beginPath();
    ctx.arc(crown.x - 3 * s, crown.y - 9 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPottedPlant(ctx: CanvasRenderingContext2D, ix: number, iy: number) {
    const base = this.isoToScreen(ix, iy, 0);
    const drew = this.drawSpriteAnchored(ctx, 'potted_mint', base.x, base.y, {
      targetH: this.tileH * 1.1,
      anchorY: 0.9,
      shadowRx: this.tileW * 0.19,
      shadowRy: this.tileH * 0.19,
      shadowAlpha: 0.28,
    });
    if (drew) return;

    // Terracotta pot fallback
    ctx.fillStyle = '#a34e2a';
    ctx.beginPath();
    ctx.moveTo(base.x - 8, base.y - 12);
    ctx.lineTo(base.x + 8, base.y - 12);
    ctx.lineTo(base.x + 6, base.y);
    ctx.lineTo(base.x - 6, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2f855a';
    ctx.beginPath();
    ctx.arc(base.x - 4, base.y - 16, 6, 0, Math.PI * 2);
    ctx.arc(base.x + 4, base.y - 16, 6, 0, Math.PI * 2);
    ctx.arc(base.x, base.y - 21, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#48bb78';
    ctx.beginPath();
    ctx.arc(base.x - 1, base.y - 22, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawFruitCrate(ctx: CanvasRenderingContext2D, ix: number, iy: number) {
    this.drawIsoBox(ctx, ix, iy, 0.55, 0.42, 0.34, '#a47148', '#7f5539', '#5e3c24');
    const top = this.isoToScreen(ix + 0.27, iy + 0.21, 0.36);
    const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e'];
    colors.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(top.x - 7 + idx * 4.5, top.y - 2 + (idx % 2) * 2.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  private drawIsoBox(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    d: number,
    h: number,
    topColor: string,
    leftColor: string,
    rightColor: string
  ) {
    const b0 = this.isoToScreen(x, y, 0);
    const b1 = this.isoToScreen(x + w, y, 0);
    const b2 = this.isoToScreen(x + w, y + d, 0);
    const b3 = this.isoToScreen(x, y + d, 0);

    const t0 = this.isoToScreen(x, y, h);
    const t1 = this.isoToScreen(x + w, y, h);
    const t2 = this.isoToScreen(x + w, y + d, h);
    const t3 = this.isoToScreen(x, y + d, h);

    // Left visible face (x..x+w at y+d)
    ctx.beginPath();
    ctx.moveTo(b3.x, b3.y);
    ctx.lineTo(b2.x, b2.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.lineTo(t3.x, t3.y);
    ctx.closePath();
    ctx.fillStyle = leftColor;
    ctx.fill();

    // Right visible face (y..y+d at x+w)
    ctx.beginPath();
    ctx.moveTo(b1.x, b1.y);
    ctx.lineTo(b2.x, b2.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.lineTo(t1.x, t1.y);
    ctx.closePath();
    ctx.fillStyle = rightColor;
    ctx.fill();

    // Top face
    ctx.beginPath();
    ctx.moveTo(t0.x, t0.y);
    ctx.lineTo(t1.x, t1.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.lineTo(t3.x, t3.y);
    ctx.closePath();
    ctx.fillStyle = topColor;
    ctx.fill();

    // Crisp rim outline
    ctx.strokeStyle = 'rgba(30, 18, 10, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(t0.x, t0.y);
    ctx.lineTo(t1.x, t1.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.lineTo(t3.x, t3.y);
    ctx.closePath();
    ctx.stroke();

    void b0;
  }

  private drawNasbaStation(ctx: CanvasRenderingContext2D, upgradeLevel: number, time: number) {
    const anchor = this.isoToScreen(1.45, 0.92, 0);
    const drew = this.drawSpriteAnchored(ctx, 'nasba_counter', anchor.x, anchor.y, {
      targetW: this.tileW * 1.34,
      anchorY: 0.82,
      shadowRx: this.tileW * 0.62,
      shadowRy: this.tileH * 0.45,
      shadowAlpha: 0.28,
    });

    if (drew) {
      // Warm animated ember shimmer on the brass coffee sand pit
      const emberPulse = 0.28 + Math.sin(time * 5) * 0.14;
      ctx.fillStyle = `rgba(251, 146, 60, ${emberPulse})`;
      ctx.beginPath();
      ctx.ellipse(
        anchor.x + drew.drawW * 0.12,
        anchor.y - drew.drawH * 0.42,
        drew.drawW * 0.11,
        drew.drawH * 0.06,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Golden gleam star badge if Nasba is upgraded
      if (upgradeLevel >= 2) {
        const starPulse = 0.75 + Math.sin(time * 4) * 0.25;
        ctx.fillStyle = `rgba(254, 240, 138, ${starPulse})`;
        ctx.beginPath();
        ctx.arc(anchor.x - drew.drawW * 0.16, anchor.y - drew.drawH * 0.66, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Fallback vector Nasba counter
    this.drawIsoBox(ctx, 0.55, 0.35, 1.9, 0.72, 0.92, '#c89b49', '#6e4629', '#4f311c');
    const urnBase = this.isoToScreen(1.15, 0.65, 0.95);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(urnBase.x, urnBase.y - 10, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(urnBase.x, urnBase.y - 25, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();

    const kanakaPt = this.isoToScreen(1.85, 0.7, 0.95);
    const emberPulse = 0.65 + Math.sin(time * 5) * 0.25;
    ctx.fillStyle = `rgba(249, 115, 22, ${emberPulse})`;
    ctx.beginPath();
    ctx.ellipse(kanakaPt.x, kanakaPt.y, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.fillRect(kanakaPt.x - 5, kanakaPt.y - 12, 10, 11);

    if (upgradeLevel >= 2) {
      const upgPt = this.isoToScreen(2.2, 0.62, 0.95);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(upgPt.x - 6, upgPt.y - 16, 12, 16);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(upgPt.x - 4, upgPt.y - 13, 3, 9);
    }
  }

  private drawMoallemDesk(ctx: CanvasRenderingContext2D) {
    const anchor = this.isoToScreen(3.55, 0.92, 0);
    const drew = this.drawSpriteAnchored(ctx, 'moallem_desk', anchor.x, anchor.y, {
      targetW: this.tileW * 1.28,
      anchorY: 0.82,
      shadowRx: this.tileW * 0.56,
      shadowRy: this.tileH * 0.4,
      shadowAlpha: 0.26,
    });
    if (drew) return;

    this.drawIsoBox(ctx, 2.95, 0.5, 1.2, 0.6, 0.85, '#8c5a32', '#5b381e', '#442814');
    const bookPt = this.isoToScreen(3.55, 0.8, 0.9);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(bookPt.x - 8, bookPt.y - 5, 16, 8);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(bookPt.x - 1, bookPt.y - 5, 2, 8);
  }

  private drawShishaCorner(ctx: CanvasRenderingContext2D, unlocked: boolean, time: number) {
    const anchor = this.isoToScreen(5.75, 0.92, 0);
    const drew = this.drawSpriteAnchored(ctx, 'shisha_corner', anchor.x, anchor.y, {
      targetW: this.tileW * 1.28,
      anchorY: 0.82,
      alpha: unlocked ? 1 : 0.48,
      animFrame: unlocked ? computeAnimFrameIndex(time, 6.0, 12) : 0,
      shadowRx: this.tileW * 0.54,
      shadowRy: this.tileH * 0.4,
      shadowAlpha: unlocked ? 0.26 : 0.14,
    });

    if (drew) {
      if (unlocked) {
        const glow = 0.28 + Math.sin(time * 6.5) * 0.16;
        ctx.fillStyle = `rgba(239, 68, 68, ${glow})`;
        ctx.beginPath();
        ctx.ellipse(
          anchor.x - drew.drawW * 0.24,
          anchor.y - drew.drawH * 0.55,
          drew.drawW * 0.12,
          drew.drawH * 0.08,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      } else {
        const pt = this.isoToScreen(5.75, 0.92, 1.45);
        // Only draw label when the Shisha corner itself is visible in the viewport
        if (pt.x >= -20 && pt.x <= this.lastWidth + 20 && pt.y >= -20 && pt.y <= this.lastHeight + 20) {
          const compact = this.scale < 0.62;
          const text = compact ? 'الشيشة (مغلق)' : 'ركن الشيشة (مغلق)';
          ctx.font = compact ? '700 9.5px Cairo, sans-serif' : '700 11px Cairo, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(18, 10, 6, 0.9)';
          ctx.strokeText(text, pt.x, pt.y);
          ctx.fillStyle = 'rgba(254, 240, 198, 0.9)';
          ctx.fillText(text, pt.x, pt.y);
        }
      }
      return;
    }

    this.drawIsoBox(
      ctx,
      5.0,
      0.38,
      1.6,
      0.68,
      0.85,
      unlocked ? '#7c2d12' : '#4a3d33',
      '#4c2315',
      '#35170e'
    );

    if (unlocked) {
      const coalPt = this.isoToScreen(5.45, 0.72, 0.92);
      const glow = 0.6 + Math.sin(time * 6.5) * 0.3;
      ctx.fillStyle = `rgba(239, 68, 68, ${glow})`;
      ctx.beginPath();
      ctx.ellipse(coalPt.x, coalPt.y, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const offset of [0.35, 0.75]) {
        const sp = this.isoToScreen(5.6 + offset, 0.65, 0.92);
        ctx.fillStyle = offset > 0.5 ? '#0d9488' : '#2563eb';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y - 4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y - 8);
        ctx.lineTo(sp.x, sp.y - 24);
        ctx.stroke();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y - 25, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const pt = this.isoToScreen(5.8, 0.72, 1.15);
      const compact = this.scale < 0.62;
      const text = compact ? 'الشيشة (مغلق)' : 'ركن الشيشة (مغلق)';
      ctx.font = compact ? '600 9.5px Cairo, sans-serif' : '600 11px Cairo, sans-serif';
      const clampedX = Math.max(40, Math.min(this.lastWidth - 40, pt.x));
      ctx.fillStyle = 'rgba(245, 235, 216, 0.55)';
      ctx.textAlign = 'center';
      ctx.fillText(text, clampedX, pt.y);
    }
  }

  private drawBuildModeGrid(
    ctx: CanvasRenderingContext2D,
    hasSidewalkPermit: boolean,
    time: number
  ) {
    ctx.save();
    // Draw 1x1 snap grid lines inside the café & sidewalk
    const maxY = hasSidewalkPermit ? 6.5 : 5.0;
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.34)';
    ctx.lineWidth = 1.25;
    for (let x = 1; x <= 6; x += 1) {
      const a = this.isoToScreen(x, 1.75, 0.02);
      const b = this.isoToScreen(x, maxY, 0.02);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (let y = 2; y <= Math.floor(maxY); y += 1) {
      const a = this.isoToScreen(0.75, y, 0.02);
      const b = this.isoToScreen(6.25, y, 0.02);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Highlight reserved entrance corridor so player sees why doorway stays open
    const ent = this.isoToScreen(BUILD_GRID_BOUNDS.entranceX, BUILD_GRID_BOUNDS.entranceY, 0.03);
    const pulse = 0.5 + 0.3 * Math.sin(time * 3.2);
    ctx.fillStyle = `rgba(74, 222, 128, ${0.14 * pulse})`;
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(ent.x, ent.y, this.tileW * 0.42, this.tileH * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawBuildSelectionRing(
    ctx: CanvasRenderingContext2D,
    ix: number,
    iy: number,
    time: number
  ) {
    const pt = this.isoToScreen(ix, iy, 0.03);
    const pulse = 1 + Math.sin(time * 5.2) * 0.07;
    ctx.save();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, this.tileW * 0.54 * pulse, this.tileH * 0.5 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawBuildDecorItem(
    ctx: CanvasRenderingContext2D,
    item: PlacedFurnitureItem,
    isSelected: boolean,
    time: number
  ) {
    if (isSelected) {
      this.drawBuildSelectionRing(ctx, item.ix, item.iy, time);
    }
    const base = this.isoToScreen(item.ix, item.iy, 0);
    const flipX = item.rotation === 90 || item.rotation === 270;

    if (item.kind === 'carpet_runner') {
      const drew = this.drawSpriteAnchored(ctx, 'prop_red_carpet', base.x, base.y, {
        targetW: this.tileW * 1.15,
        anchorY: 0.62,
        flipX,
        alpha: 0.92,
      });
      if (!drew) {
        this.drawIsoQuad(
          ctx,
          item.ix - 0.45,
          item.iy - 0.35,
          item.ix + 0.45,
          item.iy + 0.35,
          '#991b1b',
          '#eab308'
        );
      }
      return;
    }

    if (item.kind === 'bench_street') {
      const drew = this.drawSpriteAnchored(ctx, 'bench_street', base.x, base.y, {
        targetW: this.tileW * 1.05,
        anchorY: 0.82,
        flipX,
        shadowRx: this.tileW * 0.4,
        shadowRy: this.tileH * 0.32,
        shadowAlpha: 0.28,
      });
      if (drew) return;
    }

    if (item.kind === 'lantern_stand') {
      const drew = this.drawSpriteAnchored(ctx, 'street_lamp', base.x, base.y, {
        targetH: this.tileH * 2.25,
        anchorY: 0.92,
        flipX,
        shadowRx: this.tileW * 0.22,
        shadowRy: this.tileH * 0.18,
        shadowAlpha: 0.28,
      });
      // Warm lantern glow
      ctx.save();
      ctx.fillStyle = `rgba(253, 224, 71, ${0.22 + Math.sin(time * 4 + item.ix) * 0.06})`;
      ctx.beginPath();
      ctx.arc(base.x, base.y - this.tileH * 1.55, this.tileW * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (drew) return;
    }

    // Potted mint / fallback decor rendering
    ctx.save();
    ctx.fillStyle = 'rgba(15, 9, 5, 0.28)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 2, this.tileW * 0.22, this.tileH * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Terracotta pot
    ctx.fillStyle = '#b4532a';
    ctx.strokeStyle = '#6c2c14';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(base.x - 10, base.y - 12);
    ctx.lineTo(base.x + 10, base.y - 12);
    ctx.lineTo(base.x + 7, base.y + 2);
    ctx.lineTo(base.x - 7, base.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lush green mint leaves
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(base.x - 6, base.y - 17, 7, 0, Math.PI * 2);
    ctx.arc(base.x + 6, base.y - 16, 7, 0, Math.PI * 2);
    ctx.arc(base.x, base.y - 22, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(base.x - 2, base.y - 23, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawAhwaTable(
    ctx: CanvasRenderingContext2D,
    ix: number,
    iy: number,
    styleTier: string,
    time: number,
    occupant?: CustomerEntity,
    iz: number = 0,
    rotation: number = 0
  ) {
    const base = this.isoToScreen(ix, iy, iz);
    const flipX = rotation === 90 || rotation === 270;

    // If a seated customer occupies this table, render the cohesive seated customer + table vignette
    if (occupant) {
      const customerSpriteKey = getCustomerSpriteKey(occupant.archetype);
      const drewCustomer = this.drawSpriteAnchored(ctx, customerSpriteKey, base.x, base.y, {
        targetH: this.tileH * 2.15,
        anchorY: 0.85,
        flipX,
        animFrame: computeAnimFrameIndex(time + ix * 0.7 + iy * 0.4, 5.5, 12),
        shadowRx: this.tileW * 0.4,
        shadowRy: this.tileH * 0.4,
        shadowAlpha: 0.3,
      });

      if (drewCustomer) {
        if (occupant.status === 'drinking') {
          const drinkKey = getMenuSpriteKey(occupant.itemId, occupant.requestedVariant);
          const isShisha = MENU_CONFIG[occupant.itemId].category === 'shisha';
          this.drawSpriteAnchored(
            ctx,
            drinkKey,
            base.x - drewCustomer.drawW * 0.28,
            base.y - drewCustomer.drawH * (isShisha ? 0.14 : 0.34),
            {
              targetH: this.tileH * (isShisha ? 0.9 : 0.58),
              anchorY: 0.85,
            }
          );
        }
        return;
      }
    } else {
      const tableSpriteKey: SpriteKey =
        styleTier === 'luxury' || styleTier === 'corniche' ? 'table_luxury' : 'table_baladi';
      const drewTable = this.drawSpriteAnchored(ctx, tableSpriteKey, base.x, base.y, {
        targetW: this.tileW * 1.15,
        anchorY: 0.78,
        flipX,
        shadowRx: this.tileW * 0.46,
        shadowRy: this.tileH * 0.42,
        shadowAlpha: 0.28,
      });
      if (drewTable) return;
    }

    // Fallback vector table & chairs before sprites finish loading
    this.drawBambooChair(ctx, ix + 0.34, iy + 0.08, styleTier);
    this.drawBambooChair(ctx, ix - 0.34, iy - 0.08, styleTier);

    const top = this.isoToScreen(ix, iy, 0.64);
    const rX = this.tileW * 0.23;
    const rY = this.tileH * 0.25;

    ctx.fillStyle = 'rgba(18, 10, 6, 0.28)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 3, rX * 1.05, rY * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = styleTier === 'luxury' ? '#3b2f28' : '#784824';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();

    ctx.fillStyle =
      styleTier === 'luxury'
        ? '#f3ece0'
        : styleTier === 'classic'
        ? '#d89f43'
        : '#c99038';
    ctx.strokeStyle = styleTier === 'luxury' ? '#c89b3c' : '#7a4d19';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(top.x, top.y, rX, rY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 248, 220, 0.32)';
    ctx.beginPath();
    ctx.ellipse(top.x - rX * 0.22, top.y - rY * 0.2, rX * 0.42, rY * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (occupant && occupant.status === 'drinking') {
      const cat = MENU_CONFIG[occupant.itemId].category;
      if (cat === 'shisha') {
        ctx.fillStyle = '#0d9488';
        ctx.beginPath();
        ctx.arc(top.x - 10, top.y + 4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(top.x - 10, top.y);
        ctx.lineTo(top.x - 10, top.y - 14);
        ctx.stroke();
      } else {
        ctx.fillStyle = occupant.itemId === 'tea' ? '#9a3412' : occupant.itemId === 'coffee' ? '#29170f' : '#fef3c7';
        ctx.fillRect(top.x - 3, top.y - 8, 6, 8);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        ctx.strokeRect(top.x - 3, top.y - 8, 6, 8);
      }
    }
  }

  private drawBambooChair(ctx: CanvasRenderingContext2D, ix: number, iy: number, styleTier: string) {
    const seat = this.isoToScreen(ix, iy, 0.36);
    const floor = this.isoToScreen(ix, iy, 0);
    const color = styleTier === 'luxury' ? '#5c4033' : '#b8894c';
    const dark = styleTier === 'luxury' ? '#3a271e' : '#855d2c';
    const cs = Math.max(0.66, Math.min(1.05, this.scale * 1.2));

    ctx.save();
    ctx.translate(floor.x, floor.y);
    ctx.scale(cs, cs);
    ctx.translate(-floor.x, -floor.y);

    // Legs
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(seat.x - 7, seat.y);
    ctx.lineTo(floor.x - 7, floor.y);
    ctx.moveTo(seat.x + 7, seat.y);
    ctx.lineTo(floor.x + 7, floor.y);
    ctx.stroke();

    // Seat cushion
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(seat.x, seat.y, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Backrest arch
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(seat.x - 7, seat.y);
    ctx.lineTo(seat.x - 7, seat.y - 13);
    ctx.quadraticCurveTo(seat.x, seat.y - 17, seat.x + 7, seat.y - 13);
    ctx.lineTo(seat.x + 7, seat.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawCharacter(
    ctx: CanvasRenderingContext2D,
    ix: number,
    iy: number,
    opts: {
      shirt: string;
      pants: string;
      skin: string;
      hat?: 'cap' | 'taqiya' | 'fez' | 'none';
      walkCycle: number;
      animFrame?: number;
      flipX?: boolean;
      isSeated?: boolean;
      apron?: string;
      carryingTray?: boolean;
      carryingShisha?: boolean;
      holdingBroom?: boolean;
      spriteKey?: SpriteKey;
      spriteHeightTiles?: number;
      label?: string;
      labelColor?: string;
    }
  ) {
    const base = this.isoToScreen(ix, iy, opts.isSeated ? 0.14 : 0);
    const bob = opts.isSeated ? 0 : Math.abs(Math.sin(opts.walkCycle)) * 4;

    if (opts.spriteKey) {
      const hasAnim = opts.animFrame !== undefined && Boolean(this.sprites.getAnimated(opts.spriteKey));
      const tilt = !hasAnim && opts.walkCycle
        ? Math.sin(opts.walkCycle) * (opts.holdingBroom ? 0.055 : 0.04)
        : 0;
      const drew = this.drawSpriteAnchored(ctx, opts.spriteKey, base.x, base.y, {
        targetH: this.tileH * (opts.spriteHeightTiles ?? 1.92),
        anchorY: hasAnim ? 0.96 : 0.9,
        bob: !hasAnim && opts.walkCycle ? bob * 0.9 : 0,
        tilt,
        flipX: opts.flipX,
        animFrame: opts.animFrame,
        shadowRx: this.tileW * 0.24,
        shadowRy: this.tileH * 0.22,
        shadowAlpha: 0.34,
      });

      if (drew) {
        if (opts.carryingShisha) {
          this.drawSpriteAnchored(
            ctx,
            'icon_shisha',
            base.x + drew.drawW * 0.34,
            base.y - drew.drawH * 0.56 - bob * 0.9,
            {
              targetH: this.tileH * 0.72,
              anchorY: 0.85,
            }
          );
        }
        const isUrgentLabel = opts.labelColor === '#f87171';
        if (
          opts.label &&
          shouldShowEntityLabels(this.currentZoom, isUrgentLabel) &&
          base.x >= 12 &&
          base.x <= this.lastWidth - 12 &&
          base.y >= 12 &&
          base.y <= this.lastHeight - 12
        ) {
          const labelSize = this.scale < 0.62 ? 10 : 11.5;
          const yOffset = this.scale < 0.62 ? 12 : 15;
          this.pendingOverlays.push({
            kind: 'label',
            id: `lbl_${opts.label}_${Math.round(ix * 10)}_${Math.round(iy * 10)}`,
            x: base.x,
            y: base.y + yOffset,
            text: opts.label,
            color: opts.labelColor ?? '#fff8eb',
            fontSize: labelSize,
            priority: opts.labelColor === '#facc15' || opts.labelColor === '#f87171' ? 56 : 44,
            allowHide: true,
          });
        }
        return;
      }
    }

    const legSwing = opts.isSeated ? 0 : Math.sin(opts.walkCycle) * 4;
    const charScale = Math.max(1.05, Math.min(1.85, (this.tileH * 1.68) / 40));

    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.scale(charScale, charScale);
    ctx.translate(-base.x, -base.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 9, 5, 0.34)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 2, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    if (!opts.isSeated) {
      ctx.strokeStyle = opts.pants;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(base.x - 3.5, base.y - 10 - bob);
      ctx.lineTo(base.x - 4 + legSwing, base.y - 1);
      ctx.moveTo(base.x + 3.5, base.y - 10 - bob);
      ctx.lineTo(base.x + 4 - legSwing, base.y - 1);
      ctx.stroke();
    }

    // Torso
    const torsoY = base.y - 25 - bob;
    ctx.fillStyle = opts.shirt;
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(base.x - 9, torsoY, 18, 17, 6);
    ctx.fill();
    ctx.stroke();

    // Optional barista apron
    if (opts.apron) {
      ctx.fillStyle = opts.apron;
      ctx.fillRect(base.x - 6, torsoY + 5, 12, 11);
    }

    // Head
    const headY = torsoY - 7;
    ctx.fillStyle = opts.skin;
    ctx.beginPath();
    ctx.arc(base.x, headY, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.35)';
    ctx.stroke();

    // Eyes (subtle charming cartoon look)
    ctx.fillStyle = '#1c120d';
    ctx.beginPath();
    ctx.arc(base.x - 2.6, headY - 0.5, 1.1, 0, Math.PI * 2);
    ctx.arc(base.x + 2.6, headY - 0.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Headgear
    if (opts.hat === 'fez') {
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.moveTo(base.x - 6, headY - 5);
      ctx.lineTo(base.x - 5, headY - 13);
      ctx.lineTo(base.x + 5, headY - 13);
      ctx.lineTo(base.x + 6, headY - 5);
      ctx.closePath();
      ctx.fill();
    } else if (opts.hat === 'taqiya') {
      ctx.fillStyle = '#f8f5ee';
      ctx.beginPath();
      ctx.arc(base.x, headY - 3.5, 7.5, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (opts.hat === 'cap') {
      ctx.fillStyle = '#1e3a5f';
      ctx.beginPath();
      ctx.arc(base.x, headY - 3, 7.8, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(base.x - 2, headY - 5, 11, 2.5);
    } else {
      ctx.fillStyle = '#241a14';
      ctx.beginPath();
      ctx.arc(base.x, headY - 2.5, 8, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
    }

    // Carrying brass tray (Sabi)
    if (opts.carryingTray) {
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(base.x + 12, torsoY + 2, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = opts.carryingShisha ? '#0d9488' : '#b45309';
      ctx.fillRect(base.x + 10, torsoY - 5, 4, 6);
    }

    // Holding broom (Floor Keeper)
    if (opts.holdingBroom) {
      const sweep = Math.sin(opts.walkCycle * 1.4) * 5;
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(base.x + 8, torsoY + 3);
      ctx.lineTo(base.x + 15 + sweep, base.y + 1);
      ctx.stroke();
      ctx.fillStyle = '#d4a348';
      ctx.fillRect(base.x + 11 + sweep, base.y - 2, 8, 5);
    }

    ctx.restore();

    const isFallbackUrgent = opts.labelColor === '#f87171';
    if (
      opts.label &&
      shouldShowEntityLabels(this.currentZoom, isFallbackUrgent) &&
      base.x >= 12 &&
      base.x <= this.lastWidth - 12 &&
      base.y >= 12 &&
      base.y <= this.lastHeight - 12
    ) {
      const labelSize = this.scale < 0.62 ? 10 : 11.5;
      const yOffset = this.scale < 0.62 ? 12 : 15;
      this.pendingOverlays.push({
        kind: 'label',
        id: `lbl_fb_${opts.label}_${Math.round(ix * 10)}_${Math.round(iy * 10)}`,
        x: base.x,
        y: base.y + yOffset,
        text: opts.label,
        color: opts.labelColor ?? '#fff8eb',
        fontSize: labelSize,
        priority: opts.labelColor === '#facc15' || opts.labelColor === '#f87171' ? 56 : 44,
        allowHide: true,
      });
    }
  }

  private drawNpcTag(
    _ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    npcId: NpcId,
    isWarning: boolean,
    time: number
  ) {
    // LOD gating: hide routine NPC chat tags when zoomed far out; always keep warning alerts visible
    if (!shouldShowEntityLabels(this.currentZoom, isWarning)) {
      return;
    }
    // Only queue NPC tag when the NPC is actually visible within the camera viewport
    if (x < 12 || x > this.lastWidth - 12 || y < 12 || y > this.lastHeight - 12) {
      return;
    }

    const compact = this.scale < 0.62;
    const floatY = y - (compact ? 12 : 18) + Math.sin(time * 2.8 + x) * 2;
    this.pendingOverlays.push({
      kind: 'npc_tag',
      id: `npc_tag_${npcId}`,
      npcId,
      x,
      y: floatY,
      isWarning,
      priority: isWarning ? 92 : 70,
    });
  }

  private drawParkedCar(
    ctx: CanvasRenderingContext2D,
    ix: number,
    iy: number,
    carId: CarId,
    color: string,
    accent: string,
    carName: string
  ) {
    const carSpriteKey = getCarSpriteKey(carId);
    const center = this.isoToScreen(ix, iy, 0);
    const drew = carSpriteKey
      ? this.drawSpriteAnchored(ctx, carSpriteKey, center.x, center.y, {
          targetW: this.tileW * 2.25,
          anchorY: 0.78,
          shadowRx: this.tileW * 0.95,
          shadowRy: this.tileH * 0.62,
          shadowAlpha: 0.36,
        })
      : null;

    if (!drew) {
      this.drawIsoBox(ctx, ix - 0.8, iy - 0.4, 1.75, 0.82, 0.44, color, color, '#1f2329');
      this.drawIsoBox(ctx, ix - 0.35, iy - 0.32, 0.95, 0.66, 0.78, color, '#64748b', '#475569');
      for (const wx of [ix - 0.45, ix + 0.55]) {
        const wp = this.isoToScreen(wx, iy + 0.43, 0.12);
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Car prestige label queued through collision resolver (hidden at far zoom LOD)
    if (shouldShowEntityLabels(this.currentZoom, false)) {
      const lp = this.isoToScreen(ix + 0.1, iy + 0.72, 0);
      this.pendingOverlays.push({
        kind: 'label',
        id: `car_lbl_${carId}`,
        x: lp.x,
        y: lp.y + 12,
        text: carName,
        color: '#fde68a',
        fontSize: 10.5,
        priority: 36,
        allowHide: true,
      });
    }
  }

  private drawCeilingFan(ctx: CanvasRenderingContext2D, ix: number, iy: number, time: number) {
    const center = this.isoToScreen(ix, iy, 2.75);
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.scale(1, 0.45);
    ctx.rotate(time * 3.4);
    ctx.fillStyle = 'rgba(180, 128, 52, 0.42)';
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillRect(-4, 4, 8, 34);
    }
    ctx.fillStyle = 'rgba(218, 165, 68, 0.75)';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const progress = p.age / p.maxAge;
      const alpha = p.alpha * (1 - progress);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle =
        p.kind === 'shisha' ? '#e2e8f0' : p.kind === 'sparkle' ? '#fde047' : '#fff7ed';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private enqueueCustomerOverlay(c: CustomerEntity, time: number) {
    const seatZ = TABLE_POSITIONS[c.seatIndex]?.isRooftop ? 2.57 : 0;
    const anchor = this.isoToScreen(c.x, c.y, seatZ + 1.58);
    if (c.status === 'mistake') {
      const bounce = Math.sin(time * 7) * 2.5;
      this.pendingOverlays.push({
        kind: 'customer_overlay',
        id: `cust_ov_${c.id}`,
        customer: c,
        x: anchor.x,
        y: anchor.y - 26 + bounce,
        priority: 100,
      });
      return;
    }

    if (c.status === 'preparing') {
      this.pendingOverlays.push({
        kind: 'customer_overlay',
        id: `cust_ov_${c.id}`,
        customer: c,
        x: anchor.x,
        y: anchor.y - 14,
        priority: 82,
      });
      return;
    }

    if (
      c.bubbleText &&
      (c.status === 'waiting_order' || c.status === 'serving' || c.status === 'leaving_angry')
    ) {
      this.pendingOverlays.push({
        kind: 'customer_overlay',
        id: `cust_ov_${c.id}`,
        customer: c,
        x: anchor.x,
        y: anchor.y - 16,
        priority: c.status === 'leaving_angry' ? 88 : 78,
      });
    }
  }

  private flushResolvedOverlays(
    ctx: CanvasRenderingContext2D,
    viewportW: number,
    viewportH: number,
    _time: number
  ) {
    if (this.pendingOverlays.length === 0) return;

    const compact = this.scale < 0.62;
    const boxInputs: OverlayBoxInput[] = [];
    const measuredDims = new Map<string, { w: number; h: number; labelText?: string }>();

    for (const item of this.pendingOverlays) {
      if (item.kind === 'label') {
        ctx.font = `700 ${item.fontSize}px Cairo, sans-serif`;
        const w = Math.ceil(ctx.measureText(item.text).width) + 10;
        const h = Math.ceil(item.fontSize + 6);
        measuredDims.set(item.id, { w, h });
        boxInputs.push({
          id: item.id,
          x: item.x,
          y: item.y,
          width: w,
          height: h,
          priority: item.priority,
          allowHide: item.allowHide,
          maxShiftY: 32,
        });
      } else if (item.kind === 'npc_tag') {
        const text = item.isWarning ? 'إنذار حي!' : compact ? 'دردشة' : 'اتكلم معاه';
        ctx.font = compact ? '700 10px Cairo, sans-serif' : '700 11px Cairo, sans-serif';
        const w = Math.max(compact ? 48 : 66, Math.ceil(ctx.measureText(text).width) + (compact ? 14 : 20));
        const h = compact ? 20 : 24;
        measuredDims.set(item.id, { w, h, labelText: text });
        boxInputs.push({
          id: item.id,
          x: item.x,
          y: item.y,
          width: w,
          height: h,
          priority: item.priority,
          allowHide: false,
          maxShiftY: 42,
        });
      } else if (item.kind === 'pet_tag') {
        ctx.font = compact ? '700 9.5px Cairo, sans-serif' : '700 10.5px Cairo, sans-serif';
        const w = Math.max(compact ? 64 : 84, Math.ceil(ctx.measureText(item.text).width) + 16);
        const h = compact ? 20 : 22;
        measuredDims.set(item.id, { w, h, labelText: item.text });
        boxInputs.push({
          id: item.id,
          x: item.x,
          y: item.y,
          width: w,
          height: h,
          priority: item.priority,
          allowHide: true,
          maxShiftY: 36,
        });
      } else if (item.kind === 'celebrity_tag') {
        ctx.font = compact ? '800 10.5px Cairo, sans-serif' : '800 12px Cairo, sans-serif';
        const w = Math.max(compact ? 92 : 122, Math.ceil(ctx.measureText(item.text).width) + 22);
        const h = compact ? 24 : 28;
        measuredDims.set(item.id, { w, h, labelText: item.text });
        boxInputs.push({
          id: item.id,
          x: item.x,
          y: item.y,
          width: w,
          height: h,
          priority: item.priority,
          allowHide: false,
          maxShiftY: 48,
        });
      } else {
        const c = item.customer;
        if (c.status === 'mistake') {
          const w = compact ? 154 : 182;
          const h = 44;
          measuredDims.set(item.id, { w, h });
          boxInputs.push({
            id: item.id,
            x: item.x,
            y: item.y,
            width: w,
            height: h,
            priority: item.priority,
            allowHide: false,
            maxShiftY: 64,
          });
        } else if (c.status === 'preparing') {
          ctx.font = '700 11px Cairo, sans-serif';
          const textW = c.bubbleText ? Math.ceil(ctx.measureText(c.bubbleText).width) + 12 : 56;
          const w = Math.max(60, Math.min(130, textW));
          const h = c.bubbleText ? 26 : 12;
          measuredDims.set(item.id, { w, h });
          boxInputs.push({
            id: item.id,
            x: item.x,
            y: item.y,
            width: w,
            height: h,
            priority: item.priority,
            allowHide: true,
            maxShiftY: 44,
          });
        } else {
          ctx.font = compact ? '700 10px Cairo, sans-serif' : '700 11px Cairo, sans-serif';
          const text = c.bubbleText ?? '';
          const w = Math.min(compact ? 136 : 170, Math.max(62, Math.ceil(ctx.measureText(text).width) + 16));
          const h = 23;
          measuredDims.set(item.id, { w, h, labelText: text });
          boxInputs.push({
            id: item.id,
            x: item.x,
            y: item.y,
            width: w,
            height: h,
            priority: item.priority,
            allowHide: c.status !== 'leaving_angry',
            maxShiftY: 48,
          });
        }
      }
    }

    const resolved = resolveOverlayBoxes(boxInputs, viewportW, viewportH, {
      padding: 5,
      safeTop: this.isMobileLayout ? 104 : 96,
      safeBottom: this.isMobileLayout ? 76 : 86,
      safeMarginX: 8,
    });

    // Draw lower-priority items first so urgent bubbles always sit crisp on top
    const drawOrder = [...this.pendingOverlays].sort((a, b) => a.priority - b.priority);

    for (const item of drawOrder) {
      const box = resolved.get(item.id);
      const dims = measuredDims.get(item.id);
      if (!box || !box.visible || !dims) continue;

      const bx = box.resolvedX;
      const by = box.resolvedY;

      if (item.kind === 'label') {
        ctx.save();
        ctx.font = `700 ${item.fontSize}px Cairo, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(18, 10, 6, 0.92)';
        ctx.strokeText(item.text, bx, by);
        ctx.fillStyle = item.color;
        ctx.fillText(item.text, bx, by);
        ctx.restore();
      } else if (item.kind === 'npc_tag') {
        const text = dims.labelText ?? 'دردشة';
        ctx.save();
        ctx.fillStyle = item.isWarning ? '#b91c1c' : 'rgba(28, 18, 12, 0.94)';
        ctx.strokeStyle = item.isWarning ? '#fca5a5' : '#e0aa42';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx - dims.w / 2, by - dims.h / 2, dims.w, dims.h, 7);
        ctx.fill();
        ctx.stroke();

        ctx.font = compact ? '700 10px Cairo, sans-serif' : '700 11px Cairo, sans-serif';
        ctx.fillStyle = '#fff8eb';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, bx, by + 0.5);
        ctx.restore();

        this.hitTargets.push({
          kind: 'npc',
          id: item.npcId,
          x: bx,
          y: by + 12,
          radius: this.isMobileLayout ? 44 : 36,
        });
      } else if (item.kind === 'pet_tag') {
        const text = dims.labelText ?? item.text;
        ctx.save();
        ctx.fillStyle = 'rgba(20, 52, 42, 0.94)';
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bx - dims.w / 2, by - dims.h / 2, dims.w, dims.h, 8);
        ctx.fill();
        ctx.stroke();

        ctx.font = compact ? '700 9.5px Cairo, sans-serif' : '700 10.5px Cairo, sans-serif';
        ctx.fillStyle = '#ecfdf5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, bx, by + 0.5);
        ctx.restore();

        this.hitTargets.push({
          kind: item.pet === 'cat' ? 'pet_cat' : 'pet_birds',
          id: item.pet,
          x: bx,
          y: by + 12,
          radius: this.isMobileLayout ? 44 : 36,
        });
      } else if (item.kind === 'celebrity_tag') {
        const text = dims.labelText ?? item.text;
        ctx.save();
        ctx.fillStyle = 'rgba(54, 28, 7, 0.96)';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx - dims.w / 2, by - dims.h / 2, dims.w, dims.h, 9);
        ctx.fill();
        ctx.stroke();

        ctx.font = compact ? '800 10.5px Cairo, sans-serif' : '800 12px Cairo, sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, bx, by + 0.5);
        ctx.restore();

        this.hitTargets.push({
          kind: 'celebrity',
          id: item.guestId,
          x: bx,
          y: by + 18,
          radius: this.isMobileLayout ? 54 : 46,
        });
      } else {
        const c = item.customer;
        if (c.status === 'mistake') {
          const patienceRatio = Math.max(0, c.mistakeTimer / Math.max(1, c.mistakeMaxTimer));
          const titleLine = c.isAbdelrahman
            ? `عبدالرحمن: ${c.wrongVariant ?? 'غلط'} مش مظبوط!`
            : c.wrongVariant
            ? `${c.name}: طلع ${c.wrongVariant}! دوس نصلحه`
            : 'غلطة في الطلب! دوس نصلحها';

          ctx.save();
          ctx.fillStyle = c.isAbdelrahman ? '#7f1d1d' : '#991b1b';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(bx - dims.w / 2, by - dims.h / 2, dims.w, dims.h, 10);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(bx - 6, by + dims.h / 2);
          ctx.lineTo(bx + 6, by + dims.h / 2);
          ctx.lineTo(bx, by + dims.h / 2 + 8);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#fffbeb';
          ctx.font = compact ? '700 9.5px Cairo, sans-serif' : '700 10.5px Cairo, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(titleLine, bx, by - 7, dims.w - 14);

          const barW = dims.w - 22;
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.fillRect(bx - barW / 2, by + 7, barW, 5);
          ctx.fillStyle = patienceRatio > 0.35 ? '#facc15' : '#f87171';
          ctx.fillRect(bx - barW / 2, by + 7, barW * patienceRatio, 5);
          ctx.restore();

          this.hitTargets.push({
            kind: 'mistake_customer',
            id: c.id,
            x: bx,
            y: by + 12,
            radius: this.isMobileLayout ? 72 : 64,
          });
        } else if (c.status === 'preparing') {
          const bw = 54;
          const bh = 6;
          ctx.save();
          if (c.bubbleText) {
            ctx.font = '700 10.5px Cairo, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(20, 12, 8, 0.9)';
            const displayLabel = c.isAbdelrahman ? `عبدالرحمن · ${c.bubbleText}` : c.bubbleText;
            ctx.strokeText(displayLabel, bx, by - 5, dims.w);
            ctx.fillStyle = c.isAbdelrahman ? '#fde047' : '#fef3c7';
            ctx.fillText(displayLabel, bx, by - 5, dims.w);
          }

          ctx.fillStyle = 'rgba(25, 16, 10, 0.85)';
          ctx.beginPath();
          ctx.roundRect(bx - bw / 2, by + 4, bw, bh, 3);
          ctx.fill();

          ctx.fillStyle = '#eab308';
          ctx.beginPath();
          ctx.roundRect(bx - bw / 2 + 1, by + 5, (bw - 2) * Math.min(1, c.prepProgress), bh - 2, 2);
          ctx.fill();
          ctx.restore();
        } else if (c.bubbleText) {
          ctx.save();
          ctx.fillStyle = c.status === 'leaving_angry' ? 'rgba(153, 27, 27, 0.92)' : 'rgba(28, 19, 13, 0.9)';
          ctx.strokeStyle = c.status === 'leaving_angry' ? '#fca5a5' : 'rgba(212, 155, 56, 0.7)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(bx - dims.w / 2, by - dims.h / 2, dims.w, dims.h, 7);
          ctx.fill();
          ctx.stroke();

          ctx.font = compact ? '700 10px Cairo, sans-serif' : '700 11px Cairo, sans-serif';
          ctx.fillStyle = '#fffbeb';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.bubbleText, bx, by + 0.5, dims.w - 10);
          ctx.restore();
        }
      }
    }
  }

  private drawVisibleWorldGroundChunks(
    ctx: CanvasRenderingContext2D,
    world: DistrictWorld,
    visibleChunks: { cx: number; cy: number; index: number }[],
    isNight: boolean,
    unlockedKey: string,
    unlockedSet: ReadonlySet<string>
  ) {
    this.chunkGroundCache.beginFrame();
    for (const chunk of visibleChunks) {
      const cached = this.chunkGroundCache.getChunkCanvas(
        world,
        chunk.cx,
        chunk.cy,
        isNight,
        unlockedKey,
        unlockedSet
      );
      const topIso = worldToCafeIso(chunk.cx * WORLD_CHUNK_SIZE, chunk.cy * WORLD_CHUNK_SIZE);
      if (!cached) {
        this.drawIsoQuad(
          ctx,
          topIso.ix,
          topIso.iy,
          topIso.ix + WORLD_CHUNK_SIZE,
          topIso.iy + WORLD_CHUNK_SIZE,
          isNight ? '#212233' : world.theme.groundColor
        );
        continue;
      }
      const topScreen = this.isoToScreen(topIso.ix, topIso.iy, 0);
      const scale = this.tileW / cached.baseTileW;
      const drawX = topScreen.x - cached.originX * scale;
      const drawY = topScreen.y - cached.originY * scale;
      ctx.drawImage(cached.canvas, drawX, drawY, cached.width * scale, cached.height * scale);
    }
  }

  private collectVisibleWorldBuildings(
    world: DistrictWorld,
    visibleChunks: { cx: number; cy: number; index: number }[]
  ): WorldBuildingInstance[] {
    const collected: WorldBuildingInstance[] = [];
    for (const chunk of visibleChunks) {
      const list = world.buildingsByChunk[chunk.index];
      if (!list || list.length === 0) continue;
      for (const b of list) {
        collected.push(b);
      }
    }
    collected.sort((a, b) => a.depth - b.depth);
    return collected;
  }

  private buildXRayTargets(
    state: PersistentGameState,
    runtime: SimRuntime,
    buildOverlay?: BuildModeRenderOverlay
  ): XRayTarget[] {
    const targets: XRayTarget[] = [{ ix: 3.5, iy: 3.0, radiusIso: 3.6 }];
    if (state.celebrities?.activeVisit) {
      targets.push({ ix: 5.35, iy: 5.15, radiusIso: 1.8 });
    }
    if (buildOverlay?.active && buildOverlay.selectedItemId) {
      const layout = getActiveBranchLayout(state);
      const item = layout.items.find((it) => it.id === buildOverlay.selectedItemId);
      if (item) {
        targets.push({ ix: item.ix, iy: item.iy, radiusIso: 1.8 });
      }
    }
    for (const c of runtime.customers) {
      if (c.status === 'mistake') {
        targets.push({ ix: c.x, iy: c.y, radiusIso: 1.4 });
      }
    }
    return targets;
  }

  private drawCachedWorldBuilding(
    ctx: CanvasRenderingContext2D,
    building: WorldBuildingInstance,
    unlockedSet: ReadonlySet<string>,
    xRayTargets: readonly XRayTarget[],
    isNight: boolean,
    isFestive: boolean,
    lod: LodLevel
  ) {
    const sprite = this.buildingSprites.getSprite(building, isNight, isFestive, lod);
    if (!sprite) return;

    const scale = this.tileW / sprite.baseTileW;
    const drawW = sprite.width * scale;
    const drawH = sprite.height * scale;
    const topScreen = this.isoToScreen(building.ix, building.iy, 0);
    const drawX = topScreen.x - sprite.originX * scale;
    const drawY = topScreen.y - sprite.originY * scale;

    // Fast screen frustum culling
    if (
      drawX > this.lastWidth + 48 ||
      drawX + drawW < -48 ||
      drawY > this.lastHeight + 48 ||
      drawY + drawH < -48
    ) {
      return;
    }

    const xRayAlpha = computeBuildingXRayAlpha(building, xRayTargets);
    const isLocked = !unlockedSet.has(building.blockId);
    const alpha = isLocked ? Math.min(xRayAlpha, 0.72) : xRayAlpha;

    if (alpha < 0.99) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite.canvas, drawX, drawY, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(sprite.canvas, drawX, drawY, drawW, drawH);
    }
  }

  private drawWorldBlockOverlays(
    ctx: CanvasRenderingContext2D,
    world: DistrictWorld,
    unlockedSet: ReadonlySet<string>,
    isNight: boolean,
    lod: LodLevel,
    showInteractiveTags: boolean
  ) {
    for (const block of world.blocks) {
      const isUnlocked = unlockedSet.has(block.id);
      const centerPt = this.isoToScreen(block.centerIx, block.centerIy, 0.4);
      const onScreen =
        centerPt.x >= -140 &&
        centerPt.x <= this.lastWidth + 140 &&
        centerPt.y >= -100 &&
        centerPt.y <= this.lastHeight + 100;

      if (!isUnlocked) {
        // Light atmospheric fog veil over locked blocks
        const p0 = this.isoToScreen(block.x1 - world.cafeOriginWx, block.y1 - world.cafeOriginWy);
        const p1 = this.isoToScreen(block.x2 - world.cafeOriginWx, block.y1 - world.cafeOriginWy);
        const p2 = this.isoToScreen(block.x2 - world.cafeOriginWx, block.y2 - world.cafeOriginWy);
        const p3 = this.isoToScreen(block.x1 - world.cafeOriginWx, block.y2 - world.cafeOriginWy);

        const minX = Math.min(p0.x, p1.x, p2.x, p3.x);
        const maxX = Math.max(p0.x, p1.x, p2.x, p3.x);
        const minY = Math.min(p0.y, p1.y, p2.y, p3.y);
        const maxY = Math.max(p0.y, p1.y, p2.y, p3.y);
        if (maxX < -40 || minX > this.lastWidth + 40 || maxY < -40 || minY > this.lastHeight + 40) {
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fillStyle = isNight ? 'rgba(18, 24, 42, 0.42)' : 'rgba(228, 214, 192, 0.34)';
        ctx.fill();
        ctx.strokeStyle = isNight ? 'rgba(218, 178, 96, 0.45)' : 'rgba(180, 125, 42, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.restore();

        // Interactive Lock Badge in block center (clickable to open رخصة منطقة modal)
        if (
          showInteractiveTags &&
          centerPt.x >= 28 &&
          centerPt.x <= this.lastWidth - 28 &&
          centerPt.y >= 64 &&
          centerPt.y <= this.lastHeight - 64
        ) {
          const lmSpec = block.landmarkType !== 'none' ? LANDMARK_SPECS[block.landmarkType] : null;
          const title = lmSpec ? `🔒 ${lmSpec.icon} ${block.nameAr}` : `🔒 ${block.nameAr}`;
          const sub = `رخصة ${block.unlockRequirement.licenseCost.toLocaleString('ar-EG')} ج`;
          const showSub = lod !== 'far';

          ctx.save();
          ctx.font = '700 11.5px Cairo, sans-serif';
          const tw = Math.ceil(ctx.measureText(title).width);
          const boxW = Math.max(118, tw + 24);
          const boxH = showSub ? 40 : 26;

          ctx.fillStyle = 'rgba(26, 17, 11, 0.9)';
          ctx.strokeStyle = 'rgba(224, 170, 66, 0.82)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(centerPt.x - boxW * 0.5, centerPt.y - boxH * 0.5, boxW, boxH, 9);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fef3c7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(title, centerPt.x, showSub ? centerPt.y - 7 : centerPt.y + 0.5, boxW - 14);

          if (showSub) {
            ctx.font = '600 10px Cairo, sans-serif';
            ctx.fillStyle = '#facc15';
            ctx.fillText(sub, centerPt.x, centerPt.y + 10, boxW - 14);
          }
          ctx.restore();

          this.hitTargets.push({
            kind: 'locked_block',
            id: block.id,
            x: centerPt.x,
            y: centerPt.y,
            radius: Math.max(46, boxW * 0.45),
          });
        }
      } else if (
        onScreen &&
        block.landmarkType !== 'none' &&
        block.landmarkWx !== null &&
        block.landmarkWy !== null
      ) {
        // Unlocked Landmark pin (subtle warm gold badge)
        const lmIso = worldToCafeIso(block.landmarkWx, block.landmarkWy);
        const lmPt = this.isoToScreen(lmIso.ix, lmIso.iy, 3.4);
        if (
          lmPt.x >= 36 &&
          lmPt.x <= this.lastWidth - 36 &&
          lmPt.y >= 64 &&
          lmPt.y <= this.lastHeight - 64
        ) {
          const spec = LANDMARK_SPECS[block.landmarkType];
          const label = `${spec.icon} ${block.landmarkNameAr ?? spec.titleAr}`;
          ctx.save();
          ctx.font = '700 11px Cairo, sans-serif';
          const tw = Math.ceil(ctx.measureText(label).width);
          const boxW = tw + 18;
          const boxH = 24;
          ctx.fillStyle = 'rgba(30, 44, 34, 0.88)';
          ctx.strokeStyle = 'rgba(134, 239, 172, 0.72)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(lmPt.x - boxW * 0.5, lmPt.y - boxH * 0.5, boxW, boxH, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ecfdf5';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, lmPt.x, lmPt.y + 0.5);
          ctx.restore();
        }
      }
    }
  }
}

