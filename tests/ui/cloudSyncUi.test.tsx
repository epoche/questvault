// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createInitialPlayerState } from '../../src/core/economy';
import { generateCloudSyncSecret, type CloudSyncLocalConfig } from '../../src/core/cloudSyncConfig';
import { hashParentPin } from '../../src/core/playerHelpers';
import type { PlayerState } from '../../src/core/types';
import { CloudSyncPairModal } from '../../src/ui/components/CloudSyncPairModal';
import type { CloudSyncController } from '../../src/ui/hooks/useCloudSync';
import { ParentCloudSyncPanel } from '../../src/ui/views/parent/ParentCloudSyncPanel';
import { ParentTodayDigestCard } from '../../src/ui/views/parent/ParentTodayDigestCard';
import { ParentView } from '../../src/ui/views/ParentView';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeMockController(
  config: CloudSyncLocalConfig | null,
  overrides?: Partial<CloudSyncController>,
): CloudSyncController {
  return {
    config,
    status: config?.enabled ? 'synced' : 'disabled',
    statusMessage: null,
    lastError: null,
    hasPendingRemoteUpdate: false,
    syncNow: vi.fn(async () => null),
    saveAndEnableConfig: vi.fn(async () => ({
      ok: true,
      action: 'pushed' as const,
      nextConfig: config ?? ({} as CloudSyncLocalConfig),
      message: '已同步至家庭雲端（版本 #1）。',
    })),
    updateConfigPatch: vi.fn(),
    disableSync: vi.fn(),
    ...overrides,
  };
}

