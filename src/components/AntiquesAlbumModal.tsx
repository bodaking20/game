import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Gift,
  Hammer,
  Lock,
  PackageOpen,
  PlayCircle,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { checkAdAvailability } from '../game/adService';
import {
  ANTIQUE_COLLECTIONS,
  ANTIQUE_COLLECTIONS_BY_ID,
  ANTIQUE_CRATES,
  ANTIQUE_ITEMS,
  ANTIQUE_RARITY_META,
  ANTIQUE_SHARD_CRAFT_COST,
  ANTIQUE_SOURCE_LABELS,
  canClaimDailyAntiqueGift,
  canCraftAntiqueWithShards,
  canOpenAntiqueCrate,
  getAntiqueBonuses,
  getCollectionProgress,
  getItemsInCollection,
  getUnlockedAntiqueCount,
  type AntiqueGrantResult,
  type AntiqueItemConfig,
} from '../game/antiques';
import { getAntiqueRarityIconUrl, SPRITE_URLS } from '../game/sprites';
import type { AntiqueCollectionId, AntiqueCrateId, PersistentGameState } from '../game/types';

interface AntiquesAlbumModalProps {
  state: PersistentGameState;
  lastReveal: AntiqueGrantResult | null;
  onClearReveal: () => void;
  onClose: () => void;
  onClaimDailyGift: () => void;
  onOpenCrate: (crateId: AntiqueCrateId, payWith: 'money' | 'tokens') => void;
  onCraftWithShards: (itemId: string) => void;
  onRequestFreeCrateAd: () => void;
}

function formatBonusPct(multiplier: number): string {
  const pct = Math.round((multiplier - 1) * 1000) / 10;
  if (pct <= 0) return '٠٪';
  return `+${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`;
}

