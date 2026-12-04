import type { PersistentGameState, TutorialState } from './types';

export interface TutorialStep {
  id: string;
  title: string;
  speaker: string;
  message: string;
  tip: string;
  focusLabel: string;
}

export interface FeatureHintDef {
  id: string;
  title: string;
  message: string;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'أهلاً يا معلم في قهوتك!',
    speaker: 'المعلم',
    message:
      'القهوة مفتوحة والزباين داخلين! الشغل ماشي لوحده، ودورك تكبّر المحل وتلحق أي غلطة بسرعة.',
    tip: 'تقدر تسحب الشاشة أو تقرّب وتبعد عشان تتفرج على القهوة والشارع كله.',
    focusLabel: '١ / ٧ · البداية',
  },
  {
    id: 'fix_mistakes',
    title: 'الحق غلطات الباريستا فوراً',
    speaker: 'المعلم',
    message:
      'ساعات الباريستا بيتلخبط في السكر وتظهر علامة حمرا فوق الزبون. دوس عليها فوراً عشان الصبي يلحقه قبل ما يمشي!',
    tip: 'لو سبته يمشي زعلان السمعة بتقل — وكل ما ترقّي الباريستا الغلطات بتقل.',
    focusLabel: '٢ / ٧ · خدمة الزباين',
  },
  {
    id: 'menu_pricing',
    title: 'المنيو والتسعير الذكي',
    speaker: 'المعلم',
    message:
      'من زر «المنيو» تحت تقدر تفتح مشروبات جديدة زي السحلب والعصاير والشيشة، وتظبط سعر كل صنف حسب الحي.',
    tip: 'السعر المعقول يزود الزحمة، والغالي أوي يطفّش الزباين.',
    focusLabel: '٣ / ٧ · المنيو',
  },
  {
    id: 'staff_wages',
    title: 'الطاقم واليومية',
    speaker: 'المعلم',
    message:
      'من «الموظفين» رقّي القهوجي والصبي وماسك الأرضية، وعيّن ماسك الشيشة. ومتنساش تصرف اليومية آخر اليوم عشان ميضربوش!',
    tip: 'كوباية شاي أو مكافأة صغيرة للطاقم بترفع سرعتهم فوراً.',
    focusLabel: '٤ / ٧ · الطاقم',
  },
  {
    id: 'build_mode',
    title: 'وضع البناء وتصميم القهوة',
    speaker: 'المعلم',
    message:
      'دوس على زر «البناء» عشان تحرك وتلف وتبيع أي قطعة فرش بحرية، وتغيّر ألوان البلاط والحيطان لكل فرع لوحده!',
    tip: 'النظام بيتأكد تلقائياً إن مفيش تصادم وإن الزباين يقدروا يوصلوا لكل طربيزة.',
    focusLabel: '٥ / ٧ · وضع البناء',
  },
  {
    id: 'financial_reports',
    title: 'تابع أرباحك في التقارير المالية',
    speaker: 'المعلم',
    message:
      'دوس على رصيد «الخزنة» فوق عشان تشوف رسم الدخل والمصروف والربح اليومي والأسبوعي، وأكتر صنف مبيعاً، وأوقات الذروة.',
    tip: 'التقارير بتساعدك تعرف أي فرع وأي مشروب بيكسّبك أكتر.',
    focusLabel: '٦ / ٧ · التقارير المالية',
  },
  {
    id: 'story_and_missions',
    title: 'القصة والمهمات اليومية',
    speaker: 'المعلم',
    message:
      'افتح «المهمات» فوق عشان تتابع فصول قصة الحاج عبد الحميد، وتشاهد معرض الستوري بورد، وتجمع مكافآت يومية وشارات!',
    tip: 'بالتوفيق يا كبير — القهوة في إيدك والشارع مستنيك!',
    focusLabel: '٧ / ٧ · انطلق!',
  },
];

