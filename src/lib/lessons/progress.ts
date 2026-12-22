// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — progreso de lecciones (localStorage)
// ─────────────────────────────────────────────────────────────────────────────

export type LessonProgress = {
  completed: boolean;
  bestWpm: number;
  bestAcc: number;
};

function langKey(lang: string): string {
  return `codetype:lessons:${lang}`;
}

/** Valida y sanea un registro (localStorage puede contener datos corruptos). */
function sanitizeRecord(v: unknown): LessonProgress | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  return {
    completed: o.completed === true,
    bestWpm: Number.isFinite(o.bestWpm) && (o.bestWpm as number) >= 0 ? (o.bestWpm as number) : 0,
    bestAcc: Number.isFinite(o.bestAcc) && (o.bestAcc as number) >= 0 ? (o.bestAcc as number) : 0,
  };
}

export function loadLangProgress(
  lang: string
): Record<string, LessonProgress> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(langKey(lang));
    if (!raw) return {};
    const obj: unknown = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return {};
    const out: Record<string, LessonProgress> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const rec = sanitizeRecord(v);
      if (rec) out[k] = rec;
    }
    return out;
  } catch {
    return {};
  }
}

/** Guarda el resultado de una lección y devuelve el registro actualizado. */
export function saveLessonResult(
  lang: string,
  lessonId: string,
  wpm: number,
  acc: number,
  passed: boolean
): LessonProgress {
  const all = loadLangProgress(lang);
  const prev = all[lessonId];
  const next: LessonProgress = {
    completed: (prev?.completed ?? false) || passed,
    bestWpm: Math.max(prev?.bestWpm ?? 0, wpm),
    bestAcc: Math.max(prev?.bestAcc ?? 0, acc),
  };
  try {
    window.localStorage.setItem(
      langKey(lang),
      JSON.stringify({ ...all, [lessonId]: next })
    );
  } catch {
    // almacenamiento no disponible: ignorar
  }
  return next;
}

/** Borra récords personales, progreso de lecciones y actividad (no ajustes). */
export function clearAllProgress(): void {
  if (typeof window === 'undefined') return;
  const kill: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (
      k &&
      (k.startsWith('codetype:best:') ||
        k.startsWith('codetype:lessons:') ||
        k.startsWith('codetype:activity'))
    ) {
      kill.push(k);
    }
  }
  kill.forEach((k) => window.localStorage.removeItem(k));
}
