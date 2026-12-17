'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — grafo de actividad estilo GitHub (los "cuadritos").
//
// 26 semanas × 7 días, escala esmeralda por caracteres escritos en tests
// completados. Los datos viven en localStorage (src/lib/activity.ts) y se
// leen con useSyncExternalStore: el SSR pinta el estado vacío y tras la
// hidratación cambia al real SIN mismatches. Lectura 100% blindada: si el
// almacenamiento falla o está corrupto, el grafo sale vacío — nunca rompe.
//
// variant="page"  → tarjeta propia bajo los atajos (vista práctica).
// variant="panel" → integrado sin borde en una sección de Ajustes.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useSyncExternalStore } from 'react';
import { Flame, Activity as ActivityIcon } from 'lucide-react';
import {
  activityVersion,
  computeStats,
  EMPTY_STATS,
  loadActivity,
  subscribeActivity,
  type HeatCell,
  type HeatStats,
} from '@/lib/activity';
import type { UiLocale } from '@/lib/lessons';

type TFn = (key: string, vars?: Record<string, string | number>) => string;

const WEEKS = 26;

// cache estable entre renders: solo se recalcula cuando cambia la versión
let cacheV = -1;
let cacheStats: HeatStats = EMPTY_STATS;
function getSnapshot(): HeatStats {
  const v = activityVersion();
  if (cacheV !== v) {
    cacheV = v;
    cacheStats = computeStats(loadActivity(), WEEKS);
  }
  return cacheStats;
}
function getServerSnapshot(): HeatStats {
  return EMPTY_STATS;
}

const CELL_CLASS: Record<HeatCell['level'], string> = {
  0: 'bg-stone-900/[0.06] dark:bg-white/[0.07]',
  1: 'bg-emerald-200 dark:bg-emerald-900',
  2: 'bg-emerald-300 dark:bg-emerald-700',
  3: 'bg-emerald-500 dark:bg-emerald-500',
  4: 'bg-emerald-600 dark:bg-emerald-300',
};

// etiquetas de días (lun/mié/vie como GitHub) por idioma
const DOW_LABEL: Record<UiLocale, [string, string, string]> = {
  en: ['M', 'W', 'F'],
  es: ['L', 'X', 'V'],
  pt: ['S', 'Q', 'S'],
  ru: ['П', 'С', 'П'],
};

function fmtInt(n: number, locale: UiLocale): string {
  try {
    return new Intl.NumberFormat(locale).format(n);
  } catch {
    return String(n);
  }
}

function fmtDate(dateKey: string, locale: UiLocale): string {
  try {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, (m ?? 1) - 1, d ?? 1, 12);
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(dt);
  } catch {
    return dateKey;
  }
}

function fmtMonth(dateKey: string, locale: UiLocale): string {
  try {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, (m ?? 1) - 1, d ?? 1, 12);
    return new Intl.DateTimeFormat(locale, { month: 'short' }).format(dt);
  } catch {
    return '';
  }
}

