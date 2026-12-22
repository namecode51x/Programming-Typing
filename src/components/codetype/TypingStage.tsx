'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — área de escritura de MÁXIMO RENDIMIENTO.
//
// React pinta la "ventana" de líneas UNA vez por test (y al mover la ventana).
// Cada pulsación del motor llega por el bus y se aplica IMPERATIVAMENTE:
//   · 'tick' → re-estila SOLO los caracteres del rango sucio (clases CSS)
//   · caret absoluto movido con transform (compositor, cero reflow del texto)
//   · 'err'  → parpadeo rojo del caret + sacudida sutil del editor
// Teclear NO re-renderiza ningún componente React → ~0 reconciliación y
// ~0 presión de GC por pulsación. El hover/tap de explicaciones sigue igual.
// ─────────────────────────────────────────────────────────────────────────────

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHAR, findActiveLine, type CodeDoc, type LangId } from '@/lib/snippets';
import { tokenizeLine, type TokenKind } from '@/lib/highlight';
import { withAlpha, type CodeTheme } from '@/lib/themes';
import { explainLine, ruleAt } from '@/lib/teach';
import { useSettings } from '@/lib/store';
import { engineBus } from '@/lib/engine-bus';
import { SyntaxTooltip, type TipInfo } from './SyntaxTooltip';

/** vista mutable del motor: identidad estable por test, campos mutables */
export type StageCore = {
  doc: CodeDoc;
  /** estado por carácter — lo escribe el motor en cada pulsación */
  status: Uint8Array;
  /** posición del cursor — mutable */
  pos: number;
};

const CARET_H = 20;
/**
 * Centrado SOLO para líneas vacías (sin caja de glifos que medir). En líneas
 * con caracteres el caret se ancla a la caja de glifos del span (offsetTop del
 * inline YA incluye el semientrellinado), así que aquí NO se suma nada más:
 * sumarlo desplazaba la barra hacia abajo hasta tocar la línea siguiente
 * (bug reportado: "el punto para escribir aparece una línea abajo").
 */
const CARET_TOP_EMPTY = 4;

function statusClass(st: number, accepted: boolean): string {
  switch (st) {
    case CHAR.CORRECT:
      return 's-ok';
    case CHAR.INCORRECT:
      return 's-err';
    case CHAR.AUTO:
      return 's-auto';
    case CHAR.PAIRED:
      return accepted ? 's-pairacc' : 's-pair';
    default:
      return 's-pend';
  }
}

type LineRowProps = {
  index: number;
  line: string;
  start: number;
  lang: LangId;
  core: StageCore;
};

/** Fila de código: se renderiza UNA vez por test (props estables → memo).
    El estado de cada carácter vive en clases CSS que el bus re-estila. */
const LineRow = memo(function LineRow({
  index,
  line,
  start,
  lang,
  core,
}: LineRowProps) {
  // tokenización estable por línea (no depende del estado de escritura)
  const kinds = useMemo(() => {
    const arr: TokenKind[] = new Array(line.length).fill('id');
    for (const t of tokenizeLine(lang, line)) {
      for (let j = t.start; j < Math.min(t.end, line.length); j++) arr[j] = t.kind;
    }
    return arr;
  }, [lang, line]);

  const { status } = core;
  const pos = core.pos; // leído SOLO en el (re)render de la fila

  return (
    <div data-line={index} className="ct-row flex items-start">
      <span
        data-lineno
        className="ct-no w-9 shrink-0 select-none pr-3 text-right font-mono text-[10px] leading-7 tabular-nums"
      >
        {index + 1}
      </span>
      <span className="ct-content whitespace-pre-wrap font-mono text-[13.5px] leading-7 [overflow-wrap:anywhere] sm:text-[15px]">
        {Array.from(line).map((ch, j) => {
          const i = start + j;
          const tk = `tk-${kinds[j]}`;
          const s = statusClass(status[i] ?? CHAR.PENDING, i < pos);
          return (
            <span
              key={j}
              data-j={j}
              data-tk={tk}
              data-s={s}
              className={`ct-ch ${tk} ${s}`}
            >
              {ch}
            </span>
          );
        })}
      </span>
    </div>
  );
});

type Props = {
  doc: CodeDoc;
  core: StageCore;
  showCaret: boolean;
  lang: LangId;
  theme: CodeTheme;
};

