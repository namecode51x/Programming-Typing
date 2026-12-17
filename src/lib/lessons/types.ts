// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — tipos del modo Aprender (lecciones por niveles)
// ─────────────────────────────────────────────────────────────────────────────

import type { LangId } from '@/lib/snippets';

/** Idiomas de la interfaz disponibles en Ajustes. */
export type UiLocale = 'en' | 'es' | 'pt' | 'ru';

/** Texto traducido a los 4 idiomas de la interfaz. */
export type LocalizedText = Record<UiLocale, string>;

/** Niveles del curso, de básico a senior. */
export type LessonLevel = 'basico' | 'intermedio' | 'avanzado' | 'senior';

export const LESSON_LEVELS: LessonLevel[] = [
  'basico',
  'intermedio',
  'avanzado',
  'senior',
];

/** Precisión mínima (%) para superar una lección. */
export const LESSON_PASS_ACC = 75;

export type Lesson = {
  /** Id único dentro del lenguaje, p. ej. 'py-01'. */
  id: string;
  lang: LangId;
  level: LessonLevel;
  /** Orden global 1..N dentro del lenguaje (define el desbloqueo). */
  order: number;
  /** Nombre de archivo mostrado en la tarjeta, p. ej. 'hola.py'. */
  file: string;
  title: LocalizedText;
  /** Qué se aprende en esta lección (visible mientras se escribe). */
  concept: LocalizedText;
  /** Truco práctico adicional. */
  tip: LocalizedText;
  /** Código del ejercicio (ASCII puro, sin tabuladores). */
  code: string;
};
