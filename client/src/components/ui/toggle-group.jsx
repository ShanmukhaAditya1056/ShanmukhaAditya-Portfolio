import { forwardRef } from 'react';
import * as ToggleGroupPrimitive from '@radix-ui/react-toggle-group';
import { cn } from '../../lib/cn.js';

/** shadcn/ui ToggleGroup (Radix): single-choice filter pills with arrow-key navigation. */
export const ToggleGroup = forwardRef(function ToggleGroup({ className, ...props }, ref) {
  return (
    <ToggleGroupPrimitive.Root
      ref={ref}
      className={cn('pillnav inline-flex flex-wrap items-center justify-center gap-1 rounded-full p-1', className)}
      {...props}
    />
  );
});

export const ToggleGroupItem = forwardRef(function ToggleGroupItem({ className, ...props }, ref) {
  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      className={cn(
        'inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-[13.5px] font-semibold text-ivory/80 transition-colors duration-300 hover:text-ivory',
        'data-[state=on]:bg-linen data-[state=on]:text-ink-text',
        className
      )}
      {...props}
    />
  );
});