export function ActivityHeatmap({
  t,
  locale,
  variant = 'page',
}: {
  t: TFn;
  locale: UiLocale;
  /** page = tarjeta propia · panel = sección dentro de Ajustes (sin borde) */
  variant?: 'page' | 'panel';
}) {
  const panel = variant === 'panel';

  const stats = useSyncExternalStore(
    subscribeActivity,
    getSnapshot,
    getServerSnapshot
  );

  const { weeks, totalChars, totalTests, activeDays, streak } = stats;

  // etiquetas de mes: una por columna cuando cambia el mes respecto a la previa
  const monthLabels = useMemo(() => {
    const out: Array<{ w: number; label: string }> = [];
    let prev = '';
    weeks.forEach((col, w) => {
      const first = col[0];
      if (!first || first.future) return;
      const label = fmtMonth(first.date, locale);
      if (label && label !== prev) {
        out.push({ w, label });
        prev = label;
      }
    });
    return out;
  }, [weeks, locale]);

  const dow = DOW_LABEL[locale] ?? DOW_LABEL.en;

  return (
    <section
      aria-label={t('activity.title')}
      className={
        panel
          ? undefined
          : 'mt-4 rounded-2xl border border-stone-200/70 bg-white/80 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-16px_rgba(0,0,0,0.15)] backdrop-blur-sm dark:border-white/10 dark:bg-zinc-900/70'
      }
    >
      {/* cabecera: título + resumen */}
      <div
        className={
          panel
            ? 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-1'
            : 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pb-1 pt-3.5 sm:px-6'
        }
      >
        <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-stone-400 dark:text-zinc-500">
          <ActivityIcon size={12} aria-hidden />
          {t('activity.title')}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-stone-500 dark:text-zinc-400">
          <span className="flex items-center gap-1">
            <Flame
              size={12}
              aria-hidden
              className={
                streak > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-stone-300 dark:text-zinc-600'
              }
            />
            {streak === 1 ? t('activity.streakOne') : t('activity.streak', { n: streak })}
          </span>
          <span className="hidden sm:inline">
            {t('activity.chars', { n: fmtInt(totalChars, locale) })}
          </span>
          <span className="hidden md:inline">
            {t('activity.tests', { n: fmtInt(totalTests, locale) })}
          </span>
          <span className="hidden sm:inline">
            {activeDays === 1 ? t('activity.daysOne') : t('activity.days', { n: fmtInt(activeDays, locale) })}
          </span>
        </div>
      </div>

      {/* grafo: scroll horizontal en pantallas angostas */}
      <div
        className={
          panel
            ? 'no-scrollbar overflow-x-auto pb-4 pt-2'
            : 'no-scrollbar overflow-x-auto px-4 pb-4 pt-2 sm:px-6'
        }
      >
        <div className="min-w-max">
          {/* etiquetas de mes */}
          <div className="flex gap-[3px] pl-8">
            {weeks.map((_, w) => {
              const label = monthLabels.find((m) => m.w === w);
              return (
                <div
                  key={`m-${w}`}
                  aria-hidden
                  className="w-[11px] font-mono text-[9px] capitalize text-stone-400 dark:text-zinc-500"
                >
                  {label ? (
                    <span className="relative -left-[1px] whitespace-nowrap">
                      {label.label}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* cuadrícula: 7 filas × N semanas */}
          <div className="flex gap-[3px]">
            {/* etiquetas de días (lun/mié/vie) */}
            <div
              aria-hidden
              className="flex w-8 shrink-0 flex-col gap-[3px] pt-px"
            >
              {Array.from({ length: 7 }).map((_, r) => (
                <div
                  key={r}
                  className="flex h-[11px] items-center font-mono text-[8.5px] leading-none text-stone-400 dark:text-zinc-500"
                >
                  {r % 2 === 1 ? dow[(r - 1) / 2] : ''}
                </div>
              ))}
            </div>
            {weeks.map((col, w) => (
              <div key={w} className="flex flex-col gap-[3px]" role="row">
                {col.map((cell) => (
                  <div
                    key={cell.date}
                    role="gridcell"
                    tabIndex={-1}
                    aria-label={cellTip(cell, t, locale)}
                    title={cellTip(cell, t, locale)}
                    className={`h-[11px] w-[11px] rounded-[3px] ${
                      cell.future
                        ? 'bg-transparent'
                        : CELL_CLASS[cell.level]
                    }`}
                  />
                ))}
              </div>
            ))}
          </div>

          {/* leyenda */}
          <div className="mt-2.5 flex items-center justify-end gap-1.5 font-mono text-[9px] text-stone-400 dark:text-zinc-500">
            {t('activity.less')}
            {[0, 1, 2, 3, 4].map((l) => (
              <span
                key={l}
                aria-hidden
                className={`h-[10px] w-[10px] rounded-[3px] ${CELL_CLASS[l as HeatCell['level']]}`}
              />
            ))}
            {t('activity.more')}
          </div>
        </div>
      </div>
    </section>
  );
}

/** texto del tooltip por celda (title + aria-label) */
function cellTip(cell: HeatCell, t: TFn, locale: UiLocale): string {
  const date = fmtDate(cell.date, locale);
  if (cell.future) return date;
  if (cell.chars <= 0) return `${t('activity.zero')} · ${date}`;
  return `${t('activity.cellChars', { n: fmtInt(cell.chars, locale) })} · ${t('activity.cellTests', { n: cell.tests })} — ${date}`;
}
