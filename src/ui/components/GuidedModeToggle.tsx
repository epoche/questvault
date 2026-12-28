import React from 'react';
import { Users } from 'lucide-react';

interface GuidedModeToggleProps {
  assisted: boolean;
  onToggle: () => void;
  lang?: 'zh' | 'en';
}

/**
 * Low-distraction parent-child guided practice toggle placed subtly in quiz headers.
 * When active, rewards and streaks stay 100% intact for the child, while the quest
 * is queued into `pendingSoloChecks` for future independent solo verification.
 */
export const GuidedModeToggle: React.FC<GuidedModeToggleProps> = ({
  assisted,
  onToggle,
  lang = 'zh',
}) => {
  const isZh = lang === 'zh';
  return (
    <button
      type="button"
      data-testid="guided-mode-toggle"
      aria-pressed={assisted}
      onClick={onToggle}
      title={
        isZh
          ? '家長在旁陪同完成時可開啟：保留全部代幣，並安排之後讓孩子獨立挑戰一次'
          : 'Turn on when helping your child: keeps all Tokens and queues a solo retry later'
      }
      className={`qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
        assisted
          ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
          : 'border-[#E5DFD3] bg-white/90 text-[#78716C] hover:text-[#44403C]'
      }`}
    >
      <Users className="h-3.5 w-3.5 shrink-0" />
      <span>
        {assisted
          ? isZh
            ? '共學中'
            : 'Guided On'
          : isZh
            ? '共學'
            : 'Guided'}
      </span>
    </button>
  );
};