export function TypingStage({ doc, core, showCaret, lang, theme }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLDivElement>(null);
  const errTimerRef = useRef<number | null>(null);
  const activeRef = useRef(-1);
  const winRef = useRef({ from: 0, to: 0 });
  const locale = useSettings((s) => s.locale);
  const [tip, setTip] = useState<TipInfo | null>(null);
  // incrementa cuando la línea activa escapa de la ventana → re-render React
  const [winTick, setWinTick] = useState(0);

  const canHover = useMemo(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover)').matches,
    []
  );
  const canHoverRef = useRef(canHover);

  const activeLine = findActiveLine(doc.lineStarts, core.pos);
  const from = Math.max(0, activeLine - 6);
  const to = Math.min(doc.lines.length, activeLine + 12);
  // el handler del bus necesita la ventana RENDERIZADA (no la derivada del
  // pos actual): se sincroniza en efecto, justo después de cada render
  useEffect(() => {
    winRef.current = { from, to };
  }, [from, to]);

  // nuevo documento → el tip anterior ya no ancla (ajuste en render)
  const [prevDoc, setPrevDoc] = useState<CodeDoc>(doc);
  if (prevDoc !== doc) {
    setPrevDoc(doc);
    if (tip) setTip(null);
  }

  // ── actualización imperativa (ruta caliente, sin React) ───────────────────

  /** re-estila los caracteres del rango [fromI, toI) según status/pos */
  const restyleRange = useCallback(
    (fromI: number, toI: number, pos: number) => {
      const c = containerRef.current;
      if (!c) return;
      const { status } = core;
      const rows = c.querySelectorAll<HTMLElement>('[data-line]');
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        const li = Number(row.dataset.line);
        const start = doc.lineStarts[li];
        const len = (doc.lines[li] ?? '').length;
        if (start >= toI || start + len <= fromI) continue; // sin solape
        const content = row.lastElementChild as HTMLElement | null;
        if (!content) continue;
        const kids = content.children;
        const j0 = Math.max(0, fromI - start);
        const j1 = Math.min(len, toI - start);
        for (let j = j0; j < j1; j++) {
          const el = kids[j] as HTMLElement | undefined;
          if (!el) continue;
          const i = start + j;
          const s = statusClass(status[i] ?? CHAR.PENDING, i < pos);
          if (el.dataset.s !== s) {
            el.dataset.s = s;
            el.className = `ct-ch ${el.dataset.tk ?? 'tk-id'} ${s}${
              s === 's-pair' ? ' pair-pulse' : ''
            }`;
          }
        }
      }
    },
    [core, doc]
  );

  /** mueve el caret absoluto con transform (solo compositor) */
  const moveCaret = useCallback(
    (pos: number) => {
      const c = containerRef.current;
      const caret = caretRef.current;
      if (!c || !caret) return;
      const li = findActiveLine(doc.lineStarts, pos);
      const row = c.querySelector<HTMLElement>(`[data-line="${li}"]`);
      if (!row) return;
      const content = row.lastElementChild as HTMLElement | null;
      if (!content) return;
      const start = doc.lineStarts[li];
      const rel = pos - start;
      const len = (doc.lines[li] ?? '').length;
      const kids = content.children;
      let x: number;
      let y: number;
      let h = CARET_H;
      if (len > 0 && rel < len) {
        const el = kids[rel] as HTMLElement | undefined;
        // el span inline del carácter es un fragmento de línea: su offsetTop
        // apunta AL TOPE DE SU CAJA DE GLIFOS (ya trae el semientrellinado del
        // line-box). Anclar ahí = caret sobre el texto en cualquier línea,
        // incluso en segmentos envueltos (whitespace-pre-wrap).
        x = el ? el.offsetLeft : content.offsetLeft;
        y = el ? el.offsetTop : content.offsetTop;
        if (el) h = el.offsetHeight || CARET_H;
      } else if (len > 0) {
        const el = kids[len - 1] as HTMLElement | undefined;
        x = el ? el.offsetLeft + el.offsetWidth : content.offsetLeft;
        y = el ? el.offsetTop : content.offsetTop;
        if (el) h = el.offsetHeight || CARET_H;
      } else {
        // línea vacía: content es el ítem flex (caja de bloque) → offsetTop es
        // el borde superior de la fila; centra la barra en el interlineado
        x = content.offsetLeft;
        y = content.offsetTop + CARET_TOP_EMPTY;
      }
      caret.style.height = `${h}px`;
      caret.style.transform = `translate(${x}px, ${y}px)`;
    },
    [doc]
  );

  /** resalta la línea activa y centra el scroll (solo al cambiar de línea) */
  const applyActiveLine = useCallback((li: number) => {
    const c = containerRef.current;
    if (!c || activeRef.current === li) return;
    if (activeRef.current >= 0) {
      const prevRow = c.querySelector<HTMLElement>(
        `[data-line="${activeRef.current}"]`
      );
      if (prevRow) prevRow.classList.remove('ct-active');
    }
    const row = c.querySelector<HTMLElement>(`[data-line="${li}"]`);
    if (row) {
      row.classList.add('ct-active');
      const target = row.offsetTop - c.clientHeight / 2 + row.offsetHeight / 2;
      c.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
    }
    activeRef.current = li;
  }, []);

  // re-aplica todo el estado visual tras (re)montar la ventana o cambiar doc
  useEffect(() => {
    activeRef.current = -1;
    const pos = core.pos;
    applyActiveLine(findActiveLine(doc.lineStarts, pos));
    restyleRange(0, Number.MAX_SAFE_INTEGER, pos);
    moveCaret(pos);
  }, [doc, winTick, showCaret, core, applyActiveLine, restyleRange, moveCaret]);

  // ruta caliente: cada pulsación del motor
  useEffect(() => {
    const offTick = engineBus.on('tick', (e) => {
      restyleRange(e.from, e.to, e.pos);
      const li = findActiveLine(doc.lineStarts, e.pos);
      applyActiveLine(li);
      moveCaret(e.pos);
      // táctil: escribir cierra el tip anclado
      if (!canHoverRef.current) setTip(null);
      // la línea activa escapó de la ventana → React re-pinta la ventana
      const w = winRef.current;
      if (li < w.from + 2 || li >= w.to - 3) setWinTick((x) => x + 1);
    });
    const offErr = engineBus.on('err', () => {
      const caret = caretRef.current;
      const c = containerRef.current;
      if (caret) {
        caret.classList.add('caret-err');
        if (errTimerRef.current) window.clearTimeout(errTimerRef.current);
        errTimerRef.current = window.setTimeout(
          () => caret.classList.remove('caret-err'),
          180
        );
      }
      if (c) {
        c.classList.remove('ct-shake');
        void c.offsetWidth; // reinicia la animación
        c.classList.add('ct-shake');
      }
    });
    return () => {
      offTick();
      offErr();
      if (errTimerRef.current) window.clearTimeout(errTimerRef.current);
    };
  }, [restyleRange, applyActiveLine, moveCaret, doc]);

  // ── explicaciones hover/tap (delegación, igual que antes) ─────────────────

  const computeTip = useCallback(
    (target: EventTarget | null): TipInfo | null => {
      const el = target as HTMLElement | null;
      if (!el || typeof el.closest !== 'function') return null;
      const row = el.closest<HTMLElement>('[data-line]');
      if (!row) return null;
      const lineIdx = Number(row.dataset.line);
      if (!Number.isFinite(lineIdx)) return null;
      const lineText = doc.lines[lineIdx] ?? '';

      const lineTip = (): TipInfo | null => {
        let rules = explainLine(lang, lineText);
        if (rules.length === 0 && lineText.trim().length > 0) {
          // la línea no disparó ninguna regla completa → buscamos la primera
          // sintaxis reconocible columna a columna (hover SIEMPRE explica)
          for (let c = 0; c < lineText.length; c++) {
            const r0 = ruleAt(lang, lineText, c);
            if (r0) {
              rules = [r0];
              break;
            }
          }
        }
        if (rules.length === 0) return null;
        const r = row.getBoundingClientRect();
        return {
          key: `line:${lineIdx}`,
          kind: 'line',
          rules,
          lineNo: lineIdx + 1,
          rect: { top: r.top, left: r.left + 2, bottom: r.bottom },
        };
      };

      // hover en el número de línea → explicación de la línea completa
      if (el.closest('[data-lineno]')) return lineTip();

      // hover en un carácter → regla que cubre esa columna; si ninguna,
      // caemos a la explicación de la línea (nunca quedamos en vacío)
      const ch = el.closest<HTMLElement>('[data-j]');
      if (ch) {
        const j = Number(ch.dataset.j);
        if (!Number.isFinite(j)) return null;
        const rule = ruleAt(lang, lineText, j);
        if (rule) {
          const r = ch.getBoundingClientRect();
          return {
            key: `${rule.id}@${lineIdx}`,
            kind: 'rule',
            rules: [rule],
            lineNo: lineIdx + 1,
            rect: { top: r.top, left: r.left, bottom: r.bottom },
          };
        }
        return lineTip();
      }
      return null;
    },
    [doc, lang]
  );

  const applyTip = useCallback((info: TipInfo | null) => {
    setTip((prev) => {
      if (!info) return null;
      if (prev && prev.key === info.key) return prev; // mismo objetivo: sin churn
      return info;
    });
  }, []);

  const onMouseOver = useCallback(
    (e: React.MouseEvent) => {
      // SIEMPRE atiende el mouseover: escritorio (hover real) y taps táctiles
      // (que disparan un mouseover sintético antes del click) abren el tip.
      applyTip(computeTip(e.target));
    },
    [applyTip, computeTip]
  );

  const onMouseLeave = useCallback(() => setTip(null), []);

  // táctil: el tap abre o CAMBIA el tip (nunca cierra: el mismo tap ya disparó
  // el mouseover que lo abrió). Cerrar = escribir, hacer scroll o cambiar de doc.
  const onClick = useCallback(
    (e: React.MouseEvent) => {
      if (canHover) return;
      const info = computeTip(e.target);
      if (info) setTip(info);
    },
    [canHover, computeTip]
  );

  useEffect(() => {
    const clear = () => setTip(null);
    window.addEventListener('resize', clear);
    return () => window.removeEventListener('resize', clear);
  }, []);

  // ── render ────────────────────────────────────────────────────────────────

  const fade = theme.fade;
  const fadeStyle = (dir: 'to top' | 'to bottom'): React.CSSProperties => ({
    background: `linear-gradient(${dir}, ${withAlpha(fade, 0.95)} 0%, ${withAlpha(fade, 0.55)} 45%, transparent 100%)`,
  });

  // paleta del tema como CSS vars (un solo nodo: cambiar de tema = 1 style)
  const themeVars = useMemo(() => {
    const c = theme.c;
    return {
      '--c-kw': c.kw,
      '--c-bi': c.bi,
      '--c-str': c.str,
      '--c-num': c.num,
      '--c-com': c.com,
      '--c-fn': c.fn,
      '--c-ty': c.ty,
      '--c-prop': c.prop,
      '--c-op': c.op,
      '--c-pn': c.pn,
      '--c-text': c.text,
      '--c-dim': c.dim,
      '--c-caret': c.caret,
      '--c-err': c.err,
      '--c-errbg': c.errBg,
      '--c-pair': c.pair,
      '--c-lineno': c.lineNo,
      '--c-linenoact': c.lineNoActive,
      '--c-cline': c.cursorLine || 'transparent',
      ...(theme.dark
        ? {
            background: c.bg,
            boxShadow: `inset 0 0 0 1px ${c.border}`,
            padding: '2px 6px',
          }
        : {}),
    } as React.CSSProperties;
  }, [theme]);

  const rows: React.ReactNode[] = [];
  for (let i = from; i < to; i++) {
    rows.push(
      <LineRow
        key={i}
        index={i}
        line={doc.lines[i] ?? ''}
        start={doc.lineStarts[i] ?? 0}
        lang={lang}
        core={core}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      onMouseOver={onMouseOver}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
      onAnimationEnd={(e) => {
        const el = e.target as HTMLElement | null;
        if (el?.classList?.contains('pair-pulse')) {
          el.classList.remove('pair-pulse');
        }
      }}
      onScroll={() => setTip(null)}
      className="ct-stage no-scrollbar relative h-56 overflow-hidden rounded-xl"
      style={themeVars}
    >
      {rows}
      {showCaret && (
        <div
          ref={caretRef}
          aria-hidden
          className="ct-caret caret-blink"
          style={{ height: CARET_H }}
        />
      )}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-8"
        style={fadeStyle('to bottom')}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
        style={fadeStyle('to top')}
      />
      {tip && <SyntaxTooltip tip={tip} lang={lang} theme={theme} locale={locale} />}
    </div>
  );
}
