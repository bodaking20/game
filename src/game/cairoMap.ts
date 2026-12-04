import { resolveAssetUrl } from './assetUrl';
import type { BranchId } from './types';

export const CAIRO_MAP_ARTWORK_URL = resolveAssetUrl('/assets/aistudio/IMG-20261201-WA0004_402da999.jpg');
export const CAIRO_MAP_WIDTH = 1672;
export const CAIRO_MAP_HEIGHT = 940;

export type LandmarkStyle = 'square' | 'street';

export interface CairoMapLandmark {
  id: string;
  name: string;
  kind: LandmarkStyle;
  /** Percentage from left edge of the 1672x940 map artwork (0..100) */
  xPct: number;
  /** Percentage from top edge of the 1672x940 map artwork (0..100) */
  yPct: number;
  linkedBranchId: BranchId;
  areaSubtitle: string;
  description: string;
  crowdVibe: string;
  specialtyTip: string;
}

export const ADJACENT_DISTRICTS: readonly string[] = ['عابدين', 'باب اللوق', 'الأزبكية'];

/**
 * Exact 9 Downtown Cairo landmarks matching the isometric illustration geometry.
 */
export const CAIRO_MAP_LANDMARKS: readonly CairoMapLandmark[] = [
  {
    id: 'egyptian_museum',
    name: 'المتحف المصري',
    kind: 'street',
    xPct: 13.3,
    yPct: 41.8,
    linkedBranchId: 'zamalek',
    areaSubtitle: 'بوابة كوبري قصر النيل والزمالك',
    description: 'قِبلة السياح وعشاق التاريخ المصري، على خطوات من كوبري قصر النيل وطريق الزمالك.',
    crowdVibe: 'سياح وزباين رايقة طول النهار',
    specialtyTip: 'الكركديه الساقع والليمون بالنعناع بيكسبوا دهب هنا في عز الشمس.',
  },
  {
    id: 'tahrir_square',
    name: 'ميدان التحرير',
    kind: 'square',
    xPct: 22.3,
    yPct: 74.8,
    linkedBranchId: 'imbaba',
    areaSubtitle: 'قلب الحركة والمواصلات في القاهرة',
    description: 'الميدان الأشهر في مصر ونقطة التقاء كل الخطوط من إمبابة والجيزة لقلب وسط البلد.',
    crowdVibe: 'زحمة على مدار الساعة وحركة ما بتهداش',
    specialtyTip: 'شاي كشري مظبوط وسرعة في التقديم هما سر النجاح مع الزحمة دي.',
  },
  {
    id: 'talaat_harb_street',
    name: 'شارع طلعت حرب',
    kind: 'street',
    xPct: 32.8,
    yPct: 56.6,
    linkedBranchId: 'downtown',
    areaSubtitle: 'شارع القهاوي والسينمات العريقة',
    description: 'أشهر شوارع وسط البلد بعماراته الخديوية ومحلاته القديمة وسهراته اللي ما بتنامش.',
    crowdVibe: 'مثقفين وموظفين وشباب وسط البلد',
    specialtyTip: 'القهوة التركي المظبوطة والسادة بالهيل ليهم زبونهم الخاص هنا.',
  },
  {
    id: 'adly_street',
    name: 'شارع عدلي',
    kind: 'street',
    xPct: 44.8,
    yPct: 69.5,
    linkedBranchId: 'downtown',
    areaSubtitle: 'هدوء العمارات الكلاسيكية في وسط البلد',
    description: 'شارع هادي ومليان مكتبات ومحلات قديمة، من أجمل شوارع وسط البلد للقعدة الرايقة.',
    crowdVibe: 'قعدة راقية ومزاج هادي بعد الضهر',
    specialtyTip: 'اهتم بنضافة الأرضية والديكور الراقي عشان الزبون يسيب بقشيش محترم.',
  },
  {
    id: 'talaat_harb_square',
    name: 'ميدان طلعت حرب',
    kind: 'square',
    xPct: 46.1,
    yPct: 39.4,
    linkedBranchId: 'downtown',
    areaSubtitle: 'قلب وسط البلد — مقر فرع وسط البلد',
    description: 'أيقونة وسط البلد بتمثال طلعت حرب باشا والعمارات الدائرية اللي بتجمع أشهر قهاوي القاهرة.',
    crowdVibe: 'أعلى هيبة وتدفق زباين في وسط البلد',
    specialtyTip: 'افتح فرع وسط البلد هنا واستمتع بأسعار أعلى وزباين بتقدر الصنعة.',
  },
  {
    id: 'july_26_street',
    name: 'شارع ٢٦ يوليو',
    kind: 'street',
    xPct: 53.2,
    yPct: 29.8,
    linkedBranchId: 'bulaq',
    areaSubtitle: 'المحور الواصل لبولاق أبو العلا والزمالك',
    description: 'شريان حيوي بيمتد من قلب وسط البلد على بولاق أبو العلا، مليان حركة وزباين سهر.',
    crowdVibe: 'حركة عربية سريعة وزباين سهر بالليل',
    specialtyTip: 'اركن عربيتك المميزة قدام المحل هنا وهتشد أنظار الشارع كله.',
  },
  {
    id: 'qasr_el_nil_street',
    name: 'شارع قصر النيل',
    kind: 'street',
    xPct: 63.3,
    yPct: 46.2,
    linkedBranchId: 'zamalek',
    areaSubtitle: 'شارع الأناقة والفن وكوبري الزمالك',
    description: 'بيجمع بين عراقة وسط البلد وأرقى محلات القاهرة، وموصل مباشر لكوبري قصر النيل والزمالك.',
    crowdVibe: 'زباين بميزانية عالية وعشاق السحلب والقهوة',
    specialtyTip: 'افتح السحلب بالمكسرات في المنيو هنا وهتشوف أرباح خيالية.',
  },
  {
    id: 'opera_square',
    name: 'ميدان الأوبرا',
    kind: 'square',
    xPct: 68.5,
    yPct: 26.8,
    linkedBranchId: 'warraq',
    areaSubtitle: 'طريق الكورنيش والوراق الساحلي',
    description: 'ميدان الفن والتراث القاهري القديم، ونقطة انطلاق محبي الطرب وقعدات النيل والوراق.',
    crowdVibe: 'سهرة طرب وأجواء رمضانية طول السنة',
    specialtyTip: 'شغّل موسيقى الطرب الشعبي وركن الشيشة عشان تكسب قلوب الزباين.',
  },
  {
    id: 'ataba_square',
    name: 'ميدان العتبة',
    kind: 'square',
    xPct: 88.1,
    yPct: 31.4,
    linkedBranchId: 'bulaq',
    areaSubtitle: 'بوابة سوق العتبة والأزبكية وبولاق',
    description: 'أكبر نقطة تجارة شعبية وحركة تجار في القاهرة، على خطوات من الأزبكية وسوق بولاق.',
    crowdVibe: 'تجار وزباين شغيلة ما بيستغنوش عن الشاي والشيشة',
    specialtyTip: 'خلي الأسعار حنينة في الأول ووظّف صبي سريع يلحق الطلبات الكتير.',
  },
];

