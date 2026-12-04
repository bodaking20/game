import { BRANCH_ORDER } from './config';
import type {
  BranchId,
  BranchSpecializationEntry,
  BranchSpecializationId,
  BranchSpecializationsState,
  MenuItemId,
  PersistentGameState,
} from './types';

export interface SpecialtyCustomerPersona {
  label: string;
  names: string[];
  banter: string[];
  preferredItems: MenuItemId[];
}

export interface BranchSpecializationConfig {
  id: BranchSpecializationId;
  name: string;
  shortLabel: string;
  icon: string;
  tagline: string;
  description: string;
  accentColor: string;
  /** Multipliers applied when this branch is active */
  trafficMultiplier: number;
  incomeMultiplier: number;
  tipMultiplier: number;
  patienceMultiplier: number;
  priceToleranceBonus: number; // e.g., 0.15 => customers tolerate 15% higher prices
  sabiSpeedMultiplier: number;
  researchSpeedMultiplier: number;
  moodBonus: number;
  cleanlinessDecayMultiplier: number;
  matchExtraTrafficMultiplier: number;
  boostHighlights: string[];
  persona: SpecialtyCustomerPersona;
}

export const SPECIALIZATION_FIRST_PICK_COST = 350;
export const SPECIALIZATION_SWITCH_BASE_COST = 650;
export const SPECIALIZATION_SWITCH_COST_STEP = 200;
export const SPECIALIZATION_COOLDOWN_SECONDS = 180; // 3 minutes cooldown per branch

export const SPECIALIZATION_ORDER: BranchSpecializationId[] = [
  'classic',
  'sports',
  'intellectuals',
  'touristic',
];

