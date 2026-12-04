import React, { useState } from 'react';
import {
  Award,
  Check,
  ClipboardList,
  Clock,
  Coffee,
  FileSignature,
  Flame,
  MapPin,
  PackageCheck,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { checkAdAvailability } from '../game/adService';
import { MENU_CONFIG } from '../game/config';
import {
  getBoardStreakMultiplier,
  getNeighborhoodBoardBonuses,
  getNextNeighborhoodLoyaltyRank,
  getPrepareTrayCost,
  getSupplyContractById,
  isActiveContractReady,
  isBoardOrderReady,
  NEIGHBORHOOD_LOYALTY_RANKS,
  SUPPLY_CONTRACTS,
} from '../game/neighborhoodBoard';
import { getMenuSpriteUrl } from '../game/sprites';
import type { NeighborhoodBoardOrder, PersistentGameState } from '../game/types';

interface NeighborhoodBoardModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onPrepareTray: (orderId: string) => void;
  onDeliverOrder: (orderId: string) => void;
  onDeclineOrder: (orderId: string) => void;
  onRequestCompleteOrderAd: (order: NeighborhoodBoardOrder) => void;
  onStartContract: (contractId: string) => void;
  onClaimContract: () => void;
  onRequestDoubleContractAd: (estimatedMoney: number, estimatedTokens: number) => void;
}

type BoardTab = 'orders' | 'contracts' | 'ranks';

