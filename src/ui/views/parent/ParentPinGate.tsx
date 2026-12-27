import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, RefreshCw } from 'lucide-react';
import { createParentGateChallenge, verifyParentPin } from '../../../core/analytics';

const GATE_COOLDOWN_SEC = 8;

interface ParentPinGateProps {
  hasSavedPin: boolean;
  parentPinHash?: string;
  onExit: () => void;
  onUnlock: (viaMathReset: boolean) => void;
}

export const ParentPinGate: React.FC<ParentPinGateProps> = ({
  hasSavedPin,
  parentPinHash,
  onExit,
  onUnlock,
}) => {
  const [gateMode, setGateMode] = useState<'pin' | 'math'>(() => (hasSavedPin ? 'pin' : 'math'));
  const [challenge, setChallenge] = useState(() => createParentGateChallenge());
  const [mathInput, setMathInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [wrongCount, setWrongCount] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [gateError, setGateError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setTimeout(() => setCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldownSec]);

  const registerGateMiss = (msg: string, rotateMath: boolean) => {
    const nextMiss = wrongCount + 1;
    if (nextMiss >= 3) {
      setWrongCount(0);
      setCooldownSec(GATE_COOLDOWN_SEC);
      setGateError(`連續答錯 3 次，請等 ${GATE_COOLDOWN_SEC} 秒後再試！`);
    } else {
      setWrongCount(nextMiss);
      setGateError(msg);
    }
    if (rotateMath) {
      setChallenge(createParentGateChallenge());
      setMathInput('');
    } else {
      setPinInput('');
    }
  };

  const handleSubmitMathGate = () => {
    if (cooldownSec > 0) return;
    const trimmed = mathInput.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      setGateError('請輸入純數字答案喔！');
      return;
    }
    const val = Number.parseInt(trimmed, 10);
    if (val === challenge.answer) {
      setGateError(null);
      setWrongCount(0);
      onUnlock(hasSavedPin);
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
      setGateError(null);
      setWrongCount(0);
      onUnlock(false);
    } else {
      registerGateMiss('PIN 碼不正確，請再試一次（或點下方改用數學題重設）。', false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-6">
      <button
        type="button"
        onClick={onExit}
        className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>返回學習主頁</span>
      </button>

      <div className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] text-[#B45309]">
          {gateMode === 'pin' ? <Lock className="h-7 w-7" /> : <KeyRound className="h-7 w-7" />}
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold text-[#1C1917]">
            家長檢視室 Parent Corner
          </h1>
          <p className="text-sm font-semibold text-[#57534E]">
            {gateMode === 'pin'
              ? '請輸入您的 4 位數家長 PIN 碼快速進入'
              : '請手打輸入下方國中數學題答案（進入後可自訂 4 位數 PIN 碼）'}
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
              className="w-full rounded-2xl border-2 border-[#1C1917] bg-[#FAF7F2] px-4 py-3.5 text-center font-display text-3xl font-extrabold tracking-[0.5em] text-[#1C1917] tabular-nums focus:bg-white focus:outline-none"
            />

            <button
              type="button"
              disabled={cooldownSec > 0 || pinInput.length < 4}
              onClick={handleSubmitPinGate}
              className={`qv-arcade-btn min-h-[48px] w-full rounded-2xl border-2 font-display text-base font-extrabold ${
                cooldownSec > 0 || pinInput.length < 4
                  ? 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
                  : 'border-[#1C1917] bg-[#2563EB] text-white'
              }`}
              style={cooldownSec === 0 && pinInput.length === 4 ? { borderBottomColor: '#1E3A8A' } : undefined}
            >
              {cooldownSec > 0 ? `請稍候 ${cooldownSec} 秒…` : '解鎖進入'}
            </button>

            <button
              type="button"
              onClick={() => {
                setGateMode('math');
                setGateError(null);
                setMathInput('');
                setChallenge(createParentGateChallenge());
              }}
              className="text-xs font-extrabold text-[#2563EB] hover:underline"
            >
              忘記 PIN 碼？改用國中數學題解鎖並重設 →
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] py-4 px-5 space-y-1.5">
              <span className="inline-block rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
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
                className="min-w-0 flex-1 rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-3 text-center font-display text-xl font-extrabold text-[#1C1917] tabular-nums focus:outline-none"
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
                  : 'border-[#1C1917] bg-[#2563EB] text-white'
              }`}
              style={
                cooldownSec === 0 && mathInput.trim().length > 0
                  ? { borderBottomColor: '#1E3A8A' }
                  : undefined
              }
            >
              {cooldownSec > 0 ? `請稍候 ${cooldownSec} 秒…` : '驗證答案並進入'}
            </button>

            {hasSavedPin && (
              <button
                type="button"
                onClick={() => {
                  setGateMode('pin');
                  setGateError(null);
                  setPinInput('');
                }}
                className="text-xs font-extrabold text-[#57534E] hover:underline"
              >
                ← 返回使用 4 位數 PIN 碼登入
              </button>
            )}
          </div>
        )}

        {gateError && (
          <p className="text-xs font-extrabold text-[#DC2626]">{gateError}</p>
        )}
      </div>
    </div>
  );
};
