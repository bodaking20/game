import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Film,
  FlaskConical,
  Lock,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  canStartResearch,
  getResearchBonuses,
  getResearchById,
  RESEARCH_BRANCH_ORDER,
  RESEARCH_BRANCHES,
  RESEARCH_NODES,
} from '../game/research';
import { getActiveBranchSpecialization } from '../game/specializations';
import type { PersistentGameState, ResearchBranchId } from '../game/types';

interface ResearchModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onStartResearch: (researchId: string) => void;
  adsEnabled?: boolean;
  dailyAdRemaining?: number;
  onRequestSpeedupResearchAd?: () => void;
  onAdOpportunityShown?: () => void;
}

export const ResearchModal: React.FC<ResearchModalProps> = ({
  state,
  onClose,
  onStartResearch,
  adsEnabled = false,
  dailyAdRemaining = 0,
  onRequestSpeedupResearchAd,
  onAdOpportunityShown,
}) => {
  const [activeBranch, setActiveBranch] = useState<ResearchBranchId>('kitchen');
  const resState = state.research;
  const completedIds = resState?.completedIds ?? [];
  const activeJob = resState?.activeJob ?? null;
  const activeNode = activeJob ? getResearchById(activeJob.researchId) : null;
  const bonuses = getResearchBonuses(state);
  const spec = getActiveBranchSpecialization(state);
  const canSpeedupJob = Boolean(activeJob && activeJob.remainingSeconds > 5);
  const loggedJobIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (canSpeedupJob && activeJob && loggedJobIdRef.current !== activeJob.researchId) {
      loggedJobIdRef.current = activeJob.researchId;
      onAdOpportunityShown?.();
    }
  }, [activeJob, canSpeedupJob, onAdOpportunityShown]);

  const branchNodes = RESEARCH_NODES.filter((n) => n.branch === activeBranch).sort(
    (a, b) => a.tier - b.tier
  );

  const activeProgressPct =
    activeJob && activeJob.durationSeconds > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((activeJob.durationSeconds - activeJob.remainingSeconds) / activeJob.durationSeconds) * 100)
          )
        )
      : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="شجرة الأبحاث والتطوير"
      data-testid="research-modal"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold text-[#fde68a] flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#38bdf8] shrink-0" aria-hidden="true" />
              <span>شجرة الأبحاث والتطوير</span>
            </h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              أبحاث بفلوس ومؤقتات منفصلة عن المواهب — ٢١ تطوير على ٣ فروع تفتح وصفات ومعدات جديدة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق شجرة الأبحاث"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto ahwa-scroll space-y-4">
          {/* Overview Stats & Active Research Timer */}
          <div className="p-3.5 rounded-xl bg-[#1a120d] border border-[#c89b3c]/30 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[#cbb799]">
                  الخزنة:{' '}
                  <strong className="text-[#fde68a] tabular-nums">
                    {Math.round(state.money).toLocaleString('ar-EG')} ج
                  </strong>
                </span>
                <span className="text-[#c89b3c]/30" aria-hidden="true">·</span>
                <span className="text-[#cbb799]">
                  المكتمل:{' '}
                  <strong data-testid="research-completed-count" className="text-[#4ade80] tabular-nums">
                    {completedIds.length} / {RESEARCH_NODES.length}
                  </strong>
                </span>
                {spec.researchSpeedMultiplier > 1 && (
                  <>
                    <span className="text-[#c89b3c]/30" aria-hidden="true">·</span>
                    <span className="text-[#c4b5fd] font-bold">
                      تخصص {spec.shortLabel}: سرعة الأبحاث +{Math.round((spec.researchSpeedMultiplier - 1) * 100)}%
                    </span>
                  </>
                )}
              </div>
              <div className="text-[11px] text-[#cbb799]">
                وصفات مفتوحة: <strong className="text-[#fde68a]">{bonuses.unlockedRecipes.length}</strong> · معدات:{' '}
                <strong className="text-[#93c5fd]">{bonuses.unlockedEquipment.length}</strong>
              </div>
            </div>

            {activeJob && activeNode ? (
              <div
                data-testid="active-research-banner"
                className="p-3 rounded-lg bg-[#162735] border border-[#38bdf8]/60 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-extrabold text-[#e0f2fe]">
                    <Clock className="w-4 h-4 text-[#38bdf8] shrink-0" aria-hidden="true" />
                    <span>جاري البحث الآن: {activeNode.name}</span>
                  </div>
                  <span
                    data-testid="active-research-remaining"
                    className="text-xs font-extrabold text-[#7dd3fc] tabular-nums whitespace-nowrap"
                  >
                    باقي {Math.ceil(activeJob.remainingSeconds)} ث
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#0c1924] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#38bdf8] transition-all"
                    style={{ width: `${activeProgressPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-[#bae6fd]">{activeNode.effectSummary}</div>
                  {adsEnabled && dailyAdRemaining > 0 && canSpeedupJob && onRequestSpeedupResearchAd && (
                    <button
                      type="button"
                      data-testid="research-speedup-ad-btn"
                      onClick={onRequestSpeedupResearchAd}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-[#174837] hover:bg-[#1f5e48] border border-[#4ade80]/60 text-[#dcfce7] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Film className="w-3.5 h-3.5 text-[#fde047]" aria-hidden="true" />
                      <span>تسريع ٥٠٪ (إعلان اختياري)</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-[11.5px] text-[#a99375]">
                اختار أي بحث متاح تحت عشان يبدأ فوراً — المؤقت شغال حتى وأنت بتلعب أو قافل اللعبة!
              </div>
            )}
          </div>

          {/* 3 Branch Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#18100b] border border-[#c89b3c]/25">
            {RESEARCH_BRANCH_ORDER.map((bId) => {
              const meta = RESEARCH_BRANCHES[bId];
              const isSelected = activeBranch === bId;
              const doneInBranch = RESEARCH_NODES.filter(
                (n) => n.branch === bId && completedIds.includes(n.id)
              ).length;
              const totalInBranch = RESEARCH_NODES.filter((n) => n.branch === bId).length;
              return (
                <button
                  key={bId}
                  type="button"
                  data-testid={`research-branch-${bId}`}
                  onClick={() => setActiveBranch(bId)}
                  className={`py-2 px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 ${
                    isSelected
                      ? 'bg-[#d49b38] text-[#1a110b]'
                      : 'text-[#cbb799] hover:text-[#fff4de]'
                  }`}
                >
                  <span aria-hidden="true">{meta.icon}</span>
                  <span className="truncate">{meta.name}</span>
                  <span className="text-[10px] opacity-80 tabular-nums">
                    ({doneInBranch}/{totalInBranch})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Branch Subtitle */}
          <p className="text-xs text-[#cbb799]">
            {RESEARCH_BRANCHES[activeBranch].icon} {RESEARCH_BRANCHES[activeBranch].subtitle}
          </p>

          {/* 7 Tiered Research Nodes */}
          <div className="space-y-2.5">
            {branchNodes.map((node) => {
              const isCompleted = completedIds.includes(node.id);
              const isRunning = activeJob?.researchId === node.id;
              const check = canStartResearch(state, node.id);

              return (
                <div
                  key={node.id}
                  data-testid={`research-node-${node.id}`}
                  className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-colors ${
                    isCompleted
                      ? 'bg-[#173025] border-[#4ade80]/55'
                      : isRunning
                      ? 'bg-[#172836] border-[#38bdf8]/75'
                      : check.allowed
                      ? 'bg-[#2b1e16] border-[#d49b38]/55'
                      : 'bg-[#1c130e] border-[#c89b3c]/20'
                  }`}
                >
                  <div className="flex-1 min-w-[210px] space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-[#cbb799] tabular-nums">
                        مستوى {node.tier}
                      </span>
                      <span className="text-[#c89b3c]/40" aria-hidden="true">·</span>
                      <h4 className="text-sm font-extrabold text-[#fff4de]">{node.name}</h4>
                      {node.effect.unlocksRecipeLabel && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#fde68a]">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          وصفة: {node.effect.unlocksRecipeLabel}
                        </span>
                      )}
                      {node.effect.unlocksEquipmentLabel && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#7dd3fc]">
                          <Wrench className="w-3 h-3" aria-hidden="true" />
                          معدة: {node.effect.unlocksEquipmentLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#cbb799]">{node.description}</p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-bold text-[#86efac]">{node.effectSummary}</span>
                      <span className="text-[#c89b3c]/35" aria-hidden="true">·</span>
                      <span className="text-[#e7d6bd] tabular-nums">
                        المدة: {node.durationSeconds} ثانية
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#86efac] whitespace-nowrap">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        مكتمل ✓
                      </span>
                    ) : isRunning ? (
                      <span className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#0c1d2b] border border-[#38bdf8]/60 text-xs font-extrabold text-[#7dd3fc] tabular-nums whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        باقي {Math.ceil(activeJob.remainingSeconds)}ث
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-testid={`start-research-${node.id}`}
                        disabled={!check.allowed}
                        onClick={() => onStartResearch(node.id)}
                        className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                          check.allowed
                            ? 'bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] cursor-pointer'
                            : 'bg-[#35261d] text-[#8d7a64] cursor-not-allowed'
                        }`}
                      >
                        {!check.allowed && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>
                          {check.allowed
                            ? `ابدأ (${node.cost.toLocaleString('ar-EG')} ج)`
                            : check.reason ?? `${node.cost.toLocaleString('ar-EG')} ج`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
