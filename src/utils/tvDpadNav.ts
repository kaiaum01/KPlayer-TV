/**
 * Spatial 2D D-Pad / Arrow-Key Navigation Engine for 10-Foot TV Interfaces.
 * Moves focus predictably between buttons/links/focusable tiles using
 * ArrowUp, ArrowDown, ArrowLeft, and ArrowRight without trapping focus.
 */

export type DpadDirection = 'up' | 'down' | 'left' | 'right';

const FOCUSABLE_SELECTOR = [
  '[data-tv-focusable="true"]:not([disabled])',
  'button:not([disabled]):not([data-tv-skip="true"])',
  'a[href]:not([data-tv-skip="true"])',
  '[role="button"][tabindex="0"]:not([data-tv-skip="true"])',
].join(', ');

function isVisibleElement(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width >= 10 && rect.height >= 10;
}

export function getTvFocusableElements(root: ParentNode = document): HTMLElement[] {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  const seen = new Set<HTMLElement>();
  const out: HTMLElement[] = [];
  for (const el of nodes) {
    if (seen.has(el)) continue;
    seen.add(el);
    if (isVisibleElement(el)) out.push(el);
  }
  return out;
}

export function focusFirstTvElement(root: ParentNode = document): boolean {
  const preferred = root.querySelector<HTMLElement>('[data-tv-autofocus="true"]:not([disabled])');
  if (preferred && isVisibleElement(preferred)) {
    preferred.focus({ preventScroll: false });
    preferred.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    return true;
  }
  const list = getTvFocusableElements(root);
  if (list.length === 0) return false;
  list[0].focus({ preventScroll: false });
  return true;
}

export function moveSpatialFocus(direction: DpadDirection, root: ParentNode = document): boolean {
  const candidates = getTvFocusableElements(root);
  if (candidates.length === 0) return false;

  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (!active || !candidates.includes(active)) {
    return focusFirstTvElement(root);
  }

  const from = active.getBoundingClientRect();
  const fromCx = from.left + from.width / 2;
  const fromCy = from.top + from.height / 2;

  let bestEl: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === active) continue;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const dx = cx - fromCx;
    const dy = cy - fromCy;

    let primary = 0;
    let secondary = 0;
    let aligned = false;

    switch (direction) {
      case 'right':
        if (dx <= 6) continue;
        primary = dx;
        secondary = Math.abs(dy);
        aligned = Math.max(from.top, r.top) < Math.min(from.bottom, r.bottom);
        break;
      case 'left':
        if (dx >= -6) continue;
        primary = -dx;
        secondary = Math.abs(dy);
        aligned = Math.max(from.top, r.top) < Math.min(from.bottom, r.bottom);
        break;
      case 'down':
        if (dy <= 6) continue;
        primary = dy;
        secondary = Math.abs(dx);
        aligned = Math.max(from.left, r.left) < Math.min(from.right, r.right);
        break;
      case 'up':
        if (dy >= -6) continue;
        primary = -dy;
        secondary = Math.abs(dx);
        aligned = Math.max(from.left, r.left) < Math.min(from.right, r.right);
        break;
    }

    // Strongly favor elements aligned along the same row/column before drifting diagonally
    const penalty = aligned ? 0.65 : 2.35;
    const score = primary + secondary * penalty;
    if (score < bestScore) {
      bestScore = score;
      bestEl = el;
    }
  }

  if (!bestEl) return false;

  bestEl.focus({ preventScroll: false });
  bestEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  return true;
}
