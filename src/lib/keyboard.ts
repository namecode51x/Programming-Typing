// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — distribuciones de teclado físicas (guía para nuevos).
//
// Datos verificados contra las tablas de estados Shift/AltGr de Windows
// (kbdlayout.info → KLID 0000040a "Spanish", 0000080a "Latin American", y
// US ANSI estándar): cada tecla declara su carácter base, con Shift y con
// AltGr. La guía NO inventa: si un carácter no está en la distribución, no
// se resalta nada y el texto lo dice.
//
// finger = dedo estándar de mecanografía (lp/lr/lm/li = meñique/anular/
// corazón/índice izquierdos; rp… = derechos; th = pulgar, espacio).
// ─────────────────────────────────────────────────────────────────────────────

export type KeyboardLayoutId = 'es' | 'latam' | 'us';

export type KgFinger = 'lp' | 'lr' | 'lm' | 'li' | 'ri' | 'rm' | 'rr' | 'rp' | 'th';

/** tecla modificadora destacable (para resaltar Shift/AltGr/Enter…) */
export type KgSpecial = 'enter' | 'tab' | 'space' | 'shift' | 'altgr' | 'caps' | 'ctrl' | 'alt' | 'mod';

export type KgKey = {
  /** id estable dentro del layout (para refs del DOM) */
  id: string;
  /** carácter que escribe sin modificar */
  base?: string;
  /** carácter con Shift */
  shift?: string;
  /** carácter con AltGr (Ctrl+Alt) */
  alt?: string;
  /** etiqueta grande si no coincide con `base` (Tab, Enter, Caps…) */
  label?: string;
  /** ancho en unidades de tecla (1 por defecto) */
  w?: number;
  /** dedo estándar */
  finger: KgFinger;
  special?: KgSpecial;
  /** para Shift: qué mano */
  side?: 'l' | 'r';
};

export type KgLayout = {
  id: KeyboardLayoutId;
  /** nombre corto para el selector */
  short: string;
  rows: KgKey[][];
};

const K = (
  id: string,
  base: string | undefined,
  shift: string | undefined,
  alt: string | undefined,
  finger: KgFinger,
  extra?: Partial<KgKey>
): KgKey => ({ id, base, shift, alt, finger, ...extra });

// ── España (ISO 105, KLID 0000040a) ──────────────────────────────────────
const ES_ROWS: KgKey[][] = [
  [
    K('oem5', 'º', 'ª', '\\', 'lp'),
    K('d1', '1', '!', '|', 'lp'),
    K('d2', '2', '"', '@', 'lr'),
    K('d3', '3', '·', '#', 'lm'),
    K('d4', '4', '$', '~', 'li'),
    K('d5', '5', '%', '€', 'li'),
    K('d6', '6', '&', '¬', 'ri'),
    K('d7', '7', '/', undefined, 'ri'),
    K('d8', '8', '(', undefined, 'rm'),
    K('d9', '9', ')', undefined, 'rr'),
    K('d0', '0', '=', undefined, 'rp'),
    K("oem4", "'", '?', undefined, 'rp'),
    K('oem6', '¡', '¿', undefined, 'rp'),
    K('bksp', undefined, undefined, undefined, 'rp', { w: 2, label: '⌫', special: 'mod' }),
  ],
  [
    K('tab', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'tab', special: 'tab' }),
    K('q', 'q', 'Q', undefined, 'lp'),
    K('w', 'w', 'W', undefined, 'lr'),
    K('e', 'e', 'E', undefined, 'lm'),
    K('r', 'r', 'R', undefined, 'li'),
    K('t', 't', 'T', undefined, 'li'),
    K('y', 'y', 'Y', undefined, 'ri'),
    K('u', 'u', 'U', undefined, 'ri'),
    K('i', 'i', 'I', undefined, 'rm'),
    K('o', 'o', 'O', undefined, 'rr'),
    K('p', 'p', 'P', undefined, 'rp'),
    K('oem1', '`', '^', '[', 'rp'),
    K('plus', '+', '*', ']', 'rp'),
    K('enter', undefined, undefined, undefined, 'rp', { w: 1.5, label: 'enter', special: 'enter' }),
  ],
  [
    K('caps', undefined, undefined, undefined, 'lp', { w: 1.75, label: 'caps', special: 'caps' }),
    K('a', 'a', 'A', undefined, 'lp'),
    K('s', 's', 'S', undefined, 'lr'),
    K('d', 'd', 'D', undefined, 'lm'),
    K('f', 'f', 'F', undefined, 'li'),
    K('g', 'g', 'G', undefined, 'li'),
    K('h', 'h', 'H', undefined, 'ri'),
    K('j', 'j', 'J', undefined, 'ri'),
    K('k', 'k', 'K', undefined, 'rm'),
    K('l', 'l', 'L', undefined, 'rr'),
    K('oem3', 'ñ', 'Ñ', undefined, 'rp'),
    K('oem2', 'ç', 'Ç', '}', 'rp'),
    K('oem7', '´', '¨', '{', 'rp'),
  ],
  [
    K('iso-lt', '<', '>', undefined, 'lp', { w: 1.25 }),
    K('shift-l', undefined, undefined, undefined, 'lp', { w: 2, label: 'shift', special: 'shift', side: 'l' }),
    K('z', 'z', 'Z', undefined, 'lp'),
    K('x', 'x', 'X', undefined, 'lr'),
    K('c', 'c', 'C', undefined, 'lm'),
    K('v', 'v', 'V', undefined, 'li'),
    K('b', 'b', 'B', undefined, 'li'),
    K('n', 'n', 'N', undefined, 'ri'),
    K('m', 'm', 'M', undefined, 'ri'),
    K('comma', ',', ';', undefined, 'rm'),
    K('period', '.', ':', undefined, 'rr'),
    K('minus', '-', '_', undefined, 'rp'),
    K('shift-r', undefined, undefined, undefined, 'rp', { w: 2.25, label: 'shift', special: 'shift', side: 'r' }),
  ],
  [
    K('ctrl-l', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'ctrl', special: 'ctrl' }),
    K('alt-l', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'alt', special: 'alt' }),
    K('space', ' ', undefined, undefined, 'th', { w: 6.5, label: 'espacio', special: 'space' }),
    K('altgr', undefined, undefined, undefined, 'rp', { w: 1.5, label: 'alt gr', special: 'altgr' }),
    K('ctrl-r', undefined, undefined, undefined, 'rp', { w: 1.5, label: 'ctrl', special: 'ctrl' }),
  ],
];