export const BRANCH_SPECIALIZATIONS: Record<BranchSpecializationId, BranchSpecializationConfig> = {
  classic: {
    id: 'classic',
    name: 'قهوة بلدي أصيلة',
    shortLabel: 'بلدي أصيلة',
    icon: '☕',
    tagline: 'القهوة الشعبية المتوازنة لكل أهل الحتة',
    description: 'قعدة مصرية دافية ومعتدلة تجمع الجيران والصنايعية والطلاب بدون تخصص معين.',
    accentColor: '#d49b38',
    trafficMultiplier: 1.0,
    incomeMultiplier: 1.0,
    tipMultiplier: 1.0,
    patienceMultiplier: 1.0,
    priceToleranceBonus: 0,
    sabiSpeedMultiplier: 1.0,
    researchSpeedMultiplier: 1.0,
    moodBonus: 0,
    cleanlinessDecayMultiplier: 1.0,
    matchExtraTrafficMultiplier: 1.0,
    boostHighlights: ['متوازنة لكل أنواع الزباين', 'بدون أي آثار جانبية على النظافة'],
    persona: {
      label: 'ابن الحتة',
      names: ['أبو طارق', 'عم سمير', 'أحمد فوزي', 'أستاذ طارق'],
      banter: ['صباح الفل يا معلم!', 'كوباية شاي مظبوط من إيدك الحلوة'],
      preferredItems: ['tea', 'coffee'],
    },
  },
  sports: {
    id: 'sports',
    name: 'قهوة رياضة وماتشات',
    shortLabel: 'قهوة رياضة',
    icon: '⚽',
    tagline: 'زحمة وتشجيع وحماس طول اليوم خصوصاً وقت الماتشات!',
    description: 'تجذب مشجعي الكورة وكباتن الحواري؛ زحمة عالية جداً وحركة سريعة، بس بتحتاج اهتمام بالنظافة.',
    accentColor: '#38bdf8',
    trafficMultiplier: 1.24,
    incomeMultiplier: 1.06,
    tipMultiplier: 1.08,
    patienceMultiplier: 0.94,
    priceToleranceBonus: 0.04,
    sabiSpeedMultiplier: 1.1,
    researchSpeedMultiplier: 1.0,
    moodBonus: 3,
    cleanlinessDecayMultiplier: 1.18,
    matchExtraTrafficMultiplier: 1.3,
    boostHighlights: [
      '+٢٤٪ زحمة زباين (+٣٠٪ زيادة وقت الماتشات)',
      '+١٠٪ سرعة حركة الصبي',
      'زباين جدد: مشجعين كورة ومحللين الماتش',
    ],
    persona: {
      label: 'مشجع كورة',
      names: ['كابتن شادي', 'هشام الحريف', 'رامي الكابتن', 'محمود تكتيك'],
      banter: ['الماتش هيبدأ بعد شوية! فين الشاي؟', 'هات عصير ساقع عشان الحماس!', 'التشكيلة النهاردة نار يا معلم!'],
      preferredItems: ['tea', 'cold_drinks', 'shisha_regular'],
    },
  },
  intellectuals: {
    id: 'intellectuals',
    name: 'قهوة مثقفين وأدباء',
    shortLabel: 'قهوة مثقفين',
    icon: '📚',
    tagline: 'قعدة رايقة للكتاب والشعراء وأساتذة الجامعة',
    description: 'هدوء وصبر طويل من الزباين وبقشيش محترم، ونقاشاتهم بتسرّع إنجاز الأبحاث في القهوة!',
    accentColor: '#a78bfa',
    trafficMultiplier: 0.96,
    incomeMultiplier: 1.12,
    tipMultiplier: 1.22,
    patienceMultiplier: 1.25,
    priceToleranceBonus: 0.1,
    sabiSpeedMultiplier: 1.0,
    researchSpeedMultiplier: 1.25,
    moodBonus: 7,
    cleanlinessDecayMultiplier: 0.85,
    matchExtraTrafficMultiplier: 1.0,
    boostHighlights: [
      '+٢٢٪ بقشيش · +٢٥٪ صبر للزباين',
      '+٢٥٪ سرعة إنجاز الأبحاث والتطوير',
      'زباين جدد: شعراء وصحفيين وأساتذة جامعة',
    ],
    persona: {
      label: 'أديب ومثقف',
      names: ['د. سليم', 'الأستاذ نبيل', 'الشاعر يحيى', 'الصحفي كريم'],
      banter: ['قهوة تركي سادة لو سمحت، بكتب مقال جديد', 'القعدة هنا فيها إلهام حقيقي يا معلم', 'فنجان سحلب يظبط المزاج والقراية'],
      preferredItems: ['coffee', 'sahlab', 'tea'],
    },
  },
  touristic: {
    id: 'touristic',
    name: 'قهوة سياحية تراثية',
    shortLabel: 'قهوة سياحية',
    icon: '🏺',
    tagline: 'تجربة قاهرية أصيلة للرحّالة والسياح وضيوف البلد',
    description: 'الزباين بيتقبلوا أسعار أعلى ويدفعوا بقشيش سخي على القهوة والشيشة والمشروبات التراثية.',
    accentColor: '#4ade80',
    trafficMultiplier: 1.08,
    incomeMultiplier: 1.24,
    tipMultiplier: 1.26,
    patienceMultiplier: 1.08,
    priceToleranceBonus: 0.18,
    sabiSpeedMultiplier: 1.0,
    researchSpeedMultiplier: 1.05,
    moodBonus: 8,
    cleanlinessDecayMultiplier: 0.95,
    matchExtraTrafficMultiplier: 1.0,
    boostHighlights: [
      '+٢٤٪ دخل الطلبات · +٢٦٪ بقشيش',
      '+١٨٪ تقبّل لأسعار أعلى في المنيو',
      'زباين جدد: رحّالة ومستكشفين ومرشدين سياحيين',
    ],
    persona: {
      label: 'رحّالة وسائح',
      names: ['الرحّالة ماركو', 'المرشد عادل', 'المصوّر تامر', 'الضيفة صوفيا'],
      banter: ['المكان هنا تحفة تراثية بجد!', 'عايزين نجرب أحلى قهوة تركي وشاي بالنعناع', 'أجمل قعدة في القاهرة يا معلم!'],
      preferredItems: ['coffee', 'shisha_fruit', 'shisha_vip', 'cold_drinks'],
    },
  },
};

export function createInitialSpecializationsState(): BranchSpecializationsState {
  const byBranch = {} as Record<BranchId, BranchSpecializationEntry>;
  for (const bId of BRANCH_ORDER) {
    byBranch[bId] = {
      specializationId: 'classic',
      cooldownRemainingSeconds: 0,
      switchCount: 0,
    };
  }
  return { byBranch };
}

