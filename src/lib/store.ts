// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — ajustes globales (zustand + persistencia localStorage)
//
// BLINDAJE: localStorage puede contener datos de versiones antiguas o
// corruptos (locale inexistente, view desconocida, customLines no numérico…).
// Un valor inválido que llegue al render tumba el árbol React y la página
// queda muerta (ni clicks ni teclado). Por eso TODA lectura persistida pasa
// por `sanitizePersisted`: lista blanca campo a campo; lo desconocido se
// descarta y se usa el valor por defecto.
// ─────────────────────────────────────────────────────────────────────────────

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UiLocale } from './lessons/types';
import { isColorThemeId, type ColorThemeId } from './themes';
import { isKeyboardLayoutId, type KeyboardLayoutId } from './keyboard';

export type AppView = 'practice' | 'learn';
export type LearnLang = 'python' | 'luau' | 'javascript';
/** guía de teclado: auto (solo nuevos) · on · off */
export type GuideMode = 'auto' | 'on' | 'off';

type SettingsState = {
  locale: UiLocale;
  autoPairs: boolean;
  view: AppView;
  learnLang: LearnLang;
  colorTheme: ColorThemeId;
  customLines: number;
  keyboardLayout: KeyboardLayoutId;
  guideMode: GuideMode;
  setLocale: (l: UiLocale) => void;
  setAutoPairs: (v: boolean) => void;
  setView: (v: AppView) => void;
  setLearnLang: (l: LearnLang) => void;
  setColorTheme: (t: ColorThemeId) => void;
  setCustomLines: (n: number) => void;
  setKeyboardLayout: (l: KeyboardLayoutId) => void;
  setGuideMode: (m: GuideMode) => void;
};

const UI_LOCALES: readonly UiLocale[] = ['en', 'es', 'pt', 'ru'];
const APP_VIEWS: readonly AppView[] = ['practice', 'learn'];
const LEARN_LANGS: readonly LearnLang[] = ['python', 'luau', 'javascript'];
const GUIDE_MODES: readonly GuideMode[] = ['auto', 'on', 'off'];

/** Valida el estado persistido campo a campo. Devuelve SOLO los campos
    reconocidos con valores legales — el resto se ignora (→ default). */
function sanitizePersisted(raw: unknown): Partial<SettingsState> {
  if (!raw || typeof raw !== 'object') return {};
  const p = raw as Record<string, unknown>;
  const out: Partial<SettingsState> = {};
  if (UI_LOCALES.includes(p.locale as UiLocale)) {
    out.locale = p.locale as UiLocale;
  }
  if (APP_VIEWS.includes(p.view as AppView)) {
    out.view = p.view as AppView;
  }
  if (LEARN_LANGS.includes(p.learnLang as LearnLang)) {
    out.learnLang = p.learnLang as LearnLang;
  }
  if (typeof p.autoPairs === 'boolean') {
    out.autoPairs = p.autoPairs;
  }
  if (typeof p.colorTheme === 'string' && isColorThemeId(p.colorTheme)) {
    out.colorTheme = p.colorTheme;
  }
  if (typeof p.customLines === 'number' && Number.isFinite(p.customLines)) {
    out.customLines = Math.max(5, Math.min(300, Math.floor(p.customLines)));
  }
  if (isKeyboardLayoutId(p.keyboardLayout)) {
    out.keyboardLayout = p.keyboardLayout;
  }
  if (GUIDE_MODES.includes(p.guideMode as GuideMode)) {
    out.guideMode = p.guideMode as GuideMode;
  }
  return out;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      locale: 'es',
      autoPairs: true,
      view: 'practice',
      learnLang: 'python',
      colorTheme: 'default',
      customLines: 30,
      keyboardLayout: 'es',
      guideMode: 'auto',
      setLocale: (locale) => set({ locale }),
      setAutoPairs: (autoPairs) => set({ autoPairs }),
      setView: (view) => set({ view }),
      setLearnLang: (learnLang) => set({ learnLang }),
      setColorTheme: (colorTheme) => set({ colorTheme }),
      setCustomLines: (customLines) => set({ customLines }),
      setKeyboardLayout: (keyboardLayout) => set({ keyboardLayout }),
      setGuideMode: (guideMode) => set({ guideMode }),
    }),
    {
      name: 'codetype:settings',
      version: 1,
      // datos de una versión anterior → se normalizan (o se descartan)
      migrate: (persisted) => sanitizePersisted(persisted) as SettingsState,
      // `merge` corre en CADA rehidratación: valida también datos sin versión
      merge: (persisted, current) => ({
        ...current,
        ...sanitizePersisted(persisted),
      }),
    }
  )
);
