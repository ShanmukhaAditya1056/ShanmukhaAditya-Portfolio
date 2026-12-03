/** Opens the on-site résumé viewer (mounted lazily by App.jsx). */
export const OPEN_RESUME_EVENT = 'portfolio:open-resume';
export const openResume = () => window.dispatchEvent(new Event(OPEN_RESUME_EVENT));

/**
 * onClick for résumé links that keep the PDF as their href: a plain click opens the viewer, while
 * ctrl/cmd/shift/middle clicks (open in new tab, save link) still reach the PDF.
 */
export function onResumeLinkClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  openResume();
}