// ── Latinoamérica (ISO 105, KLID 0000080a) ───────────────────────────────
const LATAM_ROWS: KgKey[][] = [
  [
    K('oem5', '|', '°', '¬', 'lp'),
    K('d1', '1', '!', undefined, 'lp'),
    K('d2', '2', '"', undefined, 'lr'),
    K('d3', '3', '#', undefined, 'lm'),
    K('d4', '4', '$', undefined, 'li'),
    K('d5', '5', '%', undefined, 'li'),
    K('d6', '6', '&', undefined, 'ri'),
    K('d7', '7', '/', undefined, 'ri'),
    K('d8', '8', '(', undefined, 'rm'),
    K('d9', '9', ')', undefined, 'rr'),
    K('d0', '0', '=', undefined, 'rp'),
    K("oem4", "'", '?', '\\', 'rp'),
    K('oem6', '¿', '¡', undefined, 'rp'),
    K('bksp', undefined, undefined, undefined, 'rp', { w: 2, label: '⌫', special: 'mod' }),
  ],
  [
    K('tab', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'tab', special: 'tab' }),
    K('q', 'q', 'Q', undefined, 'lp'),
    K('w', 'w', 'W', undefined, 'lr'),
    K('e', 'e', 'E', undefined, 'lm'),
    K('r', 'r', 'R', undefined, 'li'),
    K('t', 't', 'T', undefined, 'li'),
    K('y', 'y', 'Y', undefined, 'ri'),
    K('u', 'u', 'U', undefined, 'ri'),
    K('i', 'i', 'I', undefined, 'rm'),
    K('o', 'o', 'O', undefined, 'rr'),
    K('p', 'p', 'P', undefined, 'rp'),
    K('oem1', '´', '¨', undefined, 'rp'),
    K('plus', '+', '*', '~', 'rp'),
    K('enter', undefined, undefined, undefined, 'rp', { w: 1.5, label: 'enter', special: 'enter' }),
  ],
  [
    K('caps', undefined, undefined, undefined, 'lp', { w: 1.75, label: 'caps', special: 'caps' }),
    K('a', 'a', 'A', undefined, 'lp'),
    K('s', 's', 'S', undefined, 'lr'),
    K('d', 'd', 'D', undefined, 'lm'),
    K('f', 'f', 'F', undefined, 'li'),
    K('g', 'g', 'G', undefined, 'li'),
    K('h', 'h', 'H', undefined, 'ri'),
    K('j', 'j', 'J', undefined, 'ri'),
    K('k', 'k', 'K', undefined, 'rm'),
    K('l', 'l', 'L', undefined, 'rr'),
    K('oem3', 'ñ', 'Ñ', undefined, 'rp'),
    K('oem7', '{', '[', '^', 'rp'),
    K('oem2', '}', ']', '`', 'rp'),
  ],
  [
    K('iso-lt', '<', '>', undefined, 'lp', { w: 1.25 }),
    K('shift-l', undefined, undefined, undefined, 'lp', { w: 2, label: 'shift', special: 'shift', side: 'l' }),
    K('z', 'z', 'Z', undefined, 'lp'),
    K('x', 'x', 'X', undefined, 'lr'),
    K('c', 'c', 'C', undefined, 'lm'),
    K('v', 'v', 'V', undefined, 'li'),
    K('b', 'b', 'B', undefined, 'li'),
    K('n', 'n', 'N', undefined, 'ri'),
    K('m', 'm', 'M', undefined, 'ri'),
    K('comma', ',', ';', undefined, 'rm'),
    K('period', '.', ':', undefined, 'rr'),
    K('minus', '-', '_', undefined, 'rp'),
    K('shift-r', undefined, undefined, undefined, 'rp', { w: 2.25, label: 'shift', special: 'shift', side: 'r' }),
  ],
  [
    K('ctrl-l', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'ctrl', special: 'ctrl' }),
    K('alt-l', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'alt', special: 'alt' }),
    K('space', ' ', undefined, undefined, 'th', { w: 6.5, label: 'espacio', special: 'space' }),
    K('altgr', undefined, undefined, undefined, 'rp', { w: 1.5, label: 'alt gr', special: 'altgr' }),
    K('ctrl-r', undefined, undefined, undefined, 'rp', { w: 1.5, label: 'ctrl', special: 'ctrl' }),
  ],
];

