import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** shadcn/ui's class helper: conditional classes, later Tailwind utilities win. */
export const cn = (...inputs) => twMerge(clsx(inputs));
