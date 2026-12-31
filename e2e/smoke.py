#!/usr/bin/env python3
"""
QuestVault E2E Smoke & Offline Sandbox Verification.

Verifies:
1. Built `dist/` serves cleanly on iPad (1024px), Mobile (390px), and Desktop (1280px)
   with 0 pageerror, 0 console.error, strictly 1 <h1>, and 0 horizontal overflow.
2. Lazy-loaded views (LogicLab, Market/Packs, Vault, Progress, Parent Corner,
   Math Run early exit, Chinese Listening) load cleanly without errors.
3. Optional single-file HTML (`--single /path/to/single.html`) renders inside a strict
   offline `<iframe sandbox="allow-scripts">` with all external network blocked and 0 pageerror.
"""

import argparse
import http.server
import math
import os
import re
import sys
import threading
import time
from playwright.sync_api import sync_playwright


def make_handler(dist_dir: str):
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=dist_dir, **kwargs)

        def log_message(self, format, *args):
            pass

    return QuietHandler


def try_solve_parent_gate(prompt: str):
    m = re.match(r"(\d+)x\s*([−+\-])\s*(\d+)\s*=\s*(\d+)", prompt.strip())
    if m:
        a, op, b, c = int(m.group(1)), m.group(2), int(m.group(3)), int(m.group(4))
        return (c + b) // a if op in ("−", "-") else (c - b) // a
    m = re.match(r"√(\d+)\s*\+\s*(\d+)", prompt.strip())
    if m:
        return int(math.isqrt(int(m.group(1)))) + int(m.group(2))
    return None


def draw_canvas_stroke(page, selector: str) -> None:
    """Simulate a real mouse/pointer stroke across a Canvas element."""
    canvas = page.locator(selector).first
    canvas.wait_for(timeout=5000)
    box = canvas.bounding_box()
    if not box or box["width"] < 20 or box["height"] < 20:
        raise RuntimeError(f"Canvas {selector} has invalid bounding box: {box}")
    x0 = box["x"] + box["width"] * 0.25
    y0 = box["y"] + box["height"] * 0.35
    x1 = box["x"] + box["width"] * 0.72
    y1 = box["y"] + box["height"] * 0.65
    page.mouse.move(x0, y0)
    page.mouse.down()
    page.mouse.move((x0 + x1) / 2, y0 + 8, steps=4)
    page.mouse.move(x1, y1, steps=4)
    page.mouse.up()


def assert_container_no_overlap(page, js_container_expr: str, tag: str, errors: list[str]) -> None:
    """Generic pairwise bounding-box collision guard across all visible interactive elements in a toolbar container."""
    res = page.evaluate(f"""() => {{
        const root = {js_container_expr};
        if (!root) return {{ ok: false, msg: 'toolbar container not found' }};
        const vw = window.innerWidth;
        const els = Array.from(root.querySelectorAll('button, a')).filter((el) => {{
            if (el.getAttribute('role') === 'menuitem') return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
        }});
        if (els.length < 2) return {{ ok: true }};
        for (const el of els) {{
            const r = el.getBoundingClientRect();
            if (r.left < -1 || r.right > vw + 1) {{
                const lbl = (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30);
                return {{ ok: false, msg: `"${{lbl}}" clips viewport (${{r.left.toFixed(1)}}..${{r.right.toFixed(1)}} vs 0..${{vw}})` }};
            }}
        }}
        for (let i = 0; i < els.length; i++) {{
            for (let j = i + 1; j < els.length; j++) {{
                const a = els[i], b = els[j];
                if (a.contains(b) || b.contains(a)) continue;
                const ra = a.getBoundingClientRect();
                const rb = b.getBoundingClientRect();
                const overlapX = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
                const overlapY = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
                if (overlapX > 1.5 && overlapY > 1.5) {{
                    const la = (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 28);
                    const lb = (b.getAttribute('aria-label') || b.textContent || b.tagName).trim().slice(0, 28);
                    return {{ ok: false, msg: `"${{la}}" collides with "${{lb}}" (${{overlapX.toFixed(1)}}x${{overlapY.toFixed(1)}}px)` }};
                }}
            }}
        }}
        return {{ ok: true }};
    }}""")
    if not res.get("ok"):
        errors.append(f"[{tag}] Toolbar overlap: {res.get('msg')}")


def assert_header_geometry(page, tag: str, errors: list[str]) -> None:
    """Pairwise collision + cross-OS font-width breathing-room guard (>=16px desktop, >=6px mobile) across <header>."""
    assert_container_no_overlap(page, "document.querySelector('header')", tag, errors)
    margin_res = page.evaluate("""() => {
        const header = document.querySelector('header');
        if (!header) return { ok: true };
        const vw = window.innerWidth;
        const vis = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 ? r : null;
        };
        const nav = vis(header.querySelector('nav'));
        const lang = vis(header.querySelector('[data-testid="child-lang-toggle"]'));
        const subj = vis(header.querySelector('button[aria-haspopup="menu"]'));
        const brand = vis(header.querySelector('button[title="Go to Quests Home"]'));
        const leftRight = Math.max(subj ? subj.right : 0, brand ? brand.right : 0);
        if (vw >= 1024 && nav && lang && leftRight > 0) {
            const gapL = nav.left - leftRight;
            const gapR = lang.left - nav.right;
            if (gapL < 16) {
                return { ok: false, msg: `left-to-nav gap (${gapL.toFixed(1)}px) < 16px cross-OS font safety buffer` };
            }
            if (gapR < 16) {
                return { ok: false, msg: `nav-to-right gap (${gapR.toFixed(1)}px) < 16px cross-OS font safety buffer` };
            }
        } else if (vw < 1024 && lang && leftRight > 0) {
            const gap = lang.left - leftRight;
            if (gap < 6) {
                return { ok: false, msg: `mobile brand-to-right gap (${gap.toFixed(1)}px) < 6px safety buffer` };
            }
        }
        return { ok: true };
    }""")
    if not margin_res.get("ok"):
        errors.append(f"[{tag}] Header cross-OS buffer violation: {margin_res.get('msg')}")


