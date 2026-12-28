// @vitest-environment happy-dom
import React, { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { audioService, selectPreferredVoice } from '../../src/core/audio';
import { createInitialPlayerState } from '../../src/core/economy';
import { BUILTIN_CHINESE_SETS } from '../../src/subjects/chinese/wordSets';
import { ENGLISH_SPELLING_SETS } from '../../src/subjects/english/spellingSets';
import { useDialogA11y } from '../../src/ui/hooks/useDialogA11y';
import { LogicLabView } from '../../src/ui/views/LogicLabView';
import { SpellingStudyListView } from '../../src/ui/views/SpellingStudyListView';
import { VaultView } from '../../src/ui/views/VaultView';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function makeVoice(name: string, lang: string, localService = true): SpeechSynthesisVoice {
  return {
    name,
    lang,
    localService,
    default: false,
    voiceURI: name,
  } as SpeechSynthesisVoice;
}

describe('Wave 2 — iPad Audio/TTS Hardening, A11y Focus Trap, Pagination & Content Fixes', () => {
  it('excludes Cantonese (zh-HK / zh-MO / yue / Sinji) voices from Mandarin zh-TW fallback', () => {
    const cantoneseOnly = [
      makeVoice('Sinji', 'zh-HK'),
      makeVoice('Cantonese Enhanced', 'yue-HK'),
      makeVoice('Macau Voice', 'zh-MO'),
      makeVoice('Samantha', 'en-US'),
    ];
    expect(selectPreferredVoice(cantoneseOnly, 'zh-TW')).toBeNull();

    const withMandarin = [
      ...cantoneseOnly,
      makeVoice('Tingting', 'zh-CN'),
    ];
    expect(selectPreferredVoice(withMandarin, 'zh-TW')?.name).toBe('Tingting');

    const withTaiwan = [
      ...withMandarin,
      makeVoice('Meijia', 'zh-TW'),
    ];
    expect(selectPreferredVoice(withTaiwan, 'zh-TW')?.name).toBe('Meijia');
  });

  it('uses a micro-delay after speechSynthesis.cancel() when synth is currently speaking (iPad Safari guard)', () => {
    vi.useFakeTimers();
    const speakSpy = vi.fn();
    const cancelSpy = vi.fn();
    const mockSynth = {
      speaking: true,
      pending: false,
      getVoices: () => [makeVoice('Samantha', 'en-US')],
      speak: speakSpy,
      cancel: cancelSpy,
      addEventListener: vi.fn(),
    };
    const origSynth = window.speechSynthesis;
    const origUtterance = window.SpeechSynthesisUtterance;
    Object.defineProperty(window, 'speechSynthesis', { value: mockSynth, configurable: true });
    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: MockUtterance,
      configurable: true,
    });

    try {
      audioService.setMuted(false);
      audioService.speak('hello', 'en-US');
      expect(cancelSpy).toHaveBeenCalledTimes(1);
      // Must wait for Safari post-cancel micro-delay before calling speak()
      expect(speakSpy).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(50);
      });
      expect(speakSpy).toHaveBeenCalledTimes(1);
    } finally {
      audioService.stopSpeech();
      Object.defineProperty(window, 'speechSynthesis', { value: origSynth, configurable: true });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        value: origUtterance,
        configurable: true,
      });
    }
  });

  it('traps Tab/Shift+Tab focus, handles Escape, and restores trigger focus via useDialogA11y', () => {
    const TestModalHost: React.FC = () => {
      const [open, setOpen] = useState(false);
      const dialogRef = useDialogA11y<HTMLDivElement>({
        open,
        onClose: () => setOpen(false),
      });
      return (
        <div>
          <button type="button" data-testid="trigger-btn" onClick={() => setOpen(true)}>
            Open Modal
          </button>
          {open && (
            <div ref={dialogRef} role="dialog" aria-modal="true">
              <button type="button" data-testid="first-btn">
                First
              </button>
              <button type="button" data-testid="last-btn" onClick={() => setOpen(false)}>
                Last
              </button>
            </div>
          )}
        </div>
      );
    };

    render(<TestModalHost />);
    const trigger = screen.getByTestId('trigger-btn');
    trigger.focus();
    fireEvent.click(trigger);

    const first = screen.getByTestId('first-btn');
    const last = screen.getByTestId('last-btn');

    // Focus wraps from last -> first on Tab
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    // Focus wraps from first -> last on Shift+Tab
    first.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);

    // Escape closes dialog and restores focus to trigger
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('paginates VaultView to 24 cards initially with Show More / Show All and collapsible Fuse Studio', () => {
    const player = createInitialPlayerState('Chloe');
    const { container } = render(
      <VaultView
        player={player}
        onEquipAvatar={vi.fn()}
        onSellDuplicate={vi.fn()}
        onCraftShiny={vi.fn()}
        onMeltForStarDust={vi.fn()}
        onWishUnlock={() => true}
        onFuseFiveUp={() => null}
        onToggleFavorite={vi.fn()}
      />,
    );

    // Initially renders strictly 24 cards instead of all 390
    expect(container.querySelectorAll('[data-testid^="vault-card-"]').length).toBe(24);
    expect(screen.getByTestId('vault-load-more')).toBeTruthy();

    // Clicking Show More advances to 48 cards
    fireEvent.click(screen.getByTestId('vault-load-more'));
    expect(container.querySelectorAll('[data-testid^="vault-card-"]').length).toBe(48);

    // Fuse Studio starts collapsed and expands on click
    const studioToggle = screen.getByTestId('vault-studio-toggle');
    expect(studioToggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(studioToggle);
    expect(studioToggle.getAttribute('aria-expanded')).toBe('true');

    // Searching resets pagination cleanly
    fireEvent.click(screen.getByTestId('vault-show-all'));
    expect(container.querySelectorAll('[data-testid^="vault-card-"]').length).toBeGreaterThan(200);
    fireEvent.change(screen.getByLabelText('Search Vault collectibles'), {
      target: { value: 'corgi' },
    });
    expect(container.querySelectorAll('[data-testid^="vault-card-"]').length).toBeLessThan(24);
  }, 15_000);

  it('collapses SpellingStudyListView origin/status filters into a toggleable drawer', () => {
    render(
      <SpellingStudyListView
        completedSpellingIds={[]}
        wordMastery={{}}
        customSpellingSets={[]}
        onPracticeSet={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const toggle = screen.getByTestId('study-toggle-filters');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('study-filters-drawer')).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('study-filters-drawer')).toBeTruthy();
  });

  it('defaults LogicLabView to English (en) and honors initialLang="zh"', () => {
    const prevSkip = MotionGlobalConfig.skipAnimations;
    MotionGlobalConfig.skipAnimations = true;
    try {
      const player = createInitialPlayerState('Chloe');
      const { unmount } = render(
        <LogicLabView
          player={player}
          onCompleteModule={() => ({ tokensAwarded: 0, remainingDailyCap: 0 })}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />,
      );
      expect(screen.getByText(/Logic & Spatial Lab/i)).toBeTruthy();
      unmount();

      render(
        <LogicLabView
          player={player}
          initialLang="zh"
          onCompleteModule={() => ({ tokensAwarded: 0, remainingDailyCap: 0 })}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />,
      );
      expect(screen.getByText(/邏輯與空間思維館/)).toBeTruthy();
    } finally {
      MotionGlobalConfig.skipAnimations = prevSkip;
    }
  });

  it('verifies Wave 2 curriculum content fixes: zero Chinese upgradePlainSpan leaks and skate Germanic origin', () => {
    const allZhWords = BUILTIN_CHINESE_SETS.flatMap((s) => s.words);
    const targets = ['奶油', '午休', '樂器'];
    for (const target of targets) {
      const item = allZhWords.find((w) => w.word === target);
      expect(item).toBeTruthy();
      for (const ch of target) {
        expect(item!.upgradePlainSpan).not.toContain(ch);
      }
    }

    const skateItem = ENGLISH_SPELLING_SETS.flatMap((s) => s.items).find(
      (i) => i.word.toLowerCase() === 'skate',
    );
    expect(skateItem).toBeTruthy();
    expect(skateItem!.languageOfOrigin).toBe('german');
  });

  it('enforces Safari post-cancel delay after stopSpeech()+speak() and rapid consecutive speak() within 40ms, and excludes zh-yue', () => {
    expect(selectPreferredVoice([makeVoice('LegacyVoice', 'zh-yue')], 'zh-TW')).toBeNull();

    vi.useFakeTimers();
    const speakSpy = vi.fn();
    let isSpeaking = true;
    const cancelSpy = vi.fn(() => {
      isSpeaking = false;
    });
    const mockSynth = {
      get speaking() {
        return isSpeaking;
      },
      pending: false,
      getVoices: () => [makeVoice('Samantha', 'en-US')],
      speak: speakSpy,
      cancel: cancelSpy,
      addEventListener: vi.fn(),
    };
    const origSynth = window.speechSynthesis;
    const origUtterance = window.SpeechSynthesisUtterance;
    Object.defineProperty(window, 'speechSynthesis', { value: mockSynth, configurable: true });
    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: MockUtterance,
      configurable: true,
    });

    try {
      audioService.setMuted(false);
      // Case A: stopSpeech() while speaking immediately followed by speak() must still wait
      isSpeaking = true;
      audioService.stopSpeech();
      audioService.speak('first', 'en-US');
      expect(speakSpy).not.toHaveBeenCalled();

      // Case B: rapid consecutive speak() 10ms later must cancel old timer and STILL wait
      act(() => {
        vi.advanceTimersByTime(10);
      });
      audioService.speak('second', 'en-US');
      expect(speakSpy).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(50);
      });
      expect(speakSpy).toHaveBeenCalledTimes(1);
      expect(speakSpy.mock.calls[0][0].text).toBe('second');
    } finally {
      audioService.stopSpeech();
      Object.defineProperty(window, 'speechSynthesis', { value: origSynth, configurable: true });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        value: origUtterance,
        configurable: true,
      });
    }
  });

  it('prevents Shift+Tab escape when dialog container (tabIndex=-1) is focused and skips hidden focusables', () => {
    const TestTrap: React.FC = () => {
      const dialogRef = useDialogA11y<HTMLDivElement>({
        open: true,
        onClose: vi.fn(),
      });
      return (
        <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" data-testid="trap-box">
          <button type="button" hidden data-testid="hidden-btn">
            Hidden
          </button>
          <button type="button" data-testid="vis-first">
            Visible First
          </button>
          <button type="button" data-testid="vis-last">
            Visible Last
          </button>
        </div>
      );
    };

    render(<TestTrap />);
    const container = screen.getByTestId('trap-box');
    const first = screen.getByTestId('vis-first');
    const last = screen.getByTestId('vis-last');

    // When container itself (tabIndex=-1) is focused, Shift+Tab wraps to last visible button
    container.focus();
    expect(document.activeElement).toBe(container);
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);

    // When container itself is focused, forward Tab wraps to first visible button (skipping hidden-btn)
    container.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
  });
});
