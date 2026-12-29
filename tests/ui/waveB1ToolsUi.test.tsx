// @vitest-environment happy-dom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChineseHandwritingPractice } from '../../src/ui/components/ChineseHandwritingPractice';
import { MathScratchpadOverlay } from '../../src/ui/components/MathScratchpadOverlay';
import {
  ScaffoldedSentenceStudio,
  type StudioSubmitPayload,
} from '../../src/ui/components/ScaffoldedSentenceStudio';

afterEach(() => {
  cleanup();
});

describe('Wave B1 UI — Math Scratchpad, Chinese Handwriting Tracing & 3-Step Zero-Fear Sentence Studio', () => {
  it('MathScratchpadOverlay toggles open, handles pointer strokes/clear, and auto-clears on resetKey change', () => {
    const { rerender } = render(<MathScratchpadOverlay resetKey="q1" language="en" />);
    expect(screen.queryByTestId('math-scratchpad-panel')).toBeNull();

    fireEvent.click(screen.getByTestId('math-scratchpad-toggle'));
    const canvas = screen.getByTestId('math-scratchpad-canvas') as HTMLCanvasElement;
    expect(canvas.style.touchAction).toBe('none');

    // Simulate a stroke
    fireEvent.pointerDown(canvas, { clientX: 20, clientY: 20, pointerId: 1 });
    fireEvent.pointerMove(canvas, { clientX: 60, clientY: 60, pointerId: 1 });
    fireEvent.pointerUp(canvas, { clientX: 60, clientY: 60, pointerId: 1 });

    const clearBtn = screen.getByTestId('math-scratchpad-clear') as HTMLButtonElement;
    expect(clearBtn.disabled).toBe(false);

    // Changing resetKey auto-clears strokes
    rerender(<MathScratchpadOverlay resetKey="q2" language="en" />);
    expect((screen.getByTestId('math-scratchpad-clear') as HTMLButtonElement).disabled).toBe(true);
  });

  it('ChineseHandwritingPractice walks through 3 low-pressure steps (trace -> light -> blind compare -> complete)', () => {
    const onCompleteSet = vi.fn();
    render(
      <ChineseHandwritingPractice
        open
        title="米字格描寫：好奇"
        items={[
          { char: '好', word: '好奇', wordZhuyin: 'ㄏㄠˋ ㄑㄧˊ', meaning: '想探索新鮮事物' },
        ]}
        showZhuyin
        onClose={vi.fn()}
        onCompleteSet={onCompleteSet}
      />,
    );

    const drawStroke = () => {
      const canvas = screen.getByTestId('handwriting-canvas');
      fireEvent.pointerDown(canvas, { clientX: 40, clientY: 40, pointerId: 1 });
      fireEvent.pointerMove(canvas, { clientX: 90, clientY: 90, pointerId: 1 });
      fireEvent.pointerUp(canvas, { clientX: 90, clientY: 90, pointerId: 1 });
    };

    // Step 1: heavy trace
    drawStroke();
    fireEvent.click(screen.getByTestId('handwriting-next-btn'));

    // Step 2: light trace
    drawStroke();
    fireEvent.click(screen.getByTestId('handwriting-next-btn'));

    // Step 3: blind write -> reveal red overlay -> confirm
    drawStroke();
    fireEvent.click(screen.getByTestId('handwriting-reveal-compare'));
    fireEvent.click(screen.getByTestId('handwriting-next-btn'));

    expect(screen.getByTestId('handwriting-complete-banner')).toBeTruthy();
    expect(onCompleteSet).toHaveBeenCalledWith(['好']);
  });

  it('ScaffoldedSentenceStudio defaults to zero-typing Story Blocks and supports switching to forgiving Typing mode', () => {
    const submitted: StudioSubmitPayload[] = [];
    const onSkip = vi.fn();
    const textareaRef = React.createRef<HTMLTextAreaElement>();

    render(
      <ScaffoldedSentenceStudio
        lang="en"
        scenario="Describe a curious discovery!"
        wordGlossary={[
          { word: 'curious', plainBridge: 'eager to learn' },
          { word: 'discover', plainBridge: 'find something new' },
        ]}
        starterChips={['Yesterday, I']}
        multiplier={1}
        policyMult={1}
        displayedBaseTokens={45}
        sentence="I am curious about stars."
        onChangeSentence={vi.fn()}
        writingEval={{
          matchedWords: ['curious'],
          checks: [
            { id: 'word', label: 'Target word', passed: true },
            { id: 'len', label: 'Length', passed: true },
            { id: 'verb', label: 'Action word', passed: false },
            { id: 'punct', label: 'Ending mark', passed: true },
          ],
          passedCount: 3,
          allPassed: false,
          canUnlockChest: false,
          encouragement: 'Great start!',
        }}
        textareaTestId="forge-textarea"
        encouragementTestId="forge-encouragement"
        skipTestId="forge-skip-complete"
        textareaRef={textareaRef}
        onFocusTextarea={vi.fn()}
        onBlurTextarea={vi.fn()}
        onSubmitStudio={(p) => submitted.push(p)}
        onSkipComplete={onSkip}
      />,
    );

    // Defaults to zero-typing Story Blocks!
    expect(screen.getByTestId('studio-panel-blocks')).toBeTruthy();
    fireEvent.click(screen.getByTestId('studio-block-opener-0'));
    fireEvent.click(screen.getByTestId('studio-block-ending-0'));
    fireEvent.click(screen.getByTestId('studio-blocks-submit'));
    expect(submitted).toHaveLength(1);
    expect(submitted[0].mode).toBe('blocks');
    expect(submitted[0].bonusTokens).toBe(15);
    expect(submitted[0].matchedWords).toContain('curious');

    // Switch to forgiving Free Typing mode -> 3/4 stars unlocks partial +15 bonus (not locked at 0!)
    fireEvent.click(screen.getByTestId('studio-tab-type'));
    expect(screen.getByTestId('forge-textarea')).toBeTruthy();
    fireEvent.click(screen.getByTestId('studio-type-submit'));
    expect(submitted).toHaveLength(2);
    expect(submitted[1].mode).toBe('type');
    expect(submitted[1].bonusTokens).toBe(15);
  });
});