export const FEATURE_HINTS: Record<string, FeatureHintDef> = {
  build_mode: {
    id: 'build_mode',
    title: 'تلميحة وضع البناء',
    message:
      'دوس على أي قطعة فرش عشان تختارها، وبعدها دوس على أي بلاطة فاضية لنقلها، أو لفّها وغيّر ألوان الأرضية والحيطان!',
  },
  reports: {
    id: 'reports',
    title: 'تلميحة التقارير المالية',
    message:
      'بدّل بين العرض اليومي والأسبوعي، وتابع أكتر صنف شغال وأوقات الذروة عشان تظبط أسعارك صح.',
  },
  storyboard: {
    id: 'storyboard',
    title: 'تلميحة معرض الستوري بورد',
    message:
      'هنا هتلاقي لوحات بداية القصة وكل فصل تفتحه — تقدر تتحكم في سرعة القراءة أو تتخطى في أي وقت.',
  },
  menu: {
    id: 'menu',
    title: 'تلميحة المنيو والتسعير',
    message:
      'راقب تقييم السعر جنب كل مشروب: «سعر مظبوط» بيدي أحسن توازن بين الزحمة والربح.',
  },
  staff: {
    id: 'staff',
    title: 'تلميحة إدارة الطاقم',
    message:
      'ترقية الباريستا تقلل الغلطات وترقية الصبي تسرّع التوصيل، وصرف اليومية يمنع الإضراب.',
  },
  expansion: {
    id: 'expansion',
    title: 'تلميحة التوسع والفرش',
    message:
      'أكتر من ٥ طربيزات محتاجة رخصة إشغال طريق عشان موظف الحي ميضايقكش — وجرب «وضع البناء» لترتيب القعدة!',
  },
  celebrities: {
    id: 'celebrities',
    title: 'تلميحة ضيوف القهوة',
    message:
      'النجوم والمشاهير بيزوروا قهوتك ببوستات ضخمة وبقشيش عالي وتوقيعات نادرة للألبوم.',
  },
  antiques: {
    id: 'antiques',
    title: 'تلميحة ألبوم التحف',
    message:
      'كل تحفة بتفتحها بتديك بونص دائم للأرباح أو السرعة، ومتنساش تاخد الصندوق المجاني اليومي!',
  },
  talents: {
    id: 'talents',
    title: 'تلميحة شجرة المواهب',
    message:
      'بتكسب خبرة مع كل طلب ومهمة — استثمر نقاط الموهبة في الخدمة أو التجارة أو العلاقات.',
  },
  secret_kitchen: {
    id: 'secret_kitchen',
    title: 'تلميحة المطبخ السري',
    message:
      'تحدي سريع لساعة الذروة: ركّب مكونات كل طلب بالترتيب الصح قبل ما الوقت يخلص واكسب نجوم ومكافآت!',
  },
  inventory: {
    id: 'inventory',
    title: 'تلميحة المخزون والموردين',
    message:
      'خلي عينك على البن والسكر والشاي والنعناع والفحم والمية — النقص بيقفل المشروبات المتأثرة، والمورد الممتاز بيرفع البقشيش!',
  },
  research: {
    id: 'research',
    title: 'تلميحة شجرة الأبحاث',
    message:
      'الأبحاث منفصلة عن المواهب: بتشتغل بفلوس ومؤقت زمني على ٣ فروع (المطبخ، النصبة، الخدمة) وبتفتح وصفات ومعدات دائمة!',
  },
  specializations: {
    id: 'specializations',
    title: 'تلميحة تخصص الفروع',
    message:
      'تقدر تخصص كل فرع (رياضة / مثقفين / سياحية) بزباين وبوستات مختلفة — واختيار التخصص ليه تكلفة وفترة انتظار قبل تغييره تاني.',
  },
};

export function createInitialTutorialState(): TutorialState {
  return {
    completed: false,
    skipped: false,
    currentStepIndex: 0,
    seenHints: [],
  };
}

export function isTutorialActive(state: PersistentGameState): boolean {
  const t = state.tutorial;
  if (!t) return false;
  return !t.completed && !t.skipped && t.currentStepIndex < TUTORIAL_STEPS.length;
}

export function getCurrentTutorialStep(state: PersistentGameState): TutorialStep | null {
  if (!isTutorialActive(state)) return null;
  return TUTORIAL_STEPS[state.tutorial.currentStepIndex] ?? null;
}

export function advanceTutorialStep(state: PersistentGameState): TutorialState {
  const cur = state.tutorial ?? createInitialTutorialState();
  const nextIndex = cur.currentStepIndex + 1;
  const done = nextIndex >= TUTORIAL_STEPS.length;
  const updated: TutorialState = {
    ...cur,
    currentStepIndex: done ? TUTORIAL_STEPS.length : nextIndex,
    completed: done,
  };
  state.tutorial = updated;
  return updated;
}

export function skipTutorial(state: PersistentGameState): TutorialState {
  const cur = state.tutorial ?? createInitialTutorialState();
  const updated: TutorialState = {
    ...cur,
    skipped: true,
    completed: true,
  };
  state.tutorial = updated;
  return updated;
}

export function restartTutorial(state: PersistentGameState): TutorialState {
  const cur = state.tutorial ?? createInitialTutorialState();
  const updated: TutorialState = {
    ...cur,
    completed: false,
    skipped: false,
    currentStepIndex: 0,
  };
  state.tutorial = updated;
  return updated;
}

export function getUnseenFeatureHint(
  state: PersistentGameState,
  featureId: string
): FeatureHintDef | null {
  const def = FEATURE_HINTS[featureId];
  if (!def) return null;
  const seen = state.tutorial?.seenHints ?? [];
  if (seen.includes(featureId)) return null;
  return def;
}

export function markFeatureHintSeen(
  state: PersistentGameState,
  featureId: string
): void {
  if (!state.tutorial) {
    state.tutorial = createInitialTutorialState();
  }
  if (!state.tutorial.seenHints.includes(featureId)) {
    state.tutorial = {
      ...state.tutorial,
      seenHints: [...state.tutorial.seenHints, featureId],
    };
  }
}
