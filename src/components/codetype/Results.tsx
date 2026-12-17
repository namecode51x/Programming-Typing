'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

type TFn = (key: string, vars?: Record<string, string | number>) => string;

export type ResultsData = {
  wpm: number;
  raw: number;
  acc: number;
  time: number;
  correct: number;
  incorrect: number;
  auto: number;
  keystrokes: number;
  errors: number;
  chart: number[];
};

export type LessonInfo = {
  passed: boolean;
  hasNext: boolean;
  last: boolean;
  lang: string;
};

type Props = {
  data: ResultsData;
  chart: number[];
  best: number | null;
  newRecord: boolean;
  langLabel: string;
  modeLabel: string;
  t: TFn;
  variant: 'free' | 'lesson';
  lessonInfo?: LessonInfo;
  onNew: () => void;
  onRepeat: () => void;
  onNext: () => void;
  onExit: () => void;
};

function fmt(sec: number): string {
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const m = Math.floor(sec / 60);
  const r = Math.round(sec % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

function Res({
  icon: Icon,
  label,
  value,
}: {
  icon?: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="text-center sm:text-left">
      <div className="flex items-center justify-center gap-1 text-[9px] uppercase tracking-[0.22em] text-stone-400 sm:justify-start dark:text-zinc-500">
        {Icon ? <Icon size={10} /> : null}
        {label}
      </div>
      <div className="mt-0.5 font-mono text-lg font-medium tabular-nums text-stone-800 dark:text-zinc-100">
        {value}
      </div>
    </div>
  );
}

function ActionButton({
  primary,
  onClick,
  children,
  kbd,
}: {
  primary?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  kbd?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-9 items-center gap-2 rounded-lg px-4 font-mono text-xs transition-colors ${
        primary
          ? 'bg-stone-900 text-stone-50 hover:bg-stone-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300'
          : 'border border-stone-300/80 text-stone-600 hover:bg-stone-900/5 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-white/10'
      }`}
    >
      {children}
      {kbd ? (
        <span className="rounded border border-white/25 px-1 py-px text-[10px] dark:border-zinc-900/25">
          {kbd}
        </span>
      ) : null}
    </button>
  );
}

/** gráfica WPM del test (estilo monkeytype, SVG minimalista) */
function WpmChart({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 10);
  const pts = values
    .map(
      (v, i) =>
        `${((i / (values.length - 1)) * 100).toFixed(2)},${(26 - (v / max) * 22).toFixed(2)}`
    )
    .join(' ');
  return (
    <div className="w-full max-w-md" aria-hidden>
      <div className="text-center text-[9px] uppercase tracking-[0.24em] text-stone-400 dark:text-zinc-500">
        wpm
      </div>
      <svg
        viewBox="0 0 100 28"
        preserveAspectRatio="none"
        className="mt-1.5 h-14 w-full"
      >
        <line
          x1="0"
          y1="26.5"
          x2="100"
          y2="26.5"
          stroke="currentColor"
          strokeWidth="0.5"
          className="text-stone-200 dark:text-zinc-800"
          vectorEffect="non-scaling-stroke"
        />
        <polyline
          points={pts}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="text-emerald-500 dark:text-emerald-400"
        />
      </svg>
    </div>
  );
}

export function Results({
  data,
  chart,
  best,
  newRecord,
  langLabel,
  modeLabel,
  t,
  variant,
  lessonInfo,
  onNew,
  onRepeat,
  onNext,
  onExit,
}: Props) {
  const total = data.correct + data.incorrect + data.auto;
  const isLesson = variant === 'lesson' && lessonInfo;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      role="status"
      aria-live="polite"
      className="flex min-h-56 flex-col items-center justify-center gap-6 px-2 py-6"
    >
      {/* estadísticas */}
      <div className="flex flex-wrap items-center justify-center gap-x-14 gap-y-7">
        <div className="text-center">
          <div className="font-mono text-6xl font-semibold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
            {data.wpm}
          </div>
          <div className="mt-1 text-[9px] uppercase tracking-[0.3em] text-stone-400 dark:text-zinc-500">
            wpm
          </div>
        </div>
        <div className="grid grid-cols-3 gap-x-10 gap-y-5">
          <Res icon={Target} label={t('res.acc')} value={`${data.acc}%`} />
          <Res icon={Clock3} label={t('res.time')} value={fmt(data.time)} />
          <Res label={t('res.chars')} value={`${data.correct}/${total}`} />
          <Res label={t('res.errors')} value={String(data.errors)} />
          <Res label={t('res.raw')} value={String(data.raw)} />
          <Res label={t('res.auto')} value={String(data.auto)} />
          <Res label={t('res.keys')} value={String(data.keystrokes)} />
        </div>
      </div>

      {/* gráfica wpm a lo largo del test */}
      <WpmChart values={chart} />

      {/* banner según variante */}
      {isLesson ? (
        lessonInfo.passed ? (
          <div className="flex flex-col items-center gap-1.5 text-center" role="status">
            <span className="flex items-center gap-2 rounded-full bg-emerald-600/10 px-4 py-1.5 font-mono text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
              <CheckCircle2 size={14} />
              {lessonInfo.last
                ? t('res.passLast', { lang: lessonInfo.lang })
                : t('res.passTitle')}
            </span>
            {!lessonInfo.last && (
              <span className="text-[11px] text-stone-400 dark:text-zinc-500">
                {t('res.passDesc')}
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-center" role="alert">
            <span className="flex items-center gap-2 rounded-full bg-amber-500/10 px-4 py-1.5 font-mono text-xs font-medium text-amber-700 dark:bg-amber-400/10 dark:text-amber-400">
              <XCircle size={14} />
              {t('res.failTitle')}
            </span>
            <span className="text-[11px] text-stone-400 dark:text-zinc-500">
              {t('res.failDesc', { acc: 75 })}
            </span>
          </div>
        )
      ) : (
        <div className="flex items-center gap-2 font-mono text-[11px]">
          {newRecord ? (
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-600/10 px-3 py-1 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
              <Sparkles size={12} />
              {t('res.record', { lang: langLabel })}
            </span>
          ) : best !== null ? (
            <span className="flex items-center gap-1.5 text-stone-400 dark:text-zinc-500">
              <Trophy size={12} />
              {t('res.best', { lang: langLabel, mode: modeLabel })}{' '}
              <span className="font-medium text-stone-600 dark:text-zinc-300">
                {best} wpm
              </span>
            </span>
          ) : (
            <span className="text-stone-300 dark:text-zinc-600">
              {langLabel} · {modeLabel}
            </span>
          )}
        </div>
      )}

      {/* acciones */}
      {isLesson ? (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {lessonInfo.passed && lessonInfo.hasNext ? (
            <ActionButton primary onClick={onNext} kbd="enter">
              {t('res.next')}
              <ArrowRight size={13} />
            </ActionButton>
          ) : lessonInfo.passed ? (
            <ActionButton primary onClick={onExit} kbd="enter">
              {t('res.toList')}
            </ActionButton>
          ) : (
            <ActionButton primary onClick={onRepeat} kbd="enter">
              <RotateCcw size={13} />
              {t('res.retryLesson')}
            </ActionButton>
          )}
          {!(lessonInfo.passed && lessonInfo.last) && (
            <ActionButton
              onClick={lessonInfo.passed ? onRepeat : onExit}
              kbd="esc"
            >
              {lessonInfo.passed ? t('res.retryLesson') : t('res.toList')}
            </ActionButton>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <ActionButton primary onClick={onNew} kbd="tab">
            {t('res.newTest')}
          </ActionButton>
          <ActionButton onClick={onRepeat} kbd="esc">
            <RotateCcw size={13} />
            {t('res.repeat')}
          </ActionButton>
        </div>
      )}
    </motion.div>
  );
}
