import React, { useState } from 'react';
import { MessageSquarePlus, Send, X } from 'lucide-react';
import type { FeedbackCategory } from '../analytics/metrics';

interface FeedbackModalProps {
  onClose: () => void;
  onSubmit: (message: string, category: FeedbackCategory) => Promise<{ ok: boolean; reason: string }>;
}

const CATEGORIES: { id: FeedbackCategory; label: string }[] = [
  { id: 'suggestion', label: 'اقتراح فكرة' },
  { id: 'bug', label: 'مشكلة أو عطل' },
  { id: 'other', label: 'رسالة عامة' },
];

const MAX_LEN = 500;

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ onClose, onSubmit }) => {
  const [category, setCategory] = useState<FeedbackCategory>('suggestion');
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const remaining = MAX_LEN - message.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setResult(null);
    const res = await onSubmit(message, category);
    setSubmitting(false);
    setResult({ ok: res.ok, text: res.reason });
    if (res.ok) {
      setMessage('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إرسال اقتراح أو شكوى"
      data-testid="feedback-modal"
      className="fixed inset-0 z-[72] flex items-end sm:items-center justify-center bg-black/70 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#221711] border border-[#c89b3c]/60 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#c89b3c]/25 bg-[#1b120d]">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-[#fde68a]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-extrabold text-[#fde68a]">اقتراح أو شكوى</h2>
              <p className="text-[11px] text-[#cbb799]">
                رسالتك بتوصل مجهولة الهوية مباشرة لمطوّر اللعبة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الاقتراحات"
            className="w-10 h-10 rounded-lg bg-[#2e2018] hover:bg-[#3e2b20] flex items-center justify-center text-[#f5ebd8] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#e7d6bd]">نوع الرسالة</span>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[40px] px-2 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#36261a] border-[#d49b38] text-[#fde68a]'
                        : 'bg-[#1d140f] hover:bg-[#2a1d15] border-[#c89b3c]/20 text-[#cbb799]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="player-feedback-textarea" className="font-bold text-[#e7d6bd]">
                اكتب رسالتك هنا
              </label>
              <span
                data-testid="feedback-char-count"
                className={`tabular-nums font-bold ${
                  remaining < 40 ? 'text-[#fca5a5]' : 'text-[#cbb799]'
                }`}
              >
                {message.length} / {MAX_LEN}
              </span>
            </div>
            <textarea
              id="player-feedback-textarea"
              data-testid="feedback-textarea"
              value={message}
              maxLength={MAX_LEN}
              rows={4}
              onChange={(e) => setMessage(e.target.value.slice(0, MAX_LEN))}
              placeholder="قولنا رأيك، أو أي مشكلة قابلتك، أو فكرة تحب نضيفها في قهوة المعلم..."
              className="w-full p-3 rounded-xl bg-[#140d09] border border-[#c89b3c]/35 text-sm text-[#fff4de] placeholder:text-[#8d7a64] focus:outline-none focus:border-[#d49b38]"
            />
          </div>

          {result && (
            <div
              role="status"
              data-testid="feedback-result-banner"
              className={`p-3 rounded-xl text-xs font-bold leading-relaxed ${
                result.ok
                  ? 'bg-[#173328] text-[#86efac] border border-[#4ade80]/40'
                  : 'bg-[#451d14] text-[#fecaca] border border-[#f87171]/40'
              }`}
            >
              {result.text}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              data-testid="feedback-submit-btn"
              disabled={submitting || message.trim().length < 3}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d49b38] hover:bg-[#e5ad48] disabled:opacity-50 text-[#1a110b] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'جاري الإرسال...' : 'إرسال الرسالة'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#2e2018] hover:bg-[#3e2b20] text-[#f5ebd8] text-sm font-bold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
