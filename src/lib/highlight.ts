// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — tokenizador de sintaxis por línea (resaltado de código)
//
// Sirve a dos características:
//  1. Resaltado de sintaxis con la paleta del tema activo (TypingStage).
//  2. Fuente de verdad del auto-pareo: src/lib/pairs.ts tokeniza el documento
//     una sola vez para PRECALCULAR todos los pares (comillas delimitadoras,
//     brackets en código y también dentro de f-strings/template literals).
// ─────────────────────────────────────────────────────────────────────────────

import type { LangId } from './snippets';

export type TokenKind =
  | 'kw' // palabra clave
  | 'bi' // builtin / macro
  | 'str' // cadena
  | 'num' // número
  | 'com' // comentario
  | 'fn' // llamada a función
  | 'ty' // tipo / clase
  | 'prop' // propiedad tras punto
  | 'op' // operador
  | 'pn' // puntuación
  | 'id'; // identificador / texto

export type Token = { start: number; end: number; kind: TokenKind };

type LangSpec = {
  keywords: ReadonlySet<string>;
  builtins: ReadonlySet<string>;
  types: ReadonlySet<string>;
  comments: readonly string[];
  strings: readonly string[];
  caseInsensitive?: boolean;
  macro?: boolean; // Rust: ident!()
  pyPrefix?: boolean; // Python: f"…", r'…'
};

const set = (xs: readonly string[]): ReadonlySet<string> => new Set(xs);

// ── Python ───────────────────────────────────────────────────────────────────
const PY: LangSpec = {
  keywords: set([
    'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
    'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
    'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'match',
    'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while',
    'with', 'yield', 'case', 'self',
  ]),
  builtins: set([
    'print', 'len', 'range', 'str', 'int', 'float', 'list', 'dict', 'set',
    'tuple', 'sum', 'min', 'max', 'abs', 'enumerate', 'zip', 'sorted',
    'reversed', 'map', 'filter', 'input', 'isinstance', 'type', 'open',
    'round', 'bool', 'any', 'all', 'divmod', 'format', 'repr', 'hash',
    'json', 'random', 'math', 'os', 'sys', 'time',
  ]),
  types: set(['int', 'str', 'float', 'bool', 'list', 'dict', 'set', 'tuple', 'object']),
  comments: ['#'],
  strings: ['"', "'"],
  pyPrefix: true,
};

// ── Luau (Roblox) ────────────────────────────────────────────────────────────
const LUAU: LangSpec = {
  keywords: set([
    'and', 'break', 'continue', 'do', 'else', 'elseif', 'end', 'export',
    'false', 'for', 'function', 'if', 'in', 'local', 'nil', 'not', 'or',
    'repeat', 'return', 'self', 'then', 'true', 'type', 'until', 'while',
  ]),
  builtins: set([
    'print', 'warn', 'error', 'assert', 'ipairs', 'pairs', 'next', 'select',
    'tonumber', 'tostring', 'typeof', 'require', 'unpack', 'wait', 'spawn',
    'delay', 'game', 'workspace', 'script', 'Instance', 'Vector3', 'Vector2',
    'Color3', 'BrickColor', 'Enum', 'TweenInfo', 'TweenService', 'task',
    'table', 'string', 'math', 'os', 'utf8', 'Players', 'CFrame', 'UDim2',
    'Random', 'ray', 'tick', 'time',
  ]),
  types: set(['Part', 'Folder', 'Humanoid', 'Player', 'Model', 'Tool', 'IntValue', 'StringValue', 'RemoteEvent', 'Sound', 'Frame', 'TextLabel']),
  comments: ['--'],
  strings: ['"', "'"],
};

// ── JavaScript ───────────────────────────────────────────────────────────────
const JS: LangSpec = {
  keywords: set([
    'abstract', 'async', 'await', 'break', 'case', 'catch', 'class', 'const',
    'continue', 'debugger', 'default', 'delete', 'do', 'else', 'enum',
    'export', 'extends', 'finally', 'for', 'from', 'function', 'get', 'if',
    'implements', 'import', 'in', 'instanceof', 'interface', 'let', 'new',
    'of', 'return', 'set', 'static', 'super', 'switch', 'this', 'throw',
    'try', 'typeof', 'var', 'void', 'while', 'with', 'yield', 'null',
    'true', 'false', 'undefined', 'NaN', 'Infinity',
  ]),
  builtins: set([
    'console', 'Math', 'JSON', 'Object', 'Array', 'String', 'Number',
    'Boolean', 'Promise', 'Set', 'Map', 'WeakMap', 'Symbol', 'Error',
    'TypeError', 'fetch', 'setTimeout', 'setInterval', 'clearTimeout',
    'clearInterval', 'parseInt', 'parseFloat', 'isNaN', 'require',
    'document', 'window', 'localStorage', 'globalThis', 'structuredClone',
  ]),
  types: set([]),
  comments: ['//'],
  strings: ['"', "'", '`'],
};

