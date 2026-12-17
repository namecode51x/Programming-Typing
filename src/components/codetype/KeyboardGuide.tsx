'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — guía de teclado para jugadores nuevos (aprender a escribir).
//
// Muestra el teclado físico en la distribución que el usuario elija (ES /
// LatAm / US) con las MANOS a los lados: la tecla siguiente se resalta en
// esmeralda, Shift/AltGr en ámbar y el dedo correspondiente se ilumina en la
// mano. Los datos del motor se leen por REFERENCIA (core) y el resaltado se
// aplica IMPERATIVAMENTE suscribiéndose al bus — cero re-renders por tecla,
// misma arquitectura que TypingStage.
//
// Blindaje: si la lectura del motor falla o el carácter no existe en la
// distribución, la guía simplemente no resalta nada — nunca rompe el tecleo.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef } from 'react';
import { EyeOff } from 'lucide-react';
import { engineBus } from '@/lib/engine-bus';
import { useSettings } from '@/lib/store';
import {
  FINGER_KEY,
  KEYBOARD_LAYOUTS,
  fingerSide,
  resolveChar,
  type KgFinger,
  type KgKey,
  type KeyboardLayoutId,
} from '@/lib/keyboard';
import type { UiLocale } from '@/lib/lessons';

type TFn = (key: string, vars?: Record<string, string | number>) => string;

/** ancho de una tecla en px */
const U = 34;
const GAP = 3;

type Active = {
  key?: HTMLElement | null;
  shift?: HTMLElement | null;
  alt?: HTMLElement | null;
  fingers: Element[];
};

