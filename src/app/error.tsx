'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — frontera de error del segmento raíz.
//
// ESTABILIDAD: si un error inesperado tumba el render, el usuario ve una
// tarjeta clara con SALIDA inmediata (reintentar / recargar) en lugar de la
// página muerta "Application error". Los ajustes y récords viven en
// localStorage y sobreviven siempre.
// ─────────────────────────────────────────────────────────────────────────────

import { Terminal } from 'lucide-react';
import { useEffect } from 'react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // telemetría mínima en consola para depurar desde devtools
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-stone-50 shadow-sm dark:bg-zinc-100 dark:text-zinc-900">
        <Terminal size={18} strokeWidth={2.5} />
      </div>
      <div>
        <h1 className="font-mono text-lg font-semibold tracking-tight text-stone-900 dark:text-zinc-100">
          algo se rompió
          <span className="animate-pulse text-emerald-600 dark:text-emerald-400">
            _
          </span>
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-stone-500 dark:text-zinc-400">
          Ocurrió un error inesperado en la interfaz. Tus ajustes, récords y
          progreso están a salvo — reinicia la sesión para seguir escribiendo.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={reset}
          className="flex h-9 items-center rounded-lg bg-stone-900 px-4 font-mono text-xs text-stone-50 transition-colors hover:bg-stone-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          reintentar
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex h-9 items-center rounded-lg border border-stone-300/80 px-4 font-mono text-xs text-stone-600 transition-colors hover:bg-stone-900/5 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-white/10"
        >
          recargar
        </button>
      </div>
    </div>
  );
}
