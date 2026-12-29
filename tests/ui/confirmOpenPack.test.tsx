// @vitest-environment happy-dom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { App } from '../../src/App';
import { createInitialPlayerState } from '../../src/core/economy';
import { STORAGE_KEY } from '../../src/core/repository';
import { ConfirmOpenPackModal } from '../../src/ui/components/ConfirmOpenPackModal';

let prevSkipAnimations: boolean | undefined;

beforeAll(() => {
  prevSkipAnimations = MotionGlobalConfig.skipAnimations;
  MotionGlobalConfig.skipAnimations = true;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

afterAll(() => {
  MotionGlobalConfig.skipAnimations = prevSkipAnimations;
});

describe('ConfirmOpenPackModal — Pre-Spend Confirmation, Re-Entry Lock & Stacked Modal A11y', () => {
  it('shows pack artwork, cost, remaining balance, cancels cleanly on Cancel/Escape/backdrop, and locks rapid double-confirm', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    const { rerender } = render(
      <MotionConfig reducedMotion="always">
        <ConfirmOpenPackModal
          request={{ packId: 'tw-nightmarket', count: 1 }}
          currentTokens={100}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      </MotionConfig>,
    );

    expect(screen.getByTestId('confirm-open-pack-modal')).toBeTruthy();
    expect(screen.getByText(/台灣夜市點心繪本/)).toBeTruthy();
    expect(screen.getByText('-35 🪙')).toBeTruthy();
    expect(screen.getByText('100 🪙')).toBeTruthy();
    expect(screen.getByText('65 🪙')).toBeTruthy();

    // Cancel button never confirms
    fireEvent.click(screen.getByTestId('confirm-open-pack-cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();

    // Escape key triggers onCancel
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();

    // Backdrop click triggers onCancel
    fireEvent.click(screen.getByTestId('confirm-open-pack-modal'));
    expect(onCancel).toHaveBeenCalledTimes(3);
    expect(onConfirm).not.toHaveBeenCalled();

    // Rapid same-tick double-click on Confirm invokes onConfirm strictly once
    const confirmBtn = screen.getByTestId('confirm-open-pack-confirm');
    fireEvent.click(confirmBtn);
    fireEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith({ packId: 'tw-nightmarket', count: 1 });

    // Multi-pack (×5) insufficient balance disables confirm button and displays 代幣不足
    rerender(
      <MotionConfig reducedMotion="always">
        <ConfirmOpenPackModal
          request={{ packId: 'tw-wildlife', count: 5 }}
          currentTokens={100}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      </MotionConfig>,
    );
    expect(screen.getByText('-175 🪙')).toBeTruthy();
    expect(screen.getByText(/Not enough|代幣不足/)).toBeTruthy();
    expect((screen.getByTestId('confirm-open-pack-confirm') as HTMLButtonElement).disabled).toBe(true);
  });

  it('guards Open Again inside PackOpeningModal: Escape closes only ConfirmOpenPackModal and unlocks Open Again for retry', async () => {
    const seeded = {
      ...createInitialPlayerState('Chloe'),
      tokens: 150,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));

    render(
      <MotionConfig reducedMotion="always">
        <App />
      </MotionConfig>,
    );

    // Navigate to Packs Market
    fireEvent.click(screen.getAllByRole('button', { name: /Packs/i })[0]);
    await waitFor(
      () => {
        expect(screen.getByTestId('market-pack-card-tw-nightmarket')).toBeTruthy();
      },
      { timeout: 10000 },
    );

    // Tap Open · 35 on Taiwan Night Market Storybook pack
    const twCard = screen.getByTestId('market-pack-card-tw-nightmarket');
    const openBtn = twCard.querySelector('button[style]') as HTMLButtonElement;
    expect(openBtn).toBeTruthy();
    fireEvent.click(openBtn);

    // Confirmation modal opens -> 0 tokens spent yet (still 150)
    expect(screen.getByTestId('confirm-open-pack-modal')).toBeTruthy();
    expect(screen.getByText('150 🪙')).toBeTruthy();
    expect(screen.getByText('115 🪙')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).tokens).toBe(150);

    // Confirm first pull -> spends 35 Tokens (150 -> 115) & reveals hero card (App uses reducedMotion="user", ~660-840ms shake+tear)
    fireEvent.click(screen.getByTestId('confirm-open-pack-confirm'));
    await waitFor(
      () => {
        expect(screen.getByTestId('pack-hero-card-frame')).toBeTruthy();
        expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).tokens).toBe(115);
      },
      { timeout: 3000 },
    );

    // Click Open Again (35) inside PackOpeningModal -> stacked ConfirmOpenPackModal appears
    fireEvent.click(screen.getByRole('button', { name: /Open Again \(35\)/i }));
    expect(screen.getByTestId('confirm-open-pack-modal')).toBeTruthy();
    expect(screen.getByText('115 🪙')).toBeTruthy();
    expect(screen.getByText('80 🪙')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).tokens).toBe(115);

    // Press Escape -> MUST close ONLY ConfirmOpenPackModal while keeping PackOpeningModal open underneath!
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByTestId('confirm-open-pack-modal')).toBeNull();
    });
    expect(screen.getByTestId('pack-hero-card-frame')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).tokens).toBe(115);

    // Clicking Open Again (35) a second time MUST work (openLockRef unlocked on cancel!)
    fireEvent.click(screen.getByRole('button', { name: /Open Again \(35\)/i }));
    expect(screen.getByTestId('confirm-open-pack-modal')).toBeTruthy();

    // Confirm second pull -> spends another 35 Tokens (115 -> 80)
    fireEvent.click(screen.getByTestId('confirm-open-pack-confirm'));
    await waitFor(
      () => {
        expect(screen.queryByTestId('confirm-open-pack-modal')).toBeNull();
        expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).tokens).toBe(80);
      },
      { timeout: 3000 },
    );
  }, 15000);

  it('never double-confirms when a second tap hits the exiting AnimatePresence DOM after request becomes null', () => {
    const prevSkip = MotionGlobalConfig.skipAnimations;
    MotionGlobalConfig.skipAnimations = false;
    try {
      const onConfirm = vi.fn();
      const firstReq = { packId: 'tw-nightmarket' as const, count: 1 as const };

      const { rerender } = render(
        <ConfirmOpenPackModal
          request={firstReq}
          currentTokens={200}
          onCancel={vi.fn()}
          onConfirm={onConfirm}
        />,
      );

      // Tap #1 confirms and parent transitions request -> null while AnimatePresence keeps exiting DOM mounted
      const confirmBtn = screen.getByTestId('confirm-open-pack-confirm');
      fireEvent.click(confirmBtn);
      expect(onConfirm).toHaveBeenCalledTimes(1);

      rerender(
        <ConfirmOpenPackModal
          request={null}
          currentTokens={165}
          onCancel={vi.fn()}
          onConfirm={onConfirm}
        />,
      );

      // Exiting button is still mounted in DOM during fade-out — tapping it again MUST NOT double-spend!
      const exitingBtn = screen.queryByTestId('confirm-open-pack-confirm');
      if (exitingBtn) {
        fireEvent.click(exitingBtn);
      }
      fireEvent.click(confirmBtn);
      expect(onConfirm).toHaveBeenCalledTimes(1);

      // Opening a brand-new non-null request later unlocks cleanly
      const nextReq = { packId: 'tw-nightmarket' as const, count: 1 as const };
      rerender(
        <ConfirmOpenPackModal
          request={nextReq}
          currentTokens={165}
          onCancel={vi.fn()}
          onConfirm={onConfirm}
        />,
      );
      fireEvent.click(screen.getByTestId('confirm-open-pack-confirm'));
      expect(onConfirm).toHaveBeenCalledTimes(2);
    } finally {
      MotionGlobalConfig.skipAnimations = prevSkip;
    }
  });
});
