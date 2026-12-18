'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — app principal + motor de escritura.
//
// RENDIMIENTO: el estado del motor (status/pairLink/pos…) vive en buffers
// MUTABLES fuera de React (engineRef). Cada pulsación muta in-place y emite
// por engineBus; TypingStage aplica los cambios imperativamente sobre el DOM.
// React solo entra en juego en eventos raros (fase idle/running/done, cambio
// de documento, línea nueva con conceptos, resultados, ajustes). Resultado:
// cero copias de arrays y cero re-renders por pulsación.
//
// Semántica del motor (idéntica a la versión probada en navegador):
//  FASE 1 (cursor sobre cierre reservado): la tecla ES el cierre → type-over;
//    cualquier otra tecla → auto-paso (el cierre ya está escrito por el
//    editor); ESPACIO consume los cierres sin error y no se aplica al
//    contenido; si tras los cierres viene fin de línea, lo salta también.
//  FASE 2: pulsación normal; al acertar se reserva el cierre precalculado
//    (pairLinkDef) y settle() completa la sangría automática.
// ─────────────────────────────────────────────────────────────────────────────

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import {
  BookMarked,
  BookOpen,
  ChevronLeft,
  Download,
  FileCode2,
  GraduationCap,
  Keyboard,
  Lightbulb,
  Moon,
  MousePointerClick,
  PencilLine,
  RotateCcw,
  Settings as SettingsIcon,
  Sparkles,
  Shuffle,
  Sun,
  Terminal,
} from 'lucide-react';
import {
  buildDoc,
  CHAR,
  DEFAULT_MODE,
  findActiveLine,
  LANGUAGES,
  langLabel,
  LINE_MODES,
  loadBest,
  modeLabel,
  modeLineCount,
  modeSeconds,
  TIME_MODES,
  prepareLines,
  randomLangId,
  saveBest,
  type CodeDoc,
  type LangId,
  type ModeChoice,
} from '@/lib/snippets';
import { computePairLinks } from '@/lib/pairs';
import { explainLine, type TeachRule } from '@/lib/teach';
import { generateProgram } from '@/lib/generator';
import { runCode, type RunResult } from '@/lib/runtime';
import { tf } from '@/lib/i18n';
import { useSettings, type AppView } from '@/lib/store';
import { engineBus } from '@/lib/engine-bus';
import {
  getCurriculum,
  LESSON_PASS_ACC,
  type Lesson,
  type LessonProgress,
} from '@/lib/lessons';
import {
  clearAllProgress,
  loadLangProgress,
  saveLessonResult,
} from '@/lib/lessons/progress';
import { getCodeTheme } from '@/lib/themes';
import {
  activityVersion,
  clearActivity,
  loadActivity,
  recordActivity,
  subscribeActivity,
} from '@/lib/activity';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Chip } from './Chip';
import { PanelBoundary } from './PanelBoundary';
import { TypingStage, type StageCore } from './TypingStage';
import { Results, type ResultsData } from './Results';
import { LearnView } from './LearnView';
import { SettingsDialog } from './SettingsDialog';
import { KeyboardGuide } from './KeyboardGuide';
import { LiveStats, type LiveSnap } from './LiveStats';
import { TerminalPanel } from './TerminalPanel';

type LangChoice = LangId | 'random';
type Phase = 'idle' | 'running' | 'done';

type TFn = (key: string, vars?: Record<string, string | number>) => string;

const noopSubscribe = () => () => {};

/** true solo después de la hidratación (sin setState en efectos). */
function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

/** Estado del motor: buffers mutables + contadores. NUNCA se copia por
    pulsación; TypingStage lo lee por referencia y el bus notifica cambios. */
type EngineCore = StageCore & {
  /** reservas en vivo: link[i] = cierre reservado para i (y viceversa); -1 si no */
  pairLink: Int32Array;
  /** mapa precalculado de TODOS los pares del documento (opener ↔ closer).
   *  Se calcula UNA vez con el tokenizador: leerlo es O(1) y nunca falla. */
  pairLinkDef: Int32Array;
  keystrokes: number;
  correctKeys: number;
  errors: number;
  /** contador O(1) de caracteres CORRECT vivos (WPM en vivo sin bucles) */
  correctCount: number;
  startedAt: number; // 0 = sin iniciar
  /** sintaxis nueva de la línea activa (se marca como vista al mostrarse) */
  teach: { line: number; hits: TeachRule[] };
};

const EMPTY_TEACH: { line: number; hits: TeachRule[] } = { line: -1, hits: [] };

/**
 * Avanza el explicador: si la línea activa cambió, extrae sus reglas nuevas
 * (no vistas aún en este documento) y las marca como vistas en `seen`.
 * Se llama desde los handlers del motor, nunca durante el render.
 */
function advanceTeach(
  prev: { line: number; hits: TeachRule[] },
  seen: Set<string>,
  lang: LangId,
  doc: CodeDoc,
  pos: number
): { line: number; hits: TeachRule[] } {
  // el explicador es un extra: si algo fallara NUNCA puede romper el tecleo
  // (el hot path del motor no depende de él)
  try {
    const lineIdx = findActiveLine(doc.lineStarts, pos);
    if (lineIdx === prev.line) return prev;
    const lineText = doc.lines[lineIdx] ?? '';
    const hits = explainLine(lang, lineText).filter((h) => !seen.has(h.id));
    for (const h of hits) seen.add(h.id);
    return { line: lineIdx, hits };
  } catch {
    return prev;
  }
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-stone-300/70 bg-stone-100 px-1 py-px font-mono text-[10px] text-stone-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
      {children}
    </kbd>
  );
}

function Skeleton() {
  return (
    <div className="h-56 animate-pulse space-y-3.5 px-4 py-4">
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="h-4 rounded bg-stone-900/[0.06] dark:bg-white/[0.06]"
          style={{ width: `${88 - i * 13}%` }}
        />
      ))}
    </div>
  );
}

// ── progreso de lecciones como external store (localStorage) ─────────────
const EMPTY_PROGRESS: Record<string, LessonProgress> = {};
let progressCache: {
  key: string;
  data: Record<string, LessonProgress>;
} | null = null;
function snapshotProgress(
  lang: string,
  tick: number
): Record<string, LessonProgress> {
  const key = `${lang}:${tick}`;
  if (!progressCache || progressCache.key !== key) {
    progressCache = { key, data: loadLangProgress(lang) };
  }
  return progressCache.data;
}

function subscribeStorage(onStoreChange: () => void): () => void {
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
}

