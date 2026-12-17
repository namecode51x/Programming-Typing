'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — tooltip de explicación al pasar el cursor (o tocar) una sintaxis
// o una línea. Muestra la explicación de la regla + OTROS ejemplos nuevos,
// tokenizados con la paleta del tema activo. Portal a <body> para esquivar el
// overflow-hidden del editor; pointer-events-none para no robar el foco.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { tokenizeLine, type TokenKind } from '@/lib/highlight';
import type { LangId } from '@/lib/snippets';
import { withAlpha, type CodeTheme } from '@/lib/themes';
import { tf, type UiLocale } from '@/lib/i18n';
import type { TeachRule } from '@/lib/teach';
import { GraduationCap } from 'lucide-react';

export type TipInfo = {
  /** identidad estable del tip: evita re-renders al moverse dentro del mismo token */
  key: string;
  kind: 'rule' | 'line';
  rules: TeachRule[];
  lineNo: number; // 1-based
  rect: { top: number; left: number; bottom: number };
};

/** color del token según la paleta del tema (igual que en el editor) */
function tokenColor(kind: TokenKind, theme: CodeTheme): string {
  const c = theme.c;
  switch (kind) {
    case 'kw':
      return c.kw;
    case 'bi':
      return c.bi;
    case 'str':
      return c.str;
    case 'num':
      return c.num;
    case 'com':
      return c.com;
    case 'fn':
      return c.fn;
    case 'ty':
      return c.ty;
    case 'prop':
      return c.prop;
    case 'op':
      return c.op;
    case 'pn':
      return c.pn;
    default:
      return c.text;
  }
}

function ExampleBlock({ code, lang, theme }: { code: string; lang: LangId; theme: CodeTheme }) {
  const lines = useMemo(() => code.split('\n'), [code]);
  const bg = theme.dark ? theme.c.bg : 'rgba(255, 255, 255, 0.85)';
  const border = theme.dark ? theme.c.border : 'rgba(120, 113, 108, 0.28)';
  return (
    <pre
      className="no-scrollbar overflow-x-auto rounded-lg px-3 py-2 font-mono text-[11.5px] leading-6"
      style={{ background: bg, boxShadow: `inset 0 0 0 1px ${border}` }}
    >
      {lines.map((ln, i) => (
        <div key={i} className="whitespace-pre">
          {ln.length === 0
            ? ' '
            : tokenizeLine(lang, ln).map((tk, k) => (
                <span key={k} style={{ color: tokenColor(tk.kind, theme) }}>
                  {ln.slice(tk.start, tk.end)}
                </span>
              ))}
        </div>
      ))}
    </pre>
  );
}

type Props = {
  tip: TipInfo;
  lang: LangId;
  theme: CodeTheme;
  locale: UiLocale;
};

export function SyntaxTooltip({ tip, lang, theme, locale }: Props) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => tf(locale, key, vars),
    [locale]
  );

  // posiciona y voltea SI es necesario midiendo el DOM real (sin estado,
  // sin flashes: el layout effect corre antes del paint)
  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    outer.style.top = `${tip.rect.bottom + 10}px`;
    outer.style.transform = 'none';
    const h = inner.offsetHeight;
    const roomBelow = window.innerHeight - tip.rect.bottom;
    if (h + 12 > roomBelow && tip.rect.top > h + 12) {
      outer.style.top = `${tip.rect.top - 10}px`;
      outer.style.transform = 'translateY(-100%)';
    }
  }, [tip]);

  const width = Math.min(350, window.innerWidth - 20);
  const left = Math.min(Math.max(10, tip.rect.left - 12), window.innerWidth - width - 10);

  const examples: string[] = [];
  for (const r of tip.rules) {
    if (r.examples && r.examples.length > 0) {
      examples.push(...r.examples.slice(0, 2));
      break;
    }
  }

  const header =
    tip.kind === 'rule'
      ? t('hover.syntax')
      : `${t('hover.line')} · ${tip.lineNo}`;

  return createPortal(
    <div
      ref={outerRef}
      className="pointer-events-none fixed z-[80]"
      style={{
        left,
        top: tip.rect.bottom + 10,
        width,
      }}
    >
      <div
        ref={innerRef}
        role="tooltip"
        aria-hidden="true"
        className="ct-tip rounded-xl p-3 shadow-xl ring-1 ring-black/10 dark:ring-white/10"
        style={{
          background: theme.dark ? withAlpha(theme.c.bg, 0.985) : 'rgba(255, 255, 255, 0.97)',
          color: theme.dark ? theme.c.text : '#44403c',
          boxShadow: theme.dark
            ? `inset 0 0 0 1px ${theme.c.border}, 0 12px 32px rgba(0,0,0,0.45)`
            : '0 12px 32px rgba(28, 25, 23, 0.18)',
        }}
      >
      <div
        className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.22em]"
        style={{ color: theme.dark ? theme.c.dim : '#a8a29e' }}
      >
        <GraduationCap size={11} aria-hidden style={{ color: theme.c.pair }} />
        {header}
      </div>
      {tip.rules.map((r) => (
        <p
          key={r.id}
          className="mt-1.5 text-[12.5px] leading-relaxed"
          style={{ color: theme.dark ? theme.c.text : '#44403c' }}
        >
          {r.text[locale]}
        </p>
      ))}
      {examples.length > 0 && (
        <>
          <div
            className="mb-1 mt-2.5 text-[9px] uppercase tracking-[0.22em]"
            style={{ color: theme.dark ? theme.c.dim : '#a8a29e' }}
          >
            {t('hover.examples')}
          </div>
          <div className="flex flex-col gap-1.5">
            {examples.map((ex, i) => (
              <ExampleBlock key={i} code={ex} lang={lang} theme={theme} />
            ))}
          </div>
        </>
      )}
      </div>
    </div>,
    document.body
  );
}
