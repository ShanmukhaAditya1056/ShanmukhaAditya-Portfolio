import { forwardRef } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn.js';

/**
 * shadcn/ui Dialog + Sheet (Radix). Radix provides the focus trap, Escape / outside-click close,
 * focus return to the trigger and the scroll lock. Enter/exit use CSS keyframes keyed on
 * data-state (index.css), which also honour prefers-reduced-motion.
 */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogPortal = DialogPrimitive.Portal;

export const DialogOverlay = forwardRef(function DialogOverlay({ className, ...props }, ref) {
  return <DialogPrimitive.Overlay ref={ref} className={cn('ui-overlay fixed inset-0 z-[80] bg-[#000091]/65 backdrop-blur-sm', className)} {...props} />;
});

const WIDTHS = { md: 'sm:max-w-3xl', lg: 'sm:max-w-4xl', xl: 'sm:max-w-5xl' };

/** Centred dialog from `sm`, bottom sheet on phones. */
export const DialogContent = forwardRef(function DialogContent({ className, size = 'md', closeLabel = 'Close dialog', children, ...props }, ref) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        data-lenis-prevent
        className={cn(
          'ui-dialog fixed inset-x-0 bottom-0 z-[81] flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-white/20 bg-[#000091]/95 text-ivory shadow-2xl outline-none backdrop-blur-xl',
          'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88vh] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl',
          WIDTHS[size] ?? WIDTHS.md,
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="absolute right-4 top-4 grid size-10 place-items-center rounded-full border border-white/20 bg-white/10 text-ivory transition hover:border-linen hover:bg-white/20 sm:right-5 sm:top-5"
        >
          <X className="size-5" aria-hidden="true" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});

export function DialogHeader({ className, ...props }) {
  return <div className={cn('border-b border-white/12 px-5 pb-4 pr-16 pt-5 sm:px-6', className)} {...props} />;
}

export const DialogTitle = forwardRef(function DialogTitle({ className, ...props }, ref) {
  return <DialogPrimitive.Title ref={ref} className={cn('mt-1 text-balance text-[20px] font-bold leading-tight sm:text-[22px]', className)} {...props} />;
});

export const DialogDescription = forwardRef(function DialogDescription({ className, ...props }, ref) {
  return <DialogPrimitive.Description ref={ref} className={cn('mt-1 text-[13.5px] text-ivory/75', className)} {...props} />;
});

/* ---------- Sheet: the same primitive sliding in from an edge ---------- */
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogTitle;
export const SheetDescription = DialogDescription;

const SIDES = {
  bottom: 'ui-sheet--bottom inset-x-0 bottom-0 max-h-[85dvh] rounded-t-2xl border-t',
  right: 'ui-sheet--right inset-y-0 right-0 h-full w-[min(88vw,380px)] border-l',
};

export const SheetContent = forwardRef(function SheetContent({ side = 'bottom', className, closeLabel = 'Close', children, ...props }, ref) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        data-lenis-prevent
        className={cn('ui-sheet fixed z-[81] flex flex-col overflow-y-auto border-white/20 bg-[#000091]/97 p-5 text-ivory shadow-2xl outline-none', SIDES[side], className)}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-full border border-white/20 bg-white/10 text-ivory transition hover:border-linen"
        >
          <X className="size-4" aria-hidden="true" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