// ── TypeScript ───────────────────────────────────────────────────────────────
const TS: LangSpec = {
  keywords: new Set([
    ...JS.keywords,
    'any', 'as', 'asserts', 'bigint', 'boolean', 'declare', 'infer',
    'is', 'keyof', 'namespace', 'never', 'number', 'object', 'override',
    'private', 'protected', 'public', 'readonly', 'string', 'symbol',
    'satisfies', 'unknown', 'unique', 'unknown', 'bigint', 'undefined',
  ]),
  builtins: JS.builtins,
  types: set(['Record', 'Partial', 'Pick', 'Omit', 'Promise', 'Array', 'Readonly', 'Map', 'Set', 'ReturnType']),
  comments: ['//'],
  strings: ['"', "'", '`'],
};

// ── Rust ─────────────────────────────────────────────────────────────────────
const RS: LangSpec = {
  keywords: set([
    'as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn',
    'else', 'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl', 'in',
    'let', 'loop', 'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return',
    'self', 'Self', 'static', 'struct', 'super', 'trait', 'true', 'type',
    'unsafe', 'use', 'where', 'while',
  ]),
  builtins: set([
    'vec', 'println', 'print', 'format', 'panic', 'assert', 'assert_eq',
    'write', 'writeln', 'dbg', 'todo', 'unimplemented', 'matches',
    'Some', 'None', 'Ok', 'Err', 'Box', 'Vec', 'String', 'Option', 'Result',
  ]),
  types: set([
    'i8', 'i16', 'i32', 'i64', 'i128', 'isize', 'u8', 'u16', 'u32', 'u64',
    'u128', 'usize', 'f32', 'f64', 'bool', 'char', 'str', 'HashMap', 'HashSet',
  ]),
  comments: ['//'],
  strings: ['"', "'"],
  macro: true,
};

// ── Go ───────────────────────────────────────────────────────────────────────
const GO: LangSpec = {
  keywords: set([
    'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else',
    'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import', 'interface',
    'map', 'package', 'range', 'return', 'select', 'struct', 'switch',
    'type', 'var', 'nil', 'true', 'false', 'iota',
  ]),
  builtins: set([
    'make', 'new', 'len', 'cap', 'append', 'copy', 'delete', 'panic',
    'recover', 'print', 'println', 'close', 'fmt', 'strings', 'strconv',
    'errors', 'sort', 'time', 'math',
  ]),
  types: set([
    'int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint32',
    'uint64', 'float32', 'float64', 'string', 'bool', 'byte', 'rune',
    'error', 'any', 'complex64', 'complex128',
  ]),
  comments: ['//'],
  strings: ['"', "'", '`'],
};

// ── SQL ──────────────────────────────────────────────────────────────────────
const SQL: LangSpec = {
  keywords: set([
    'select', 'from', 'where', 'group', 'by', 'order', 'having', 'join',
    'left', 'right', 'inner', 'outer', 'full', 'cross', 'on', 'as', 'and',
    'or', 'not', 'null', 'is', 'in', 'between', 'like', 'insert', 'into',
    'values', 'update', 'set', 'delete', 'create', 'table', 'alter', 'drop',
    'primary', 'key', 'foreign', 'references', 'limit', 'offset', 'distinct',
    'case', 'when', 'then', 'else', 'end', 'asc', 'desc', 'union', 'all',
    'exists', 'index', 'view', 'if', 'unique', 'default', 'constraint',
  ]),
  builtins: set([
    'count', 'sum', 'avg', 'min', 'max', 'round', 'coalesce', 'length',
    'upper', 'lower', 'now', 'cast', 'concat', 'substring', 'abs', 'random',
  ]),
  types: set([
    'int', 'integer', 'text', 'varchar', 'char', 'real', 'float', 'boolean',
    'date', 'timestamp', 'serial', 'decimal', 'numeric', 'blob',
  ]),
  comments: ['--'],
  strings: ["'"],
  caseInsensitive: true,
};

