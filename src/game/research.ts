import type {
  GameNotification,
  MenuItemId,
  PersistentGameState,
  ResearchBranchId,
  ResearchState,
} from './types';

export interface ResearchEffect {
  incomeMultiplier?: number;
  itemIncomeBonus?: Partial<Record<MenuItemId, number>>;
  prepSpeedMultiplier?: number;
  shishaSpeedMultiplier?: number;
  sabiSpeedMultiplier?: number;
  tipMultiplier?: number;
  trafficMultiplier?: number;
  mistakeReduction?: number;
  patienceMultiplier?: number;
  moodBonus?: number;
  storageCapacityBonus?: number;
  supplierDiscount?: number; // e.g., 0.12 = 12% off supplies
  waterSaveChance?: number;
  mintSaveChance?: number;
  cleanlinessSpeedMultiplier?: number;
  unlocksRecipeLabel?: string;
  unlocksEquipmentLabel?: string;
}

export interface ResearchNodeConfig {
  id: string;
  branch: ResearchBranchId;
  tier: number; // 1..7
  name: string;
  description: string;
  cost: number;
  durationSeconds: number;
  prerequisiteId?: string;
  effectSummary: string;
  effect: ResearchEffect;
}

export interface ResearchBranchMeta {
  id: ResearchBranchId;
  name: string;
  subtitle: string;
  icon: string;
  accentColor: string;
}

export const RESEARCH_BRANCHES: Record<ResearchBranchId, ResearchBranchMeta> = {
  kitchen: {
    id: 'kitchen',
    name: 'المطبخ والوصفات',
    subtitle: 'تطوير الخلطات السرية وصفات الشاي والبن والسحلب',
    icon: '🍲',
    accentColor: '#f59e0b',
  },
  equipment: {
    id: 'equipment',
    name: 'النصبة والمعدات',
    subtitle: 'تطوير السماور والسبرتاية وأرفف المخزن والمنقد',
    icon: '⚙️',
    accentColor: '#38bdf8',
  },
  service: {
    id: 'service',
    name: 'الخدمة والضيافة',
    subtitle: 'تنظيم الصينية وبونات الطلبات وعلاقات الموردين',
    icon: '🛎️',
    accentColor: '#4ade80',
  },
};

export const RESEARCH_BRANCH_ORDER: ResearchBranchId[] = ['kitchen', 'equipment', 'service'];

