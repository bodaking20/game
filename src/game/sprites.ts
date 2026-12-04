import { resolveAssetUrl } from './assetUrl';
import type {
  AntiqueRarity,
  CarId,
  CustomerEntity,
  DialogueCharacterId,
  MenuItemId,
  NpcId,
  StaffRole,
} from './types';

export type SpriteKey =
  | 'bench_street'
  | 'building_artdeco'
  | 'building_khedival'
  | 'car_fiat128'
  | 'car_sports'
  | 'car_suv'
  | 'car_verna'
  | 'cat_street'
  | 'celeb_action_star'
  | 'celeb_blue_keeper'
  | 'celeb_coach'
  | 'celeb_comedian'
  | 'celeb_drama_actress'
  | 'celeb_famous_director'
  | 'celeb_famous_referee'
  | 'celeb_fast_winger'
  | 'celeb_film_star'
  | 'celeb_local_politician'
  | 'celeb_mahraganat'
  | 'celeb_music_producer'
  | 'celeb_oud_master'
  | 'celeb_red_striker'
  | 'celeb_tarab_singer'
  | 'celeb_trending_actress'
  | 'celeb_tv_analyst'
  | 'celeb_tv_chef'
  | 'celeb_tycoon_mogul'
  | 'celeb_ultras_fan'
  | 'celeb_weightlifter'
  | 'celeb_white_striker'
  | 'celeb_youtuber'
  | 'char_asta_mohsen'
  | 'char_barista'
  | 'char_doctor_neighborhood'
  | 'char_floor_keeper'
  | 'char_fruit_seller_fakahani'
  | 'char_grocer_baqqal'
  | 'char_haj_abdelhamid'
  | 'char_inspector'
  | 'char_kiosk_owner'
  | 'char_lawyer'
  | 'char_microbus_driver'
  | 'char_moallem'
  | 'char_moallem_hassan'
  | 'char_neighbor_woman'
  | 'char_neighbor_woman_balcony'
  | 'char_rival_owner'
  | 'char_sabi'
  | 'char_sheikh_hay'
  | 'char_shisha_master'
  | 'char_taxi_driver'
  | 'customer_student'
  | 'customer_hajj'
  | 'customer_employee'
  | 'customer_tourist'
  | 'floor_mosaic_tile'
  | 'fruit_cart'
  | 'icon_cat_acting'
  | 'icon_cat_football'
  | 'icon_cat_other'
  | 'icon_cat_singing'
  | 'icon_coffee'
  | 'icon_karkade'
  | 'icon_lemon'
  | 'icon_rarity_common'
  | 'icon_rarity_epic'
  | 'icon_rarity_legendary'
  | 'icon_rarity_rare'
  | 'icon_sahlab'
  | 'icon_shisha'
  | 'icon_tea'
  | 'kiosk'
  | 'lamp_post_pair'
  | 'lantern_hanging'
  | 'microbus'
  | 'moallem_desk'
  | 'motorbike_tuktuk'
  | 'nasba_counter'
  | 'palm_tree'
  | 'person_kid'
  | 'person_walker_man'
  | 'person_woman'
  | 'potted_mint'
  | 'prop_camera_flash'
  | 'prop_red_carpet'
  | 'rooftop_pigeons'
  | 'rooftop_tanks'
  | 'season_guest_commentator'
  | 'season_guest_hakawati'
  | 'season_guest_winter_poet'
  | 'shisha_corner'
  | 'shop_awning'
  | 'shop_baker'
  | 'street_lamp'
  | 'table_baladi'
  | 'table_luxury'
  | 'tree_ficus';

