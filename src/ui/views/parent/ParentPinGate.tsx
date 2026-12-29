import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import {
  createParentGateChallenge,
  PARENT_RECOVERY_HASH_RE,
  verifyParentPin,
  verifyParentRecoveryPhrase,
} from '../../../core/analytics';

const PIN_LOCKOUT_STORAGE_KEY = 'questvault.pinGate.lockout.v1';

interface PersistedLockoutState {
  wrongCount: number;
  lockoutUntilMs: number;
}

function readPersistedLockout(): PersistedLockoutState {
  if (typeof window === 'undefined') return { wrongCount: 0, lockoutUntilMs: 0 };
  try {
    const raw = window.localStorage?.getItem(PIN_LOCKOUT_STORAGE_KEY);
    if (!raw) return { wrongCount: 0, lockoutUntilMs: 0 };
    const parsed = JSON.parse(raw) as Partial<PersistedLockoutState>;
    const wrongCount =
      typeof parsed.wrongCount === 'number' && Number.isFinite(parsed.wrongCount)
        ? Math.max(0, Math.min(20, Math.floor(parsed.wrongCount)))
        : 0;
    const lockoutUntilMs =
      typeof parsed.lockoutUntilMs === 'number' && Number.isFinite(parsed.lockoutUntilMs)
        ? parsed.lockoutUntilMs
        : 0;
    return { wrongCount, lockoutUntilMs };
  } catch {
    return { wrongCount: 0, lockoutUntilMs: 0 };
  }
}

function writePersistedLockout(state: PersistedLockoutState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(PIN_LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore restricted storage
  }
}

export function clearPersistedPinLockout(): void {
  writePersistedLockout({ wrongCount: 0, lockoutUntilMs: 0 });
}

interface ParentPinGateProps {
  hasSavedPin: boolean;
  parentPinHash?: string;
  parentRecoveryHash?: string;
  onExit: () => void;
  onUnlock: (viaRecoveryReset: boolean) => void;
}