/** 21 distinct timed & cash-funded researches across 3 branches (7 per branch) */
export const RESEARCH_NODES: ResearchNodeConfig[] = [
  // ===================== 1. المطبخ والوصفات (7) =====================
  {
    id: 'k_tea_blend',
    branch: 'kitchen',
    tier: 1,
    name: 'خلطة الشاي الصعيدي',
    description: 'توليفة شاي تقيل مظبوط ترفع قيمة كل كوباية شاي.',
    cost: 120,
    durationSeconds: 20,
    effectSummary: '+١٢٪ دخل الشاي · يفتح وصفة شاي صعيدي',
    effect: {
      itemIncomeBonus: { tea: 0.12 },
      unlocksRecipeLabel: 'شاي صعيدي ع الحطب',
    },
  },
  {
    id: 'k_mint_infusion',
    branch: 'kitchen',
    tier: 2,
    name: 'تقطير النعناع البلدي',
    description: 'طريقة حفظ للنعناع تخليه طازة طول اليوم وتقلل الهالك.',
    cost: 240,
    durationSeconds: 30,
    prerequisiteId: 'k_tea_blend',
    effectSummary: 'توفير ١٨٪ نعناع · +٤ مود للقهوة',
    effect: {
      mintSaveChance: 0.18,
      moodBonus: 4,
    },
  },
  {
    id: 'k_cardamom_roast',
    branch: 'kitchen',
    tier: 3,
    name: 'تحويجة الحبهان والمستكة',
    description: 'تحميص خاص للبن التركي بحبهان ومستكة يفتح وصفة ملكي.',
    cost: 420,
    durationSeconds: 45,
    prerequisiteId: 'k_mint_infusion',
    effectSummary: '+١٦٪ دخل القهوة · يفتح قهوة محوجة ملكي',
    effect: {
      itemIncomeBonus: { coffee: 0.16 },
      unlocksRecipeLabel: 'قهوة محوّجة ملكي بالحبهان',
    },
  },
  {
    id: 'k_sahlab_nuts',
    branch: 'kitchen',
    tier: 4,
    name: 'وصفة السحلب بالمكسرات',
    description: 'خلطة قرفة وسمسم وبندق محمّص ترفع قيمة السحلب.',
    cost: 650,
    durationSeconds: 55,
    prerequisiteId: 'k_cardamom_roast',
    effectSummary: '+١٨٪ دخل السحلب · +٦٪ بقشيش',
    effect: {
      itemIncomeBonus: { sahlab: 0.18 },
      tipMultiplier: 1.06,
      unlocksRecipeLabel: 'سحلب مكسرات محمصة',
    },
  },
  {
    id: 'k_hibiscus_craft',
    branch: 'kitchen',
    tier: 5,
    name: 'كركديه وتمر هندي معصّر',
    description: 'تخمير بارد للعصاير التراثية يضاعف الإقبال عليها في الحر.',
    cost: 950,
    durationSeconds: 65,
    prerequisiteId: 'k_sahlab_nuts',
    effectSummary: '+١٨٪ دخل العصاير · +٥٪ زحمة',
    effect: {
      itemIncomeBonus: { cold_drinks: 0.18 },
      trafficMultiplier: 1.05,
      unlocksRecipeLabel: 'كركديه أسواني ساقع',
    },
  },
  {
    id: 'k_royal_mix',
    branch: 'kitchen',
    tier: 6,
    name: 'خلطة المعلم السرية للشيشة',
    description: 'طريقة رص حجر وتبريد لي تخلي زبون الشيشة يكرر الطلب.',
    cost: 1400,
    durationSeconds: 80,
    prerequisiteId: 'k_hibiscus_craft',
    effectSummary: '+٢٠٪ دخل كل أنواع الشيشة',
    effect: {
      itemIncomeBonus: { shisha_regular: 0.2, shisha_fruit: 0.2, shisha_vip: 0.2 },
      unlocksRecipeLabel: 'حجر المعلم الخاص',
    },
  },
  {
    id: 'k_master_menu',
    branch: 'kitchen',
    tier: 7,
    name: 'كراسة وصفات الحاج عبد الحميد',
    description: 'الأسرار القديمة للقهوة اللي خلت الحي كله يحلف بطعمها.',
    cost: 2200,
    durationSeconds: 100,
    prerequisiteId: 'k_royal_mix',
    effectSummary: '+١٥٪ دخل لكل المنيو · +٨٪ بقشيش',
    effect: {
      incomeMultiplier: 1.15,
      tipMultiplier: 1.08,
      unlocksRecipeLabel: 'شاي الحاج بالقرنفل والليمون',
    },
  },

  // ===================== 2. النصبة والمعدات (7) =====================
  {
    id: 'e_brass_kettle',
    branch: 'equipment',
    tier: 1,
    name: 'براد نحاس مزدوج',
    description: 'براد نحاس مطروق يحفظ السخونة ويسرّع صب الشاي.',
    cost: 140,
    durationSeconds: 20,
    effectSummary: '+١٠٪ سرعة التحضير · يفتح براد نحاس',
    effect: {
      prepSpeedMultiplier: 1.1,
      unlocksEquipmentLabel: 'براد نحاس مزدوج',
    },
  },
  {
    id: 'e_pantry_shelves',
    branch: 'equipment',
    tier: 2,
    name: 'أرفف تخزين جافة',
    description: 'تنظيم خشبي محكم للمخزن يستوعب كميات أكبر من الخامات.',
    cost: 280,
    durationSeconds: 30,
    prerequisiteId: 'e_brass_kettle',
    effectSummary: '+٢٥ سعة لكل خامة في المخزون',
    effect: {
      storageCapacityBonus: 25,
      unlocksEquipmentLabel: 'أرفف مخزن جافة',
    },
  },
  {
    id: 'e_sand_burner',
    branch: 'equipment',
    tier: 3,
    name: 'سبرتاية رمل ساخن',
    description: 'تسوية هادية ومتجانسة للقهوة تقلل الغلطات وتسرّع الوش.',
    cost: 480,
    durationSeconds: 45,
    prerequisiteId: 'e_pantry_shelves',
    effectSummary: '+١٢٪ سرعة التحضير · -٣٪ غلطات',
    effect: {
      prepSpeedMultiplier: 1.12,
      mistakeReduction: 0.03,
      unlocksEquipmentLabel: 'سبرتاية رمل ساخن',
    },
  },
  {
    id: 'e_water_filter',
    branch: 'equipment',
    tier: 4,
    name: 'فلتر مياه نحاسي',
    description: 'تنقية وترشيد استهلاك المية بتخلي طعم الشاي أنقى.',
    cost: 720,
    durationSeconds: 55,
    prerequisiteId: 'e_sand_burner',
    effectSummary: 'توفير ٢٢٪ استهلاك المياه · +٤ مود',
    effect: {
      waterSaveChance: 0.22,
      moodBonus: 4,
      unlocksEquipmentLabel: 'فلتر مياه نحاسي',
    },
  },
  {
    id: 'e_charcoal_stove',
    branch: 'equipment',
    tier: 5,
    name: 'منقد فحم سريع الإشعال',
    description: 'منقد معزول يجهز الفحم للشيشة في نص الوقت.',
    cost: 1100,
    durationSeconds: 65,
    prerequisiteId: 'e_water_filter',
    effectSummary: '+٢٢٪ سرعة تحضير الشيشة',
    effect: {
      shishaSpeedMultiplier: 1.22,
      unlocksEquipmentLabel: 'منقد فحم معزول',
    },
  },
  {
    id: 'e_cold_cellar',
    branch: 'equipment',
    tier: 6,
    name: 'تلاجة عرض ومخزن مبرد',
    description: 'حفظ احترافي للخامات يوسع سعة المخزن ويحفظ الانتعاش.',
    cost: 1650,
    durationSeconds: 80,
    prerequisiteId: 'e_charcoal_stove',
    effectSummary: '+٤٠ سعة مخزن إضافية · +٨٪ سرعة تحضير',
    effect: {
      storageCapacityBonus: 40,
      prepSpeedMultiplier: 1.08,
      unlocksEquipmentLabel: 'تلاجة عرض مركزية',
    },
  },
  {
    id: 'e_samovar_pro',
    branch: 'equipment',
    tier: 7,
    name: 'سماور السلطان النحاسي',
    description: 'تحفة صناعة يدوية تضاعف كفاءة النصبة كلها بضغط بخار ثابت.',
    cost: 2600,
    durationSeconds: 105,
    prerequisiteId: 'e_cold_cellar',
    effectSummary: '+٢٠٪ سرعة النصبة · -٤٪ غلطات',
    effect: {
      prepSpeedMultiplier: 1.2,
      mistakeReduction: 0.04,
      unlocksEquipmentLabel: 'سماور السلطان النحاسي',
    },
  },

  // ===================== 3. الخدمة والضيافة (7) =====================
  {
    id: 's_tray_balance',
    branch: 'service',
    tier: 1,
    name: 'توازن الصينية النحاس',
    description: 'تدريب الصبي على حركة أسرع وأسلس بين الطربيزات.',
    cost: 130,
    durationSeconds: 20,
    effectSummary: '+١٤٪ سرعة الصبي في التوصيل',
    effect: {
      sabiSpeedMultiplier: 1.14,
    },
  },
  {
    id: 's_warm_greeting',
    branch: 'service',
    tier: 2,
    name: 'ترحيب المعلم الأصيل',
    description: 'استقبال دافي بكلمة حلوة يطوّل صبر الزباين في الزحمة.',
    cost: 260,
    durationSeconds: 30,
    prerequisiteId: 's_tray_balance',
    effectSummary: '+٥ مود · +١٠٪ صبر الزباين',
    effect: {
      moodBonus: 5,
      patienceMultiplier: 1.1,
    },
  },
  {
    id: 's_order_slips',
    branch: 'service',
    tier: 3,
    name: 'نظام بونات النصبة',
    description: 'تسجيل درجات السكر والطلبات عشان الباريستا ما يتلخبطش.',
    cost: 450,
    durationSeconds: 45,
    prerequisiteId: 's_warm_greeting',
    effectSummary: '-٤٪ احتمال غلطات الطلبات',
    effect: {
      mistakeReduction: 0.04,
    },
  },
  {
    id: 's_vip_etiquette',
    branch: 'service',
    tier: 4,
    name: 'أصول ضيافة البشوات',
    description: 'تقديم المنديل والمية الساقعة مع القهوة يرفع البقشيش.',
    cost: 700,
    durationSeconds: 55,
    prerequisiteId: 's_order_slips',
    effectSummary: '+١٥٪ بقشيش من كل الزباين',
    effect: {
      tipMultiplier: 1.15,
    },
  },
  {
    id: 's_fast_cleanup',
    branch: 'service',
    tier: 5,
    name: 'تنظيم وتنظيف الطربيزات',
    description: 'دوران أسرع للطربيزات ونظافة دايمة تجذب زباين أكتر.',
    cost: 1050,
    durationSeconds: 65,
    prerequisiteId: 's_vip_etiquette',
    effectSummary: '+٨٪ زحمة زباين · نظافة أسرع',
    effect: {
      trafficMultiplier: 1.08,
      cleanlinessSpeedMultiplier: 1.2,
    },
  },
  {
    id: 's_supplier_network',
    branch: 'service',
    tier: 6,
    name: 'دفتر أرقام الموردين',
    description: 'اتفاقيات جملة مباشرة توفرلك خصم دائم على كل الخامات.',
    cost: 1550,
    durationSeconds: 80,
    prerequisiteId: 's_fast_cleanup',
    effectSummary: 'خصم ١٢٪ دائم على شراء خامات المخزون',
    effect: {
      supplierDiscount: 0.12,
    },
  },
  {
    id: 's_cairo_hospitality',
    branch: 'service',
    tier: 7,
    name: 'مدرسة الضيافة القاهرية',
    description: 'سمعة أسطورية في فن الضيافة تخلي قهوتك علامة في القاهرة.',
    cost: 2400,
    durationSeconds: 100,
    prerequisiteId: 's_supplier_network',
    effectSummary: '+١٢٪ زحمة · +١٥٪ بقشيش · +١٠٪ سرعة صبي',
    effect: {
      trafficMultiplier: 1.12,
      tipMultiplier: 1.15,
      sabiSpeedMultiplier: 1.1,
    },
  },
];

