'use client';

import type { ReactNode } from 'react';

type Props = {
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
  title?: string;
};

export function Chip({ active, disabled, onClick, children, title }: Props) {
  if (disabled) {
    return (
      <span
        title={title}
        aria-disabled="true"
        className="flex h-8 shrink-0 cursor-not-allowed items-center gap-1.5 rounded-lg px-2.5 font-mono text-xs text-stone-300 opacity-60 dark:text-zinc-600"
      >
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 font-mono text-xs transition-colors ${
        active
          ? 'bg-stone-900 text-stone-50 dark:bg-zinc-100 dark:text-zinc-900'
          : 'text-stone-500 hover:bg-stone-900/5 hover:text-stone-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100'
      }`}
    >
      {children}
    </button>
  );
}