const RAW_SPRITE_URLS: Record<SpriteKey, string> = {
  bench_street: '/assets/sprites/bench_street.png',
  building_artdeco: '/assets/sprites/building_artdeco.png',
  building_khedival: '/assets/sprites/building_khedival.png',
  car_fiat128: '/assets/sprites/car_fiat128.png',
  car_sports: '/assets/sprites/car_sports.png',
  car_suv: '/assets/sprites/car_suv.png',
  car_verna: '/assets/sprites/car_verna.png',
  cat_street: '/assets/sprites/cat_street.png',
  celeb_action_star: '/assets/sprites/celeb_action_star.png',
  celeb_blue_keeper: '/assets/sprites/celeb_blue_keeper.png',
  celeb_coach: '/assets/sprites/celeb_coach.png',
  celeb_comedian: '/assets/sprites/celeb_comedian.png',
  celeb_drama_actress: '/assets/sprites/celeb_drama_actress.png',
  celeb_famous_director: '/assets/sprites/celeb_famous_director.png',
  celeb_famous_referee: '/assets/sprites/celeb_famous_referee.png',
  celeb_fast_winger: '/assets/sprites/celeb_fast_winger.png',
  celeb_film_star: '/assets/sprites/celeb_film_star.png',
  celeb_local_politician: '/assets/sprites/celeb_local_politician.png',
  celeb_mahraganat: '/assets/sprites/celeb_mahraganat.png',
  celeb_music_producer: '/assets/sprites/celeb_music_producer.png',
  celeb_oud_master: '/assets/sprites/celeb_oud_master.png',
  celeb_red_striker: '/assets/sprites/celeb_red_striker.png',
  celeb_tarab_singer: '/assets/sprites/celeb_tarab_singer.png',
  celeb_trending_actress: '/assets/sprites/celeb_trending_actress.png',
  celeb_tv_analyst: '/assets/sprites/celeb_tv_analyst.png',
  celeb_tv_chef: '/assets/sprites/celeb_tv_chef.png',
  celeb_tycoon_mogul: '/assets/sprites/celeb_tycoon_mogul.png',
  celeb_ultras_fan: '/assets/sprites/celeb_ultras_fan.png',
  celeb_weightlifter: '/assets/sprites/celeb_weightlifter.png',
  celeb_white_striker: '/assets/sprites/celeb_white_striker.png',
  celeb_youtuber: '/assets/sprites/celeb_youtuber.png',
  char_asta_mohsen: '/assets/sprites/char_asta_mohsen.png',
  char_barista: '/assets/sprites/char_barista.png',
  char_doctor_neighborhood: '/assets/sprites/char_doctor_neighborhood.png',
  char_floor_keeper: '/assets/sprites/char_floor_keeper.png',
  char_fruit_seller_fakahani: '/assets/sprites/char_fruit_seller_fakahani.png',
  char_grocer_baqqal: '/assets/sprites/char_grocer_baqqal.png',
  char_haj_abdelhamid: '/assets/sprites/char_haj_abdelhamid.png',
  char_inspector: '/assets/sprites/char_inspector.png',
  char_kiosk_owner: '/assets/sprites/char_kiosk_owner.png',
  char_lawyer: '/assets/sprites/char_lawyer.png',
  char_microbus_driver: '/assets/sprites/char_microbus_driver.png',
  char_moallem: '/assets/sprites/char_moallem.png',
  char_moallem_hassan: '/assets/sprites/char_moallem_hassan.png',
  char_neighbor_woman: '/assets/sprites/char_neighbor_woman.png',
  char_neighbor_woman_balcony: '/assets/sprites/char_neighbor_woman_balcony.png',
  char_rival_owner: '/assets/sprites/char_rival_owner.png',
  char_sabi: '/assets/sprites/char_sabi.png',
  char_sheikh_hay: '/assets/sprites/char_sheikh_hay.png',
  char_shisha_master: '/assets/sprites/char_shisha_master.png',
  char_taxi_driver: '/assets/sprites/char_taxi_driver.png',
  customer_student: '/assets/sprites/customer_student.png',
  customer_hajj: '/assets/sprites/customer_hajj.png',
  customer_employee: '/assets/sprites/customer_employee.png',
  customer_tourist: '/assets/sprites/customer_tourist.png',
  floor_mosaic_tile: '/assets/sprites/floor_mosaic_tile.png',
  fruit_cart: '/assets/sprites/fruit_cart.png',
  icon_cat_acting: '/assets/sprites/icon_cat_acting.png',
  icon_cat_football: '/assets/sprites/icon_cat_football.png',
  icon_cat_other: '/assets/sprites/icon_cat_other.png',
  icon_cat_singing: '/assets/sprites/icon_cat_singing.png',
  icon_coffee: '/assets/sprites/icon_coffee.png',
  icon_karkade: '/assets/sprites/icon_karkade.png',
  icon_lemon: '/assets/sprites/icon_lemon.png',
  icon_rarity_common: '/assets/sprites/icon_rarity_common.png',
  icon_rarity_epic: '/assets/sprites/icon_rarity_epic.png',
  icon_rarity_legendary: '/assets/sprites/icon_rarity_legendary.png',
  icon_rarity_rare: '/assets/sprites/icon_rarity_rare.png',
  icon_sahlab: '/assets/sprites/icon_sahlab.png',
  icon_shisha: '/assets/sprites/icon_shisha.png',
  icon_tea: '/assets/sprites/icon_tea.png',
  kiosk: '/assets/sprites/kiosk.png',
  lamp_post_pair: '/assets/sprites/lamp_post_pair.png',
  lantern_hanging: '/assets/sprites/lantern_hanging.png',
  microbus: '/assets/sprites/microbus.png',
  moallem_desk: '/assets/sprites/moallem_desk.png',
  motorbike_tuktuk: '/assets/sprites/motorbike_tuktuk.png',
  nasba_counter: '/assets/sprites/nasba_counter.png',
  palm_tree: '/assets/sprites/palm_tree.png',
  person_kid: '/assets/sprites/person_kid.png',
  person_walker_man: '/assets/sprites/person_walker_man.png',
  person_woman: '/assets/sprites/person_woman.png',
  potted_mint: '/assets/sprites/potted_mint.png',
  prop_camera_flash: '/assets/sprites/prop_camera_flash.png',
  prop_red_carpet: '/assets/sprites/prop_red_carpet.png',
  rooftop_pigeons: '/assets/sprites/rooftop_pigeons.png',
  rooftop_tanks: '/assets/sprites/rooftop_tanks.png',
  season_guest_commentator: '/assets/sprites/season_guest_commentator.png',
  season_guest_hakawati: '/assets/sprites/season_guest_hakawati.png',
  season_guest_winter_poet: '/assets/sprites/season_guest_winter_poet.png',
  shisha_corner: '/assets/sprites/shisha_corner.png',
  shop_awning: '/assets/sprites/shop_awning.png',
  shop_baker: '/assets/sprites/shop_baker.png',
  street_lamp: '/assets/sprites/street_lamp.png',
  table_baladi: '/assets/sprites/table_baladi.png',
  table_luxury: '/assets/sprites/table_luxury.png',
  tree_ficus: '/assets/sprites/tree_ficus.png',
};