export const RESEARCH_BY_ID: Record<string, ResearchNodeConfig> = Object.fromEntries(
  RESEARCH_NODES.map((n) => [n.id, n])
);

export function createInitialResearchState(): ResearchState {
  return {
    completedIds: [],
    activeJob: null,
    totalCompleted: 0,
  };
}

export function getResearchById(id: string | null | undefined): ResearchNodeConfig | null {
  if (!id) return null;
  return RESEARCH_BY_ID[id] ?? null;
}

export function canStartResearch(
  state: PersistentGameState,
  researchId: string
): { allowed: boolean; reason?: string } {
  const node = RESEARCH_BY_ID[researchId];
  if (!node) return { allowed: false, reason: 'البحث غير موجود.' };

  const resState = state.research ?? createInitialResearchState();
  if (resState.completedIds.includes(researchId)) {
    return { allowed: false, reason: 'مكتمل بالفعل.' };
  }
  if (resState.activeJob) {
    return { allowed: false, reason: 'فيه بحث شغال دلوقتي — استنى يخلص الأول.' };
  }
  if (node.prerequisiteId && !resState.completedIds.includes(node.prerequisiteId)) {
    const prereq = RESEARCH_BY_ID[node.prerequisiteId];
    return {
      allowed: false,
      reason: `لازم تكمّل «${prereq?.name ?? 'البحث السابق'}» الأول.`,
    };
  }
  if (state.money < node.cost) {
    return {
      allowed: false,
      reason: `محتاج ${node.cost.toLocaleString('ar-EG')} ج لبدء البحث.`,
    };
  }
  return { allowed: true };
}