export const ParentPinGate: React.FC<ParentPinGateProps> = ({
  hasSavedPin,
  parentPinHash,
  parentRecoveryHash,
  onExit,
  onUnlock,
}) => {
  const hasRecoveryPhrase = Boolean(
    parentRecoveryHash && PARENT_RECOVERY_HASH_RE.test(parentRecoveryHash),
  );
  const [gateMode, setGateMode] = useState<'pin' | 'recovery' | 'math'>(() =>
    hasSavedPin ? 'pin' : 'math',
  );
  const [challenge, setChallenge] = useState(() => createParentGateChallenge());
  const [mathInput, setMathInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [wrongCount, setWrongCount] = useState<number>(() => readPersistedLockout().wrongCount);
  const [cooldownSec, setCooldownSec] = useState<number>(() => {
    const until = readPersistedLockout().lockoutUntilMs;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  });
  const [gateError, setGateError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setTimeout(() => {
      const until = readPersistedLockout().lockoutUntilMs;
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setCooldownSec(remaining > 0 ? remaining : Math.max(0, cooldownSec - 1));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [cooldownSec]);

  const registerGateMiss = (msg: string, rotateMath: boolean) => {
    const nextMiss = wrongCount + 1;
    if (nextMiss >= 3 && nextMiss % 3 === 0) {
      // Exponential backoff: 3 misses -> 30s, 6+ misses -> 300s (5 min), persisted across remounts
      const lockSec = nextMiss >= 6 ? 300 : 30;
      const lockoutUntilMs = Date.now() + lockSec * 1000;
      setWrongCount(nextMiss);
      setCooldownSec(lockSec);
      writePersistedLockout({ wrongCount: nextMiss, lockoutUntilMs });
      setGateError(
        lockSec >= 300
          ? `連續答錯 ${nextMiss} 次，已啟動 5 分鐘安全冷卻，請稍後再試！`
          : `連續答錯 ${nextMiss} 次，請等待 ${lockSec} 秒後再試！`,
      );
    } else {
      setWrongCount(nextMiss);
      writePersistedLockout({ wrongCount: nextMiss, lockoutUntilMs: 0 });
      setGateError(msg);
    }
    if (rotateMath) {
      setChallenge(createParentGateChallenge());
      setMathInput('');
    } else if (gateMode === 'recovery') {
      setRecoveryInput('');
    } else {
      setPinInput('');
    }
  };

  const handleUnlockSuccess = (viaRecoveryReset: boolean) => {
    setGateError(null);
    setWrongCount(0);
    setCooldownSec(0);
    clearPersistedPinLockout();
    onUnlock(viaRecoveryReset);
  };

  const handleSubmitMathGate = () => {
    // Math gate is ONLY permitted when no custom 4-digit PIN has been configured yet
    if (hasSavedPin || cooldownSec > 0) return;
    const trimmed = mathInput.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      setGateError('請輸入純數字答案喔！');
      return;
    }
    const val = Number.parseInt(trimmed, 10);
    if (val === challenge.answer) {
      handleUnlockSuccess(false);
    } else {
      registerGateMiss('答案不正確，已換一題新題目，請再試一次！', true);
    }
  };

  const handleSubmitPinGate = () => {
    if (cooldownSec > 0) return;
    if (!/^\d{4}$/.test(pinInput)) {
      setGateError('請輸入 4 位數字 PIN 碼！');
      return;
    }
    if (verifyParentPin(pinInput, parentPinHash)) {
      handleUnlockSuccess(false);
    } else {
      registerGateMiss(
        hasRecoveryPhrase
          ? 'PIN 碼不正確，請再試一次（或點下方使用家長復原暗號重設）。'
          : 'PIN 碼不正確，請再試一次。',
        false,
      );
    }
  };

  const handleSubmitRecoveryGate = () => {
    if (cooldownSec > 0 || !hasRecoveryPhrase) return;
    if (recoveryInput.trim().length < 2) {
      setGateError('請輸入完整的家長復原暗號！');
      return;
    }
    if (verifyParentRecoveryPhrase(recoveryInput, parentRecoveryHash)) {
      handleUnlockSuccess(true);
    } else {
      registerGateMiss('復原暗號不正確，請再確認大小寫或文字內容。', false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-6">
      <button
        type="button"
        onClick={onExit}
        className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>返回學習主頁</span>
      </button>

      <div className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#4A3426] bg-[#FEF3C7] text-[#B45309]">
          {gateMode === 'pin' ? (
            <Lock className="h-7 w-7" />
          ) : gateMode === 'recovery' ? (
            <ShieldAlert className="h-7 w-7" />
          ) : (
            <KeyRound className="h-7 w-7" />
          )}
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold text-[#1C1917]">
            家長檢視室 Parent Corner
          </h1>
          <p className="text-sm font-semibold text-[#57534E]">
            {gateMode === 'pin'
              ? '請輸入您的 4 位數家長 PIN 碼快速進入'
              : gateMode === 'recovery'
                ? '請輸入您當初綁定的「家長復原暗號」以解鎖並重設 PIN 碼'
                : '尚未設定 PIN 碼：請輸入下方國中數學題答案（建議進入後立刻設定 4 位數 PIN 與復原暗號）'}
          </p>
        </div>

        {gateMode === 'pin' ? (
          <div className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              disabled={cooldownSec > 0}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                setPinInput(digits);
                setGateError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmitPinGate();
              }}
              placeholder="••••"
              aria-label="家長 4 位數 PIN 碼"
              className="w-full rounded-2xl border-2 border-[#4A3426] bg-[#FAF7F2] px-4 py-3.5 text-center font-display text-3xl font-extrabold tracking-[0.5em] text-[#1C1917] tabular-nums focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />

            <button
              type="button"
              disabled={cooldownSec > 0 || pinInput.length < 4}
              onClick={handleSubmitPinGate}
              className={`qv-arcade-btn min-h-[48px] w-full rounded-2xl border-2 font-display text-base font-extrabold ${
                cooldownSec > 0 || pinInput.length < 4
                  ? 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
                  : 'border-[#4A3426] bg-[#2563EB] text-white'
              }`}
              style={
                cooldownSec === 0 && pinInput.length === 4
                  ? { borderBottomColor: '#1E3A8A' }
                  : undefined
              }
            >
              {cooldownSec > 0 ? `請稍候 ${cooldownSec} 秒…` : '解鎖進入'}
            </button>

            {hasRecoveryPhrase ? (
              <button
                type="button"
                data-testid="switch-to-recovery-btn"
                onClick={() => {
                  setGateMode('recovery');
                  setGateError(null);
                  setRecoveryInput('');
                }}
                className="min-h-[44px] text-xs font-extrabold text-[#2563EB] hover:underline"
              >
                忘記 PIN 碼？使用家長復原暗號重設 →
              </button>
            ) : (
              <p className="rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#57534E]">
                🔒 已啟用 4 位數 PIN 保護（無數學題後門）。進入家長室後建議補設「家長復原暗號」以防遺忘。
              </p>
            )}
          </div>
        ) : gateMode === 'recovery' ? (
          <div className="space-y-3">
            <input
              type="text"
              value={recoveryInput}
              disabled={cooldownSec > 0}
              onChange={(e) => {
                setRecoveryInput(e.target.value.slice(0, 40));
                setGateError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmitRecoveryGate();
              }}
              placeholder="輸入家長復原暗號"
              aria-label="家長復原暗號"
              data-testid="parent-recovery-input"
              className="w-full rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-3 text-center text-base font-extrabold text-[#1C1917] focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
            <button
              type="button"
              data-testid="parent-recovery-submit-btn"
              disabled={cooldownSec > 0 || recoveryInput.trim().length < 2}
              onClick={handleSubmitRecoveryGate}
              className={`qv-arcade-btn min-h-[48px] w-full rounded-2xl border-2 font-display text-base font-extrabold ${
                cooldownSec > 0 || recoveryInput.trim().length < 2
                  ? 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
                  : 'border-[#4A3426] bg-[#0F766E] text-white'
              }`}
              style={
                cooldownSec === 0 && recoveryInput.trim().length >= 2
                  ? { borderBottomColor: '#134E4A' }
                  : undefined
              }
            >
              {cooldownSec > 0 ? `請稍候 ${cooldownSec} 秒…` : '驗證暗號並重設 PIN'}
            </button>
            <button
              type="button"
              onClick={() => {
                setGateMode('pin');
                setGateError(null);
                setPinInput('');
              }}
              className="min-h-[44px] text-xs font-extrabold text-[#57534E] hover:underline"
            >
              ← 返回使用 4 位數 PIN 碼登入
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] py-4 px-5 space-y-1.5">
              <span className="inline-block rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-xs font-extrabold text-[#92400E]">
                {challenge.categoryLabel}
              </span>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917] tabular-nums">
                {challenge.prompt}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={mathInput}
                disabled={cooldownSec > 0}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^\d-]/g, '').slice(0, 6);
                  setMathInput(cleaned);
                  setGateError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSubmitMathGate();
                }}
                placeholder="輸入整數答案"
                aria-label="數學題答案"
                className="min-w-0 flex-1 rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-3 text-center font-display text-xl font-extrabold text-[#1C1917] tabular-nums focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
              />
              <button
                type="button"
                disabled={cooldownSec > 0}
                onClick={() => {
                  setChallenge(createParentGateChallenge());
                  setMathInput('');
                  setGateError(null);
                }}
                aria-label="換一題數學題"
                className="qv-btn inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-white text-[#57534E]"
              >
                <RefreshCw className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              disabled={cooldownSec > 0 || mathInput.trim().length === 0}
              onClick={handleSubmitMathGate}
              className={`qv-arcade-btn min-h-[48px] w-full rounded-2xl border-2 font-display text-base font-extrabold ${
                cooldownSec > 0 || mathInput.trim().length === 0
                  ? 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
                  : 'border-[#4A3426] bg-[#2563EB] text-white'
              }`}
              style={
                cooldownSec === 0 && mathInput.trim().length > 0
                  ? { borderBottomColor: '#1E3A8A' }
                  : undefined
              }
            >
              {cooldownSec > 0 ? `請稍候 ${cooldownSec} 秒…` : '驗證答案並進入'}
            </button>
          </div>
        )}

        {gateError && (
          <p className="text-xs font-extrabold text-[#DC2626]">{gateError}</p>
        )}
      </div>
    </div>
  );
};