export function getLandmarkById(id: string): CairoMapLandmark | undefined {
  return CAIRO_MAP_LANDMARKS.find((item) => item.id === id);
}

export function getLandmarksForBranch(branchId: BranchId): CairoMapLandmark[] {
  return CAIRO_MAP_LANDMARKS.filter((item) => item.linkedBranchId === branchId);
}

export function getDefaultLandmarkForBranch(branchId: BranchId): CairoMapLandmark {
  return getLandmarksForBranch(branchId)[0] ?? CAIRO_MAP_LANDMARKS[4];
}

export interface MapViewTransform {
  zoom: number;
  panX: number;
  panY: number;
}

export const MAP_MIN_ZOOM = 1;
export const MAP_MAX_ZOOM = 2.4;

export function clampMapTransform(
  zoom: number,
  panX: number,
  panY: number,
  viewportW: number,
  viewportH: number
): MapViewTransform {
  const safeZoom = Math.max(MAP_MIN_ZOOM, Math.min(MAP_MAX_ZOOM, Number.isFinite(zoom) ? zoom : 1));
  const maxPanX = Math.max(0, ((safeZoom - 1) * Math.max(320, viewportW)) / 2);
  const maxPanY = Math.max(0, ((safeZoom - 1) * Math.max(200, viewportH)) / 2);

  const clampedX = Math.max(-maxPanX, Math.min(maxPanX, Number.isFinite(panX) ? panX : 0));
  const clampedY = Math.max(-maxPanY, Math.min(maxPanY, Number.isFinite(panY) ? panY : 0));

  return {
    zoom: safeZoom,
    panX: clampedX === 0 ? 0 : clampedX,
    panY: clampedY === 0 ? 0 : clampedY,
  };
}

export type MapPropZone =
  | 'abdeen_quarter'
  | 'boulevard'
  | 'azbakeya_edge'
  | 'corniche_edge'
  | 'downtown_life';