// ── totales de actividad (para saber si el jugador es nuevo) ─────────────
// Caché por versión: los tests completados de TODA la historia deciden si la
// guía de teclado se muestra en modo auto (jugador nuevo).
const EMPTY_TOTALS: { tests: number; chars: number } = { tests: 0, chars: 0 };
let totV = -1;
let totCache = EMPTY_TOTALS;
function activityTotalsSnapshot(): { tests: number; chars: number } {
  const v = activityVersion();
  if (totV !== v) {
    totV = v;
    let tests = 0;
    let chars = 0;
    try {
      const map = loadActivity();
      for (const k in map) {
        tests += map[k].tests;
        chars += map[k].chars;
      }
    } catch {
      tests = 0;
      chars = 0;
    }
    totCache = { tests, chars };
  }
  return totCache;
}
function useActivityTotals(): { tests: number; chars: number } {
  return useSyncExternalStore(subscribeActivity, activityTotalsSnapshot, () => EMPTY_TOTALS);
}
/** tests completados hasta los que la guía acompaña en modo auto */
const NEW_PLAYER_TESTS = 5;

export function CodeTypeApp() {
  const [settings, setSettings] = useState<{
    lang: LangChoice;
    mode: ModeChoice;
  }>({ lang: 'python', mode: DEFAULT_MODE });
  const [doc, setDoc] = useState<CodeDoc | null>(null);
  const [core, setCore] = useState<EngineCore | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [meta, setMeta] = useState<{
    lang: LangId;
    title: string;
    mode: ModeChoice;
  }>({ lang: 'python', title: '', mode: DEFAULT_MODE });
  const [results, setResults] = useState<ResultsData | null>(null);
  const [teach, setTeach] = useState<{ line: number; hits: TeachRule[] }>(
    EMPTY_TEACH
  );
  const [termRun, setTermRun] = useState<RunResult | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState('30');
  const [focused, setFocused] = useState(true);
  const [best, setBest] = useState<number | null>(null);
  const [newRecord, setNewRecord] = useState(false);

  // ── modo aprender ──────────────────────────────────────────────────────
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [lessonResult, setLessonResult] = useState<{
    passed: boolean;
    hasNext: boolean;
    last: boolean;
  } | null>(null);
  const [progressTick, setProgressTick] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const locale = useSettings((s) => s.locale);
  const autoPairs = useSettings((s) => s.autoPairs);
  const view = useSettings((s) => s.view);
  const setView = useSettings((s) => s.setView);
  const learnLang = useSettings((s) => s.learnLang);
  const setLearnLang = useSettings((s) => s.setLearnLang);
  const customLines = useSettings((s) => s.customLines);
  const setCustomLines = useSettings((s) => s.setCustomLines);
  const colorTheme = useSettings((s) => s.colorTheme);
  const guideMode = useSettings((s) => s.guideMode);
  const activityTotals = useActivityTotals();
  // guía de teclado visible: modo manual ON, o AUTO mientras el jugador sea
  // nuevo (pocos tests completados en toda su historia)
  const guideVisible =
    guideMode === 'on' ||
    (guideMode === 'auto' && activityTotals.tests < NEW_PLAYER_TESTS);

  const t: TFn = useCallback(
    (key, vars) => tf(locale, key, vars),
    [locale]
  );

  const curriculum = useMemo(() => getCurriculum(learnLang), [learnLang]);

  const inputRef = useRef<HTMLInputElement>(null);
  const engineRef = useRef<EngineCore | null>(null);
  const phaseRef = useRef<Phase>('idle');
  const settingsRef = useRef(settings);
  const currentLangRef = useRef<LangId>('python');
  const lastLinesRef = useRef<string[]>([]);
  const lastTitleRef = useRef('');
  const sessionRef = useRef<{ view: AppView; lesson: Lesson | null }>({
    view: 'practice',
    lesson: null,
  });
  const autoPairsRef = useRef(autoPairs);
  const uiLockedRef = useRef(false);
  const customLinesRef = useRef(customLines);
  const curriculumRef = useRef(curriculum);
  const teachSeenRef = useRef<Set<string>>(new Set());
  const lessonResultRef = useRef(lessonResult);
  // traza de WPM para la gráfica de resultados (una muestra por segundo)
  const wpmTraceRef = useRef<number[]>([]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    autoPairsRef.current = autoPairs;
  }, [autoPairs]);
  useEffect(() => {
    uiLockedRef.current = settingsOpen || customOpen;
  }, [settingsOpen, customOpen]);
  useEffect(() => {
    customLinesRef.current = customLines;
  }, [customLines]);
  useEffect(() => {
    curriculumRef.current = curriculum;
  }, [curriculum]);
  useEffect(() => {
    lessonResultRef.current = lessonResult;
  }, [lessonResult]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const progress = useSyncExternalStore(
    subscribeStorage,
    useCallback(
      () => snapshotProgress(learnLang, progressTick),
      [learnLang, progressTick]
    ),
    () => EMPTY_PROGRESS
  );

  // ── construir un test nuevo ────────────────────────────────────────────
  const reset = useCallback((opts?: { repeat?: boolean }) => {
    const { view: v, lesson: les } = sessionRef.current;
    const { lang: langChoice, mode } = settingsRef.current;
    let lines: string[];
    let title: string;
    let lang: LangId;
    if (v === 'learn' && les) {
      lang = les.lang;
      lines = prepareLines(les.code);
      title = les.file;
    } else {
      lang = langChoice === 'random' ? randomLangId() : langChoice;
      if (opts?.repeat && lastLinesRef.current.length > 0) {
        lines = lastLinesRef.current;
        title = lastTitleRef.current;
      } else {
        // código infinito: programa nuevo generado cada vez
        const wanted = modeLineCount(mode, customLinesRef.current) ?? 90;
        const gen = generateProgram(lang, wanted);
        lines = prepareLines(gen.code);
        title = gen.file;
      }
    }
    const nextDoc = buildDoc(lines);
    currentLangRef.current = lang;
    lastLinesRef.current = lines;
    lastTitleRef.current = title;
    setMeta({ lang, title, mode });
    setResults(null);
    setLessonResult(null);
    setTermRun(null);
    setNewRecord(false);
    teachSeenRef.current = new Set();
    wpmTraceRef.current = [];
    setBest(v === 'learn' && les ? null : loadBest(lang, mode));
    phaseRef.current = 'idle';
    setPhase('idle');
    const nextCore: EngineCore = {
      doc: nextDoc,
      status: new Uint8Array(nextDoc.chars.length),
      pairLink: new Int32Array(nextDoc.chars.length).fill(-1),
      pairLinkDef: computePairLinks(lang, lines),
      pos: 0,
      keystrokes: 0,
      correctKeys: 0,
      errors: 0,
      correctCount: 0,
      startedAt: 0,
      teach: advanceTeach(
        EMPTY_TEACH,
        teachSeenRef.current,
        lang,
        nextDoc,
        0
      ),
    };
    engineRef.current = nextCore;
    setDoc(nextDoc);
    setCore(nextCore);
    setTeach(nextCore.teach);
    // setTimeout en vez de rAF: en un iframe oculto/en segundo plano rAF puede
    // no dispararse nunca y el foco quedaría pendiente (móvil sin teclado)
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  // ── terminar el test y calcular resultados ────────────────────────────
  const finish = useCallback((cappedSeconds?: number) => {
    const cur = engineRef.current;
    if (!cur || phaseRef.current === 'done') return;
    phaseRef.current = 'done';
    const measured = cur.startedAt
      ? (Date.now() - cur.startedAt) / 1000
      : 0;
    const sec = Math.max(cappedSeconds ?? measured, 0.5);
    let correct = 0;
    let incorrect = 0;
    let autoCount = 0;
    const st = cur.status;
    for (let i = 0; i < st.length; i++) {
      const v = st[i];
      if (v === CHAR.CORRECT) correct += 1;
      else if (v === CHAR.INCORRECT) incorrect += 1;
      else if (v === CHAR.AUTO || v === CHAR.PAIRED) autoCount += 1;
      // PENDING = no alcanzado (modo tiempo): no cuenta
    }
    const minutes = Math.max(sec, 1) / 60;
    const wpm = Math.round(correct / 5 / minutes);
    const rawWpm = Math.round(cur.keystrokes / 5 / minutes);
    const acc =
      cur.keystrokes > 0
        ? Math.round((cur.correctKeys / cur.keystrokes) * 1000) / 10
        : 100;
    wpmTraceRef.current.push(wpm);
    setResults({
      wpm,
      raw: rawWpm,
      acc,
      time: sec,
      correct,
      incorrect,
      auto: autoCount,
      keystrokes: cur.keystrokes,
      errors: cur.errors,
      chart: [...wpmTraceRef.current],
    });

    // terminal: "ejecutar" el programa que acaba de terminar (fuera del
    // camino crítico: el intérprete es síncrono y puede tardar unos ms)
    const src = cur.doc.lines.join('\n');
    const runLang = currentLangRef.current;
    window.setTimeout(() => {
      try {
        setTermRun(runCode(runLang, src));
      } catch {
        setTermRun(null);
      }
    }, 0);

    // actividad diaria (grafo estilo GitHub): extra — jamás puede romper el
    // cierre del test (recordActivity ya es inofensivo; cinturón y tirantes)
    try {
      recordActivity({ chars: correct + incorrect + autoCount, tests: 1, sec });
    } catch {
      // sin actividad hoy: no pasa nada
    }

    try {
      const { view: v, lesson: les } = sessionRef.current;
      if (v === 'learn' && les) {
        // modo lección: guardar progreso (sin récords personales)
        const passed = acc >= LESSON_PASS_ACC;
        const list = curriculumRef.current;
        const idx = list.findIndex((l) => l.id === les.id);
        const hasNext = idx >= 0 && idx < list.length - 1;
        saveLessonResult(les.lang, les.id, wpm, acc, passed);
        setProgressTick((x) => x + 1);
        setLessonResult({ passed, hasNext, last: !hasNext });
        setBest(null);
        setNewRecord(false);
      } else {
        const lang = currentLangRef.current;
        const mode = settingsRef.current.mode;
        const prev = loadBest(lang, mode);
        if (prev === null || wpm > prev) {
          saveBest(lang, mode, wpm);
          setBest(wpm);
          setNewRecord(true);
        } else {
          setBest(prev);
          setNewRecord(false);
        }
      }
    } catch (err) {
      // guardar récords/progreso NUNCA puede dejar el test en limbo:
      // la transición a resultados sigue pase lo que pase
      console.error('[codetype] guardando resultado:', err);
    }
    setPhase('done');
  }, []);

  // ── motor de escritura (muta buffers + emite por el bus) ──────────────
  const typeChar = useCallback(
    (c: string) => {
      const cur = engineRef.current;
      if (!cur || phaseRef.current === 'done') return;
      const docCur = cur.doc;
      const len = docCur.chars.length;
      const status = cur.status; // MUTABLE — cero copias
      const link = cur.pairLink; // MUTABLE — cero copias
      const oldPos = cur.pos;
      let keystrokes = cur.keystrokes;
      let correctKeys = cur.correctKeys;
      let errors = cur.errors;
      const firstStart = cur.startedAt === 0;
      const startedAt = firstStart ? Date.now() : cur.startedAt;

      // helper local: sangría automática + reposo del cursor. Modelo editor real:
      // el cursor DESCANSA sobre el cierre reservado (ya está escrito en el
      // buffer, como en VS Code) y la siguiente tecla pasa por encima vía FASE 1.
      // `skipAt` marca el cierre reservado en ESTA pulsación: tras abrir " el
      // cursor espera ENTRE las comillas para el contenido. Solo se salta todo
      // cuando lo único que queda del documento son cierres reservados (fin).
      const settle = (from: number, skipAt: number): number => {
        let p = from;
        while (p < len && docCur.autoMask[p] && status[p] !== CHAR.PAIRED) {
          status[p] = CHAR.AUTO;
          p += 1;
        }
        if (p >= len) return p;
        if (status[p] === CHAR.PAIRED && p !== skipAt) {
          let q = p;
          while (q < len && status[q] === CHAR.PAIRED) q += 1;
          if (q >= len) return len; // solo quedan cierres: documento completo
        }
        return p;
      };

      // libera la reserva de un par (undo)
      const unlink = (at: number) => {
        const op = link[at];
        if (op !== -1) {
          link[at] = -1;
          link[op] = -1;
        }
      };

      /** aplica los contadores al core, notifica el rango sucio y acaba si toca */
      const commit = (np: number, from: number, to: number) => {
        cur.pos = np;
        cur.keystrokes = keystrokes;
        cur.correctKeys = correctKeys;
        cur.errors = errors;
        cur.startedAt = startedAt;
        if (firstStart) {
          phaseRef.current = 'running';
          setPhase('running');
        }
        const nextTeach = advanceTeach(
          cur.teach,
          teachSeenRef.current,
          currentLangRef.current,
          docCur,
          np
        );
        if (nextTeach !== cur.teach) {
          cur.teach = nextTeach;
          setTeach(nextTeach);
        }
        engineBus.emit('tick', { from, to, pos: np });
        if (np >= len) finish();
      };

      let p = oldPos;
      if (p >= len) return;

      // ── FASE 1 · el cursor descansa sobre cierre(s) reservados ────────
      // En un editor real esos caracteres YA están escritos en el buffer: pasar
      // por encima NUNCA es un error. Dos caminos, igual que VS Code:
      //  · la tecla ES el cierre esperado → type-over: pasa por encima con una
      //    pulsación correcta, sin duplicar el carácter.
      //  · cualquier otra tecla (espacio, Enter, letra…) → auto-paso: el cierre
      //    cuenta como escrito (lo puso el editor) y la tecla se aplica en la
      //    posición siguiente, como insertar delante de él.
      if (status[p] === CHAR.PAIRED) {
        if (docCur.chars[p] === c) {
          // type-over: una pulsación real correcta; el par se consume y el
          // cursor pasa por encima de UN cierre (como VS Code: cada cierre con
          // su tecla; el siguiente queda bajo el cursor y se pasa con la otra)
          status[p] = CHAR.CORRECT;
          cur.correctCount += 1;
          unlink(p);
          keystrokes += 1;
          correctKeys += 1;
          const np = p + 1;
          commit(np, oldPos, np);
          return;
        }
        // auto-paso: los cierres reservados YA están escritos por el editor.
        // ESPACIO = "ya está puesto, paso de largo" (el caso exacto del usuario):
        // consume los cierres SIN error y NO se aplica al contenido que sigue;
        // si justo después viene el fin de línea, lo salta también (1 pulsación).
        // Cualquier otra tecla se aplica en la posición siguiente (encadenado
        // estilo VS Code: la tecla pasa por encima del cierre y escribe contenido).
        while (p < len && status[p] === CHAR.PAIRED) p += 1;
        if (p >= len) {
          // solo quedaban cierres reservados: documento completo
          commit(len, oldPos, len);
          return;
        }
        if (c === ' ') {
          keystrokes += 1;
          correctKeys += 1;
          let np = p;
          if (docCur.chars[np] === '\n') {
            status[np] = CHAR.CORRECT;
            cur.correctCount += 1;
            np += 1;
            while (
              np < len &&
              docCur.autoMask[np] &&
              status[np] !== CHAR.PAIRED
            ) {
              status[np] = CHAR.AUTO;
              np += 1;
            }
          }
          commit(np, oldPos, np);
          return;
        }
      }

      // ── FASE 2 · pulsación normal en la posición p ─────────────────────
      const expected = docCur.chars[p];

      if (expected === '\n' && c !== '\n' && c !== ' ') {
        // hay que pulsar Enter (o espacio) para saltar de línea: error sin avance
        cur.pos = p;
        cur.keystrokes = keystrokes + 1;
        cur.errors = errors + 1;
        cur.startedAt = startedAt;
        if (firstStart) {
          phaseRef.current = 'running';
          setPhase('running');
        }
        engineBus.emit('err', undefined);
        engineBus.emit('tick', { from: p, to: p, pos: p });
        return;
      }

      // una pulsación = una posición; una tecla equivocada se marca en rojo.
      // Enter O ESPACIO completan el salto de línea: cuando el cursor acaba de
      // pasar por encima de un cierre auto-escrito (o la línea ya está completa),
      // el espacio jamás se convierte en error — el usuario solo quiere avanzar,
      // exactamente como en un editor real. Este es el caso exacto del reporte:
      // escribir " … contenido … y luego ESPACIO sobre la comilla final = 0 errores.
      keystrokes += 1;
      let skipAt = -1;
      const lineHop = expected === '\n' && (c === '\n' || c === ' ');
      if (c === expected || lineHop) {
        status[p] = CHAR.CORRECT;
        cur.correctCount += 1;
        correctKeys += 1;
        // auto-pareo estilo editor: el cierre ya está PRECALCULADO para esta
        // posición (opener ↔ closer por tokenización); reservarlo es O(1) y
        // determinista: aparece SIEMPRE que el documento tiene su par.
        if (autoPairsRef.current) {
          const closeAt = cur.pairLinkDef[p] ?? -1;
          if (closeAt > p && status[closeAt] === CHAR.PENDING) {
            status[closeAt] = CHAR.PAIRED;
            link[p] = closeAt;
            link[closeAt] = p;
            skipAt = closeAt; // el cursor espera ENTRE el par (contenido pendiente)
          }
        }
      } else {
        status[p] = CHAR.INCORRECT;
        errors += 1;
      }
      const np = settle(p + 1, skipAt);
      commit(np, oldPos, Math.max(np, skipAt + 1));
    },
    [finish]
  );

  /**
   * Deshace el rango [from, to) MUTANDO los buffers. Devuelve el fin del
   * rango AFECTADO real: liberar un par puede tocar a su compañero (más
   * allá de `to`), y la vista necesita re-estilar también ese índice.
   *
   * Los cierres reservados (PAIRED) solo se liberan si su apertura cae DENTRO
   * del rango; si la apertura sobrevive, el cierre sigue emparejado a ella
   * (el editor no "borra" lo que escribió).
   */
  const undoRange = (cur: EngineCore, from: number, to: number): number => {
    const status = cur.status;
    const link = cur.pairLink;
    let touched = to;
    for (let i = from; i < to; i++) {
      if (status[i] === CHAR.PAIRED) {
        const op = link[i];
        if (op === -1 || (op >= from && op < to)) {
          status[i] = CHAR.PENDING;
          if (op !== -1) {
            link[i] = -1;
            link[op] = -1;
          }
        }
        continue;
      }
      if (status[i] === CHAR.CORRECT) cur.correctCount -= 1;
      status[i] = CHAR.PENDING;
      const m = link[i];
      if (m !== -1) {
        if (m + 1 > touched) touched = m + 1;
        if (status[m] === CHAR.PAIRED) status[m] = CHAR.PENDING;
        link[i] = -1;
        link[m] = -1;
      }
    }
    return touched;
  };

  /**
   * Retroceso estilo editor: deshace la última tecla REAL del usuario. Los
   * cierres auto-escritos (sin pulsación) se conservan emparejados a su
   * apertura — al corregir una letra del contenido, el cierre vuelve a
   * pasarse por encima solo. Borrar la apertura libera su cierre.
   */
  const backspace = useCallback(() => {
    const cur = engineRef.current;
    if (!cur || phaseRef.current === 'done') return;
    const pos = cur.pos;
    if (pos === 0) return;
    const status = cur.status;
    const link = cur.pairLink;
    let p = pos - 1;
    // saltar los cierres auto-escritos: siguen emparejados a su apertura
    while (p > 0 && status[p] === CHAR.PAIRED) p -= 1;
    // la sangría auto se deshace en bloque
    while (p > 0 && status[p] === CHAR.AUTO) p -= 1;
    let touched = pos;
    for (let i = p; i < pos; i++) {
      if (status[i] === CHAR.PAIRED) continue; // emparejado a su apertura: conservar
      if (status[i] === CHAR.CORRECT) cur.correctCount -= 1;
      status[i] = CHAR.PENDING;
      const m = link[i];
      if (m !== -1) {
        // el par liberado puede estar MÁS ADELANTE (p. ej. el ) de print():
        // la vista debe re-estilarlo o quedaría con el estilo de reserva
        if (m + 1 > touched) touched = m + 1;
        if (status[m] === CHAR.PAIRED) status[m] = CHAR.PENDING;
        link[i] = -1;
        link[m] = -1;
      }
    }
    cur.pos = p;
    const nextTeach = advanceTeach(
      cur.teach,
      teachSeenRef.current,
      currentLangRef.current,
      cur.doc,
      p
    );
    if (nextTeach !== cur.teach) {
      cur.teach = nextTeach;
      setTeach(nextTeach);
    }
    engineBus.emit('tick', { from: p, to: touched, pos: p });
  }, []);

  const ctrlBackspace = useCallback(() => {
    const cur = engineRef.current;
    if (!cur || phaseRef.current === 'done') return;
    const docCur = cur.doc;
    const pos = cur.pos;
    if (pos === 0) return;
    let p = pos - 1;
    while (
      p > 0 &&
      docCur.chars[p] !== ' ' &&
      docCur.chars[p] !== '\n' &&
      cur.status[p] !== CHAR.AUTO
    ) {
      p -= 1;
    }
    while (p > 0 && cur.status[p] === CHAR.AUTO) p -= 1;
    const touched = undoRange(cur, p, pos);
    cur.pos = p;
    const nextTeach = advanceTeach(
      cur.teach,
      teachSeenRef.current,
      currentLangRef.current,
      docCur,
      p
    );
    if (nextTeach !== cur.teach) {
      cur.teach = nextTeach;
      setTeach(nextTeach);
    }
    engineBus.emit('tick', { from: p, to: touched, pos: p });
  }, []);

  // ── teclado global (soporta AltGr en teclados ES/LATAM) — registrado UNA vez ─
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // con el diálogo de ajustes abierto, Radix gestiona Esc y el foco
      if (uiLockedRef.current) return;
      const { view: v, lesson: les } = sessionRef.current;
      const browsing = v === 'learn' && !les;
      const done = phaseRef.current === 'done';
      if (e.key === 'Tab') {
        if (browsing) return; // navegación accesible normal
        e.preventDefault();
        if (v === 'learn') reset({ repeat: true });
        else reset();
        return;
      }
      if (e.key === 'Escape') {
        if (browsing) return;
        e.preventDefault();
        if (v === 'learn') {
          setLesson(null); // volver a la lista de lecciones
          return;
        }
        reset({ repeat: true });
        return;
      }
      if (browsing) return; // no tipear mientras se navega el catálogo
      // ignora teclas mientras se escribe en inputs reales (popover personalizado)
      const tgt = e.target as HTMLElement | null;
      if (
        tgt &&
        typeof tgt.closest === 'function' &&
        tgt.closest('input:not([data-ct-input]), textarea')
      ) {
        return;
      }
      if (done) {
        if (e.key === 'Enter') {
          e.preventDefault();
          const lr = lessonResultRef.current;
          if (v === 'learn') {
            if (lr?.passed && lr.hasNext) {
              const list = curriculumRef.current;
              const idx = list.findIndex((l) => l.id === les?.id);
              const nxt = idx >= 0 ? list[idx + 1] : undefined;
              if (nxt) setLesson(nxt);
              else setLesson(null);
            } else if (lr?.passed && lr.last) {
              // curso completo: Enter lleva al catálogo (como promete el botón)
              setLesson(null);
            } else {
              reset({ repeat: true });
            }
          } else {
            reset();
          }
        }
        return;
      }
      const isAltGr =
        (typeof e.getModifierState === 'function' &&
          e.getModifierState('AltGraph')) ||
        (e.ctrlKey && e.altKey);
      if ((e.ctrlKey || e.metaKey) && !isAltGr) {
        if (e.key === 'Backspace') {
          e.preventDefault();
          ctrlBackspace();
        }
        return;
      }
      if (e.altKey && !isAltGr) return;
      const target = e.target as HTMLElement | null;
      const onInteractive =
        !!target &&
        typeof target.closest === 'function' &&
        !!target.closest('button, a, select, textarea, [role="slider"]');
      if (onInteractive && (e.key === 'Enter' || e.key === ' ')) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        typeChar('\n');
        return;
      }
      if (e.key.length === 1) {
        e.preventDefault();
        typeChar(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reset, typeChar, backspace, ctrlBackspace]);

  // ── teclado móvil / IME: listener NATIVO de beforeinput ────────────────
  // IMPORTANTE: React 19 NO delega el evento nativo 'beforeinput' — su plugin
  // sintetiza onBeforeInput SOLO desde keypress/textInput/compositionend
  // (eventos que los teclados móviles tipo GBoard NO emiten: mandan keydown
  // 'Unidentified' + beforeinput). Con la prop onBeforeInput de React el
  // móvil no podía escribir NADA. Este listener nativo es la ruta real.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const onBeforeInput = (e: InputEvent) => {
      if (uiLockedRef.current) return;
      const { view: v, lesson: les } = sessionRef.current;
      if (v === 'learn' && !les) return; // navegando el catálogo
      // IME en composición: el texto definitivo llega en compositionend
      if (e.isComposing) return;
      if (phaseRef.current === 'done') {
        // como el Enter físico: reinicia (o salta a la siguiente lección)
        if (
          e.inputType === 'insertLineBreak' ||
          e.inputType === 'insertParagraph'
        ) {
          e.preventDefault();
          reset();
        }
        return;
      }
      switch (e.inputType) {
        case 'deleteContentBackward':
          e.preventDefault();
          backspace();
          return;
        case 'deleteWordBackward':
          e.preventDefault();
          ctrlBackspace();
          return;
        case 'insertLineBreak':
        case 'insertParagraph':
          e.preventDefault();
          typeChar('\n');
          return;
      }
      const data = e.data;
      if (data) {
        e.preventDefault();
        for (const ch of data) typeChar(ch);
        if (el.value) el.value = ''; // el input nunca acumula texto
      }
    };
    const onCompositionEnd = (e: CompositionEvent) => {
      if (uiLockedRef.current) return;
      const data = e.data;
      if (data) for (const ch of data) typeChar(ch);
      if (el.value) el.value = '';
    };
    el.addEventListener('beforeinput', onBeforeInput);
    el.addEventListener('compositionend', onCompositionEnd);
    return () => {
      el.removeEventListener('beforeinput', onBeforeInput);
      el.removeEventListener('compositionend', onCompositionEnd);
    };
  }, [typeChar, backspace, ctrlBackspace, reset]);

  // ── foco a prueba de todo (estabilidad del tecleo) ──────────────────────
  // La escritura móvil/IME pasa por el input oculto: si pierde el foco
  // (tap fuera de la tarjeta, cierre de un diálogo, vuelta de otra pestaña
  // o del fondo del iframe), hay que RECUPERARLO siempre, no solo al
  // hacer click en la tarjeta. Además, tras click en un botón suelto el
  // foco queda en él: Espacio/Enter lo re-activarían (p. ej. re-click en
  // un chip que reinicia el test a mitad) — se devuelve al input.
  useEffect(() => {
    const isInteractive = (el: EventTarget | null): boolean => {
      const t = el as HTMLElement | null;
      if (!t || typeof t.closest !== 'function') return false;
      return !!t.closest(
        'button, a, input, textarea, select, [role="dialog"], [role="switch"], [aria-haspopup], [data-radix-popper-content-wrapper]'
      );
    };
    const refocus = () => {
      // con diálogo/popover abierto gestionan el foco ellos (Radix)
      if (uiLockedRef.current) return;
      inputRef.current?.focus();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (isInteractive(e.target)) return;
      refocus();
    };
    const onClickCapture = () => {
      if (uiLockedRef.current) return;
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        active.tagName === 'BUTTON' &&
        !active.closest(
          '[role="dialog"], [data-radix-popper-content-wrapper], [aria-haspopup]'
        )
      ) {
        inputRef.current?.focus();
      }
    };
    const onWindowFocus = () => refocus();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refocus();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('click', onClickCapture, true);
    window.addEventListener('focus', onWindowFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('focus', onWindowFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // ── perro guardián de clicks (pointer-events) ────────────────────────────
  // Radix marca <body> con pointer-events:none mientras un modal está abierto.
  // Si su limpieza no llega a correr (cierre abrupto, error, recarga de HMR),
  // la página queda VIVA pero MUERTA para TODOS los clicks — el síntoma
  // exacto de "no puedo hacer click en nada". Este vigilante restaura
  // pointer-events en cuanto detecta que no hay ningún modal abierto.
  useEffect(() => {
    const uiOpen = (): boolean => {
      return !!(
        document.querySelector('[role="dialog"][data-state="open"]') ||
        document.querySelector('[data-radix-popper-content-wrapper]')
      );
    };
    const restore = () => {
      const b = document.body;
      if (b.style.pointerEvents === 'none' && !uiOpen()) {
        b.style.pointerEvents = '';
      }
    };
    // en capture: aunque body esté pointer-events:none el evento sale de
    // <html> y SÍ llega → la MISMA pulsación que "no funcionaba" repara.
    const onDown = () => restore();
    window.addEventListener('pointerdown', onDown, true);
    document.addEventListener('visibilitychange', onDown);
    const id = window.setInterval(restore, 1000);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('visibilitychange', onDown);
      window.clearInterval(id);
    };
  }, []);

  // ── ciclo de vida: el efecto de [view, lesson] cubre el montaje inicial ──
  useEffect(() => {
    sessionRef.current = { view, lesson };
    reset();
  }, [view, lesson, reset]);

  const mountedRef = useRef(false);
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    reset();
  }, [settings.lang, settings.mode, reset]);

  // al cambiar el número de líneas personalizado en modo personalizado
  useEffect(() => {
    if (!mountedRef.current) return;
    if (settingsRef.current.mode === 'custom') {
      reset();
    }
  }, [customLines, reset]);

  // ── stats en vivo: snapshots O(1) leídos por LiveStats (4 Hz) ─────────────
  const getSnap = useCallback((): LiveSnap => {
    const cur = engineRef.current;
    if (!cur) return { wpm: 0, acc: 100, sec: 0, errors: 0, progress: 0 };
    const sec = cur.startedAt ? (Date.now() - cur.startedAt) / 1000 : 0;
    const minutes = Math.max(sec, 2) / 60;
    const wpm = sec > 0 ? Math.round(cur.correctCount / 5 / minutes) : 0;
    const acc =
      cur.keystrokes > 0
        ? Math.round((cur.correctKeys / cur.keystrokes) * 100)
        : 100;
    const len = cur.doc.chars.length;
    const d =
      sessionRef.current.view === 'learn' && sessionRef.current.lesson
        ? null
        : modeSeconds(settingsRef.current.mode);
    const progress =
      d !== null
        ? Math.min(sec / d, 1)
        : len > 0
          ? Math.min(cur.pos / len, 1)
          : 0;
    return { wpm, acc, sec, errors: cur.errors, progress };
  }, []);

  const onTimeUp = useCallback(() => {
    const d = modeSeconds(settingsRef.current.mode);
    finish(d ?? undefined);
  }, [finish]);

  const onSample = useCallback((sec: number) => {
    const cur = engineRef.current;
    if (!cur) return;
    wpmTraceRef.current.push(
      Math.round(cur.correctCount / 5 / (Math.max(sec, 1) / 60))
    );
  }, []);

  // ── valores derivados para la UI ──────────────────────────────────────────
  const inLesson = view === 'learn' && !!lesson;
  const dur = inLesson ? null : modeSeconds(settings.mode);

  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const isDark = hydrated && resolvedTheme === 'dark';
  // tema de color del CÓDIGO (resaltado de sintaxis); la interfaz no cambia
  const codeTheme = useMemo(
    () => getCodeTheme(colorTheme, isDark),
    [colorTheme, isDark]
  );

  const openLesson = useCallback((l: Lesson) => setLesson(l), []);
  const exitLesson = useCallback(() => setLesson(null), []);
  const handleView = useCallback(
    (v: AppView) => {
      setView(v);
      if (v === 'practice') setLesson(null);
    },
    [setView]
  );
  const retryLesson = useCallback(() => reset({ repeat: true }), [reset]);

  const freeModeLabel = modeLabel(meta.mode, customLines);
  const wpmChart = results?.chart ?? [];

  const applyCustomLines = () => {
    const n = Math.max(5, Math.min(300, Math.floor(parseInt(customDraft, 10) || 30)));
    setCustomLines(n);
    setSettings((s) => ({ ...s, mode: 'custom' }));
    setCustomOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* header */}
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2 px-4 pb-2 pt-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-900 text-stone-50 shadow-sm dark:bg-zinc-100 dark:text-zinc-900">
            <Terminal size={15} strokeWidth={2.5} />
          </div>
          <div className="font-mono text-lg font-semibold tracking-tight text-stone-900 dark:text-zinc-100">
            codetype
            <span className="animate-pulse text-emerald-600 dark:text-emerald-400">
              _
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {/* conmutador práctica / aprender */}
          <nav
            aria-label={t('nav.practice')}
            className="flex items-center gap-0.5 rounded-xl border border-stone-200/70 bg-white/60 p-0.5 dark:border-white/10 dark:bg-zinc-900/60"
          >
            {(['practice', 'learn'] as const).map((v) => {
              const active = view === v;
              const Icon = v === 'practice' ? Keyboard : GraduationCap;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleView(v)}
                  aria-pressed={active}
                  className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-mono text-xs transition-colors ${
                    active
                      ? 'bg-stone-900 text-stone-50 shadow-sm dark:bg-zinc-100 dark:text-zinc-900'
                      : 'text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon size={12} />
                  <span className="hidden sm:inline">
                    {v === 'practice' ? t('nav.practice') : t('nav.learn')}
                  </span>
                </button>
              );
            })}
          </nav>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t('settings.title')}
            title={t('settings.title')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-900/5 hover:text-stone-900 dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-100"
          >
            <SettingsIcon size={15} />
          </button>
          <button
            type="button"
            onClick={() => {
              setTheme(isDark ? 'light' : 'dark');
              window.setTimeout(() => inputRef.current?.focus(), 0);
            }}
            aria-label={isDark ? 'cambiar a modo claro' : 'cambiar a modo oscuro'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-900/5 hover:text-stone-900 dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-100"
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4">
        {/* ── aprender: catálogo de lecciones ─────────────────────────────── */}
        {view === 'learn' && !lesson && (
          <PanelBoundary label="learn" onReset={() => setLesson(null)}>
            <LearnView
              t={t}
              locale={locale}
              learnLang={learnLang}
              onLangChange={setLearnLang}
              lessons={curriculum}
              progress={progress}
              onSelect={openLesson}
            />
          </PanelBoundary>
        )}

        {/* ── aprender: lección activa ────────────────────────────────────── */}
        {view === 'learn' && lesson && (
          <>
            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={exitLesson}
                className="flex h-8 items-center gap-1 rounded-lg px-2 font-mono text-xs text-stone-500 transition-colors hover:bg-stone-900/5 hover:text-stone-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
              >
                <ChevronLeft size={14} />
                {t('learn.back')}
              </button>
              <div className="flex items-center gap-2 font-mono text-[11px] text-stone-400 dark:text-zinc-500">
                <span className="rounded-full border border-stone-200/80 px-2 py-0.5 uppercase tracking-[0.16em] dark:border-white/10">
                  {t(`learn.level.${lesson.level}`)}
                </span>
                <span className="tabular-nums">
                  {String(lesson.order).padStart(2, '0')}/{curriculum.length}
                </span>
              </div>
            </div>

            {/* concepto: aprender mientras escribes */}
            <div
              role="note"
              className="mt-3 rounded-xl border-l-2 border-emerald-600/70 bg-white/70 px-4 py-3 dark:border-emerald-400/70 dark:bg-zinc-900/60"
            >
              <div className="flex gap-2.5">
                <BookOpen
                  size={14}
                  aria-hidden
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <div className="min-w-0">
                  <div className="text-[9px] uppercase tracking-[0.22em] text-stone-400 dark:text-zinc-500">
                    {t('learn.concept')}
                  </div>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-stone-700 dark:text-zinc-200">
                    {lesson.concept[locale]}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ── práctica: toolbar ───────────────────────────────────────────── */}
        {view === 'practice' && (
          <div
            className={`flex flex-wrap items-center gap-2 transition-opacity duration-300 ${
              phase === 'running' ? 'opacity-40' : 'opacity-100'
            }`}
          >
            <div className="no-scrollbar flex min-w-[200px] flex-1 gap-1 overflow-x-auto py-1">
              <Chip
                active={settings.lang === 'random'}
                onClick={() => setSettings((s) => ({ ...s, lang: 'random' }))}
                title={t('toolbar.randomTitle')}
              >
                <Shuffle size={11} />
                {t('toolbar.random')}
              </Chip>
              {LANGUAGES.map((l) => (
                <Chip
                  key={l.id}
                  active={settings.lang === l.id}
                  onClick={() => setSettings((s) => ({ ...s, lang: l.id }))}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: l.dot }}
                  />
                  {l.label}
                </Chip>
              ))}
            </div>
            <div className="no-scrollbar flex max-w-full gap-1 overflow-x-auto py-1">
              {TIME_MODES.map((m) => (
                <Chip
                  key={m.id}
                  active={settings.mode === m.id}
                  onClick={() => setSettings((s) => ({ ...s, mode: m.id }))}
                >
                  {m.label}
                </Chip>
              ))}
              <div
                aria-hidden
                className="mx-1 h-4 w-px self-center bg-stone-200 dark:bg-white/10"
              />
              {LINE_MODES.map((m) => (
                <Chip
                  key={m.id}
                  active={settings.mode === m.id}
                  onClick={() => setSettings((s) => ({ ...s, mode: m.id }))}
                  title={t('toolbar.linesTitle')}
                >
                  {m.label}
                </Chip>
              ))}
              <Popover
                open={customOpen}
                onOpenChange={(open) => {
                  setCustomOpen(open);
                  if (open) setCustomDraft(String(customLines));
                }}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-pressed={settings.mode === 'custom'}
                    title={t('toolbar.custom')}
                    className={`flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 font-mono text-xs transition-colors ${
                      settings.mode === 'custom'
                        ? 'bg-stone-900 text-stone-50 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'text-stone-500 hover:bg-stone-900/5 hover:text-stone-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100'
                    }`}
                  >
                    <PencilLine size={11} />
                    {settings.mode === 'custom' ? `${customLines}L` : ''}
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-52 rounded-xl p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400 dark:text-zinc-500">
                    {t('toolbar.linesTitle')}
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={5}
                      max={300}
                      value={customDraft}
                      onChange={(e) => setCustomDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyCustomLines();
                        }
                      }}
                      aria-label={t('toolbar.linesTitle')}
                      className="h-8 font-mono text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={applyCustomLines}
                      className="h-8 px-3 font-mono text-xs"
                    >
                      {t('toolbar.apply')}
                    </Button>
                  </div>
                  <p className="mt-2 text-[10px] leading-snug text-stone-400 dark:text-zinc-500">
                    {t('toolbar.genTip')}
                  </p>
                </PopoverContent>
              </Popover>
              <button
                type="button"
                onClick={() => reset()}
                title={t('toolbar.newTest')}
                aria-label={t('toolbar.newTestAria')}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-900/5 hover:text-stone-900 dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-100"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>
        )}

        {/* stats en vivo + progreso (componente aislado: el reloj no toca la app) */}
        {!(view === 'learn' && !lesson) && (
          <LiveStats
            running={phase === 'running'}
            dur={dur}
            resetKey={core}
            getSnap={getSnap}
            onTimeUp={onTimeUp}
            onSample={onSample}
            labels={{
              wpm: t('stats.wpm'),
              acc: t('stats.acc'),
              time: t('stats.time'),
              elapsed: t('stats.elapsed'),
              errors: t('stats.errors'),
            }}
          />
        )}

        {/* tarjeta de papel */}
        {!(view === 'learn' && !lesson) && (
          <div
            onMouseDown={(e) => {
              // tap/clic en cualquier parte del editor = foco (y teclado móvil)
              const el = e.target as HTMLElement | null;
              if (el?.closest('button, a, input, textarea, [role="dialog"]'))
                return;
              e.preventDefault();
              inputRef.current?.focus();
            }}
            className="relative mt-3 rounded-2xl border border-stone-200/70 bg-white/85 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-16px_rgba(0,0,0,0.15)] dark:border-white/10 dark:bg-zinc-900/70"
          >
            <div className="flex items-center justify-between px-5 pb-1 pt-3.5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-stone-400 dark:text-zinc-500">
                <FileCode2 size={12} />
                <span>{meta.title || '…'}</span>
              </div>
              <div className="font-mono text-[11px] text-stone-300 dark:text-zinc-600">
                {langLabel(meta.lang)}
              </div>
            </div>
            <div className="px-2 pb-3 pt-1 sm:px-4">
              <PanelBoundary label="stage" onReset={() => reset()}>
              <AnimatePresence mode="wait" initial={false}>
                {!doc || !core ? (
                  <Skeleton key="skeleton" />
                ) : phase === 'done' && results ? (
                  <Results
                    key="results"
                    data={results}
                    chart={wpmChart}
                    best={best}
                    newRecord={newRecord}
                    langLabel={langLabel(meta.lang)}
                    modeLabel={freeModeLabel}
                    t={t}
                    variant={inLesson ? 'lesson' : 'free'}
                    lessonInfo={
                      inLesson && lessonResult
                        ? {
                            passed: lessonResult.passed,
                            hasNext: lessonResult.hasNext,
                            last: lessonResult.last,
                            lang: meta.lang,
                          }
                        : undefined
                    }
                    onNew={() => reset()}
                    onRepeat={retryLesson}
                    onNext={() => {
                      const list = curriculumRef.current;
                      const idx = list.findIndex((l) => l.id === lesson?.id);
                      const nxt = idx >= 0 ? list[idx + 1] : undefined;
                      if (nxt) setLesson(nxt);
                    }}
                    onExit={exitLesson}
                  />
                ) : (
                  <motion.div
                    key="stage"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  >
                    <TypingStage
                      doc={doc}
                      core={core}
                      showCaret={phase !== 'done'}
                      lang={meta.lang}
                      theme={codeTheme}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              </PanelBoundary>
            </div>

            {/* overlay de foco perdido */}
            {!focused && doc && phase !== 'done' && (
              <div
                onMouseDown={(e) => {
                  e.preventDefault();
                  inputRef.current?.focus();
                }}
                className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white/70 backdrop-blur-[2px] dark:bg-zinc-900/70"
              >
                <MousePointerClick
                  size={15}
                  className="text-stone-400 dark:text-zinc-500"
                />
                <span className="font-mono text-xs text-stone-500 dark:text-zinc-400">
                  {t('focus.click')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* guía de teclado con las manos (jugadores nuevos / modo manual) */}
        {!(view === 'learn' && !lesson) && doc && guideVisible && (
          <PanelBoundary label="guia-teclado">
            <KeyboardGuide t={t} locale={locale} core={core} />
          </PanelBoundary>
        )}

        {/* explicaciones al pasar el cursor: hint de descubribilidad */}
        {!(view === 'learn' && !lesson) && core && phase !== 'done' && (
          <div className="mt-2 flex items-center gap-1.5 px-1">
            <Sparkles
              size={11}
              aria-hidden
              className="shrink-0 text-stone-400 dark:text-zinc-600"
            />
            <span className="text-[10.5px] leading-snug text-stone-400 dark:text-zinc-500">
              {t('hover.hint')}
            </span>
          </div>
        )}

        {/* lo que estás escribiendo: sintaxis nueva explicada al vuelo */}
        {!(view === 'learn' && !lesson) && (
          <AnimatePresence initial={false}>
            {core && phase !== 'done' && teach.hits.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="mt-3"
              >
                <div
                  role="note"
                  className="rounded-xl border-l-2 border-amber-500/70 bg-white/70 px-4 py-3 dark:border-amber-400/70 dark:bg-zinc-900/60"
                >
                  <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] text-stone-400 dark:text-zinc-500">
                    <BookMarked
                      size={11}
                      aria-hidden
                      className="text-amber-500 dark:text-amber-400"
                    />
                    {t('teach.title')}
                  </div>
                  {teach.hits.map((h) => (
                    <p
                      key={h.id}
                      className="mt-1 text-[13px] leading-relaxed text-stone-700 first:mt-1.5 dark:text-zinc-200"
                    >
                      {h.text[locale]}
                    </p>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* terminal de salida: se muestra al terminar el test */}
        {!(view === 'learn' && !lesson) && phase === 'done' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="mt-3"
          >
            <PanelBoundary label="terminal">
              <TerminalPanel
                run={termRun}
                command={`${meta.lang === 'python' ? 'python3' : meta.lang === 'javascript' ? 'node' : 'luau'} ${meta.title || 'program'}`}
                t={t}
                theme={codeTheme}
              />
            </PanelBoundary>
          </motion.div>
        )}

        {/* truco pro de la lección */}
        {inLesson && lesson && (
          <div role="note" className="mt-3 flex items-start gap-2 px-1">
            <Lightbulb
              size={13}
              aria-hidden
              className="mt-0.5 shrink-0 text-amber-500 dark:text-amber-400"
            />
            <p className="text-[11px] leading-relaxed text-stone-500 dark:text-zinc-400">
              <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-stone-400 dark:text-zinc-500">
                {t('learn.tip')} ·{' '}
              </span>
              {lesson.tip[locale]}
            </p>
          </div>
        )}

        {/* atajos */}
        {view === 'learn' && !lesson ? null : (
          <div className="mt-3 hidden flex-wrap items-center justify-center gap-4 text-[11px] text-stone-400 sm:flex dark:text-zinc-500">
            <span>
              <Kbd>tab</Kbd>{' '}
              {inLesson ? t('res.retryLesson') : t('hints.tabNew')}
            </span>
            <span>
              <Kbd>esc</Kbd>{' '}
              {inLesson ? t('learn.back') : t('hints.escRepeat')}
            </span>
            <span>
              <Kbd>ctrl</Kbd> + <Kbd>⌫</Kbd> {t('hints.ctrlWord')}
            </span>
            <span className="text-stone-300 dark:text-zinc-600">
              · {t('hints.indent')}
              {autoPairs ? ` · ${t('hints.pairs')}` : ''}
            </span>
          </div>
        )}
        {view === 'learn' && !lesson ? null : (
          <p className="mt-3 text-center text-[11px] text-stone-400 sm:hidden dark:text-zinc-500">
            {t('hints.mobile')}
          </p>
        )}
      </main>

      {/* footer */}
      <footer className="mt-auto border-t border-stone-200/60 pb-[calc(0.9rem+env(safe-area-inset-bottom))] pt-3.5 dark:border-white/5">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-between gap-1.5 px-4 text-[11px] text-stone-400 sm:flex-row dark:text-zinc-500">
          <div className="flex items-center gap-1.5 font-mono">
            <Terminal size={11} />
            <span>codetype_</span>
            <span className="text-stone-300 dark:text-zinc-600">
              · {t('footer.tagline')}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-stone-300 dark:text-zinc-600">
            <span>{t('footer.formula')}</span>
            <a
              href="https://github.com/namecode51x/Programming-Typing/archive/refs/heads/main.zip"
              download="Programming-Typing-main.zip"
              className="flex items-center gap-1 text-stone-400 underline-offset-2 transition-colors hover:text-emerald-600 hover:underline dark:text-zinc-500 dark:hover:text-emerald-400"
            >
              <Download size={11} aria-hidden />
              {t('footer.source')}
            </a>
          </div>
        </div>
      </footer>

      {/* ajustes */}
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        t={t}
        onResetAll={() => {
          clearAllProgress();
          // clearActivity dispara la invalidación propia del heatmap (bump de
          // versión → el grafo se vacía al instante, sin recargar)
          clearActivity();
          setProgressTick((x) => x + 1);
          setBest(null);
          setNewRecord(false);
        }}
      />

      {/* input oculto para teclado móvil / foco. El manejo de beforeinput
          vive en el LISTENER NATIVO de arriba (React 19 no delega ese evento). */}
      <input
        ref={inputRef}
        type="text"
        data-ct-input
        aria-label={t('focus.aria')}
        className="pointer-events-none fixed left-0 top-0 h-px w-1 opacity-0"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        onBlur={() => setFocused(false)}
        onFocus={() => setFocused(true)}
      />
    </div>
  );
}
