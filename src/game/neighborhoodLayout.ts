import type { SpriteKey } from './sprites';

export type NeighborhoodLayer = 'back' | 'street';

export interface NeighborhoodProp {
  id: string;
  sprite: SpriteKey;
  ix: number;
  iy: number;
  iz?: number;
  /** Target width in isometric tileW units (preferred for buildings/shops/vehicles/benches) */
  widthTiles?: number;
  /** Target height in isometric tileH units (preferred for trees/lamps/cats/people) */
  heightTiles?: number;
  anchorX?: number;
  anchorY?: number;
  shadowRxTiles?: number;
  shadowRyTiles?: number;
  flipX?: boolean;
  /** 'back' draws behind the café back walls; 'street' joins the main depth-sorted drawList */
  layer: NeighborhoodLayer;
  /** Optional warm lantern glow for lamp posts */
  hasLampGlow?: boolean;
  /** Optional depth bias to keep rooftops cleanly atop roof surfaces */
  depthBias?: number;
}

/**
 * Coordinated Egyptian Cairo neighborhood filling the entire playable isometric world
 * around "قهوة المعلم" (ix: 0..7, iy: 0..5) — North Cairo heritage apartments & back alley,
 * rooftop pigeon coop & water tanks, left/right Cairo shops (awning shop, baladi bakery,
 * kiosk, fruit cart), and south Cairo boulevard promenade across the asphalt street.
 */
