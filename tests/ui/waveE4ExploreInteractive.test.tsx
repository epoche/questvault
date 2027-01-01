// @vitest-environment happy-dom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { createInitialPlayerState } from '../../src/core/economy';
import {
  getScienceLabKindForUnit,
  getSocialInteractiveForUnit,
  SCIENCE_MINI_LAB_TABS,
} from '../../src/subjects/explore/exploreTypes';
import {
  InteractiveScienceLabSvg,
} from '../../src/ui/artwork/InteractiveScienceLabSvg';
import {
  InteractiveTaiwanMapSvg,
  InteractiveTaiwanTimelineSvg,
  TAIWAN_HISTORY_ERAS,
} from '../../src/ui/artwork/InteractiveTaiwanMapSvg';
import { ExploreLabView } from '../../src/ui/views/ExploreLabView';

let prevSkipAnimations: boolean | undefined;

beforeAll(() => {
  prevSkipAnimations = MotionGlobalConfig.skipAnimations;
  MotionGlobalConfig.skipAnimations = true;
});

afterEach(() => {
  cleanup();
});

afterAll(() => {
  MotionGlobalConfig.skipAnimations = prevSkipAnimations;
});

function assertUniqueIdsAndValidUrlRefs(container: HTMLElement) {
  const idEls = Array.from(container.querySelectorAll('[id]'));
  const ids = idEls.map((el) => el.getAttribute('id')).filter(Boolean) as string[];
  expect(ids.length).toBeGreaterThanOrEqual(2);
  expect(new Set(ids).size).toBe(ids.length);

  const idSet = new Set(ids);
  const allEls = Array.from(container.querySelectorAll('*'));
  for (const el of allEls) {
    for (const attr of Array.from(el.attributes)) {
      const matches = attr.value.matchAll(/url\(#([^)]+)\)/g);
      for (const m of matches) {
        expect(idSet.has(m[1])).toBe(true);
      }
    }
  }
}

describe('Wave E4: Interactive Explore Lab SVGs & Dual-Instance Isolation', () => {
  it('isolates all <defs> IDs across concurrent dual instances of Map, Timeline, and all 6 Science Mini-Labs', () => {
    const mapDual = render(
      <MotionConfig reducedMotion="always">
        <div>
          <InteractiveTaiwanMapSvg />
          <InteractiveTaiwanMapSvg initialRegion="south" />
        </div>
      </MotionConfig>,
    );
    assertUniqueIdsAndValidUrlRefs(mapDual.container);
    mapDual.unmount();

    const timelineDual = render(
      <MotionConfig reducedMotion="always">
        <div>
          <InteractiveTaiwanTimelineSvg />
          <InteractiveTaiwanTimelineSvg />
        </div>
      </MotionConfig>,
    );
    assertUniqueIdsAndValidUrlRefs(timelineDual.container);
    timelineDual.unmount();

    for (const tab of SCIENCE_MINI_LAB_TABS) {
      const labDual = render(
        <MotionConfig reducedMotion="always">
          <div>
            <InteractiveScienceLabSvg kind={tab.id} />
            <InteractiveScienceLabSvg kind={tab.id} />
          </div>
        </MotionConfig>,
      );
      assertUniqueIdsAndValidUrlRefs(labDual.container);
      labDual.unmount();
    }
  });

  it('InteractiveTaiwanMapSvg explores all 5 regions, landmarks, keyboard events, and fires TTS callback', () => {
    const onSpeakZh = vi.fn();
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <InteractiveTaiwanMapSvg onSpeakZh={onSpeakZh} />
      </MotionConfig>,
    );

    expect(container.querySelector('[data-taiwan-explored-count="1"]')).toBeTruthy();

    fireEvent.click(container.querySelector('[data-taiwan-region="central"]')!);
    fireEvent.click(container.querySelector('[data-taiwan-region="south"]')!);
    fireEvent.keyDown(container.querySelector('[data-svg-region="east"]')!, { key: 'Enter' });
    fireEvent.click(container.querySelector('[data-svg-region="islands"]')!);

    expect(container.querySelector('[data-taiwan-explored-count="5"]')).toBeTruthy();
    expect(container.querySelector('[data-taiwan-detail-card]')?.textContent).toContain('離島區域');

    fireEvent.click(screen.getByLabelText('朗讀區域介紹'));
    expect(onSpeakZh).toHaveBeenCalledTimes(1);

    // Click landmark via pill and SVG
    fireEvent.click(container.querySelector('[data-taiwan-landmark="yushan"]')!);
    expect(container.querySelector('[data-taiwan-detail-card]')?.textContent).toContain('3,952');

    fireEvent.click(screen.getByLabelText('朗讀地標介紹'));
    expect(onSpeakZh).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(container.querySelector('[data-svg-landmark="anping"]')!, { key: ' ' });
    expect(container.querySelector('[data-taiwan-detail-card]')?.textContent).toContain('1624');
  });

  it('InteractiveTaiwanTimelineSvg rejects out-of-order picks gently, completes in chronological order, and resets', () => {
    const onSpeakZh = vi.fn();
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <InteractiveTaiwanTimelineSvg onSpeakZh={onSpeakZh} />
      </MotionConfig>,
    );

    // Out-of-order pick should not disable card and should show gentle hint
    const qingBtn = container.querySelector('[data-timeline-card="qing"]') as HTMLButtonElement;
    fireEvent.click(qingBtn);
    expect(qingBtn.disabled).toBe(false);
    expect(container.querySelector('[data-timeline-feedback]')?.textContent).toContain('再想想看');

    // Place all 6 eras in exact chronological order
    for (const era of TAIWAN_HISTORY_ERAS) {
      const btn = container.querySelector(`[data-timeline-card="${era.id}"]`) as HTMLButtonElement;
      fireEvent.click(btn);
      expect(btn.disabled).toBe(true);
    }

    expect(container.querySelector('[data-timeline-feedback]')?.textContent).toContain('全部排對囉');
    expect(onSpeakZh).toHaveBeenCalledTimes(1);

    // Reset clears placed cards
    fireEvent.click(container.querySelector('[data-timeline-reset="true"]')!);
    expect(
      (container.querySelector('[data-timeline-card="prehistoric"]') as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('InteractiveScienceLabSvg exercises all 6 interactive mini-labs accurately', () => {
    const onSpeakZh = vi.fn();

    // 1. Acid / Base
    const ab = render(<InteractiveScienceLabSvg kind="acid-base" onSpeakZh={onSpeakZh} />);
    fireEvent.click(ab.container.querySelector('[data-lab-liquid="baking-soda"]')!);
    fireEvent.click(ab.container.querySelector('[data-lab-action="drop-litmus"]')!);
    expect(ab.container.textContent).toContain('變成藍色！');
    expect(ab.container.textContent).toContain('鹼性水溶液');
    fireEvent.click(ab.container.querySelector('[data-lab-liquid="lemon"]')!);
    expect(ab.container.textContent).toContain('尚未滴液');
    fireEvent.click(ab.container.querySelector('[data-lab-action="drop-litmus"]')!);
    expect(ab.container.textContent).toContain('變成紅色！');
    ab.unmount();

    // 2. Circuits (also verifies parallel open-switch turns off Bulb 1 label when Bulb 1 is installed)
    const cir = render(<InteractiveScienceLabSvg kind="circuits" />);
    fireEvent.click(cir.container.querySelector('[data-lab-circuit-mode="parallel"]')!);
    expect(cir.container.textContent).toContain('燈泡 1（正常亮度）');
    fireEvent.click(cir.container.querySelector('[data-lab-toggle-switch="true"]')!);
    expect(cir.container.textContent).toContain('斷路（打開）');
    expect(cir.container.textContent).toContain('燈泡 1（熄滅）');
    expect(cir.container.textContent).toContain('燈泡 2（熄滅）');
    // Re-close switch, remove Bulb 1 in parallel -> Bulb 2 remains bright, switch to series -> Bulb 2 turns off
    fireEvent.click(cir.container.querySelector('[data-lab-toggle-switch="true"]')!);
    fireEvent.click(cir.container.querySelector('[data-lab-toggle-bulb="1"]')!);
    expect(cir.container.textContent).toContain('維持正常亮度');
    fireEvent.click(cir.container.querySelector('[data-lab-circuit-mode="series"]')!);
    expect(cir.container.textContent).toContain('燈泡 2 也跟著熄滅');
    cir.unmount();

    // 3. Moon Phases
    const moon = render(<InteractiveScienceLabSvg kind="moon-phases" />);
    fireEvent.click(moon.container.querySelector('[data-lab-moon-phase="full"]')!);
    expect(moon.container.textContent).toContain('滿月（望）');
    fireEvent.click(moon.container.querySelector('[data-lab-moon-phase="last-quarter"]')!);
    expect(moon.container.textContent).toContain('下弦月');
    moon.unmount();

    // 4. Light Optics
    const opt = render(<InteractiveScienceLabSvg kind="light-optics" />);
    fireEvent.click(opt.container.querySelector('[data-lab-optics-angle="50"]')!);
    expect(opt.container.textContent).toContain('反射角 = 50°');
    fireEvent.click(opt.container.querySelector('[data-lab-optics-mode="refract"]')!);
    expect(opt.container.textContent).toContain('折射角 ≈ 35°');
    opt.unmount();

    // 5. Magnet & Electromagnet
    const mag = render(<InteractiveScienceLabSvg kind="magnet-electromagnet" />);
    expect(mag.container.textContent).toContain('異極相吸');
    fireEvent.click(mag.container.querySelector('[data-lab-magnet-flip="true"]')!);
    expect(mag.container.textContent).toContain('同極相斥');
    fireEvent.click(mag.container.querySelector('[data-lab-magnet-mode="electromagnet"]')!);
    fireEvent.click(mag.container.querySelector('[data-lab-battery]')!); // 1 -> 2 batteries
    fireEvent.click(mag.container.querySelector('[data-lab-coil="60"]')!);
    expect(mag.container.textContent).toContain('共吸起 12 根迴紋針！');
    mag.unmount();

    // 6. Lever Balance
    const lev = render(<InteractiveScienceLabSvg kind="lever-balance" />);
    expect(lev.container.textContent).toContain('省力槓桿');
    fireEvent.click(lev.container.querySelector('[data-lab-lever-arm="2"]')!);
    expect(lev.container.textContent).toContain('等臂平衡');
    fireEvent.click(lev.container.querySelector('[data-lab-lever-arm="1"]')!);
    expect(lev.container.textContent).toContain('費力槓桿');
    expect(lev.container.textContent).toContain('400g');
    lev.unmount();
  });

  it('ExploreLabView Lobby sandbox toggles Science/Social tools and Stage 0 interactive panel closes strictly before Stage 1 Quiz', async () => {
    expect(getScienceLabKindForUnit('sci-g3-solutions-acids')).toBe('acid-base');
    expect(getSocialInteractiveForUnit('soc-g4-taiwan-landforms')).toEqual({
      mode: 'map',
      initialRegion: 'central',
    });
    expect(getSocialInteractiveForUnit('soc-g5-age-of-sail')).toEqual({
      mode: 'timeline',
    });
    expect(getSocialInteractiveForUnit('soc-g4-indigenous-culture')).toEqual({
      mode: 'map',
      initialRegion: 'east',
    });

    const player = createInitialPlayerState('Mia');
    const onCompleteUnit = vi.fn(() => ({
      tokensAwarded: 40,
      isFirstClear: true,
      remainingDailyReplayCap: 60,
    }));

    const { container, unmount } = render(
      <MotionConfig reducedMotion="always">
        <ExploreLabView
          player={player}
          todayKey="2026-12-30"
          showZhuyin={false}
          initialDomain="science"
          initialTier={2}
          onToggleZhuyin={vi.fn()}
          onCompleteUnit={onCompleteUnit}
          onExit={vi.fn()}
        />
      </MotionConfig>,
    );

    // Toggle Lobby Sandbox (Science)
    fireEvent.click(screen.getByTestId('explore-interactive-sandbox-toggle'));
    await waitFor(() => {
      expect(container.querySelector('[data-science-lab-panel="acid-base"]')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('sandbox-science-tab-circuits'));
    await waitFor(() => {
      expect(container.querySelector('[data-science-lab-panel="circuits"]')).toBeTruthy();
    });

    // Switch Lobby Domain to Social while sandbox is open -> Taiwan Map & Timeline
    fireEvent.click(screen.getByRole('button', { name: /台灣社會探索館/ }));
    await waitFor(() => {
      expect(container.querySelector('[data-taiwan-map-root="true"]')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('sandbox-social-tab-timeline'));
    await waitFor(() => {
      expect(container.querySelector('[data-timeline-root="true"]')).toBeTruthy();
    });

    unmount();

    // Direct entry into Science Acid/Base unit Stage 0 -> open lab -> advance into Stage 1 -> zero spoiler!
    const runner = render(
      <MotionConfig reducedMotion="always">
        <ExploreLabView
          player={player}
          todayKey="2026-12-30"
          showZhuyin={false}
          initialUnitId="sci-g3-solutions-acids"
          onToggleZhuyin={vi.fn()}
          onCompleteUnit={onCompleteUnit}
          onExit={vi.fn()}
        />
      </MotionConfig>,
    );

    fireEvent.click(screen.getByTestId('stage0-interactive-toggle'));
    await waitFor(() => {
      expect(runner.container.querySelector('[data-testid="stage0-interactive-panel"]')).toBeTruthy();
      expect(runner.container.querySelector('[data-science-lab-panel="acid-base"]')).toBeTruthy();
    });

    // Advance through all 3 Stage 0 cards into Stage 1 Quiz
    fireEvent.click(screen.getByRole('button', { name: /下一張圖卡/ }));
    fireEvent.click(screen.getByRole('button', { name: /下一張圖卡/ }));
    fireEvent.click(screen.getByRole('button', { name: /開始視覺快答/ }));

    // Stage 0 interactive panel MUST be completely unmounted during Stage 1 quiz (zero spoiler!)
    expect(runner.container.querySelector('[data-testid="stage0-interactive-panel"]')).toBeNull();
    expect(runner.container.textContent).toContain('Stage 1・視覺快答');
    runner.unmount();
  });
});
