import React from 'react';
import { AlertTriangle, Download, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import {
  importPlayerStateJson,
  loadRollbackSnapshot,
  mergePreservedLocalSecurity,
  ROLLBACK_STORAGE_KEY,
  STORAGE_KEY,
} from '../../core/repository';

function scrubPinFieldsFromRawJson(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const safe = { ...(parsed as Record<string, unknown>) };
      delete safe.parentPinHash;
      delete safe.parentPin;
      delete safe.parentRecoveryHash;
      if (
        safe.weeklyReportEmailConfig &&
        typeof safe.weeklyReportEmailConfig === 'object' &&
        !Array.isArray(safe.weeklyReportEmailConfig)
      ) {
        const emailCfg = { ...(safe.weeklyReportEmailConfig as Record<string, unknown>) };
        delete emailCfg.webhookUrl;
        delete emailCfg.webhookSecret;
        if (Array.isArray(emailCfg.recipients) && emailCfg.recipients.length > 0) {
          safe.weeklyReportEmailConfig = emailCfg;
        } else {
          delete safe.weeklyReportEmailConfig;
        }
      }
      return JSON.stringify(safe, null, 2);
    }
  } catch {
    // Fall through to regex scrub for partially corrupt JSON
  }
  return raw
    .replace(/"parentPinHash"\s*:\s*"[^"]*"\s*,?/g, '')
    .replace(/"parentPin"\s*:\s*"[^"]*"\s*,?/g, '')
    .replace(/"parentRecoveryHash"\s*:\s*"[^"]*"\s*,?/g, '')
    .replace(/"webhookUrl"\s*:\s*"[^"]*"\s*,?/g, '')
    .replace(/"webhookSecret"\s*:\s*"[^"]*"\s*,?/g, '');
}

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
  errorMessage: string;
  confirmReset: boolean;
  statusNote: string | null;
}

function detectChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err ?? '');
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    msg,
  );
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      isChunkError: false,
      errorMessage: '',
      confirmReset: false,
      statusNote: null,
    };
  }

  static getDerivedStateFromError(error: unknown): Partial<AppErrorBoundaryState> {
    return {
      hasError: true,
      isChunkError: detectChunkLoadError(error),
      errorMessage: error instanceof Error ? error.message.slice(0, 180) : 'Unexpected error',
    };
  }

  componentDidCatch(_error: unknown): void {
    // Error captured safely in boundary state; no external telemetry is ever sent.
  }

  private handleReload = (): void => {
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false, confirmReset: false, statusNote: null });
    }
  };

  private handleExportRawBackup = (): void => {
    try {
      const raw = window.localStorage?.getItem(STORAGE_KEY);
      if (!raw) {
        this.setState({ statusNote: '找不到可匯出的本機存檔。' });
        return;
      }
      const safePayload = scrubPinFieldsFromRawJson(raw);
      const blob = new Blob([safePayload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'questvault-recovery-backup.json';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.setState({
        statusNote: '已匯出目前本機存檔（questvault-recovery-backup.json，已自動排除家長 PIN 與寄信密鑰）。',
      });
    } catch {
      this.setState({ statusNote: '目前瀏覽器環境無法下載檔案，請稍後再試。' });
    }
  };

  private handleRestoreRollback = (): void => {
    try {
      const prev = loadRollbackSnapshot();
      if (!prev) {
        this.setState({ statusNote: '找不到上一份自動備份可還原。' });
        return;
      }
      let nextToWrite = prev;
      const currentRaw = window.localStorage?.getItem(STORAGE_KEY);
      if (currentRaw) {
        const parsedCurrent = importPlayerStateJson(currentRaw);
        if (parsedCurrent.ok) {
          nextToWrite = mergePreservedLocalSecurity(parsedCurrent.state, prev);
        }
      }
      window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(nextToWrite));
      window.location.reload();
    } catch {
      this.setState({ statusNote: '還原上一份自動備份時發生錯誤。' });
    }
  };

  private handleSafeReset = (): void => {
    if (!this.state.confirmReset) {
      this.setState({ confirmReset: true });
      return;
    }
    try {
      const existing = window.localStorage?.getItem(STORAGE_KEY);
      if (existing && !window.localStorage?.getItem(ROLLBACK_STORAGE_KEY)) {
        window.localStorage?.setItem(ROLLBACK_STORAGE_KEY, existing);
      }
      window.localStorage?.removeItem(STORAGE_KEY);
    } catch {
      // Ignore restricted storage environments
    }
    this.handleReload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let hasRollback = false;
    try {
      hasRollback = Boolean(loadRollbackSnapshot());
    } catch {
      hasRollback = false;
    }

    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#FAF7F2] px-4 py-10 text-[#1C1917]">
        <div
          role="alert"
          className="qv-surface w-full max-w-lg rounded-3xl border-2 border-[#1C1917] bg-white p-6 sm:p-8 space-y-5 shadow-md"
        >
          <div className="flex items-start gap-3">
            <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] text-[#B45309]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                {this.state.isChunkError
                  ? '離線或頁面載入中斷 · Page Load Paused'
                  : '畫面暫時遇到小狀況 · Something Went Wrong'}
              </h1>
              <p className="text-sm font-semibold text-[#57534E] leading-relaxed">
                {this.state.isChunkError
                  ? '這個分頁的離線檔案還沒快取完成，或網路剛好中斷。請連上網路後點「重新載入」，你的學習進度都安全保存著！'
                  : '別擔心，你的學習進度還安全保存在這台裝置中。可以先點「重新載入」，或先匯出備份檔再還原。'}
              </p>
            </div>
          </div>

          {this.state.errorMessage && (
            <p className="rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#57534E] break-all">
              {this.state.errorMessage}
            </p>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={this.handleReload}
              className="qv-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2.5 font-display text-sm font-extrabold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              <span>重新載入 Reload</span>
            </button>

            <button
              type="button"
              onClick={this.handleExportRawBackup}
              className="qv-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-2.5 text-sm font-extrabold text-[#1C1917]"
            >
              <Download className="h-4 w-4 text-[#059669]" />
              <span>匯出存檔備份</span>
            </button>

            {hasRollback && (
              <button
                type="button"
                onClick={this.handleRestoreRollback}
                className="qv-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#ECFDF5] px-4 py-2.5 text-sm font-extrabold text-[#047857]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>回復上一份自動備份</span>
              </button>
            )}
          </div>

          <div className="border-t border-[#E7E2D8] pt-4 space-y-2">
            <button
              type="button"
              onClick={this.handleSafeReset}
              className="qv-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] px-4 py-2 text-xs font-extrabold text-[#BE123C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>
                {this.state.confirmReset
                  ? '再點一次確認重設本機存檔（請先匯出備份）'
                  : '若重複無法開啟，點此重設異常存檔'}
              </span>
            </button>

            {this.state.statusNote && (
              <p className="text-xs font-bold text-[#047857]">{this.state.statusNote}</p>
            )}
          </div>
        </div>
      </div>
    );
  }
}