export function startResearch(
  state: PersistentGameState,
  researchId: string,
  now: number = Date.now()
): { ok: true; node: ResearchNodeConfig; cost: number } | { ok: false; reason: string } {
  if (!state.research) {
    state.research = createInitialResearchState();
  }
  const check = canStartResearch(state, researchId);
  if (!check.allowed) {
    return { ok: false, reason: check.reason ?? 'غير متاح حالياً.' };
  }
  const node = RESEARCH_BY_ID[researchId];
  state.money -= node.cost;
  state.research = {
    ...state.research,
    activeJob: {
      researchId: node.id,
      startedAt: now,
      remainingSeconds: node.durationSeconds,
      durationSeconds: node.durationSeconds,
    },
  };
  return { ok: true, node, cost: node.cost };
}

/**
 * Advances active research timer. Speed multiplier allows branch specializations (e.g. Intellectuals)
 * to speed up research organically!
 */
export function tickResearch(
  state: PersistentGameState,
  dt: number,
  speedMultiplier: number = 1,
  now: number = Date.now()
): { completedNode: ResearchNodeConfig | null; changed: boolean } {
  const resState = state.research;
  if (!resState?.activeJob) {
    return { completedNode: null, changed: false };
  }

  const prevWhole = Math.ceil(resState.activeJob.remainingSeconds);
  const nextRemaining = Math.max(0, resState.activeJob.remainingSeconds - dt * Math.max(0.5, speedMultiplier));
  resState.activeJob.remainingSeconds = nextRemaining;

  if (nextRemaining <= 0) {
    const node = RESEARCH_BY_ID[resState.activeJob.researchId] ?? null;
    const nextCompleted = node && !resState.completedIds.includes(node.id)
      ? [...resState.completedIds, node.id]
      : resState.completedIds;

    state.research = {
      completedIds: nextCompleted,
      activeJob: null,
      totalCompleted: nextCompleted.length,
    };

    if (node) {
      const notif: GameNotification = {
        id: `res_done_${node.id}_${now}`,
        timestamp: now,
        category: 'milestone',
        title: `اكتمل البحث: ${node.name}!`,
        message: `تم تفعيل التطوير الجديد: ${node.effectSummary}.`,
        read: false,
      };
      state.notifications = [notif, ...state.notifications].slice(0, 30);
    }
    return { completedNode: node, changed: true };
  }

  return {
    completedNode: null,
    changed: Math.ceil(nextRemaining) !== prevWhole,
  };
}