export const SPRITE_URLS: Record<SpriteKey, string> = Object.fromEntries(
  Object.entries(RAW_SPRITE_URLS).map(([key, url]) => [key, resolveAssetUrl(url)])
) as Record<SpriteKey, string>;

export function getMenuSpriteKey(itemId: MenuItemId, variant?: string): SpriteKey {
  switch (itemId) {
    case 'tea':
      return 'icon_tea';
    case 'coffee':
      return 'icon_coffee';
    case 'sahlab':
      return 'icon_sahlab';
    case 'cold_drinks':
      return variant && variant.includes('ليمون') ? 'icon_lemon' : 'icon_karkade';
    case 'shisha_regular':
    case 'shisha_fruit':
    case 'shisha_vip':
      return 'icon_shisha';
  }
}

export function getMenuSpriteUrl(itemId: MenuItemId, variant?: string): string {
  return SPRITE_URLS[getMenuSpriteKey(itemId, variant)];
}

export function getCarSpriteKey(carId: CarId): SpriteKey | null {
  switch (carId) {
    case 'none':
      return null;
    case 'fiat_128':
      return 'car_fiat128';
    case 'peugeot_504':
    case 'shahine':
      return 'car_verna';
    case 'mercedes_shabah':
      return 'car_sports';
    case 'range_rover':
      return 'car_suv';
  }
}

export function getCarSpriteUrl(carId: CarId): string | null {
  const key = getCarSpriteKey(carId);
  return key ? SPRITE_URLS[key] : null;
}

export function getStaffSpriteKey(role: StaffRole): SpriteKey {
  switch (role) {
    case 'barista':
      return 'char_barista';
    case 'sabi':
      return 'char_sabi';
    case 'floor_keeper':
      return 'char_floor_keeper';
    case 'shisha_master':
      return 'char_shisha_master';
  }
}

export function getStaffSpriteUrl(role: StaffRole): string {
  return SPRITE_URLS[getStaffSpriteKey(role)];
}

export function getCustomerSpriteKey(archetype: CustomerEntity['archetype']): SpriteKey {
  switch (archetype) {
    case 'student':
      return 'customer_student';
    case 'hajj':
      return 'customer_hajj';
    case 'shab':
      return 'customer_tourist';
    case 'effendi':
    case 'ustaz':
    default:
      return 'customer_employee';
  }
}

