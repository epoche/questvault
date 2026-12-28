import React, { useEffect } from 'react';
import { Check, Sparkles, Star, UserCheck, X } from 'lucide-react';
import { audioService } from '../../core/audio';
import { getPackById } from '../../core/packs';
import type { Collectible } from '../../core/types';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { CollectibleCardFrame } from './CollectibleCardFrame';

interface StorybookCardInspectModalProps {
  collectible: Collectible | null;
  count: number;
  isShiny: boolean;
  isEquipped: boolean;
  isFavorite?: boolean;
  canPinMore?: boolean;
  showZhuyin: boolean;
  onToggleZhuyin?: () => void;
  onEquipAvatar?: (collectibleId: string) => void;
  onToggleFavorite?: (collectibleId: string) => void;
  onClose: () => void;
}

/**
 * Accessible 3D showcase modal for inspecting an owned Storybook Edition Full-Art card
 * from VaultView or a 5-pack reveal, supporting tilt glare, 3D tap-to-flip bilingual lore,
 * Zhuyin toggle, and audioService narration with clean speech teardown on close.
 */
export const StorybookCardInspectModal: React.FC<StorybookCardInspectModalProps> = ({
  collectible,
  count,
  isShiny,
  isEquipped,
  isFavorite = false,
  canPinMore = true,
  showZhuyin,
  onToggleZhuyin,
  onEquipAvatar,
  onToggleFavorite,
  onClose,
}) => {
  const isOpen = Boolean(collectible);
  const dialogRef = useDialogA11y<HTMLDivElement>({
    open: isOpen,
    onClose: () => {
      audioService.stopSpeech();
      onClose();
    },
  });

  useEffect(() => {
    if (!isOpen) {
      audioService.stopSpeech();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      audioService.stopSpeech();
    };
  }, []);

  if (!collectible) return null;

  const pack = getPackById(collectible.packId);
  const handleClose = () => {
    audioService.stopSpeech();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${collectible.lore?.zhName ?? collectible.name} 繪本典藏卡鑑賞`}
      data-testid="storybook-inspect-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/65 backdrop-blur-xs px-4 py-6 overflow-y-auto"
      onClick={handleClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="qv-surface relative my-auto w-full max-w-md rounded-3xl border-2 border-[#5C4033] bg-gradient-to-b from-[#FFFDF8] to-[#FAF3E6] p-5 sm:p-6 shadow-2xl flex flex-col items-center gap-4 focus:outline-none"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="關閉繪本卡鑑賞視窗"
          className="qv-btn absolute top-3.5 right-3.5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5D3B3] bg-white text-[#5C4033]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-1.5 pr-8">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#E5D3B3] bg-[#FEF3C7] px-3 py-0.5 text-[11px] font-extrabold text-[#92400E]">
            <Sparkles className="h-3 w-3 text-[#D97706]" />
            <span>{pack?.name ?? '繪本典藏系列'}</span>
          </span>
          <span className="rounded-full bg-white border border-[#E7E2D8] px-2.5 py-0.5 text-[11px] font-extrabold text-[#57534E] tabular-nums">
            已收藏 ×{count}
          </span>
        </div>

        <CollectibleCardFrame
          collectible={collectible}
          variant="hero"
          shiny={isShiny}
          flippable
          showZhuyin={showZhuyin}
          onToggleZhuyin={onToggleZhuyin}
        />

        <p className="text-center text-xs font-bold text-[#786557]">
          點一下卡片即可 3D 翻面閱讀雙語由來小百科，或放進「我的盲盒小屋」一起互動！
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 w-full">
          {onEquipAvatar && (
            <button
              type="button"
              disabled={isEquipped}
              onClick={() => onEquipAvatar(collectible.id)}
              className={`qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 px-4 py-2 text-xs font-extrabold ${
                isEquipped
                  ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                  : 'border-[#5C4033] bg-white text-[#3F2A1D]'
              }`}
            >
              {isEquipped ? <Check className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
              <span>{isEquipped ? '使用中頭像' : '設為大頭貼 Avatar'}</span>
            </button>
          )}

          {onToggleFavorite && (
            <button
              type="button"
              disabled={!canPinMore}
              onClick={() => onToggleFavorite(collectible.id)}
              className={`qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-xs font-extrabold ${
                isFavorite
                  ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                  : canPinMore
                    ? 'border-[#E5D3B3] bg-white text-[#57534E]'
                    : 'border-[#E7E2D8] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
              }`}
            >
              <Star className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              <span>{isFavorite ? '已釘選最愛' : '釘選最愛'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            className="qv-btn inline-flex min-h-[42px] items-center justify-center rounded-2xl border-2 border-[#5C4033] bg-[#5C4033] px-5 py-2 font-display text-xs font-extrabold text-white"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
