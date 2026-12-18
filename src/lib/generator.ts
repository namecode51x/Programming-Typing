// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — generador procedural de programas (tests infinitos)
// Cada llamada produce un mini-programa nuevo, coherente y con exactamente
// `targetLines` líneas. python/luau/javascript emiten SOLO el subconjunto que
// src/lib/runtime ejecuta (ver contrato en worklog / Task 4-b).
// ─────────────────────────────────────────────────────────────────────────────

import type { LangId } from './snippets';

export type GeneratedProgram = { code: string; file: string };

// ── RNG determinista (mulberry32) ────────────────────────────────────────

type Rng = () => number;

function makeRng(seed?: number): Rng {
  let s = (seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  if (s === 0) s = 0x9e3779b9;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: Rng, arr: readonly T[]): T =>
  arr[Math.floor(r() * arr.length)];
const int = (r: Rng, a: number, b: number): number =>
  a + Math.floor(r() * (b - a + 1));
const chance = (r: Rng, p: number): boolean => r() < p;
function shuffle<T>(r: Rng, arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Temas (bancos de palabras en inglés, todo ASCII) ─────────────────────────

type Theme = {
  file: string; // base del nombre de archivo
  nouns: string[]; // palabras para identificadores y claves
  items: string[]; // literales de cadena
  msgs: string[]; // mensajes de print
};

const THEMES: Theme[] = [
  {
    file: 'arcade',
    nouns: ['score', 'combo', 'lives', 'bonus', 'round', 'streak'],
    items: ['neo', 'flash', 'ghost', 'pixel', 'storm', 'viper'],
    msgs: ['score now', 'combo x', 'game over', 'new high', 'round up'],
  },
  {
    file: 'coin_shop',
    nouns: ['coins', 'price', 'total', 'cart', 'wallet', 'cost'],
    items: ['sword', 'shield', 'potion', 'ring', 'rope', 'helm'],
    msgs: ['purchase ok', 'coins left', 'cart total', 'need more', 'receipt'],
  },
  {
    file: 'trap_damage',
    nouns: ['damage', 'health', 'armor', 'strike', 'boss', 'shield'],
    items: ['spikes', 'lava', 'arrows', 'venom', 'hammer'],
    msgs: ['hit for', 'boss down', 'health now', 'blocked', 'critical'],
  },
  {
    file: 'inventory',
    nouns: ['bag', 'weight', 'slots', 'loot', 'gear', 'capacity'],
    items: ['rope', 'torch', 'map', 'key', 'apple', 'hammer'],
    msgs: ['packed', 'weight now', 'bag full', 'dropped', 'slots used'],
  },
  {
    file: 'race_laps',
    nouns: ['laps', 'speed', 'track', 'racer', 'fuel', 'time'],
    items: ['bolt', 'comet', 'flash', 'arrow', 'storm'],
    msgs: ['lap done', 'best time', 'race over', 'fuel low', 'final'],
  },
  {
    file: 'weather_log',
    nouns: ['temp', 'rain', 'wind', 'days', 'degrees', 'gust'],
    items: ['monday', 'friday', 'sunday', 'saturday'],
    msgs: ['temp today', 'rain total', 'wind peak', 'hot day', 'week avg'],
  },
  {
    file: 'task_list',
    nouns: ['tasks', 'done', 'pending', 'hours', 'focus', 'chores'],
    items: ['plants', 'desk', 'cat', 'book', 'run'],
    msgs: ['done today', 'still pending', 'hours left', 'all clear', 'next up'],
  },
  {
    file: 'pet_levels',
    nouns: ['level', 'xp', 'pet', 'energy', 'grow', 'power'],
    items: ['momo', 'zuko', 'appa', 'naga', 'pabu'],
    msgs: ['level up', 'xp gain', 'pet happy', 'energy low', 'now level'],
  },
  {
    file: 'library',
    nouns: ['books', 'shelf', 'pages', 'readers', 'title', 'loans'],
    items: ['dune', 'irex', 'hive', 'ember', 'martian'],
    msgs: ['checked out', 'shelf full', 'late by', 'most read', 'pages total'],
  },
  {
    file: 'rocket_fuel',
    nouns: ['fuel', 'thrust', 'height', 'burn', 'oxygen', 'stage'],
    items: ['engine', 'booster', 'lander', 'capsule'],
    msgs: ['burning', 'altitude now', 'fuel low', 'stage done', 'liftoff at'],
  },
  {
    file: 'garden',
    nouns: ['seeds', 'harvest', 'plots', 'water', 'crop', 'days'],
    items: ['carrot', 'potato', 'pumpkin', 'corn', 'tomato'],
    msgs: ['planted', 'harvest ready', 'water low', 'crop sold', 'plot count'],
  },
  {
    file: 'leaderboard',
    nouns: ['points', 'rank', 'wins', 'losses', 'streak', 'players'],
    items: ['noobking', 'codequeen', 'fastfox', 'bytebaron'],
    msgs: ['rank now', 'points total', 'win streak', 'season best', 'top spot'],
  },
];

// ── estado compartido de un programa ─────────────────────────────────────

type Ctx = {
  r: Rng;
  theme: Theme;
  used: Set<string>;
  ints: number[]; // enteros ya usados como literales (variedad)
  lastMsg?: string; // evita mensajes repetidos consecutivos
};

function ident(c: Ctx, base: string): string {
  let name = base;
  let n = 2;
  while (c.used.has(name)) {
    name = `${base}${n}`;
    n += 1;
  }
  c.used.add(name);
  return name;
}

function freshInt(c: Ctx, a: number, b: number): number {
  for (let i = 0; i < 12; i++) {
    const v = int(c.r, a, b);
    if (!c.ints.includes(v)) {
      c.ints.push(v);
      return v;
    }
  }
  return int(c.r, a, b);
}

const varName = (c: Ctx): string => pick(c.r, ['n', 'k', 'i', 'x', 'v', 'w']);

// claves cortas para diccionarios/objetos (evita líneas > 68 columnas)
function shortKeys(c: Ctx, count: number): string[] {
  const pool = c.theme.items.filter((s) => /^[a-z]+$/.test(s) && s.length <= 9);
  const mixed = [...pool, ...c.theme.nouns];
  const keys: string[] = [];
  for (const k of shuffle(c.r, mixed)) {
    if (!keys.includes(k)) keys.push(k);
    if (keys.length >= count) break;
  }
  return keys;
}

// ── tipos de secciones ───────────────────────────────────────────────────

type SecKind =
  | 'vars'
  | 'ifelse'
  | 'listloop'
  | 'dictloop'
  | 'func'
  | 'accum'
  | 'strings'
  | 'class'
  | 'roblox'
  | 'outro';

type Section = { kind: SecKind; n: number };

// rangos [min, max] de líneas por sección y lenguaje (sin separadores)
const RANGES: Record<SecKind, Record<'py' | 'lua' | 'js', [number, number]>> = {
  vars: { py: [2, 8], lua: [2, 8], js: [2, 8] },
  ifelse: { py: [5, 9], lua: [6, 10], js: [7, 11] },
  listloop: { py: [5, 8], lua: [6, 9], js: [6, 9] },
  dictloop: { py: [5, 8], lua: [6, 9], js: [6, 9] },
  func: { py: [4, 8], lua: [4, 8], js: [4, 8] },
  accum: { py: [6, 9], lua: [7, 10], js: [7, 10] },
  strings: { py: [2, 6], lua: [2, 6], js: [2, 6] },
  class: { py: [11, 13], lua: [99, 99], js: [13, 15] },
  roblox: { py: [99, 99], lua: [11, 13], js: [99, 99] },
  outro: { py: [1, 4], lua: [1, 4], js: [1, 4] },
};

const ELASTIC: SecKind[] = ['vars', 'outro']; // absorben cualquier resto

// ── planificador: elige secciones que suman EXACTAMENTE n líneas ─────

function flavor(lang: LangId): 'py' | 'lua' | 'js' | null {
  if (lang === 'python') return 'py';
  if (lang === 'luau') return 'lua';
  if (lang === 'javascript' || lang === 'typescript') return 'js';
  return null;
}

function planSections(c: Ctx, lang: LangId, total: number): Section[] {
  const f = flavor(lang);
  if (!f) return [];
  const allowClass =
    (lang === 'python' || lang === 'javascript' || lang === 'typescript') &&
    total >= 28;
  const allowRoblox = lang === 'luau' && total >= 24;

  const special: SecKind[] = [
    'ifelse',
    'listloop',
    'dictloop',
    'func',
    'accum',
    'strings',
  ];
  if (allowClass) special.push('class');
  if (allowRoblox) special.push('roblox');

  const want =
    total < 8
      ? 1
      : total < 15
        ? int(c.r, 1, 2)
        : total < 30
          ? int(c.r, 2, 3)
          : int(c.r, 3, 5);

  for (let attempt = 0; attempt < 100; attempt++) {
    const chosen = shuffle(c.r, special).slice(0, Math.min(want, special.length));
    const secs: Section[] = [];
    let left = total;
    let ok = true;
    for (const kind of chosen) {
      const [lo, hi] = RANGES[kind][f];
      if (lo >= 99) {
        ok = false;
        break;
      }
      const maxUse = Math.min(hi, left - 1); // deja al menos 1 para elástico
      if (maxUse < lo) {
        ok = false;
        break;
      }
      const n = int(c.r, lo, maxUse);
      secs.push({ kind, n });
      left -= n;
    }
    if (!ok) continue;
    // relleno elástico: vars/outro absorben el resto
    let guard = 0;
    while (left > 0 && guard < 60) {
      guard += 1;
      const kind = pick(c.r, ELASTIC);
      const [lo, hi] = RANGES[kind][f];
      const take = Math.min(hi, left);
      if (take < Math.min(lo, left)) break;
      secs.push({ kind, n: take });
      left -= take;
    }
    if (left !== 0) continue;
    if (secs.length === 0) continue;
    return secs.sort((a, b) => {
      const w = (k: SecKind) =>
        k === 'class' || k === 'roblox' ? 0 : k === 'func' ? 1 : k === 'outro' ? 3 : 2;
      return w(a.kind) - w(b.kind);
    });
  }
  // fallback garantizado: solo asignaciones + prints
  const secs: Section[] = [];
  if (total >= 2) {
    secs.push({ kind: 'vars', n: total - 1 });
    secs.push({ kind: 'outro', n: 1 });
  } else {
    secs.push({ kind: 'vars', n: total });
  }
  return secs;
}

// ── utilidades de valores ────────────────────────────────────────────────

const shortStr = (c: Ctx): string => pick(c.r, c.theme.items);

function printLine(c: Ctx, style: 'py' | 'lua' | 'js', who: string): string {
  const pool = c.theme.msgs.filter((m) => m !== c.lastMsg);
  const msg = pick(c.r, pool.length > 0 ? pool : c.theme.msgs);
  c.lastMsg = msg;
  if (style === 'py') return `print("${msg}", ${who})`;
  if (style === 'lua') return `print("${msg}", ${who})`;
  return `console.log("${msg}", ${who});`;
}

// ═════════════════════════════════════════════════════════════════════════
// EMISORES POR LENGUAJE — cada builder devuelve EXACTAMENTE n líneas válidas
// ═════════════════════════════════════════════════════════════════════════

type Builder = (c: Ctx, n: number) => string[];

function padPrints(
  c: Ctx,
  style: 'py' | 'lua' | 'js',
  who: string,
  lines: string[],
  n: number
): string[] {
  const out = [...lines];
  while (out.length < n) out.push(printLine(c, style, who));
  return out.slice(0, n);
}

// ── python ───────────────────────────────────────────────────────────────

const pyBuilders: Record<SecKind, Builder> = {
  vars: (c, n) => {
    const out: string[] = [];
    const main = ident(c, pick(c.r, c.theme.nouns));
    let v = freshInt(c, 5, 90);
    out.push(`${main} = ${v}`);
    let i = 1;
    while (out.length < n) {
      const doVar = i % 2 === 0 && n - out.length >= 2;
      if (doVar) {
        const other = ident(c, pick(c.r, c.theme.nouns));
        v = chance(c.r, 0.5) ? v + freshInt(c, 2, 15) : freshInt(c, 5, 90);
        out.push(`${other} = ${v}`);
      } else {
        out.push(printLine(c, 'py', main));
      }
      i += 1;
    }
    return out.slice(0, n);
  },
  ifelse: (c, n) => {
    const x = ident(c, pick(c.r, c.theme.nouns));
    const limit = freshInt(c, 25, 60);
    const half = Math.floor(limit / 2);
    const lines: string[] = [`local ${x} = ${freshInt(c, 10, 40)} * ${int(c.r, 2, 4)}`];
    lines[0] = `${x} = ${freshInt(c, 10, 40)} * ${int(c.r, 2, 4)}`;
    lines.push(`if ${x} > ${limit}:`);
    lines.push(`    print("${pick(c.r, c.theme.msgs)}", ${x})`);
    const extras: string[] = [];
    if (n >= 7) {
      extras.push(`elif ${x} > ${half}:`);
      extras.push(`    print("${pick(c.r, c.theme.msgs)}", ${x} - ${limit})`);
    }
    extras.push('else:');
    extras.push(`    print("${pick(c.r, c.theme.msgs)}", ${limit} - ${x})`);
    // if(5) / elif(7) : cabe si n lo permite
    const useElif = n >= 7 && chance(c.r, 0.5);
    lines.push(...(useElif ? extras : extras.slice(extras.length - 2)));
    if (n > lines.length) lines.push(printLine(c, 'py', x));
    return lines.slice(0, n);
  },
  listloop: (c, n) => {
    const items = ident(c, pick(c.r, c.theme.nouns));
    const count = int(c.r, 3, 5);
    const vals = Array.from({ length: count }, () => freshInt(c, 2, 40));
    const total = ident(c, 'total');
    const lines = [
      `${items} = [${vals.join(', ')}]`,
      `${total} = 0`,
      `for item in ${items}:`,
      `    ${total} += item`,
      `print("${pick(c.r, c.theme.msgs)}", ${total})`,
    ];
    if (n > lines.length) lines.splice(4, 0, `    print("item", item)`);
    if (n > lines.length) lines.push(`print("count", len(${items}))`);
    if (n > lines.length) lines.push(`print("first", ${items}[0])`);
    return lines.slice(0, n);
  },
  dictloop: (c, n) => {
    const stock = ident(c, pick(c.r, c.theme.nouns));
    const keys = shortKeys(c, 3);
    const entries = keys.map((k) => `"${k}": ${freshInt(c, 3, 30)}`);
    const total = ident(c, 'total');
    const lines = [
      `${stock} = {${entries.join(', ')}}`,
      `${total} = 0`,
      `for key, value in ${stock}.items():`,
      `    ${total} += value`,
      `print("${pick(c.r, c.theme.msgs)}", ${total})`,
    ];
    if (n > lines.length) lines.push(`print("first", ${stock}["${keys[0]}"])`);
    if (n > lines.length) {
      lines.push(`${stock}["${keys[1]}"] = ${freshInt(c, 3, 30)}`);
    }
    if (n > lines.length) lines.push(`print("count", len(${stock}))`);
    return lines.slice(0, n);
  },
  func: (c, n) => {
    const fn = ident(c, pick(c.r, ['boost', 'apply', 'calc', 'check']));
    const arg = varName(c);
    const mult = int(c.r, 2, 5);
    const lines = [
      `def ${fn}(${arg}):`,
      `    return ${arg} * ${mult} + ${freshInt(c, 1, 9)}`,
      `print("${pick(c.r, c.theme.msgs)}", ${fn}(${freshInt(c, 10, 50)}))`,
      `result = ${fn}(${freshInt(c, 10, 50)})`,
      `print("result", result)`,
      `print("positive", result > 0)`,
      `print("doubled", ${fn}(result))`,
      `print("done")`,
    ];
    return lines.slice(0, n);
  },
  accum: (c, n) => {
    const fuel = ident(c, pick(c.r, c.theme.nouns));
    const steps = ident(c, pick(c.r, ['steps', 'jumps', 'ticks', 'turns']));
    const drop = freshInt(c, 8, 25);
    const floor = freshInt(c, 10, 30);
    const lines = [
      `${fuel} = ${freshInt(c, 80, 120)}`,
      `${steps} = 0`,
      `while ${fuel} > ${floor}:`,
      `    ${fuel} -= ${drop}`,
      `    ${steps} += 1`,
      `print("${pick(c.r, c.theme.msgs)}", ${steps}, ${fuel})`,
    ];
    if (n > lines.length) lines.push(`print("per step", ${drop})`);
    if (n > lines.length) lines.push(`print("start", ${fuel} + ${steps} * ${drop})`);
    if (n > lines.length) lines.push(`print("stopped", ${fuel} <= ${floor})`);
    return lines.slice(0, n);
  },
  strings: (c, n) => {
    const word = shortStr(c);
    const name = ident(c, pick(c.r, c.theme.nouns));
    const lines = [
      `${name} = "${word}"`,
      `print("${pick(c.r, c.theme.msgs)}", ${name}.upper())`,
      `print("lower", ${name}.lower())`,
      `print("len", len(${name}))`,
      `greet = "hello " + ${name}`,
      `print(greet)`,
    ];
    return lines.slice(0, n);
  },
  class: (c, n) => {
    const cls = ident(c, pick(c.r, ['Pet', 'Item', 'Racer', 'Plant', 'Card']));
    const a = pick(c.r, c.theme.nouns);
    const rest = c.theme.nouns.filter((x) => x !== a);
    const b = rest.length > 0 ? pick(c.r, rest) : 'value';
    const obj = ident(c, cls.toLowerCase());
    const petName = shortStr(c);
    const inc = int(c.r, 2, 6);
    const lines = [
      `class ${cls}:`,
      `    def __init__(self, ${a}, ${b}):`,
      `        self.${a} = ${a}`,
      `        self.${b} = ${b}`,
      ``,
      `    def boost(self):`,
      `        self.${b} += ${inc}`,
      `        return self.${b}`,
      ``,
      `${obj} = ${cls}("${petName}", ${freshInt(c, 1, 9)})`,
      `print("${pick(c.r, c.theme.msgs)}", ${obj}.${a}, ${obj}.boost())`,
      `${obj}.${b} += ${int(c.r, 1, 4)}`,
      `print("state", ${obj}.${a}, ${obj}.${b})`,
    ];
    return lines.slice(0, n);
  },
  roblox: () => [],
  outro: (c, n) => {
    const out: string[] = [];
    while (out.length < n) out.push(printLine(c, 'py', String(freshInt(c, 2, 60))));
    return out;
  },
};

// ── luau ─────────────────────────────────────────────────────────────────

const luaBuilders: Record<SecKind, Builder> = {
  vars: (c, n) => {
    const out: string[] = [];
    const main = ident(c, pick(c.r, c.theme.nouns));
    let v = freshInt(c, 5, 90);
    out.push(`local ${main} = ${v}`);
    let i = 1;
    while (out.length < n) {
      const doVar = i % 2 === 0 && n - out.length >= 2;
      if (doVar) {
        const other = ident(c, pick(c.r, c.theme.nouns));
        v = chance(c.r, 0.5) ? v + freshInt(c, 2, 15) : freshInt(c, 5, 90);
        out.push(`local ${other} = ${v}`);
      } else {
        out.push(printLine(c, 'lua', main));
      }
      i += 1;
    }
    return out.slice(0, n);
  },
  ifelse: (c, n) => {
    const x = ident(c, pick(c.r, c.theme.nouns));
    const limit = freshInt(c, 25, 60);
    const half = Math.floor(limit / 2);
    const lines: string[] = [`local ${x} = ${freshInt(c, 10, 40)} * ${int(c.r, 2, 4)}`];
    lines.push(`if ${x} > ${limit} then`);
    lines.push(`    print("${pick(c.r, c.theme.msgs)}", ${x})`);
    const extras: string[] = [];
    if (n >= 8) {
      extras.push(`elseif ${x} > ${half} then`);
      extras.push(`    print("${pick(c.r, c.theme.msgs)}", ${x} - ${limit})`);
    }
    extras.push('else');
    extras.push(`    print("${pick(c.r, c.theme.msgs)}", ${limit} - ${x})`);
    extras.push('end');
    const useElif = n >= 8 && chance(c.r, 0.5);
    lines.push(...(useElif ? extras : extras.slice(extras.length - 3)));
    if (n > lines.length) lines.push(printLine(c, 'lua', x));
    return lines.slice(0, n);
  },
  listloop: (c, n) => {
    const items = ident(c, pick(c.r, c.theme.nouns));
    const count = int(c.r, 3, 5);
    const vals = Array.from({ length: count }, () => freshInt(c, 2, 40));
    const total = ident(c, 'total');
    const lines = [
      `local ${items} = {${vals.join(', ')}}`,
      `local ${total} = 0`,
      `for _, item in ipairs(${items}) do`,
      `    ${total} = ${total} + item`,
      `end`,
      `print("${pick(c.r, c.theme.msgs)}", ${total})`,
    ];
    if (n > lines.length) lines.push(`print("count", #${items})`);
    if (n > lines.length) lines.push(`print("first", ${items}[1])`);
    if (n > lines.length) lines.push(`table.insert(${items}, ${freshInt(c, 2, 40)})`);
    return lines.slice(0, n);
  },
  dictloop: (c, n) => {
    const stock = ident(c, pick(c.r, c.theme.nouns));
    const keys = shortKeys(c, 3);
    const entries = keys.map((k) => `${k} = ${freshInt(c, 3, 30)}`);
    const total = ident(c, 'total');
    const lines = [
      `local ${stock} = {${entries.join(', ')}}`,
      `local ${total} = 0`,
      `for key, value in pairs(${stock}) do`,
      `    ${total} = ${total} + value`,
      `end`,
      `print("${pick(c.r, c.theme.msgs)}", ${total})`,
    ];
    if (n > lines.length) lines.push(`print("first", ${stock}.${keys[0]})`);
    if (n > lines.length) lines.push(`${stock}.${keys[1]} = ${freshInt(c, 3, 30)}`);
    if (n > lines.length) lines.push(`print("updated", ${stock}.${keys[1]})`);
    return lines.slice(0, n);
  },
  func: (c, n) => {
    const fn = ident(c, pick(c.r, ['boost', 'apply', 'calc', 'check']));
    const arg = varName(c);
    const mult = int(c.r, 2, 5);
    const lines = [
      `local function ${fn}(${arg})`,
      `    return ${arg} * ${mult} + ${freshInt(c, 1, 9)}`,
      `end`,
      `print("${pick(c.r, c.theme.msgs)}", ${fn}(${freshInt(c, 10, 50)}))`,
      `local result = ${fn}(${freshInt(c, 10, 50)})`,
      `print("result", result)`,
      `print("positive", result > 0)`,
      `print("doubled", ${fn}(result))`,
    ];
    return lines.slice(0, n);
  },
  accum: (c, n) => {
    const fuel = ident(c, pick(c.r, c.theme.nouns));
    const steps = ident(c, pick(c.r, ['steps', 'jumps', 'ticks', 'turns']));
    const drop = freshInt(c, 8, 25);
    const floor = freshInt(c, 10, 30);
    const lines = [
      `local ${fuel} = ${freshInt(c, 80, 120)}`,
      `local ${steps} = 0`,
      `while ${fuel} > ${floor} do`,
      `    ${fuel} = ${fuel} - ${drop}`,
      `    ${steps} = ${steps} + 1`,
      `end`,
      `print("${pick(c.r, c.theme.msgs)}", ${steps}, ${fuel})`,
    ];
    if (n > lines.length) lines.push(`print("per step", ${drop})`);
    if (n > lines.length) lines.push(`print("start", ${fuel} + ${steps} * ${drop})`);
    if (n > lines.length) lines.push(`print("stopped", ${fuel} <= ${floor})`);
    return lines.slice(0, n);
  },
  strings: (c, n) => {
    const word = shortStr(c);
    const name = ident(c, pick(c.r, c.theme.nouns));
    const lines = [
      `local ${name} = "${word}"`,
      `print("${pick(c.r, c.theme.msgs)}", string.upper(${name}))`,
      `print("len", #${name})`,
      `local tag = ${name} .. "!"`,
      `print(tag)`,
      `print("lower", string.lower(${name}))`,
    ];
    return lines.slice(0, n);
  },
  class: () => [],
  roblox: (c, n) => {
    const cls = pick(c.r, ['Part', 'Part', 'IntValue']);
    const inst = ident(c, pick(c.r, ['trap', 'door', 'coin', 'gem', 'part']));
    const raw = pick(c.r, c.theme.items);
    const name = raw.replace(/[^a-z]/gi, '').replace(/^./, (m) => m.toUpperCase());
    const fn = ident(c, pick(c.r, ['onTouch', 'onHit', 'onGrab']));
    const dmg = freshInt(c, 10, 45);
    const setup =
      cls === 'IntValue'
        ? [
            `local ${inst} = Instance.new("IntValue")`,
            `${inst}.Name = "${name}"`,
            `${inst}.Value = ${freshInt(c, 1, 9)}`,
            `${inst}.Parent = workspace`,
          ]
        : [
            `local ${inst} = Instance.new("Part")`,
            `${inst}.Name = "${name}"`,
            `${inst}.Damage = ${dmg}`,
            `${inst}.Parent = workspace`,
          ];
    const body = [
      `local function ${fn}(other)`,
      `    local humanoid = other.Parent:FindFirstChild("Humanoid")`,
      `    if humanoid then`,
      cls === 'IntValue'
        ? `        print("collected", ${inst}.Value)`
        : `        humanoid.Health = humanoid.Health - ${inst}.Damage`,
      `    end`,
      `end`,
    ];
    const connect = [`${inst}.Touched:Connect(${fn})`];
    // n=11: sin blancos; n=12: blanco tras el setup; n=13: también antes del Connect
    const out = [...setup];
    if (n >= 12) out.push('');
    out.push(...body);
    if (n >= 13) out.push('');
    out.push(...connect);
    return out.slice(0, n);
  },
  outro: (c, n) => {
    const out: string[] = [];
    while (out.length < n) out.push(printLine(c, 'lua', String(freshInt(c, 2, 60))));
    return out;
  },
};

// ── javascript ───────────────────────────────────────────────────────────

const jsBuilders: Record<SecKind, Builder> = {
  vars: (c, n) => {
    const out: string[] = [];
    const main = ident(c, pick(c.r, c.theme.nouns));
    let v = freshInt(c, 5, 90);
    out.push(`const ${main} = ${v};`);
    let i = 1;
    while (out.length < n) {
      const doVar = i % 2 === 0 && n - out.length >= 2;
      if (doVar) {
        const other = ident(c, pick(c.r, c.theme.nouns));
        v = chance(c.r, 0.5) ? v + freshInt(c, 2, 15) : freshInt(c, 5, 90);
        out.push(`let ${other} = ${v};`);
      } else {
        out.push(printLine(c, 'js', main));
      }
      i += 1;
    }
    return out.slice(0, n);
  },
  ifelse: (c, n) => {
    const x = ident(c, pick(c.r, c.theme.nouns));
    const limit = freshInt(c, 25, 60);
    const half = Math.floor(limit / 2);
    const lines: string[] = [`const ${x} = ${freshInt(c, 10, 40)} * ${int(c.r, 2, 4)};`];
    lines.push(`if (${x} > ${limit}) {`);
    lines.push(`  console.log("${pick(c.r, c.theme.msgs)}", ${x});`);
    const extras: string[] = [];
    if (n >= 9) {
      extras.push(`} else if (${x} > ${half}) {`);
      extras.push(`  console.log("${pick(c.r, c.theme.msgs)}", ${x} - ${limit});`);
    }
    extras.push('} else {');
    extras.push(`  console.log("${pick(c.r, c.theme.msgs)}", ${limit} - ${x});`);
    extras.push('}');
    const useElseIf = n >= 9 && chance(c.r, 0.5);
    lines.push(...(useElseIf ? extras : extras.slice(extras.length - 3)));
    if (n > lines.length) lines.push(printLine(c, 'js', x));
    return lines.slice(0, n);
  },
  listloop: (c, n) => {
    const items = ident(c, pick(c.r, c.theme.nouns));
    const count = int(c.r, 3, 5);
    const vals = Array.from({ length: count }, () => freshInt(c, 2, 40));
    const total = ident(c, 'total');
    const lines = [
      `const ${items} = [${vals.join(', ')}];`,
      `let ${total} = 0;`,
      `for (const item of ${items}) {`,
      `  ${total} += item;`,
      `}`,
      `console.log("${pick(c.r, c.theme.msgs)}", ${total});`,
    ];
    if (n > lines.length) lines.push(`console.log("count", ${items}.length);`);
    if (n > lines.length) lines.push(`console.log("first", ${items}[0]);`);
    if (n > lines.length) lines.push(`${items}.push(${freshInt(c, 2, 40)});`);
    return lines.slice(0, n);
  },
  dictloop: (c, n) => {
    const stock = ident(c, pick(c.r, c.theme.nouns));
    const keys = shortKeys(c, 3);
    const entries = keys.map((k) => `${k}: ${freshInt(c, 3, 30)}`);
    const lines = [
      `const ${stock} = { ${entries.join(', ')} };`,
      `let total = 0;`,
      `for (const key of Object.keys(${stock})) {`,
      `  total += ${stock}[key];`,
      `}`,
      `console.log("${pick(c.r, c.theme.msgs)}", total);`,
    ];
    if (n > lines.length) lines.push(`console.log("first", ${stock}.${keys[0]});`);
    if (n > lines.length) lines.push(`${stock}.${keys[1]} = ${freshInt(c, 3, 30)};`);
    if (n > lines.length) lines.push(`console.log("updated", ${stock}.${keys[1]});`);
    return lines.slice(0, n);
  },
  func: (c, n) => {
    const fn = ident(c, pick(c.r, ['boost', 'apply', 'calc', 'check']));
    const arg = varName(c);
    const mult = int(c.r, 2, 5);
    const lines = [
      `function ${fn}(${arg}) {`,
      `  return ${arg} * ${mult} + ${freshInt(c, 1, 9)};`,
      `}`,
      `console.log("${pick(c.r, c.theme.msgs)}", ${fn}(${freshInt(c, 10, 50)}));`,
      `const result = ${fn}(${freshInt(c, 10, 50)});`,
      `console.log("result", result);`,
      `console.log("positive", result > 0);`,
      `console.log("doubled", ${fn}(result));`,
    ];
    return lines.slice(0, n);
  },
  accum: (c, n) => {
    const fuel = ident(c, pick(c.r, c.theme.nouns));
    const steps = ident(c, pick(c.r, ['steps', 'jumps', 'ticks', 'turns']));
    const drop = freshInt(c, 8, 25);
    const floor = freshInt(c, 10, 30);
    const lines = [
      `let ${fuel} = ${freshInt(c, 80, 120)};`,
      `let ${steps} = 0;`,
      `while (${fuel} > ${floor}) {`,
      `  ${fuel} -= ${drop};`,
      `  ${steps} += 1;`,
      `}`,
      `console.log("${pick(c.r, c.theme.msgs)}", ${steps}, ${fuel});`,
    ];
    if (n > lines.length) lines.push(`console.log("per step", ${drop});`);
    if (n > lines.length) lines.push(`console.log("start", ${fuel} + ${steps} * ${drop});`);
    if (n > lines.length) lines.push(`console.log("stopped", ${fuel} <= ${floor});`);
    return lines.slice(0, n);
  },
  strings: (c, n) => {
    const word = shortStr(c);
    const name = ident(c, pick(c.r, c.theme.nouns));
    const lines = [
      `const ${name} = "${word}";`,
      `console.log("${pick(c.r, c.theme.msgs)}", ${name}.toUpperCase());`,
      `console.log("len", ${name}.length);`,
      `const tag = ${name} + "!";`,
      `console.log(tag);`,
      `console.log("lower", ${name}.toLowerCase());`,
    ];
    return lines.slice(0, n);
  },
  class: (c, n) => {
    const cls = ident(c, pick(c.r, ['Pet', 'Item', 'Racer', 'Plant', 'Card']));
    const a = pick(c.r, c.theme.nouns);
    const rest = c.theme.nouns.filter((x) => x !== a);
    const b = rest.length > 0 ? pick(c.r, rest) : 'value';
    const obj = ident(c, cls.toLowerCase());
    const petName = shortStr(c);
    const inc = int(c.r, 2, 6);
    const lines = [
      `class ${cls} {`,
      `  constructor(${a}, ${b}) {`,
      `    this.${a} = ${a};`,
      `    this.${b} = ${b};`,
      `  }`,
      `  boost() {`,
      `    this.${b} += ${inc};`,
      `    return this.${b};`,
      `  }`,
      `}`,
      `const ${obj} = new ${cls}("${petName}", ${freshInt(c, 1, 9)});`,
      `console.log("${pick(c.r, c.theme.msgs)}", ${obj}.${a}, ${obj}.boost());`,
      `${obj}.${b} += ${int(c.r, 1, 4)};`,
      `console.log("state", ${obj}.${a}, ${obj}.${b});`,
    ];
    return lines.slice(0, n);
  },
  roblox: () => [],
  outro: (c, n) => {
    const out: string[] = [];
    while (out.length < n) out.push(printLine(c, 'js', String(freshInt(c, 2, 60))));
    return out;
  },
};

// ── typescript: javascript + anotaciones ligeras ─────────────────────────

const tsAdapt = (lines: string[]): string[] =>
  lines.map((l) =>
    l
      .replace(/^function (\w+)\((\w+)\) \{$/, 'function $1($2: number): number {')
      .replace(/^let (\w+) = 0;$/, 'let $1: number = 0;')
      .replace(/^const (\w+) = \{ (.+) \};$/, 'const $1: Record<string, number> = { $2 };')
  );

// ── rust / go / sql (plantillas variadas; no se ejecutan en el runtime) ─

function genRust(c: Ctx, n: number): string[] {
  const v = ident(c, pick(c.r, c.theme.nouns));
  const items = Array.from({ length: int(c.r, 3, 5) }, () => freshInt(c, 2, 40));
  const head = ['fn main() {'];
  const core = [
    `    let ${v} = vec![${items.join(', ')}];`,
    '    let mut total = 0;',
    `    for item in &${v} {`,
    '        total += item;',
    '    }',
  ];
  const tail = [
    `    println!("${pick(c.r, c.theme.msgs)}: {}", total);`,
    '}',
  ];
  const extras = [
    `    let biggest = ${v}.iter().max().unwrap();`,
    `    println!("${pick(c.r, c.theme.msgs)}: {}", biggest);`,
    `    println!("count: {}", ${v}.len());`,
    `    let first = ${v}[0];`,
    `    println!("first: {}", first);`,
  ];
  const out = [...head, ...core, ...tail];
  // inserta extras antes del println final hasta llegar a n
  let i = 0;
  while (out.length < n && i < extras.length) {
    out.splice(out.length - 2, 0, extras[i]);
    i += 1;
  }
  return out.slice(0, n);
}

function genGo(c: Ctx, n: number): string[] {
  const v = ident(c, pick(c.r, c.theme.nouns));
  const items = Array.from({ length: int(c.r, 3, 5) }, () => freshInt(c, 2, 40));
  const out = [
    'package main',
    '',
    'import "fmt"',
    '',
    'func main() {',
    `    ${v} := []int{${items.join(', ')}}`,
    '    total := 0',
    `    for _, item := range ${v} {`,
    '        total += item',
    '    }',
    `    fmt.Println("${pick(c.r, c.theme.msgs)}:", total)`,
    '}',
  ];
  let i = 0;
  const extras = [
    `    fmt.Println("count:", len(${v}))`,
    `    fmt.Println("first:", ${v}[0])`,
    `    fmt.Println("double:", total*2)`,
    `    fmt.Println("${pick(c.r, c.theme.msgs)}:", ${freshInt(c, 2, 40)})`,
  ];
  while (out.length < n && i < extras.length) {
    out.splice(out.length - 1, 0, extras[i]);
    i += 1;
  }
  if (n < out.length) {
    // versión compacta para n pequeño
    const compact = [
      'package main',
      '',
      'import "fmt"',
      '',
      'func main() {',
      `    fmt.Println("${pick(c.r, c.theme.msgs)}:", ${freshInt(c, 2, 40)})`,
      '}',
    ];
    const out2 = [...compact];
    let j = 0;
    const extra2 = [
      `    fmt.Println("${pick(c.r, c.theme.msgs)}:", ${freshInt(c, 2, 40)})`,
      `    fmt.Println("done: true")`,
      `    fmt.Println("total:", ${freshInt(c, 2, 90)})`,
      `    fmt.Println("value:", ${freshInt(c, 2, 90)}*2)`,
    ];
    while (out2.length < n && j < extra2.length) {
      out2.splice(out2.length - 1, 0, extra2[j]);
      j += 1;
    }
    return out2.slice(0, Math.max(4, n));
  }
  return out;
}

function genSql(c: Ctx, n: number): string[] {
  const noun = pick(c.r, ['players', 'users', 'orders', 'products']);
  const noun2 = pick(c.r, ['sessions', 'items', 'purchases', 'reviews']);
  const singular = (s: string) => (s.endsWith('s') ? s.slice(0, -1) : s);
  const compact = [
    `SELECT p.name, COUNT(o.id) AS total`,
    `FROM ${noun} p`,
    `LEFT JOIN ${noun2} o ON o.${singular(noun)}_id = p.id`,
    `GROUP BY p.name`,
    `ORDER BY total DESC`,
    `LIMIT 10;`,
  ];
  if (n <= compact.length) return compact.slice(0, Math.max(3, n));
  const wide = [
    'SELECT',
    '    p.name,',
    '    COUNT(o.id) AS total,',
    '    SUM(o.score) AS best',
    `FROM ${noun} p`,
    `LEFT JOIN ${noun2} o ON o.${singular(noun)}_id = p.id`,
    'WHERE',
    `    p.created_at > '2024-01-01'`,
    'GROUP BY',
    '    p.name',
    'HAVING',
    '    COUNT(o.id) > 3',
    'ORDER BY',
    '    best DESC',
    'LIMIT 10;',
  ];
  if (n <= wide.length) return wide.slice(0, Math.max(3, n));
  const out = [...wide];
  const extras = [
    '    MAX(o.score) AS peak,',
    '    MIN(o.score) AS floor,',
    '    AVG(o.score) AS avg_score,',
  ];
  let i = 0;
  while (out.length < n && i < extras.length) {
    out.splice(3, 0, extras[i]);
    i += 1;
  }
  let g = 0;
  while (out.length < n && g < 8) {
    g += 1;
    out.splice(out.length - 2, 0, `    -- filter batch ${g}`);
  }
  return out.slice(0, n);
}

// ── saneo final ──────────────────────────────────────────────────────────

/** bumpa o elimina líneas idénticas consecutivas */
function dedupe(lines: string[], r: Rng): string[] {
  const out: string[] = [];
  for (const l of lines) {
    if (out.length > 0 && out[out.length - 1] === l && l !== '') {
      // bumpa el primer número tras la última comilla (o de toda la línea)
      const q = l.lastIndexOf('"');
      const head = q === -1 ? '' : l.slice(0, q + 1);
      const tail = q === -1 ? l : l.slice(q + 1);
      if (/\d/.test(tail)) {
        const bumpedTail = tail.replace(/\d+/, (m) =>
          String(parseInt(m, 10) + int(r, 1, 7))
        );
        out.push(head + bumpedTail);
      }
      // sin números que bumpar: se elimina la línea (el relleno la repone)
    } else {
      out.push(l);
    }
  }
  return out;
}

function buildLines(
  lang: LangId,
  target: number,
  r: Rng
): { lines: string[]; theme: Theme } {
  let theme: Theme = THEMES[0];
  let lines: string[] = [];

  for (let attempt = 0; attempt < 8; attempt++) {
    theme = pick(r, THEMES);
    const c: Ctx = { r, theme, used: new Set(), ints: [] };
    const f = flavor(lang);
    let out: string[] = [];

    if (f) {
      const emitters =
        f === 'py' ? pyBuilders : f === 'lua' ? luaBuilders : jsBuilders;
      const sections = planSections(c, lang, target);
      const sepAfter = new Set<number>();
      if (target >= 16 && sections.length >= 2) {
        let blanks = Math.min(sections.length - 1, 3, Math.floor(target / 20));
        const idxs = shuffle(r, sections.slice(0, -1).map((_, i) => i));
        for (const i of idxs) {
          if (blanks <= 0) break;
          sepAfter.add(i);
          blanks -= 1;
        }
      }
      const buf: string[] = [];
      sections.forEach((sec, i) => {
        buf.push(...emitters[sec.kind](c, sec.n));
        if (sepAfter.has(i)) buf.push('');
      });
      out = buf;
      if (lang === 'typescript') out = tsAdapt(out);
    } else if (lang === 'rust') {
      out = genRust(c, target);
    } else if (lang === 'go') {
      out = genGo(c, target);
    } else {
      out = genSql(c, target);
    }

    // clean: tabs, espacios finales, blancos dobles, blancos extremos
    const clean: string[] = [];
    for (const l of out) {
      const t = l.replace(/\t/g, '    ').replace(/\s+$/, '');
      if (t === '') {
        if (clean.length > 0 && clean[clean.length - 1] !== '') clean.push('');
      } else {
        clean.push(t);
      }
    }
    while (clean.length > 0 && clean[clean.length - 1] === '') clean.pop();

    const wide = clean.some((l) => l.length > 68);
    if (!wide) {
      lines = clean;
      break;
    }
    lines = clean; // se queda con el último intento; dedupe/width se corrigen abajo
  }

  return { lines: dedupe(lines, r), theme };
}

const EXT: Record<LangId, string> = {
  python: 'py',
  luau: 'luau',
  javascript: 'js',
  typescript: 'ts',
  rust: 'rs',
  go: 'go',
  sql: 'sql',
};

/**
 * Genera un programa nuevo y coherente con EXACTAMENTE `targetLines` líneas.
 * Con `seed` el resultado es determinista (útil para repetir un test).
 */
export function generateProgram(
  lang: LangId,
  targetLines: number,
  seed?: number
): GeneratedProgram {
  const n = Math.max(3, Math.min(300, Math.floor(targetLines)));
  const r = makeRng(seed);
  const { lines, theme } = buildLines(lang, n, r);

  const padLine = ((): (() => string) => {
    let batch = 0;
    return () => {
      const msg = pick(r, theme.msgs);
      const val = int(r, 2, 60);
      batch += 1;
      const raw =
        lang === 'python'
          ? `print("${msg}", ${val})`
          : lang === 'luau'
            ? `print("${msg}", ${val})`
            : lang === 'javascript' || lang === 'typescript'
              ? `console.log("${msg}", ${val});`
              : lang === 'rust'
                ? `    println!("${msg}: {}", ${val});`
                : lang === 'go'
                  ? `    fmt.Println("${msg}:", ${val})`
                  : `    -- batch ${batch}`;
      return raw.replace(/\t/g, '    ');
    };
  })();

  // ajuste final: longitud exacta + sin duplicados ni blancos sobrantes
  let cur = dedupe(lines, r);
  let guard = 0;
  while (guard < 80) {
    guard += 1;
    if (cur.length > n) {
      cur = dedupe(cur.slice(0, n), r);
      continue;
    }
    if (cur.length < n) {
      let cand = padLine();
      if (cur.length > 0 && cur[cur.length - 1] === cand) {
        // re-intenta con otra línea de relleno (evita duplicado inmediato)
        cand = padLine();
      }
      cur = dedupe([...cur, cand], r);
      continue;
    }
    break;
  }
  cur = cur.slice(0, n);
  while (cur.length > 0 && cur[cur.length - 1] === '') cur.pop();
  while (cur.length < n) cur.push(padLine());
  return { code: cur.join('\n'), file: `${theme.file}.${EXT[lang]}` };
}
