'use client';

import { useMemo } from 'react';
import {
  Braces,
  CheckCircle2,
  Crown,
  FileCode2,
  GraduationCap,
  Lock,
  Sprout,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { LANGUAGES } from '@/lib/snippets';
import {
  CURRICULA,
  LESSON_LEVELS,
  type Lesson,
  type LessonLevel,
  type LessonProgress,
  type UiLocale,
} from '@/lib/lessons';
import type { LearnLang } from '@/lib/store';
import { Chip } from './Chip';

type TFn = (key: string, vars?: Record<string, string | number>) => string;

type Props = {
  t: TFn;
  locale: UiLocale;
  learnLang: LearnLang;
  onLangChange: (l: LearnLang) => void;
  lessons: Lesson[];
  progress: Record<string, LessonProgress>;
  onSelect: (lesson: Lesson) => void;
};

const LEVEL_ICON: Record<LessonLevel, LucideIcon> = {
  basico: Sprout,
  intermedio: Braces,
  avanzado: Zap,
  senior: Crown,
};

function LessonCard({
  lesson,
  done,
  locked,
  bestWpm,
  t,
  locale,
  onSelect,
}: {
  lesson: Lesson;
  done: boolean;
  locked: boolean;
  bestWpm: number;
  t: TFn;
  locale: UiLocale;
  onSelect: (lesson: Lesson) => void;
}) {
  return (
    <button
      type="button"
      disabled={locked}
      onClick={() => onSelect(lesson)}
      aria-disabled={locked}
      title={locked ? t('learn.lockedDesc') : lesson.title[locale]}
      className={`flex min-h-[96px] flex-col rounded-xl border p-3 text-left transition-colors ${
        locked
          ? 'cursor-not-allowed border-stone-200/60 opacity-45 dark:border-white/5'
          : 'border-stone-200/80 bg-white/60 hover:border-stone-400 hover:bg-white dark:border-white/10 dark:bg-zinc-900/40 dark:hover:border-zinc-500 dark:hover:bg-zinc-900/70'
      }`}
    >
      <div className="flex w-full items-center justify-between">
        <span className="font-mono text-[10px] tabular-nums text-stone-400 dark:text-zinc-500">
          {String(lesson.order).padStart(2, '0')}
        </span>
        {done ? (
          <CheckCircle2
            size={14}
            aria-label={t('learn.completed')}
            className="text-emerald-600 dark:text-emerald-400"
          />
        ) : locked ? (
          <Lock size={12} aria-label={t('learn.locked')} className="text-stone-400 dark:text-zinc-600" />
        ) : (
          <FileCode2 size={12} className="text-stone-300 dark:text-zinc-600" />
        )}
      </div>
      <span className="mt-1.5 line-clamp-2 text-[13px] font-medium leading-snug text-stone-800 dark:text-zinc-100">
        {lesson.title[locale]}
      </span>
      <span className="mt-auto pt-2 font-mono text-[10px] text-stone-400 dark:text-zinc-500">
        {done
          ? `${t('learn.completed')} · ${bestWpm} wpm`
          : locked
            ? t('learn.locked')
            : lesson.file}
      </span>
    </button>
  );
}

export function LearnView({
  t,
  locale,
  learnLang,
  onLangChange,
  lessons,
  progress,
  onSelect,
}: Props) {
  const byOrder = useMemo(
    () => [...lessons].sort((a, b) => a.order - b.order),
    [lessons]
  );

  const isUnlocked = (lesson: Lesson): boolean => {
    if (lesson.order <= 1) return true;
    const prev = byOrder[lesson.order - 2];
    return !!prev && !!progress[prev.id]?.completed;
  };

  return (
    <section
      aria-label={t('nav.learn')}
      className="mt-5 rounded-2xl border border-stone-200/70 bg-white/80 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-16px_rgba(0,0,0,0.15)] backdrop-blur-sm dark:border-white/10 dark:bg-zinc-900/70"
    >
      {/* selector de lenguaje con currículo */}
      <div className="flex items-center justify-between gap-2 px-4 pb-1 pt-3.5 sm:px-6">
        <div className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {LANGUAGES.map((l) => {
            const hasCurriculum = (CURRICULA[l.id]?.length ?? 0) > 0;
            const isActive = learnLang === l.id;
            if (!hasCurriculum) {
              return (
                <Chip key={l.id} disabled title={t('learn.soon')}>
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: l.dot }}
                  />
                  {l.label}
                </Chip>
              );
            }
            return (
              <Chip
                key={l.id}
                active={isActive}
                onClick={() => onLangChange(l.id as LearnLang)}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: l.dot }}
                />
                {l.label}
              </Chip>
            );
          })}
        </div>
        <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-stone-400 dark:text-zinc-500">
          <GraduationCap size={13} />
          <span className="hidden sm:inline">{t('nav.learn')}</span>
        </div>
      </div>

      <div className="px-4 pb-5 pt-2 sm:px-6">
        {byOrder.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <GraduationCap
              size={22}
              className="text-stone-300 dark:text-zinc-600"
            />
            <p className="max-w-sm text-sm text-stone-500 dark:text-zinc-400">
              {t('learn.soonDesc', { lang: learnLang })}
            </p>
          </div>
        ) : (
          <div className="scroll-slim max-h-[560px] space-y-6 overflow-y-auto pr-1">
            {LESSON_LEVELS.map((level) => {
              const levelLessons = byOrder.filter((l) => l.level === level);
              if (levelLessons.length === 0) return null;
              const done = levelLessons.filter(
                (l) => progress[l.id]?.completed
              ).length;
              const Icon = LEVEL_ICON[level];
              return (
                <section key={level}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Icon
                        size={14}
                        className="text-stone-400 dark:text-zinc-500"
                      />
                      <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-600 dark:text-zinc-300">
                        {t(`learn.level.${level}`)}
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-stone-400 dark:text-zinc-500">
                      {done}/{levelLessons.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-stone-900/[0.07] dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-emerald-600/80 transition-[width] duration-300 dark:bg-emerald-400/80"
                      style={{
                        width: `${Math.round((done / levelLessons.length) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                    {levelLessons.map((lesson) => (
                      <LessonCard
                        key={lesson.id}
                        lesson={lesson}
                        done={!!progress[lesson.id]?.completed}
                        locked={!isUnlocked(lesson)}
                        bestWpm={progress[lesson.id]?.bestWpm ?? 0}
                        t={t}
                        locale={locale}
                        onSelect={onSelect}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* nota de currículo */}
      <p className="border-t border-stone-200/60 px-4 py-2.5 text-center font-mono text-[10px] text-stone-400 sm:px-6 dark:border-white/5 dark:text-zinc-500">
        {t('learn.odin')}
      </p>
    </section>
  );
}
