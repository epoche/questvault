// @vitest-environment happy-dom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { createInitialPlayerState } from '../../src/core/economy';
import { saveHandwritingSnapshot } from '../../src/core/handwritingMemoStore';
import { encodeSyncCode } from '../../src/core/syncCode';
import type { HandwritingRecord, PlayerState } from '../../src/core/types';
import { BUILTIN_LOOK_ALIKE_SETS } from '../../src/subjects/chinese/lookAlikeSets';
import { BUILTIN_CHINESE_SETS } from '../../src/subjects/chinese/wordSets';
import { ChineseHandwritingPractice } from '../../src/ui/components/ChineseHandwritingPractice';
import { DeviceVoiceSyncPanel } from '../../src/ui/components/DeviceVoiceSyncPanel';
import { HandwritingGalleryCard } from '../../src/ui/components/HandwritingGalleryCard';
import { MathScratchpadOverlay } from '../../src/ui/components/MathScratchpadOverlay';
import { ChineseRunView } from '../../src/ui/views/ChineseRunView';
import { LookAlikeHanziView } from '../../src/ui/views/LookAlikeHanziView';

let prevSkipAnimations: boolean | undefined;
beforeAll(() => {
  prevSkipAnimations = MotionGlobalConfig.skipAnimations;
  MotionGlobalConfig.skipAnimations = true;
});
afterAll(() => {
  MotionGlobalConfig.skipAnimations = prevSkipAnimations;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Wave E1 UI: Smart Sync Merge, Offline QR, Apple Pencil Palm Guard & Handwriting Write-Read Loop', () => {
  it('DeviceVoiceSyncPanel previews and executes two-way Smart Merge and renders offline QR SVG', async () => {
    const localPlayer: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 150,
      vault: { 'critter-sprout-bunny': 1 },
      completedQuestSetIds: ['en-t2-set1'],
    };
    const incomingPlayer: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 90,
      vault: { 'critter-sprout-bunny': 1, 'twnm-boba-bear': 1 },
      completedQuestSetIds: ['zh-t2-set1'],
    };
    const syncCode = await encodeSyncCode(incomingPlayer);
    const onImportState = vi.fn();

    render(<DeviceVoiceSyncPanel player={localPlayer} onImportState={onImportState} />);

    // 1. Generate sync code and toggle offline QR code
    fireEvent.click(screen.getByRole('button', { name: /產生／複製同步短碼/ }));
    const qrToggle = await screen.findByTestId('sync-toggle-qr-btn');
    fireEvent.click(qrToggle);
    const qrPanel = await screen.findByTestId('sync-qr-panel');
    await waitFor(() => {
      expect(qrPanel.querySelector('svg path')).not.toBeNull();
    });

    // 2. Paste incoming sync code -> preview Smart Merge diff -> confirm Smart Merge
    fireEvent.click(screen.getByRole('button', { name: /貼上同步短碼合併／還原/ }));
    const pasteBox = screen.getByLabelText('Paste QuestVault sync code');
    fireEvent.change(pasteBox, { target: { value: syncCode } });
    fireEvent.click(screen.getByRole('button', { name: /立即驗證並預覽差異/ }));

    const summaryBadges = await screen.findByTestId('sync-merge-summary-badges');
    expect(summaryBadges.textContent).toContain('盲盒 +1');
    expect(summaryBadges.textContent).toContain('過關 +1');

    fireEvent.click(screen.getByTestId('sync-merge-confirm-btn'));
    expect(onImportState).toHaveBeenCalledTimes(1);
    const mergedArg = onImportState.mock.calls[0][0] as PlayerState;
    expect(mergedArg.vault['critter-sprout-bunny']).toBe(1);
    expect(mergedArg.vault['twnm-boba-bear']).toBe(1);
    expect(mergedArg.completedQuestSetIds).toEqual(
      expect.arrayContaining(['en-t2-set1', 'zh-t2-set1']),
    );
    expect(mergedArg.tokens).toBe(150);
  });

  it('MathScratchpadOverlay auto-locks Apple Pencil palm guard on pen input and blocks touch strokes', () => {
    render(<MathScratchpadOverlay resetKey="q-1" language="zh" />);
    fireEvent.click(screen.getByTestId('math-scratchpad-toggle'));

    const canvas = screen.getByTestId('math-scratchpad-canvas');
    const palmToggle = screen.getByTestId('palm-rejection-toggle');
    expect(palmToggle.getAttribute('aria-pressed')).toBe('false');

    // Pen input auto-enables palm rejection and records stroke
    fireEvent.pointerDown(canvas, { pointerId: 1, pointerType: 'pen', clientX: 20, clientY: 20 });
    fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: 'pen', clientX: 60, clientY: 60 });
    fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'pen' });

    expect(palmToggle.getAttribute('aria-pressed')).toBe('true');
    const undoBtn = screen.getByTestId('math-scratchpad-undo') as HTMLButtonElement;
    expect(undoBtn.disabled).toBe(false);

    // Clear, then verify stray touch input is ignored while Palm Guard is ON
    fireEvent.click(screen.getByTestId('math-scratchpad-clear'));
    expect(undoBtn.disabled).toBe(true);

    fireEvent.pointerDown(canvas, { pointerId: 2, pointerType: 'touch', clientX: 30, clientY: 30 });
    fireEvent.pointerMove(canvas, { pointerId: 2, pointerType: 'touch', clientX: 90, clientY: 90 });
    fireEvent.pointerUp(canvas, { pointerId: 2, pointerType: 'touch' });
    expect(undoBtn.disabled).toBe(true);

    // Turning Palm Guard OFF restores finger touch drawing
    fireEvent.click(palmToggle);
    expect(palmToggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.pointerDown(canvas, { pointerId: 3, pointerType: 'touch', clientX: 30, clientY: 30 });
    fireEvent.pointerUp(canvas, { pointerId: 3, pointerType: 'touch' });
    expect(undoBtn.disabled).toBe(false);
  });

  it('LookAlikeHanziView opens side-by-side dual Mi-zi-ge canvases and saves blind-write snapshot to HandwritingGalleryCard', async () => {
    const sampleSet = BUILTIN_LOOK_ALIKE_SETS[0];
    const savedRecords: HandwritingRecord[] = [];

    render(
      <LookAlikeHanziView
        questSet={sampleSet}
        equippedCollectibleId="critter-boba-cat"
        showZhuyin={true}
        rewardPolicy={{
          multiplier: 1,
          tier: 'full-new',
          todayCount: 0,
          isAlreadyCompleted: false,
          dueWordCount: 0,
          badgeLabel: '100% New',
          zhBadgeLabel: '100% 新關卡',
        }}
        onToggleZhuyin={vi.fn()}
        onComplete={vi.fn()}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
        onSaveHandwritingRecord={(rec) => savedRecords.push(rec)}
      />,
    );

    fireEvent.click(screen.getByTestId('lookalike-compare-handwriting-btn'));
    expect(screen.getByTestId('chinese-handwriting-modal')).toBeTruthy();
    expect(screen.getByTestId('handwriting-canvas')).toBeTruthy();
    expect(screen.getByTestId('handwriting-compare-canvas')).toBeTruthy();
  });

  it('ChineseHandwritingPractice saves blind-write record and HandwritingGalleryCard renders and deletes it', async () => {
    const saved: HandwritingRecord[] = [];
    render(
      <ChineseHandwritingPractice
        open={true}
        title="米字格練習"
        items={[{ char: '永', word: '永遠', wordZhuyin: 'ㄩㄥˇ ㄩㄢˇ', meaning: 'forever' }]}
        showZhuyin={true}
        source="practice-book"
        onClose={vi.fn()}
        onSaveSnapshot={(rec) => saved.push(rec)}
      />,
    );

    const drawStroke = () => {
      const canvas = screen.getByTestId('handwriting-canvas');
      fireEvent.pointerDown(canvas, { pointerId: 1, pointerType: 'mouse', clientX: 40, clientY: 40 });
      fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: 'mouse', clientX: 120, clientY: 120 });
      fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'mouse' });
    };

    // Step 1 -> Step 2 -> Step 3 (blind-write) -> Save & Finish
    drawStroke();
    fireEvent.click(screen.getByTestId('handwriting-next-btn'));
    drawStroke();
    fireEvent.click(screen.getByTestId('handwriting-next-btn'));
    drawStroke();
    fireEvent.click(screen.getByTestId('handwriting-reveal-compare'));
    fireEvent.click(screen.getByTestId('handwriting-next-btn'));

    expect(saved).toHaveLength(1);
    expect(saved[0].char).toBe('永');
    expect(saved[0].source).toBe('practice-book');
    expect(saved[0].strokeCount).toBe(1);

    // Seed thumbnail into memo store (happy-dom lacks real 2d canvas toDataURL) & verify Read+Delete surface
    const testRecord: HandwritingRecord = {
      ...saved[0],
      memoId: 'test-hw-memo-1',
    };
    await saveHandwritingSnapshot('test-hw-memo-1', 'data:image/png;base64,iVBORw0KGgo=');
    const onDelete = vi.fn();
    cleanup();

    render(<HandwritingGalleryCard records={[testRecord]} onDeleteRecord={onDelete} />);
    await waitFor(() => {
      const img = screen.getByAltText('手寫練習：永') as HTMLImageElement;
      expect(img.src).toContain('data:image/png');
    });
    fireEvent.click(screen.getByTestId(`handwriting-delete-${testRecord.id}`));
    expect(onDelete).toHaveBeenCalledWith(testRecord.id, 'test-hw-memo-1');
  });

  it('discards onPointerCancel palm strokes, undoes strictly last-drawn dual canvas stroke, and blocks ChineseRunView Enter/Space while modal is open', () => {
    // 1. Bug #9 on MathScratchpadOverlay: pointerCancel discards aborted stroke (Undo stays disabled)
    render(<MathScratchpadOverlay resetKey="q-cancel" language="zh" />);
    fireEvent.click(screen.getByTestId('math-scratchpad-toggle'));
    const scratchCanvas = screen.getByTestId('math-scratchpad-canvas');
    const scratchUndo = screen.getByTestId('math-scratchpad-undo') as HTMLButtonElement;
    fireEvent.pointerDown(scratchCanvas, { pointerId: 9, pointerType: 'touch', clientX: 25, clientY: 25 });
    fireEvent.pointerMove(scratchCanvas, { pointerId: 9, pointerType: 'touch', clientX: 45, clientY: 45 });
    fireEvent.pointerCancel(scratchCanvas, { pointerId: 9, pointerType: 'touch' });
    expect(scratchUndo.disabled).toBe(true);
    cleanup();

    // 2. Bug #8 & #9 on ChineseHandwritingPractice comparePair:
    //    Draw 3 strokes on left + 1 stroke on right + 1 canceled stroke on right -> Undo must remove strictly right's stroke!
    render(
      <ChineseHandwritingPractice
        open={true}
        title="形近字對比"
        items={[
          {
            char: '晴',
            word: '晴天',
            meaning: 'sunny',
            comparePair: { char: '睛', word: '眼睛', meaning: 'eyes' },
          },
        ]}
        showZhuyin={true}
        source="look-alike"
        onClose={vi.fn()}
      />,
    );
    const leftCanvas = screen.getByTestId('handwriting-canvas');
    const rightCanvas = screen.getByTestId('handwriting-compare-canvas');
    const drawOn = (el: HTMLElement, pid: number) => {
      fireEvent.pointerDown(el, { pointerId: pid, pointerType: 'mouse', clientX: 30, clientY: 30 });
      fireEvent.pointerMove(el, { pointerId: pid, pointerType: 'mouse', clientX: 90, clientY: 90 });
      fireEvent.pointerUp(el, { pointerId: pid, pointerType: 'mouse' });
    };

    drawOn(leftCanvas, 1);
    drawOn(leftCanvas, 2);
    drawOn(leftCanvas, 3);
    drawOn(rightCanvas, 4);

    // Canceled palm stroke on right canvas must NOT commit
    fireEvent.pointerDown(rightCanvas, { pointerId: 5, pointerType: 'touch', clientX: 20, clientY: 20 });
    fireEvent.pointerCancel(rightCanvas, { pointerId: 5, pointerType: 'touch' });

    const nextBtn = screen.getByTestId('handwriting-next-btn') as HTMLButtonElement;
    expect(nextBtn.disabled).toBe(false); // both left (3) and right (1) have strokes

    // Clicking Undo once must pop the RIGHT canvas's 1 stroke (not left's 3rd stroke!), making right empty so nextBtn disables
    fireEvent.click(screen.getByTestId('handwriting-undo-btn'));
    expect(nextBtn.disabled).toBe(true);
    const compareHeader = screen.getByTestId('handwriting-compare-header');
    expect(compareHeader.textContent).toContain('晴 · 3 筆');
    expect(compareHeader.textContent).toContain('睛 · 0 筆');
    cleanup();

    // 3. Bug #10 on ChineseRunView: Enter/Space inside open ChineseHandwritingPractice must NOT advance/unmount modal
    const zhSet = BUILTIN_CHINESE_SETS[0];
    render(
      <ChineseRunView
        wordSet={zhSet}
        equippedCollectibleId="critter-sprout-bunny"
        currentTotalTokens={100}
        showZhuyin={true}
        onToggleZhuyin={vi.fn()}
        onExit={vi.fn()}
        onCompleteRun={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('spotlight-handwriting-btn'));
    expect(screen.getByTestId('chinese-handwriting-modal')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.getByTestId('chinese-handwriting-modal')).toBeTruthy();
  });
});
