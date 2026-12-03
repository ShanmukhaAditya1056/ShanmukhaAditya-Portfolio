import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Printing the site gives a drawing set (styles: src/print.css). Before the print is laid out this sets the
 * sheet size and jumps every scroll reveal that hasn't played yet to its end state, as if the visitor had
 * scrolled past it, so no sheet prints half-drawn. Scrubbed effects are left to print.css.
 */
export function finishRevealsOnPrint() {
  // A3 landscape, edge to edge: the classic drawing-sheet size, wide enough for the desktop layout (printers
  // scale it down to A4). Only while printing the site itself; the open résumé keeps its own A4 page.
  const sheet = document.createElement('style');
  sheet.textContent = '@page { size: A3 landscape; margin: 0; }';
  window.addEventListener('beforeprint', () => {
    if (!document.documentElement.classList.contains('rs-open')) document.head.append(sheet);
    ScrollTrigger.getAll().forEach((st) => {
      if (!st.vars.scrub) st.animation?.progress(1);
    });
  });
  window.addEventListener('afterprint', () => sheet.remove());
}