describe('Cloud Sync & Today Progress Digest UI', () => {
  it('renders ParentTodayDigestCard for both active day (with sync & Sheet link) and empty day', () => {
    const now = new Date(2026, 11, 31, 18, 15, 0, 0);
    const activePlayer: PlayerState = {
      ...createInitialPlayerState('Mina'),
      runHistory: [
        {
          id: 'run-today-1',
          subjectId: 'english',
          questSetId: 'en-g4-1',
          questSetTitle: 'Brave Explorers',
          tokensEarned: 35,
          maxCombo: 5,
          accuracyPct: 96,
          completedAt: now.toISOString(),
        },
      ],
    };
    const cfg: CloudSyncLocalConfig = {
      version: 1,
      enabled: true,
      endpointUrl: 'https://script.google.com/macros/s/abc/exec',
      secret: generateCloudSyncSecret(),
      deviceId: 'dev_parent_001',
      deviceName: '媽媽手機',
      deviceRole: 'parent-remote',
      autoSync: true,
      startInParentView: true,
      lastSyncedRev: 7,
      lastSyncedAt: now.toISOString(),
      lastRemoteDeviceName: '小孩電腦',
      hasLocalChanges: false,
      localVaultTouched: false,
      pendingTokenDelta: 0,
      pendingStarDustDelta: 0,
      sheetUrl: 'https://docs.google.com/spreadsheets/d/sheet_123',
    };
    const ctrl = makeMockController(cfg);
    const onOpenCloud = vi.fn();

    render(
      <ParentTodayDigestCard
        player={activePlayer}
        cloudSync={ctrl}
        onOpenCloudSettings={onOpenCloud}
        now={now}
      />,
    );

    expect(screen.getByTestId('parent-today-digest-card')).toBeTruthy();
    expect(screen.getByText(/今日進度速覽/)).toBeTruthy();
    expect(screen.getByText(/Brave Explorers/)).toBeTruthy();
    expect(screen.getByTestId('today-digest-sync-meta').textContent).toContain('小孩電腦');
    expect(screen.getByTestId('today-digest-sheet-link').getAttribute('href')).toBe(
      'https://docs.google.com/spreadsheets/d/sheet_123',
    );

    fireEvent.click(screen.getByTestId('today-digest-sync-now-btn'));
    expect(ctrl.syncNow).toHaveBeenCalledWith('sync');

    // Empty unconfigured state
    cleanup();
    render(
      <ParentTodayDigestCard
        player={createInitialPlayerState('Mina')}
        cloudSync={makeMockController(null)}
        onOpenCloudSettings={onOpenCloud}
        now={now}
      />,
    );
    expect(screen.getByTestId('today-digest-empty-notice')).toBeTruthy();
    fireEvent.click(screen.getByTestId('today-digest-setup-cloud-btn'));
    expect(onOpenCloud).toHaveBeenCalledTimes(1);
  });

  it('updates generated Apps Script live as toggles change, maintains scrollable iPad drawer, and renders pairing QR SVG', async () => {
    const secret = generateCloudSyncSecret();
    const ctrl = makeMockController(null);
    const player = createInitialPlayerState('Mina');

    render(<ParentCloudSyncPanel player={player} cloudSync={ctrl} />);

    // Guide is open initially when not configured and must be scroll-safe for iPad 768px height
    const guide = screen.getByTestId('cloud-sync-gas-guide');
    expect(guide.className).toContain('max-h-[58vh]');
    expect(guide.className).toContain('overflow-y-auto');

    // Initially both Sheet and Email are checked
    expect(screen.getByTestId('cloud-sync-gas-code').textContent).toContain('SpreadsheetApp');
    expect(screen.getByTestId('cloud-sync-gas-code').textContent).toContain('MailApp');

    // Unchecking Sheet & Email removes them dynamically from live preview
    fireEvent.click(screen.getByTestId('cloud-opt-sheet-checkbox'));
    fireEvent.click(screen.getByTestId('cloud-opt-email-checkbox'));
    expect(screen.getByTestId('cloud-sync-gas-code').textContent).not.toContain('SpreadsheetApp');
    expect(screen.getByTestId('cloud-sync-gas-code').textContent).not.toContain('MailApp');

    // Enter endpoint + secret -> pairing card appears and generates offline SVG QR code
    fireEvent.change(screen.getByTestId('cloud-endpoint-url-input'), {
      target: { value: 'https://script.google.com/macros/s/demo-family/exec' },
    });
    fireEvent.change(screen.getByTestId('cloud-secret-input'), {
      target: { value: secret },
    });
    expect(screen.getByTestId('cloud-sync-pairing-card')).toBeTruthy();

    fireEvent.click(screen.getByTestId('cloud-toggle-pair-qr-btn'));
    await waitFor(() => {
      const qrBox = screen.getByTestId('cloud-pair-qr-box');
      expect(qrBox.querySelector('svg path')).toBeTruthy();
    });
  });

  it('CloudSyncPairModal enforces dialog a11y, Escape close, and inline error feedback', async () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn(async () => ({ ok: false, message: '密鑰驗證失敗' }));
    render(
      <CloudSyncPairModal
        payload={{
          endpointUrl: 'https://script.google.com/macros/s/abc/exec',
          secret: generateCloudSyncSecret(),
          deviceRole: 'parent-remote',
          deviceName: '媽媽手機',
        }}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    const dlg = screen.getByTestId('cloud-sync-pair-modal');
    expect(dlg.getAttribute('role')).toBe('dialog');
    expect(dlg.getAttribute('aria-modal')).toBe('true');

    fireEvent.change(screen.getByTestId('cloud-pair-confirm-name'), {
      target: { value: '爸爸公司電腦' },
    });
    fireEvent.click(screen.getByTestId('cloud-pair-confirm-btn'));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({ deviceName: '爸爸公司電腦', deviceRole: 'parent-remote' }),
      );
      expect(screen.getByText('密鑰驗證失敗')).toBeTruthy();
    });

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('ParentView auto-unlocks on parent-remote without PIN (triggering mount sync) while keeping PIN/math gate strict on child-primary', () => {
    const basePlayer = createInitialPlayerState('Mina');
    const sharedProps = {
      onExit: vi.fn(),
      onStartEnglishRun: vi.fn(),
      onStartChineseRun: vi.fn(),
      onOpenCustomImporter: vi.fn(),
      onDeleteCustomSet: vi.fn(),
      onSetParentPin: vi.fn(),
    };

    // 1. parent-remote WITHOUT local PIN -> auto-unlocks directly to Overview + Today Digest Card!
    const parentRemoteCtrl = makeMockController({
      version: 1,
      enabled: true,
      endpointUrl: 'https://script.google.com/macros/s/abc/exec',
      secret: generateCloudSyncSecret(),
      deviceId: 'dev_parent_002',
      deviceName: '媽媽手機',
      deviceRole: 'parent-remote',
      autoSync: true,
      startInParentView: true,
      lastSyncedRev: 4,
      hasLocalChanges: false,
      localVaultTouched: false,
      pendingTokenDelta: 0,
      pendingStarDustDelta: 0,
    });
    render(<ParentView player={basePlayer} cloudSync={parentRemoteCtrl} {...sharedProps} />);
    expect(screen.getByTestId('parent-today-digest-card')).toBeTruthy();
    expect(parentRemoteCtrl.syncNow).toHaveBeenCalledWith('pull-only');

    // 2. parent-remote WITH explicit local 4-digit PIN -> STILL requires PIN gate!
    cleanup();
    render(
      <ParentView
        player={{ ...basePlayer, parentPinHash: hashParentPin('4321') }}
        cloudSync={parentRemoteCtrl}
        {...sharedProps}
      />,
    );
    expect(screen.queryByTestId('parent-today-digest-card')).toBeNull();
    expect(screen.getByLabelText('家長 4 位數 PIN 碼')).toBeTruthy();

    // 3. child-primary WITHOUT PIN -> STILL requires math gate (never weakened!)
    cleanup();
    const childPrimaryCtrl = makeMockController({
      version: 1,
      enabled: true,
      endpointUrl: 'https://script.google.com/macros/s/abc/exec',
      secret: generateCloudSyncSecret(),
      deviceId: 'dev_kid_001',
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
      autoSync: true,
      startInParentView: false,
      lastSyncedRev: 4,
      hasLocalChanges: false,
      localVaultTouched: false,
      pendingTokenDelta: 0,
      pendingStarDustDelta: 0,
    });
    render(<ParentView player={basePlayer} cloudSync={childPrimaryCtrl} {...sharedProps} />);
    expect(screen.queryByTestId('parent-today-digest-card')).toBeNull();
    expect(screen.getByLabelText('數學題答案')).toBeTruthy();
  });

  it('Bug #8 & #9 regressions: QR updates reactively without frozen spinner on target edits, and PairModal blocks Escape while busy', async () => {
    const secret = generateCloudSyncSecret();
    const ctrl = makeMockController(null);
    render(<ParentCloudSyncPanel player={createInitialPlayerState('Mina')} cloudSync={ctrl} />);

    fireEvent.change(screen.getByTestId('cloud-endpoint-url-input'), {
      target: { value: 'https://script.google.com/macros/s/qr-reactive/exec' },
    });
    fireEvent.change(screen.getByTestId('cloud-secret-input'), { target: { value: secret } });
    fireEvent.click(screen.getByTestId('cloud-toggle-pair-qr-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('cloud-pair-qr-box').querySelector('svg path')).toBeTruthy();
    });
    const firstPath = screen.getByTestId('cloud-pair-qr-box').querySelector('svg path')!.getAttribute('d');

    // Editing target name while QR is open must regenerate a fresh QR path (NOT freeze on spinner!)
    fireEvent.change(screen.getByTestId('cloud-pair-target-name'), { target: { value: '爸爸公司電腦' } });
    await waitFor(() => {
      const updatedPath = screen
        .getByTestId('cloud-pair-qr-box')
        .querySelector('svg path')
        ?.getAttribute('d');
      expect(updatedPath).toBeTruthy();
      expect(updatedPath).not.toBe(firstPath);
    });

    // Bug #9: Escape key MUST NOT close CloudSyncPairModal while onConfirm is in flight (busy === true)
    cleanup();
    let resolveConfirm!: (v: { ok: boolean; message: string }) => void;
    const pendingConfirm = new Promise<{ ok: boolean; message: string }>((res) => {
      resolveConfirm = res;
    });
    const onCancel = vi.fn();
    render(
      <CloudSyncPairModal
        payload={{
          endpointUrl: 'https://script.google.com/macros/s/abc/exec',
          secret,
          deviceRole: 'parent-remote',
          deviceName: '媽媽手機',
        }}
        onCancel={onCancel}
        onConfirm={() => pendingConfirm}
      />,
    );
    fireEvent.click(screen.getByTestId('cloud-pair-confirm-btn'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).not.toHaveBeenCalled();

    resolveConfirm({ ok: false, message: 'done' });
    await waitFor(() => expect(screen.getByText('done')).toBeTruthy());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('Bugs #2, #3 & #4 regressions: useCloudSync preserves quiz completions on deferred remote flush, respects storageLocked, and never resurrects deleted config on disableSync', async () => {
    const { useCloudSync } = await import('../../src/ui/hooks/useCloudSync');
    const {
      resetCloudSyncBaselineAfterRecovery,
      saveCloudSyncConfig,
      loadCloudSyncConfig,
    } = await import('../../src/core/cloudSyncConfig');
    const { exportPlayerStateCompactJson } = await import('../../src/core/repository');
    const { useRef, useState } = await import('react');

    window.localStorage.clear();
    const secret = generateCloudSyncSecret();
    const baseCfg: CloudSyncLocalConfig = {
      version: 1,
      enabled: true,
      endpointUrl: 'https://script.google.com/macros/s/hook-test/exec',
      secret,
      deviceId: 'dev_hook_test_01',
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
      autoSync: false,
      startInParentView: false,
      lastSyncedRev: 5,
      hasLocalChanges: false,
      localVaultTouched: false,
      pendingTokenDelta: 0,
      pendingStarDustDelta: 0,
    };
    saveCloudSyncConfig(baseCfg);

    // Bug #3 helper check: blank-reset zeroes lastSyncedRev + hasLocalChanges; rollback sets hasLocalChanges=true
    resetCloudSyncBaselineAfterRecovery('blank-reset');
    expect(loadCloudSyncConfig()?.lastSyncedRev).toBe(0);
    expect(loadCloudSyncConfig()?.hasLocalChanges).toBe(false);
    resetCloudSyncBaselineAfterRecovery('rollback-restore');
    expect(loadCloudSyncConfig()?.lastSyncedRev).toBe(0);
    expect(loadCloudSyncConfig()?.hasLocalChanges).toBe(true);

    // Restore baseCfg for hook concurrency tests
    saveCloudSyncConfig(baseCfg);

    let resolveRemotePull!: (resp: Response) => void;
    const remoteRev6: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 150,
      completedQuestSetIds: ['en-g4-remote'],
    };
    const mockFetch = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveRemotePull = resolve;
        }),
    );

    let latestTokens = 100;
    let latestCompleted: string[] = [];
    let latestApi!: ReturnType<typeof useCloudSync>;

    const Harness = ({ locked = false }: { locked?: boolean }) => {
      const [player, setPlayer] = useState<PlayerState>(() => ({
        ...createInitialPlayerState('Mina'),
        tokens: 100,
      }));
      const [inQuiz, setInQuiz] = useState(true);
      const pRef = useRef(player);
      pRef.current = player;
      latestTokens = player.tokens;
      latestCompleted = player.completedQuestSetIds;

      const api = useCloudSync({
        playerRef: pRef,
        isProtectedQuizSession: inQuiz,
        storageLocked: locked,
        onApplyRemotePlayer: (next) => {
          pRef.current = next;
          setPlayer(next);
        },
        fetchImpl: mockFetch as unknown as typeof fetch,
      });
      latestApi = api;

      return (
        <div>
          <button
            type="button"
            data-testid="harness-complete-quiz"
            onClick={() => {
              const prev = pRef.current;
              const next: PlayerState = {
                ...prev,
                tokens: prev.tokens + 30,
                completedQuestSetIds: [...prev.completedQuestSetIds, 'quiz-local-1'],
              };
              pRef.current = next;
              setPlayer(next);
              api.notifyLocalPlayerMutation(prev, next);
            }}
          >
            finish quiz
          </button>
          <button type="button" data-testid="harness-exit-quiz" onClick={() => setInQuiz(false)}>
            exit quiz
          </button>
        </div>
      );
    };

    // Bug #3: storageLocked blocks syncNow completely (0 fetches)
    render(<Harness locked />);
    await latestApi.cloudSync.syncNow('sync');
    expect(mockFetch).not.toHaveBeenCalled();
    cleanup();

    // Bug #2: Remote pull finishes during protected quiz, then kid finishes quiz (+30 tokens), then exits quiz -> BOTH remote (+50) AND kid (+30) = 180 tokens preserved!
    render(<Harness locked={false} />);
    const pullPromise = latestApi.cloudSync.syncNow('pull-only');
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(1));
    resolveRemotePull({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          ok: true,
          rev: 6,
          updatedAt: '2026-12-31T18:00:00.000Z',
          updatedByDevice: '媽媽手機',
          stateJson: exportPlayerStateCompactJson(remoteRev6),
        }),
    } as Response);
    await pullPromise;

    // Kid completes quiz while still inside quiz session
    fireEvent.click(screen.getByTestId('harness-complete-quiz'));
    expect(latestTokens).toBe(130);

    // Kid exits quiz -> deferred remoteRev6 merges cleanly with local +30 delta -> 150 + 30 = 180!
    fireEvent.click(screen.getByTestId('harness-exit-quiz'));
    await waitFor(() => {
      expect(latestTokens).toBe(180);
      expect(latestCompleted).toContain('en-g4-remote');
      expect(latestCompleted).toContain('quiz-local-1');
    });

    // Bug #4: disableSync(true) while a sync is in flight MUST NOT resurrect credentials when fetch resolves!
    mockFetch.mockClear();
    const flightPromise = latestApi.cloudSync.syncNow('pull-only');
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(1));
    latestApi.cloudSync.disableSync(true);
    expect(loadCloudSyncConfig()).toBeNull();
    resolveRemotePull({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          ok: true,
          rev: 7,
          stateJson: exportPlayerStateCompactJson(remoteRev6),
        }),
    } as Response);
    await flightPromise;
    expect(loadCloudSyncConfig()).toBeNull();
  });

  it('Bug #1 regression: merged-and-pushed with mid-flight local edits folds remote state before advancing lastSyncedRev', async () => {
    const { useCloudSync } = await import('../../src/ui/hooks/useCloudSync');
    const { saveCloudSyncConfig, loadCloudSyncConfig } = await import(
      '../../src/core/cloudSyncConfig'
    );
    const { exportPlayerStateCompactJson } = await import('../../src/core/repository');
    const { useRef, useState } = await import('react');

    window.localStorage.clear();
    const secret = generateCloudSyncSecret();
    saveCloudSyncConfig({
      version: 1,
      enabled: true,
      endpointUrl: 'https://script.google.com/macros/s/bug1-test/exec',
      secret,
      deviceId: 'dev_bug1_01',
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
      autoSync: false,
      startInParentView: false,
      lastSyncedRev: 2,
      hasLocalChanges: true,
      localVaultTouched: false,
      pendingTokenDelta: 20,
      pendingStarDustDelta: 0,
    });

    // Server rev=3 already has a parent-scheduled custom list & +10 tokens over rev=2
    const remoteRev3: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 110,
      completedQuestSetIds: ['parent-assigned-unit'],
    };

    let resolveSecondPush!: (resp: Response) => void;
    let callCount = 0;
    const mockFetch = vi.fn(async () => {
      callCount += 1;
      if (callCount === 1) {
        // First push fails with conflict returning remote rev=3
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              ok: false,
              conflict: true,
              rev: 3,
              updatedByDevice: '媽媽手機',
              stateJson: exportPlayerStateCompactJson(remoteRev3),
            }),
        } as Response;
      }
      // Second push (the merged push to rev=4) hangs so we can mutate locally mid-flight!
      return new Promise<Response>((resolve) => {
        resolveSecondPush = resolve;
      });
    }) as unknown as typeof fetch;

    let latestState!: PlayerState;
    let latestApi!: ReturnType<typeof useCloudSync>;

    const Bug1Harness = () => {
      const [player, setPlayer] = useState<PlayerState>(() => ({
        ...createInitialPlayerState('Mina'),
        tokens: 120,
        completedQuestSetIds: ['kid-initial-unit'],
      }));
      const pRef = useRef(player);
      pRef.current = player;
      latestState = player;

      const api = useCloudSync({
        playerRef: pRef,
        isProtectedQuizSession: false,
        onApplyRemotePlayer: (next) => {
          pRef.current = next;
          setPlayer(next);
        },
        fetchImpl: mockFetch,
      });
      latestApi = api;

      return (
        <button
          type="button"
          data-testid="bug1-midflight-edit"
          onClick={() => {
            const prev = pRef.current;
            const next: PlayerState = {
              ...prev,
              tokens: prev.tokens + 15,
              completedQuestSetIds: [...prev.completedQuestSetIds, 'kid-midflight-unit'],
            };
            pRef.current = next;
            setPlayer(next);
            api.notifyLocalPlayerMutation(prev, next);
          }}
        >
          midflight
        </button>
      );
    };

    render(<Bug1Harness />);
    const syncPromise = latestApi.cloudSync.syncNow('sync');

    // Wait until the merged push (call #2) is in flight
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));

    // Kid earns +15 tokens and finishes another unit WHILE call #2 is still in flight!
    fireEvent.click(screen.getByTestId('bug1-midflight-edit'));

    // Now call #2 resolves as rev=4 (merged-and-pushed: 110 remote + 20 initial local = 130 tokens)
    resolveSecondPush({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          ok: true,
          rev: 4,
          updatedAt: '2026-12-31T18:30:00.000Z',
        }),
    } as Response);

    await syncPromise;

    // MUST fold remote 'parent-assigned-unit' AND preserve 'kid-initial-unit' + 'kid-midflight-unit'
    // AND exact PN-Counter tokens = 130 (rev 4 merged) + 15 (mid-flight delta) = 145!
    await waitFor(() => {
      expect(latestState.completedQuestSetIds).toContain('parent-assigned-unit');
      expect(latestState.completedQuestSetIds).toContain('kid-initial-unit');
      expect(latestState.completedQuestSetIds).toContain('kid-midflight-unit');
      expect(latestState.tokens).toBe(145);
    });
    const savedCfg = loadCloudSyncConfig();
    expect(savedCfg?.lastSyncedRev).toBe(4);
    expect(savedCfg?.hasLocalChanges).toBe(true);
    expect(savedCfg?.pendingTokenDelta).toBe(15);
  });

  it('Pass-2 Bugs #1, #2, #3A & #4 regressions: multi-sync quiz deferral never double-counts, deferred pull-only preserves base deltas, mid-flight failed push never reverts mutationId, and unlockStorage enables pairing sync', async () => {
    const { useCloudSync } = await import('../../src/ui/hooks/useCloudSync');
    const { saveCloudSyncConfig, loadCloudSyncConfig } = await import(
      '../../src/core/cloudSyncConfig'
    );
    const { exportPlayerStateCompactJson } = await import('../../src/core/repository');
    const { useRef, useState } = await import('react');

    window.localStorage.clear();
    const secret = generateCloudSyncSecret();

    // --- Pass-2 Bug #1: 2nd sync (merged-and-pushed) during protected quiz must NOT double-count tokens on quiz exit ---
    saveCloudSyncConfig({
      version: 1,
      enabled: true,
      endpointUrl: 'https://script.google.com/macros/s/p2-bug1/exec',
      secret,
      deviceId: 'dev_p2_b1',
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
      autoSync: false,
      startInParentView: false,
      lastSyncedRev: 5,
      hasLocalChanges: false,
      localVaultTouched: false,
      pendingTokenDelta: 0,
      pendingStarDustDelta: 0,
    });

    const remoteRev6: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 150,
      completedQuestSetIds: ['remote-rev6'],
    };

    let fetchPhase = 0;
    const mockFetch1 = vi.fn(async () => {
      fetchPhase += 1;
      if (fetchPhase === 1) {
        // Pull #1 returns rev 6 (150 tokens)
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              ok: true,
              rev: 6,
              stateJson: exportPlayerStateCompactJson(remoteRev6),
            }),
        } as Response;
      }
      if (fetchPhase === 2) {
        // Sync #2 push #1 conflicts with rev 6
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              ok: false,
              conflict: true,
              rev: 6,
              stateJson: exportPlayerStateCompactJson(remoteRev6),
            }),
        } as Response;
      }
      // Sync #2 push #2 commits merged rev 7 (150 + 30 = 180)
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            ok: true,
            rev: 7,
            updatedAt: '2026-12-31T19:00:00.000Z',
          }),
      } as Response;
    });

    let p1Tokens = 100;
    let p1Api!: ReturnType<typeof useCloudSync>;
    const P2Bug1Harness = () => {
      const [player, setPlayer] = useState<PlayerState>(() => ({
        ...createInitialPlayerState('Mina'),
        tokens: 100,
      }));
      const [inQuiz, setInQuiz] = useState(true);
      const pRef = useRef(player);
      pRef.current = player;
      p1Tokens = player.tokens;
      const api = useCloudSync({
        playerRef: pRef,
        isProtectedQuizSession: inQuiz,
        onApplyRemotePlayer: (next) => {
          pRef.current = next;
          setPlayer(next);
        },
        fetchImpl: mockFetch1 as unknown as typeof fetch,
      });
      p1Api = api;
      return (
        <div>
          <button
            type="button"
            data-testid="p2-b1-earn"
            onClick={() => {
              const prev = pRef.current;
              const next = { ...prev, tokens: prev.tokens + 30 };
              pRef.current = next;
              setPlayer(next);
              api.notifyLocalPlayerMutation(prev, next);
            }}
          >
            earn
          </button>
          <button type="button" data-testid="p2-b1-exit" onClick={() => setInQuiz(false)}>
            exit
          </button>
        </div>
      );
    };

    render(<P2Bug1Harness />);
    await p1Api.cloudSync.syncNow('pull-only'); // defers rev6 (150)
    fireEvent.click(screen.getByTestId('p2-b1-earn')); // +30 locally -> 130
    await p1Api.cloudSync.syncNow('sync'); // merges 150+30=180, pushes rev 7, defers rev 7
    fireEvent.click(screen.getByTestId('p2-b1-exit')); // exit quiz -> MUST be exact 180 (NOT 210!)
    await waitFor(() => expect(p1Tokens).toBe(180));
    expect(loadCloudSyncConfig()?.lastSyncedRev).toBe(7);
    expect(loadCloudSyncConfig()?.pendingTokenDelta).toBe(0);
    cleanup();

    // --- Pass-2 Bug #2: deferred pull-only merge preserves base pendingTokenDelta & localVaultTouched ---
    saveCloudSyncConfig({
      version: 1,
      enabled: true,
      endpointUrl: 'https://script.google.com/macros/s/p2-bug2/exec',
      secret,
      deviceId: 'dev_p2_b2',
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
      autoSync: false,
      startInParentView: false,
      lastSyncedRev: 0,
      hasLocalChanges: false,
      localVaultTouched: false,
      pendingTokenDelta: 0,
      pendingStarDustDelta: 0,
    });
    const remoteRev5: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 100,
      vault: { starter: 1 },
    };
    const mockFetch2 = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          ok: true,
          rev: 5,
          stateJson: exportPlayerStateCompactJson(remoteRev5),
        }),
    }));

    let p2Tokens = 200;
    let p2Api!: ReturnType<typeof useCloudSync>;
    const P2Bug2Harness = () => {
      const [player, setPlayer] = useState<PlayerState>(() => ({
        ...createInitialPlayerState('Mina'),
        tokens: 200,
        vault: { starter: 1, rare_card: 1 },
        completedQuestSetIds: ['local-progress'],
      }));
      const [inQuiz, setInQuiz] = useState(true);
      const pRef = useRef(player);
      pRef.current = player;
      p2Tokens = player.tokens;
      const api = useCloudSync({
        playerRef: pRef,
        isProtectedQuizSession: inQuiz,
        onApplyRemotePlayer: (next) => {
          pRef.current = next;
          setPlayer(next);
        },
        fetchImpl: mockFetch2 as unknown as typeof fetch,
      });
      p2Api = api;
      return (
        <div>
          <button
            type="button"
            data-testid="p2-b2-earn"
            onClick={() => {
              const prev = pRef.current;
              const next = { ...prev, tokens: prev.tokens + 30 };
              pRef.current = next;
              setPlayer(next);
              api.notifyLocalPlayerMutation(prev, next);
            }}
          >
            earn
          </button>
          <button type="button" data-testid="p2-b2-exit" onClick={() => setInQuiz(false)}>
            exit
          </button>
        </div>
      );
    };

    render(<P2Bug2Harness />);
    await p2Api.cloudSync.syncNow('pull-only'); // merges rev5 (100) + local (200) -> base delta +100, localVaultTouched: true
    fireEvent.click(screen.getByTestId('p2-b2-earn')); // +30 during quiz
    fireEvent.click(screen.getByTestId('p2-b2-exit')); // exit quiz -> tokens 230, pendingTokenDelta +130, localVaultTouched true!
    await waitFor(() => expect(p2Tokens).toBe(230));
    expect(loadCloudSyncConfig()?.pendingTokenDelta).toBe(130);
    expect(loadCloudSyncConfig()?.localVaultTouched).toBe(true);
    cleanup();

    // --- Pass-2 Bug #3A (mid-flight failed push never reverts newer mutationId) & Bug #4 (unlockStorage clears lock synchronously) ---
    saveCloudSyncConfig({
      version: 1,
      enabled: true,
      endpointUrl: 'https://script.google.com/macros/s/p2-bug3/exec',
      secret,
      deviceId: 'dev_p2_b3',
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
      autoSync: false,
      startInParentView: false,
      lastSyncedRev: 5,
      hasLocalChanges: true,
      localVaultTouched: false,
      pendingTokenDelta: 20,
      pendingStarDustDelta: 0,
      pendingMutationId: 'mut_old_flight',
    });

    let rejectFlight!: (err: Error) => void;
    const mockFetch3 = vi.fn(
      () =>
        new Promise<Response>((_res, rej) => {
          rejectFlight = rej;
        }),
    );

    let p3Api!: ReturnType<typeof useCloudSync>;
    const P2Bug3Harness = () => {
      const [player, setPlayer] = useState<PlayerState>(() => ({
        ...createInitialPlayerState('Mina'),
        tokens: 120,
      }));
      const pRef = useRef(player);
      pRef.current = player;
      const api = useCloudSync({
        playerRef: pRef,
        isProtectedQuizSession: false,
        onApplyRemotePlayer: (next) => {
          pRef.current = next;
          setPlayer(next);
        },
        fetchImpl: mockFetch3 as unknown as typeof fetch,
      });
      p3Api = api;
      return (
        <button
          type="button"
          data-testid="p2-b3-edit"
          onClick={() => {
            const prev = pRef.current;
            const next = { ...prev, tokens: prev.tokens + 15 };
            pRef.current = next;
            setPlayer(next);
            api.notifyLocalPlayerMutation(prev, next);
          }}
        >
          edit
        </button>
      );
    };

    render(<P2Bug3Harness />);
    const failedPushPromise = p3Api.cloudSync.syncNow('sync');
    await waitFor(() => expect(mockFetch3).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByTestId('p2-b3-edit'));
    const newerMutationId = loadCloudSyncConfig()?.pendingMutationId;
    expect(newerMutationId).toBeTruthy();
    expect(newerMutationId).not.toBe('mut_old_flight');

    rejectFlight(new Error('Network timeout'));
    await failedPushPromise;
    // MUST retain newerMutationId (NOT overwrite back to 'mut_old_flight'!)
    expect(loadCloudSyncConfig()?.pendingMutationId).toBe(newerMutationId);
    cleanup();

    // --- Pass-2 Bug #4: saveAndEnableConfig({ unlockStorage: true }) runs immediately even when storageLocked prop was true ---
    const mockFetch4 = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          ok: true,
          rev: 9,
          stateJson: exportPlayerStateCompactJson(remoteRev6),
        }),
    }));
    let p4Api!: ReturnType<typeof useCloudSync>;
    const P2Bug4Harness = () => {
      const [player, setPlayer] = useState<PlayerState>(() => createInitialPlayerState('Mina'));
      const pRef = useRef(player);
      pRef.current = player;
      p4Api = useCloudSync({
        playerRef: pRef,
        isProtectedQuizSession: false,
        storageLocked: true,
        onApplyRemotePlayer: (next) => {
          pRef.current = next;
          setPlayer(next);
        },
        fetchImpl: mockFetch4 as unknown as typeof fetch,
      });
      return <div />;
    };
    render(<P2Bug4Harness />);
    const unlockedOutcome = await p4Api.cloudSync.saveAndEnableConfig(
      {
        version: 1,
        enabled: true,
        endpointUrl: 'https://script.google.com/macros/s/p2-bug4/exec',
        secret,
        deviceId: 'dev_p2_b4',
        deviceName: '媽媽手機',
        deviceRole: 'parent-remote',
        autoSync: true,
        startInParentView: true,
        lastSyncedRev: 0,
        hasLocalChanges: false,
        localVaultTouched: false,
        pendingTokenDelta: 0,
        pendingStarDustDelta: 0,
      },
      { syncImmediately: true, unlockStorage: true },
    );
    expect(unlockedOutcome?.ok).toBe(true);
    expect(mockFetch4).toHaveBeenCalledTimes(1);
  });

  it('Security hardening UI: masks 32-char sync secret by default with reveal toggle and rejects non-Google HTTPS endpoints', async () => {
    const secret = generateCloudSyncSecret();
    const ctrl = makeMockController(null);
    render(<ParentCloudSyncPanel player={createInitialPlayerState('Mina')} cloudSync={ctrl} />);

    // 1. Secret input MUST default to type="password" and toggle cleanly via accessible button
    const secretInput = screen.getByTestId('cloud-secret-input') as HTMLInputElement;
    const toggleBtn = screen.getByTestId('cloud-toggle-secret-visibility-btn');
    expect(secretInput.type).toBe('password');
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(toggleBtn);
    expect(secretInput.type).toBe('text');
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(toggleBtn);
    expect(secretInput.type).toBe('password');
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('false');

    // 2. Non-Google HTTPS phishing URL must NOT render pairing card and must show strict rejection notice on test/save
    fireEvent.change(screen.getByTestId('cloud-endpoint-url-input'), {
      target: { value: 'https://evil.example/macros/s/fake/exec' },
    });
    fireEvent.change(secretInput, { target: { value: secret } });
    expect(screen.queryByTestId('cloud-sync-pairing-card')).toBeNull();

    fireEvent.click(screen.getByTestId('cloud-test-and-enable-btn'));
    await waitFor(() => {
      const notice = screen.getByTestId('cloud-sync-panel-notice');
      expect(notice.textContent).toContain('script.google.com');
    });
    expect(ctrl.saveAndEnableConfig).not.toHaveBeenCalled();
  });
});