export function getWalkingCustomerSpriteKey(
  archetype: CustomerEntity['archetype'],
  customerType?: CustomerEntity['customerType']
): SpriteKey {
  if (customerType === 'microbus_driver') return 'char_microbus_driver';
  if (customerType === 'vip') return 'char_lawyer';
  if (customerType === 'elder') return 'char_haj_abdelhamid';
  if (customerType === 'girl') return 'char_neighbor_woman';
  switch (archetype) {
    case 'student':
      return 'person_kid';
    case 'shab':
      return 'person_woman';
    case 'hajj':
    case 'effendi':
    case 'ustaz':
    default:
      return 'person_walker_man';
  }
}

export function getNpcSpriteKey(npcId: NpcId): SpriteKey {
  switch (npcId) {
    case 'inspector':
      return 'char_inspector';
    case 'grocer':
      return 'char_grocer_baqqal';
    case 'fruiterer':
      return 'char_fruit_seller_fakahani';
    case 'neighbor':
      return 'char_asta_mohsen';
  }
}

export function getDialogueCharacterSpriteKey(id: DialogueCharacterId): SpriteKey {
  switch (id) {
    case 'hajj':
      return 'char_haj_abdelhamid';
    case 'moallem':
      return 'char_moallem';
    case 'sabi':
      return 'char_sabi';
    case 'inspector':
      return 'char_inspector';
    case 'grocer':
      return 'char_grocer_baqqal';
    case 'fruiterer':
      return 'char_fruit_seller_fakahani';
    case 'neighbor':
      return 'char_asta_mohsen';
    case 'kiosk':
      return 'char_kiosk_owner';
    case 'hassan':
      return 'char_moallem_hassan';
    case 'sheikh':
      return 'char_sheikh_hay';
  }
}

export function getDialogueCharacterSpriteUrl(id: DialogueCharacterId): string {
  return SPRITE_URLS[getDialogueCharacterSpriteKey(id)];
}

export function getCelebrityCategoryIconUrl(
  category: 'football' | 'actors' | 'singers' | 'others'
): string {
  switch (category) {
    case 'football':
      return SPRITE_URLS.icon_cat_football;
    case 'actors':
      return SPRITE_URLS.icon_cat_acting;
    case 'singers':
      return SPRITE_URLS.icon_cat_singing;
    case 'others':
      return SPRITE_URLS.icon_cat_other;
  }
}

export function getCelebrityRarityIconUrl(rarity: 'common' | 'rare' | 'legendary'): string {
  switch (rarity) {
    case 'legendary':
      return SPRITE_URLS.icon_rarity_legendary;
    case 'rare':
      return SPRITE_URLS.icon_rarity_rare;
    case 'common':
    default:
      return SPRITE_URLS.icon_rarity_common;
  }
}

export function getAntiqueRarityIconUrl(rarity: AntiqueRarity): string {
  switch (rarity) {
    case 'legendary':
      return SPRITE_URLS.icon_rarity_legendary;
    case 'epic':
      return SPRITE_URLS.icon_rarity_epic;
    case 'rare':
      return SPRITE_URLS.icon_rarity_rare;
    case 'common':
    default:
      return SPRITE_URLS.icon_rarity_common;
  }
}

export interface AnimatedSpriteSheetSpec {
  url: string;
  cols: number;
  rows: number;
  frameCount: number;
  idleFrame: number;
  defaultFps: number;
}

const ANIM_SHEET_BASE: Omit<AnimatedSpriteSheetSpec, 'url'> = {
  cols: 6,
  rows: 2,
  frameCount: 12,
  idleFrame: 2,
  defaultFps: 10,
};

export const ANIMATED_SPRITE_KEYS: readonly SpriteKey[] = [
  'char_sabi',
  'char_barista',
  'char_floor_keeper',
  'char_inspector',
  'char_moallem',
  'char_shisha_master',
  'person_kid',
  'person_walker_man',
  'person_woman',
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
  'char_rival_owner',
  'char_sheikh_hay',
  'char_taxi_driver',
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
  // Batch 2: seated customers, balcony neighbor, interactive pets, world props, traffic & 14 unique celebrities/seasonal guests
  'customer_student',
  'customer_hajj',
  'customer_employee',
  'customer_tourist',
  'char_neighbor_woman_balcony',
  'cat_street',
  'rooftop_pigeons',
  'shisha_corner',
  'lantern_hanging',
  'microbus',
  'motorbike_tuktuk',
  'car_fiat128',
  'celeb_famous_referee',
  'celeb_tv_analyst',
  'celeb_action_star',
  'celeb_ultras_fan',
  'celeb_fast_winger',
  'celeb_music_producer',
  'celeb_famous_director',
  'celeb_trending_actress',
  'celeb_tycoon_mogul',
  'celeb_youtuber',
  'celeb_local_politician',
  'season_guest_hakawati',
  'season_guest_commentator',
  'season_guest_winter_poet',
];

