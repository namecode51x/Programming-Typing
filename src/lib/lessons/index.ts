// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — registro de currículos por lenguaje
// ─────────────────────────────────────────────────────────────────────────────

import type { LangId } from '@/lib/snippets';
import type { Lesson } from './types';
import { pythonLessons } from './python';
import { luauLessons } from './luau';
import { javascriptLessons } from './javascript';

export * from './types';
export type { LessonProgress } from './progress';

export const CURRICULA: Partial<Record<LangId, Lesson[]>> = {
  python: pythonLessons,
  luau: luauLessons,
  javascript: javascriptLessons,
};

/** Devuelve el currículo de un lenguaje ordenado por `order`. */
export function getCurriculum(lang: LangId): Lesson[] {
  return [...(CURRICULA[lang] ?? [])].sort((a, b) => a.order - b.order);
}