export const AntiquesAlbumModal: React.FC<AntiquesAlbumModalProps> = ({
  state,
  lastReveal,
  onClearReveal,
  onClose,
  onClaimDailyGift,
  onOpenCrate,
  onCraftWithShards,
  onRequestFreeCrateAd,
}) => {
  const [activeTab, setActiveTab] = useState<'album' | 'crates'>('album');
  const [selectedCollection, setSelectedCollection] = useState<AntiqueCollectionId>('cups');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const unlockedMap = state.antiques?.unlockedById ?? {};
  const shards = state.antiques?.shards ?? 0;
  const cratesOpened = state.antiques?.cratesOpened ?? 0;
  const totalUnlocked = getUnlockedAntiqueCount(state);
  const bonuses = getAntiqueBonuses(state);
  const dailyGiftReady = canClaimDailyAntiqueGift(state);
  const adCheck = checkAdAvailability(state.adState, Date.now());

  const collectionItems = useMemo(
    () => getItemsInCollection(selectedCollection),
    [selectedCollection]
  );
  const activeCollectionCfg = ANTIQUE_COLLECTIONS_BY_ID[selectedCollection];
  const activeCollectionProgress = getCollectionProgress(state, selectedCollection);

  const selectedItem: AntiqueItemConfig | null = useMemo(() => {
    if (selectedItemId) {
      const found = ANTIQUE_ITEMS.find((i) => i.id === selectedItemId);
      if (found && found.collectionId === selectedCollection) return found;
    }
    return collectionItems[0] ?? null;
  }, [collectionItems, selectedCollection, selectedItemId]);

  const selectedEntry = selectedItem ? unlockedMap[selectedItem.id] : undefined;
  const selectedUnlocked = (selectedEntry?.count ?? 0) > 0;
  const selectedCraftCheck = selectedItem
    ? canCraftAntiqueWithShards(state, selectedItem.id)
    : { allowed: false, reason: null };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="antiques-album-title"
      data-testid="antiques-album-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/75"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl bg-[#1f150f] border-2 border-[#c89b3c]/65 shadow-[0_24px_64px_rgba(0,0,0,0.8)] text-[#f5ebd8] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 border-b border-[#c89b3c]/25 bg-[#17100b]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#342214] border border-[#d49b38]/65 flex items-center justify-center text-[#fde047] shrink-0">
              <Archive className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="antiques-album-title"
                className="text-base sm:text-lg font-extrabold text-[#fde68a] truncate"
              >
                ألبوم التحف والمقتنيات
              </h2>
              <p className="text-[11px] sm:text-xs text-[#cbb799] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  المكتشف:{' '}
                  <strong className="text-[#fef08a]">
                    {totalUnlocked}/{ANTIQUE_ITEMS.length}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  المجموعات:{' '}
                  <strong className="text-[#86efac]">
                    {bonuses.completedSetsCount}/{ANTIQUE_COLLECTIONS.length}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  شظايا:{' '}
                  <strong data-testid="antiques-shards-count" className="text-[#f0abfc]">
                    {shards}
                  </strong>
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق ألبوم التحف"
            className="w-9 h-9 rounded-lg bg-[#2c1e16] hover:bg-[#3d291e] border border-[#c89b3c]/35 flex items-center justify-center text-[#f5ebd8] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Active Permanent Bonuses Strip */}
        <div className="px-4 sm:px-5 py-2 bg-[#1a120d] border-b border-[#c89b3c]/20 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
          <span className="font-extrabold text-[#f3cf7a] inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
            بونص التحف الدائم:
          </span>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 tabular-nums">
            <span className="px-2 py-0.5 rounded bg-[#281c14] border border-[#c89b3c]/30 text-[#fde68a] font-bold">
              الدخل {formatBonusPct(bonuses.incomeMultiplier)}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#281c14] border border-[#c89b3c]/30 text-[#86efac] font-bold">
              البقشيش {formatBonusPct(bonuses.tipMultiplier)}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#281c14] border border-[#c89b3c]/30 text-[#93c5fd] font-bold">
              الزباين {formatBonusPct(bonuses.trafficMultiplier)}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#281c14] border border-[#c89b3c]/30 text-[#fdba74] font-bold">
              التحضير {formatBonusPct(bonuses.prepSpeedMultiplier)}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#281c14] border border-[#c89b3c]/30 text-[#f0abfc] font-bold">
              المود +{bonuses.moodBonus}
            </span>
          </div>
        </div>

        {/* Primary View Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-2 bg-[#1f150f] border-b border-[#c89b3c]/20 flex items-center gap-2">
          <button
            type="button"
            data-testid="antiques-tab-album"
            onClick={() => setActiveTab('album')}
            className={`flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'album'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#2a1d15] hover:bg-[#38271c] text-[#f5ebd8] border border-[#c89b3c]/30'
            }`}
          >
            <Archive className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الألبوم والمجموعات ({totalUnlocked}/{ANTIQUE_ITEMS.length})</span>
          </button>

          <button
            type="button"
            data-testid="antiques-tab-crates"
            onClick={() => setActiveTab('crates')}
            className={`relative flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'crates'
                ? 'bg-[#d49b38] text-[#1a110b]'
                : 'bg-[#2a1d15] hover:bg-[#38271c] text-[#f5ebd8] border border-[#c89b3c]/30'
            }`}
          >
            <PackageOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>صناديق التحف والهدايا</span>
            {dailyGiftReady && (
              <span className="px-1.5 py-0.5 rounded bg-[#16a34a] text-white text-[10px] font-extrabold">
                هدية!
              </span>
            )}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-3.5">
          {/* Reveal Banner after crate / gift / craft */}
          {lastReveal && (
            <div
              data-testid="antique-reveal-banner"
              className="p-3.5 rounded-xl bg-[#2d1e12] border-2 border-[#facc15] shadow-[0_8px_24px_rgba(0,0,0,0.5)] flex flex-col sm:flex-row items-start sm:items-center gap-3"
            >
              <div className="relative w-16 h-16 rounded-xl bg-[#1a110b] border border-[#c89b3c]/50 flex items-center justify-center shrink-0 p-1.5">
                <img
                  src={SPRITE_URLS[lastReveal.item.iconSpriteKey]}
                  alt={lastReveal.item.name}
                  className="w-full h-full object-contain"
                />
                <img
                  src={getAntiqueRarityIconUrl(lastReveal.item.rarity)}
                  alt={ANTIQUE_RARITY_META[lastReveal.item.rarity].label}
                  className="w-5 h-5 object-contain absolute -top-1.5 -left-1.5"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${
                      lastReveal.isNew
                        ? 'bg-[#15803d] text-white'
                        : 'bg-[#4c1d95] text-[#f3e8ff]'
                    }`}
                  >
                    {lastReveal.isNew
                      ? '✨ تحفة جديدة في الألبوم!'
                      : `مكرر: +${lastReveal.shardsGained} شظية${
                          lastReveal.tokensGained > 0 ? ` و +${lastReveal.tokensGained} تميّز` : ''
                        }`}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-extrabold ${
                      ANTIQUE_RARITY_META[lastReveal.item.rarity].badgeClass
                    }`}
                  >
                    {ANTIQUE_RARITY_META[lastReveal.item.rarity].label}
                  </span>
                  <span className="text-[11px] text-[#cbb799]">
                    {ANTIQUE_COLLECTIONS_BY_ID[lastReveal.item.collectionId].name}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-extrabold text-[#fef08a]">
                  {lastReveal.item.name}
                </h3>
                <p className="text-xs text-[#eadcc7] mt-0.5 leading-relaxed">
                  {lastReveal.item.story}
                </p>

                {lastReveal.completedCollection && (
                  <p className="mt-1.5 text-xs font-extrabold text-[#86efac]">
                    🏆 مبروك! اكتملت مجموعة «{lastReveal.completedCollection.name}» —{' '}
                    {lastReveal.completedCollection.bonusLabel}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClearReveal}
                aria-label="إخفاء إشعار التحفة"
                className="px-2.5 py-1.5 rounded-lg bg-[#1a110b] hover:bg-[#2a1c13] border border-[#c89b3c]/40 text-xs font-bold text-[#fde68a] shrink-0 cursor-pointer self-end sm:self-center"
              >
                تمام
              </button>
            </div>
          )}

          {activeTab === 'album' ? (
            <>
              {/* 5 Collection Filter Buttons */}
              <div
                role="tablist"
                aria-label="مجموعات التحف"
                className="grid grid-cols-2 sm:grid-cols-5 gap-1.5"
              >
                {ANTIQUE_COLLECTIONS.map((col) => {
                  const prog = getCollectionProgress(state, col.id);
                  const isActive = selectedCollection === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`antique-collection-${col.id}`}
                      onClick={() => {
                        setSelectedCollection(col.id);
                        setSelectedItemId(null);
                      }}
                      className={`px-2.5 py-2 rounded-xl border text-right transition-colors cursor-pointer flex items-center justify-between gap-1.5 ${
                        isActive
                          ? 'bg-[#3d2817] border-[#facc15] text-[#fef08a]'
                          : 'bg-[#261a12] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
                      }`}
                    >
                      <span className="text-xs font-extrabold truncate">{col.shortLabel}</span>
                      <span
                        className={`text-[11px] font-extrabold tabular-nums shrink-0 inline-flex items-center gap-0.5 ${
                          prog.completed ? 'text-[#4ade80]' : 'text-[#cbb799]'
                        }`}
                      >
                        {prog.completed && <CheckCircle2 className="w-3 h-3" aria-hidden="true" />}
                        {prog.unlocked}/{prog.total}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Collection Set Bonus Progress Card */}
              <div className="p-3 rounded-xl bg-[#271b13] border border-[#c89b3c]/40 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#1a110b] border border-[#c89b3c]/40 p-1 flex items-center justify-center shrink-0">
                      <img
                        src={SPRITE_URLS[activeCollectionCfg.iconSpriteKey]}
                        alt={activeCollectionCfg.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-[#fde68a] truncate">
                        {activeCollectionCfg.name}
                      </h3>
                      <p className="text-[11px] text-[#cbb799] truncate">
                        {activeCollectionCfg.subtitle}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold inline-flex items-center gap-1.5 ${
                      activeCollectionProgress.completed
                        ? 'bg-[#14532d]/80 border-[#4ade80] text-[#bbf7d0]'
                        : 'bg-[#1d140e] border-[#c89b3c]/35 text-[#fde68a]'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
                    <span>{activeCollectionCfg.bonusLabel}</span>
                    {activeCollectionProgress.completed && <span>(مفعّل)</span>}
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-[#140d09] border border-[#c89b3c]/25 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      activeCollectionProgress.completed ? 'bg-[#4ade80]' : 'bg-[#facc15]'
                    }`}
                    style={{
                      width: `${Math.round(
                        (activeCollectionProgress.unlocked /
                          Math.max(1, activeCollectionProgress.total)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Selected Item Detail / Story Drawer */}
              {selectedItem && (
                <div
                  data-testid="antique-detail-card"
                  className="p-3.5 rounded-xl bg-[#18100b] border border-[#d49b38]/55 flex flex-col sm:flex-row items-start sm:items-center gap-3"
                >
                  <div className="relative w-16 h-16 rounded-xl bg-[#271b13] border border-[#c89b3c]/45 flex items-center justify-center shrink-0 p-1.5">
                    <img
                      src={SPRITE_URLS[selectedItem.iconSpriteKey]}
                      alt={selectedItem.name}
                      className={`w-full h-full object-contain ${
                        selectedUnlocked ? '' : 'opacity-35 grayscale'
                      }`}
                    />
                    <img
                      src={getAntiqueRarityIconUrl(selectedItem.rarity)}
                      alt={ANTIQUE_RARITY_META[selectedItem.rarity].label}
                      className="w-5 h-5 object-contain absolute -top-1.5 -left-1.5"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-sm font-extrabold text-[#fef08a]">
                        {selectedItem.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-extrabold ${
                          ANTIQUE_RARITY_META[selectedItem.rarity].badgeClass
                        }`}
                      >
                        {ANTIQUE_RARITY_META[selectedItem.rarity].label}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#2a1d14] text-[10px] font-bold text-[#cbb799]">
                        المصدر: {ANTIQUE_SOURCE_LABELS[selectedItem.source]}
                      </span>
                      {selectedUnlocked && (
                        <span className="px-2 py-0.5 rounded bg-[#14532d]/70 text-[10px] font-extrabold text-[#86efac] tabular-nums">
                          مملوك ×{selectedEntry?.count ?? 1}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#eadcc7] leading-relaxed">
                      {selectedUnlocked ? selectedItem.story : `💡 طريقة الفتح: ${selectedItem.sourceHint}`}
                    </p>
                  </div>

                  {!selectedUnlocked && (
                    <button
                      type="button"
                      data-testid="craft-antique-btn"
                      disabled={!selectedCraftCheck.allowed}
                      onClick={() => onCraftWithShards(selectedItem.id)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                        selectedCraftCheck.allowed
                          ? 'bg-[#a855f7] hover:bg-[#c084fc] text-white cursor-pointer'
                          : 'bg-[#2a1e17] text-[#8d7b67] border border-[#c89b3c]/20 cursor-not-allowed'
                      }`}
                    >
                      <Hammer className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>اصنع ({ANTIQUE_SHARD_CRAFT_COST} شظية)</span>
                    </button>
                  )}
                </div>
              )}

              {/* 11-Item Collection Grid */}
              <div
                data-testid="antiques-items-grid"
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2"
              >
                {collectionItems.map((item) => {
                  const entry = unlockedMap[item.id];
                  const isUnlocked = (entry?.count ?? 0) > 0;
                  const isSelected = selectedItem?.id === item.id;
                  const rarityMeta = ANTIQUE_RARITY_META[item.rarity];

                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`antique-card-${item.id}`}
                      onClick={() => setSelectedItemId(item.id)}
                      className={`relative p-2.5 rounded-xl border text-right transition-colors cursor-pointer flex flex-col items-center gap-1.5 ${
                        isSelected
                          ? 'bg-[#362417] border-[#facc15] ring-1 ring-[#facc15]/60'
                          : isUnlocked
                          ? `bg-[#261a12] hover:bg-[#312217] ${rarityMeta.borderClass}`
                          : 'bg-[#1a120d] hover:bg-[#231811] border-[#c89b3c]/20'
                      }`}
                    >
                      <img
                        src={getAntiqueRarityIconUrl(item.rarity)}
                        alt={rarityMeta.label}
                        className="w-4 h-4 object-contain absolute top-2 left-2"
                      />

                      {isUnlocked ? (
                        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-[#14532d]/85 text-[10px] font-extrabold text-[#bbf7d0] tabular-nums">
                          ×{entry.count}
                        </span>
                      ) : (
                        <span className="absolute top-2 right-2 text-[#8d7b67]">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      )}

                      <div className="w-12 h-12 mt-2 flex items-center justify-center">
                        <img
                          src={SPRITE_URLS[item.iconSpriteKey]}
                          alt={item.name}
                          className={`w-full h-full object-contain ${
                            isUnlocked ? '' : 'opacity-30 grayscale'
                          }`}
                        />
                      </div>

                      <div className="w-full text-center">
                        <div
                          className={`text-xs font-extrabold leading-snug line-clamp-2 ${
                            isUnlocked ? 'text-[#fef08a]' : 'text-[#a3927d]'
                          }`}
                        >
                          {item.name}
                        </div>
                        <div className="text-[10px] text-[#9b8974] mt-0.5 truncate">
                          {isUnlocked ? rarityMeta.label : ANTIQUE_SOURCE_LABELS[item.source]}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            /* Crates & Daily Gift Tab */
            <div className="flex flex-col gap-3">
              {/* Top Row: Daily Free Gift + Opt-In Ad Free Crate */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#271b13] border border-[#4ade80]/50 flex flex-col justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#86efac]">
                      <Gift className="w-4 h-4" aria-hidden="true" />
                      <span>هدية اليوم من جيران الشارع</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#fef08a] mt-1">
                      تحفة يومية مجانية تماماً
                    </h3>
                    <p className="text-xs text-[#cbb799] mt-0.5">
                      كل يوم جديد في القهوة لك هدية تحفة مجانية من غير أي تكلفة — بتكبر مجموعتك!
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid="claim-daily-antique-gift"
                    disabled={!dailyGiftReady}
                    onClick={onClaimDailyGift}
                    className={`min-h-[44px] w-full px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
                      dailyGiftReady
                        ? 'bg-[#4ade80] hover:bg-[#86efac] text-[#0e1f14] cursor-pointer'
                        : 'bg-[#1c130e] text-[#8d7b67] border border-[#c89b3c]/20 cursor-not-allowed'
                    }`}
                  >
                    {dailyGiftReady
                      ? '🎁 استلم هدية اليوم المجانية'
                      : `استلمتها في اليوم ${state.dayNumber} — ترجع بكرة!`}
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-[#271b13] border border-[#facc15]/50 flex flex-col justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#fde047]">
                      <PlayCircle className="w-4 h-4" aria-hidden="true" />
                      <span>عرض اختياري (سوق العتبة)</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#fef08a] mt-1">
                      صندوق سوق العتبة مجاناً
                    </h3>
                    <p className="text-xs text-[#cbb799] mt-0.5">
                      افتح صندوق سوق العتبة مجاناً باختيارك بنسبة عالية للتحف النادرة والملحمية.
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid="ad-free-antique-crate"
                    disabled={!adCheck.allowed}
                    onClick={onRequestFreeCrateAd}
                    className={`min-h-[44px] w-full px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
                      adCheck.allowed
                        ? 'bg-[#facc15] hover:bg-[#fde047] text-[#1a110b] cursor-pointer'
                        : 'bg-[#1c130e] text-[#8d7b67] border border-[#c89b3c]/20 cursor-not-allowed'
                    }`}
                  >
                    {adCheck.allowed
                      ? '🎬 افتح صندوق العتبة مجاناً (اختياري)'
                      : adCheck.reason ?? 'العرض في استراحة'}
                  </button>
                </div>
              </div>

              {/* 3 Antique Crates */}
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#fde68a]">
                  صناديق التحف والأنتيكات
                </h3>
                <span className="text-xs text-[#cbb799] tabular-nums">
                  فتحت {cratesOpened} صندوق · معاك {Math.round(state.money).toLocaleString('ar-EG')} ج و{' '}
                  {state.rareTokens ?? 0} تميّز
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ANTIQUE_CRATES.map((crate) => {
                  const moneyCheck = canOpenAntiqueCrate(state, crate.id, 'money');
                  const tokenCheck = canOpenAntiqueCrate(state, crate.id, 'tokens');

                  return (
                    <div
                      key={crate.id}
                      className="p-3.5 rounded-xl bg-[#251911] border border-[#c89b3c]/45 flex flex-col justify-between gap-3"
                    >
                      <div className="flex flex-col items-center text-center gap-1.5">
                        <div className="w-16 h-16 rounded-xl bg-[#18100b] border border-[#c89b3c]/35 p-2 flex items-center justify-center">
                          <img
                            src={SPRITE_URLS[crate.iconSpriteKey]}
                            alt={crate.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <h4 className="text-sm font-extrabold text-[#fef08a]">{crate.name}</h4>
                        <p className="text-[11px] text-[#cbb799] leading-relaxed">
                          {crate.subtitle}
                        </p>

                        <div className="flex flex-wrap items-center justify-center gap-1 text-[10px] font-bold tabular-nums mt-1">
                          {crate.weights.common > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#3b2d22] text-[#e7d7bf]">
                              عادي {crate.weights.common}%
                            </span>
                          )}
                          {crate.weights.rare > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#123346] text-[#93c5fd]">
                              نادر {crate.weights.rare}%
                            </span>
                          )}
                          {crate.weights.epic > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#3b153c] text-[#f0abfc]">
                              ملحمي {crate.weights.epic}%
                            </span>
                          )}
                          {crate.weights.legendary > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#452b0d] text-[#fde047]">
                              أسطوري {crate.weights.legendary}%
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          data-testid={`open-crate-${crate.id}`}
                          disabled={!moneyCheck.allowed}
                          onClick={() => onOpenCrate(crate.id, 'money')}
                          className={`min-h-[40px] w-full px-3 py-2 rounded-xl text-xs font-extrabold transition-colors tabular-nums ${
                            moneyCheck.allowed
                              ? 'bg-[#d49b38] hover:bg-[#e5ae49] text-[#1a110b] cursor-pointer'
                              : 'bg-[#1a120d] text-[#8d7b67] border border-[#c89b3c]/20 cursor-not-allowed'
                          }`}
                        >
                          افتح بـ {crate.moneyCost.toLocaleString('ar-EG')} ج
                        </button>

                        {crate.tokenCost > 0 && (
                          <button
                            type="button"
                            data-testid={`open-crate-tokens-${crate.id}`}
                            disabled={!tokenCheck.allowed}
                            onClick={() => onOpenCrate(crate.id, 'tokens')}
                            className={`min-h-[38px] w-full px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors tabular-nums ${
                              tokenCheck.allowed
                                ? 'bg-[#3b2416] hover:bg-[#4e301d] border border-[#facc15]/60 text-[#fef08a] cursor-pointer'
                                : 'bg-[#1a120d] text-[#8d7b67] border border-[#c89b3c]/15 cursor-not-allowed'
                            }`}
                          >
                            أو بـ {crate.tokenCost} تميّز
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-[#18100b] border border-[#c89b3c]/25 text-xs text-[#cbb799] leading-relaxed">
                💡 <strong className="text-[#fde68a]">نصيحة المعلم:</strong> أي تحفة مكررة تتحوّل فوراً
                لـ <strong className="text-[#f0abfc]">شظايا تحف</strong> وتميّز. جمع{' '}
                <strong className="text-[#f0abfc]">{ANTIQUE_SHARD_CRAFT_COST} شظية</strong> واصنع أي تحفة
                مقفولة بنفسك من الألبوم! وكمان بتكسب تحف من الضيوف المشاهير والمهمات والهدايا.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
