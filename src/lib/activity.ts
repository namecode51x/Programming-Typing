// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — actividad diaria del usuario (estilo grafo de GitHub).
//
// Registra por DÍA LOCAL: caracteres escritos (tests completados), tests y
// segundos de práctica. Todo vive en localStorage con BLINDAJE total: si el
// almacenamiento no está disponible, está corrupto o tiene datos inválidos,
// se ignora/devuelve vacío — JAMÁS puede romper el render ni el motor.
// ─────────────────────────────────────────────────────────────────────────────

export type ActivityDay = {
  /** caracteres correctos+incorrectos+auto escritos en tests completados */
  chars: number;
  /** tests completados (modo libre + lecciones) */
  tests: number;
  /** segundos de práctica acumulados */
  sec: number;
};

export type ActivityMap = Record<string, ActivityDay>;

const KEY = 'codetype:activity:v1';

/** Fecha de hoy (local, NO UTC) como clave YYYY-MM-DD estable. */
export function todayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Valida un registro de un día; devuelve null si es basura. */
function sanitizeDay(raw: unknown): ActivityDay | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  const num = (v: unknown): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0
      ? Math.floor(v)
      : 0;
  const chars = num(p.chars);
  const tests = num(p.tests);
  const sec = num(p.sec);
  if (chars === 0 && tests === 0 && sec === 0) return null;
  return { chars, tests, sec };
}

/** Carga y valida TODO el mapa de actividad. Nunca lanza. */
export function loadActivity(): ActivityMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const obj: unknown = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return {};
    const src = obj as Record<string, unknown>;
    const out: ActivityMap = {};
    for (const k of Object.keys(src)) {
      // solo claves con forma de fecha; el resto se descarta
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
      const day = sanitizeDay(src[k]);
      if (day) out[k] = day;
    }
    return out;
  } catch {
    return {};
  }
}

/** Suma actividad de hoy. Nunca lanza (almacenamiento opcional). */
export function recordActivity(delta: {
  chars?: number;
  tests?: number;
  sec?: number;
}): void {
  if (typeof window === 'undefined') return;
  try {
    const all = loadActivity();
    const k = todayKey();
    const cur = all[k] ?? { chars: 0, tests: 0, sec: 0 };
    all[k] = {
      chars: cur.chars + Math.max(0, Math.floor(delta.chars ?? 0)),
      tests: cur.tests + Math.max(0, Math.floor(delta.tests ?? 0)),
      sec: cur.sec + Math.max(0, delta.sec ?? 0),
    };
    window.localStorage.setItem(KEY, JSON.stringify(all));
    bumpVersion();
  } catch {
    // almacenamiento no disponible: la actividad es un extra, se ignora
  }
}

/** Borra la actividad (usado por "eliminar datos" en ajustes). */
export function clearActivity(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(KEY);
    bumpVersion();
  } catch {
    // ignorar
  }
}

// ── suscripción external-store (useSyncExternalStore) ───────────────────────
// La Agregación (totales, racha, semanas) se recalcula SOLO cuando la versión
// cambia: el resto de renders devuelven el MISMO objeto cacheado (estable).

let version = 0;
const listeners = new Set<() => void>();

function bumpVersion(): void {
  version += 1;
  listeners.forEach((l) => l());
}

/** invalida la cache al ver cambios desde OTRA pestaña */
function onStorage(e: StorageEvent): void {
  if (e.key === KEY) bumpVersion();
}

let storageBound = false;
function ensureStorageListener(): void {
  if (storageBound || typeof window === 'undefined') return;
  storageBound = true;
  window.addEventListener('storage', onStorage);
}

export function subscribeActivity(onChange: () => void): () => void {
  ensureStorageListener();
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function activityVersion(): number {
  return version;
}

// ── agregación para el heatmap ───────────────────────────────────────────────

export type HeatCell = {
  date: string; // YYYY-MM-DD
  /** -1 = día futuro (última semana incompleta) */
  chars: number;
  tests: number;
  sec: number;
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
};

export type HeatStats = {
  weeks: HeatCell[][]; // columnas de semanas, 7 filas (dom..sáb)
  totalChars: number;
  totalTests: number;
  activeDays: number;
  streak: number; // racha actual de días (hoy cuenta si hay actividad)
};

export const EMPTY_STATS: HeatStats = {
  weeks: [],
  totalChars: 0,
  totalTests: 0,
  activeDays: 0,
  streak: 0,
};

/** nivel 0..4 según caracteres del día (umbrales fijos, estilo GitHub) */
function levelOf(chars: number): HeatCell['level'] {
  if (chars <= 0) return 0;
  if (chars < 50) return 1;
  if (chars < 150) return 2;
  if (chars < 400) return 3;
  return 4;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** desplaza una clave YYYY-MM-DD n días (inmune a DST: parte de mediodía) */
function shiftKey(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const noon = new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0);
  return todayKey(new Date(noon.getTime() + n * DAY_MS));
}

/** Agregado completo del heatmap: últimas `weeks` semanas terminando hoy. */
export function computeStats(activity: ActivityMap, weeks = 26): HeatStats {
  const today = todayKey();
  // la primera columna arranca en domingo, `weeks-1` semanas atrás
  const [ty, tm, td] = today.split('-').map(Number);
  const todayNoon = new Date(ty, (tm ?? 1) - 1, td ?? 1, 12, 0, 0);
  const daysToSunday = todayNoon.getDay(); // 0=dom … 6=sáb
  const firstNoon = new Date(
    todayNoon.getTime() - (weeks - 1) * 7 * DAY_MS - daysToSunday * DAY_MS
  );

  const grid: HeatCell[][] = [];
  let totalChars = 0;
  let totalTests = 0;
  let activeDays = 0;

  for (let i = 0; i < weeks * 7; i++) {
    const w = Math.floor(i / 7);
    const date = shiftKey(todayKey(firstNoon), i);
    const future = date > today;
    if (future) {
      grid[w] = grid[w] ?? [];
      grid[w].push({ date, chars: -1, tests: 0, sec: 0, level: 0, future });
      continue;
    }
    const day = activity[date];
    const chars = day?.chars ?? 0;
    grid[w] = grid[w] ?? [];
    grid[w].push({
      date,
      chars,
      tests: day?.tests ?? 0,
      sec: day?.sec ?? 0,
      level: levelOf(chars),
      future,
    });
    if (chars > 0) {
      totalChars += chars;
      totalTests += day?.tests ?? 0;
      activeDays += 1;
    }
  }

  // racha actual: desde hoy hacia atrás (hoy sin actividad no la corta:
  // la racha sigue viva si ayer hubo — igual que GitHub)
  let streak = 0;
  let cursor = activity[today]?.chars ? today : shiftKey(today, -1);
  while (activity[cursor]?.chars) {
    streak += 1;
    cursor = shiftKey(cursor, -1);
  }

  return { weeks: grid, totalChars, totalTests, activeDays, streak };
}
