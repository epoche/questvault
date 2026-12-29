import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { ArrowRight, Coins, Sparkles, X } from 'lucide-react';
import { PACK_MULTI_OPEN_COUNT } from '../../core/economy';
import { getPackById } from '../../core/packs';
import type { ChildUiLanguage, PackId } from '../../core/types';
import { PackEnvelopeArt } from '../artwork/CollectibleArt';
import { useDialogA11y } from '../hooks/useDialogA11y';

export interface PendingPackOpenRequest {
  packId: PackId;
  count: 1 | typeof PACK_MULTI_OPEN_COUNT;
}

interface ConfirmOpenPackModalProps {
  request: PendingPackOpenRequest | null;
  currentTokens: number;
  childUiLanguage?: ChildUiLanguage;
  onCancel: () => void;
  onConfirm: (request: PendingPackOpenRequest) => void;
}

/**
 * Storybook-styled confirmation dialog before spending Tokens to open a Mystery Pack
 * (both single pull and ×5 multi-open). Prevents accidental iPad touch spends by clearly
 * showing the pack pouch, Token cost, and remaining balance after opening.
 */
export const ConfirmOpenPackModal: React.FC<ConfirmOpenPackModalProps> = ({
  request,
  currentTokens,
  childUiLanguage = 'en-bilingual',
  onCancel,
  onConfirm,
}) => {
  const isZhUi = childUiLanguage === 'zh-TW';
  const prefersReduced = Boolean(useReducedMotionConfig());
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const confirmLockRef = useRef(false);
  const activeRequestRef = useRef<PendingPackOpenRequest | null>(request);
  activeRequestRef.current = request;

  const pack = request ? getPackById(request.packId) : undefined;
  const isOpen = Boolean(request && pack);

  useEffect(() => {
    // Only unlock when a brand-new non-null request arrives; NEVER unlock when
    // transitioning to null while AnimatePresence keeps the exiting DOM mounted!
    if (request) {
      confirmLockRef.current = false;
    }
  }, [request]);

  const dialogRef = useDialogA11y<HTMLDivElement>({
    open: isOpen,
    onClose: onCancel,
    initialFocusRef: cancelBtnRef,
  });

  const count = request?.count ?? 1;
  const isMulti = count > 1;
  const totalCost = pack ? pack.cost * count : 0;
  const remainingTokens = currentTokens - totalCost;
  const canAfford = Boolean(pack) && remainingTokens >= 0;
  const isStorybook = pack?.category === 'storybook';

  const handleConfirmClick = () => {
    if (!request || activeRequestRef.current !== request || !canAfford || confirmLockRef.current) {
      return;
    }
    confirmLockRef.current = true;
    onConfirm(request);
  };

  return (
    <AnimatePresence>
      {isOpen && request && pack && (
        <motion.div
          ref={dialogRef}
          key="confirm-open-pack-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-open-pack-title"
          data-testid="confirm-open-pack-modal"
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: prefersReduced ? 0.05 : 0.16 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1C1917]/60 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={onCancel}
        >
          <motion.div
            key="confirm-open-pack-card"
            initial={prefersReduced ? { opacity: 0 } : { scale: 0.94, y: 10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { scale: 0.95, opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.06 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative my-auto w-full max-w-sm rounded-3xl border-2 p-5 sm:p-6 text-center shadow-2xl space-y-4 ${
              isStorybook
                ? 'border-[#5C4033] bg-gradient-to-b from-[#FFFDF8] to-[#FDF5E6]'
                : 'border-[#5C4033] bg-gradient-to-b from-[#FFFDF9] to-[#FAF4E8]'
            }`}
          >
            <button
              type="button"
              onClick={onCancel}
              aria-label={isZhUi ? '關閉開包確認視窗' : 'Close pack confirmation'}
              className="qv-btn absolute right-3 top-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5D3B3] bg-white/95 text-[#57534E] shadow-xs hover:text-[#1C1917]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Pack Pouch Showcase */}
            <div
              style={{
                background: `linear-gradient(180deg, ${pack.surfaceHex} 0%, #FFFDF9 82%, #F1E6D2 100%)`,
              }}
              className="relative mx-auto flex flex-col items-center justify-center rounded-2xl border border-[#E8DCC6] px-4 pt-3.5 pb-3 overflow-hidden"
            >
              <span
                className={`mb-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                  isMulti
                    ? 'border-[#C4B5FD] bg-[#F5F3FF] text-[#6D28D9]'
                    : isStorybook
                      ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                      : 'border-[#E5D3B3] bg-white/95 text-[#5C4033]'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>
                  {isZhUi
                    ? isMulti
                      ? `${count} 連抽盲盒`
                      : isStorybook
                        ? '繪本典藏 · 單抽 1 包'
                        : '單抽 1 包盲盒'
                    : isMulti
                      ? `${count}× Multi-Open`
                      : isStorybook
                        ? 'Storybook Edition · 1 Pack'
                        : 'Mystery Pack · 1 Pull'}
                </span>
              </span>
              <PackEnvelopeArt packId={pack.id} size={86} foilSheen />
            </div>

            {/* Prompt Copy */}
            <div className="space-y-1">
              <h2
                id="confirm-open-pack-title"
                className="font-display text-lg sm:text-xl font-extrabold text-[#3F2A1D] leading-snug text-balance"
              >
                {isZhUi ? `確定要開啟《${pack.name}》嗎？` : `Open ${pack.name}?`}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-[#6B5B4D] leading-relaxed text-balance">
                {isZhUi
                  ? isMulti
                    ? `點選「確定開啟」後，才會花費 ${totalCost} 代幣一次打開 ${count} 包盲盒！`
                    : `點選「確定開啟」後，才會花費 ${totalCost} 代幣打開這包盲盒！`
                  : isMulti
                    ? `Tap Open to spend ${totalCost} Tokens and open ${count} packs at once!`
                    : `Tap Open to spend ${totalCost} Tokens and tear open this mystery pack!`}
              </p>
            </div>

            {/* Token Balance Breakdown */}
            <div
              data-testid="confirm-open-pack-balance"
              className="rounded-2xl border border-[#E7DAC2] bg-white/95 px-3.5 py-3 shadow-[0_2px_0_rgba(92,64,51,0.05)]"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#78716C]">
                <span className="inline-flex items-center gap-1">
                  <Coins className="h-3.5 w-3.5 text-[#D97706]" />
                  <span>{isZhUi ? '本次花費' : 'Pack Cost'}</span>
                </span>
                <span className="rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2.5 py-0.5 text-sm font-extrabold text-[#B45309] tabular-nums">
                  -{totalCost} 🪙
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-center gap-2.5 border-t border-[#F1E8D8] pt-2.5">
                <div className="flex flex-col items-center">
                  <span className="text-[11px] font-bold text-[#78716C]">
                    {isZhUi ? '目前擁有' : 'Balance'}
                  </span>
                  <span className="font-display text-base font-extrabold text-[#3F2A1D] tabular-nums">
                    {currentTokens} 🪙
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                <div className="flex flex-col items-center">
                  <span className="text-[11px] font-bold text-[#78716C]">
                    {isZhUi ? '開啟後剩餘' : 'After Open'}
                  </span>
                  <span
                    className={`font-display text-base font-extrabold tabular-nums ${
                      canAfford ? 'text-[#047857]' : 'text-[#DC2626]'
                    }`}
                  >
                    {canAfford
                      ? `${remainingTokens} 🪙`
                      : isZhUi
                        ? '代幣不足'
                        : 'Not enough'}
                  </span>
                </div>
              </div>
            </div>

            {/* Cancel & Confirm Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                ref={cancelBtnRef}
                type="button"
                data-testid="confirm-open-pack-cancel"
                onClick={onCancel}
                className="qv-btn inline-flex min-h-[48px] items-center justify-center rounded-2xl border-2 border-[#E5D3B3] bg-white px-4 py-2.5 font-display text-sm font-extrabold text-[#57534E] hover:border-[#5C4033] hover:text-[#3F2A1D]"
              >
                {isZhUi ? '先不要' : 'Cancel'}
              </button>
              <button
                type="button"
                data-testid="confirm-open-pack-confirm"
                disabled={!canAfford}
                onClick={handleConfirmClick}
                className={`qv-arcade-btn inline-flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border-2 px-3 py-2.5 font-display text-sm font-extrabold tabular-nums ${
                  canAfford
                    ? 'border-[#1C1917] text-white'
                    : 'border-[#D8D0C1] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
                }`}
                style={
                  canAfford
                    ? {
                        backgroundColor: isMulti ? '#7C3AED' : pack.accentHex,
                        borderBottomColor: isMulti ? '#4C1D95' : '#1C1917',
                      }
                    : undefined
                }
              >
                <span>{isZhUi ? '確定開啟' : isMulti ? `Open ${count}×` : 'Open Pack'}</span>
                <span className="text-xs opacity-95">(-{totalCost})</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
