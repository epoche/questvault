// @vitest-environment happy-dom
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { createInitialPlayerState } from '../../src/core/economy';
import { TopBar } from '../../src/ui/components/TopBar';
import { ConfirmOpenPackModal } from '../../src/ui/components/ConfirmOpenPackModal';
import { MarketView } from '../../src/ui/views/MarketView';
import fs from 'node:fs';
import path from 'node:path';

afterEach(() => cleanup());

describe('Wave C1 — iPad Ergonomics, Child UI Language Mode & Anti-Auto-Zoom', () => {
  it('enforces a scoped >=16px iOS anti-zoom floor on sub-16px inputs in src/index.css without crushing text-lg..text-3xl', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../src/index.css'), 'utf8');
    expect(css).toContain('.text-xs, .text-sm');
    expect(css).toMatch(/font-size:\s*16px/);
  });

  it('toggles TopBar nav labels between English-first bilingual and full Taiwan Traditional Chinese', () => {
    const player = createInitialPlayerState();
    let toggled = false;
    const { getByTestId, container, rerender } = render(
      <TopBar
        player={player}
        activeTab="quests"
        activeSubjectId="english"
        onSelectTab={() => {}}
        onSelectSubject={() => {}}
        onToggleMute={() => {}}
        onRenamePlayer={() => {}}
        onOpenParent={() => {}}
        onToggleChildUiLanguage={() => {
          toggled = true;
        }}
      />,
    );

    expect(container.textContent).toContain('Quests');
    expect(container.textContent).toContain('Packs');
    const langBtn = getByTestId('child-lang-toggle');
    expect(langBtn.textContent).toBe('EN');
    fireEvent.click(langBtn);
    expect(toggled).toBe(true);

    rerender(
      <TopBar
        player={{ ...player, childUiLanguage: 'zh-TW' }}
        activeTab="quests"
        activeSubjectId="english"
        onSelectTab={() => {}}
        onSelectSubject={() => {}}
        onToggleMute={() => {}}
        onRenamePlayer={() => {}}
        onOpenParent={() => {}}
        onToggleChildUiLanguage={() => {}}
      />,
    );
    expect(getByTestId('child-lang-toggle').textContent).toBe('中文');
    expect(container.textContent).toContain('任務');
    expect(container.textContent).toContain('盲盒');
  });

  it('renders ConfirmOpenPackModal in English bilingual by default and Taiwan TC in zh-TW mode', () => {
    const { getByTestId, rerender } = render(
      <ConfirmOpenPackModal
        request={{ packId: 'tw-nightmarket', count: 1 }}
        currentTokens={100}
        childUiLanguage="en-bilingual"
        onCancel={() => {}}
        onConfirm={() => {}}
      />,
    );
    expect(getByTestId('confirm-open-pack-cancel').textContent).toBe('Cancel');
    expect(getByTestId('confirm-open-pack-confirm').textContent).toContain('Open Pack');

    rerender(
      <ConfirmOpenPackModal
        request={{ packId: 'tw-nightmarket', count: 1 }}
        currentTokens={100}
        childUiLanguage="zh-TW"
        onCancel={() => {}}
        onConfirm={() => {}}
      />,
    );
    expect(getByTestId('confirm-open-pack-cancel').textContent).toBe('先不要');
    expect(getByTestId('confirm-open-pack-confirm').textContent).toContain('確定開啟');
  });

  it('uses text-base (>=16px) on MarketView search input and 44px filter buttons', () => {
    const player = createInitialPlayerState();
    const { getByTestId } = render(
      <MarketView
        player={player}
        onOpenPack={() => {}}
        onOpenPackMulti={() => {}}
        onClaimPackCompletion={() => null}
        onGoToQuests={() => {}}
      />,
    );
    const searchInput = getByTestId('market-search-input');
    expect(searchInput.className).toContain('text-base');
    expect(getByTestId('market-filter-hide-completed').className).toContain('min-h-[44px]');
    expect(getByTestId('market-filter-affordable').className).toContain('min-h-[44px]');
  });
});