export interface CairoMapProp {
  id: string;
  /** Sprite key under /assets/sprites/<sprite>.png */
  sprite: string;
  /** Ground-anchor horizontal coordinate (0..100%) */
  xPct: number;
  /** Ground-anchor vertical coordinate (0..100%, bottom-center of sprite) */
  yPct: number;
  /** Rendered width relative to map container width (%) */
  widthPct: number;
  zone: MapPropZone;
  flipX?: boolean;
  /** Optional explicit z-layer offset (e.g. rooftop items over their building) */
  zOffset?: number;
}

/**
 * Top-left title cartouche safe zone ("وسط البلد - القاهرة" + adjacent districts subtitle).
 * No decorative buildings/props should intrude into this region.
 */
export const TITLE_SAFE_ZONE = {
  maxXPct: 43,
  maxYPct: 24,
} as const;

export const NEW_CAIRO_CITY_SPRITES: readonly string[] = [
  'bench_street',
  'building_artdeco',
  'building_khedival',
  'cat_street',
  'fruit_cart',
  'kiosk',
  'lamp_post_pair',
  'microbus',
  'motorbike_tuktuk',
  'palm_tree',
  'person_kid',
  'person_walker_man',
  'person_woman',
  'rooftop_pigeons',
  'rooftop_tanks',
  'shop_awning',
  'shop_baker',
  'tree_ficus',
];

/**
 * Harmonious isometric placement of buildings, shops, vehicles, trees, outdoor ahwa,
 * pedestrians, and rooftops filling the map's open margins (Abdeen, Bab El-Louq,
 * Azbakeya & Nile Corniche) plus subtle living accents on Downtown roads & roofs.
 */
