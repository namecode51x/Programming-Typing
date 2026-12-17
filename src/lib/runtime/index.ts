// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — runtime de salida: ejecuta el subconjunto python/luau/javascript
// que la app genera y enseña, con simulación narrada de Roblox para luau.
// Puro y síncrono: sin DOM, sin timers, nunca lanza excepciones.
// ─────────────────────────────────────────────────────────────────────────────

import type { LangId } from '../snippets';
import { interpret } from './interpreter';

export type TerminalLine = { text: string; kind: 'out' | 'err' | 'sys' };

export type RunResult = {
  ok: boolean;
  lines: TerminalLine[];
  exitCode: number;
};

/** Lenguajes ejecutables por el runtime. */
export const RUNTIME_LANGS: readonly LangId[] = [
  'python',
  'luau',
  'javascript',
];

/**
 * Ejecuta el código y devuelve la salida de la "terminal".
 * Síncrono, puro y a prueba de todo: los errores del usuario (typos incluidos)
 * vuelven como líneas 'err' con formato de consola real.
 */
export function runCode(lang: LangId, source: string): RunResult {
  if (!RUNTIME_LANGS.includes(lang)) {
    return {
      ok: true,
      exitCode: 0,
      lines: [
        {
          kind: 'sys',
          text: 'output view supports python, luau and javascript — more languages soon',
        },
      ],
    };
  }
  try {
    return interpret(lang, source);
  } catch (e) {
    // última red de seguridad: el runtime NUNCA debe lanzar
    const msg = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      exitCode: 1,
      lines: [
        { kind: 'err', text: `RuntimeError: internal error (${msg})` },
      ],
    };
  }
}
