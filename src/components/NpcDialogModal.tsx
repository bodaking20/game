import React, { useState } from 'react';
import { MessageCircle, Sparkles, X } from 'lucide-react';
import { ECONOMY_CONFIG, NPC_CONFIG } from '../game/config';
import { isEncroachingSidewalk } from '../game/economy';
import { CHARACTER_DIALOGUES, pickContextualDialogue } from '../game/storyMissions';
import { getDialogueCharacterSpriteUrl } from '../game/sprites';
import type { DialogueCharacterId, NpcId, PersistentGameState } from '../game/types';

interface NpcDialogModalProps {
  state: PersistentGameState;
  initialNpcId: NpcId | DialogueCharacterId;
  onClose: () => void;
  onBuyPermit: () => void;
  onPayInspectorFine: () => void;
  onHelpGrocerRecharge: () => void;
  onApplyMoodGift: (delta: number) => void;
}

const CHARACTER_ORDER: DialogueCharacterId[] = [
  'hajj',
  'hassan',
  'inspector',
  'grocer',
  'fruiterer',
  'kiosk',
  'sheikh',
  'neighbor',
  'sabi',
  'moallem',
];

export const NpcDialogModal: React.FC<NpcDialogModalProps> = ({
  state,
  initialNpcId,
  onClose,
  onBuyPermit,
  onPayInspectorFine,
  onHelpGrocerRecharge,
  onApplyMoodGift,
}) => {
  const [selectedChar, setSelectedChar] = useState<DialogueCharacterId>(initialNpcId);
  const [lineCounter, setLineCounter] = useState<number>(0);
  const [customReply, setCustomReply] = useState<string | null>(null);

  const charSet = CHARACTER_DIALOGUES[selectedChar];
  const isSidewalkNpc =
    selectedChar === 'inspector' ||
    selectedChar === 'grocer' ||
    selectedChar === 'fruiterer' ||
    selectedChar === 'neighbor';
  const npcCfg = isSidewalkNpc ? NPC_CONFIG[selectedChar as NpcId] : null;
  const encroaching = isEncroachingSidewalk(state);

  const contextual = pickContextualDialogue(selectedChar, state, lineCounter);

  const activeNode =
    npcCfg && selectedChar === 'inspector'
      ? encroaching
        ? npcCfg.dialogues[0]
        : npcCfg.dialogues[1]
      : npcCfg
      ? npcCfg.dialogues[0]
      : null;

  const showGrocerQuestAction =
    selectedChar === 'grocer' && !state.missions.storyFlags.grocerRechargeHelped;

  const handleSelectChar = (id: DialogueCharacterId) => {
    setSelectedChar(id);
    setLineCounter(0);
    setCustomReply(null);
  };

  const handleNextBanter = () => {
    setCustomReply(null);
    setLineCounter((prev) => prev + 1);
  };

  const handleOptionClick = (opt: NonNullable<typeof activeNode>['options'][number]) => {
    if (opt.action === 'buy_permit') {
      if (state.money < ECONOMY_CONFIG.sidewalkPermitCost) {
        setCustomReply('معاكش فلوس الرخصة دلوقتي يا معلم (محتاج 420 ج). لمّ الشغل شوية وكلمني!');
        return;
      }
      onBuyPermit();
    } else if (opt.action === 'pay_fine') {
      if (state.money < ECONOMY_CONFIG.inspectorFineCost) {
        setCustomReply('مفيش في الخزنة 75 ج للغرامة! ظبّط الحال وارجعلي.');
        return;
      }
      onPayInspectorFine();
    }

    if (opt.moodEffect) {
      onApplyMoodGift(opt.moodEffect);
    }
    setCustomReply(opt.response);
  };

  const displayedSpeech =
    customReply ??
    (selectedChar === 'inspector' && encroaching && lineCounter === 0 && activeNode
      ? activeNode.text
      : contextual.text);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="أهل الحي والجيران"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88dvh] sm:max-h-[84vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#221711] border border-[#c89b3c]/55 border-b-0 sm:border-b pb-[env(safe-area-inset-bottom)] sm:pb-0 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fde68a]">أهل الحي والشارع</h2>
            <p className="text-xs text-[#cbb799] mt-0.5">
              اتكلم مع الحاج والجيران والطاقم — كلامهم بيتغير حسب فلوسك وتقييمك والليل ورمضان
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق أهل الحي"
            className="w-11 h-11 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Character Switcher Bar */}
        <div className="px-5 pt-3.5 pb-1 flex flex-wrap gap-1.5">
          {CHARACTER_ORDER.map((id) => {
            const item = CHARACTER_DIALOGUES[id];
            const active = selectedChar === id;
            const alert = id === 'inspector' && encroaching;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectChar(id)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#d49b38] text-[#1a110b]'
                    : alert
                    ? 'bg-[#6b1f1a] hover:bg-[#842620] text-[#fee2e2] border border-[#f87171]/60'
                    : 'bg-[#2c1e16] hover:bg-[#3a281d] text-[#f5ebd8]'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto ahwa-scroll space-y-4">
          <div className="p-5 rounded-xl bg-[#2b1e16] border border-[#c89b3c]/30 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-[#1a120d] border border-[#c89b3c]/45 flex items-center justify-center shrink-0 p-1 overflow-hidden">
                  <img
                    src={getDialogueCharacterSpriteUrl(selectedChar)}
                    alt={charSet.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#fde68a]">{charSet.name}</h3>
                  <p className="text-xs text-[#cbb799]">{charSet.role}</p>
                </div>
              </div>

              {contextual.contextTag && !customReply && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#38271b] border border-[#d49b38]/40 text-[11px] font-bold text-[#fde68a]">
                  <Sparkles className="w-3.5 h-3.5 text-[#facc15]" aria-hidden="true" />
                  رد حسب الوضع: {contextual.contextTag}
                </span>
              )}
            </div>

            <p
              data-testid="npc-speech-text"
              className="text-sm leading-relaxed text-[#f7ebd4] bg-[#1d140f] p-4 rounded-xl border border-[#c89b3c]/15"
            >
              «{displayedSpeech}»
            </p>

            {/* Quick Banter Cycle Button */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleNextBanter}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3c2a1d] hover:bg-[#4e3726] border border-[#d49b38]/45 text-xs font-extrabold text-[#fde68a] cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                كلمة تانية من {charSet.name.split(' ')[0]}
              </button>

              {showGrocerQuestAction && (
                <button
                  type="button"
                  disabled={state.money < 200}
                  onClick={() => {
                    onHelpGrocerRecharge();
                    setCustomReply(
                      'ربنا يجبر بخاطرك يا معلم! هشغّل كارت الشحن النهاردة وكل زباين البقالة هينوروا قهوتك!'
                    );
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#174837] hover:bg-[#1f5d47] disabled:opacity-45 disabled:cursor-not-allowed border border-[#4ade80]/50 text-[#ecfdf5] text-xs font-extrabold cursor-pointer"
                >
                  ساعده في كارت الشحن (200 ج — مهمة قصصية)
                </button>
              )}
            </div>

            {/* Existing Interactive NPC Actions (Permits, Fines, Neighbor Gifts) */}
            {activeNode && (
              <div className="space-y-2 pt-1">
                {activeNode.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleOptionClick(opt)}
                    className="w-full text-right px-4 py-3 rounded-xl bg-[#34241a] hover:bg-[#443022] border border-[#c89b3c]/30 text-sm font-bold text-[#fff4de] transition-colors cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