function HandSvg({
  hand,
  registerFinger,
}: {
  hand: 'l' | 'r';
  registerFinger: (f: string) => (el: SVGRectElement | null) => void;
}) {
  const ids: Array<{ f: string; y: number; h: number }> =
    hand === 'l'
      ? [
          { f: 'lp', y: 34, h: 30 },
          { f: 'lr', y: 18, h: 46 },
          { f: 'lm', y: 10, h: 54 },
          { f: 'li', y: 16, h: 48 },
        ]
      : [
          { f: 'rp', y: 34, h: 30 },
          { f: 'rr', y: 18, h: 46 },
          { f: 'rm', y: 10, h: 54 },
          { f: 'ri', y: 16, h: 48 },
        ];
  const thId = hand === 'l' ? 'th-l' : 'th-r';
  return (
    <svg
      viewBox="0 0 62 104"
      className="h-[104px] w-[62px] shrink-0 text-stone-200 dark:text-zinc-700"
      style={hand === 'r' ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden
    >
      {ids.map((g) => (
        <rect
          key={g.f}
          ref={registerFinger(g.f)}
          className="kg-finger fill-current transition-[fill] duration-150"
          x={3 + ids.indexOf(g) * 12}
          y={g.y}
          width={9.5}
          height={g.h}
          rx={4.5}
        />
      ))}
      {/* palma */}
      <rect x={3} y={62} width={46} height={38} rx={15} className="fill-current" />
      {/* pulgar */}
      <rect
        ref={registerFinger(thId)}
        className="kg-finger fill-current transition-[fill] duration-150"
        x={50}
        y={64}
        width={10}
        height={22}
        rx={5}
        transform="rotate(-28 55 75)"
      />
    </svg>
  );
}

export function KeyboardGuide({
  t,
  locale,
  core,
}: {
  t: TFn;
  locale: UiLocale;
  /** motor vivo (buffers mutables): se lee por referencia en cada tick */
  core: { doc: { chars: string[]; autoMask: boolean[] }; pos: number } | null;
}) {
  const layout = useSettings((s) => s.keyboardLayout);
  const setLayout = useSettings((s) => s.setKeyboardLayout);

  const keyEls = useRef<Map<string, HTMLElement>>(new Map());
  const fingerEls = useRef<Map<string, SVGRectElement>>(new Map());
  const active = useRef<Active>({ fingers: [] });
  const capEl = useRef<HTMLSpanElement | null>(null);
  const errTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const registerKey = (id: string) => (el: HTMLElement | null) => {
    if (el) keyEls.current.set(id, el);
    else keyEls.current.delete(id);
  };
  const registerFinger = (f: string) => (el: SVGRectElement | null) => {
    if (el) fingerEls.current.set(f, el);
    else fingerEls.current.delete(f);
  };

  /** elementos de dedo para un KgFinger (el pulgar vive en DOS manos) */
  const fingerElsOf = (f: KgFinger): SVGRectElement[] => {
    if (f === 'th') {
      const a = fingerEls.current.get('th-l');
      const b = fingerEls.current.get('th-r');
      return [...(a ? [a] : []), ...(b ? [b] : [])];
    }
    const el = fingerEls.current.get(f);
    return el ? [el] : [];
  };

  useEffect(() => {
    /** quita el resaltado anterior (DOM imperativo, sin React) */
    const clear = () => {
      const a = active.current;
      a.key?.classList.remove('kg-next');
      a.shift?.classList.remove('kg-shift');
      a.alt?.classList.remove('kg-shift');
      for (const f of a.fingers) f.classList.remove('kg-finger-on');
      active.current = { fingers: [] };
    };

    /** lee el motor por referencia y pinta la tecla/dedo siguiente */
    const apply = () => {
      clear();
      try {
        if (!core || !capEl.current) return;
        let p = core.pos;
        const chars = core.doc.chars;
        const mask = core.doc.autoMask;
        if (!chars || p < 0 || p >= chars.length) {
          capEl.current.textContent = '';
          return;
        }
        // salta la sangría automática (el motor la escribe solo)
        while (p < chars.length && mask[p]) p += 1;
        const ch = p < chars.length ? chars[p] : undefined;
        if (ch == null) {
          capEl.current.textContent = '';
          return;
        }
        const target = resolveChar(ch, useSettings.getState().keyboardLayout);
        if (!target) {
          capEl.current.textContent = t('guide.unknown');
          return;
        }
        const keyEl = keyEls.current.get(target.key.id);
        if (!keyEl) return;
        keyEl.classList.add('kg-next');

        // mano: dedo de la tecla (+ dedo del shift si hace falta)
        const fingers: SVGRectElement[] = fingerElsOf(target.key.finger);

        let shiftHint = '';
        if (target.alt) {
          const altEl = keyEls.current.get('altgr');
          altEl?.classList.add('kg-shift');
          if (altEl) active.current.alt = altEl;
          shiftHint = `AltGr`;
        } else if (target.shift) {
          const side = fingerSide(target.key.finger) === 'l' ? 'r' : 'l';
          const shiftEl = keyEls.current.get(side === 'l' ? 'shift-l' : 'shift-r');
          shiftEl?.classList.add('kg-shift');
          if (shiftEl) active.current.shift = shiftEl;
          fingers.push(...fingerElsOf(side === 'l' ? 'lp' : 'rp'));
          shiftHint = side === 'l' ? t('guide.shiftL') : t('guide.shiftR');
        }
        active.current.key = keyEl;
        active.current.fingers = fingers;

        // pie: "índice derecho · shift izquierdo" (o "AltGr + tecla")
        const side = fingerSide(target.key.finger);
        const fingerTxt = `${t(FINGER_KEY[target.key.finger])}${
          side ? (side === 'l' ? ` ${t('guide.left')}` : ` ${t('guide.right')}`) : ''
        }`;
        capEl.current.textContent =
          target.alt && shiftHint
            ? `${shiftHint} + ${fingerTxt}`
            : shiftHint
              ? `${fingerTxt} · ${shiftHint}`
              : fingerTxt;
      } catch {
        // la guía es un extra: si algo falla, se queda en blanco
        try {
          if (capEl.current) capEl.current.textContent = '';
        } catch {
          /* noop */
        }
      }
    };

    const flash = () => {
      const el = active.current.key;
      if (!el) return;
      if (errTimer.current) clearTimeout(errTimer.current);
      el.classList.add('kg-err');
      errTimer.current = setTimeout(() => el.classList.remove('kg-err'), 220);
    };

    const offTick = engineBus.on('tick', apply);
    const offErr = engineBus.on('err', flash);
    apply();
    return () => {
      offTick();
      offErr();
      if (errTimer.current) clearTimeout(errTimer.current);
      clear();
    };
    // core cambia de identidad con cada documento nuevo → resubscribe
  }, [core, layout, t]);

  const rows = KEYBOARD_LAYOUTS[layout].rows;

  return (
    <section
      aria-label={t('guide.title')}
      className="mt-3 hidden rounded-2xl border border-stone-200/70 bg-white/85 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-16px_rgba(0,0,0,0.15)] lg:block dark:border-white/10 dark:bg-zinc-900/70"
    >
      {/* cabecera: título + selector de distribución + ocultar */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pb-1 pt-3.5">
        <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-stone-400 dark:text-zinc-500">
          <span aria-hidden>⌨</span>
          {t('guide.title')}
        </div>
        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label={t('settings.keyboard')}
            className="flex items-center gap-1"
          >
            {(Object.keys(KEYBOARD_LAYOUTS) as KeyboardLayoutId[]).map((id) => {
              const on = layout === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayout(id)}
                  aria-pressed={on}
                  title={t(`guide.layout.${id}`)}
                  className={`h-7 rounded-lg border px-2.5 font-mono text-[10.5px] transition-colors ${
                    on
                      ? 'border-stone-900 bg-stone-900 text-stone-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-stone-200/80 text-stone-500 hover:border-stone-400 dark:border-white/10 dark:text-zinc-400 dark:hover:border-zinc-500'
                  }`}
                >
                  {KEYBOARD_LAYOUTS[id].short}
                </button>
              );
            })}
          </div>
          <HideButton t={t} locale={locale} />
        </div>
      </div>

      {/* cuerpo: mano izquierda + teclado + mano derecha */}
      <div className="no-scrollbar overflow-x-auto px-5 pb-4 pt-2">
        <div className="mx-auto flex min-w-max items-center justify-center gap-3">
          <HandSvg hand="l" registerFinger={registerFinger} />

          <div role="img" aria-label={t('guide.aria')}>
            <div className="flex flex-col gap-[3px]">
              {rows.map((row, ri) => (
                <div key={ri} className="flex gap-[3px]">
                  {row.map((k: KgKey) => (
                    <div
                      key={k.id}
                      data-kid={k.id}
                      ref={registerKey(k.id)}
                      className={`kg-key relative flex select-none items-end justify-center rounded-md border border-stone-300/60 bg-white pb-[3px] font-mono text-[11px] leading-none text-stone-600 shadow-[0_1.5px_0_rgba(28,25,23,0.12)] dark:border-white/15 dark:bg-zinc-800 dark:text-zinc-300 ${
                        k.special === 'space' ? 'items-center pb-0' : ''
                      }`}
                      style={{ width: (k.w ?? 1) * U + (GAP * ((k.w ?? 1) - 1)) }}
                    >
                      {k.shift && k.base && k.shift !== k.base.toUpperCase() ? (
                        <span className="absolute right-[3px] top-[2px] text-[8px] leading-none text-stone-400 dark:text-zinc-500">
                          {k.shift}
                        </span>
                      ) : null}
                      {k.alt ? (
                        <span className="absolute left-[3px] top-[2px] text-[8px] leading-none text-stone-400 dark:text-zinc-500">
                          {k.alt}
                        </span>
                      ) : null}
                      <span className={k.label && k.label.length > 2 ? 'text-[8.5px] uppercase tracking-wide text-stone-400 dark:text-zinc-500' : ''}>
                        {k.base && k.base !== ' ' ? k.base : (k.label ?? '')}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {/* pie: qué dedo usar */}
            <div className="mt-2.5 flex h-4 items-center justify-center font-mono text-[10.5px] text-stone-500 dark:text-zinc-400">
              <span ref={capEl} aria-live="polite" />
            </div>
          </div>

          <HandSvg hand="r" registerFinger={registerFinger} />
        </div>
      </div>
    </section>
  );
}

/** botón ocultar: fija guideMode=off (se re-activa en Ajustes) */
function HideButton({ t }: { t: TFn; locale: UiLocale }) {
  const setGuideMode = useSettings((s) => s.setGuideMode);
  return (
    <button
      type="button"
      onClick={() => setGuideMode('off')}
      title={t('guide.hide')}
      aria-label={t('guide.hide')}
      className="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200/80 text-stone-400 transition-colors hover:border-stone-400 hover:text-stone-600 dark:border-white/10 dark:text-zinc-500 dark:hover:border-zinc-500 dark:hover:text-zinc-300"
    >
      <EyeOff size={12} aria-hidden />
    </button>
  );
}
