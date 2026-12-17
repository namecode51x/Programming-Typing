'use client';

import { useState, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import { Check, Globe, Keyboard, Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { UI_LANGUAGES } from '@/lib/i18n';
import { CODE_THEMES, getCodeTheme } from '@/lib/themes';
import { KEYBOARD_LAYOUTS, type KeyboardLayoutId } from '@/lib/keyboard';
import { useSettings, type GuideMode } from '@/lib/store';
import { ActivityHeatmap } from './ActivityHeatmap';
import { PanelBoundary } from './PanelBoundary';

type TFn = (key: string, vars?: Record<string, string | number>) => string;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  t: TFn;
  onResetAll: () => void;
};

function Row({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-stone-800 dark:text-zinc-100">
          {title}
        </div>
        {desc ? (
          <div className="mt-0.5 text-[11px] leading-snug text-stone-400 dark:text-zinc-500">
            {desc}
          </div>
        ) : null}
      </div>
      {children}
    </div>
  );
}

/** mini vista previa de código coloreada con la paleta del tema */
function MiniCode({ id }: { id: (typeof CODE_THEMES)[number]['id'] }) {
  const theme = getCodeTheme(id, false);
  const bg = theme.dark ? theme.c.bg : '#fdfdfb';
  const sample: Array<[string, keyof typeof theme.c]> = [
    ['local ', 'kw'],
    ['dano', 'text'],
    [' = ', 'op'],
    ['25', 'num'],
    ['  -- hp', 'com'],
  ];
  return (
    <span
      aria-hidden
      className="flex h-6 w-full items-center rounded-md border px-1.5 font-mono text-[10px] leading-none"
      style={{
        background: bg,
        borderColor: theme.dark ? theme.c.border : 'rgba(28,25,23,0.12)',
      }}
    >
      {sample.map(([txt, k], i) => (
        <span
          key={i}
          style={{
            color: theme.c[k],
            opacity: k === 'com' ? 0.9 : 1,
          }}
        >
          {txt}
        </span>
      ))}
    </span>
  );
}

export function SettingsDialog({ open, onOpenChange, t, onResetAll }: Props) {
  const locale = useSettings((s) => s.locale);
  const setLocale = useSettings((s) => s.setLocale);
  const autoPairs = useSettings((s) => s.autoPairs);
  const setAutoPairs = useSettings((s) => s.setAutoPairs);
  const colorTheme = useSettings((s) => s.colorTheme);
  const setColorTheme = useSettings((s) => s.setColorTheme);
  const keyboardLayout = useSettings((s) => s.keyboardLayout);
  const setKeyboardLayout = useSettings((s) => s.setKeyboardLayout);
  const guideMode = useSettings((s) => s.guideMode);
  const setGuideMode = useSettings((s) => s.setGuideMode);
  const { theme, setTheme } = useTheme();

  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);

  const handleChange = (next: boolean) => {
    if (!next) {
      setArmed(false);
      setDone(false);
    }
    onOpenChange(next);
  };

  const themeOptions = [
    { id: 'light', icon: Sun, label: t('settings.themeLight') },
    { id: 'dark', icon: Moon, label: t('settings.themeDark') },
    { id: 'system', icon: Monitor, label: t('settings.themeSystem') },
  ] as const;

  return (
    <Dialog open={open} onOpenChange={handleChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] gap-0 overflow-hidden rounded-2xl border-stone-200/70 bg-white/95 p-0 backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/95 sm:max-w-md">
        <DialogHeader className="px-5 pb-1 pt-5">
          <DialogTitle className="font-mono text-base tracking-tight">
            {t('settings.title')}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t('settings.langDesc')}
          </DialogDescription>
        </DialogHeader>

        <div className="scroll-slim max-h-[70vh] overflow-y-auto px-5 pb-6 pt-1">
          {/* idioma de la interfaz */}
          <section aria-label={t('settings.lang')}>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-400 dark:text-zinc-500">
              <Globe size={11} />
              {t('settings.lang')}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {UI_LANGUAGES.map((u) => {
                const active = locale === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setLocale(u.id)}
                    aria-pressed={active}
                    className={`flex h-10 items-center justify-between rounded-xl border px-3 font-mono text-[13px] transition-colors ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-stone-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-stone-200/80 text-stone-600 hover:border-stone-400 hover:bg-stone-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-white/10'
                    }`}
                  >
                    <span>{u.label}</span>
                    {active && <Check size={13} />}
                  </button>
                );
              })}
            </div>
          </section>

          <Separator className="my-4" />

          {/* mecánica: auto-pareo */}
          <section aria-label={t('settings.pairs')}>
            <Row title={t('settings.pairs')} desc={t('settings.pairsDesc')}>
              <Switch
                checked={autoPairs}
                onCheckedChange={setAutoPairs}
                aria-label={t('settings.pairs')}
              />
            </Row>
          </section>

          <Separator className="my-4" />

          {/* teclado: distribución física + guía para nuevos */}
          <section aria-label={t('settings.keyboard')}>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-400 dark:text-zinc-500">
              <Keyboard size={11} />
              {t('settings.keyboard')}
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-stone-400 dark:text-zinc-500">
              {t('settings.keyboardDesc')}
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(Object.keys(KEYBOARD_LAYOUTS) as KeyboardLayoutId[]).map((id) => {
                const active = keyboardLayout === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setKeyboardLayout(id)}
                    aria-pressed={active}
                    className={`flex h-10 items-center justify-between rounded-xl border px-3 font-mono text-[12px] transition-colors ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-stone-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-stone-200/80 text-stone-600 hover:border-stone-400 hover:bg-stone-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{t(`guide.layout.${id}`)}</span>
                    {active && <Check size={13} />}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 text-[13px] font-medium text-stone-800 dark:text-zinc-100">
              {t('settings.guide')}
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-stone-400 dark:text-zinc-500">
              {t('settings.guideDesc')}
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {([
                { id: 'auto', label: t('guide.auto') },
                { id: 'on', label: t('guide.always') },
                { id: 'off', label: t('guide.never') },
              ] as Array<{ id: GuideMode; label: string }>).map((o) => {
                const active = guideMode === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setGuideMode(o.id)}
                    aria-pressed={active}
                    className={`flex h-10 items-center justify-center rounded-xl border font-mono text-[12px] transition-colors ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-stone-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-stone-200/80 text-stone-600 hover:border-stone-400 hover:bg-stone-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-white/10'
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </section>

          <Separator className="my-4" />

          {/* tema */}
          <section aria-label={t('settings.theme')}>
            <div className="text-[13px] font-medium text-stone-800 dark:text-zinc-100">
              {t('settings.theme')}
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {themeOptions.map((o) => {
                const active = theme === o.id;
                const Icon = o.icon;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setTheme(o.id)}
                    aria-pressed={active}
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border font-mono text-[12px] transition-colors ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-stone-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-stone-200/80 text-stone-600 hover:border-stone-400 hover:bg-stone-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-white/10'
                    }`}
                  >
                    <Icon size={13} />
                    {o.label}
                  </button>
                );
              })}
            </div>
          </section>

          <Separator className="my-4" />

          {/* tema del código (resaltado de sintaxis) */}
          <section aria-label={t('settings.colorTheme')}>
            <div className="text-[13px] font-medium text-stone-800 dark:text-zinc-100">
              {t('settings.colorTheme')}
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-stone-400 dark:text-zinc-500">
              {t('settings.colorThemeDesc')}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {CODE_THEMES.map((ct) => {
                const active = colorTheme === ct.id;
                return (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => setColorTheme(ct.id)}
                    aria-pressed={active}
                    title={ct.label}
                    className={`flex h-14 flex-col items-stretch justify-between gap-1 rounded-xl border p-1.5 transition-colors ${
                      active
                        ? 'border-stone-900 bg-stone-900/[0.04] dark:border-zinc-100 dark:bg-white/10'
                        : 'border-stone-200/80 hover:border-stone-400 hover:bg-stone-900/5 dark:border-white/10 dark:hover:border-zinc-500 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center justify-between px-0.5 font-mono text-[11px] text-stone-600 dark:text-zinc-300">
                      <span className="truncate">{ct.label}</span>
                      {active && <Check size={12} />}
                    </span>
                    <MiniCode id={ct.id} />
                  </button>
                );
              })}
            </div>
          </section>

          <Separator className="my-4" />

          {/* actividad: grafo estilo GitHub (los cuadritos) — el heatmap ya
              trae su propio aria-label; el envoltorio no necesita otro */}
          <section>
            <PanelBoundary label="ajustes-actividad">
              <ActivityHeatmap t={t} locale={locale} variant="panel" />
            </PanelBoundary>
          </section>

          <Separator className="my-4" />

          {/* datos */}
          <section aria-label={t('settings.data')}>
            <div className="text-[13px] font-medium text-stone-800 dark:text-zinc-100">
              {t('settings.data')}
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-stone-400 dark:text-zinc-500">
              {t('settings.resetDesc')}
            </div>
            <div className="mt-2.5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (!armed) {
                    setArmed(true);
                    return;
                  }
                  onResetAll();
                  setArmed(false);
                  setDone(true);
                }}
                className={`flex h-9 items-center gap-2 rounded-lg px-3.5 font-mono text-xs transition-colors ${
                  armed
                    ? 'bg-red-600 text-white hover:bg-red-500'
                    : 'border border-red-600/40 text-red-600 hover:bg-red-600/10 dark:text-red-400'
                }`}
              >
                <Trash2 size={13} />
                {armed ? t('settings.resetConfirm') : t('settings.reset')}
              </button>
              {done && (
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  {t('settings.resetDone')}
                </span>
              )}
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