export const NEIGHBORHOOD_PROPS: readonly NeighborhoodProp[] = [
  // =========================================================================
  // 1. NORTH SKYLINE — Deep Back Cairo Heritage Block (visible above café!)
  // =========================================================================
  {
    id: 'north_far_khedival_w',
    sprite: 'building_khedival',
    ix: -5.4,
    iy: -7.8,
    widthTiles: 3.1,
    anchorY: 0.88,
    shadowRxTiles: 1.35,
    shadowRyTiles: 0.85,
    layer: 'back',
  },
  {
    id: 'north_far_artdeco_1',
    sprite: 'building_artdeco',
    ix: -2.0,
    iy: -8.2,
    widthTiles: 3.15,
    anchorY: 0.88,
    shadowRxTiles: 1.35,
    shadowRyTiles: 0.85,
    layer: 'back',
  },
  {
    id: 'north_far_khedival_c',
    sprite: 'building_khedival',
    ix: 1.4,
    iy: -8.4,
    widthTiles: 3.15,
    anchorY: 0.88,
    shadowRxTiles: 1.35,
    shadowRyTiles: 0.85,
    layer: 'back',
  },
  {
    id: 'north_far_artdeco_2',
    sprite: 'building_artdeco',
    ix: 4.8,
    iy: -8.2,
    widthTiles: 3.15,
    anchorY: 0.88,
    shadowRxTiles: 1.35,
    shadowRyTiles: 0.85,
    layer: 'back',
  },
  {
    id: 'north_far_khedival_e',
    sprite: 'building_khedival',
    ix: 8.2,
    iy: -7.8,
    widthTiles: 3.1,
    anchorY: 0.88,
    shadowRxTiles: 1.35,
    shadowRyTiles: 0.85,
    layer: 'back',
  },

  // Main North Heritage Row directly across the back alley (iy ≈ -4.8)
  {
    id: 'north_bldg_1',
    sprite: 'building_artdeco',
    ix: -6.4,
    iy: -4.4,
    widthTiles: 3.2,
    anchorY: 0.88,
    shadowRxTiles: 1.4,
    shadowRyTiles: 0.9,
    layer: 'back',
  },
  {
    id: 'north_palm_1',
    sprite: 'palm_tree',
    ix: -4.2,
    iy: -4.6,
    heightTiles: 3.6,
    anchorY: 0.92,
    shadowRxTiles: 0.55,
    shadowRyTiles: 0.4,
    layer: 'back',
  },
  {
    id: 'north_bldg_2',
    sprite: 'building_khedival',
    ix: -2.2,
    iy: -4.8,
    widthTiles: 3.25,
    anchorY: 0.88,
    shadowRxTiles: 1.4,
    shadowRyTiles: 0.9,
    layer: 'back',
  },
  {
    id: 'north_ficus_1',
    sprite: 'tree_ficus',
    ix: 0.0,
    iy: -4.6,
    heightTiles: 3.2,
    anchorY: 0.92,
    shadowRxTiles: 0.6,
    shadowRyTiles: 0.42,
    layer: 'back',
  },
  {
    id: 'north_bldg_3',
    sprite: 'building_artdeco',
    ix: 2.2,
    iy: -4.9,
    widthTiles: 3.3,
    anchorY: 0.88,
    shadowRxTiles: 1.4,
    shadowRyTiles: 0.9,
    layer: 'back',
  },
  {
    id: 'north_balcony_neighbor',
    sprite: 'char_neighbor_woman_balcony',
    ix: 2.35,
    iy: -4.15,
    iz: 2.3,
    heightTiles: 1.65,
    anchorY: 0.86,
    layer: 'back',
    depthBias: 1.2,
  },
  {
    id: 'north_palm_2',
    sprite: 'palm_tree',
    ix: 4.5,
    iy: -4.6,
    heightTiles: 3.6,
    anchorY: 0.92,
    shadowRxTiles: 0.55,
    shadowRyTiles: 0.4,
    layer: 'back',
  },
  {
    id: 'north_bldg_4',
    sprite: 'building_khedival',
    ix: 6.7,
    iy: -4.8,
    widthTiles: 3.25,
    anchorY: 0.88,
    shadowRxTiles: 1.4,
    shadowRyTiles: 0.9,
    layer: 'back',
  },
  {
    id: 'north_ficus_2',
    sprite: 'tree_ficus',
    ix: 9.0,
    iy: -4.5,
    heightTiles: 3.2,
    anchorY: 0.92,
    shadowRxTiles: 0.6,
    shadowRyTiles: 0.42,
    layer: 'back',
  },
  {
    id: 'north_bldg_5',
    sprite: 'building_artdeco',
    ix: 11.2,
    iy: -4.3,
    widthTiles: 3.2,
    anchorY: 0.88,
    shadowRxTiles: 1.4,
    shadowRyTiles: 0.9,
    layer: 'back',
  },

  // Cozy Cairo Back Alley Details (between north apartments and the café back roof)
  {
    id: 'alley_lamp_1',
    sprite: 'lamp_post_pair',
    ix: -3.2,
    iy: -2.8,
    heightTiles: 2.8,
    anchorY: 0.93,
    shadowRxTiles: 0.55,
    shadowRyTiles: 0.35,
    layer: 'back',
    hasLampGlow: true,
  },
  {
    id: 'alley_kiosk',
    sprite: 'kiosk',
    ix: -0.9,
    iy: -3.1,
    widthTiles: 1.65,
    anchorY: 0.88,
    shadowRxTiles: 0.72,
    shadowRyTiles: 0.48,
    layer: 'back',
  },
  {
    id: 'alley_bench_1',
    sprite: 'bench_street',
    ix: 1.0,
    iy: -3.0,
    widthTiles: 1.25,
    anchorY: 0.86,
    shadowRxTiles: 0.55,
    shadowRyTiles: 0.35,
    layer: 'back',
  },
  {
    id: 'alley_lamp_2',
    sprite: 'lamp_post_pair',
    ix: 3.4,
    iy: -2.9,
    heightTiles: 2.8,
    anchorY: 0.93,
    shadowRxTiles: 0.55,
    shadowRyTiles: 0.35,
    layer: 'back',
    hasLampGlow: true,
  },
  {
    id: 'alley_fruit_cart',
    sprite: 'fruit_cart',
    ix: 5.5,
    iy: -3.0,
    widthTiles: 1.5,
    anchorY: 0.88,
    shadowRxTiles: 0.65,
    shadowRyTiles: 0.42,
    layer: 'back',
  },
  {
    id: 'alley_lamp_3',
    sprite: 'lamp_post_pair',
    ix: 8.1,
    iy: -2.7,
    heightTiles: 2.8,
    anchorY: 0.93,
    shadowRxTiles: 0.55,
    shadowRyTiles: 0.35,
    layer: 'back',
    hasLampGlow: true,
  },

  // =========================================================================
  // 2. CAFÉ ROOFTOP TERRACE (directly behind café back wall, iz = 2.62)
  // =========================================================================
  {
    id: 'cafe_rooftop_pigeons',
    sprite: 'rooftop_pigeons',
    ix: 1.7,
    iy: -1.35,
    iz: 2.55,
    widthTiles: 1.85,
    anchorY: 0.82,
    layer: 'back',
    depthBias: 4,
  },
  {
    id: 'cafe_rooftop_tanks',
    sprite: 'rooftop_tanks',
    ix: 5.15,
    iy: -1.35,
    iz: 2.55,
    widthTiles: 1.85,
    anchorY: 0.82,
    layer: 'back',
    depthBias: 4,
  },

  // =========================================================================
  // 3. LEFT FLANKING CAIRO STREET SHOPS & APARTMENTS (ix < 0)
  // =========================================================================
  {
    id: 'west_bldg_khedival',
    sprite: 'building_khedival',
    ix: -5.5,
    iy: 0.9,
    widthTiles: 3.3,
    anchorY: 0.88,
    shadowRxTiles: 1.45,
    shadowRyTiles: 0.92,
    layer: 'back',
  },
  {
    id: 'west_shop_awning',
    sprite: 'shop_awning',
    ix: -2.2,
    iy: 3.4,
    widthTiles: 2.55,
    anchorY: 0.86,
    shadowRxTiles: 1.15,
    shadowRyTiles: 0.72,
    layer: 'back',
  },
  {
    id: 'west_shop_baker',
    sprite: 'shop_baker',
    ix: -8.3,
    iy: 3.5,
    widthTiles: 2.55,
    anchorY: 0.86,
    shadowRxTiles: 1.15,
    shadowRyTiles: 0.72,
    layer: 'back',
  },
  {
    id: 'west_fruit_cart',
    sprite: 'fruit_cart',
    ix: -1.1,
    iy: 5.85,
    widthTiles: 1.55,
    anchorY: 0.88,
    shadowRxTiles: 0.65,
    shadowRyTiles: 0.42,
    layer: 'street',
  },
  {
    id: 'west_cat',
    sprite: 'cat_street',
    ix: -3.55,
    iy: 6.15,
    heightTiles: 1.15,
    anchorY: 0.92,
    shadowRxTiles: 0.25,
    shadowRyTiles: 0.16,
    layer: 'street',
  },
  {
    id: 'west_ficus',
    sprite: 'tree_ficus',
    ix: -4.6,
    iy: 5.85,
    heightTiles: 3.25,
    anchorY: 0.92,
    shadowRxTiles: 0.62,
    shadowRyTiles: 0.42,
    layer: 'street',
  },
  {
    id: 'west_bench',
    sprite: 'bench_street',
    ix: -6.2,
    iy: 6.15,
    widthTiles: 1.3,
    anchorY: 0.86,
    shadowRxTiles: 0.58,
    shadowRyTiles: 0.36,
    layer: 'street',
  },
  {
    id: 'west_palm',
    sprite: 'palm_tree',
    ix: -7.9,
    iy: 6.0,
    heightTiles: 3.7,
    anchorY: 0.92,
    shadowRxTiles: 0.58,
    shadowRyTiles: 0.4,
    layer: 'street',
  },

  // =========================================================================
  // 4. RIGHT FLANKING CAIRO STREET SHOPS & APARTMENTS (ix > 7)
  // =========================================================================
  {
    id: 'east_bldg_artdeco',
    sprite: 'building_artdeco',
    ix: 11.3,
    iy: 0.35,
    widthTiles: 3.3,
    anchorY: 0.88,
    shadowRxTiles: 1.45,
    shadowRyTiles: 0.92,
    layer: 'back',
  },
  {
    id: 'east_shop_baker',
    sprite: 'shop_baker',
    ix: 10.05,
    iy: 3.25,
    widthTiles: 2.45,
    anchorY: 0.86,
    shadowRxTiles: 1.12,
    shadowRyTiles: 0.7,
    layer: 'street',
  },
  {
    id: 'east_kiosk',
    sprite: 'kiosk',
    ix: 12.75,
    iy: 4.35,
    widthTiles: 1.85,
    anchorY: 0.88,
    shadowRxTiles: 0.82,
    shadowRyTiles: 0.54,
    layer: 'street',
  },
  {
    id: 'east_shop_awning',
    sprite: 'shop_awning',
    ix: 15.65,
    iy: 3.35,
    widthTiles: 2.5,
    anchorY: 0.86,
    shadowRxTiles: 1.15,
    shadowRyTiles: 0.72,
    layer: 'street',
  },
  {
    id: 'east_cat',
    sprite: 'cat_street',
    ix: 8.55,
    iy: 5.95,
    heightTiles: 1.15,
    anchorY: 0.92,
    shadowRxTiles: 0.25,
    shadowRyTiles: 0.16,
    layer: 'street',
  },
  {
    id: 'east_bench',
    sprite: 'bench_street',
    ix: 11.1,
    iy: 6.1,
    widthTiles: 1.3,
    anchorY: 0.86,
    shadowRxTiles: 0.58,
    shadowRyTiles: 0.36,
    layer: 'street',
  },
  {
    id: 'east_ficus',
    sprite: 'tree_ficus',
    ix: 14.0,
    iy: 5.95,
    heightTiles: 3.25,
    anchorY: 0.92,
    shadowRxTiles: 0.62,
    shadowRyTiles: 0.42,
    layer: 'street',
  },
  {
    id: 'east_palm',
    sprite: 'palm_tree',
    ix: 16.8,
    iy: 5.95,
    heightTiles: 3.7,
    anchorY: 0.92,
    shadowRxTiles: 0.58,
    shadowRyTiles: 0.4,
    layer: 'street',
  },

  // =========================================================================
  // 5. SOUTH PROMENADE ACROSS THE STREET (iy = 12.6..16.5 — fills bottom!)
  // =========================================================================
  {
    id: 'south_palm_1',
    sprite: 'palm_tree',
    ix: -3.2,
    iy: 12.65,
    heightTiles: 3.7,
    anchorY: 0.92,
    shadowRxTiles: 0.58,
    shadowRyTiles: 0.4,
    layer: 'street',
  },
  {
    id: 'south_lamp_1',
    sprite: 'lamp_post_pair',
    ix: 0.2,
    iy: 12.6,
    heightTiles: 2.9,
    anchorY: 0.93,
    shadowRxTiles: 0.55,
    shadowRyTiles: 0.36,
    layer: 'street',
    hasLampGlow: true,
  },
  {
    id: 'south_ficus_1',
    sprite: 'tree_ficus',
    ix: 3.2,
    iy: 12.65,
    heightTiles: 3.3,
    anchorY: 0.92,
    shadowRxTiles: 0.65,
    shadowRyTiles: 0.44,
    layer: 'street',
  },
  {
    id: 'south_bench_1',
    sprite: 'bench_street',
    ix: 5.8,
    iy: 12.9,
    widthTiles: 1.32,
    anchorY: 0.86,
    shadowRxTiles: 0.58,
    shadowRyTiles: 0.36,
    layer: 'street',
  },
  {
    id: 'south_fruit_cart',
    sprite: 'fruit_cart',
    ix: 7.7,
    iy: 13.45,
    widthTiles: 1.55,
    anchorY: 0.88,
    shadowRxTiles: 0.65,
    shadowRyTiles: 0.42,
    layer: 'street',
  },
  {
    id: 'south_palm_2',
    sprite: 'palm_tree',
    ix: 10.1,
    iy: 12.75,
    heightTiles: 3.7,
    anchorY: 0.92,
    shadowRxTiles: 0.58,
    shadowRyTiles: 0.4,
    layer: 'street',
  },
  {
    id: 'south_cat',
    sprite: 'cat_street',
    ix: 11.6,
    iy: 13.15,
    heightTiles: 1.15,
    anchorY: 0.92,
    shadowRxTiles: 0.24,
    shadowRyTiles: 0.16,
    layer: 'street',
  },
  {
    id: 'south_bench_2',
    sprite: 'bench_street',
    ix: 12.9,
    iy: 12.95,
    widthTiles: 1.32,
    anchorY: 0.86,
    shadowRxTiles: 0.58,
    shadowRyTiles: 0.36,
    layer: 'street',
  },
  {
    id: 'south_lamp_2',
    sprite: 'lamp_post_pair',
    ix: 15.1,
    iy: 12.6,
    heightTiles: 2.9,
    anchorY: 0.93,
    shadowRxTiles: 0.55,
    shadowRyTiles: 0.36,
    layer: 'street',
    hasLampGlow: true,
  },
  {
    id: 'south_kiosk',
    sprite: 'kiosk',
    ix: 13.8,
    iy: 14.6,
    widthTiles: 1.9,
    anchorY: 0.88,
    shadowRxTiles: 0.82,
    shadowRyTiles: 0.54,
    layer: 'street',
  },
  {
    id: 'south_ficus_2',
    sprite: 'tree_ficus',
    ix: 17.6,
    iy: 12.65,
    heightTiles: 3.3,
    anchorY: 0.92,
    shadowRxTiles: 0.65,
    shadowRyTiles: 0.44,
    layer: 'street',
  },
  {
    id: 'south_shop_awning',
    sprite: 'shop_awning',
    ix: 9.6,
    iy: 15.5,
    widthTiles: 2.55,
    anchorY: 0.86,
    shadowRxTiles: 1.15,
    shadowRyTiles: 0.72,
    layer: 'street',
  },
  {
    id: 'south_shop_baker',
    sprite: 'shop_baker',
    ix: 16.2,
    iy: 15.5,
    widthTiles: 2.55,
    anchorY: 0.86,
    shadowRxTiles: 1.15,
    shadowRyTiles: 0.72,
    layer: 'street',
  },
];