export const ANIMATED_SPRITE_SHEETS: Partial<Record<SpriteKey, AnimatedSpriteSheetSpec>> =
  Object.fromEntries(
    ANIMATED_SPRITE_KEYS.map((key) => [
      key,
      {
        ...ANIM_SHEET_BASE,
        url: resolveAssetUrl(`/assets/sprites/anim/${key}.png`),
      },
    ])
  ) as Partial<Record<SpriteKey, AnimatedSpriteSheetSpec>>;

export function computeAnimFrameIndex(
  cycle: number,
  framesPerUnit: number = 1,
  frameCount: number = 12
): number {
  const safeCount = Math.max(1, Math.floor(Number.isFinite(frameCount) ? frameCount : 1));
  if (!Number.isFinite(cycle) || !Number.isFinite(framesPerUnit)) return 0;
  const raw = Math.floor(cycle * framesPerUnit);
  return ((raw % safeCount) + safeCount) % safeCount;
}

export function getAnimFrameRect(
  sheetWidth: number,
  sheetHeight: number,
  cols: number,
  rows: number,
  frameIndex: number
): { sx: number; sy: number; sw: number; sh: number } {
  const safeCols = Math.max(1, Math.floor(cols));
  const safeRows = Math.max(1, Math.floor(rows));
  const total = safeCols * safeRows;
  const idx = ((Math.floor(frameIndex) % total) + total) % total;
  const col = idx % safeCols;
  const row = Math.floor(idx / safeCols);
  const sw = sheetWidth / safeCols;
  const sh = sheetHeight / safeRows;
  return {
    sx: col * sw,
    sy: row * sh,
    sw,
    sh,
  };
}

export class AhwaSpriteAtlas {
  private images = new Map<SpriteKey, HTMLImageElement>();
  private ready = new Set<SpriteKey>();
  private animImages = new Map<SpriteKey, HTMLImageElement>();
  private animReady = new Set<SpriteKey>();
  private floorPattern: CanvasPattern | null = null;
  private patternCtx: CanvasRenderingContext2D | null = null;

  constructor() {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      return;
    }
    const keys = Object.keys(SPRITE_URLS) as SpriteKey[];
    for (const key of keys) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.ready.add(key);
        if (key === 'floor_mosaic_tile') {
          this.floorPattern = null;
        }
      };
      img.src = SPRITE_URLS[key];
      this.images.set(key, img);
    }

    for (const key of ANIMATED_SPRITE_KEYS) {
      if (key.startsWith('celeb_') || key.startsWith('season_guest_')) continue;
      this.ensureAnimatedLoaded(key);
    }
  }

  private ensureAnimatedLoaded(key: SpriteKey): void {
    if (this.animImages.has(key)) return;
    if (typeof window === 'undefined' || typeof Image === 'undefined') return;
    const spec = ANIMATED_SPRITE_SHEETS[key];
    if (!spec) return;
    const animImg = new Image();
    animImg.decoding = 'async';
    animImg.onload = () => {
      this.animReady.add(key);
    };
    animImg.src = spec.url;
    this.animImages.set(key, animImg);
  }

  public get(key: SpriteKey): HTMLImageElement | null {
    if (!this.ready.has(key)) return null;
    const img = this.images.get(key);
    return img && img.naturalWidth > 0 ? img : null;
  }

  public getAnimated(
    key: SpriteKey
  ): { img: HTMLImageElement; spec: AnimatedSpriteSheetSpec } | null {
    const spec = ANIMATED_SPRITE_SHEETS[key];
    if (!spec) return null;
    if (!this.animImages.has(key)) {
      this.ensureAnimatedLoaded(key);
      return null;
    }
    if (!this.animReady.has(key)) return null;
    const img = this.animImages.get(key);
    if (!img || img.naturalWidth <= 0) return null;
    return { img, spec };
  }

  public getFloorPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    const img = this.get('floor_mosaic_tile');
    if (!img) return null;
    if (!this.floorPattern || this.patternCtx !== ctx) {
      this.floorPattern = ctx.createPattern(img, 'repeat');
      this.patternCtx = ctx;
    }
    return this.floorPattern;
  }
}
