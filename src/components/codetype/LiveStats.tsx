'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — estadísticas en vivo AISLADAS del árbol principal.
//
// Este componente es el ÚNICO que se re-renderiza con el reloj (4 Hz): WPM,
// precisión, tiempo, errores y barra de progreso. Lee el motor por referencia
// (getSnap, O(1) con contadores incrementales) así que el resto de la app
// nunca vuelve a renderizar por el timer. La barra usa transform: scaleX
// (solo compositor, sin layout).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from 'react';
import { fmtTime } from '@/lib/snippets';

export type LiveSnap = {
  wpm: number;
  acc: number;
  sec: number;
  errors: number;
  progress: number;
};

type Labels = {
  wpm: string;
  acc: string;
  time: string;
  elapsed: string;
  errors: string;
};

type Props = {
  running: boolean;
  /** duración del modo tiempo (null = contar hacia arriba) */
  dur: number | null;
  /** identidad del test (nuevo test → resetea el panel) */
  resetKey: unknown;
  getSnap: () => LiveSnap;
  onTimeUp: () => void;
  /** muestreo 1 Hz para la gráfica WPM de resultados */
  onSample: (sec: number) => void;
  labels: Labels;
};

const IDLE: LiveSnap = { wpm: 0, acc: 100, sec: 0, errors: 0, progress: 0 };

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="text-center">
      <div
        className={`font-mono text-xl font-medium tabular-nums sm:text-2xl ${
          accent
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-stone-800 dark:text-zinc-100'
        }`}
      >
        {value}
      </div>
      <div className="mt-0.5 text-[9px] uppercase tracking-[0.22em] text-stone-400 dark:text-zinc-500">
        {label}
      </div>
    </div>
  );
}

export function LiveStats({
  running,
  dur,
  resetKey,
  getSnap,
  onTimeUp,
  onSample,
  labels,
}: Props) {
  const [snap, setSnap] = useState<LiveSnap>(IDLE);
  const lastSampleRef = useRef(0);

  // test nuevo → panel a cero (ajuste de estado derivado DURANTE el render,
  // patrón recomendado por React: sin efectos ni re-renders extra)
  const [prevKey, setPrevKey] = useState(resetKey);
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    setSnap(IDLE);
  }

  // reloj propio: SOLO este componente se re-renderiza (4 Hz)
  useEffect(() => {
    if (!running) return;
    lastSampleRef.current = 0; // test nuevo: la traza de WPM empieza de cero
    const id = window.setInterval(() => {
      const s = getSnap();
      setSnap(s);
      if (dur !== null && s.sec >= dur) {
        onTimeUp();
        return;
      }
      if (s.sec - lastSampleRef.current >= 1) {
        lastSampleRef.current = s.sec;
        onSample(s.sec);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [running, dur, getSnap, onTimeUp, onSample]);

  const idle = !running && snap.sec === 0;
  const timeValue = dur !== null ? Math.max(dur - snap.sec, 0) : snap.sec;

  return (
    <>
      <div className="mt-5 flex items-end justify-between gap-4 px-1 sm:justify-center sm:gap-14">
        <Stat label={labels.wpm} value={idle ? '—' : String(snap.wpm)} accent />
        <Stat label={labels.acc} value={`${idle ? 100 : snap.acc}%`} />
        <Stat
          label={dur !== null ? labels.time : labels.elapsed}
          value={fmtTime(timeValue)}
        />
        <Stat label={labels.errors} value={String(snap.errors)} />
      </div>
      <div className="mt-4 h-[3px] overflow-hidden rounded-full bg-stone-900/[0.07] dark:bg-white/10">
        <div
          className="ct-progress h-full w-full origin-left rounded-full bg-emerald-600/80 dark:bg-emerald-400/80"
          style={{ transform: `scaleX(${snap.progress})` }}
        />
      </div>
    </>
  );
}
