import React, { useMemo, useState } from 'react';
import {
  Award,
  Clock,
  Coins,
  Compass,
  Crown,
  Eye,
  Flame,
  Handshake,
  Lock,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  canRespecTalents,
  canUpgradeTalentNode,
  getActiveKeystoneNode,
  getBranchMaxPoints,
  getBranchSpentPoints,
  getNodesInBranch,
  getSpentTalentPoints,
  getTalentBonuses,
  getTalentRespecMoneyCost,
  getUnspentTalentPoints,
  getXpRequiredForLevel,
  TALENT_BRANCHES,
  TALENT_BRANCHES_BY_ID,
  TALENT_MAX_LEVEL,
  TALENT_RESPEC_TOKEN_COST,
  type TalentNodeConfig,
} from '../game/talents';
import type { PersistentGameState, TalentBranchId } from '../game/types';

interface TalentTreeModalProps {
  state: PersistentGameState;
  onClose: () => void;
  onUpgradeTalent: (nodeId: string) => void;
  onRespecTalents: (payWith: 'money' | 'tokens') => void;
}

function renderTalentIcon(iconName: string, className: string) {
  switch (iconName) {
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    case 'eye':
      return <Eye className={className} aria-hidden="true" />;
    case 'zap':
      return <Zap className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'coins':
      return <Coins className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'tag':
      return <Tag className={className} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={className} aria-hidden="true" />;
    case 'trending':
      return <TrendingUp className={className} aria-hidden="true" />;
    case 'users':
      return <Users className={className} aria-hidden="true" />;
    case 'handshake':
      return <Handshake className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

function formatPctBonus(multiplier: number): string {
  const pct = Math.round((multiplier - 1) * 100);
  if (pct === 0) return '٠٪';
  return pct > 0 ? `+${pct}%` : `${pct}%`;
}

function formatDiscountPct(multiplier: number): string {
  const pct = Math.round((1 - multiplier) * 100);
  if (pct <= 0) return '٠٪';
  return `-${pct}%`;
}

export const TalentTreeModal: React.FC<TalentTreeModalProps> = ({
  state,
  onClose,
  onUpgradeTalent,
  onRespecTalents,
}) => {
  const [selectedBranch, setSelectedBranch] = useState<TalentBranchId>('service');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('srv_fast_hands');
  const [respecConfirmOpen, setRespecConfirmOpen] = useState<boolean>(false);

  const talents = state.talents;
  const level = talents?.level ?? 1;
  const xp = talents?.xp ?? 0;
  const nextXp = getXpRequiredForLevel(level);
  const xpPct = level >= TALENT_MAX_LEVEL ? 100 : Math.min(100, Math.round((xp / Math.max(1, nextXp)) * 100));
  const ranks = talents?.ranksById ?? {};
  const unspent = getUnspentTalentPoints(state);
  const spentTotal = getSpentTalentPoints(state);
  const activeKeystone = getActiveKeystoneNode(state);
  const bonuses = getTalentBonuses(state);

  const branchCfg = TALENT_BRANCHES_BY_ID[selectedBranch];
  const branchNodes = useMemo(() => getNodesInBranch(selectedBranch), [selectedBranch]);

  const tier1Node = branchNodes.find((n) => n.tier === 1) ?? null;
  const tier2Right = branchNodes.find((n) => n.tier === 2 && n.column === 'right') ?? null;
  const tier2Left = branchNodes.find((n) => n.tier === 2 && n.column === 'left') ?? null;
  const tier3Right = branchNodes.find((n) => n.tier === 3 && n.column === 'right') ?? null;
  const tier3Left = branchNodes.find((n) => n.tier === 3 && n.column === 'left') ?? null;
  const tier4Keystone = branchNodes.find((n) => n.tier === 4) ?? null;

  const selectedNode: TalentNodeConfig | null = useMemo(() => {
    const found = branchNodes.find((n) => n.id === selectedNodeId);
    return found ?? tier1Node ?? null;
  }, [branchNodes, selectedNodeId, tier1Node]);

  const selectedRank = selectedNode ? ranks[selectedNode.id] ?? 0 : 0;
  const selectedUpgradeCheck = selectedNode
    ? canUpgradeTalentNode(state, selectedNode.id)
    : { allowed: false, reason: null };

  const respecMoneyCost = getTalentRespecMoneyCost(state);
  const respecMoneyCheck = canRespecTalents(state, 'money');
  const respecTokensCheck = canRespecTalents(state, 'tokens');

  const isEdgeActive = (parentId: string | undefined, childId: string | undefined): boolean => {
    if (!parentId || !childId) return false;
    const child = branchNodes.find((n) => n.id === childId);
    if (!child) return false;
    return (ranks[parentId] ?? 0) >= child.minParentRank;
  };

  const renderNodeCard = (node: TalentNodeConfig | null) => {
    if (!node) return null;
    const rank = ranks[node.id] ?? 0;
    const maxed = rank >= node.maxRank;
    const upgradeCheck = canUpgradeTalentNode(state, node.id);
    const isSelected = selectedNode?.id === node.id;
    const isLocked =
      rank === 0 &&
      !upgradeCheck.allowed &&
      !(
        unspent === 0 &&
        (node.parentIds.length === 0 ||
          node.parentIds.some((pid) => (ranks[pid] ?? 0) >= node.minParentRank)) &&
        getBranchSpentPoints(state, node.branchId) >= node.minBranchPoints &&
        (!node.isKeystone || !activeKeystone || activeKeystone.id === node.id)
      );

    return (
      <button
        key={node.id}
        type="button"
        data-testid={`talent-node-${node.id}`}
        onClick={() => setSelectedNodeId(node.id)}
        className={`relative w-full min-h-[82px] sm:min-h-[88px] px-2.5 py-2 rounded-xl border-2 text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 ${
          isSelected
            ? 'bg-[#3a2616] border-[#facc15] ring-2 ring-[#facc15]/40 shadow-[0_6px_18px_rgba(250,204,21,0.2)]'
            : maxed
            ? 'bg-[#26331e] border-[#4ade80]/80 text-[#dcfce7]'
            : rank > 0
            ? 'bg-[#2e2115] border-[#d49b38]/85 text-[#fef08a]'
            : upgradeCheck.allowed
            ? 'bg-[#251a12] hover:bg-[#312217] border-[#c89b3c]/60 text-[#f5ebd8]'
            : 'bg-[#19120d] hover:bg-[#221811] border-[#6b5643]/40 text-[#9c8a75]'
        }`}
      >
        {node.isKeystone && (
          <span className="absolute -top-2.5 px-2 py-0.5 rounded-md bg-[#452b0d] border border-[#facc15]/80 text-[10px] font-extrabold text-[#fde047] whitespace-nowrap">
            👑 تاج الفرع
          </span>
        )}

        {isLocked && (
          <span className="absolute top-1.5 right-1.5 text-[#8d7b67]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        )}

        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            maxed
              ? 'bg-[#14532d] text-[#86efac]'
              : rank > 0
              ? 'bg-[#3f2a14] text-[#fde047]'
              : 'bg-[#1e150f] text-[#cbb799]'
          }`}
        >
          {renderTalentIcon(node.iconName, 'w-4 h-4')}
        </div>

        <span className="text-[11px] sm:text-xs font-extrabold leading-tight line-clamp-2">
          {node.shortName}
        </span>

        {/* Rank pips */}
        <div className="flex items-center gap-1 mt-0.5" aria-label={`المستوى ${rank} من ${node.maxRank}`}>
          {Array.from({ length: node.maxRank }).map((_, idx) => (
            <span
              key={idx}
              className={`w-2 h-2 rounded-full border ${
                idx < rank
                  ? maxed
                    ? 'bg-[#4ade80] border-[#86efac]'
                    : 'bg-[#facc15] border-[#fef08a]'
                  : 'bg-[#140d09] border-[#8d7b67]/60'
              }`}
            />
          ))}
          <span className="text-[10px] font-extrabold tabular-nums text-[#cbb799] mr-0.5">
            {rank}/{node.maxRank}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="talent-tree-title"
      data-testid="talent-tree-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/75"
    >
      <div className="w-full max-w-4xl max-h-[91vh] overflow-hidden rounded-2xl bg-[#1f150f] border-2 border-[#c89b3c]/65 shadow-[0_24px_64px_rgba(0,0,0,0.8)] text-[#f5ebd8] flex flex-col">
        {/* Header: Level, XP Progress Bar, Unspent Points & Close */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3 border-b border-[#c89b3c]/25 bg-[#17100b]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#342214] border border-[#facc15]/65 flex flex-col items-center justify-center text-[#fde047] shrink-0">
              <span className="text-[9px] font-bold leading-none text-[#cbb799]">مستوى</span>
              <span data-testid="talent-level" className="text-sm font-extrabold leading-tight tabular-nums">
                {level}
              </span>
            </div>

            <div className="min-w-0">
              <h2
                id="talent-tree-title"
                className="text-base sm:text-lg font-extrabold text-[#fde68a] truncate"
              >
                شجرة مواهب المعلم
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#cbb799] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span>
                    {level >= TALENT_MAX_LEVEL
                      ? 'أقصى مستوى!'
                      : `خبرة: ${xp.toLocaleString('ar-EG')} / ${nextXp.toLocaleString('ar-EG')}`}
                  </span>
                  <span className="w-16 sm:w-24 h-1.5 rounded-full bg-[#2c1e16] overflow-hidden inline-block">
                    <span
                      className="block h-full bg-[#facc15]"
                      style={{ width: `${xpPct}%` }}
                    />
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span
                  data-testid="talent-unspent-points"
                  className={`font-extrabold ${unspent > 0 ? 'text-[#4ade80]' : 'text-[#fde68a]'}`}
                >
                  نقاط متاحة: {unspent}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="open-respec-confirm"
              disabled={spentTotal <= 0}
              onClick={() => setRespecConfirmOpen((v) => !v)}
              className={`h-9 px-2.5 rounded-lg border text-xs font-extrabold inline-flex items-center gap-1 transition-colors ${
                spentTotal > 0
                  ? 'bg-[#321d16] hover:bg-[#47281e] border-[#fb923c]/65 text-[#fed7aa] cursor-pointer'
                  : 'bg-[#1c130e] border-[#c89b3c]/20 text-[#7c6a58] cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إعادة توزيع</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق شجرة المواهب"
              className="w-9 h-9 rounded-lg bg-[#2c1e16] hover:bg-[#3d291e] border border-[#c89b3c]/35 flex items-center justify-center text-[#f5ebd8] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Inline Respec Confirmation Bar */}
        {respecConfirmOpen && spentTotal > 0 && (
          <div
            data-testid="respec-confirm-panel"
            className="px-4 sm:px-5 py-2.5 bg-[#351b14] border-b border-[#fb923c]/50 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <div className="text-[#fed7aa] font-bold">
              إعادة توزيع كل الـ <strong className="text-white">{spentTotal}</strong> نقاط موهبة وتغيير التاج؟
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="confirm-respec-money"
                disabled={!respecMoneyCheck.allowed}
                onClick={() => {
                  onRespecTalents('money');
                  setRespecConfirmOpen(false);
                }}
                className={`px-3 py-1.5 rounded-lg font-extrabold tabular-nums transition-colors ${
                  respecMoneyCheck.allowed
                    ? 'bg-[#facc15] hover:bg-[#fde047] text-[#1a110b] cursor-pointer'
                    : 'bg-[#221611] text-[#8d7b67] cursor-not-allowed'
                }`}
              >
                بـ {respecMoneyCost.toLocaleString('ar-EG')} ج
              </button>
              <button
                type="button"
                data-testid="confirm-respec-tokens"
                disabled={!respecTokensCheck.allowed}
                onClick={() => {
                  onRespecTalents('tokens');
                  setRespecConfirmOpen(false);
                }}
                className={`px-3 py-1.5 rounded-lg font-extrabold tabular-nums transition-colors ${
                  respecTokensCheck.allowed
                    ? 'bg-[#a855f7] hover:bg-[#c084fc] text-white cursor-pointer'
                    : 'bg-[#221611] text-[#8d7b67] cursor-not-allowed'
                }`}
              >
                أو بـ {TALENT_RESPEC_TOKEN_COST} تميّز
              </button>
              <button
                type="button"
                onClick={() => setRespecConfirmOpen(false)}
                className="px-2.5 py-1.5 rounded-lg bg-[#241610] hover:bg-[#322018] text-[#cbb799] font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* 3 Branch Selector Tabs */}
        <div
          role="tablist"
          aria-label="فروع مواهب المعلم"
          className="px-3 sm:px-5 pt-2.5 pb-2 bg-[#1c130e] border-b border-[#c89b3c]/20 grid grid-cols-3 gap-1.5 sm:gap-2"
        >
          {TALENT_BRANCHES.map((branch) => {
            const isSelected = selectedBranch === branch.id;
            const spent = getBranchSpentPoints(state, branch.id);
            const max = getBranchMaxPoints(branch.id);
            return (
              <button
                key={branch.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`talent-branch-${branch.id}`}
                onClick={() => {
                  setSelectedBranch(branch.id);
                  const first = getNodesInBranch(branch.id).find((n) => n.tier === 1);
                  if (first) setSelectedNodeId(first.id);
                }}
                className={`px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl border-2 text-center sm:text-right transition-colors cursor-pointer flex flex-col gap-0.5 ${
                  isSelected
                    ? 'bg-[#362417] border-[#facc15] text-[#fef08a]'
                    : 'bg-[#261a12] hover:bg-[#312217] border-[#c89b3c]/30 text-[#e8d9c0]'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-0.5 sm:gap-1">
                  <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                    {branch.shortLabel}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9.5px] sm:text-[10px] font-extrabold tabular-nums ${branch.badgeBgClass}`}
                  >
                    {spent}/{max}
                  </span>
                </div>
                <span className="hidden sm:block text-[10px] text-[#cbb799] truncate">
                  {branch.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Body: Responsive Visual Tree + Node Detail & Active Bonuses */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Visual Skill Tree Column */}
          <div className="lg:col-span-7 p-3.5 sm:p-4 rounded-xl bg-[#18100b] border border-[#c89b3c]/35 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#c89b3c]/20">
              <div>
                <h3 className="text-sm font-extrabold text-[#fde68a]">{branchCfg.name}</h3>
                <p className="text-[11px] text-[#cbb799]">{branchCfg.subtitle}</p>
              </div>
              {activeKeystone && (
                <span className="px-2 py-1 rounded-lg bg-[#3f2a0d] border border-[#facc15]/60 text-[10px] font-extrabold text-[#fde047] whitespace-nowrap">
                  👑 {activeKeystone.shortName}
                </span>
              )}
            </div>

            {/* Visual 4-Tier Tree with SVG Connectors */}
            <div className="relative pt-2 pb-1 flex flex-col gap-4">
              {/* Tier 1: Root (Center) */}
              <div className="grid grid-cols-12 items-center">
                <div className="col-start-3 col-span-8 sm:col-start-4 sm:col-span-6">
                  {renderNodeCard(tier1Node)}
                </div>
              </div>

              {/* SVG Fork Connectors: Tier 1 -> Tier 2 Right & Left */}
              <svg
                viewBox="0 0 300 32"
                className="w-full h-7 -my-3 pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M 150 0 C 150 16, 225 14, 225 32"
                  fill="none"
                  stroke={
                    isEdgeActive(tier1Node?.id, tier2Right?.id)
                      ? branchCfg.accentHex
                      : '#6b5643'
                  }
                  strokeWidth={isEdgeActive(tier1Node?.id, tier2Right?.id) ? 3 : 2}
                  strokeDasharray={isEdgeActive(tier1Node?.id, tier2Right?.id) ? undefined : '5 4'}
                />
                <path
                  d="M 150 0 C 150 16, 75 14, 75 32"
                  fill="none"
                  stroke={
                    isEdgeActive(tier1Node?.id, tier2Left?.id)
                      ? branchCfg.accentHex
                      : '#6b5643'
                  }
                  strokeWidth={isEdgeActive(tier1Node?.id, tier2Left?.id) ? 3 : 2}
                  strokeDasharray={isEdgeActive(tier1Node?.id, tier2Left?.id) ? undefined : '5 4'}
                />
              </svg>

              {/* Tier 2: Right & Left Fork (In RTL, first grid col is RIGHT, second is LEFT) */}
              <div className="grid grid-cols-2 gap-3 sm:gap-5">
                <div>{renderNodeCard(tier2Right)}</div>
                <div>{renderNodeCard(tier2Left)}</div>
              </div>

              {/* SVG Vertical Connectors: Tier 2 -> Tier 3 */}
              <svg
                viewBox="0 0 300 28"
                className="w-full h-6 -my-3 pointer-events-none"
                aria-hidden="true"
              >
                <line
                  x1="225"
                  y1="0"
                  x2="225"
                  y2="28"
                  stroke={
                    isEdgeActive(tier2Right?.id, tier3Right?.id)
                      ? branchCfg.accentHex
                      : '#6b5643'
                  }
                  strokeWidth={isEdgeActive(tier2Right?.id, tier3Right?.id) ? 3 : 2}
                  strokeDasharray={
                    isEdgeActive(tier2Right?.id, tier3Right?.id) ? undefined : '5 4'
                  }
                />
                <line
                  x1="75"
                  y1="0"
                  x2="75"
                  y2="28"
                  stroke={
                    isEdgeActive(tier2Left?.id, tier3Left?.id)
                      ? branchCfg.accentHex
                      : '#6b5643'
                  }
                  strokeWidth={isEdgeActive(tier2Left?.id, tier3Left?.id) ? 3 : 2}
                  strokeDasharray={isEdgeActive(tier2Left?.id, tier3Left?.id) ? undefined : '5 4'}
                />
              </svg>

              {/* Tier 3: Right & Left Advanced */}
              <div className="grid grid-cols-2 gap-3 sm:gap-5">
                <div>{renderNodeCard(tier3Right)}</div>
                <div>{renderNodeCard(tier3Left)}</div>
              </div>

              {/* SVG Converge Connectors: Tier 3 -> Tier 4 Capstone */}
              <svg
                viewBox="0 0 300 32"
                className="w-full h-7 -my-3 pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M 225 0 C 225 18, 150 14, 150 32"
                  fill="none"
                  stroke={
                    isEdgeActive(tier3Right?.id, tier4Keystone?.id)
                      ? '#facc15'
                      : '#6b5643'
                  }
                  strokeWidth={isEdgeActive(tier3Right?.id, tier4Keystone?.id) ? 3 : 2}
                  strokeDasharray={
                    isEdgeActive(tier3Right?.id, tier4Keystone?.id) ? undefined : '5 4'
                  }
                />
                <path
                  d="M 75 0 C 75 18, 150 14, 150 32"
                  fill="none"
                  stroke={
                    isEdgeActive(tier3Left?.id, tier4Keystone?.id)
                      ? '#facc15'
                      : '#6b5643'
                  }
                  strokeWidth={isEdgeActive(tier3Left?.id, tier4Keystone?.id) ? 3 : 2}
                  strokeDasharray={
                    isEdgeActive(tier3Left?.id, tier4Keystone?.id) ? undefined : '5 4'
                  }
                />
              </svg>

              {/* Tier 4: Keystone Capstone (Center) */}
              <div className="grid grid-cols-12 items-center pt-1">
                <div className="col-start-2 col-span-10 sm:col-start-3 sm:col-span-8">
                  {renderNodeCard(tier4Keystone)}
                </div>
              </div>
            </div>
          </div>

          {/* Right/Bottom Column: Selected Talent Inspector + Live Combined Bonuses */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {selectedNode && (
              <div
                data-testid="talent-detail-card"
                className="p-4 rounded-xl bg-[#261a12] border-2 border-[#d49b38]/60 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#3c2714] border border-[#facc15]/60 flex items-center justify-center text-[#fde047] shrink-0">
                      {renderTalentIcon(selectedNode.iconName, 'w-5 h-5')}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-extrabold text-[#fef08a] leading-snug">
                        {selectedNode.name}
                      </h3>
                      <p className="text-[11px] text-[#cbb799] tabular-nums">
                        المستوى الحالي: {selectedRank} / {selectedNode.maxRank}
                        {selectedNode.isKeystone ? ' · تاج حصري' : ''}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#eadcc7] leading-relaxed">{selectedNode.description}</p>

                <div className="p-2.5 rounded-lg bg-[#18100b] border border-[#c89b3c]/30 text-xs font-extrabold text-[#86efac]">
                  ✨ التأثير: {selectedNode.effectSummary}
                </div>

                {selectedRank >= selectedNode.maxRank ? (
                  <div className="min-h-[44px] px-3 py-2 rounded-xl bg-[#14532d]/70 border border-[#4ade80]/70 text-[#bbf7d0] text-xs font-extrabold flex items-center justify-center">
                    ✅ الموهبة مكتملة بالكامل!
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      data-testid="upgrade-talent-btn"
                      disabled={!selectedUpgradeCheck.allowed}
                      onClick={() => onUpgradeTalent(selectedNode.id)}
                      className={`min-h-[44px] w-full px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
                        selectedUpgradeCheck.allowed
                          ? 'bg-[#4ade80] hover:bg-[#86efac] text-[#0e1f14] cursor-pointer'
                          : 'bg-[#1a120d] text-[#8d7b67] border border-[#c89b3c]/20 cursor-not-allowed'
                      }`}
                    >
                      {selectedUpgradeCheck.allowed
                        ? `⬆️ طوّر الموهبة للمستوى ${selectedRank + 1} (1 نقطة)`
                        : 'غير متاح حالياً'}
                    </button>
                    {!selectedUpgradeCheck.allowed && selectedUpgradeCheck.reason && (
                      <p className="text-[11px] text-[#fca5a5] text-center">
                        {selectedUpgradeCheck.reason}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Live Combined Bonuses Summary */}
            <div className="p-3.5 rounded-xl bg-[#1a120d] border border-[#c89b3c]/30 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-[#fde68a]">
                  ملخص بونص المواهب الفعّال
                </h4>
                <span className="text-[11px] text-[#cbb799] tabular-nums">
                  المصروف: {spentTotal} نقطة
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px] tabular-nums">
                <div className="px-2.5 py-1.5 rounded-lg bg-[#251912] flex items-center justify-between">
                  <span className="text-[#cbb799]">سرعة التحضير</span>
                  <strong className="text-[#6ee7b7]">
                    {formatPctBonus(bonuses.prepSpeedMultiplier)}
                  </strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#251912] flex items-center justify-between">
                  <span className="text-[#cbb799]">صبر الزباين</span>
                  <strong className="text-[#6ee7b7]">
                    {formatPctBonus(bonuses.patienceMultiplier)}
                  </strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#251912] flex items-center justify-between">
                  <span className="text-[#cbb799]">صافي الدخل</span>
                  <strong className="text-[#fde047]">
                    {formatPctBonus(bonuses.incomeMultiplier)}
                  </strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#251912] flex items-center justify-between">
                  <span className="text-[#cbb799]">البقشيش</span>
                  <strong className="text-[#fde047]">
                    {formatPctBonus(bonuses.tipMultiplier)}
                  </strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#251912] flex items-center justify-between">
                  <span className="text-[#cbb799]">خصم التطوير</span>
                  <strong className="text-[#fde047]">
                    {formatDiscountPct(bonuses.upgradeCostMultiplier)}
                  </strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#251912] flex items-center justify-between">
                  <span className="text-[#cbb799]">توفير اليومية</span>
                  <strong className="text-[#fde047]">
                    {formatDiscountPct(bonuses.wageCostMultiplier)}
                  </strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#251912] flex items-center justify-between">
                  <span className="text-[#cbb799]">إقبال الزباين</span>
                  <strong className="text-[#e9d5ff]">
                    {formatPctBonus(bonuses.trafficMultiplier)}
                  </strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#251912] flex items-center justify-between">
                  <span className="text-[#cbb799]">بقشيش المشاهير</span>
                  <strong className="text-[#e9d5ff]">
                    {formatPctBonus(bonuses.celebrityTipMultiplier)}
                  </strong>
                </div>
              </div>

              <p className="text-[11px] text-[#a9967e] leading-relaxed">
                💡 بتكسب خبرة المعلم تلقائياً مع كل طلب، وتصليح غلطة، ومهمة، وزيارة ضيف مشهور، وقرار حي.
              </p>
            </div>
          </div>
        </div>

        {/* Sticky Mobile Quick-Action Bar so players can tap a node and upgrade immediately without scrolling */}
        {selectedNode && (
          <div
            data-testid="mobile-talent-footer"
            className="lg:hidden shrink-0 px-3.5 py-2.5 border-t border-[#c89b3c]/40 bg-[#17100b] flex items-center justify-between gap-2.5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-[#fef08a] truncate">
                  {selectedNode.name}
                </span>
                <span className="text-[10px] font-bold text-[#cbb799] tabular-nums shrink-0">
                  ({selectedRank}/{selectedNode.maxRank})
                </span>
              </div>
              <p className="text-[10.5px] text-[#86efac] truncate">
                {!selectedUpgradeCheck.allowed && selectedRank < selectedNode.maxRank && selectedUpgradeCheck.reason
                  ? selectedUpgradeCheck.reason
                  : selectedNode.effectSummary}
              </p>
            </div>
            {selectedRank >= selectedNode.maxRank ? (
              <span className="px-2.5 py-2 rounded-xl bg-[#14532d]/80 border border-[#4ade80]/70 text-[#bbf7d0] text-[11px] font-extrabold shrink-0">
                ✅ مكتملة
              </span>
            ) : (
              <button
                type="button"
                disabled={!selectedUpgradeCheck.allowed}
                onClick={() => onUpgradeTalent(selectedNode.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 transition-colors ${
                  selectedUpgradeCheck.allowed
                    ? 'bg-[#4ade80] active:bg-[#86efac] text-[#0e1f14] cursor-pointer'
                    : 'bg-[#241812] text-[#8d7b67] border border-[#c89b3c]/20 cursor-not-allowed'
                }`}
              >
                {selectedUpgradeCheck.allowed ? `⬆️ طوّر (1)` : 'مقفول'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