export function getBranchSpecializationEntry(
  state: PersistentGameState,
  branchId: BranchId = state.activeBranch
): BranchSpecializationEntry {
  return (
    state.specializations?.byBranch?.[branchId] ?? {
      specializationId: 'classic',
      cooldownRemainingSeconds: 0,
      switchCount: 0,
    }
  );
}

export function getActiveBranchSpecialization(
  state: PersistentGameState,
  branchId: BranchId = state.activeBranch
): BranchSpecializationConfig {
  const entry = getBranchSpecializationEntry(state, branchId);
  return BRANCH_SPECIALIZATIONS[entry.specializationId] ?? BRANCH_SPECIALIZATIONS.classic;
}

export function getSpecializationSwitchCost(
  state: PersistentGameState,
  branchId: BranchId,
  targetSpecId: BranchSpecializationId
): number {
  const entry = getBranchSpecializationEntry(state, branchId);
  if (entry.specializationId === targetSpecId) return 0;
  if (entry.switchCount === 0 && entry.specializationId === 'classic') {
    return SPECIALIZATION_FIRST_PICK_COST;
  }
  return SPECIALIZATION_SWITCH_BASE_COST + entry.switchCount * SPECIALIZATION_SWITCH_COST_STEP;
}

export function canSwitchBranchSpecialization(
  state: PersistentGameState,
  branchId: BranchId,
  targetSpecId: BranchSpecializationId
): { allowed: boolean; cost: number; cooldownSeconds: number; reason?: string } {
  const branch = state.branches[branchId];
  if (!branch?.unlocked) {
    return { allowed: false, cost: 0, cooldownSeconds: 0, reason: 'افتح الفرع الأول.' };
  }
  const entry = getBranchSpecializationEntry(state, branchId);
  if (entry.specializationId === targetSpecId) {
    return { allowed: false, cost: 0, cooldownSeconds: 0, reason: 'ده التخصص الحالي بالفعل.' };
  }
  if (entry.cooldownRemainingSeconds > 0) {
    const secs = Math.ceil(entry.cooldownRemainingSeconds);
    return {
      allowed: false,
      cost: getSpecializationSwitchCost(state, branchId, targetSpecId),
      cooldownSeconds: secs,
      reason: `فترة انتظار تغيير التخصص: باقي ${secs} ثانية.`,
    };
  }
  const cost = getSpecializationSwitchCost(state, branchId, targetSpecId);
  if (state.money < cost) {
    return {
      allowed: false,
      cost,
      cooldownSeconds: 0,
      reason: `محتاج ${cost.toLocaleString('ar-EG')} ج لتغيير التخصص.`,
    };
  }
  return { allowed: true, cost, cooldownSeconds: 0 };
}

export function switchBranchSpecialization(
  state: PersistentGameState,
  branchId: BranchId,
  targetSpecId: BranchSpecializationId
): { ok: true; cost: number; config: BranchSpecializationConfig } | { ok: false; reason: string } {
  if (!state.specializations) {
    state.specializations = createInitialSpecializationsState();
  }
  const check = canSwitchBranchSpecialization(state, branchId, targetSpecId);
  if (!check.allowed) {
    return { ok: false, reason: check.reason ?? 'لا يمكن تغيير التخصص حالياً.' };
  }

  const prev = getBranchSpecializationEntry(state, branchId);
  state.money -= check.cost;
  state.specializations = {
    byBranch: {
      ...state.specializations.byBranch,
      [branchId]: {
        specializationId: targetSpecId,
        cooldownRemainingSeconds: SPECIALIZATION_COOLDOWN_SECONDS,
        switchCount: prev.switchCount + 1,
      },
    },
  };

  return {
    ok: true,
    cost: check.cost,
    config: BRANCH_SPECIALIZATIONS[targetSpecId],
  };
}

export function tickSpecializationCooldowns(state: PersistentGameState, dt: number): boolean {
  const byBranch = state.specializations?.byBranch;
  if (!byBranch) return false;
  let changed = false;
  for (const bId of BRANCH_ORDER) {
    const entry = byBranch[bId];
    if (entry && entry.cooldownRemainingSeconds > 0) {
      const prevWhole = Math.ceil(entry.cooldownRemainingSeconds);
      entry.cooldownRemainingSeconds = Math.max(0, entry.cooldownRemainingSeconds - dt);
      if (Math.ceil(entry.cooldownRemainingSeconds) !== prevWhole) {
        changed = true;
      }
    }
  }
  return changed;
}
