/**
 * True when something the visitor reads or clicks sits under `rect` (viewport px): the mascot then steps aside.
 * Looks at a grid of points, so it costs a few hit tests rather than a walk of the page.
 */
const CONTROL = 'a[href], button, input, textarea, select, label, summary, [role="button"], [role="slider"]';

const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

function textUnder(el, rect) {
  for (const node of el.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if ([...range.getClientRects()].some((r) => overlaps(r, rect))) return true;
  }
  return false;
}

export function coversContent(rect, ignore) {
  for (const fx of [0.15, 0.5, 0.85]) {
    for (const fy of [0.1, 0.35, 0.65, 0.9]) {
      const stack = document.elementsFromPoint(rect.left + rect.width * fx, rect.top + rect.height * fy);
      const el = stack.find((node) => !node.closest(ignore));
      if (!el || el.closest('[aria-hidden="true"]')) continue;
      if (el.closest(CONTROL) || textUnder(el, rect)) return true;
    }
  }
  return false;
}
