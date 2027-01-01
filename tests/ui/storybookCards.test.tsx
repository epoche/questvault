// @vitest-environment happy-dom
import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { audioService } from '../../src/core/audio';
import { createInitialPlayerState } from '../../src/core/economy';
import { getCollectibleById, getCollectiblesByPack } from '../../src/core/packs';
import { CollectibleArt, PackEnvelopeArt } from '../../src/ui/artwork/CollectibleArt';
import { CollectibleCardFrame } from '../../src/ui/components/CollectibleCardFrame';
import { CritterRoomPanel } from '../../src/ui/components/CritterRoomPanel';
import { PackOpeningModal } from '../../src/ui/components/PackOpeningModal';
import { MarketView } from '../../src/ui/views/MarketView';
import { VaultView } from '../../src/ui/views/VaultView';

let prevSkipAnimations: boolean | undefined;

beforeAll(() => {
  prevSkipAnimations = MotionGlobalConfig.skipAnimations;
  MotionGlobalConfig.skipAnimations = true;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

afterAll(() => {
  MotionGlobalConfig.skipAnimations = prevSkipAnimations;
});

describe('Taiwan Storybook Editions — UI, 3D Flip Lore, Audio, Reduced Motion & Room Integration', () => {
  it('renders bespoke PackEnvelopeArt textures & watercolor figurine emblems with zero duplicate SVG IDs across Wave 1–4 packs', () => {
    const { container } = render(
      <div>
        <PackEnvelopeArt packId="tw-nightmarket" size={116} foilSheen />
        <PackEnvelopeArt packId="tw-nightmarket" size={116} foilSheen />
        <PackEnvelopeArt packId="tw-wildlife" size={116} foilSheen />
        <PackEnvelopeArt packId="tw-landmarks" size={116} foilSheen />
        <PackEnvelopeArt packId="world-sweets" size={116} foilSheen />
        <PackEnvelopeArt packId="jp-seasons" size={116} foilSheen />
        <PackEnvelopeArt packId="starlight-myths" size={116} foilSheen />
        <PackEnvelopeArt packId="us-parks" size={116} foilSheen />
        <PackEnvelopeArt packId="ocean-coral" size={116} foilSheen />
        <PackEnvelopeArt packId="tw-festivals" size={116} foilSheen />
        <PackEnvelopeArt packId="fairytale-music" size={116} foilSheen />
        <PackEnvelopeArt packId="princess-classic" size={116} foilSheen />
        <PackEnvelopeArt packId="princess-legends" size={116} foilSheen />
      </div>,
    );

    const pouches = container.querySelectorAll('[data-pack-edition="storybook"]');
    expect(pouches).toHaveLength(13);
    expect(pouches[0].getAttribute('data-pack-texture')).toBe('tw-nightmarket');
    expect(pouches[7].getAttribute('data-pack-texture')).toBe('us-parks');
    expect(pouches[8].getAttribute('data-pack-texture')).toBe('ocean-coral');
    expect(pouches[9].getAttribute('data-pack-texture')).toBe('tw-festivals');
    expect(pouches[10].getAttribute('data-pack-texture')).toBe('fairytale-music');
    expect(pouches[11].getAttribute('data-pack-texture')).toBe('princess-classic');
    expect(pouches[12].getAttribute('data-pack-texture')).toBe('princess-legends');

    const images = Array.from(container.querySelectorAll('svg image')).map((el) =>
      el.getAttribute('href'),
    );
    expect(images).toContain('./art/packs/us-parks.webp');
    expect(images).toContain('./art/packs/ocean-coral.webp');
    expect(images).toContain('./art/packs/tw-festivals.webp');
    expect(images).toContain('./art/packs/fairytale-music.webp');
    expect(images).toContain('./art/packs/princess-classic.webp');
    expect(images).toContain('./art/packs/princess-legends.webp');
    expect(images).toContain('./art/figurines/uspk-yellowstone-otter.webp');
    expect(images).toContain('./art/figurines/ocrl-sea-otter.webp');
    expect(images).toContain('./art/figurines/twfs-pomelo-shiba.webp');
    expect(images).toContain('./art/figurines/ftms-swan-ballerina.webp');
    expect(images).toContain('./art/figurines/prcl-glass-slipper.webp');
    expect(images).toContain('./art/figurines/prlg-little-mermaid.webp');

    // Verify 0 duplicate SVG defs IDs when mounted concurrently
    const ids = Array.from(container.querySelectorAll('svg [id]')).map((el) => el.getAttribute('id'));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('defaults MarketView to 🎨 繪本典藏館 (12 packs), paginates ✨ 經典盲盒館 (12/page), and supports cross-wing search & quick filters', () => {
    const nmItems = getCollectiblesByPack('tw-nightmarket');
    const vault: Record<string, number> = { 'critter-sprout-bunny': 1 };
    for (const item of nmItems) vault[item.id] = 1;
    const player = { ...createInitialPlayerState('Mina'), tokens: 30, vault };
    const onOpenPack = vi.fn();

    const { container } = render(
      <MarketView player={player} onOpenPack={onOpenPack} onGoToQuests={vi.fn()} />,
    );

    // Default wing is Storybook Editions (12 packs filling exact MARKET_PAGE_SIZE=12, zero classic clutter)
    expect(screen.getByTestId('market-wing-storybook').getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByTestId('market-wing-storybook-bonus-dot')).toBeNull();
    expect(screen.getByTestId('market-storybook-showcase')).toBeTruthy();
    expect(container.querySelectorAll('[data-testid^="market-pack-card-"]')).toHaveLength(12);
    for (const id of [
      'tw-nightmarket',
      'tw-wildlife',
      'tw-landmarks',
      'world-sweets',
      'jp-seasons',
      'starlight-myths',
      'us-parks',
      'ocean-coral',
      'tw-festivals',
      'fairytale-music',
      'princess-classic',
      'princess-legends',
    ]) {
      expect(screen.getAllByTestId(`market-pack-card-${id}`)).toHaveLength(1);
    }

    // Hide Completed hides completed tw-nightmarket (12 -> 11 packs)
    const hideCompletedBtn = screen.getByTestId('market-filter-hide-completed');
    fireEvent.click(hideCompletedBtn);
    expect(hideCompletedBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByTestId('market-pack-card-tw-nightmarket')).toBeNull();
    expect(container.querySelectorAll('[data-testid^="market-pack-card-"]')).toHaveLength(11);

    // Affordable Only with 30 Tokens hides 35-Token Storybook packs -> friendly empty state + reset
    fireEvent.click(screen.getByTestId('market-filter-affordable'));
    expect(screen.getByTestId('market-empty-state')).toBeTruthy();
    fireEvent.click(screen.getByTestId('market-reset-filters'));
    expect(container.querySelectorAll('[data-testid^="market-pack-card-"]')).toHaveLength(12);

    // Cross-wing instant live search finds Classic ("Origami") AND Wave 3/4 Storybook ("優勝美地", "鯨鯊", "灰姑娘", "花木蘭")
    const searchInput = screen.getByTestId('market-search-input');
    fireEvent.change(searchInput, { target: { value: 'Origami' } });
    expect(screen.getByTestId('market-search-status')).toBeTruthy();
    expect(screen.getByTestId('market-pack-card-origami')).toBeTruthy();
    expect(screen.queryByTestId('market-pack-card-tw-nightmarket')).toBeNull();

    fireEvent.change(searchInput, { target: { value: '優勝美地' } });
    expect(screen.getByTestId('market-pack-card-us-parks')).toBeTruthy();

    fireEvent.change(searchInput, { target: { value: '鯨鯊' } });
    expect(screen.getByTestId('market-pack-card-ocean-coral')).toBeTruthy();

    fireEvent.change(searchInput, { target: { value: '灰姑娘' } });
    expect(screen.getByTestId('market-pack-card-princess-classic')).toBeTruthy();

    fireEvent.change(searchInput, { target: { value: '花木蘭' } });
    expect(screen.getByTestId('market-pack-card-princess-legends')).toBeTruthy();

    fireEvent.click(screen.getByTestId('market-search-clear'));
    expect(screen.queryByTestId('market-search-status')).toBeNull();

    // Switch to Classic Wing: paginates strictly 12 cards initially, Show More -> 24, Show All -> 48
    fireEvent.click(screen.getByTestId('market-wing-classic'));
    expect(screen.getByTestId('market-wing-classic').getAttribute('aria-selected')).toBe('true');
    expect(container.querySelectorAll('[data-testid^="market-pack-card-"]')).toHaveLength(12);
    expect(screen.getByTestId('market-load-more')).toBeTruthy();

    fireEvent.click(screen.getByTestId('market-load-more'));
    expect(container.querySelectorAll('[data-testid^="market-pack-card-"]')).toHaveLength(24);

    // Sub-category pill inside Classic wing filters & resets cleanly
    fireEvent.click(screen.getByTestId('market-classic-cat-holidays'));
    expect(screen.getByTestId('market-classic-cat-holidays').getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelectorAll('[data-testid^="market-pack-card-"]').length).toBeLessThan(12);
    expect(screen.getByTestId('market-pack-card-halloween')).toBeTruthy();

    // Affordable Only in Classic wing with 30 Tokens keeps 20-25 Token packs visible
    fireEvent.click(screen.getByTestId('market-classic-cat-all'));
    fireEvent.click(screen.getByTestId('market-filter-affordable'));
    expect(screen.getByTestId('market-pack-card-critter')).toBeTruthy();
  });

  it('flips Full-Art Storybook card to bilingual lore back, toggles Zhuyin ruby, speaks via audioService, and stops speech on flip-back & unmount', () => {
    const speakSpy = vi.spyOn(audioService, 'speak').mockImplementation(() => {});
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});
    const card = getCollectibleById('twnm-boba-bear')!;

    const Wrapper: React.FC = () => {
      const [showZhuyin, setShowZhuyin] = React.useState(false);
      return (
        <MotionConfig reducedMotion="always">
          <CollectibleCardFrame
            collectible={card}
            variant="hero"
            flippable
            showZhuyin={showZhuyin}
            onToggleZhuyin={() => setShowZhuyin((v) => !v)}
          />
        </MotionConfig>
      );
    };

    const { container, unmount } = render(<Wrapper />);

    const frame = screen.getByTestId('pack-hero-card-frame');
    expect(frame.getAttribute('data-card-art-style')).toBe('storybook');
    expect(frame.getAttribute('data-card-face')).toBe('front');

    // Tap front to flip to bilingual lore back
    fireEvent.click(screen.getByTestId('storybook-card-flip-btn'));
    expect(screen.getByTestId('storybook-card-lore-back')).toBeTruthy();
    expect(frame.getAttribute('data-card-face')).toBe('back');
    expect(screen.getByText(/台灣・1980年代/)).toBeTruthy();

    // Zhuyin off by default -> toggle on renders <ruby> tags
    expect(container.querySelectorAll('ruby').length).toBe(0);
    fireEvent.click(screen.getByTestId('storybook-card-zhuyin-toggle'));
    expect(container.querySelectorAll('ruby').length).toBeGreaterThan(10);

    // Bilingual TTS buttons route through audioService (en-US & zh-TW)
    fireEvent.click(screen.getByTestId('storybook-speak-zh-btn'));
    expect(speakSpy).toHaveBeenCalledWith(card.lore!.zh, 'zh-TW');
    fireEvent.click(screen.getByTestId('storybook-speak-en-btn'));
    expect(speakSpy).toHaveBeenCalledWith(card.lore!.en, 'en-US');

    // Flipping back to front stops active speech cleanly
    stopSpy.mockClear();
    fireEvent.click(screen.getByTestId('storybook-card-flip-front-btn'));
    expect(frame.getAttribute('data-card-face')).toBe('front');
    expect(stopSpy).toHaveBeenCalled();

    stopSpy.mockClear();
    unmount();
    expect(stopSpy).toHaveBeenCalled();
  });

  it('reveals Storybook cards immediately under reducedMotion="always" in PackOpeningModal and supports 5-pack card inspection', () => {
    const blackBear = getCollectibleById('twwl-black-bear')!;
    const sika = getCollectibleById('twwl-sika-fawn')!;

    render(
      <MotionConfig reducedMotion="always">
        <PackOpeningModal
          pull={null}
          multiPull={{
            packId: 'tw-wildlife',
            packJustCompleted: false,
            pulls: [
              { collectible: blackBear, isNew: true, newCount: 1, pityTriggered: false },
              { collectible: sika, isNew: true, newCount: 1, pityTriggered: false },
            ],
          }}
          tokensRemaining={100}
          isEquipped={false}
          showZhuyin={false}
          onClose={vi.fn()}
          onOpenAnother={vi.fn()}
          onEquip={vi.fn()}
          onSellDuplicate={vi.fn()}
        />
      </MotionConfig>,
    );

    // Immediately revealed under reducedMotion="always"
    expect(screen.getByTestId('multi-pack-grid')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/鑑賞 台灣黑熊月亮守衛/));
    expect(screen.getByTestId('pack-hero-card-frame')).toBeTruthy();

    // Flip inside multi-pack inspect view
    fireEvent.click(screen.getByTestId('storybook-card-flip-btn'));
    expect(screen.getByTestId('storybook-card-lore-back')).toBeTruthy();

    // Return to 5-pack summary
    fireEvent.click(screen.getByTestId('multi-inspect-back-btn'));
    expect(screen.getByTestId('multi-pack-grid')).toBeTruthy();
  });

  it('supports Chinese search and 3D StorybookCardInspectModal with Escape dismissal in VaultView', () => {
    const player = {
      ...createInitialPlayerState('Mina'),
      vault: {
        'critter-sprout-bunny': 1,
        'twwl-black-bear': 2,
        'twnm-boba-bear': 1,
      },
    };

    render(
      <VaultView
        player={player}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onEquipAvatar={vi.fn()}
        onSellDuplicate={vi.fn()}
        onCraftShiny={vi.fn()}
        onMeltForStarDust={vi.fn()}
        onWishUnlock={vi.fn(() => true)}
        onFuseFiveUp={vi.fn(() => null)}
        onToggleFavorite={vi.fn()}
      />,
    );

    // Search in Traditional Chinese for 黑熊
    const searchInput = screen.getByPlaceholderText(/Search/i);
    fireEvent.change(searchInput, { target: { value: '黑熊' } });
    expect(screen.getByTestId('vault-card-twwl-black-bear')).toBeTruthy();
    expect(screen.queryByTestId('vault-card-twnm-boba-bear')).toBeNull();

    // Open StorybookCardInspectModal and flip to bilingual lore
    fireEvent.click(screen.getByTestId('vault-storybook-flip-twwl-black-bear'));
    expect(screen.getByTestId('storybook-inspect-modal')).toBeTruthy();
    fireEvent.click(screen.getByTestId('storybook-card-flip-btn'));
    expect(screen.getByTestId('storybook-card-lore-back')).toBeTruthy();

    // Escape closes modal cleanly
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('storybook-inspect-modal')).toBeNull();
  });

  it('resets card face to front and stops speech on consecutive identical Storybook pulls under reducedMotion and on footer Done/Open Again', () => {
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});
    const boba = getCollectibleById('twnm-boba-bear')!;
    const onClose = vi.fn();
    const onOpenAnother = vi.fn();

    const firstPull = {
      packId: 'tw-nightmarket' as const,
      collectible: boba,
      isNew: false,
      newCount: 2,
    };

    const { rerender } = render(
      <MotionConfig reducedMotion="always">
        <PackOpeningModal
          pull={firstPull}
          tokensRemaining={100}
          isEquipped={false}
          showZhuyin={false}
          onClose={onClose}
          onOpenAnother={onOpenAnother}
          onEquip={vi.fn()}
          onSellDuplicate={vi.fn()}
        />
      </MotionConfig>,
    );

    const frame = screen.getByTestId('pack-hero-card-frame');
    expect(frame.getAttribute('data-card-face')).toBe('front');

    // Flip to lore back on first pull
    fireEvent.click(screen.getByTestId('storybook-card-flip-btn'));
    expect(frame.getAttribute('data-card-face')).toBe('back');

    // Click Open Again -> stops speech & invokes callback
    stopSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Open Again/i }));
    expect(stopSpy).toHaveBeenCalled();
    expect(onOpenAnother).toHaveBeenCalledWith('tw-nightmarket');

    // Receive a second consecutive identical pull (new object reference, same collectible.id)
    const secondPull = {
      packId: 'tw-nightmarket' as const,
      collectible: boba,
      isNew: false,
      newCount: 3,
    };
    stopSpy.mockClear();
    rerender(
      <MotionConfig reducedMotion="always">
        <PackOpeningModal
          pull={secondPull}
          tokensRemaining={100}
          isEquipped={false}
          showZhuyin={false}
          onClose={onClose}
          onOpenAnother={onOpenAnother}
          onEquip={vi.fn()}
          onSellDuplicate={vi.fn()}
        />
      </MotionConfig>,
    );

    // Card MUST synchronously reset to front face (no stale back face!) and stop speech
    expect(screen.getByTestId('pack-hero-card-frame').getAttribute('data-card-face')).toBe('front');
    expect(stopSpy).toHaveBeenCalled();

    // Clicking Keep & Done also stops speech via handleClose
    stopSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Keep & Done/i }));
    expect(stopSpy).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders transparent cutout watercolor figurines seamlessly inside CritterRoomPanel with day/night ambientMood', () => {
    const player: import('../../src/core/types').PlayerState = {
      ...createInitialPlayerState('Mina'),
      roomCozyLights: true,
      vault: {
        'critter-sprout-bunny': 1,
        'twnm-boba-bear': 1,
      },
      critterRoom: {
        themeId: 'strawberry-cafe',
        slots: ['twnm-boba-bear', null, null, null, null, null, null, null],
        decorIds: [],
        rooms: {
          'strawberry-cafe': {
            slots: ['twnm-boba-bear', null, null, null, null, null, null, null],
            decorIds: [],
          },
        },
      },
    };

    const { container } = render(
      <CritterRoomPanel
        player={player}
        onUpdateRoomTheme={vi.fn()}
        onPlaceRoomCritter={vi.fn()}
        onToggleRoomDecor={vi.fn()}
        onToggleCozyLights={vi.fn()}
      />,
    );

    const storybookFig = container.querySelector('[data-figurine-art="storybook"]');
    expect(storybookFig).toBeTruthy();
    expect(storybookFig?.getAttribute('data-variant')).toBe('figurine');
    expect(storybookFig?.getAttribute('data-ambient-mood')).toBe('night');
    const img = storybookFig?.querySelector('img');
    expect(img?.getAttribute('src')).toBe('./art/figurines/twnm-boba-bear.webp');

    // Also verify Avatar mode renders crisp watercolor figurine
    const { container: avatarContainer } = render(
      <CollectibleArt id="twwl-leopard-cat" size={44} variant="card" />,
    );
    expect(avatarContainer.querySelector('img')?.getAttribute('src')).toBe(
      './art/figurines/twwl-leopard-cat.webp',
    );
  });

  it('aligns per-character Zhuyin on mixed CJK + digit Wave 2 titles (台北101煙火貓) and displays 繪本小百科 header', () => {
    const taipeiCat = getCollectibleById('twlm-taipei101-cat')!;
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <CollectibleCardFrame
          collectible={taipeiCat}
          variant="hero"
          flippable
          showZhuyin
          onToggleZhuyin={vi.fn()}
        />
      </MotionConfig>,
    );

    fireEvent.click(screen.getByTestId('storybook-card-flip-btn'));
    expect(screen.getByTestId('storybook-card-lore-back')).toBeTruthy();
    expect(screen.getByText(/繪本小百科/)).toBeTruthy();

    // Title heading must align 5 individual <ruby> tags for 台/北/煙/火/貓 around inline "101"
    const heading = container.querySelector('[data-testid="storybook-card-lore-back"] h2')!;
    expect(heading.querySelectorAll('ruby')).toHaveLength(5);
    expect(heading.textContent).toContain('101');
    expect(screen.getByRole('button', { name: '國語朗讀繪本小百科' })).toBeTruthy();

    // RubySentence must keep multi-digit numbers ("101", "660") atomic (never split into 1-char flex items)
    const loreSpans = Array.from(
      container.querySelectorAll('[data-testid="storybook-card-lore-back"] p span'),
    ).map((el) => el.textContent);
    expect(loreSpans).toContain('101');
    expect(loreSpans).toContain('660');

    // Exact per-character (hanzi -> <rt>) alignment in heading right across inline "101"
    const extractRubyPairs = (root: Element) =>
      Array.from(root.querySelectorAll('ruby')).map((ruby) => {
        const rt = ruby.querySelector('rt')?.textContent ?? '';
        const base = (ruby.textContent ?? '').slice(0, (ruby.textContent ?? '').length - rt.length);
        return [base, rt] as const;
      });
    expect(extractRubyPairs(heading)).toEqual([
      ['台', 'ㄊㄞˊ'],
      ['北', 'ㄅㄟˇ'],
      ['煙', 'ㄧㄢ'],
      ['火', 'ㄏㄨㄛˇ'],
      ['貓', 'ㄇㄠ'],
    ]);

    cleanup();

    // Verify Wave 3 Denali Aurora Caribou ("6190" atomic number + post-number MOE Zhuyin 馴鹿 ㄒㄩㄣˊ ㄌㄨˋ zero shift)
    const denali = getCollectibleById('uspk-denali-caribou')!;
    const { container: denaliContainer } = render(
      <MotionConfig reducedMotion="always">
        <CollectibleCardFrame
          collectible={denali}
          variant="hero"
          flippable
          showZhuyin
          onToggleZhuyin={vi.fn()}
        />
      </MotionConfig>,
    );
    fireEvent.click(screen.getByTestId('storybook-card-flip-btn'));
    const denaliLoreP = denaliContainer.querySelector('[data-testid="storybook-card-lore-back"] p')!;
    const denaliSpans = Array.from(denaliLoreP.querySelectorAll('span')).map((el) => el.textContent);
    expect(denaliSpans).toContain('6190');

    const denaliPairs = extractRubyPairs(denaliLoreP);
    expect(denaliPairs).toContainEqual(['公', 'ㄍㄨㄥ']);
    expect(denaliPairs).toContainEqual(['尺', 'ㄔˇ']);
    expect(denaliPairs).toContainEqual(['馴', 'ㄒㄩㄣˊ']);
    expect(denaliPairs).toContainEqual(['鹿', 'ㄌㄨˋ']);
  });
});