export interface AmbientVehicle {
  id: string;
  sprite: SpriteKey;
  ix: number;
  iy: number;
  widthTiles: number;
  bob: number;
}

export interface AmbientPedestrian {
  id: string;
  sprite: SpriteKey;
  ix: number;
  iy: number;
  heightTiles: number;
  walkCycle: number;
  flipX: boolean;
  layer: NeighborhoodLayer;
}

const ROAD_MIN_X = -13;
const ROAD_SPAN = 35;

/**
 * Computes smoothly moving Egyptian boulevard traffic (microbus, tuk-tuk, classic cars)
 * on the far lane (iy = 10.2) — always clear of the player's parked car at (1.8, 8.3).
 */
export function computeAmbientTraffic(elapsedSec: number): AmbientVehicle[] {
  const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const vehicles: { id: string; sprite: SpriteKey; offset: number; speed: number; widthTiles: number; laneY: number }[] = [
    { id: 'traffic_microbus', sprite: 'microbus', offset: 8.5, speed: 1.05, widthTiles: 2.35, laneY: 10.15 },
    { id: 'traffic_tuktuk', sprite: 'motorbike_tuktuk', offset: 20.5, speed: 1.25, widthTiles: 1.55, laneY: 10.35 },
    { id: 'traffic_fiat', sprite: 'car_fiat128', offset: 31.0, speed: 1.1, widthTiles: 2.05, laneY: 10.2 },
  ];

  return vehicles.map((v, idx) => {
    const raw = (v.offset + t * v.speed) % ROAD_SPAN;
    return {
      id: v.id,
      sprite: v.sprite,
      ix: ROAD_MIN_X + raw,
      iy: v.laneY,
      widthTiles: v.widthTiles,
      bob: Math.abs(Math.sin(t * 9 + idx * 2.1)) * 1.1,
    };
  });
}

