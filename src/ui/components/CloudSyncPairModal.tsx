import React, { useEffect, useRef, useState } from 'react';
import { Cloud, ShieldAlert, X } from 'lucide-react';
import {
  sanitizeDeviceName,
  type CloudPairingPayload,
  type CloudSyncDeviceRole,
} from '../../core/cloudSyncConfig';
import { useDialogA11y } from '../hooks/useDialogA11y';

export interface CloudSyncPairModalProps {
  payload: CloudPairingPayload | null;
  onCancel: () => void;
  onConfirm: (confirmed: CloudPairingPayload) => Promise<{ ok: boolean; message: string }>;
}

export const CloudSyncPairModal: React.FC<CloudSyncPairModalProps> = ({
  payload,
  onCancel,
  onConfirm,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const mountedRef = useRef(true);
  const activePayloadRef = useRef<CloudPairingPayload | null>(payload);
  activePayloadRef.current = payload;

  const [deviceName, setDeviceName] = useState(payload?.deviceName ?? '家長手機');
  const [deviceRole, setDeviceRole] = useState<CloudSyncDeviceRole>(
    payload?.deviceRole ?? 'parent-remote',
  );
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dialogRef = useDialogA11y<HTMLDivElement>({
    open: Boolean(payload),
    onClose: onCancel,
    canClose: !busy,
    initialFocusRef: closeBtnRef,
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!payload) return;
    setDeviceName(payload.deviceName);
    setDeviceRole(payload.deviceRole);
    setBusy(false);
    setErrorMsg(null);
  }, [payload]);

  if (!payload) return null;

  const maskedEndpoint =
    payload.endpointUrl.length > 52
      ? `${payload.endpointUrl.slice(0, 38)}…${payload.endpointUrl.slice(-10)}`
      : payload.endpointUrl;

  const handleConfirm = async () => {
    if (busy) return;
    const capturedPayload = payload;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await onConfirm({
        endpointUrl: capturedPayload.endpointUrl,
        secret: capturedPayload.secret,
        deviceRole,
        deviceName: sanitizeDeviceName(
          deviceName,
          deviceRole === 'parent-remote' ? '家長裝置' : '小孩主力裝置',
        ),
      });
      if (!mountedRef.current || activePayloadRef.current !== capturedPayload) return;
      if (!res.ok) {
        setErrorMsg(res.message);
        setBusy(false);
      }
    } catch {
      if (!mountedRef.current || activePayloadRef.current !== capturedPayload) return;
      setErrorMsg('綁定過程發生網路異常，請稍後再試。');
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cloud-pair-modal-title"
        data-testid="cloud-sync-pair-modal"
        className="qv-surface w-full max-w-md rounded-3xl border-2 border-[#4A3426] bg-white p-5 sm:p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-[#4A3426] bg-[#ECFDF5] text-[#059669]">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="cloud-pair-modal-title"
                className="font-display text-lg font-extrabold text-[#1C1917]"
              >
                綁定家庭私有雲同步
              </h2>
              <p className="text-xs font-semibold text-[#57534E]">
                確認後會立即拉取孩子的最新學習進度
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="關閉配對視窗"
            className="qv-btn rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] p-2 text-[#57534E] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] p-3 text-xs space-y-1">
          <div className="font-extrabold text-[#4A3426]">同步端點：</div>
          <div className="font-mono text-[11px] text-[#57534E] break-all">{maskedEndpoint}</div>
        </div>

        <div className="space-y-2.5">
          <div>
            <label
              htmlFor="cloud-pair-confirm-name"
              className="block text-xs font-extrabold text-[#4A3426] mb-1"
            >
              這台裝置的顯示名稱
            </label>
            <input
              id="cloud-pair-confirm-name"
              data-testid="cloud-pair-confirm-name"
              type="text"
              maxLength={24}
              disabled={busy}
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              className="w-full rounded-xl border-2 border-[#D6C7B2] bg-white px-3 py-2 text-sm font-bold text-[#1C1917] focus:border-[#059669] focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="space-y-1">
            <span className="block text-xs font-extrabold text-[#4A3426]">裝置使用模式</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                aria-pressed={deviceRole === 'parent-remote'}
                onClick={() => setDeviceRole('parent-remote')}
                className={`qv-btn min-h-[42px] rounded-xl border-2 px-2.5 py-2 text-xs font-extrabold disabled:opacity-60 ${
                  deviceRole === 'parent-remote'
                    ? 'border-[#4A3426] bg-[#4F46E5] text-white'
                    : 'border-[#E5DFD3] bg-[#FAF7F2] text-[#57534E]'
                }`}
              >
                👀 家長遠端看板
              </button>
              <button
                type="button"
                disabled={busy}
                aria-pressed={deviceRole === 'child-primary'}
                onClick={() => setDeviceRole('child-primary')}
                className={`qv-btn min-h-[42px] rounded-xl border-2 px-2.5 py-2 text-xs font-extrabold disabled:opacity-60 ${
                  deviceRole === 'child-primary'
                    ? 'border-[#4A3426] bg-[#2563EB] text-white'
                    : 'border-[#E5DFD3] bg-[#FAF7F2] text-[#57534E]'
                }`}
              >
                👧 孩子練習裝置
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-[11px] font-semibold text-[#92400E]">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#D97706]" />
          <span>
            網址列中的私密配對參數已自動清除，且系統僅接受官方 Google Apps Script（script.google.com）端點。僅確認是您自己家庭產生的配對碼時再按下綁定。
          </span>
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-xs font-extrabold text-[#BE123C]">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="qv-btn min-h-[44px] rounded-2xl border border-[#D6C7B2] bg-white px-4 py-2 text-xs font-extrabold text-[#57534E] disabled:opacity-50"
          >
            取消
          </button>
          <button
            type="button"
            data-testid="cloud-pair-confirm-btn"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className="qv-arcade-btn min-h-[44px] rounded-2xl border-2 border-[#4A3426] bg-[#059669] px-5 py-2 font-display text-xs sm:text-sm font-extrabold text-white disabled:opacity-60"
            style={{ borderBottomColor: '#065F46' }}
          >
            {busy ? '連線同步中…' : '確認綁定並立即拉取進度'}
          </button>
        </div>
      </div>
    </div>
  );
};