def assert_open_subject_menu_clearance(page, tag: str, errors: list[str]) -> None:
    """Verify open TopBar subject dropdown clears desktop nav vertically and stays inside viewport horizontally."""
    trigger = page.locator("header button[aria-haspopup='menu']").first
    if not trigger.is_visible():
        return
    trigger.click()
    page.wait_for_selector("[role='menu']", timeout=5000)
    res = page.evaluate("""() => {
        const menu = document.querySelector('header [role="menu"]')?.getBoundingClientRect();
        const nav = document.querySelector('header nav')?.getBoundingClientRect();
        const vw = window.innerWidth;
        if (!menu) return { ok: false, msg: 'menu not rendered' };
        if (menu.left < -1 || menu.right > vw + 1) {
            return { ok: false, msg: `open menu clips viewport (${menu.left.toFixed(1)}..${menu.right.toFixed(1)} vs 0..${vw})` };
        }
        if (nav && nav.width > 0 && menu.top < nav.bottom - 2) {
            return { ok: false, msg: `open menu top (${menu.top.toFixed(1)}) overlaps nav bottom (${nav.bottom.toFixed(1)})` };
        }
        return { ok: true };
    }""")
    if not res.get("ok"):
        errors.append(f"[{tag}] Open subject menu geometry error: {res.get('msg')}")
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    if page.locator("[role='menu']").count() != 0:
        errors.append(f"[{tag}] TopBar subject menu did not close on Escape")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dist", default="dist", help="Path to built Vite dist/ directory")
    parser.add_argument("--single", default="", help="Optional path to SINGLE_FILE=1 index.html")
    args = parser.parse_args()

    dist_dir = os.path.abspath(args.dist)
    if not os.path.isfile(os.path.join(dist_dir, "index.html")):
        print(f"ERROR: {dist_dir}/index.html not found. Run `npm run build` first.")
        return 1

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), make_handler(dist_dir))
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base_url = f"http://127.0.0.1:{port}/"
    errors: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=["--disable-dev-shm-usage", "--disable-gpu"],
            )

            viewports = [
                ("ipad", {"width": 1024, "height": 768}),
                ("ipad-portrait", {"width": 768, "height": 1024}),
                ("mobile", {"width": 390, "height": 844}),
                ("desktop", {"width": 1280, "height": 800}),
            ]

            for label, vp in viewports:
                ctx = browser.new_context(viewport=vp)
                page = ctx.new_page()
                page_errs: list[str] = []
                page.on("pageerror", lambda e: page_errs.append(str(e)))
                page.on("console", lambda m: page_errs.append(m.text) if m.type == "error" else None)

                page.goto(base_url, wait_until="load")
                page.wait_for_selector("text=QuestVault", timeout=10000)

                h1_count = page.evaluate("document.querySelectorAll('h1').length")
                if h1_count != 1:
                    errors.append(f"[{label}] Expected 1 <h1>, found {h1_count}")

                form_count = page.evaluate("document.querySelectorAll('form, [type=\"submit\"]').length")
                if form_count != 0:
                    errors.append(f"[{label}] Forbidden <form> or type='submit' detected ({form_count})")

                overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                if overflow:
                    errors.append(f"[{label}] Horizontal overflow detected")

                # Generic pairwise TopBar non-overlap guard across all viewports
                assert_header_geometry(page, label, errors)

                if label == "ipad":
                    # TopBar subject dropdown ARIA + open-menu vertical clearance + Escape
                    assert_open_subject_menu_clearance(page, label, errors)

                    # Collapsible 7-Day Adventure Map
                    page.get_by_role("button", name="Open Map").click()
                    page.wait_for_selector("svg[aria-label*='Adventure Map']", timeout=5000)
                    page.get_by_role("button", name="Hide Map").click()

                    # Collapsible 5-game Arcade Hall
                    page.get_by_role("button", name="Arcade Games (5)").click()
                    page.wait_for_selector("text=Tower Defense", timeout=5000)

                    # Home quick-launch dock geometric non-overlap check
                    assert_container_no_overlap(
                        page,
                        "document.querySelector(\"main button[aria-expanded]\")?.parentElement",
                        "ipad-home-dock",
                        errors,
                    )

                    # Lazy routes: LogicLab, Packs, Vault, Progress, Parent
                    page.get_by_role("button", name="Logic & Spatial").click()
                    page.locator("h1").filter(has_text="邏輯與空間").or_(page.locator("h1").filter(has_text="Logic")).first.wait_for(timeout=10000)
                    page.get_by_role("button", name="返回首頁").or_(page.get_by_role("button", name="Home")).first.click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)

                    page.get_by_role("button", name="Packs").first.click()
                    page.wait_for_selector("text=Pack Market", timeout=10000)
                    # Market header (dual Epic+/Legendary+ pity meters + Drop Rates) non-overlap check
                    assert_container_no_overlap(
                        page,
                        "document.querySelector('main section')",
                        "ipad-market-header",
                        errors,
                    )
                    # Two-Wing Market E2E: Defaults to Storybook Editions wing (10 packs), then switch to Classic wing (12 paginated)
                    page.wait_for_selector("[data-testid='market-storybook-showcase']", timeout=5000)
                    page.locator("[data-testid='market-wing-classic']").click()
                    page.wait_for_selector("[data-testid='market-load-more']", timeout=5000)

                    # Wave 4 + Pack Confirm E2E: Tap Open · 25 -> cancel keeps tokens -> tap again & confirm spends 25 Tokens and reveals card
                    open_pack_btn = page.locator("main button", has_text="Open · 25").first
                    open_pack_btn.wait_for(timeout=5000)
                    open_pack_btn.click()
                    page.wait_for_selector("[data-testid='confirm-open-pack-modal']", timeout=5000)
                    page.locator("[data-testid='confirm-open-pack-cancel']").click()
                    page.locator("[data-testid='confirm-open-pack-modal']").wait_for(state="detached", timeout=5000)
                    # Tokens untouched -> Open · 25 is still enabled; click & confirm now!
                    open_pack_btn.click()
                    page.wait_for_selector("[data-testid='confirm-open-pack-confirm']", timeout=5000)
                    page.locator("[data-testid='confirm-open-pack-confirm']").click()
                    page.wait_for_selector("[data-testid='pack-hero-card-frame']", timeout=6000)
                    page.keyboard.press("Escape")
                    page.locator("[role='dialog']").wait_for(state="detached", timeout=5000)

                    page.get_by_role("button", name="Vault").first.click()
                    page.wait_for_selector("input[aria-label='Search Vault collectibles']", timeout=10000)
                    # Vault single-row iPad 1024px rarity + sort filter bar non-overlap check
                    assert_container_no_overlap(
                        page,
                        "document.querySelector(\"[data-testid='vault-rarity-filter-common']\")?.closest('div.flex')",
                        "ipad-vault-filter-bar",
                        errors,
                    )

                    # Vault composable Owned Only + Multi-Select Rarity + Sort check
                    owned_toggle = page.locator("[data-testid='vault-owned-only-toggle']")
                    owned_toggle.wait_for(timeout=5000)
                    owned_toggle.click()
                    if owned_toggle.get_attribute("aria-pressed") != "true":
                        errors.append("[ipad] Vault Owned Only toggle did not activate")
                    owned_toggle.click()
                    chroma_filter = page.locator("[data-testid='vault-rarity-filter-chroma']")
                    chroma_filter.click()
                    if chroma_filter.get_attribute("aria-pressed") != "true":
                        errors.append("[ipad] Vault Chroma rarity filter did not activate")
                    page.locator("[data-testid='vault-sort-rarity']").click()
                    page.locator("[data-testid='vault-rarity-clear']").click()

                    # Critter Room 4.0 check (2.5D WebP diorama + per-room counters + Arrange Spots + Night Lights + Party Dance + Magic Toy)
                    page.get_by_role("button", name="Critter Room").click()
                    page.wait_for_selector("text=Treats 3/3", timeout=10000)
                    page.wait_for_selector("text=Today 0/25", timeout=10000)
                    page.wait_for_selector("text=Room Decor Stickers (16)", timeout=10000)
                    page.wait_for_selector("[data-testid='room-theme-count-strawberry-cafe']", timeout=5000)
                    page.wait_for_function(
                        "() => { const img = document.querySelector('[data-testid=\"room-diorama-img\"]'); return Boolean(img && img.complete && img.naturalWidth >= 800); }",
                        timeout=10000,
                    )
                    arrange_btn = page.locator("[data-testid='room-arrange-toggle']")
                    arrange_btn.click()
                    if arrange_btn.get_attribute("aria-pressed") != "true":
                        errors.append("[ipad] Critter Room Arrange Spots toggle did not activate")
                    arrange_btn.click()
                    page.locator("[data-testid='room-lights-toggle']").click()
                    if page.locator("[data-testid='room-lights-toggle']").get_attribute("aria-pressed") != "true":
                        errors.append("[ipad] Critter Room Cozy Night Lights did not toggle ON")
                    page.locator("[data-testid='room-magic-btn']").click()
                    page.wait_for_selector("[data-testid='room-interactive-notice']", timeout=5000)
                    page.locator("[data-testid='room-party-btn']").click()
                    page.get_by_role("button", name="Sakura Teahouse").click()
                    page.wait_for_selector("text=Sakura Flurry", timeout=5000)
                    page.wait_for_function(
                        "() => { const img = document.querySelector('[data-testid=\"room-diorama-img\"]'); return Boolean(img && img.src.includes('sakura-teahouse.webp') && img.complete && img.naturalWidth >= 800); }",
                        timeout=10000,
                    )

                    # Wave E5 Critter Room 5.0: Daily Buddy Wish, Presets, Ambient Sound, Postcard & Boutique Workshop 12 WebPs
                    page.wait_for_selector("[data-testid='room-daily-critter-quest']", timeout=5000)
                    page.locator("[data-testid='room-ambient-sound-btn']").click()
                    page.locator("[data-testid='room-ambient-sound-btn']").click()
                    page.locator("[data-testid='room-presets-toggle']").click()
                    page.wait_for_selector("[data-testid='room-presets-panel']", timeout=5000)
                    page.locator("[data-testid='room-preset-name-input']").fill("櫻花夜燈")
                    page.locator("[data-testid='room-preset-save-btn']").click()
                    page.wait_for_selector("[data-testid^='room-preset-apply-']", timeout=5000)
                    page.locator("[data-testid^='room-preset-delete-']").first.click()
                    page.locator("[data-testid='room-presets-toggle']").click()
                    page.locator("[data-testid='room-decor-tab-boutique']").click()
                    page.wait_for_selector("[data-testid='room-boutique-shop-grid']", timeout=5000)
                    if page.locator("[data-testid^='boutique-card-']").count() != 12:
                        errors.append(f"[ipad] Expected 12 Boutique decor cards, got {page.locator('[data-testid^=\"boutique-card-\"]').count()}")
                    page.wait_for_selector("[data-testid='room-postcard-export-btn']", timeout=5000)
                    page.locator("[data-testid='room-decor-tab-owned']").click()

                    page.get_by_role("button", name="Progress").first.click()
                    page.wait_for_selector("text=Vault Backup", timeout=10000)

                    # Phase 9C Voice speed & Portable Sync Code check
                    page.get_by_role("button", name="慢速練習 0.82×").click()
                    page.get_by_role("button", name="試聽英文").click()
                    page.get_by_role("button", name="試聽台灣國語").click()
                    page.get_by_role("button", name="產生／複製同步短碼").click()
                    page.wait_for_selector("textarea[aria-label='Generated QuestVault sync code']", timeout=10000)
                    sync_val = page.locator("textarea[aria-label='Generated QuestVault sync code']").input_value()
                    if not sync_val.startswith(("QV1Z:", "QV1R:")):
                        errors.append(f"[ipad] Unexpected sync code prefix: {sync_val[:12]}")
                    # Wave E1 E2E: Offline QR code SVG toggle & zero overflow
                    page.locator("[data-testid='sync-toggle-qr-btn']").click()
                    page.wait_for_selector("[data-testid='sync-qr-panel'] svg path", timeout=5000)
                    qr_path_d = page.locator("[data-testid='sync-qr-panel'] svg path").first.get_attribute("d") or ""
                    if len(qr_path_d) < 50:
                        errors.append("[ipad] Offline QR SVG path appears empty")
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad] Horizontal overflow detected with offline QR panel open")

                    # Phase 10A PWA offline cache badge in Progress -> DeviceVoiceSyncPanel
                    page.wait_for_selector("[data-testid='pwa-offline-status-badge']", timeout=10000)

                    page.get_by_role("button", name="Parent Corner").first.click()
                    page.wait_for_selector("input[aria-label='數學題答案']", timeout=10000)
                    # Unlock Parent Corner via math gate and verify 6-tab bar non-overlap
                    for _ in range(25):
                        prompt_text = page.locator("main .tabular-nums").first.inner_text()
                        ans = try_solve_parent_gate(prompt_text)
                        if ans is not None:
                            inp = page.locator("input[aria-label='數學題答案']")
                            inp.fill(str(ans))
                            inp.press("Enter")
                            break
                        page.locator("button[aria-label='換一題數學題']").click()
                        page.wait_for_timeout(60)
                    page.wait_for_selector("[data-testid='parent-weekend-checklist']", timeout=10000)
                    assert_container_no_overlap(
                        page,
                        "document.querySelector(\"main [role='tablist']\")",
                        "ipad-parent-6tab-bar",
                        errors,
                    )
                    page.get_by_role("button", name="Quests").first.click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)

                    # Today's Mission Board + 3 Flagship Watercolor Scenes (Adventure Map, Boba Café, Deep-Sea Fishing) + Collapsible Explore Library E2E check
                    page.wait_for_selector("[data-testid='today-mission-board']", timeout=5000)

                    # 1. Adventure Map watercolor island WebP (adventure-map.webp)
                    page.get_by_role("button", name="Open Map").click()
                    page.wait_for_selector("svg[data-scene-art='adventure-map']", timeout=5000)
                    adv_ok = page.evaluate("""async () => {
                        const img = document.querySelector("svg[data-scene-art='adventure-map'] image");
                        const href = img?.getAttribute("href");
                        if (href !== "./art/scenes/adventure-map.webp") return false;
                        const res = await fetch(href);
                        if (!res.ok) return false;
                        const blob = await res.blob();
                        return blob.size > 10000;
                    }""")
                    if not adv_ok:
                        errors.append("[ipad] Adventure Map watercolor scene ./art/scenes/adventure-map.webp failed to load")
                    page.get_by_role("button", name="Hide Map").click()

                    # 2. Boba Café watercolor backdrop WebP (boba-cafe.webp) + non-blocking Start CTA
                    page.locator("main button", has_text="Arcade Games").first.click()
                    page.locator("main button", has_text="Boba Café").first.click()
                    page.wait_for_function(
                        "() => { const img = document.querySelector('img[src*=\"boba-cafe.webp\"]'); return Boolean(img && img.complete && img.naturalWidth === 1200); }",
                        timeout=10000,
                    )
                    page.get_by_role("button", name="Open Café! (2 Min)").click()
                    page.wait_for_selector("[data-testid='cafe-restock-btn']", timeout=5000)
                    page.get_by_role("button", name="End Shift").click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)

                    # 3. Deep-Sea Fishing watercolor backdrop WebP (deep-fishing.webp) + non-blocking Start CTA
                    page.locator("main button", has_text="Arcade Games").first.click()
                    page.locator("main button", has_text="Fishing").first.click()
                    page.wait_for_function(
                        "() => { const img = document.querySelector('img[src*=\"deep-fishing.webp\"]'); return Boolean(img && img.complete && img.naturalWidth === 1200); }",
                        timeout=10000,
                    )
                    page.get_by_role("button", name="Cast Line! (10 Casts)").click()
                    page.get_by_role("button", name="End Trip").wait_for(timeout=5000)
                    page.get_by_role("button", name="End Trip").click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)

                    lib_toggle = page.locator("[data-testid='toggle-explore-library-btn']")
                    lib_toggle.wait_for(timeout=5000)
                    if lib_toggle.get_attribute("aria-expanded") != "false":
                        errors.append("[ipad] Explore Library should start collapsed by default")
                    lib_toggle.click()
                    if lib_toggle.get_attribute("aria-expanded") != "true":
                        errors.append("[ipad] Explore Library did not expand on click")

                    # Math early exit + Clock & Measure Lab (13 units) + real interactive quiz tap + Grade 2/5/6 smoke check
                    page.get_by_role("button", name="Math").first.click()
                    page.wait_for_selector("text=Math Quests", timeout=10000)
                    page.get_by_role("button", name="Clock & Measure (13)").click()
                    page.wait_for_selector("text=Read the Clock", timeout=10000)
                    page.wait_for_selector("text=24-Hour & Multi-Hour Time", timeout=10000)
                    page.wait_for_selector("text=G6 Clock Angles & Overnight 24h", timeout=10000)
                    page.wait_for_selector("text=G6 Volume & Water Displacement", timeout=10000)
                    page.locator("main button", has_text="Read the Clock").first.click()
                    page.wait_for_selector("svg[aria-label*='Analog clock']", timeout=10000)
                    # Wave 4 E2E: Tap a real interactive choice button inside Read the Clock quiz
                    clock_choice = page.locator("main button.qv-arcade-btn").first
                    if clock_choice.is_visible():
                        clock_choice.click()
                        page.wait_for_timeout(350)
                    page.get_by_role("button", name="Exit").first.click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)

                    # Re-expand Explore Library after returning from session (HomeView remounts cleanly collapsed)
                    page.locator("[data-testid='toggle-explore-library-btn']").click()

                    # Verify Grade 5 (3D Volume Prisms) & Grade 2 (Hundreds & Tens Place) + bilingual math term pill
                    page.get_by_role("button", name="Math Quests").first.click()
                    page.locator("main button", has_text="Grade 5").first.click()
                    page.wait_for_selector("text=3D Volume & Unit Cubes", timeout=10000)
                    page.locator("main button", has_text="Grade 2").first.click()
                    page.wait_for_selector("text=Hundreds & Tens Place", timeout=10000)
                    page.locator("main button", has_text="Hundreds & Tens Place").first.click()
                    page.wait_for_selector("[data-testid='math-concept-zh-term']", timeout=10000)
                    # Wave B1 E2E: advance to Sprint and exercise real MathScratchpadOverlay canvas pointer drawing + Undo/Clear
                    for _ in range(5):
                        if page.locator("[data-testid='math-scratchpad-toggle']").count() > 0:
                            break
                        next_btn = page.locator("main button", has_text="Got It! Next Trick").or_(
                            page.locator("main button", has_text="Ready! Start Sprint!")
                        )
                        if next_btn.count() > 0:
                            next_btn.first.click()
                            page.wait_for_timeout(150)
                    page.locator("[data-testid='math-scratchpad-toggle']").wait_for(timeout=10000)
                    page.locator("[data-testid='math-scratchpad-toggle']").click()
                    page.wait_for_selector("[data-testid='math-scratchpad-panel']", timeout=5000)
                    # Wave E1 E2E: Apple Pencil Palm Rejection toggle
                    palm_btn = page.locator("[data-testid='palm-rejection-toggle']")
                    palm_btn.wait_for(timeout=5000)
                    palm_btn.click()
                    if palm_btn.get_attribute("aria-pressed") != "true":
                        errors.append("[ipad] MathScratchpad palm-rejection-toggle did not enable")
                    palm_btn.click()
                    if palm_btn.get_attribute("aria-pressed") != "false":
                        errors.append("[ipad] MathScratchpad palm-rejection-toggle did not disable")
                    draw_canvas_stroke(page, "[data-testid='math-scratchpad-canvas']")
                    draw_canvas_stroke(page, "[data-testid='math-scratchpad-canvas']")
                    page.locator("[data-testid='math-scratchpad-undo']").click()
                    page.locator("[data-testid='math-scratchpad-clear']").click()
                    page.locator("[data-testid='math-scratchpad-toggle']").click()
                    page.get_by_role("button", name="Exit").first.wait_for(timeout=10000)
                    page.get_by_role("button", name="Exit").first.click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)

                    # Re-expand Explore Library to verify English Grade 2 & Grade 5 word sets
                    page.locator("[data-testid='toggle-explore-library-btn']").click()
                    page.get_by_role("button", name="English").first.click()
                    page.locator("main button", has_text="Grade 5").first.click()
                    page.wait_for_selector("text=Scientific Inquiry", timeout=10000)
                    page.locator("main button", has_text="Grade 2").first.click()
                    page.wait_for_selector("text=Long Vowel Stars", timeout=10000)

                    # Verify Dedicated Spelling Bee Arena (from Hero quick-launch dock) + 450-Word Study List + Study Warm-Up + Stage Bee + 90s Spell-Off + Weekly List Modal + seamless return to Arena
                    page.get_by_role("button", name="Spelling Bee").first.click()
                    page.locator("h1", has_text="Spelling Bee Arena").wait_for(timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] SpellingHubView expected 1 h1, got {page.locator('h1').count()}")

                    page.get_by_role("button", name="Study List (460)").click()
                    page.locator("h1", has_text="Spelling Bee Study List").wait_for(timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] SpellingStudyList expected 1 h1, got {page.locator('h1').count()}")
                    # Phase 14A: Verify Taiwan Traditional Chinese meaning, flagging & Quick Triage flashcard mode
                    page.wait_for_selector("[data-testid='study-list-zh-0']", timeout=5000)
                    page.locator("[data-testid='study-flag-review-0']").click()
                    page.locator("[data-testid='study-start-focus-review']").wait_for(timeout=5000)
                    page.locator("[data-testid='study-quick-triage-btn']").click()
                    page.wait_for_selector("[data-testid='study-quick-triage-panel']", timeout=5000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] Quick Triage expected 1 h1, got {page.locator('h1').count()}")
                    page.locator("[data-testid='study-quick-triage-btn']").click()
                    page.locator("[data-testid='study-toggle-filters']").click()
                    page.get_by_role("button", name="🦉 Greek").click()
                    page.wait_for_selector("[data-testid='study-origin-guide']", timeout=5000)
                    page.get_by_label("Search spelling words, definitions, or sets").fill("pneumonia")
                    page.wait_for_selector("text=Showing 1 word", timeout=5000)
                    page.get_by_role("button", name="Back to Spelling Bee").click()
                    page.locator("h1", has_text="Spelling Bee Arena").wait_for(timeout=10000)

                    # Phase 14B: Verify 4-color Bee Mastery Grid, Weak-Set Filter, and Diagnostic / Full-Level Sweep flow
                    page.wait_for_selector("[data-testid='hub-bee-mastery-grid']", timeout=5000)
                    page.locator("[data-testid='hub-filter-weak-sets']").click()
                    page.locator("[data-testid='hub-filter-weak-sets']").click()
                    page.locator("[data-testid='hub-open-diagnostic']").click()
                    page.locator("h1", has_text="Spelling Bee Level Test").wait_for(timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] SpellingDiagnostic setup expected 1 h1, got {page.locator('h1').count()}")
                    page.locator("[data-testid='diagnostic-size-10']").click()
                    page.locator("[data-testid='diagnostic-voice-zh-prompt']").click()
                    page.locator("[data-testid='diagnostic-start-btn']").click()
                    page.wait_for_selector("[data-testid='spelling-diagnostic-testing']", timeout=5000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] SpellingDiagnostic testing expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="Exit").click()
                    page.locator("h1", has_text="Spelling Bee Arena").wait_for(timeout=10000)

                    page.get_by_role("button", name="🐝🐝🐝 Three Bee").first.click()
                    page.wait_for_selector("text=Greek Silent P & PN", timeout=10000)
                    page.get_by_role("button", name="🐝 One Bee").first.click()
                    page.locator("main button", has_text="Silent Letters I").first.click()
                    # Uncompleted set opens directly into 5-word Study Warm-Up first
                    page.wait_for_selector("[data-testid='spelling-study-warmup']", timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] SpellingBee Study Warm-Up expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="Cover & Peek").click()
                    page.wait_for_selector("[data-testid='study-word-masked-0']", timeout=5000)
                    page.get_by_role("button", name="Stage Bee").first.click()
                    page.wait_for_selector("svg[role='img']", timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] SpellingBee Stage expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="Origin").click()
                    page.wait_for_selector("[data-testid='origin-cheatsheet-card']", timeout=5000)
                    page.get_by_role("button", name="Exit").first.click()
                    page.locator("h1", has_text="Spelling Bee Arena").wait_for(timeout=10000)

                    page.get_by_role("button", name="90s Spell-Off").first.click()
                    page.locator("h1", has_text="90-Second Spell-Off").wait_for(timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] SpellOff lobby expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="Exit").first.click()
                    page.locator("h1", has_text="Spelling Bee Arena").wait_for(timeout=10000)

                    page.get_by_role("button", name="Import Weekly List").first.click()
                    page.get_by_role("button", name="填入範例清單").click()
                    page.wait_for_selector("[data-testid='custom-spelling-preview']", timeout=5000)
                    page.get_by_role("button", name="取消").click()

                    page.get_by_role("button", name="Back to Home").click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)

                    # Phase 11C Chinese 小二 (G2) & 小五 (G5) word sets + Phase 10C Story Tap-to-Read Highlight + Chinese Listening
                    page.locator("[data-testid='toggle-explore-library-btn']").click()
                    page.get_by_role("button", name="中文").first.click()
                    page.locator("main button", has_text="小五").first.click()
                    page.wait_for_selector("text=自然科學探究", timeout=10000)
                    page.locator("main button", has_text="小二").first.click()
                    page.wait_for_selector("text=溫暖的家", timeout=10000)
                    # Wave B1 E2E: open Chinese word set Spotlight and exercise real Mi-zi-ge handwriting canvas pointer drawing
                    page.locator("main button", has_text="溫暖的家").first.click()
                    page.wait_for_selector("[data-testid='spotlight-handwriting-btn']", timeout=10000)
                    page.locator("[data-testid='spotlight-handwriting-btn']").click()
                    page.wait_for_selector("[data-testid='chinese-handwriting-modal']", timeout=5000)
                    draw_canvas_stroke(page, "[data-testid='handwriting-canvas']")
                    page.keyboard.press("Escape")
                    page.locator("[data-testid='chinese-handwriting-modal']").wait_for(state="detached", timeout=5000)
                    page.get_by_role("button", name="離開").or_(page.get_by_role("button", name="Exit")).first.click()
                    page.locator("h1").first.wait_for(timeout=10000)
                    # Wave E1 E2E: Look-Alike Hanzi side-by-side dual Mi-zi-ge handwriting comparison
                    page.locator("[data-testid='toggle-explore-library-btn']").click()
                    page.get_by_role("button", name="形近字館").first.click()
                    page.locator("main button", has_text="晴・睛・請・清").first.click()
                    page.wait_for_selector("[data-testid='lookalike-compare-handwriting-btn']", timeout=10000)
                    page.locator("[data-testid='lookalike-compare-handwriting-btn']").click()
                    page.wait_for_selector("[data-testid='handwriting-compare-canvas']", timeout=5000)
                    draw_canvas_stroke(page, "[data-testid='handwriting-canvas']")
                    draw_canvas_stroke(page, "[data-testid='handwriting-compare-canvas']")
                    page.keyboard.press("Escape")
                    page.locator("[data-testid='chinese-handwriting-modal']").wait_for(state="detached", timeout=5000)
                    page.get_by_role("button", name="返回首頁").first.click()
                    page.locator("h1").first.wait_for(timeout=10000)

                    # Wave E3 E2E: Typo & Punctuation Clinic, Chinese Rhetoric Lab, and 3-Step Short Essay Workshop
                    page.locator("[data-testid='toggle-explore-library-btn']").click()
                    page.locator("main button", has_text="小四").first.click()
                    page.locator("[data-testid='zh-tab-typo-punct']").click()
                    page.locator("[data-testid='zh-grid-typo-punct'] button").first.click()
                    page.wait_for_selector("[data-testid='typo-punctuation-view']", timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] ChineseTypoPunctuationView expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="離開").first.click()
                    page.locator("h1").first.wait_for(timeout=10000)

                    page.locator("[data-testid='toggle-explore-library-btn']").click()
                    page.locator("[data-testid='zh-tab-rhetoric']").click()
                    page.locator("[data-testid='zh-grid-rhetoric'] button").first.click()
                    page.wait_for_selector("[data-testid='chinese-rhetoric-view']", timeout=10000)
                    page.locator("[data-testid='rhetoric-start-quiz-btn']").click()
                    page.wait_for_selector("[data-testid='rh-choice-0']", timeout=5000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] ChineseRhetoricView expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="離開").first.click()
                    page.locator("h1").first.wait_for(timeout=10000)

                    page.locator("[data-testid='toggle-explore-library-btn']").click()
                    page.locator("[data-testid='zh-tab-short-essay']").click()
                    page.locator("[data-testid='zh-grid-short-essay'] button").first.click()
                    page.wait_for_selector("[data-testid='short-essay-view']", timeout=10000)
                    for step_i in range(3):
                        page.locator(f"[data-testid='essay-chip-{step_i}-0']").click()
                        page.locator(f"[data-testid='essay-step-input-{step_i}']").fill("這是一段我親手完成的台灣國語三段式短文內容，用來驗證作品集閉環。")
                    page.locator("[data-testid='essay-submit-btn']").click()
                    page.wait_for_selector("[data-testid='short-essay-summary']", timeout=5000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] ChineseShortEssayView summary expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="回首頁").or_(page.get_by_role("button", name="離開")).first.click()
                    page.locator("h1").first.wait_for(timeout=10000)

                    page.locator("[data-testid='toggle-explore-library-btn']").click()
                    page.locator("main button", has_text="小二").first.click()
                    page.get_by_role("button", name="短篇閱讀").first.click()
                    page.wait_for_selector("text=30%", timeout=5000)
                    page.locator("main button", has_text="短文 1：").first.click()
                    page.wait_for_selector("[data-testid='zh-sentence-btn-0']", timeout=10000)
                    page.locator("[data-testid='zh-sentence-btn-0']").click()
                    if page.locator("[data-testid='zh-sentence-btn-0']").get_attribute("aria-pressed") != "true":
                        errors.append("[ipad] Chinese Reading tap-to-read did not highlight sentence 0")
                    page.get_by_role("button", name="離開").or_(page.get_by_role("button", name="Exit")).first.click()
                    page.locator("h1").first.wait_for(timeout=10000)
                    page.locator("[data-testid='toggle-explore-library-btn']").click()
                    page.get_by_role("button", name="聽音辨字").click()
                    page.wait_for_selector("text=聽音辨字特訓", timeout=10000)
                    page.get_by_role("button", name="離開").or_(page.get_by_role("button", name="Exit")).first.click()
                    page.locator("h1").first.wait_for(timeout=10000)

                    # Phase 12A + 12B Explore Lab (自然科學實驗室 + 台灣社會探索館: grade switch, SVG render, Zhuyin toggle, read-aloud, single h1)
                    page.get_by_role("button", name="自然與社會").first.click()
                    page.locator("h1", has_text="自然＆台灣社會探索館").wait_for(timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] ExploreLab lobby expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="自然科學實驗室 (25)").wait_for(timeout=5000)
                    # Wave E4: Interactive Science Mini-Labs Sandbox
                    page.locator("[data-testid='explore-interactive-sandbox-toggle']").click()
                    page.wait_for_selector("[data-science-lab-panel='acid-base']", timeout=10000)
                    page.locator("[data-lab-action='drop-litmus']").click()
                    page.locator("[data-testid='sandbox-science-tab-circuits']").click()
                    page.wait_for_selector("[data-science-lab-panel='circuits']", timeout=5000)
                    page.locator("[data-lab-circuit-mode='parallel']").click()
                    page.locator("[data-testid='explore-interactive-sandbox-toggle']").click()
                    page.locator("[data-testid='explore-interactive-sandbox']").wait_for(state="detached", timeout=5000)

                    page.get_by_role("button", name="小四 G4").click()
                    page.get_by_role("button", name="注音：開").click()
                    page.get_by_role("button", name="注音：關").wait_for(timeout=5000)
                    page.get_by_role("button", name="注音：關").click()
                    page.get_by_role("button", name="注音：開").wait_for(timeout=5000)
                    page.locator("main button", has_text="Sound, Vibration, Volume & Pitch").first.click()
                    page.wait_for_selector("svg[role='img']", timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] ExploreLab science runner expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="朗讀圖卡").click()
                    page.get_by_role("button", name="探索館大廳").click()
                    page.get_by_role("button", name="台灣社會探索館 (24)").click()
                    # Wave E4: Interactive Taiwan Map & History Timeline Sandbox
                    page.locator("[data-testid='explore-interactive-sandbox-toggle']").click()
                    page.wait_for_selector("[data-taiwan-map-root='true']", timeout=10000)
                    page.locator("[data-taiwan-region='south']").click()
                    page.locator("[data-taiwan-landmark='yushan']").click()
                    page.locator("[data-testid='sandbox-social-tab-timeline']").click()
                    page.wait_for_selector("[data-timeline-root='true']", timeout=5000)
                    page.locator("[data-timeline-card='prehistoric']").click()
                    page.locator("[data-testid='explore-interactive-sandbox-toggle']").click()
                    page.locator("[data-testid='explore-interactive-sandbox']").wait_for(state="detached", timeout=5000)

                    page.get_by_role("button", name="小六 G6").click()
                    page.locator("main button", has_text="Constitution, Five Powers & Children Rights").first.click()
                    page.wait_for_selector("svg[role='img']", timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] ExploreLab social runner expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="探索館大廳").click()
                    page.get_by_role("button", name="返回首頁").click()
                    page.locator("h1").first.wait_for(timeout=10000)

                    # Weekly Gatekeeper Exam & Pre-Exam Review E2E (Home card -> Lobby -> Student-Only Print -> Review -> Official Timed Exam -> Summary)
                    page.wait_for_selector("[data-testid='home-weekly-exam-card']", timeout=5000)
                    page.locator("[data-testid='home-open-weekly-exam-btn']").click()
                    page.wait_for_selector("[data-testid='weekly-exam-lobby']", timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] WeeklyExamView lobby expected 1 h1, got {page.locator('h1').count()}")
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad] Horizontal overflow detected on WeeklyExamView lobby")

                    # Lobby print preview must strictly lock to student-only (zero answer-key spoiler!)
                    page.locator("[data-testid='lobby-open-print-btn']").click()
                    page.wait_for_selector("[data-testid='printable-student-sheet']", timeout=5000)
                    if page.locator("[data-testid='printable-answer-key']").count() != 0:
                        errors.append("[ipad] Lobby PrintableExamModal leaked printable-answer-key!")
                    page.keyboard.press("Escape")
                    page.locator("[data-testid='printable-student-sheet']").wait_for(state="detached", timeout=5000)

                    # Pre-Exam Review runner
                    page.locator("[data-testid='start-pre-exam-review-btn']").click()
                    page.wait_for_selector("[data-testid='weekly-exam-review-runner']", timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] WeeklyExamView review expected 1 h1, got {page.locator('h1').count()}")
                    rev_choice = page.locator("[data-testid='review-choice-0']")
                    if rev_choice.count() > 0 and rev_choice.first.is_visible():
                        rev_choice.first.click()
                        page.wait_for_selector("[data-testid='review-next-btn']", timeout=5000)
                    page.get_by_role("button", name="回到大廳").click()
                    page.wait_for_selector("[data-testid='weekly-exam-lobby']", timeout=5000)

                    # Official Timed Exam runner -> submit -> summary -> post-exam answer key print -> return home
                    page.locator("[data-testid='start-official-exam-btn']").click()
                    page.wait_for_selector("[data-testid='weekly-exam-official-runner']", timeout=10000)
                    page.wait_for_selector("[data-testid='exam-countdown-timer']", timeout=5000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] WeeklyExamView official runner expected 1 h1, got {page.locator('h1').count()}")
                    page.locator("[data-testid='exam-submit-trigger-btn']").click()
                    page.wait_for_selector("[data-testid='confirm-submit-exam-btn']", timeout=5000)
                    page.locator("[data-testid='confirm-submit-exam-btn']").click()
                    page.wait_for_selector("[data-testid='weekly-exam-official-summary']", timeout=10000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad] WeeklyExamView official summary expected 1 h1, got {page.locator('h1').count()}")
                    page.get_by_role("button", name="列印本次考卷與解答").click()
                    page.wait_for_selector("[data-testid='printable-answer-key']", timeout=5000)
                    page.keyboard.press("Escape")
                    page.locator("[data-testid='printable-answer-key']").wait_for(state="detached", timeout=5000)
                    page.get_by_role("button", name="Quests").first.click()
                    page.wait_for_selector("[data-testid='home-weekly-exam-card']", timeout=10000)

                    # Wave C1/D Persistence & Reload E2E: toggle EN -> 中文 immersion, reload page, verify persistence, then toggle back to EN
                    lang_btn = page.locator("[data-testid='child-lang-toggle']")
                    lang_btn.wait_for(timeout=5000)
                    lang_btn.click()
                    page.wait_for_function(
                        "() => { const raw = localStorage.getItem('questvault.player.v1'); return Boolean(raw && raw.includes('\"zh-TW\"')); }",
                        timeout=5000,
                    )
                    page.reload(wait_until="load")
                    page.wait_for_selector("[data-testid='child-lang-toggle']", timeout=10000)
                    persisted_lang = page.evaluate(
                        "() => JSON.parse(localStorage.getItem('questvault.player.v1') || '{}').childUiLanguage"
                    )
                    if persisted_lang != "zh-TW":
                        errors.append(f"[ipad] childUiLanguage did not persist across reload (got {persisted_lang})")

                    # Wave E2 E2E: verify full zh-TW immersion across Home, Market, Vault, Critter Room, and Math 3-Stage Coach
                    page.wait_for_selector("text=7 天尋寶地圖", timeout=8000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad-e2-zh] Horizontal overflow detected on HomeView")
                    assert_header_geometry(page, "ipad-e2-zh", errors)

                    # Market in zh-TW
                    page.locator("header nav button").nth(1).click()
                    page.wait_for_selector("text=盲盒市集", timeout=10000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad-e2-zh] Horizontal overflow detected on MarketView")

                    # Vault + Critter Room in zh-TW
                    page.locator("header nav button").nth(2).click()
                    page.wait_for_selector("text=收藏圖鑑 Vault", timeout=10000)
                    page.wait_for_selector("[data-testid='vault-owned-only-toggle']", timeout=5000)
                    if "只看已擁有" not in page.locator("[data-testid='vault-owned-only-toggle']").inner_text():
                        errors.append("[ipad-e2-zh] VaultView Owned Only button not translated in zh-TW")
                    page.get_by_role("button", name="盲盒小屋").click()
                    page.wait_for_selector("text=我的盲盒小屋", timeout=10000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad-e2-zh] Horizontal overflow detected on CritterRoomPanel")

                    # MathRunView 3-Stage Coach + Auto-Open Scratchpad + Auto-Open Taiwan 108 Glossary in zh-TW
                    page.locator("header nav button").nth(0).click()
                    page.wait_for_selector("[data-testid='toggle-explore-library-btn']", timeout=10000)
                    page.get_by_role("button", name="Math").first.click()
                    lib_toggle = page.locator("[data-testid='toggle-explore-library-btn']")
                    if lib_toggle.get_attribute("aria-expanded") != "true":
                        lib_toggle.click()
                    page.locator("[data-testid='math-quests-grid'] button").first.wait_for(timeout=10000)
                    page.locator("[data-testid='math-quests-grid'] button").first.click()
                    page.wait_for_selector("[data-testid='math-zh-bridge-banner']", timeout=10000)
                    # Advance through Visual Concept cards into Sprint (waiting on DOM state, zero fixed sleep races)
                    for step_idx in range(8):
                        if page.locator("[data-testid='math-coach-hint-btn']").count() > 0:
                            break
                        next_concept = page.locator("main button", has_text="看懂了").or_(
                            page.locator("main button", has_text="開始快答衝刺")
                        )
                        next_concept.first.wait_for(timeout=5000)
                        prev_badge = page.locator("main span", has_text="圖像秘訣").first.inner_text()
                        next_concept.first.click()
                        page.wait_for_function(
                            """(prevText) => {
                                if (document.querySelector("[data-testid='math-coach-hint-btn']")) return true;
                                const spans = Array.from(document.querySelectorAll('main span'));
                                const badge = spans.find((s) => (s.textContent || '').includes('圖像秘訣'));
                                return Boolean(badge && badge.textContent !== prevText);
                            }""",
                            arg=prev_badge,
                            timeout=5000,
                        )
                    page.wait_for_selector("[data-testid='math-coach-hint-btn']", timeout=10000)
                    page.locator("[data-testid='math-coach-hint-btn']").click()
                    page.wait_for_selector("[data-testid='math-coach-clue-1']", timeout=5000)
                    page.locator("[data-testid='math-coach-step2-btn']").click()
                    page.wait_for_selector("[data-testid='math-coach-clue-2']", timeout=5000)
                    page.wait_for_selector("[data-testid='math-scratchpad-panel']", timeout=5000)
                    page.get_by_role("button", name="離開").first.click()
                    page.wait_for_selector("[data-testid='toggle-explore-library-btn']", timeout=10000)

                    # Toggle back to EN-bilingual cleanly
                    page.locator("[data-testid='child-lang-toggle']").click()
                    page.wait_for_function(
                        "() => JSON.parse(localStorage.getItem('questvault.player.v1') || '{}').childUiLanguage === 'en-bilingual'",
                        timeout=5000,
                    )

                    # Offline PWA Service Worker Reload check (once SW controls page, go offline and reload cleanly)
                    sw_ready = page.evaluate("""async () => {
                        if (!('serviceWorker' in navigator)) return false;
                        try {
                            await navigator.serviceWorker.ready;
                            return Boolean(navigator.serviceWorker.controller);
                        } catch { return false; }
                    }""")
                    if sw_ready:
                        ctx.set_offline(True)
                        page.reload(wait_until="load")
                        page.wait_for_selector("text=QuestVault", timeout=10000)
                        ctx.set_offline(False)

                elif label == "mobile":
                    # Wave 4 E2E: Real mobile (390x844) bottom-nav tap verification & zero horizontal overflow
                    page.locator("nav button", has_text="Packs").last.click()
                    page.wait_for_selector("text=Pack Market", timeout=10000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[mobile] Horizontal overflow detected on MarketView")
                    page.locator("nav button", has_text="Vault").last.click()
                    page.wait_for_selector("input[aria-label='Search Vault collectibles']", timeout=10000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[mobile] Horizontal overflow detected on VaultView")
                    # Mobile 390px Critter Room 5.0: Daily Buddy Wish badge anti-squeeze + Boutique Workshop 12-card non-overflow
                    page.get_by_role("button", name="Critter Room").click()
                    page.wait_for_selector("[data-testid='room-daily-critter-quest']", timeout=10000)
                    wish_geom = page.evaluate("""() => {
                        const card = document.querySelector("[data-testid='room-daily-critter-quest']");
                        if (!card) return { ok: false, msg: 'missing daily critter quest card' };
                        const badge = Array.from(card.querySelectorAll('span')).find((el) =>
                            (el.textContent || '').includes('Daily Buddy Wish') || (el.textContent || '').includes('今日小屋委託')
                        );
                        if (!badge) return { ok: false, msg: 'missing Daily Buddy Wish badge' };
                        const r = badge.getBoundingClientRect();
                        if (r.height > 28) {
                            return { ok: false, msg: `Daily Buddy Wish badge wrapped vertically on 390px mobile (height=${r.height.toFixed(1)}px > 28px)` };
                        }
                        if (card.getBoundingClientRect().right > window.innerWidth + 1) {
                            return { ok: false, msg: 'Daily Buddy Wish card clips 390px viewport right edge' };
                        }
                        return { ok: true };
                    }""")
                    if not wish_geom.get("ok"):
                        errors.append(f"[mobile] {wish_geom.get('msg')}")
                    page.locator("[data-testid='room-decor-tab-boutique']").click()
                    page.wait_for_selector("[data-testid='room-boutique-shop-grid']", timeout=5000)
                    if page.locator("[data-testid^='boutique-card-']").count() != 12:
                        errors.append("[mobile] Expected 12 Boutique decor cards on 390px mobile")
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[mobile] Horizontal overflow detected on Critter Room 5.0 Boutique Workshop")
                    page.locator("nav button", has_text="Quests").last.click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)
                    page.locator("[data-testid='home-open-weekly-exam-btn']").click()
                    page.wait_for_selector("[data-testid='weekly-exam-lobby']", timeout=10000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[mobile] Horizontal overflow detected on WeeklyExamView lobby")
                    page.get_by_role("button", name="返回首頁").click()
                    page.locator("h1", has_text="Hi, Player!").wait_for(timeout=10000)

                if page_errs:
                    errors.append(f"[{label}] page/console errors: {page_errs}")
                ctx.close()

            # Lived-In / Stressed Player State Geometric Layout Pass (4-digit tokens + claimable Vault badge + long name + EN/zh-TW + open dropdown)
            for label, vp in viewports:
                ctx = browser.new_context(viewport=vp)
                page = ctx.new_page()
                stress_errs: list[str] = []
                page.on("pageerror", lambda e: stress_errs.append(str(e)))
                page.on("console", lambda m: stress_errs.append(m.text) if m.type == "error" else None)

                page.goto(base_url, wait_until="load")
                page.wait_for_selector("text=QuestVault", timeout=10000)
                # Persist valid baseline state then stress realistic lived-in counters & achievement badges
                page.locator("[data-testid='child-lang-toggle']").click()
                page.locator("[data-testid='child-lang-toggle']").click()
                page.evaluate("""() => {
                    const raw = localStorage.getItem('questvault.player.v1');
                    if (!raw) return;
                    const st = JSON.parse(raw);
                    st.displayName = 'Alexandria';
                    st.tokens = 2580;
                    st.totalTokensEarned = 5000;
                    st.streakDays = 7;
                    st.activeTier = 4;
                    st.subjectTiers = { english: 4, math: 4, chinese: 4 };
                    st.completedQuestSetIds = ['en-verbs-1', 'en-verbs-2', 'en-verbs-3', 'en-verbs-4', 'en-verbs-5'];
                    st.writingLog = [
                        {
                            id: 'we-e2e-1',
                            subjectId: 'english',
                            questSetId: 'en-verbs-1',
                            questSetTitle: 'Fast Action Verbs',
                            targetWords: ['dazzling'],
                            sentence: 'The dazzling stars glowed over Taiwan.',
                            createdAt: new Date().toISOString(),
                            inputMode: 'blocks',
                            voiceMemoId: 'memo-e2e-1',
                        },
                    ];
                    st.handwritingLog = [
                        {
                            id: 'hw-e2e-1',
                            char: '晴',
                            compareChar: '睛',
                            word: '晴天',
                            wordZhuyin: 'ㄑㄧㄥˊ ㄊㄧㄢ',
                            source: 'look-alike',
                            strokeCount: 12,
                            createdAt: new Date().toISOString(),
                        },
                    ];
                    const nowDt = new Date();
                    const toKey = (d) =>
                        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    const examDt = new Date(nowDt.getFullYear(), nowDt.getMonth(), nowDt.getDate() + 18);
                    const startDt = new Date(nowDt.getFullYear(), nowDt.getMonth(), nowDt.getDate() - 7);
                    st.spellingExamPlan = {
                        title: 'Grade 4 School Spelling Bee',
                        examDate: toKey(examDt),
                        planStartDate: toKey(startDt),
                        scopeMode: 'one-two-bee',
                        taperBufferDays: 5,
                        studyDaysPerWeek: 5,
                        dailyWordCap: 15,
                        autoScheduleInMissions: true,
                        pronouncerVoicePref: { mode: 'shuffle', accentFilter: 'all' },
                    };
                    st.spellingWordFlags = { camouflage: 'need-review', labyrinth: 'self-known' };
                    st.spellingVerifiedWords = {
                        camouflage: {
                            attempts: 3,
                            verified: false,
                            consecutiveCorrect: 0,
                            lastTestedAt: new Date().toISOString(),
                            missedCount: 2,
                            lastMissedAt: new Date().toISOString(),
                            srsLevel: 0,
                        },
                    };
                    localStorage.setItem('questvault.player.v1', JSON.stringify(st));
                }""")
                page.reload(wait_until="load")
                page.wait_for_selector("text=QuestVault", timeout=10000)
                page.wait_for_selector("[data-testid='home-spelling-exam-banner']", timeout=10000)

                if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                    errors.append(f"[{label}-stress-en] Horizontal overflow detected")
                assert_header_geometry(page, f"{label}-stress-en", errors)
                assert_container_no_overlap(
                    page,
                    "document.querySelector('[data-testid=\"home-spelling-exam-banner\"]')",
                    f"{label}-stress-spelling-banner-en",
                    errors,
                )

                if vp["width"] >= 1024:
                    # Confirm claimable achievement red badge actually rendered on Vault nav button
                    badge_count = page.locator("header nav span.bg-\\[\\#E11D48\\]").count()
                    if badge_count < 1:
                        errors.append(f"[{label}-stress-en] Expected claimable achievement badge on Vault nav in stress fixture")

                assert_open_subject_menu_clearance(page, f"{label}-stress-en", errors)

                # Toggle zh-TW immersion mode under stressed player state
                page.locator("[data-testid='child-lang-toggle']").click()
                page.wait_for_timeout(120)
                if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                    errors.append(f"[{label}-stress-zh] Horizontal overflow detected")
                assert_header_geometry(page, f"{label}-stress-zh", errors)
                assert_container_no_overlap(
                    page,
                    "document.querySelector('[data-testid=\"home-spelling-exam-banner\"]')",
                    f"{label}-stress-spelling-banner-zh",
                    errors,
                )
                assert_open_subject_menu_clearance(page, f"{label}-stress-zh", errors)

                if label == "ipad":
                    # Spelling Bee Exam Countdown, Multi-Voice Computer Pronouncer, Mock Bee Stage & Printable Prep Sheet E2E
                    page.locator("[data-testid='home-spelling-open-pronouncer']").click()
                    page.wait_for_selector("[data-testid='spelling-pronouncer-setup']", timeout=10000)
                    page.wait_for_selector("[data-testid='pronouncer-voice-bar']", timeout=5000)
                    if page.locator("h1").count() != 1:
                        errors.append(f"[ipad-spelling-pronouncer] Setup expected 1 h1, got {page.locator('h1').count()}")
                    page.locator("[data-testid='pronouncer-start-btn']").click()
                    page.wait_for_selector("[data-testid='spelling-pronouncer-drilling']", timeout=10000)
                    page.wait_for_selector("[data-testid='pronouncer-visible-word']", timeout=5000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad-spelling-pronouncer] Horizontal overflow in drilling view")
                    page.get_by_role("button", name="離開").first.click()
                    page.wait_for_selector("[data-testid='home-spelling-exam-banner']", timeout=10000)

                    # Open Spelling Hub -> verify Countdown Card, Printable Prep Sheet & Mock Bee Stage
                    page.locator("main button", has_text="Spelling Bee").first.click()
                    page.wait_for_selector("[data-testid='hub-exam-countdown-card']", timeout=10000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad-spelling-hub] Horizontal overflow with active exam countdown card")
                    page.locator("[data-testid='hub-open-print-prep']").click()
                    page.wait_for_selector("[data-testid='printable-spelling-prep-modal']", timeout=5000)
                    page.keyboard.press("Escape")
                    page.locator("[data-testid='printable-spelling-prep-modal']").wait_for(state="detached", timeout=5000)
                    page.locator("[data-testid='hub-start-mock-bee']").click()
                    page.wait_for_selector("[data-testid='diagnostic-mode-mock-stage']", timeout=10000)
                    page.locator("[data-testid='diagnostic-start-btn']").click()
                    page.wait_for_selector("[data-testid='mock-stage-strict-badge']", timeout=10000)
                    page.wait_for_selector("[data-testid='diagnostic-keyboard-input']", timeout=5000)
                    if page.locator("[data-testid='diagnostic-answer-display']").count() != 0:
                        errors.append("[ipad-mock-stage] Mock Bee Stage must not render letter tile slots")
                    page.get_by_role("button", name="Exit").first.click()
                    page.wait_for_selector("[data-testid='hub-exam-countdown-card']", timeout=10000)
                    page.get_by_role("button", name="Back to Home").first.click()
                    page.wait_for_selector("[data-testid='home-spelling-exam-banner']", timeout=10000)

                    # Wave B1 + E1 Write-Read E2E: verify saved Story-Blocks + voiceMemoId and HandwritingGalleryCard render cleanly
                    page.locator("header nav button").last.click()
                    page.wait_for_selector("[data-testid='voice-memo-load-memo-e2e-1']", timeout=10000)
                    page.wait_for_selector("[data-testid='handwriting-gallery-section']", timeout=10000)
                    page.wait_for_selector("[data-testid='handwriting-gallery-item-hw-e2e-1']", timeout=5000)

                    # Family Cloud Sync E2E: #qv-pair= modal + immediate URL hash scrub + ?view=parent Today Digest + Cloud Sync Panel QR
                    pair_b64 = page.evaluate("""() => {
                        const json = JSON.stringify({
                            v: 1,
                            u: 'https://script.google.com/macros/s/e2e-family-demo/exec',
                            s: 'QvE2eDemoSecret_2026_1234567890AB',
                            r: 'parent-remote',
                            n: '媽媽手機'
                        });
                        const bytes = new TextEncoder().encode(json);
                        let bin = '';
                        bytes.forEach((b) => { bin += String.fromCharCode(b); });
                        return btoa(bin).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
                    }""")
                    page.evaluate(f"() => {{ window.location.hash = '#qv-pair={pair_b64}'; }}")
                    page.wait_for_selector("[data-testid='cloud-sync-pair-modal']", timeout=10000)
                    if page.evaluate("() => window.location.hash") != "":
                        errors.append("[ipad-cloud-sync] #qv-pair hash was not scrubbed from URL immediately")
                    page.keyboard.press("Escape")
                    page.locator("[data-testid='cloud-sync-pair-modal']").wait_for(state="detached", timeout=5000)

                    # Verify ?view=parent direct shortcut + ParentTodayDigestCard + ParentCloudSyncPanel (zero overflow, offline QR)
                    page.route(
                        "https://script.google.com/macros/s/e2e-family-demo/exec",
                        lambda route: route.fulfill(
                            status=200,
                            content_type="application/json",
                            body='{"ok":true,"unchanged":true,"rev":3,"updatedByDevice":"小孩電腦","sheetUrl":"https://docs.google.com/spreadsheets/d/e2e_demo"}',
                        ),
                    )
                    page.evaluate("""() => {
                        localStorage.setItem('questvault.cloudSync.v1', JSON.stringify({
                            version: 1,
                            enabled: true,
                            endpointUrl: 'https://script.google.com/macros/s/e2e-family-demo/exec',
                            secret: 'QvE2eDemoSecret_2026_1234567890AB',
                            deviceId: 'dev_e2e_parent',
                            deviceName: '媽媽手機',
                            deviceRole: 'parent-remote',
                            autoSync: true,
                            startInParentView: true,
                            lastSyncedRev: 3,
                            lastSyncedAt: new Date().toISOString(),
                            lastRemoteDeviceName: '小孩電腦',
                            hasLocalChanges: false,
                            localVaultTouched: false,
                            pendingTokenDelta: 0,
                            pendingStarDustDelta: 0
                        }));
                    }""")
                    page.goto(f"{base_url}?view=parent", wait_until="load")
                    page.wait_for_selector("[data-testid='parent-today-digest-card']", timeout=10000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad-cloud-sync] Horizontal overflow detected on Parent Overview Today Digest")
                    page.locator("[data-testid='parent-tab-settings']").click()
                    page.wait_for_selector("[data-testid='parent-cloud-sync-panel']", timeout=10000)
                    page.locator("[data-testid='cloud-toggle-pair-qr-btn']").click()
                    page.wait_for_selector("[data-testid='cloud-pair-qr-box'] svg path", timeout=5000)
                    if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                        errors.append("[ipad-cloud-sync] Horizontal overflow detected on Parent Cloud Sync Settings")
                    page.unroute("https://script.google.com/macros/s/e2e-family-demo/exec")
                    page.evaluate("() => localStorage.removeItem('questvault.cloudSync.v1')")

                if stress_errs:
                    errors.append(f"[{label}-stress] page/console errors: {stress_errs}")
                ctx.close()

            # Optional strict offline <iframe sandbox="allow-scripts"> check
            if args.single:
                with open(args.single, "r", encoding="utf-8") as f:
                    single_html = f.read()

                ctx = browser.new_context(viewport={"width": 1024, "height": 768})
                page = ctx.new_page()
                sandbox_page_errs: list[str] = []
                page.on("pageerror", lambda e: sandbox_page_errs.append(str(e)))

                def block_external(route):
                    if route.request.url.startswith(("data:", "about:", "blob:")):
                        route.continue_()
                    else:
                        route.abort()

                page.route("**/*", block_external)
                page.set_content(
                    '<iframe id="qv" sandbox="allow-scripts" style="width:100%;height:100vh;border:0"></iframe>'
                )
                page.eval_on_selector("#qv", "(el, html) => { el.srcdoc = html; }", single_html)

                frame = page.frame_locator("#qv")
                frame.locator("h1", has_text="Hi, Player!").wait_for(timeout=15000)
                frame.get_by_role("button", name="Packs").first.click()
                frame.get_by_text("Pack Market").first.wait_for(timeout=10000)
                time.sleep(0.25)

                if sandbox_page_errs:
                    errors.append(f"[sandbox] pageerrors: {sandbox_page_errs}")
                ctx.close()

            browser.close()
    finally:
        server.shutdown()

    if errors:
        print("E2E SMOKE FAILED:", errors)
        return 1

    print("E2E SMOKE PASSED: multi-viewport lazy routes + offline sandbox 0 pageerror!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