export const CAIRO_MAP_PROPS: readonly CairoMapProp[] = [
  // === 1. Azbakeya North Garden Strip (top-center-right, cleanly right of title) ===
  { id: 'azb_tree_1', sprite: 'tree_ficus', xPct: 47.0, yPct: 14.2, widthPct: 3.1, zone: 'azbakeya_edge' },
  { id: 'azb_walker', sprite: 'person_walker_man', xPct: 49.0, yPct: 15.6, widthPct: 1.5, zone: 'azbakeya_edge' },
  { id: 'azb_bench', sprite: 'bench_street', xPct: 50.8, yPct: 13.4, widthPct: 2.8, zone: 'azbakeya_edge' },
  { id: 'azb_palm_1', sprite: 'palm_tree', xPct: 53.0, yPct: 11.2, widthPct: 3.0, zone: 'azbakeya_edge' },
  { id: 'azb_kiosk', sprite: 'kiosk', xPct: 56.2, yPct: 10.9, widthPct: 3.8, zone: 'azbakeya_edge' },
  { id: 'azb_tree_2', sprite: 'tree_ficus', xPct: 59.8, yPct: 9.0, widthPct: 3.0, zone: 'azbakeya_edge' },
  { id: 'azb_lamp', sprite: 'lamp_post_pair', xPct: 62.6, yPct: 8.4, widthPct: 2.5, zone: 'azbakeya_edge' },
  { id: 'azb_palm_2', sprite: 'palm_tree', xPct: 65.2, yPct: 6.7, widthPct: 2.9, zone: 'azbakeya_edge' },

  // === 2. Ataba Northeast Corner Accent (cleanly tucked into pure parchment corner, clear of Ataba Arch) ===
  { id: 'ataba_tree_nw', sprite: 'tree_ficus', xPct: 83.4, yPct: 8.6, widthPct: 2.9, zone: 'azbakeya_edge' },
  { id: 'ataba_palm_ne', sprite: 'palm_tree', xPct: 93.4, yPct: 13.8, widthPct: 3.2, zone: 'azbakeya_edge' },
  { id: 'ataba_shop_ne', sprite: 'shop_awning', xPct: 94.8, yPct: 19.2, widthPct: 4.6, zone: 'azbakeya_edge' },
  { id: 'ataba_fruit', sprite: 'fruit_cart', xPct: 96.0, yPct: 24.4, widthPct: 3.1, zone: 'azbakeya_edge' },

  // === 3. Nile Corniche Pocket (bottom-left empty triangle beside Tahrir & Museum) ===
  { id: 'corniche_palm_1', sprite: 'palm_tree', xPct: 3.8, yPct: 81.2, widthPct: 3.2, zone: 'corniche_edge' },
  { id: 'corniche_lamp', sprite: 'street_lamp', xPct: 5.4, yPct: 84.6, widthPct: 1.65, zone: 'corniche_edge' },
  { id: 'corniche_tree', sprite: 'tree_ficus', xPct: 6.4, yPct: 87.4, widthPct: 3.2, zone: 'corniche_edge' },
  { id: 'corniche_bench', sprite: 'bench_street', xPct: 8.2, yPct: 91.4, widthPct: 3.1, zone: 'corniche_edge' },
  { id: 'corniche_cat', sprite: 'cat_street', xPct: 5.8, yPct: 92.6, widthPct: 1.45, zone: 'corniche_edge' },
  { id: 'corniche_palm_2', sprite: 'palm_tree', xPct: 10.4, yPct: 95.0, widthPct: 3.3, zone: 'corniche_edge' },
  { id: 'corniche_woman', sprite: 'person_woman', xPct: 12.6, yPct: 95.8, widthPct: 1.5, zone: 'corniche_edge' },

  // === 4. Subtle Living Street & Rooftop Accents Inside Downtown Cairo ===
  { id: 'dt_microbus', sprite: 'microbus', xPct: 28.4, yPct: 62.6, widthPct: 3.2, zone: 'downtown_life' },
  { id: 'dt_tuktuk', sprite: 'motorbike_tuktuk', xPct: 74.8, yPct: 44.4, widthPct: 2.25, zone: 'downtown_life' },
  { id: 'dt_suv', sprite: 'car_suv', xPct: 28.6, yPct: 79.4, widthPct: 2.9, zone: 'downtown_life' },
  { id: 'dt_kid_opera', sprite: 'person_kid', xPct: 57.2, yPct: 40.6, widthPct: 1.4, zone: 'downtown_life' },
  { id: 'dt_roof_pigeons', sprite: 'rooftop_pigeons', xPct: 65.4, yPct: 60.8, widthPct: 3.0, zone: 'downtown_life', zOffset: 6 },
  { id: 'dt_roof_tanks', sprite: 'rooftop_tanks', xPct: 57.6, yPct: 66.8, widthPct: 2.9, zone: 'downtown_life', zOffset: 6 },
  { id: 'dt_roof_pigeons_2', sprite: 'rooftop_pigeons', xPct: 47.4, yPct: 62.2, widthPct: 2.8, zone: 'downtown_life', zOffset: 6 },

  // === 5. Parallel Abdeen / Bab El-Louq Boulevard (100% clear unobstructed asphalt traffic!) ===
  { id: 'blvd_fiat', sprite: 'car_fiat128', xPct: 39.2, yPct: 89.2, widthPct: 3.4, zone: 'boulevard' },
  { id: 'blvd_lamp_1', sprite: 'lamp_post_pair', xPct: 48.0, yPct: 82.8, widthPct: 2.5, zone: 'boulevard' },
  { id: 'blvd_microbus', sprite: 'microbus', xPct: 55.6, yPct: 78.0, widthPct: 4.1, zone: 'boulevard' },
  { id: 'blvd_lamp_2', sprite: 'lamp_post_pair', xPct: 64.6, yPct: 72.2, widthPct: 2.5, zone: 'boulevard' },
  { id: 'blvd_tuktuk', sprite: 'motorbike_tuktuk', xPct: 72.4, yPct: 67.4, widthPct: 2.6, zone: 'boulevard' },
  { id: 'blvd_lamp_3', sprite: 'lamp_post_pair', xPct: 80.4, yPct: 62.0, widthPct: 2.5, zone: 'boulevard' },
  { id: 'blvd_verna', sprite: 'car_verna', xPct: 88.0, yPct: 57.4, widthPct: 3.4, zone: 'boulevard' },
  { id: 'blvd_palm_e', sprite: 'palm_tree', xPct: 95.6, yPct: 53.6, widthPct: 3.0, zone: 'boulevard' },

  // === 6. Coordinated Abdeen & Bab El-Louq Isometric Neighborhood Block (southeast of boulevard curb) ===
  // Architectural frontage row shifted cleanly southeast so boulevard stays 100% open & readable
  { id: 'ab_palm_w', sprite: 'palm_tree', xPct: 44.2, yPct: 95.4, widthPct: 3.2, zone: 'abdeen_quarter' },
  { id: 'ab_kiosk', sprite: 'kiosk', xPct: 50.4, yPct: 94.6, widthPct: 4.3, zone: 'abdeen_quarter' },
  { id: 'ab_tree_w', sprite: 'tree_ficus', xPct: 55.0, yPct: 91.2, widthPct: 3.1, zone: 'abdeen_quarter' },
  { id: 'ab_khedival_1', sprite: 'building_khedival', xPct: 60.4, yPct: 94.0, widthPct: 7.4, zone: 'abdeen_quarter' },
  { id: 'ab_baker', sprite: 'shop_baker', xPct: 68.4, yPct: 87.6, widthPct: 5.4, zone: 'abdeen_quarter' },
  { id: 'ab_tree_mid', sprite: 'tree_ficus', xPct: 72.2, yPct: 83.2, widthPct: 3.0, zone: 'abdeen_quarter' },
  { id: 'ab_artdeco_1', sprite: 'building_artdeco', xPct: 77.0, yPct: 82.8, widthPct: 7.3, zone: 'abdeen_quarter' },
  { id: 'ab_shop_awning', sprite: 'shop_awning', xPct: 84.8, yPct: 77.2, widthPct: 5.2, zone: 'abdeen_quarter' },
  { id: 'ab_khedival_2', sprite: 'building_khedival', xPct: 92.0, yPct: 72.2, widthPct: 7.2, zone: 'abdeen_quarter' },

  // Foreground Abdeen Plaza: Outdoor Baladi Ahwa, Fruit Cart, Benches, Walkers, Cat & Corner Garden
  { id: 'ab_walker_1', sprite: 'person_walker_man', xPct: 54.4, yPct: 96.0, widthPct: 1.55, zone: 'abdeen_quarter' },
  { id: 'ab_fruit_cart', sprite: 'fruit_cart', xPct: 65.4, yPct: 95.4, widthPct: 3.8, zone: 'abdeen_quarter' },
  { id: 'ab_woman', sprite: 'person_woman', xPct: 68.6, yPct: 92.2, widthPct: 1.55, zone: 'abdeen_quarter' },
  { id: 'ab_bench_1', sprite: 'bench_street', xPct: 71.2, yPct: 95.6, widthPct: 3.3, zone: 'abdeen_quarter' },
  { id: 'ab_cat', sprite: 'cat_street', xPct: 73.8, yPct: 93.4, widthPct: 1.45, zone: 'abdeen_quarter' },
  { id: 'ab_table_1', sprite: 'table_baladi', xPct: 76.6, yPct: 94.6, widthPct: 3.2, zone: 'abdeen_quarter' },
  { id: 'ab_mint_1', sprite: 'potted_mint', xPct: 78.2, yPct: 90.2, widthPct: 1.9, zone: 'abdeen_quarter' },
  { id: 'ab_nasba', sprite: 'nasba_counter', xPct: 81.4, yPct: 89.2, widthPct: 4.1, zone: 'abdeen_quarter' },
  { id: 'ab_moallem', sprite: 'char_moallem', xPct: 79.8, yPct: 93.4, widthPct: 1.9, zone: 'abdeen_quarter' },
  { id: 'ab_table_2', sprite: 'table_luxury', xPct: 83.2, yPct: 95.4, widthPct: 3.1, zone: 'abdeen_quarter' },
  { id: 'ab_shisha', sprite: 'shisha_corner', xPct: 86.2, yPct: 86.0, widthPct: 3.8, zone: 'abdeen_quarter' },
  { id: 'ab_sabi', sprite: 'char_sabi', xPct: 85.0, yPct: 91.6, widthPct: 1.9, zone: 'abdeen_quarter' },
  { id: 'ab_mint_2', sprite: 'potted_mint', xPct: 89.4, yPct: 83.8, widthPct: 1.9, zone: 'abdeen_quarter' },
  { id: 'ab_kid', sprite: 'person_kid', xPct: 88.8, yPct: 80.2, widthPct: 1.5, zone: 'abdeen_quarter' },
  { id: 'ab_bench_2', sprite: 'bench_street', xPct: 91.2, yPct: 82.6, widthPct: 3.2, zone: 'abdeen_quarter' },
  { id: 'ab_palm_plaza', sprite: 'palm_tree', xPct: 88.8, yPct: 94.6, widthPct: 3.3, zone: 'abdeen_quarter' },
  { id: 'ab_tree_east', sprite: 'tree_ficus', xPct: 94.8, yPct: 83.6, widthPct: 3.3, zone: 'abdeen_quarter' },
  { id: 'ab_lamp_east', sprite: 'street_lamp', xPct: 92.2, yPct: 89.8, widthPct: 1.7, zone: 'abdeen_quarter' },
  { id: 'ab_palm_corner', sprite: 'palm_tree', xPct: 95.6, yPct: 93.8, widthPct: 3.3, zone: 'abdeen_quarter' },
];

export function getSortedCairoMapProps(): CairoMapProp[] {
  return [...CAIRO_MAP_PROPS].sort((a, b) => {
    const za = Math.round(a.yPct * 10) + (a.zOffset ?? 0);
    const zb = Math.round(b.yPct * 10) + (b.zOffset ?? 0);
    return za - zb;
  });
}

