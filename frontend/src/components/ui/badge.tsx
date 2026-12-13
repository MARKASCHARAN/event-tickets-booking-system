import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'border-primary/40 bg-primary/20 text-purple-200',
  secondary: 'border-white/10 bg-secondary text-zinc-200',
  outline: 'border-white/15 bg-black/40 text-zinc-300',
  destructive: 'border-red-500/35 bg-red-500/15 text-red-200',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}