// ── US (ANSI QWERTY) ─────────────────────────────────────────────────────
const US_ROWS: KgKey[][] = [
  [
    K('grave', '`', '~', undefined, 'lp'),
    K('d1', '1', '!', undefined, 'lp'),
    K('d2', '2', '@', undefined, 'lr'),
    K('d3', '3', '#', undefined, 'lm'),
    K('d4', '4', '$', undefined, 'li'),
    K('d5', '5', '%', undefined, 'li'),
    K('d6', '6', '^', undefined, 'ri'),
    K('d7', '7', '&', undefined, 'ri'),
    K('d8', '8', '*', undefined, 'rm'),
    K('d9', '9', '(', undefined, 'rr'),
    K('d0', '0', ')', undefined, 'rp'),
    K('minus', '-', '_', undefined, 'rp'),
    K('equal', '=', '+', undefined, 'rp'),
    K('bksp', undefined, undefined, undefined, 'rp', { w: 2, label: '⌫', special: 'mod' }),
  ],
  [
    K('tab', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'tab', special: 'tab' }),
    K('q', 'q', 'Q', undefined, 'lp'),
    K('w', 'w', 'W', undefined, 'lr'),
    K('e', 'e', 'E', undefined, 'lm'),
    K('r', 'r', 'R', undefined, 'li'),
    K('t', 't', 'T', undefined, 'li'),
    K('y', 'y', 'Y', undefined, 'ri'),
    K('u', 'u', 'U', undefined, 'ri'),
    K('i', 'i', 'I', undefined, 'rm'),
    K('o', 'o', 'O', undefined, 'rr'),
    K('p', 'p', 'P', undefined, 'rp'),
    K('bracket-l', '[', '{', undefined, 'rp'),
    K('bracket-r', ']', '}', undefined, 'rp'),
    K('backslash', '\\', '|', undefined, 'rp', { w: 1.5 }),
  ],
  [
    K('caps', undefined, undefined, undefined, 'lp', { w: 1.75, label: 'caps', special: 'caps' }),
    K('a', 'a', 'A', undefined, 'lp'),
    K('s', 's', 'S', undefined, 'lr'),
    K('d', 'd', 'D', undefined, 'lm'),
    K('f', 'f', 'F', undefined, 'li'),
    K('g', 'g', 'G', undefined, 'li'),
    K('h', 'h', 'H', undefined, 'ri'),
    K('j', 'j', 'J', undefined, 'ri'),
    K('k', 'k', 'K', undefined, 'rm'),
    K('l', 'l', 'L', undefined, 'rr'),
    K('semicolon', ';', ':', undefined, 'rp'),
    K("quote", "'", '"', undefined, 'rp'),
    K('enter', undefined, undefined, undefined, 'rp', { w: 2.25, label: 'enter', special: 'enter' }),
  ],
  [
    K('shift-l', undefined, undefined, undefined, 'lp', { w: 2.25, label: 'shift', special: 'shift', side: 'l' }),
    K('z', 'z', 'Z', undefined, 'lp'),
    K('x', 'x', 'X', undefined, 'lr'),
    K('c', 'c', 'C', undefined, 'lm'),
    K('v', 'v', 'V', undefined, 'li'),
    K('b', 'b', 'B', undefined, 'li'),
    K('n', 'n', 'N', undefined, 'ri'),
    K('m', 'm', 'M', undefined, 'ri'),
    K('comma', ',', '<', undefined, 'rm'),
    K('period', '.', '>', undefined, 'rr'),
    K('slash', '/', '?', undefined, 'rp'),
    K('shift-r', undefined, undefined, undefined, 'rp', { w: 2.75, label: 'shift', special: 'shift', side: 'r' }),
  ],
  [
    K('ctrl-l', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'ctrl', special: 'ctrl' }),
    K('alt-l', undefined, undefined, undefined, 'lp', { w: 1.5, label: 'alt', special: 'alt' }),
    K('space', ' ', undefined, undefined, 'th', { w: 6.5, label: 'espacio', special: 'space' }),
    K('altgr', undefined, undefined, undefined, 'rp', { w: 1.5, label: 'alt', special: 'altgr' }),
    K('ctrl-r', undefined, undefined, undefined, 'rp', { w: 1.5, label: 'ctrl', special: 'ctrl' }),
  ],
];

