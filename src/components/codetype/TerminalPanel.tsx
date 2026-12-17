'use client';

import { useEffect, useRef } from 'react';
import { SquareTerminal } from 'lucide-react';
import type { RunResult, TerminalLine } from '@/lib/runtime';
import type { CodeTheme } from '@/lib/themes';

type TFn = (key: string, vars?: Record<string, string | number>) => string;

type Props = {
  run: RunResult | null;
  command: string; // p. ej. `python3 main.py`
  t: TFn;
  theme?: CodeTheme;
};

function LineView({ line }: { line: TerminalLine }) {
  const cls =
    line.kind === 'err'
      ? 'text-red-400/90'
      : line.kind === 'sys'
        ? 'text-emerald-400/70'
        : 'text-zinc-300';
  return (
    <div className={`font-mono text-[12px] leading-5 whitespace-pre-wrap ${cls}`}>
      {line.text || '\u00A0'}
    </div>
  );
}

/**
 * Terminal de salida: muestra el resultado de "ejecutar" el programa que el
 * usuario acaba de teclear. Solo aparece al terminar un test.
 */
export function TerminalPanel({ run, command, t, theme }: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [run]);

  if (!run) return null;
  const outCount = run.lines.filter((l) => l.kind === 'out').length;

  return (
    <section
      aria-label={t('term.title')}
      className="overflow-hidden rounded-2xl border shadow-[0_12px_32px_-16px_rgba(0,0,0,0.35)]"
      style={
        theme?.dark
          ? { background: theme.c.bg, borderColor: theme.c.border }
          : {
              background: 'rgba(10, 10, 11, 0.97)',
              borderColor: 'rgba(255,255,255,0.08)',
            }
      }
    >
      {/* barra superior */}
      <div className="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2 font-mono text-[11px]">
          <SquareTerminal size={12} className="shrink-0 text-emerald-400/80" aria-hidden />
          <span className="truncate text-zinc-500">$ {command}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em]">
          <span className="text-zinc-600">{t('term.title')}</span>
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              run.ok ? 'bg-emerald-400/90' : 'bg-red-400/90'
            }`}
            aria-hidden
          />
        </div>
      </div>

      {/* cuerpo */}
      <div
        ref={bodyRef}
        className="scroll-slim max-h-44 overflow-y-auto px-4 py-3"
      >
        {run.lines.length === 0 || outCount === 0 ? (
          <div className="font-mono text-[12px] italic text-zinc-600">
            {run.lines.length === 0 ? t('term.empty') : ''}
          </div>
        ) : null}
        {run.lines.map((l, i) => (
          <LineView key={i} line={l} />
        ))}
        <div className="mt-1 font-mono text-[11px] text-zinc-600">
          ↳ {t('term.exit', { code: run.exitCode })}
        </div>
      </div>
    </section>
  );
}