const SPECS: Record<LangId, LangSpec> = {
  python: PY,
  luau: LUAU,
  javascript: JS,
  typescript: TS,
  rust: RS,
  go: GO,
  sql: SQL,
};

const NUM_RE = /0[xX][0-9a-fA-F_]+|0[bB][01_]+|(\d[\d_]*\.?[\d_]*|\.\d[\d_]*)([eE][+-]?\d+)?/;
const ID_START = /[A-Za-z_]/;
const ID_RE = /[A-Za-z_][A-Za-z0-9_]*/y;
const OPS = '=+-*/%<>!&|^~:?';
const PUNCT = '()[]{},;.';

function scanString(line: string, quoteIdx: number, quote: string): number {
  // devuelve el índice tras la comilla de cierre (o el final de línea)
  for (let j = quoteIdx + 1; j < line.length; j++) {
    const ch = line[j];
    if (ch === '\\') {
      j += 1;
      continue;
    }
    if (ch === quote) return j + 1;
  }
  return line.length;
}

/**
 * Tokeniza una línea de código. Los tokens son consecutivos y cubren toda la
 * línea (concatenados == línea original), lo que permite renderizar por tramos.
 */
export function tokenizeLine(lang: LangId, line: string): Token[] {
  const spec = SPECS[lang];
  const toks: Token[] = [];
  const n = line.length;
  let i = 0;
  let lastSignificant = ''; // último token no-espacio (para detectar '.' y llamadas)

  const push = (start: number, end: number, kind: TokenKind) => {
    if (end <= start) return;
    toks.push({ start, end, kind });
    if (kind !== 'id' || line.slice(start, end).trim().length > 0) {
      // guarda el último token "significativo" (no espacios en blanco)
      const text = line.slice(start, end);
      if (text.trim().length > 0) lastSignificant = text;
    }
  };

  while (i < n) {
    const ch = line[i];

    // espacios en blanco
    if (ch === ' ' || ch === '\t') {
      let j = i;
      while (j < n && (line[j] === ' ' || line[j] === '\t')) j += 1;
      push(i, j, 'id');
      i = j;
      continue;
    }

    // comentario hasta el fin de línea
    const com = spec.comments.find((c) => line.startsWith(c, i));
    if (com) {
      push(i, n, 'com');
      i = n;
      continue;
    }

    // cadenas
    if (spec.strings.includes(ch)) {
      const end = scanString(line, i, ch);
      push(i, end, 'str');
      i = end;
      continue;
    }

    // números (incluye .5)
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(line[i + 1] ?? ''))) {
      NUM_RE.lastIndex = i;
      const m = NUM_RE.exec(line);
      if (m && m.index === i) {
        push(i, i + m[0].length, 'num');
        i += m[0].length;
        continue;
      }
    }

    // identificadores / palabras clave
    if (ID_START.test(ch)) {
      ID_RE.lastIndex = i;
      const m = ID_RE.exec(line);
      const name = m ? m[0] : ch;
      const end = i + name.length;
      const key = spec.caseInsensitive ? name.toLowerCase() : name;
      const after = line[end] ?? '';
      const afterNs = line.slice(end).trimStart()[0] ?? '';

      // prefijos de cadena Python: f"…" r'…' rb"…"
      if (spec.pyPrefix && spec.strings.includes(after) && /^[fFrRbBuU]{1,2}$/.test(name)) {
        const strEnd = scanString(line, end, after);
        push(i, strEnd, 'str');
        i = strEnd;
        continue;
      }

      let kind: TokenKind;
      if (spec.keywords.has(key)) kind = 'kw';
      else if (spec.builtins.has(key)) kind = 'bi';
      else if (spec.types.has(key)) kind = 'ty';
      else if (spec.macro && after === '!') kind = 'bi';
      else if (afterNs === '(') kind = 'fn';
      else if (lastSignificant === '.' || lastSignificant === ':') kind = 'prop';
      else if (/^[A-Z]/.test(name)) kind = 'ty';
      else kind = 'id';

      push(i, end, kind);
      if (spec.macro && after === '!') {
        push(end, end + 1, 'op');
        i = end + 1;
      } else {
        i = end;
      }
      continue;
    }

    // operadores y puntuación
    if (OPS.includes(ch)) {
      push(i, i + 1, 'op');
      i += 1;
      continue;
    }
    if (PUNCT.includes(ch)) {
      push(i, i + 1, 'pn');
      i += 1;
      continue;
    }

    // cualquier otro carácter (@, #, \, …)
    push(i, i + 1, 'pn');
    i += 1;
  }

  return toks;
}
