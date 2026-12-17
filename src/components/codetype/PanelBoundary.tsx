'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — barrera de error de PANEL.
//
// error.tsx protege la página entera; esta barrera protege POR PARTES: si
// resultados, terminal, catálogo o cualquier subárbol lanza en render, solo
// ese panel muestra una tarjeta compacta de recuperación y el resto de la
// app (motor incluido) sigue vivo. El botón "reiniciar" re-vincula el panel.
// ─────────────────────────────────────────────────────────────────────────────

import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  /** etiqueta del panel para la consola (depuración) */
  label: string;
  /** acción opcional al reiniciar (p. ej. reset del motor) */
  onReset?: () => void;
};

type State = { err: Error | null };

export class PanelBoundary extends Component<Props, State> {
  state: State = { err: null };

  static getDerivedStateFromError(err: Error): State {
    return { err };
  }

  componentDidCatch(err: Error, info: ErrorInfo): void {
    // telemetría mínima para depurar desde devtools
    console.error(`[codetype] panel "${this.props.label}" falló:`, err, info.componentStack);
  }

  private readonly resetPanel = () => {
    this.setState({ err: null });
    try {
      this.props.onReset?.();
    } catch {
      // el reset nunca debe romper el panel
    }
  };

  render(): ReactNode {
    const { err } = this.state;
    if (!err) return this.props.children;
    return (
      <div
        role="alert"
        className="flex min-h-40 flex-col items-center justify-center gap-3 px-4 py-8 text-center"
      >
        <div className="font-mono text-[13px] text-stone-600 dark:text-zinc-300">
          {`[${this.props.label}]`}{' '}
          <span className="text-amber-600 dark:text-amber-400">algo falló aquí</span>
        </div>
        <p className="max-w-sm text-[11px] leading-relaxed text-stone-400 dark:text-zinc-500">
          El resto de la app sigue funcionando — puedes seguir escribiendo.
        </p>
        <button
          type="button"
          onClick={this.resetPanel}
          className="flex h-8 items-center rounded-lg bg-stone-900 px-3.5 font-mono text-[11px] text-stone-50 transition-colors hover:bg-stone-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          reiniciar
        </button>
      </div>
    );
  }
}
