// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState } from '../../src/core/economy';
import { completeQuestRun } from '../../src/core/questCompletion';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../../src/subjects/chinese/chineseRhetoricSets';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../../src/subjects/chinese/shortEssayPrompts';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../../src/subjects/chinese/typoPunctuationSets';
import {
  ChineseRhetoricView,
  type ChineseRhetoricCompletionPayload,
} from '../../src/ui/views/ChineseRhetoricView';
import {
  ChineseShortEssayView,
  type ShortEssayCompletionPayload,
} from '../../src/ui/views/ChineseShortEssayView';
import {
  ChineseTypoPunctuationView,
  type TypoPunctuationCompletionPayload,
} from '../../src/ui/views/ChineseTypoPunctuationView';
import { WritingLogView } from '../../src/ui/views/WritingLogView';
import { ParentActivityReviewTab } from '../../src/ui/views/parent/ParentActivityReviewTab';

describe('Wave E3 — Taiwan Chinese Practical Modules UI & Write-Read Loop', () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
  });

  afterEach(() => {
    cleanup();
    MotionGlobalConfig.skipAnimations = false;
  });

  it('completes a Typo & Punctuation clinic run via interactive wrong-char tapping and choice correction', () => {
    const set = BUILTIN_TYPO_PUNCTUATION_SETS[0]; // G3 typo set (4 typo items)
    let completed: TypoPunctuationCompletionPayload | null = null;

    render(
      <MotionConfig reducedMotion="always">
        <ChineseTypoPunctuationView
          questSet={set}
          equippedCollectibleId="twnm-boba-bear"
          showZhuyin={false}
          onToggleZhuyin={vi.fn()}
          onComplete={(p) => {
            completed = p;
          }}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    for (let idx = 0; idx < set.items.length; idx += 1) {
      const item = set.items[idx];
      if (item.kind === 'typo') {
        const wrongBtn = screen.getByTestId(`typo-char-btn-${item.wrongCharIndex}`);
        fireEvent.click(wrongBtn);
      }
      const choiceBtns = [0, 1, 2, 3].map((ci) => screen.getByTestId(`tp-choice-${ci}`));
      const rightBtn = choiceBtns.find((b) => b.textContent?.includes(item.correctAnswer));
      expect(rightBtn, `missing choice ${item.correctAnswer}`).toBeTruthy();
      fireEvent.click(rightBtn!);
      fireEvent.click(screen.getByTestId('tp-next-btn'));
    }

    expect(completed).not.toBeNull();
    expect(completed!.setId).toBe(set.id);
    expect(completed!.accuracyPct).toBe(100);
    expect(completed!.wordOutcomes).toHaveLength(set.items.length);
  });

  it('completes a Punctuation clinic set directly via punctuation slot choices', () => {
    const set = BUILTIN_TYPO_PUNCTUATION_SETS.find((s) => s.modeKind === 'punctuation')!;
    let completed: TypoPunctuationCompletionPayload | null = null;

    render(
      <MotionConfig reducedMotion="always">
        <ChineseTypoPunctuationView
          questSet={set}
          equippedCollectibleId="twnm-boba-bear"
          showZhuyin
          onToggleZhuyin={vi.fn()}
          onComplete={(p) => {
            completed = p;
          }}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    for (const item of set.items) {
      const choiceBtns = [0, 1, 2, 3].map((ci) => screen.getByTestId(`tp-choice-${ci}`));
      const rightBtn = choiceBtns.find((b) => b.textContent?.includes(item.correctAnswer));
      expect(rightBtn, `missing punctuation choice ${item.correctAnswer}`).toBeTruthy();
      fireEvent.click(rightBtn!);
      fireEvent.click(screen.getByTestId('tp-next-btn'));
    }

    expect(completed).not.toBeNull();
    expect(completed!.setId).toBe(set.id);
    expect(completed!.accuracyPct).toBe(100);
  });

  it('completes a Chinese Rhetoric Lab set from Stage 0 guide notes through highlighted quiz', () => {
    const set = BUILTIN_CHINESE_RHETORIC_SETS[0];
    let completed: ChineseRhetoricCompletionPayload | null = null;

    render(
      <MotionConfig reducedMotion="always">
        <ChineseRhetoricView
          questSet={set}
          equippedCollectibleId="twwl-blue-magpie"
          showZhuyin
          onToggleZhuyin={vi.fn()}
          onComplete={(p) => {
            completed = p;
          }}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    // Stage 0 guide -> enter quiz
    fireEvent.click(screen.getByTestId('rhetoric-start-quiz-btn'));

    for (const item of set.items) {
      fireEvent.click(screen.getByTestId(`rh-choice-${item.correctIndex}`));
      fireEvent.click(screen.getByTestId('rh-next-btn'));
    }

    expect(completed).not.toBeNull();
    expect(completed!.setId).toBe(set.id);
    expect(completed!.accuracyPct).toBe(100);
  });

  it('completes a 3-Step Short Essay Workshop and satisfies full Write-Read loop into WritingLogView & ParentActivityReviewTab', async () => {
    const prompt = BUILTIN_SHORT_ESSAY_PROMPTS[0];
    let completed: ShortEssayCompletionPayload | null = null;

    render(
      <MotionConfig reducedMotion="always">
        <ChineseShortEssayView
          prompt={prompt}
          equippedCollectibleId="twnm-lantern-fox"
          showZhuyin={false}
          onToggleZhuyin={vi.fn()}
          onComplete={(p) => {
            completed = p;
          }}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    // Fill all 3 paragraphs using starter chips + vocab + user typing
    fireEvent.click(screen.getByTestId(`essay-vocab-${prompt.vocabBank[0].word}`));
    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(screen.getByTestId(`essay-chip-${i}-0`));
      const ta = screen.getByTestId(`essay-step-input-${i}`) as HTMLTextAreaElement;
      fireEvent.change(ta, {
        target: { value: `${ta.value}今天我和家人一起體驗了難忘的時光，心情特別開心。` },
      });
    }

    // Submit combined essay
    await act(async () => {
      fireEvent.click(screen.getByTestId('essay-submit-btn'));
    });

    expect(completed).not.toBeNull();
    expect(completed!.promptId).toBe(prompt.id);
    expect(completed!.essayText).toContain('今天我和家人一起體驗了難忘的時光');

    // Persist via completeQuestRun and verify Write-Read visibility in BOTH WritingLogView & ParentActivityReviewTab
    const base = createInitialPlayerState('Chloe');
    const saved = completeQuestRun(base, {
      subjectId: 'chinese',
      questSetId: completed!.promptId,
      questSetTitle: `短文工坊：${completed!.title}`,
      completionField: 'completedShortEssayIds',
      rawTokensEarned: completed!.rawTokensEarned,
      accuracyPct: 100,
      maxCombo: 3,
      todayKey: '2026-12-30',
      runIdPrefix: 'zh-essay',
      tier: completed!.tier,
      writingEntry: {
        id: 'essay-ui-verify-1',
        subjectId: 'chinese',
        questSetId: completed!.promptId,
        questSetTitle: `📝 短文工坊：${completed!.title}`,
        targetWords: [],
        sentence: completed!.essayText,
        createdAt: '2026-12-30T10:30:00.000Z',
      },
    }).state;

    cleanup();

    // 1. Child WritingLogView displays saved essay
    render(
      <MotionConfig reducedMotion="always">
        <WritingLogView
          player={saved}
          activeSubjectId="chinese"
          onSelectSubject={vi.fn()}
          onGoToQuests={vi.fn()}
          onStartEnglishRun={vi.fn()}
          onStartMathRun={vi.fn()}
          onStartChineseRun={vi.fn()}
        />
      </MotionConfig>,
    );
    expect(screen.getByText(new RegExp(`短文工坊：${prompt.title}`))).toBeTruthy();
    expect(screen.getByText(/今天我和家人一起體驗了難忘的時光/)).toBeTruthy();

    cleanup();

    // 2. ParentActivityReviewTab displays saved essay
    render(
      <MotionConfig reducedMotion="always">
        <ParentActivityReviewTab
          player={saved}
          onStartEnglishRun={vi.fn()}
          onStartChineseRun={vi.fn()}
          onToggleRunGuided={vi.fn()}
          onRemoveSoloCheck={vi.fn()}
          onLaunchQuestById={vi.fn()}
        />
      </MotionConfig>,
    );
    expect(screen.getAllByText(new RegExp(`短文工坊：${prompt.title}`)).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/今天我和家人一起體驗了難忘的時光/)).toBeTruthy();
  });
});
