import { forwardRef } from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '../../lib/cn.js';

/** shadcn/ui Tabs (Radix): roving focus with arrow keys, Home/End, proper tab/tabpanel wiring. */
export const Tabs = TabsPrimitive.Root;

export const TabsList = forwardRef(function TabsList({ className, ...props }, ref) {
  return <TabsPrimitive.List ref={ref} className={cn('flex flex-wrap gap-1.5', className)} {...props} />;
});

export const TabsTrigger = forwardRef(function TabsTrigger({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        'inline-flex shrink-0 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 text-[13px] font-semibold text-ivory/85 transition hover:border-white/45 hover:bg-white/10',
        'data-[state=active]:border-linen data-[state=active]:bg-linen data-[state=active]:text-ink-text',
        className
      )}
      {...props}
    />
  );
});

export const TabsContent = forwardRef(function TabsContent({ className, ...props }, ref) {
  return <TabsPrimitive.Content ref={ref} className={cn('outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4', className)} {...props} />;
});