function formatTimer(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : 0;
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const NeighborhoodBoardModal: React.FC<NeighborhoodBoardModalProps> = ({
  state,
  onClose,
  onPrepareTray,
  onDeliverOrder,
  onDeclineOrder,
  onRequestCompleteOrderAd,
  onStartContract,
  onClaimContract,
  onRequestDoubleContractAd,
}) => {
  const [activeTab, setActiveTab] = useState<BoardTab>('orders');
  const board = state.neighborhoodBoard;
  const bonuses = getNeighborhoodBoardBonuses(state);
  const currentRank = bonuses.rank;
  const nextRank = getNextNeighborhoodLoyaltyRank(board?.deliveryScore ?? 0);
  const streakMult = getBoardStreakMultiplier(board?.streak ?? 0);
  const adAvailability = checkAdAvailability(state.adState, Date.now());

  const readyOrdersCount = (board?.orders ?? []).filter(isBoardOrderReady).length;
  const contractReady = isActiveContractReady(state);
  const activeContractCfg = board?.activeContract
    ? getSupplyContractById(board.activeContract.contractId)
    : undefined;

  const difficultyMeta: Record<
    NeighborhoodBoardOrder['difficulty'],
    { label: string; badgeClass: string }
  > = {
    easy: {
      label: 'طلب سريع',
      badgeClass: 'bg-[#14532d] border-[#4ade80]/60 text-[#bbf7d0]',
    },
    medium: {
      label: 'طلب دسم',
      badgeClass: 'bg-[#3f2a0d] border-[#facc15]/60 text-[#fde047]',
    },
    hard: {
      label: 'صينية كبيرة',
      badgeClass: 'bg-[#451a14] border-[#f87171]/70 text-[#fecaca]',
    },
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="neighborhood-board-title"
      data-testid="neighborhood-board-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/75"
    >
      <div className="w-full max-w-4xl max-h-[91vh] overflow-hidden rounded-2xl bg-[#1f150f] border-2 border-[#c89b3c]/70 shadow-[0_24px_64px_rgba(0,0,0,0.85)] text-[#f5ebd8] flex flex-col">
        {/* Header */}
        <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 border-b border-[#c89b3c]/30 bg-gradient-to-l from-[#362212] via-[#271911] to-[#1d130d] flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#2d1d12] border-2 border-[#facc15]/70 flex items-center justify-center text-xl sm:text-2xl shrink-0"
                aria-hidden="true"
              >
                📋
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2
                    id="neighborhood-board-title"
                    className="text-sm sm:text-lg font-extrabold text-[#fef08a] leading-tight whitespace-nowrap"
                  >
                    لوحة طلبات الحي
                  </h2>
                  <span
                    data-testid="board-loyalty-rank-badge"
                    className="px-2 py-0.5 rounded-md bg-[#1a110b] border border-[#facc15]/45 text-[10px] sm:text-[10.5px] font-extrabold text-[#fde68a] whitespace-nowrap"
                  >
                    {currentRank.badge} {currentRank.title}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#d7c4a5] mt-0.5 leading-snug">
                  وصّل صواني للمحلات والجيران واربط عقود توريد أسبوعية تكبّر اسم القهوة!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div
                data-testid="board-streak-badge"
                className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg bg-[#2e1b10] border border-[#fb923c]/60 text-xs font-extrabold text-[#fed7aa] items-center gap-1 tabular-nums whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5 text-[#fb923c]" aria-hidden="true" />
                <span>سلسلة {board?.streak ?? 0} (×{streakMult})</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق لوحة طلبات الحي"
                className="w-9 h-9 rounded-lg bg-[#2c1e16] hover:bg-[#3d291e] border border-[#c89b3c]/40 flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-3 sm:grid-cols-3 gap-2 text-[10.5px] sm:text-[11px] bg-[#160f0a]/80 px-2.5 sm:px-3 py-2 rounded-xl border border-[#c89b3c]/25">
            <div className="flex items-center justify-between gap-1 whitespace-nowrap">
              <span className="text-[#cbb799]">مُسلّمة:</span>
              <span data-testid="board-total-delivered" className="font-extrabold text-[#fde68a] tabular-nums">
                {board?.totalDelivered ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between gap-1 border-r border-[#c89b3c]/20 pr-2 whitespace-nowrap">
              <span className="text-[#cbb799] sm:hidden">سلسلة:</span>
              <span className="text-[#cbb799] hidden sm:inline">عائد التوصيل:</span>
              <span className="font-extrabold text-[#fed7aa] sm:hidden tabular-nums">
                🔥 {board?.streak ?? 0} (×{streakMult})
              </span>
              <span className="font-extrabold text-[#86efac] hidden sm:inline tabular-nums">
                +{currentRank.payoutBonusPct}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-1 border-r border-[#c89b3c]/20 pr-2 whitespace-nowrap">
              <span className="text-[#cbb799]">عقود:</span>
              <span data-testid="board-total-contracts" className="font-extrabold text-[#e9d5ff] tabular-nums">
                {board?.totalContractsCompleted ?? 0}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="أقسام لوحة طلبات الحي"
          className="px-3 sm:px-5 pt-2 pb-2 bg-[#1a110c] border-b border-[#c89b3c]/20 grid grid-cols-3 gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            data-testid="board-tab-orders"
            onClick={() => setActiveTab('orders')}
            className={`px-1.5 sm:px-2 py-2 rounded-xl border-2 text-[11px] sm:text-sm font-extrabold flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#362417] border-[#facc15] text-[#fef08a]'
                : 'bg-[#241811] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0 hidden sm:block" aria-hidden="true" />
            <span>طلبات الحي</span>
            {readyOrdersCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#22c55e] text-[#052e16] text-[10px] font-extrabold tabular-nums">
                {readyOrdersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'contracts'}
            data-testid="board-tab-contracts"
            onClick={() => setActiveTab('contracts')}
            className={`px-1.5 sm:px-2 py-2 rounded-xl border-2 text-[11px] sm:text-sm font-extrabold flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'contracts'
                ? 'bg-[#362417] border-[#facc15] text-[#fef08a]'
                : 'bg-[#241811] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
            }`}
          >
            <FileSignature className="w-3.5 h-3.5 shrink-0 hidden sm:block" aria-hidden="true" />
            <span>عقود التوريد</span>
            {contractReady && (
              <span className="px-1.5 py-0.5 rounded bg-[#22c55e] text-[#052e16] text-[10px] font-extrabold">
                جاهز
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ranks'}
            data-testid="board-tab-ranks"
            onClick={() => setActiveTab('ranks')}
            className={`px-1.5 sm:px-2 py-2 rounded-xl border-2 text-[11px] sm:text-sm font-extrabold flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'ranks'
                ? 'bg-[#362417] border-[#facc15] text-[#fef08a]'
                : 'bg-[#241811] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
            }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0 hidden sm:block" aria-hidden="true" />
            <span>رتب المورّد</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-3.5">
          {activeTab === 'orders' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(board?.orders ?? []).map((order) => {
                  const ready = isBoardOrderReady(order);
                  const diff = difficultyMeta[order.difficulty];
                  const trayCost = getPrepareTrayCost(order);
                  const canAffordTray = state.money >= trayCost;
                  const estimatedCash = Math.round(
                    order.rewardMoney * streakMult * bonuses.payoutMultiplier
                  );

                  return (
                    <div
                      key={order.id}
                      data-testid={`board-order-card-${order.id}`}
                      className={`p-3.5 rounded-xl border-2 flex flex-col justify-between gap-2.5 ${
                        ready
                          ? 'bg-[#1a3120] border-[#4ade80]'
                          : 'bg-[#251912] border-[#c89b3c]/35'
                      }`}
                    >
                      <div className="flex flex-col gap-2">
                        {/* Client Header */}
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-9 h-9 rounded-lg bg-[#160f0a] border border-[#c89b3c]/35 flex items-center justify-center text-lg shrink-0"
                              aria-hidden="true"
                            >
                              {order.badge || '☕'}
                            </span>
                            <div className="min-w-0">
                              <h3 className="text-xs sm:text-sm font-extrabold text-[#fef08a] leading-snug">
                                {order.clientName}
                              </h3>
                              <span className="text-[10.5px] text-[#cbb799] inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-[#d49b38]" aria-hidden="true" />
                                {order.locationHint || 'أهل الحي'}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold whitespace-nowrap shrink-0 ${diff.badgeClass}`}
                          >
                            {diff.label}
                          </span>
                        </div>

                        {order.greeting && (
                          <p className="text-[11px] text-[#e8d9c0]/90 bg-[#19110c] px-2.5 py-1.5 rounded-lg border border-[#c89b3c]/20 leading-relaxed">
                            «{order.greeting}»
                          </p>
                        )}

                        {/* Requirements List */}
                        <div className="flex flex-col gap-1.5">
                          {order.requirements.map((req) => {
                            const menuCfg = MENU_CONFIG[req.itemId];
                            const pct = Math.min(
                              100,
                              Math.round((req.progress / Math.max(1, req.target)) * 100)
                            );
                            const done = req.progress >= req.target;
                            return (
                              <div
                                key={`${order.id}_${req.itemId}`}
                                className="p-2 rounded-lg bg-[#18100b] border border-[#c89b3c]/20 flex flex-col gap-1"
                              >
                                <div className="flex items-center justify-between gap-1.5 text-xs">
                                  <span className="inline-flex items-center gap-1.5 font-bold text-[#f5ebd8] min-w-0">
                                    <img
                                      src={getMenuSpriteUrl(req.itemId)}
                                      alt={menuCfg.name}
                                      className="w-5 h-5 object-contain shrink-0"
                                    />
                                    <span className="truncate">{menuCfg.name}</span>
                                  </span>
                                  <span
                                    className={`font-extrabold tabular-nums shrink-0 ${
                                      done ? 'text-[#4ade80]' : 'text-[#fde68a]'
                                    }`}
                                  >
                                    {req.progress} / {req.target}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-[#2b1e15] overflow-hidden">
                                  <div
                                    className={`h-full transition-all ${
                                      done ? 'bg-[#4ade80]' : 'bg-[#facc15]'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Rewards Preview & Timer */}
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] pt-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 font-extrabold">
                            <span className="text-[#fde047] tabular-nums">
                              +{estimatedCash.toLocaleString('ar-EG')} ج
                            </span>
                            {order.rewardTokens > 0 && (
                              <span className="text-[#d8b4fe] tabular-nums">
                                +{order.rewardTokens} تميّز
                              </span>
                            )}
                            <span className="text-[#86efac] tabular-nums">
                              +{order.rewardRelation} علاقة
                            </span>
                            <span className="text-[#93c5fd] tabular-nums">
                              +{order.rewardSeasonPoints} موسم
                            </span>
                          </div>
                          {!ready && (
                            <span className="inline-flex items-center gap-1 text-[#cbb799] tabular-nums">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              {formatTimer(order.remainingSeconds)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-1.5 pt-1 border-t border-[#c89b3c]/20">
                        {ready ? (
                          <button
                            type="button"
                            data-testid={`deliver-board-order-${order.id}`}
                            onClick={() => onDeliverOrder(order.id)}
                            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#4ade80] hover:bg-[#86efac] text-[#052e16] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <PackageCheck className="w-4 h-4" aria-hidden="true" />
                            <span>سلّم الطلب (+{estimatedCash.toLocaleString('ar-EG')} ج)</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              data-testid={`prepare-board-tray-${order.id}`}
                              disabled={!canAffordTray}
                              onClick={() => onPrepareTray(order.id)}
                              className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                                canAffordTray
                                  ? 'bg-[#facc15] hover:bg-[#fde047] text-[#1a110b] cursor-pointer'
                                  : 'bg-[#1a120d] text-[#8d7b67] border border-[#c89b3c]/20 cursor-not-allowed'
                              }`}
                            >
                              <Coffee className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>حضّر صينية (-{trayCost} ج)</span>
                            </button>

                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                data-testid={`ad-complete-board-order-${order.id}`}
                                disabled={!adAvailability.allowed}
                                onClick={() => onRequestCompleteOrderAd(order)}
                                className={`min-h-[36px] px-2 py-1.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-colors ${
                                  adAvailability.allowed
                                    ? 'bg-[#311f47] hover:bg-[#432a60] border-[#c084fc]/70 text-[#f3e8ff] cursor-pointer'
                                    : 'bg-[#1a120d] border-[#c89b3c]/20 text-[#7c6a58] cursor-not-allowed'
                                }`}
                              >
                                <Tv className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">كمّل بإعلان</span>
                              </button>

                              <button
                                type="button"
                                data-testid={`decline-board-order-${order.id}`}
                                onClick={() => onDeclineOrder(order.id)}
                                className="min-h-[36px] px-2 py-1.5 rounded-xl bg-[#2a1914] hover:bg-[#3f231b] border border-[#f87171]/40 text-[#fca5a5] text-[11px] font-extrabold cursor-pointer transition-colors"
                              >
                                اعتذر
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {(board?.orders?.length ?? 0) < 3 && (
                <div className="p-3 rounded-xl bg-[#18100b] border border-[#c89b3c]/30 text-xs text-[#fde68a] text-center font-bold">
                  ⏳ جاري استقبال طلب جديد من أهل الحي خلال {Math.ceil(board?.refillCooldownSeconds ?? 0)} ثانية...
                </div>
              )}

              <p className="text-[11px] text-[#a9967e] bg-[#18100b] p-2.5 rounded-lg border border-[#c89b3c]/20">
                💡 كل مشروب أو شيشة بتقدمه لزباين القهوة بيتحسب تلقائياً في الطلبات المناسبة هنا، وكمان تقدر تدوس «حضّر صينية» عشان تجهز الطلب بسرعة!
              </p>
            </>
          )}

          {activeTab === 'contracts' && (
            <>
              {board?.activeContract && activeContractCfg ? (
                <div
                  data-testid="active-supply-contract-card"
                  className={`p-4 rounded-xl border-2 flex flex-col gap-3 ${
                    contractReady
                      ? 'bg-[#1a3120] border-[#4ade80]'
                      : 'bg-[#261911] border-[#facc15]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-11 h-11 rounded-xl bg-[#160f0a] border border-[#facc15]/50 flex items-center justify-center text-2xl shrink-0">
                        {activeContractCfg.badge}
                      </span>
                      <div>
                        <span className="text-[10.5px] font-extrabold text-[#fde047]">
                          عقد التوريد الأسبوعي النشط
                        </span>
                        <h3 className="text-sm sm:text-base font-extrabold text-[#fef08a]">
                          {activeContractCfg.title}
                        </h3>
                        <p className="text-xs text-[#cbb799]">{activeContractCfg.clientName}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#160f0a] border border-[#c89b3c]/40 text-xs font-extrabold text-[#fde68a] tabular-nums">
                      {board.activeContract.progress.toLocaleString('ar-EG')} /{' '}
                      {board.activeContract.target.toLocaleString('ar-EG')}
                    </span>
                  </div>

                  <p className="text-xs text-[#e8d9c0]">{activeContractCfg.description}</p>

                  <div className="h-3 rounded-full bg-[#140d09] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        contractReady ? 'bg-[#4ade80]' : 'bg-[#facc15]'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (board.activeContract.progress /
                              Math.max(1, board.activeContract.target)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                    <span className="px-2.5 py-1 rounded-lg bg-[#2e2012] text-[#fde047] tabular-nums">
                      💰 +{Math.round(activeContractCfg.rewardMoney * bonuses.payoutMultiplier).toLocaleString('ar-EG')} ج
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#2b1a3d] text-[#e9d5ff] tabular-nums">
                      ✨ +{activeContractCfg.rewardTokens} تميّز
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#192c24] text-[#86efac] tabular-nums">
                      🤝 +{activeContractCfg.rewardRelation} علاقة الحي
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#1a2538] text-[#93c5fd] tabular-nums">
                      🏆 +{activeContractCfg.rewardSeasonPoints} نقطة موسم
                    </span>
                    {activeContractCfg.rewardCrateId && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#3b2511] text-[#fed7aa]">
                        🏺 + صندوق تحف هدية
                      </span>
                    )}
                  </div>

                  {contractReady ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="claim-contract-normal"
                        onClick={onClaimContract}
                        className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#4ade80] hover:bg-[#86efac] text-[#052e16] text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
                      >
                        سلّم العقد واستلم المكافأة
                      </button>
                      <button
                        type="button"
                        data-testid="claim-contract-ad"
                        disabled={!adAvailability.allowed}
                        onClick={() =>
                          onRequestDoubleContractAd(
                            Math.round(activeContractCfg.rewardMoney * bonuses.payoutMultiplier),
                            activeContractCfg.rewardTokens
                          )
                        }
                        className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          adAvailability.allowed
                            ? 'bg-[#a855f7] hover:bg-[#c084fc] border-[#e9d5ff]/50 text-white cursor-pointer'
                            : 'bg-[#1a120d] border-[#c89b3c]/20 text-[#7c6a58] cursor-not-allowed'
                        }`}
                      >
                        <Tv className="w-4 h-4" aria-hidden="true" />
                        <span>×٢ مكافأة بإعلان</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#cbb799]">
                      كل الطلبات اللي بتخدمها في القهوة بتتجمع تلقائياً في العقد لحد ما يكتمل!
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <div className="text-xs sm:text-sm font-extrabold text-[#fde68a]">
                    ✍️ اختار عقد توريد أسبوعي لقهوة المعلم:
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {SUPPLY_CONTRACTS.map((c) => {
                      const scaledCash = Math.round(c.rewardMoney * bonuses.payoutMultiplier);
                      return (
                        <div
                          key={c.id}
                          data-testid={`contract-option-${c.id}`}
                          className="p-3.5 rounded-xl bg-[#251912] border border-[#c89b3c]/35 flex flex-col justify-between gap-2.5"
                        >
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl" aria-hidden="true">
                                {c.badge}
                              </span>
                              <div>
                                <h4 className="text-xs sm:text-sm font-extrabold text-[#fef08a] leading-snug">
                                  {c.title}
                                </h4>
                                <span className="text-[10.5px] text-[#cbb799]">{c.clientName}</span>
                              </div>
                            </div>
                            <p className="text-[11px] text-[#e8d9c0] leading-relaxed">
                              {c.description}
                            </p>
                            <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold pt-1">
                              <span className="text-[#fde047] tabular-nums">
                                +{scaledCash.toLocaleString('ar-EG')} ج
                              </span>
                              <span className="text-[#d8b4fe] tabular-nums">
                                +{c.rewardTokens} تميّز
                              </span>
                              <span className="text-[#86efac] tabular-nums">
                                +{c.rewardRelation} علاقة
                              </span>
                              {c.rewardCrateId && (
                                <span className="text-[#fed7aa]">🏺 صندوق تحف</span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid={`start-contract-${c.id}`}
                            onClick={() => onStartContract(c.id)}
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#1a110b] text-xs font-extrabold cursor-pointer transition-colors"
                          >
                            وقّع العقد دلوقتي
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'ranks' && (
            <div className="flex flex-col gap-3">
              <div className="p-3.5 rounded-xl bg-[#271911] border border-[#facc15]/50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#cbb799]">رتبتك الحالية كمورّد للحي</div>
                  <div className="text-base font-extrabold text-[#fef08a] mt-0.5">
                    {currentRank.badge} {currentRank.title}
                  </div>
                </div>
                <div className="text-left">
                  <div className="text-xs font-extrabold text-[#86efac] tabular-nums">
                    نقاط التوريد: {board?.deliveryScore ?? 0}
                  </div>
                  <div className="text-[11px] text-[#cbb799]">
                    {nextRank
                      ? `فاضل ${Math.max(0, nextRank.minScore - (board?.deliveryScore ?? 0))} نقطة لـ «${nextRank.title}»`
                      : 'وصلت لأعلى رتبة توريد في المحروسة!'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {NEIGHBORHOOD_LOYALTY_RANKS.map((r) => {
                  const unlocked = (board?.deliveryScore ?? 0) >= r.minScore;
                  const isCurrent = currentRank.rank === r.rank;
                  return (
                    <div
                      key={r.rank}
                      className={`p-3 rounded-xl border flex flex-col gap-1.5 ${
                        isCurrent
                          ? 'bg-[#2e2012] border-[#facc15]'
                          : unlocked
                          ? 'bg-[#1a2c1e] border-[#4ade80]/45'
                          : 'bg-[#19110c] border-[#c89b3c]/20 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-extrabold text-[#fef08a]">
                          {r.badge} {r.title}
                        </span>
                        {unlocked ? (
                          <Check className="w-4 h-4 text-[#4ade80]" aria-hidden="true" />
                        ) : (
                          <span className="text-[10.5px] font-bold text-[#cbb799] tabular-nums">
                            {r.minScore} نقطة
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#e8d9c0] flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#facc15]" aria-hidden="true" />
                          +{r.payoutBonusPct}% عائد طلبات وعقود الحي
                        </span>
                        <span>• +{r.tipBonusPct}% بقشيش دائم في القهوة</span>
                        {r.prepSpeedBonusPct > 0 && (
                          <span>• +{r.prepSpeedBonusPct}% سرعة تحضير النصبة</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