export interface AggregatedResearchBonuses {
  incomeMultiplier: number;
  itemIncomeMultiplier: Partial<Record<MenuItemId, number>>;
  prepSpeedMultiplier: number;
  shishaSpeedMultiplier: number;
  sabiSpeedMultiplier: number;
  tipMultiplier: number;
  trafficMultiplier: number;
  mistakeReduction: number;
  patienceMultiplier: number;
  moodBonus: number;
  storageCapacityBonus: number;
  supplierDiscountMultiplier: number;
  waterSaveChance: number;
  mintSaveChance: number;
  cleanlinessSpeedMultiplier: number;
  unlockedRecipes: string[];
  unlockedEquipment: string[];
}

export function getResearchBonuses(state: PersistentGameState): AggregatedResearchBonuses {
  const completed = state.research?.completedIds ?? [];
  let incomeMultiplier = 1;
  const itemIncomeMultiplier: Partial<Record<MenuItemId, number>> = {};
  let prepSpeedMultiplier = 1;
  let shishaSpeedMultiplier = 1;
  let sabiSpeedMultiplier = 1;
  let tipMultiplier = 1;
  let trafficMultiplier = 1;
  let mistakeReduction = 0;
  let patienceMultiplier = 1;
  let moodBonus = 0;
  let storageCapacityBonus = 0;
  let supplierDiscount = 0;
  let waterSaveChance = 0;
  let mintSaveChance = 0;
  let cleanlinessSpeedMultiplier = 1;
  const unlockedRecipes: string[] = [];
  const unlockedEquipment: string[] = [];

  for (const id of completed) {
    const node = RESEARCH_BY_ID[id];
    if (!node) continue;
    const ef = node.effect;
    if (ef.incomeMultiplier) incomeMultiplier *= ef.incomeMultiplier;
    if (ef.itemIncomeBonus) {
      for (const [mId, bonus] of Object.entries(ef.itemIncomeBonus) as [MenuItemId, number][]) {
        itemIncomeMultiplier[mId] = (itemIncomeMultiplier[mId] ?? 1) + bonus;
      }
    }
    if (ef.prepSpeedMultiplier) prepSpeedMultiplier *= ef.prepSpeedMultiplier;
    if (ef.shishaSpeedMultiplier) shishaSpeedMultiplier *= ef.shishaSpeedMultiplier;
    if (ef.sabiSpeedMultiplier) sabiSpeedMultiplier *= ef.sabiSpeedMultiplier;
    if (ef.tipMultiplier) tipMultiplier *= ef.tipMultiplier;
    if (ef.trafficMultiplier) trafficMultiplier *= ef.trafficMultiplier;
    if (ef.mistakeReduction) mistakeReduction += ef.mistakeReduction;
    if (ef.patienceMultiplier) patienceMultiplier *= ef.patienceMultiplier;
    if (ef.moodBonus) moodBonus += ef.moodBonus;
    if (ef.storageCapacityBonus) storageCapacityBonus += ef.storageCapacityBonus;
    if (ef.supplierDiscount) supplierDiscount += ef.supplierDiscount;
    if (ef.waterSaveChance) waterSaveChance += ef.waterSaveChance;
    if (ef.mintSaveChance) mintSaveChance += ef.mintSaveChance;
    if (ef.cleanlinessSpeedMultiplier) cleanlinessSpeedMultiplier *= ef.cleanlinessSpeedMultiplier;
    if (ef.unlocksRecipeLabel) unlockedRecipes.push(ef.unlocksRecipeLabel);
    if (ef.unlocksEquipmentLabel) unlockedEquipment.push(ef.unlocksEquipmentLabel);
  }

  return {
    incomeMultiplier: Math.round(incomeMultiplier * 1000) / 1000,
    itemIncomeMultiplier,
    prepSpeedMultiplier: Math.round(prepSpeedMultiplier * 1000) / 1000,
    shishaSpeedMultiplier: Math.round(shishaSpeedMultiplier * 1000) / 1000,
    sabiSpeedMultiplier: Math.round(sabiSpeedMultiplier * 1000) / 1000,
    tipMultiplier: Math.round(tipMultiplier * 1000) / 1000,
    trafficMultiplier: Math.round(trafficMultiplier * 1000) / 1000,
    mistakeReduction: Math.min(0.25, Math.round(mistakeReduction * 1000) / 1000),
    patienceMultiplier: Math.round(patienceMultiplier * 1000) / 1000,
    moodBonus,
    storageCapacityBonus,
    supplierDiscountMultiplier: Math.max(0.65, 1 - supplierDiscount),
    waterSaveChance: Math.min(0.5, waterSaveChance),
    mintSaveChance: Math.min(0.5, mintSaveChance),
    cleanlinessSpeedMultiplier: Math.round(cleanlinessSpeedMultiplier * 1000) / 1000,
    unlockedRecipes,
    unlockedEquipment,
  };
}