/**
 * Computes strolling Cairo neighborhood pedestrians along the opposite promenade & back alley.
 */
export function computeAmbientPedestrians(elapsedSec: number): AmbientPedestrian[] {
  const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const specs: {
    id: string;
    sprite: SpriteKey;
    minX: number;
    maxX: number;
    iy: number;
    speed: number;
    phase: number;
    heightTiles: number;
    layer: NeighborhoodLayer;
  }[] = [
    {
      id: 'ped_man_south',
      sprite: 'person_walker_man',
      minX: 2.0,
      maxX: 16.0,
      iy: 13.15,
      speed: 0.65,
      phase: 0.25,
      heightTiles: 1.85,
      layer: 'street',
    },
    {
      id: 'ped_woman_south',
      sprite: 'person_woman',
      minX: 4.5,
      maxX: 17.5,
      iy: 13.45,
      speed: 0.58,
      phase: 0.72,
      heightTiles: 1.82,
      layer: 'street',
    },
    {
      id: 'ped_kid_south',
      sprite: 'person_kid',
      minX: -2.0,
      maxX: 11.5,
      iy: 13.25,
      speed: 0.82,
      phase: 0.52,
      heightTiles: 1.62,
      layer: 'street',
    },
    {
      id: 'ped_man_alley',
      sprite: 'person_walker_man',
      minX: -3.5,
      maxX: 9.0,
      iy: -2.35,
      speed: 0.52,
      phase: 0.4,
      heightTiles: 1.72,
      layer: 'back',
    },
    {
      id: 'ped_woman_alley',
      sprite: 'person_woman',
      minX: -1.5,
      maxX: 10.5,
      iy: -2.15,
      speed: 0.48,
      phase: 0.85,
      heightTiles: 1.7,
      layer: 'back',
    },
    {
      id: 'ped_doctor_south',
      sprite: 'char_doctor_neighborhood',
      minX: -1.0,
      maxX: 14.5,
      iy: 13.55,
      speed: 0.54,
      phase: 0.14,
      heightTiles: 1.88,
      layer: 'street',
    },
    {
      id: 'ped_sheikh_south',
      sprite: 'char_sheikh_hay',
      minX: 1.5,
      maxX: 15.5,
      iy: 12.95,
      speed: 0.42,
      phase: 0.62,
      heightTiles: 1.9,
      layer: 'street',
    },
    {
      id: 'ped_neighbor_woman_south',
      sprite: 'char_neighbor_woman',
      minX: 3.0,
      maxX: 16.5,
      iy: 13.7,
      speed: 0.5,
      phase: 0.37,
      heightTiles: 1.84,
      layer: 'street',
    },
    {
      id: 'ped_taxi_driver_alley',
      sprite: 'char_taxi_driver',
      minX: -4.5,
      maxX: 8.5,
      iy: -2.55,
      speed: 0.58,
      phase: 0.18,
      heightTiles: 1.78,
      layer: 'back',
    },
    {
      id: 'ped_kiosk_owner_east',
      sprite: 'char_kiosk_owner',
      minX: 8.5,
      maxX: 15.5,
      iy: 5.55,
      speed: 0.44,
      phase: 0.55,
      heightTiles: 1.84,
      layer: 'street',
    },
    {
      id: 'ped_haj_abdelhamid_walk',
      sprite: 'char_haj_abdelhamid',
      minX: -6.5,
      maxX: -0.2,
      iy: 6.35,
      speed: 0.34,
      phase: 0.3,
      heightTiles: 1.86,
      layer: 'street',
    },
    {
      id: 'ped_moallem_hassan_south',
      sprite: 'char_moallem_hassan',
      minX: -4.0,
      maxX: 9.5,
      iy: 13.85,
      speed: 0.46,
      phase: 0.81,
      heightTiles: 1.88,
      layer: 'street',
    },
    {
      id: 'ped_rival_owner_alley',
      sprite: 'char_rival_owner',
      minX: 0.5,
      maxX: 12.5,
      iy: -2.4,
      speed: 0.62,
      phase: 0.44,
      heightTiles: 1.8,
      layer: 'back',
    },
  ];

  return specs.map((s) => {
    const span = s.maxX - s.minX;
    const cycle = ((t * s.speed) / span + s.phase) % 2;
    const goingForward = cycle < 1;
    const progress = goingForward ? cycle : 2 - cycle;
    const ix = s.minX + progress * span;
    return {
      id: s.id,
      sprite: s.sprite,
      ix,
      iy: s.iy,
      heightTiles: s.heightTiles,
      walkCycle: t * 6.5 + s.phase * 10,
      flipX: !goingForward,
      layer: s.layer,
    };
  });
}