export const KEYBOARD_LAYOUTS: Record<KeyboardLayoutId, KgLayout> = {
  es: { id: 'es', short: 'ES', rows: ES_ROWS },
  latam: { id: 'latam', short: 'LatAm', rows: LATAM_ROWS },
  us: { id: 'us', short: 'US', rows: US_ROWS },
};

export const KEYBOARD_LAYOUT_IDS: readonly KeyboardLayoutId[] = [
  'es',
  'latam',
  'us',
];

export function isKeyboardLayoutId(v: unknown): v is KeyboardLayoutId {
  return typeof v === 'string' && (KEYBOARD_LAYOUT_IDS as readonly string[]).includes(v);
}

/** a dónde pulsar para producir un carácter: tecla + Shift + AltGr */
export type KgTarget = {
  key: KgKey;
  shift: boolean;
  alt: boolean;
};

const LOOKUPS: Partial<Record<KeyboardLayoutId, Map<string, KgTarget>>> = {};

/** Mapa carácter → tecla por distribución (cacheado; los datos son estáticos) */
export function charLookup(layout: KeyboardLayoutId): Map<string, KgTarget> {
  const cached = LOOKUPS[layout];
  if (cached) return cached;
  const map = new Map<string, KgTarget>();
  for (const row of KEYBOARD_LAYOUTS[layout].rows) {
    for (const key of row) {
      if (key.base && !map.has(key.base)) {
        map.set(key.base, { key, shift: false, alt: false });
      }
      if (key.shift && !map.has(key.shift)) {
        map.set(key.shift, { key, shift: true, alt: false });
      }
      if (key.alt && !map.has(key.alt)) {
        map.set(key.alt, { key, shift: false, alt: true });
      }
    }
  }
  LOOKUPS[layout] = map;
  return map;
}

/** Resuelve el carácter a pulsar (maneja mayúsculas, Enter, Tab y espacio) */
export function resolveChar(ch: string, layout: KeyboardLayoutId): KgTarget | null {
  if (ch === '\n') {
    for (const row of KEYBOARD_LAYOUTS[layout].rows) {
      const k = row.find((x) => x.special === 'enter');
      if (k) return { key: k, shift: false, alt: false };
    }
    return null;
  }
  if (ch === '\t') {
    for (const row of KEYBOARD_LAYOUTS[layout].rows) {
      const k = row.find((x) => x.special === 'tab');
      if (k) return { key: k, shift: false, alt: false };
    }
    return null;
  }
  const map = charLookup(layout);
  const direct = map.get(ch);
  if (direct) return direct;
  // mayúscula sin entrada propia (A-Z, Ñ): misma tecla + Shift
  const lower = ch.toLowerCase();
  if (lower !== ch) {
    const base = map.get(lower);
    if (base) return { ...base, shift: true };
  }
  return null;
}

/** nombre i18n del dedo: clave guide.finger.* */
export const FINGER_KEY: Record<KgFinger, string> = {
  lp: 'guide.pinky',
  lr: 'guide.ring',
  lm: 'guide.middle',
  li: 'guide.index',
  ri: 'guide.index',
  rm: 'guide.middle',
  rr: 'guide.ring',
  rp: 'guide.pinky',
  th: 'guide.thumb',
};

export function fingerSide(f: KgFinger): 'l' | 'r' | null {
  if (f === 'th') return null;
  return f.startsWith('l') ? 'l' : 'r';
}
