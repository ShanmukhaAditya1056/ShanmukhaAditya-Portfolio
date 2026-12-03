import { useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog.jsx';

/**
 * Shared project dialog (Architecture, Transfer Explorer, Traceability) on shadcn/ui Dialog:
 * centred from `sm`, bottom sheet on phones; Radix handles focus trap, Esc, focus return and scroll lock.
 */
export default function ProjectDialog({ open, onClose, eyebrow, title, description, size = 'md', closeLabel = 'Close dialog', toolbar, children }) {
  // These dialogs open from state (no Radix <DialogTrigger>), so remember the opener and refocus it on close.
  const opener = useRef(null);
  useEffect(() => {
    if (open) opener.current = document.activeElement;
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        size={size}
        closeLabel={closeLabel}
        onCloseAutoFocus={(e) => {
          if (opener.current instanceof HTMLElement && opener.current.isConnected) {
            e.preventDefault();
            opener.current.focus();
          }
        }}
      >
        <DialogHeader>
          {eyebrow && <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-linen/90">{eyebrow}</p>}
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
        </DialogHeader>
        {toolbar}
        <div className="overflow-y-auto px-4 py-5 sm:px-6">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
