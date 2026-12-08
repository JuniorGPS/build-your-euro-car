'use client';

import type { ComponentPropsWithoutRef, ElementType, PointerEvent } from 'react';

type GlassProps<T extends ElementType> = {
  as?: T;
  variant?: 'default' | 'strong' | 'tint';
} & ComponentPropsWithoutRef<T>;

/**
 * Liquid-glass surface. Tracks the pointer and feeds --mx/--my to the
 * `.glass::after` highlight so light appears to move across the panel.
 */
export default function Glass<T extends ElementType = 'div'>({
  as,
  variant = 'default',
  className = '',
  onPointerMove,
  onPointerLeave,
  ...rest
}: GlassProps<T>) {
  const Tag = (as ?? 'div') as ElementType;
  const variantClass =
    variant === 'strong' ? 'glass-strong' : variant === 'tint' ? 'glass-tint' : '';

  return (
    <Tag
      className={`glass ${variantClass} ${className}`}
      onPointerMove={(e: PointerEvent<HTMLElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
        e.currentTarget.style.setProperty('--glow', '1');
        onPointerMove?.(e);
      }}
      onPointerLeave={(e: PointerEvent<HTMLElement>) => {
        e.currentTarget.style.setProperty('--glow', '0');
        onPointerLeave?.(e);
      }}
      {...rest}
    />
  );
}
