import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hidden || el.closest('[hidden], [inert]')) return false;
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
}

export interface UseDialogA11yOptions {
  open: boolean;
  onClose: () => void;
  /** Allow Escape key to close the dialog (default: true). */
  canClose?: boolean;
  /** Temporarily pause Escape/Tab handling when a higher-priority nested dialog is open above this one. */
  suspended?: boolean;
  /** Optional element to focus immediately when the dialog opens. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Reusable accessible dialog hook:
 * - Captures the trigger element before opening and restores focus on close.
 * - Moves focus into the dialog container (or initialFocusRef) when opened.
 * - Traps Tab / Shift+Tab focus strictly within visible focusable nodes inside the modal
 *   (including when focus is on the dialog container itself via tabIndex=-1).
 * - Handles Escape key when `canClose` is true and not `suspended`.
 */
export function useDialogA11y<T extends HTMLElement = HTMLDivElement>({
  open,
  onClose,
  canClose = true,
  suspended = false,
  initialFocusRef,
}: UseDialogA11yOptions): React.RefObject<T | null> {
  const dialogRef = useRef<T | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const canCloseRef = useRef(canClose);
  canCloseRef.current = canClose;
  const suspendedRef = useRef(suspended);
  suspendedRef.current = suspended;

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const ensureContainerFocusable = (container: HTMLElement) => {
      if (!container.hasAttribute('tabindex')) {
        container.setAttribute('tabindex', '-1');
      }
    };

    const focusInitial = () => {
      const container = dialogRef.current;
      if (!container) return;
      const target = initialFocusRef?.current;
      if (target && container.contains(target) && !target.hidden && !target.closest('[hidden], [inert]')) {
        target.focus();
        return;
      }
      const focusables = getVisibleFocusables(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        ensureContainerFocusable(container);
        container.focus();
      }
    };

    const rafId =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(focusInitial)
        : null;
    if (rafId === null) {
      focusInitial();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (suspendedRef.current) return;

      if (e.key === 'Escape') {
        if (canCloseRef.current) {
          e.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (e.key !== 'Tab') return;
      const container = dialogRef.current;
      if (!container) return;

      const focusables = getVisibleFocusables(container);
      if (focusables.length === 0) {
        e.preventDefault();
        ensureContainerFocusable(container);
        container.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const activeIdx = active ? focusables.indexOf(active) : -1;

      if (e.shiftKey) {
        if (activeIdx <= 0) {
          e.preventDefault();
          last.focus();
        }
      } else if (activeIdx === -1 || activeIdx === focusables.length - 1) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      if (rafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) {
        try {
          previouslyFocused.focus();
        } catch {
          // Ignore focus errors in restricted/unmounted DOM
        }
      }
    };
  }, [open, initialFocusRef]);

  return dialogRef;
}
