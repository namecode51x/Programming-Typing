// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — intérprete para el subconjunto python / luau / javascript
// lexer → parser (AST compartido) → evaluador tree-walking con presupuesto
// de pasos. Incluye simulación narrada de Roblox para luau (instancia,
// eventos, Humanoid, TweenService...).
// ─────────────────────────────────────────────────────────────────────────────

import type { LangId } from '../snippets';
import type { RunResult, TerminalLine } from './index';

// ── límites de seguridad ─────────────────────────────────────────────────────

const MAX_STEPS = 150_000;
const MAX_OUT = 400;

// ── errores y señales de control ─────────────────────────────────────────────

class CTErr extends Error {
  line: number;
  kind: 'SyntaxError' | 'RuntimeError';
  constructor(kind: 'SyntaxError' | 'RuntimeError', msg: string, line: number) {
    super(msg);
    this.kind = kind;
    this.line = line;
  }
}

class ReturnSig {
  constructor(public value: Val) {}
}
class BreakSig {}
class ContinueSig {}
class PyErrorSig {
  constructor(public cls: string, public msg: string, public line: number) {}
}

// ── tokens ───────────────────────────────────────────────────────────────────

type TokType =
  | 'num'
  | 'str'
  | 'fstr'
  | 'id'
  | 'kw'
  | 'op'
  | 'nl'
  | 'indent'
  | 'dedent'
  | 'eof';

type Tok = { t: TokType; v: string; line: number };

// ── AST compartido ───────────────────────────────────────────────────────────

type Expr =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'bool'; v: boolean }
  | { k: 'nil' }
  | { k: 'ident'; name: string; line: number }
  | { k: 'list'; items: Expr[] }
  | { k: 'map'; entries: { key: Expr; value: Expr }[] }
  | { k: 'bin'; op: string; l: Expr; r: Expr; line: number }
  | { k: 'un'; op: string; e: Expr; line: number }
  | { k: 'logic'; op: 'and' | 'or'; l: Expr; r: Expr }
  | { k: 'call'; callee: Expr; args: Expr[]; line: number }
  | { k: 'index'; obj: Expr; idx: Expr; line: number }
  | { k: 'member'; obj: Expr; name: string; line: number }
  | { k: 'fn'; params: string[]; body: Stmt[] }
  | { k: 'luatable'; entries: { key: Expr; value: Expr }[]; items: Expr[] }
  | { k: 'fcat'; l: Expr; r: Expr };

type AssignTarget = Expr; // ident | index | member

type Stmt =
  | { k: 'var'; name: string; init: Expr; line: number }
  | { k: 'assign'; target: AssignTarget; op: string; expr: Expr; line: number }
  | { k: 'post'; target: AssignTarget; op: '++' | '--'; line: number }
  | { k: 'exprstmt'; expr: Expr }
  | {
      k: 'if';
      cond: Expr;
      then: Stmt[];
      elifs: { cond: Expr; body: Stmt[] }[];
      else?: Stmt[];
    }
  | { k: 'while'; cond: Expr; body: Stmt[] }
  | {
      k: 'forrange';
      varName: string;
      start?: Expr;
      end: Expr;
      step?: Expr;
      body: Stmt[];
    }
  | { k: 'forin'; varNames: string[]; iter: Expr; body: Stmt[] }
  | {
      k: 'forc';
      init: Stmt[] | null;
      cond?: Expr;
      update: Stmt | null;
      body: Stmt[];
    }
  | { k: 'func'; name: string; params: string[]; body: Stmt[] }
  | { k: 'return'; expr?: Expr }
  | { k: 'break' }
  | { k: 'continue' }
  | { k: 'class'; name: string; parent?: string; methods: { name: string; params: string[]; body: Stmt[] }[] }
  | {
      k: 'try';
      body: Stmt[];
      catchVar: string | null;
      catchBody: Stmt[];
      finallyBody: Stmt[];
    }
  | { k: 'raise'; cls: string; msg?: Expr; line: number };

// ── valores ──────────────────────────────────────────────────────────────────

type FnVal = {
  t: 'fn';
  params: string[];
  body: Stmt[];
  env: Env;
  name?: string;
};

type Val =
  | number
  | string
  | boolean
  | null
  | { t: 'list'; items: Val[] }
  | { t: 'map'; m: Map<string, Val> }
  | { t: 'table'; list: Val[]; map: Map<string, Val> }
  | FnVal
  | { t: 'class'; name: string; methods: Map<string, FnVal> }
  | { t: 'obj'; cls: { t: 'class'; name: string; methods: Map<string, FnVal> }; fields: Map<string, Val> }
  | { t: 'vector'; x: number; y: number; z: number }
  | { t: 'color'; r: number; g: number; b: number }
  | { t: 'brick'; name: string }
  | { t: 'enum'; path: string }
  | { t: 'native'; kind: string; data?: unknown }
  | { t: 'rbxinst'; inst: RbxInst }
  | { t: 'bound'; self: Val; fn: FnVal };

type RbxInst = {
  className: string;
  name: string;
  props: Map<string, Val>;
  children: RbxInst[];
  parent: RbxInst | null;
};

// ── entorno ──────────────────────────────────────────────────────────────────

class Env {
  vars = new Map<string, Val>();
  constructor(public parent: Env | null) {}
  get(name: string): Val | undefined {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    let e: Env | null = this;
    while (e) {
      if (e.vars.has(name)) return e.vars.get(name)!;
      e = e.parent;
    }
    return undefined;
  }
  has(name: string): boolean {
    return this.get(name) !== undefined;
  }
  /** asignación: actualiza si existe en la cadena; si no, declara aquí */
  set(name: string, v: Val): void {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    let e: Env | null = this;
    while (e) {
      if (e.vars.has(name)) {
        e.vars.set(name, v);
        return;
      }
      e = e.parent;
    }
    this.vars.set(name, v);
  }
}

// ── utilidades de valores ────────────────────────────────────────────────────

const LIST = (items: Val[]): Val => ({ t: 'list', items });
const MAP = (m: Map<string, Val>): Val => ({ t: 'map', m });

function truthy(v: Val, lang: LangId): boolean {
  if (v === null) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if ('t' in v) {
    // python: contenedores vacíos son falsy; js/luau: truthy
    if (lang === 'python') {
      if (v.t === 'list') return v.items.length > 0;
      if (v.t === 'map') return v.m.size > 0;
    }
  }
  return true; // funciones, instancias, tablas vacías en luau/js...
}

function fmtNum(n: number): string {
  if (!isFinite(n)) return n > 0 ? 'inf' : '-inf';
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n);
  return String(n);
}

function display(v: Val, lang: LangId): string {
  if (v === null) return lang === 'python' ? 'None' : lang === 'luau' ? 'nil' : 'null';
  if (typeof v === 'number') return fmtNum(v);
  if (typeof v === 'boolean') return lang === 'python' ? String(v === true ? 'True' : 'False') : String(v);
  if (typeof v === 'string') return v;
  if ('t' in v) {
    switch (v.t) {
      case 'list':
        return lang === 'python'
          ? `[${v.items.map((x) => repr(x, lang)).join(', ')}]`
          : v.items.map((x) => display(x, lang)).join(',');
      case 'map':
        return lang === 'python'
          ? `{${[...v.m.entries()].map(([k, x]) => `${repr(k, lang)}: ${repr(x, lang)}`).join(', ')}}`
          : `{ ${[...v.m.entries()].map(([k, x]) => `${k}: ${display(x, lang)}`).join(', ')} }`;
      case 'table': {
        const parts = [
          ...v.list.map((x) => display(x, lang)),
          ...[...v.map.entries()].map(([k, x]) => `${k} = ${display(x, lang)}`),
        ];
        return `{${parts.join(', ')}}`;
      }
      case 'fn':
        return `<function ${v.name ?? 'anon'}>`;
      case 'bound':
        return `<function ${v.fn.name ?? 'anon'}>`;
      case 'class':
        return lang === 'python' ? `<class '${v.name}'>` : `<class ${v.name}>`;
      case 'obj':
        return `<${v.cls.name} object>`;
      case 'vector':
        return `${fmtNum(v.x)}, ${fmtNum(v.y)}, ${fmtNum(v.z)}`;
      case 'color':
        return `${v.r}, ${v.g}, ${v.b}`;
      case 'brick':
        return v.name;
      case 'enum': {
        const seg = v.path.split('.');
        return seg[seg.length - 1];
      }
      case 'rbxinst':
        return v.inst.className;
      case 'native':
        return v.kind;
      default:
        return String(v);
    }
  }
  return String(v);
}

function repr(v: Val, lang: LangId): string {
  if (typeof v === 'string') return `'${v}'`;
  return display(v, lang);
}

// ── lexer ────────────────────────────────────────────────────────────────────

const PY_KW = new Set([
  'if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'class',
  'None', 'True', 'False', 'and', 'or', 'not', 'break', 'continue', 'pass',
  'try', 'except', 'finally', 'raise', 'import', 'from', 'is', 'del',
  'global', 'lambda', 'with', 'as', 'yield', 'assert', 'input',
]);

const LUA_KW = new Set([
  'local', 'function', 'end', 'if', 'then', 'elseif', 'else', 'while',
  'do', 'for', 'in', 'return', 'break', 'nil', 'true', 'false', 'and',
  'or', 'not', 'repeat', 'until', 'goto',
]);

const JS_KW = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'while',
  'for', 'of', 'in', 'break', 'continue', 'new', 'true', 'false', 'null',
  'undefined', 'typeof', 'class', 'extends', 'this', 'try', 'catch',
  'finally', 'throw', 'async', 'await', 'yield', 'import', 'export',
  'delete', 'switch', 'case', 'default', 'do', 'instanceof',
]);

function lex(
  lang: LangId,
  src: string
): Tok[] {
  const kws = lang === 'python' ? PY_KW : lang === 'luau' ? LUA_KW : JS_KW;
  const toks: Tok[] = [];
  let i = 0;
  let line = 1;

  // python: pila de sangrías
  const indents: number[] = [0];
  let atLineStart = true;
  let parenDepth = 0;

  const commentPrefix = lang === 'python' ? '#' : lang === 'luau' ? '--' : '//';

  const push = (t: TokType, v: string) => toks.push({ t, v, line });

  const readString = (quote: string): { raw: string; isF: boolean } => {
    // asume i apunta a la comilla (o a la f antes de la comilla)
    let isF = false;
    if (lang === 'python' && src[i] !== quote) {
      // prefijo f
      isF = true;
      i += 1; // 'f'
    }
    i += 1; // comilla de apertura
    let raw = '';
    while (i < src.length && src[i] !== quote) {
      if (src[i] === '\\' && i + 1 < src.length) {
        const c = src[i + 1];
        raw +=
          c === 'n' ? '\n' : c === 't' ? '\t' : c === '\\' ? '\\' : c === quote ? quote : `\\${c}`;
        i += 2;
        continue;
      }
      if (src[i] === '\n') throw new CTErr('SyntaxError', 'unterminated string literal', line);
      raw += src[i];
      i += 1;
    }
    if (i >= src.length) throw new CTErr('SyntaxError', 'unterminated string literal', line);
    i += 1; // comilla de cierre
    return { raw, isF };
  };

  const ops = [
    '**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '++', '--',
    '->', '=>', '&&', '||', '===', '!==', '..', '~=', '::',
  ];
  const singles = '+-*/%<>=()[]{},.:;^#|&!?~';

  while (i < src.length) {
    // ── python: manejo de inicio de línea y sangría ──
    if (lang === 'python' && atLineStart && parenDepth === 0) {
      let j = i;
      let col = 0;
      while (j < src.length && (src[j] === ' ' || src[j] === '\t')) {
        col += src[j] === '\t' ? 4 : 1;
        j += 1;
      }
      const isBlank = j >= src.length || src[j] === '\n' || src.startsWith(commentPrefix, j);
      if (isBlank) {
        // consumir la línea sin tokens
        while (j < src.length && src[j] !== '\n') j += 1;
        i = j;
        if (src[i] === '\n') {
          i += 1;
          line += 1;
        }
        continue;
      }
      if (col > indents[indents.length - 1]) {
        indents.push(col);
        push('indent', '');
      } else {
        while (col < indents[indents.length - 1]) {
          indents.pop();
          push('dedent', '');
        }
        if (col !== indents[indents.length - 1]) {
          throw new CTErr('SyntaxError', 'unindent does not match any outer indentation level', line);
        }
      }
      atLineStart = false;
      i = j;
      continue;
    }

    const c = src[i];

    if (c === '\n') {
      i += 1;
      if (lang === 'python') {
        if (parenDepth === 0) {
          push('nl', '');
          atLineStart = true;
        }
      } else if (parenDepth === 0) {
        push('nl', '');
      }
      line += 1;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      i += 1;
      continue;
    }
    if (src.startsWith(commentPrefix, i)) {
      while (i < src.length && src[i] !== '\n') i += 1;
      continue;
    }
    if (c === '"' || c === "'") {
      const { raw, isF } = readString(c);
      push(isF ? 'fstr' : 'str', raw);
      continue;
    }
    // prefijo f antes de comilla (python)
    if (lang === 'python' && (c === 'f' || c === 'F') && (src[i + 1] === '"' || src[i + 1] === "'")) {
      const quote = src[i + 1];
      const { raw } = readString(quote);
      push('fstr', raw);
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9]/.test(src[j])) j += 1;
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] ?? '')) {
        j += 1;
        while (j < src.length && /[0-9]/.test(src[j])) j += 1;
      }
      push('num', src.slice(i, j));
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j += 1;
      const word = src.slice(i, j);
      push(kws.has(word) ? 'kw' : 'id', word);
      i = j;
      continue;
    }
    const two = src.slice(i, i + 2);
    const three = src.slice(i, i + 3);
    if (three === '===') {
      push('op', three);
      i += 3;
      continue;
    }
    if (three === '!==') {
      push('op', three);
      i += 3;
      continue;
    }
    if (ops.includes(two)) {
      push('op', two);
      i += 2;
      continue;
    }
    if (singles.includes(c)) {
      if (c === '(' || c === '[' || c === '{') parenDepth += 1;
      if (c === ')' || c === ']' || c === '}') parenDepth = Math.max(0, parenDepth - 1);
      if (lang === 'python' && c === '#') {
        while (i < src.length && src[i] !== '\n') i += 1;
        continue;
      }
      push('op', c);
      i += 1;
      continue;
    }
    throw new CTErr('SyntaxError', `unexpected character '${c}'`, line);
  }

  // cerrar sangrías de python
  if (lang === 'python') {
    while (indents.length > 1) {
      indents.pop();
      push('dedent', '');
    }
    push('nl', '');
  }
  push('eof', '');
  return toks;
}

// ── parser: helpers compartidos ──────────────────────────────────────────────

class Parser {
  toks: Tok[];
  i = 0;
  lang: LangId;

  constructor(lang: LangId, toks: Tok[]) {
    this.lang = lang;
    this.toks = toks;
  }

  peek(k = 0): Tok {
    return this.toks[Math.min(this.i + k, this.toks.length - 1)];
  }
  next(): Tok {
    const t = this.toks[this.i];
    if (this.i < this.toks.length - 1) this.i += 1;
    return t;
  }
  is(v: string, k = 0): boolean {
    const t = this.peek(k);
    return (t.t === 'op' || t.t === 'kw') && t.v === v;
  }
  eat(v: string): boolean {
    if (this.is(v)) {
      this.next();
      return true;
    }
    return false;
  }
  expect(v: string): Tok {
    if (!this.is(v)) {
      const t = this.peek();
      throw new CTErr(
        'SyntaxError',
        `expected '${v}' but found '${t.v || t.t}'`,
        t.line
      );
    }
    return this.next();
  }
  expectId(): string {
    const t = this.peek();
    if (t.t !== 'id') {
      throw new CTErr('SyntaxError', `expected identifier, found '${t.v || t.t}'`, t.line);
    }
    this.next();
    return t.v;
  }
  atEol(): boolean {
    const t = this.peek();
    return t.t === 'nl' || t.t === 'eof' || (t.t === 'kw' && t.v === 'end');
  }
  skipNl(): void {
    while (this.peek().t === 'nl') this.next();
  }
}

// ── parser: expresiones (precedencia, compartido) ────────────────────────────

function parseExpr(p: Parser): Expr {
  return parseLogic(p);
}

function parseLogic(p: Parser): Expr {
  const andOr = p.lang === 'python' ? ['and', 'or'] : p.lang === 'luau' ? ['and', 'or'] : ['&&', '||'];
  let l = parseComparison(p);
  while (
    (p.peek().t === 'kw' && andOr.includes(p.peek().v)) ||
    (p.lang === 'javascript' && p.is('&&')) ||
    (p.lang === 'javascript' && p.is('||'))
  ) {
    const t = p.next();
    const op: 'and' | 'or' =
      t.v === 'and' || t.v === '&&' ? 'and' : 'or';
    const r = parseComparison(p);
    l = { k: 'logic', op, l, r };
  }
  return l;
}

function parseComparison(p: Parser): Expr {
  const cmpOps =
    p.lang === 'luau'
      ? ['<', '>', '<=', '>=', '==', '~=']
      : ['<', '>', '<=', '>=', '==', '!=', '===', '!=='];
  let l = parseConcat(p);
  for (;;) {
    const t = p.peek();
    if ((t.t === 'op' && cmpOps.includes(t.v)) || (p.lang === 'python' && t.t === 'kw' && (t.v === 'in' || t.v === 'is'))) {
      p.next();
      if (t.v === 'is') {
        // `is` / `is not` → comparación de identidad (aprox. igualdad)
        const isNot = p.eat('not');
        const r = parseConcat(p);
        l = { k: 'bin', op: isNot ? '!=' : '==', l, r, line: t.line };
      } else {
        const r = parseConcat(p);
        l = { k: 'bin', op: t.v === '~=' ? '!=' : t.v, l, r, line: t.line };
      }
    } else break;
  }
  return l;
}

/** concat: '..' (luau) / '+' con coerción js / '+' estricto py */
function parseConcat(p: Parser): Expr {
  if (p.lang === 'luau') {
    let l = parseAdditive(p);
    while (p.is('..')) {
      const t = p.next();
      const r = parseAdditive(p);
      l = { k: 'bin', op: '..', l, r, line: t.line };
    }
    return l;
  }
  return parseAdditive(p);
}

function parseAdditive(p: Parser): Expr {
  let l = parseMultiplicative(p);
  for (;;) {
    const t = p.peek();
    if (p.is('+') || p.is('-')) {
      const line = t.line;
      p.next();
      const r = parseMultiplicative(p);
      l = { k: 'bin', op: t.v, l, r, line };
    } else break;
  }
  return l;
}

function parseMultiplicative(p: Parser): Expr {
  let l = parseUnary(p);
  for (;;) {
    const t = p.peek();
    if (p.is('*') || p.is('/') || p.is('%') || p.is('//') || p.is('**') || p.is('^')) {
      const line = t.line;
      p.next();
      const r = parseUnary(p);
      const op = t.v === '^' && p.lang === 'luau' ? '**' : t.v;
      l = { k: 'bin', op, l, r, line };
    } else break;
  }
  return l;
}

function parseUnary(p: Parser): Expr {
  const t = p.peek();
  if (p.is('-') || p.is('+')) {
    p.next();
    const e = parseUnary(p);
    return t.v === '-' ? { k: 'un', op: '-', e, line: t.line } : e;
  }
  if (p.lang === 'luau' && p.is('#')) {
    p.next();
    const e = parseUnary(p);
    return { k: 'un', op: '#', e, line: t.line };
  }
  if ((p.peek().t === 'kw' && p.peek().v === 'not') || (p.lang === 'javascript' && p.is('!'))) {
    p.next();
    const e = parseUnary(p);
    return { k: 'un', op: 'not', e, line: t.line };
  }
  if (p.lang === 'javascript' && p.is('typeof')) {
    p.next();
    const e = parseUnary(p);
    return { k: 'un', op: 'typeof', e, line: t.line };
  }
  return parsePostfix(p);
}

function parsePostfix(p: Parser): Expr {
  let e = parsePrimary(p);
  for (;;) {
    const t = p.peek();
    if (p.is('(')) {
      p.next();
      const args: Expr[] = [];
      p.skipNl();
      while (!p.is(')')) {
        args.push(parseExpr(p));
        p.skipNl();
        if (!p.eat(',')) break;
        p.skipNl();
      }
      p.skipNl();
      p.expect(')');
      e = { k: 'call', callee: e, args, line: t.line };
    } else if (p.is('[')) {
      p.next();
      const idx = parseExpr(p);
      p.skipNl();
      p.expect(']');
      e = { k: 'index', obj: e, idx, line: t.line };
    } else if (p.is('.') || p.is('::')) {
      p.next();
      const name = p.expectId();
      e = { k: 'member', obj: e, name, line: t.line };
    } else if (p.lang === 'luau' && p.is(':')) {
      p.next();
      const name = p.expectId();
      // llamada a método con ':' → la convertimos en call de member
      p.expect('(');
      const args: Expr[] = [];
      while (!p.is(')')) {
        args.push(parseExpr(p));
        if (!p.eat(',')) break;
      }
      p.expect(')');
      const callee: Expr = { k: 'member', obj: e, name, line: t.line };
      e = { k: 'call', callee, args, line: t.line };
    } else break;
  }
  return e;
}

function parsePrimary(p: Parser): Expr {
  const t = p.peek();
  if (t.t === 'num') {
    p.next();
    return { k: 'num', v: parseFloat(t.v) };
  }
  if (t.t === 'str') {
    p.next();
    return { k: 'str', v: t.v };
  }
  if (t.t === 'fstr') {
    p.next();
    return parseFString(p, t.v, t.line);
  }
  if (t.t === 'kw') {
    if (t.v === 'this') {
      p.next();
      return { k: 'ident', name: 'this', line: t.line };
    }
    if (t.v === 'None' || t.v === 'nil' || t.v === 'null' || t.v === 'undefined') {
      p.next();
      return { k: 'nil' };
    }
    if (t.v === 'True' || t.v === 'true' || t.v === 'false' || t.v === 'False') {
      p.next();
      return { k: 'bool', v: t.v === 'True' || t.v === 'true' };
    }
    if (p.lang === 'javascript' && t.v === 'new') {
      p.next();
      const e = parsePostfix(p);
      return e;
    }
    if (p.lang === 'javascript' && t.v === 'function') {
      // expresión función anónima
      p.next();
      p.expect('(');
      const params = parseParamList(p);
      const body = parseJsBlock(p);
      return { k: 'fn', params, body };
    }
    if (p.lang === 'luau' && t.v === 'function') {
      // función anónima luau: function(a, b) ... end
      p.next();
      p.expect('(');
      const params = parseParamList(p);
      const body = (p as unknown as LuaParser).parseBlockUntil('end');
      p.expect('end');
      return { k: 'fn', params, body };
    }
  }
  if (p.lang === 'javascript' && p.is('(')) {
    // posible arrow: hacemos backtrack
    const save = p.i;
    p.next();
    const params: string[] = [];
    let ok = true;
    p.skipNl();
    while (!p.is(')')) {
      const id = p.peek();
      if (id.t !== 'id') {
        ok = false;
        break;
      }
      p.next();
      params.push(id.v);
      p.skipNl();
      if (!p.eat(',')) break;
      p.skipNl();
    }
    if (ok && p.eat(')') && p.is('=>')) {
      p.next();
      // cuerpo: bloque o expresión
      if (p.is('{')) {
        const body = parseJsBlock(p);
        return { k: 'fn', params, body };
      }
      const e = parseExpr(p);
      return { k: 'fn', params, body: [{ k: 'return', expr: e }] };
    }
    p.i = save; // no era arrow: paréntesis normal
  }
  if (p.is('(')) {
    p.next();
    p.skipNl();
    const e = parseExpr(p);
    p.skipNl();
    p.expect(')');
    return e;
  }
  if (p.is('[')) {
    p.next();
    p.skipNl();
    const items: Expr[] = [];
    while (!p.is(']')) {
      items.push(parseExpr(p));
      p.skipNl();
      if (!p.eat(',')) break;
      p.skipNl();
    }
    p.skipNl();
    p.expect(']');
    return { k: 'list', items };
  }
  if (p.is('{')) {
    return parseBraces(p);
  }
  if (t.t === 'id') {
    p.next();
    return { k: 'ident', name: t.v, line: t.line };
  }
  throw new CTErr('SyntaxError', `unexpected '${t.v || t.t}'`, t.line);
}

/** constructor de diccionario (py/js) o tabla (luau) */
function parseBraces(p: Parser): Expr {
  const isLuau = p.lang === 'luau';
  p.next(); // {
  p.skipNl();
  const entries: { key: Expr; value: Expr }[] = [];
  const items: Expr[] = [];
  while (!p.is('}')) {
    if (isLuau) {
      // forma: expr | name = expr | [expr] = expr
      if (p.peek().t === 'id' && p.peek(1).t === 'op' && p.peek(1).v === '=') {
        const name = p.expectId();
        p.expect('=');
        const value = parseExpr(p);
        entries.push({ key: { k: 'str', v: name }, value });
      } else if (p.is('[')) {
        p.next();
        const key = parseExpr(p);
        p.expect(']');
        p.expect('=');
        const value = parseExpr(p);
        entries.push({ key, value });
      } else {
        items.push(parseExpr(p));
      }
    } else {
      // py/js: clave = literal string/num/ident (ident → como cadena para js dict)
      const keyTok = p.peek();
      let key: Expr;
      if ((keyTok.t === 'str' || keyTok.t === 'num') || (keyTok.t === 'id' && !p.is(':'))) {
        p.next();
        key = keyTok.t === 'str' ? { k: 'str', v: keyTok.v } : keyTok.t === 'num' ? { k: 'num', v: parseFloat(keyTok.v) } : { k: 'str', v: keyTok.v };
      } else {
        key = parseExpr(p);
      }
      if (p.eat(':')) {
        const value = parseExpr(p);
        entries.push({ key, value });
      } else {
        // js shorthand {a} → {'a': a}
        items.push(key);
      }
    }
    p.skipNl();
    if (!p.eat(',')) break;
    p.skipNl();
  }
  p.skipNl();
  p.expect('}');
  if (isLuau) {
    return { k: 'luatable', entries, items };
  }
  return { k: 'map', entries };
}

/** f-string: divide texto y expresiones {…} y las parsea */
function parseFString(p: Parser, raw: string, line: number): Expr {
  const parts: Expr[] = [];
  let buf = '';
  let i = 0;
  while (i < raw.length) {
    const c = raw[i];
    if (c === '{' && raw[i + 1] === '{') {
      buf += '{';
      i += 2;
      continue;
    }
    if (c === '}' && raw[i + 1] === '}') {
      buf += '}';
      i += 2;
      continue;
    }
    if (c === '{') {
      if (buf) {
        parts.push({ k: 'str', v: buf });
        buf = '';
      }
      let depth = 1;
      let j = i + 1;
      let exprSrc = '';
      while (j < raw.length && depth > 0) {
        if (raw[j] === '{') depth += 1;
        if (raw[j] === '}') {
          depth -= 1;
          if (depth === 0) break;
        }
        exprSrc += raw[j];
        j += 1;
      }
      if (depth !== 0) throw new CTErr('SyntaxError', "f-string: expected '}'", line);
      // quitar formato :spec final (soporta {x:.2f} básico → lo ignoramos)
      const cleanExpr = stripFormatSpec(exprSrc);
      const sub = new Parser('python', lex('python', cleanExpr));
      const e = parseExpr(sub);
      parts.push(e);
      i = j + 1;
      continue;
    }
    buf += c;
    i += 1;
  }
  if (buf) parts.push({ k: 'str', v: buf });
  if (parts.length === 0) return { k: 'str', v: '' };
  if (parts.length === 1) return parts[0];
  // concatenación con formato python (str() de cada parte)
  let acc: Expr = parts[0];
  for (let k = 1; k < parts.length; k++) {
    acc = { k: 'fcat', l: acc, r: parts[k] };
  }
  return acc;
}

/** separa "expr:spec" → expr (ignora specs tipo .2f) */
function stripFormatSpec(src: string): string {
  let depth = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '(' || c === '[' || c === '{') depth += 1;
    if (c === ')' || c === ']' || c === '}') depth -= 1;
    if (c === ':' && depth === 0) {
      const prev = src.slice(0, i);
      // evita cortar en '::' o en comparaciones
      if (src[i + 1] !== '=' && !prev.endsWith(':')) return prev;
    }
  }
  return src;
}

// ── parser: python ───────────────────────────────────────────────────────────

class PyParser extends Parser {
  constructor(toks: Tok[]) {
    super('python', toks);
  }

  parseProgram(): Stmt[] {
    const out: Stmt[] = [];
    this.skipNl();
    while (this.peek().t !== 'eof') {
      out.push(...this.parseStatement());
      this.skipNl();
    }
    return out;
  }

  /** un bloque tras ':' */
  parseBlock(): Stmt[] {
    this.expect(':');
    if (this.peek().t !== 'nl') {
      // bloque inline (una línea)
      return this.parseSimpleLine();
    }
    this.skipNl();
    if (this.peek().t !== 'indent') {
      const t = this.peek();
      throw new CTErr('SyntaxError', 'expected an indented block', t.line);
    }
    this.next();
    const out: Stmt[] = [];
    this.skipNl();
    while (this.peek().t !== 'dedent' && this.peek().t !== 'eof') {
      out.push(...this.parseStatement());
      this.skipNl();
    }
    if (this.peek().t === 'dedent') this.next();
    return out;
  }

  parseSimpleLine(): Stmt[] {
    const out: Stmt[] = [];
    for (;;) {
      out.push(this.parseSimple());
      if (this.eat(';')) continue;
      break;
    }
    return out;
  }

  parseStatement(): Stmt[] {
    const t = this.peek();
    if (t.t === 'kw') {
      switch (t.v) {
        case 'if':
          return [this.parseIf()];
        case 'while': {
          this.next();
          const cond = parseExpr(this);
          const body = this.parseBlock();
          return [{ k: 'while', cond, body }];
        }
        case 'for': {
          this.next();
          const names: string[] = [this.expectId()];
          while (this.eat(',')) names.push(this.expectId());
          this.expect('in');
          // range(...) especial → forrange
          const iter = parseExpr(this);
          const body = this.parseBlock();
          const call = iter as unknown as { k: string; callee?: Expr; args?: Expr[] };
          if (
            call.k === 'call' &&
            call.callee &&
            (call.callee as { k: string; name?: string }).k === 'ident' &&
            (call.callee as { name?: string }).name === 'range'
          ) {
            const args = call.args ?? [];
            return [
              {
                k: 'forrange',
                varName: names[0],
                start: args.length >= 2 ? args[0] : { k: 'num', v: 0 },
                end: args.length >= 2 ? args[1] : args[0] ?? { k: 'num', v: 0 },
                step: args.length >= 3 ? args[2] : undefined,
                body,
              },
            ];
          }
          return [{ k: 'forin', varNames: names, iter, body }];
        }
        case 'def': {
          this.next();
          const name = this.expectId();
          this.expect('(');
          const params = parseParamList(this);
          // anotación de retorno: -> tipo
          if (this.eat('->')) skipTypeAnnotation(this);
          const body = this.parseBlock();
          return [{ k: 'func', name, params, body }];
        }
        case 'class': {
          this.next();
          const name = this.expectId();
          // paréntesis opcional (herencia no soportada → ignora bases simples)
          if (this.is('(')) {
            this.next();
            while (!this.is(')') && this.peek().t !== 'nl' && this.peek().t !== 'eof') this.next();
            this.expect(')');
          }
          const body = this.parseBlock();
          const methods: { name: string; params: string[]; body: Stmt[] }[] = [];
          for (const st of body) {
            if (st.k === 'func') methods.push({ name: st.name, params: st.params, body: st.body });
          }
          return [{ k: 'class', name, methods }];
        }
        case 'try': {
          this.next();
          const body = this.parseBlock();
          let catchVar: string | null = null;
          let catchBody: Stmt[] = [];
          let finallyBody: Stmt[] = [];
          this.skipNl();
          if (this.is('except')) {
            this.next();
            // except ValueError as e:  |  except:
            if (this.peek().t === 'id') {
              this.next();
              if (this.eat('as')) catchVar = this.expectId();
            }
            catchBody = this.parseBlock();
            this.skipNl();
          }
          if (this.is('finally')) {
            this.next();
            finallyBody = this.parseBlock();
          }
          return [{ k: 'try', body, catchVar, catchBody, finallyBody }];
        }
        case 'raise': {
          this.next();
          let cls = 'Exception';
          let msg: Expr | undefined;
          if (this.peek().t === 'id') {
            cls = this.next().v;
            if (this.is('(')) {
              this.next();
              if (!this.is(')')) msg = parseExpr(this);
              this.expect(')');
            }
          }
          return [{ k: 'raise', cls, msg, line: t.line }];
        }
        case 'return': {
          this.next();
          if (this.atEol() || this.is(';')) return [{ k: 'return' }];
          return [{ k: 'return', expr: parseExpr(this) }];
        }
        case 'break':
          this.next();
          return [{ k: 'break' }];
        case 'continue':
          this.next();
          return [{ k: 'continue' }];
        case 'pass':
          this.next();
          return [];
        case 'import':
        case 'from':
        case 'lambda':
        case 'global':
        case 'del':
        case 'with':
        case 'assert':
        case 'yield':
          throw new CTErr('SyntaxError', `unsupported: ${t.v}`, t.line);
        case 'input':
          throw new CTErr('RuntimeError', "input() is not available in this demo", t.line);
      }
    }
    return this.parseSimpleLine();
  }

  parseSimple(): Stmt {
    const t = this.peek();
    const line = t.line;
    // asignación / aumento
    if (t.t === 'id') {
      const save = this.i;
      const name = this.next().v;
      // anotación: name: tipo = valor
      if (this.is(':')) {
        this.next();
        skipTypeAnnotation(this);
      }
      if (this.is('=')) {
        this.next();
        const init = parseExpr(this);
        return { k: 'var', name, init, line };
      }
      if (this.is('+=') || this.is('-=') || this.is('*=') || this.is('/=') || this.is('//=')) {
        const op = this.next().v;
        const expr = parseExpr(this);
        const target: Expr = { k: 'ident', name, line };
        return { k: 'assign', target, op: op.slice(0, -1), expr, line };
      }
      // asignación a índice/miembro: obj.x = ... / a[i] = ...
      this.i = save;
      const target = parsePostfix(this);
      if (this.is('=')) {
        this.next();
        const expr = parseExpr(this);
        return { k: 'assign', target, op: '=', expr, line };
      }
      if (this.is('+=') || this.is('-=') || this.is('*=') || this.is('/=')) {
        const op = this.next().v;
        const expr = parseExpr(this);
        return { k: 'assign', target, op: op.slice(0, -1), expr, line };
      }
      // expresión suelta
      const expr = target;
      return { k: 'exprstmt', expr };
    }
    // llamadas u otras expresiones
    const expr = parseExpr(this);
    return { k: 'exprstmt', expr };
  }

  parseIf(): Stmt {
    this.expect('if');
    const cond = parseExpr(this);
    const then = this.parseBlock();
    this.skipNl();
    const elifs: { cond: Expr; body: Stmt[] }[] = [];
    let els: Stmt[] | undefined;
    for (;;) {
      if (this.is('elif')) {
        this.next();
        const c = parseExpr(this);
        const b = this.parseBlock();
        elifs.push({ cond: c, body: b });
        this.skipNl();
        continue;
      }
      if (this.is('else')) {
        this.next();
        els = this.parseBlock();
      }
      break;
    }
    return { k: 'if', cond, then, elifs, else: els };
  }
}

function parseParamList(p: Parser): string[] {
  const params: string[] = [];
  p.skipNl();
  while (!p.is(')')) {
    const name = p.expectId();
    // anotación de parámetro: name: tipo
    if (p.is(':')) {
      p.next();
      skipTypeAnnotation(p);
    }
    // valor por defecto no soportado → error claro
    if (p.is('=')) {
      throw new CTErr('SyntaxError', 'default parameter values are not supported in this demo', p.peek().line);
    }
    params.push(name);
    p.skipNl();
    if (!p.eat(',')) break;
    p.skipNl();
  }
  p.skipNl();
  p.expect(')');
  return params;
}

/** consume una anotación de tipo: tokens balanceados hasta , ) = : o fin */
function skipTypeAnnotation(p: Parser): void {
  let depth = 0;
  for (;;) {
    const t = p.peek();
    if (t.t === 'eof') break;
    if (depth === 0 && (t.v === '=' || t.v === ')' || t.v === ',' || t.v === ':')) break;
    if (depth === 0 && t.t === 'nl') break;
    if (t.v === '(' || t.v === '[' || t.v === '{') depth += 1;
    if (t.v === ')' || t.v === ']' || t.v === '}') depth -= 1;
    p.next();
  }
}

// ── parser: luau ─────────────────────────────────────────────────────────────

class LuaParser extends Parser {
  constructor(toks: Tok[]) {
    super('luau', toks);
  }

  parseProgram(): Stmt[] {
    const out: Stmt[] = [];
    this.skipNl();
    while (this.peek().t !== 'eof') {
      if (this.peek().t === 'nl') {
        this.next();
        continue;
      }
      out.push(...this.parseStatement());
      this.skipNl();
    }
    return out;
  }

  parseBlockUntil(...enders: string[]): Stmt[] {
    const out: Stmt[] = [];
    this.skipNl();
    for (;;) {
      const t = this.peek();
      if (t.t === 'eof') break;
      if (t.t === 'kw' && enders.includes(t.v)) break;
      if (t.t === 'nl') {
        this.next();
        continue;
      }
      out.push(...this.parseStatement());
      this.skipNl();
    }
    return out;
  }

  parseStatement(): Stmt[] {
    const t = this.peek();
    if (t.t === 'kw') {
      switch (t.v) {
        case 'local': {
          if (this.peek(1).t === 'kw' && this.peek(1).v === 'function') {
            this.next();
            this.next();
            const name = this.expectId();
            this.expect('(');
            const params = parseParamList(this);
            const body = this.parseBlockUntil('end');
            this.expect('end');
            return [{ k: 'func', name, params, body }];
          }
          this.next();
          const name = this.expectId();
          // anotación de tipo local x: number = 1
          if (this.is(':')) {
            this.next();
            skipTypeAnnotation(this);
          }
          if (this.eat('=')) {
            const init = parseExpr(this);
            return [{ k: 'var', name, init, line: t.line }];
          }
          return [{ k: 'var', name, init: { k: 'nil' }, line: t.line }];
        }
        case 'function': {
          this.next();
          // function name(...) o function Obj.method(...)
          const name = this.expectId();
          while (this.is('.') || this.is(':')) {
            this.next();
            this.expectId();
          }
          this.expect('(');
          const params = parseParamList(this);
          const body = this.parseBlockUntil('end');
          this.expect('end');
          return [{ k: 'func', name, params, body }];
        }
        case 'if': {
          this.next();
          const cond = parseExpr(this);
          this.expect('then');
          const then = this.parseBlockUntil('elseif', 'else', 'end');
          const elifs: { cond: Expr; body: Stmt[] }[] = [];
          let els: Stmt[] | undefined;
          for (;;) {
            if (this.is('elseif')) {
              this.next();
              const c = parseExpr(this);
              this.expect('then');
              const b = this.parseBlockUntil('elseif', 'else', 'end');
              elifs.push({ cond: c, body: b });
              continue;
            }
            if (this.is('else')) {
              this.next();
              els = this.parseBlockUntil('end');
              this.expect('end');
            } else {
              this.expect('end');
            }
            break;
          }
          return [{ k: 'if', cond, then, elifs, else: els }];
        }
        case 'while': {
          this.next();
          const cond = parseExpr(this);
          this.expect('do');
          const body = this.parseBlockUntil('end');
          this.expect('end');
          return [{ k: 'while', cond, body }];
        }
        case 'for': {
          this.next();
          const n1 = this.expectId();
          if (this.is('=')) {
            this.next();
            const start = parseExpr(this);
            this.expect(',');
            const end = parseExpr(this);
            let step: Expr | undefined;
            if (this.eat(',')) step = parseExpr(this);
            this.expect('do');
            const body = this.parseBlockUntil('end');
            this.expect('end');
            return [{ k: 'forrange', varName: n1, start, end, step, body }];
          }
          // for a, b in expr do
          const names = [n1];
          while (this.eat(',')) names.push(this.expectId());
          this.expect('in');
          const iter = parseExpr(this);
          this.expect('do');
          const body = this.parseBlockUntil('end');
          this.expect('end');
          return [{ k: 'forin', varNames: names, iter, body }];
        }
        case 'return': {
          this.next();
          if (this.atEol()) return [{ k: 'return' }];
          return [{ k: 'return', expr: parseExpr(this) }];
        }
        case 'break':
          this.next();
          return [{ k: 'break' }];
        case 'end':
        case 'else':
        case 'elseif':
        case 'until':
          return [];
        case 'repeat':
          throw new CTErr('SyntaxError', 'unsupported: repeat-until', t.line);
        case 'goto':
          throw new CTErr('SyntaxError', 'unsupported: goto', t.line);
      }
    }
    // asignación / llamada
    const target = parsePostfix(this);
    if (this.is('=')) {
      this.next();
      const expr = parseExpr(this);
      return [{ k: 'assign', target, op: '=', expr, line: t.line }];
    }
    return [{ k: 'exprstmt', expr: target }];
  }
}

// ── parser: javascript ───────────────────────────────────────────────────────

class JsParser extends Parser {
  constructor(toks: Tok[]) {
    super('javascript', toks);
  }

  parseProgram(): Stmt[] {
    const out: Stmt[] = [];
    this.skipNl();
    while (this.peek().t !== 'eof') {
      if (this.peek().t === 'nl') {
        this.next();
        continue;
      }
      out.push(...this.parseStatement());
      this.endStatement();
    }
    return out;
  }

  endStatement(): void {
    if (this.eat(';')) {
      this.skipNl();
      return;
    }
    this.skipNl();
  }

  parseStatement(): Stmt[] {
    this.skipNl();
    const t = this.peek();
    if (t.t === 'kw') {
      switch (t.v) {
        case 'const':
        case 'let':
        case 'var': {
          this.next();
          const name = this.expectId();
          if (this.eat('=')) {
            const init = parseExpr(this);
            return [{ k: 'var', name, init, line: t.line }];
          }
          return [{ k: 'var', name, init: { k: 'nil' }, line: t.line }];
        }
        case 'function': {
          this.next();
          const name = this.expectId();
          this.expect('(');
          const params = parseParamList(this);
          const body = parseJsBlock(this);
          return [{ k: 'func', name, params, body }];
        }
        case 'if': {
          this.next();
          this.expect('(');
          const cond = parseExpr(this);
          this.expect(')');
          this.skipNl();
          const then = this.is('{') ? parseJsBlock(this) : this.parseStatement();
          let els: Stmt[] | undefined;
          this.skipNl();
          if (this.is('else')) {
            this.next();
            this.skipNl();
            els = this.is('{') ? parseJsBlock(this) : this.parseStatement();
          }
          return [{ k: 'if', cond, then, elifs: [], else: els }];
        }
        case 'while': {
          this.next();
          this.expect('(');
          const cond = parseExpr(this);
          this.expect(')');
          this.skipNl();
          const body = this.is('{') ? parseJsBlock(this) : this.parseStatement();
          return [{ k: 'while', cond, body }];
        }
        case 'for': {
          this.next();
          this.expect('(');
          this.skipNl();
          // for (const x of arr)
          if ((this.is('const') || this.is('let') || this.is('var')) && this.peek(1).t === 'id' && this.peek(2).t === 'kw' && this.peek(2).v === 'of') {
            this.next();
            const name = this.expectId();
            this.next(); // of
            const iter = parseExpr(this);
            this.expect(')');
            this.skipNl();
            const body = this.is('{') ? parseJsBlock(this) : this.parseStatement();
            return [{ k: 'forin', varNames: [name], iter, body }];
          }
          // for (const x in obj) no soportado
          if ((this.is('const') || this.is('let') || this.is('var')) && this.peek(1).t === 'id' && this.peek(2).t === 'kw' && this.peek(2).v === 'in') {
            throw new CTErr('SyntaxError', 'unsupported: for-in (use for-of)', t.line);
          }
          // clásico: for (init; cond; update)
          let init: Stmt[] | null = null;
          if (this.is(';')) {
            this.next();
          } else {
            init = this.parseStatement();
            this.expect(';');
          }
          let cond: Expr | undefined;
          if (!this.is(';')) cond = parseExpr(this);
          this.expect(';');
          let update: Stmt | null = null;
          if (!this.is(')')) update = this.parseSimpleUpdate();
          this.expect(')');
          this.skipNl();
          const body = this.is('{') ? parseJsBlock(this) : this.parseStatement();
          return [{ k: 'forc', init, cond, update, body }];
        }
        case 'return': {
          this.next();
          const nt = this.peek();
          if (nt.t === 'nl' || nt.t === 'eof' || nt.t === 'op' && (nt.v === ';' || nt.v === '}')) {
            return [{ k: 'return' }];
          }
          return [{ k: 'return', expr: parseExpr(this) }];
        }
        case 'break':
          this.next();
          return [{ k: 'break' }];
        case 'continue':
          this.next();
          return [{ k: 'continue' }];
        case 'class': {
          // clases js básicas: constructor + métodos (extends une métodos del padre)
          this.next();
          const cname = this.expectId();
          let parent: string | undefined;
          if (this.eat('extends')) parent = this.expectId();
          this.expect('{');
          const methods: { name: string; params: string[]; body: Stmt[] }[] = [];
          this.skipNl();
          while (!this.is('}') && this.peek().t !== 'eof') {
            const mname = this.expectId();
            this.expect('(');
            const params = parseParamList(this);
            const body = parseJsBlock(this);
            methods.push({ name: mname, params, body });
            this.skipNl();
          }
          this.expect('}');
          return [{ k: 'class', name: cname, parent, methods }];
        }
        case 'try':
        case 'throw':
        case 'async':
        case 'await':
        case 'import':
        case 'export':
        case 'switch':
        case 'delete':
        case 'do':
        case 'yield':
          throw new CTErr('SyntaxError', `unsupported: ${t.v}`, t.line);
      }
    }
    return [this.parseSimpleUpdate()];
  }

  /** instrucción simple: asignación, incremento o expresión */
  parseSimpleUpdate(): Stmt {
    const t = this.peek();
    const line = t.line;
    if (t.t === 'id') {
      const save = this.i;
      this.next();
      const target: Expr = { k: 'ident', name: t.v, line };
      if (this.is('=')) {
        this.next();
        const expr = parseExpr(this);
        return { k: 'assign', target, op: '=', expr, line };
      }
      if (this.is('+=') || this.is('-=') || this.is('*=') || this.is('/=') || this.is('%=')) {
        const op = this.next().v;
        const expr = parseExpr(this);
        return { k: 'assign', target, op: op.slice(0, -1), expr, line };
      }
      if (this.is('++') || this.is('--')) {
        const op = this.next().v as '++' | '--';
        return { k: 'post', target, op, line };
      }
      // postfix sobre member/index: obj.x++, arr[i]--
      const withPost = parsePostfixFrom(this, target);
      if (this.is('=')) {
        this.next();
        const expr = parseExpr(this);
        return { k: 'assign', target: withPost, op: '=', expr, line };
      }
      if (this.is('+=') || this.is('-=') || this.is('*=') || this.is('/=')) {
        const op = this.next().v;
        const expr = parseExpr(this);
        return { k: 'assign', target: withPost, op: op.slice(0, -1), expr, line };
      }
      if (this.is('++') || this.is('--')) {
        const op = this.next().v as '++' | '--';
        return { k: 'post', target: withPost, op, line };
      }
      this.i = save;
    }
    const expr = parseExpr(this);
    if (this.is('++') || this.is('--')) {
      const op = this.next().v as '++' | '--';
      return { k: 'post', target: expr, op, line };
    }
    if (this.is('=')) {
      this.next();
      const rhs = parseExpr(this);
      return { k: 'assign', target: expr, op: '=', expr: rhs, line };
    }
    if (this.is('+=') || this.is('-=') || this.is('*=') || this.is('/=')) {
      const op = this.next().v;
      const rhs = parseExpr(this);
      return { k: 'assign', target: expr, op: op.slice(0, -1), expr: rhs, line };
    }
    return { k: 'exprstmt', expr };
  }
}

/** continúa el postfix desde una expresión ya parseada */
function parsePostfixFrom(p: Parser, e: Expr): Expr {
  // reimplementa el bucle de parsePostfix partiendo de e
  for (;;) {
    if (p.is('(')) {
      const t = p.peek();
      p.next();
      const args: Expr[] = [];
      p.skipNl();
      while (!p.is(')')) {
        args.push(parseExpr(p));
        p.skipNl();
        if (!p.eat(',')) break;
        p.skipNl();
      }
      p.skipNl();
      p.expect(')');
      e = { k: 'call', callee: e, args, line: t.line };
    } else if (p.is('[')) {
      p.next();
      const idx = parseExpr(p);
      p.skipNl();
      p.expect(']');
      e = { k: 'index', obj: e, idx, line: p.peek().line };
    } else if (p.is('.')) {
      p.next();
      const name = p.expectId();
      e = { k: 'member', obj: e, name, line: p.peek().line };
    } else break;
  }
  return e;
}

function parseJsBlock(p: Parser): Stmt[] {
  p.expect('{');
  const out: Stmt[] = [];
  p.skipNl();
  while (!p.is('}') && p.peek().t !== 'eof') {
    out.push(...(p as JsParser).parseStatement());
    (p as JsParser).endStatement();
    p.skipNl();
  }
  p.expect('}');
  return out;
}

// ── tabla de símbolos de ejecución ───────────────────────────────────────────

class Interp {
  lang: LangId;
  out: TerminalLine[] = [];
  steps = 0;
  outCapped = false;
  connections: { inst: RbxInst; ev: string; fn: Val }[] = [];
  globals = new Env(null);

  constructor(lang: LangId) {
    this.lang = lang;
  }

  emit(text: string, kind: TerminalLine['kind'] = 'out'): void {
    if (this.out.length >= MAX_OUT) {
      if (!this.outCapped) {
        this.outCapped = true;
        this.out.push({ kind: 'sys', text: '... output limit reached' });
      }
      return;
    }
    this.out.push({ kind, text });
  }

  tick(line: number): void {
    this.steps += 1;
    if (this.steps > MAX_STEPS) {
      throw new CTErr('RuntimeError', 'execution budget exceeded (possible infinite loop)', line);
    }
  }

  // ── sentencias ──
  execBlock(stmts: Stmt[], env: Env): void {
    for (const s of stmts) this.exec(s, env);
  }

  exec(s: Stmt, env: Env): void {
    this.tick(0);
    switch (s.k) {
      case 'var': {
        const v = s.init.k === 'nil' && this.lang !== 'javascript' ? null : this.eval(s.init, env);
        env.vars.set(s.name, v);
        return;
      }
      case 'assign': {
        const v = this.eval(s.expr, env);
        this.assign(s.target, s.op, v, env);
        return;
      }
      case 'post': {
        const cur = this.eval(s.target, env);
        if (typeof cur !== 'number') {
          throw new CTErr('RuntimeError', `cannot apply ${s.op} to a non-number`, 0);
        }
        this.assign(s.target, '=', cur + (s.op === '++' ? 1 : -1), env);
        return;
      }
      case 'exprstmt':
        this.eval(s.expr, env);
        return;
      case 'if': {
        if (truthy(this.eval(s.cond, env), this.lang)) {
          this.execBlock(s.then, env);
          return;
        }
        for (const ei of s.elifs) {
          if (truthy(this.eval(ei.cond, env), this.lang)) {
            this.execBlock(ei.body, env);
            return;
          }
        }
        if (s.else) this.execBlock(s.else, env);
        return;
      }
      case 'while': {
        while (truthy(this.eval(s.cond, env), this.lang)) {
          this.tick(0);
          try {
            this.execBlock(s.body, env);
          } catch (e) {
            if (e instanceof BreakSig) break;
            if (e instanceof ContinueSig) continue;
            throw e;
          }
        }
        return;
      }
      case 'forrange': {
        const start = s.start ? this.num(this.eval(s.start, env)) : 0;
        const end = this.num(this.eval(s.end, env));
        const step = s.step ? this.num(this.eval(s.step, env)) : 1;
        if (step === 0) throw new CTErr('RuntimeError', 'step cannot be zero', 0);
        if (this.lang === 'luau') {
          // luau incluye el límite final
          for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
            this.tick(0);
            env.vars.set(s.varName, i);
            try {
              this.execBlock(s.body, env);
            } catch (e) {
              if (e instanceof BreakSig) break;
              if (e instanceof ContinueSig) continue;
              throw e;
            }
          }
          return;
        }
        for (let i = start; step > 0 ? i < end : i > end; i += step) {
          this.tick(0);
          env.vars.set(s.varName, i);
          try {
            this.execBlock(s.body, env);
          } catch (e) {
            if (e instanceof BreakSig) break;
            if (e instanceof ContinueSig) continue;
            throw e;
          }
        }
        return;
      }
      case 'forin': {
        const iter = this.eval(s.iter, env);
        const pairs = this.iterablePairs(iter, s.iter);
        for (const pair of pairs) {
          this.tick(0);
          if (s.varNames.length === 1) {
            env.vars.set(s.varNames[0], pair);
          } else {
            // (k, v): la pareja llega como lista [k, v]
            const lv =
              pair && typeof pair === 'object' && 't' in pair && pair.t === 'list'
                ? pair
                : null;
            env.vars.set(s.varNames[0], lv ? lv.items[0] ?? null : pair);
            env.vars.set(s.varNames[1], lv ? lv.items[1] ?? null : null);
          }
          try {
            this.execBlock(s.body, env);
          } catch (e) {
            if (e instanceof BreakSig) break;
            if (e instanceof ContinueSig) continue;
            throw e;
          }
        }
        return;
      }
      case 'forc': {
        const loopEnv = new Env(env);
        if (s.init) this.execBlock(s.init, loopEnv);
        for (;;) {
          this.tick(0);
          if (s.cond && !truthy(this.eval(s.cond, loopEnv), this.lang)) break;
          try {
            this.execBlock(s.body, loopEnv);
          } catch (e) {
            if (e instanceof BreakSig) break;
            if (!(e instanceof ContinueSig)) throw e;
          }
          if (s.update) this.exec(s.update, loopEnv);
        }
        return;
      }
      case 'func': {
        env.vars.set(s.name, {
          t: 'fn',
          params: s.params,
          body: s.body,
          env,
          name: s.name,
        });
        return;
      }
      case 'return':
        throw new ReturnSig(s.expr ? this.eval(s.expr, env) : null);
      case 'break':
        throw new BreakSig();
      case 'continue':
        throw new ContinueSig();
      case 'class': {
        let base: { t: 'class'; name: string; methods: Map<string, FnVal> } | null = null;
        if (s.parent) {
          const pv = env.get(s.parent);
          if (pv && typeof pv === 'object' && 't' in pv && pv.t === 'class') base = pv;
        }
        const methods = new Map<string, FnVal>(base ? base.methods : []);
        for (const m of s.methods) {
          methods.set(m.name, { t: 'fn', params: m.params, body: m.body, env, name: m.name });
        }
        env.vars.set(s.name, { t: 'class', name: s.name, methods });
        return;
      }
      case 'try': {
        try {
          try {
            this.execBlock(s.body, env);
          } catch (e) {
            if (e instanceof ReturnSig || e instanceof BreakSig || e instanceof ContinueSig) throw e;
            const catchEnv = new Env(env);
            void catchEnv;
            let cls = 'Exception';
            let msg = '';
            if (e instanceof PyErrorSig) {
              cls = e.cls;
              msg = e.msg;
            } else if (e instanceof CTErr) {
              cls = 'RuntimeError';
              msg = e.message;
            } else if (e instanceof Error) {
              cls = 'RuntimeError';
              msg = e.message;
            }
            if (s.catchVar) env.vars.set(s.catchVar, msg);
            if (s.catchBody.length > 0) {
              this.execBlock(s.catchBody, env);
            } else {
              throw e;
            }
          }
        } finally {
          if (s.finallyBody.length > 0) this.execBlock(s.finallyBody, env);
        }
        return;
      }
      case 'raise': {
        const msg = s.msg ? display(this.eval(s.msg, env), this.lang) : 'error raised';
        throw new PyErrorSig(s.cls, msg, s.line);
      }
    }
  }

  num(v: Val): number {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') {
      const n = parseFloat(v);
      if (!isNaN(n)) return n;
    }
    throw new CTErr('RuntimeError', `expected a number, got ${display(v, this.lang)}`, 0);
  }

  /** pares (k, v) para for-in según el tipo de valor */
  iterablePairs(iter: Val, node: Expr): Val[] {
    if (iter && typeof iter === 'object' && 't' in iter) {
      if (iter.t === 'list') return iter.items.map((x) => x);
      if (iter.t === 'map') {
        return [...iter.m.entries()].map(([k, v]) => LIST([k, v]));
      }
      if (iter.t === 'table') {
        // ipairs → (índice, valor); pairs → (clave, valor)
        const src = node as unknown as { k?: string };
        if (src?.k === 'call') {
          const callee = (node as unknown as { callee?: { k: string; name?: string } }).callee;
          const nm = callee && callee.k === 'ident' ? callee.name : callee && callee.k === 'member' ? callee.name : '';
          if (nm === 'ipairs') {
            return iter.list.map((x, i) => LIST([i + 1, x]));
          }
          if (nm === 'pairs') {
            return [...iter.map.entries()].map(([k, v]) => LIST([k, v]));
          }
        }
        return [
          ...iter.list.map((x, i) => LIST([i + 1, x])),
          ...[...iter.map.entries()].map(([k, v]) => LIST([k, v])),
        ];
      }
      if (iter.t === 'rbxinst') {
        throw new CTErr('RuntimeError', 'cannot iterate over an Instance', 0);
      }
    }
    if (typeof iter === 'string') {
      return [...iter].map((ch) => ch);
    }
    throw new CTErr('RuntimeError', `'${display(iter, this.lang)}' is not iterable`, 0);
  }

  /** asignación a ident / índice / miembro */
  assign(target: Expr, op: string, value: Val, env: Env): void {
    if (target.k === 'ident') {
      if (op === '=') {
        env.set(target.name, value);
        return;
      }
      const cur = env.get(target.name);
      if (cur === undefined) {
        throw new CTErr('RuntimeError', `unknown identifier '${target.name}'`, target.line);
      }
      env.set(target.name, this.applyBinop(op, cur, value, target.line));
      return;
    }
    if (target.k === 'index') {
      const obj = this.eval(target.obj, env);
      const idx = this.eval(target.idx, env);
      this.indexAssign(obj, idx, op, value, target.line);
      return;
    }
    if (target.k === 'member') {
      const obj = this.eval(target.obj, env);
      this.memberAssign(obj, target.name, op, value, target.line);
      return;
    }
    throw new CTErr('SyntaxError', 'invalid assignment target', 0);
  }

  indexAssign(obj: Val, idx: Val, op: string, value: Val, line: number): void {
    if (obj && typeof obj === 'object' && 't' in obj) {
      if (obj.t === 'list') {
        const i = this.num(idx);
        if (!Number.isInteger(i) || i < 0 || i >= obj.items.length) {
          throw new CTErr('RuntimeError', `list index ${fmtNum(i)} out of range`, line);
        }
        obj.items[i] = op === '=' ? value : this.applyBinop(op, obj.items[i], value, line);
        return;
      }
      if (obj.t === 'map') {
        const key = String(idx);
        if (op === '=') {
          obj.m.set(key, value);
        } else {
          const cur = obj.m.get(key) ?? null;
          obj.m.set(key, this.applyBinop(op, cur, value, line));
        }
        return;
      }
      if (obj.t === 'table') {
        if (typeof idx === 'number' && Number.isInteger(idx)) {
          const i = idx - 1; // luau: 1-based
          if (i >= 0 && i < obj.list.length) {
            obj.list[i] = op === '=' ? value : this.applyBinop(op, obj.list[i], value, line);
            return;
          }
          if (op === '=' && i === obj.list.length) {
            obj.list.push(value);
            return;
          }
          throw new CTErr('RuntimeError', `table index ${idx} out of range`, line);
        }
        const key = String(idx);
        if (op === '=') {
          obj.map.set(key, value);
        } else {
          const cur = obj.map.get(key) ?? null;
          obj.map.set(key, this.applyBinop(op, cur, value, line));
        }
        return;
      }
      if (obj.t === 'obj') {
        const key = String(idx);
        if (op === '=') {
          obj.fields.set(key, value);
        } else {
          const cur = obj.fields.get(key) ?? null;
          obj.fields.set(key, this.applyBinop(op, cur, value, line));
        }
        return;
      }
      if (obj.t === 'rbxinst') {
        const key = String(idx);
        this.setInstanceProp(obj.inst, key, value, line);
        return;
      }
    }
    throw new CTErr('RuntimeError', `cannot index-assign into ${display(obj, this.lang)}`, line);
  }

  memberAssign(obj: Val, name: string, op: string, value: Val, line: number): void {
    if (obj && typeof obj === 'object' && 't' in obj) {
      if (obj.t === 'obj') {
        if (op === '=') {
          obj.fields.set(name, value);
        } else {
          const cur = obj.fields.get(name) ?? null;
          obj.fields.set(name, this.applyBinop(op, cur, value, line));
        }
        return;
      }
      if (obj.t === 'map') {
        if (op === '=') {
          obj.m.set(name, value);
        } else {
          const cur = obj.m.get(name) ?? null;
          obj.m.set(name, this.applyBinop(op, cur, value, line));
        }
        return;
      }
      if (obj.t === 'table') {
        if (op === '=') {
          obj.map.set(name, value);
        } else {
          const cur = obj.map.get(name) ?? null;
          obj.map.set(name, this.applyBinop(op, cur, value, line));
        }
        return;
      }
      if (obj.t === 'rbxinst') {
        this.setInstanceProp(obj.inst, name, op === '=' ? value : this.applyBinop(op, obj.inst.props.get(name) ?? null, value, line), line);
        return;
      }
    }
    throw new CTErr('RuntimeError', `cannot set '${name}' on ${display(obj, this.lang)}`, line);
  }

  applyBinop(op: string, l: Val, r: Val, line: number): Val {
    switch (op) {
      case '+':
        if (typeof l === 'number' && typeof r === 'number') return l + r;
        if (typeof l === 'string' && typeof r === 'string') {
          if (this.lang === 'python') return l + r;
          return l + r;
        }
        if (this.lang === 'javascript') return display(l, this.lang) + display(r, this.lang);
        throw new CTErr('RuntimeError', this.lang === 'python' ? `can only concatenate str (not "${typeName(r)}") to str` : `attempt to add ${typeName(l)} and ${typeName(r)}`, line);
      case '*': {
        // python: "texto" * n repite la cadena
        if (this.lang === 'python' && typeof l === 'string' && typeof r === 'number') {
          return l.repeat(Math.max(0, Math.trunc(r)));
        }
        if (this.lang === 'python' && typeof l === 'number' && typeof r === 'string') {
          return r.repeat(Math.max(0, Math.trunc(l)));
        }
        const a = this.num(l);
        const b = this.num(r);
        return a * b;
      }
      case '-':
      case '/':
      case '%': {
        const a = this.num(l);
        const b = this.num(r);
        if (op === '-') return a - b;
        if (op === '/') {
          if (b === 0) throw new CTErr('RuntimeError', 'division by zero', line);
          return a / b;
        }
        if (b === 0) throw new CTErr('RuntimeError', 'modulo by zero', line);
        return ((a % b) + b) % b;
      }
      case '//': {
        const a = this.num(l);
        const b = this.num(r);
        if (b === 0) throw new CTErr('RuntimeError', 'division by zero', line);
        return Math.floor(a / b);
      }
      case '**': {
        return Math.pow(this.num(l), this.num(r));
      }
      case '..':
        return display(l, this.lang) + display(r, this.lang);
      case '==':
      case '===':
        return valEq(l, r);
      case '!=':
      case '!==':
        return !valEq(l, r);
      case '<':
      case '>':
      case '<=':
      case '>=': {
        if (typeof l === 'string' && typeof r === 'string') {
          return op === '<' ? l < r : op === '>' ? l > r : op === '<=' ? l <= r : l >= r;
        }
        const a = this.num(l);
        const b = this.num(r);
        return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
      }
      case 'in': {
        if (r && typeof r === 'object' && 't' in r) {
          if (r.t === 'list') return r.items.some((x) => valEq(x, l));
          if (r.t === 'map') return r.m.has(String(l));
          if (r.t === 'table') {
            return r.list.some((x) => valEq(x, l)) || r.map.has(String(l));
          }
          if (r.t === 'rbxinst') return false;
        }
        if (typeof r === 'string') return r.includes(String(l));
        throw new CTErr('RuntimeError', "'in' needs a container on the right", line);
      }
      default:
        throw new CTErr('RuntimeError', `unsupported operator '${op}'`, line);
    }
  }

  // ── expresiones ──
  eval(e: Expr, env: Env): Val {
    this.tick(0);
    switch (e.k) {
      case 'num':
        return e.v;
      case 'str':
        return e.v;
      case 'bool':
        return e.v;
      case 'nil':
        return null;
      case 'ident': {
        const v = env.get(e.name);
        if (v === undefined) {
          throw new CTErr('RuntimeError', `unknown identifier '${e.name}'`, e.line);
        }
        return v;
      }
      case 'list': {
        return LIST(e.items.map((x) => this.eval(x, env)));
      }
      case 'map': {
        const m = new Map<string, Val>();
        for (const en of e.entries) {
          const k = this.eval(en.key, env);
          m.set(String(k), this.eval(en.value, env));
        }
        return MAP(m);
      }
      case 'luatable': {
        const list: Val[] = [];
        const map = new Map<string, Val>();
        for (const it of (e as unknown as { items: Expr[] }).items) list.push(this.eval(it, env));
        for (const en of e.entries) {
          map.set(String(this.eval(en.key, env)), this.eval(en.value, env));
        }
        return { t: 'table', list, map };
      }
      case 'fcat': {
        // concatenación de f-string (formato python: str() de cada parte)
        const l = this.eval((e as unknown as { l: Expr }).l, env);
        const r = this.eval((e as unknown as { r: Expr }).r, env);
        return display(l, 'python') + display(r, 'python');
      }
      case 'logic': {
        const l = this.eval(e.l, env);
        if (e.op === 'and') {
          return truthy(l, this.lang) ? this.eval(e.r, env) : l;
        }
        return truthy(l, this.lang) ? l : this.eval(e.r, env);
      }
      case 'un': {
        if (e.op === '-') {
          return -this.num(this.eval(e.e, env));
        }
        if (e.op === 'not') {
          return !truthy(this.eval(e.e, env), this.lang);
        }
        if (e.op === 'typeof') {
          const v = this.eval(e.e, env);
          return typeName(v);
        }
        return null;
      }
      case 'bin': {
        const l = this.eval(e.l, env);
        const r = this.eval(e.r, env);
        return this.applyBinop(e.op, l, r, e.line);
      }
      case 'index': {
        const obj = this.eval(e.obj, env);
        const idx = this.eval(e.idx, env);
        return this.indexGet(obj, idx, e.line);
      }
      case 'member': {
        const obj = this.eval(e.obj, env);
        return this.memberGet(obj, e.name, e.line);
      }
      case 'call': {
        return this.evalCall(e, env);
      }
      case 'fn': {
        return { t: 'fn', params: e.params, body: e.body, env, name: 'anon' };
      }
    }
  }

  indexGet(obj: Val, idx: Val, line: number): Val {
    if (obj && typeof obj === 'object' && 't' in obj) {
      if (obj.t === 'list') {
        let i = this.num(idx);
        if (Number.isInteger(i)) {
          if (i < 0) i += obj.items.length; // índices negativos (py)
          if (i >= 0 && i < obj.items.length) return obj.items[i];
        }
        throw new CTErr('RuntimeError', `list index out of range`, line);
      }
      if (obj.t === 'map') {
        const v = obj.m.get(String(idx));
        return v ?? null;
      }
      if (obj.t === 'table') {
        if (typeof idx === 'number' && Number.isInteger(idx)) {
          const i = idx - 1;
          if (i >= 0 && i < obj.list.length) return obj.list[i];
          throw new CTErr('RuntimeError', `table index ${fmtNum(idx)} out of range`, line);
        }
        return obj.map.get(String(idx)) ?? null;
      }
      if (obj.t === 'obj') {
        const key = String(idx);
        return obj.fields.get(key) ?? obj.cls.methods.get(key) ?? null;
      }
      if (obj.t === 'rbxinst') {
        return this.instanceGet(obj.inst, String(idx), line);
      }
    }
    if (typeof obj === 'string') {
      const i = this.num(idx);
      const ch = obj[i] ?? (this.lang === 'python' ? null : undefined);
      if (ch === undefined) {
        throw new CTErr('RuntimeError', 'string index out of range', line);
      }
      return ch ?? null;
    }
    throw new CTErr('RuntimeError', `cannot index into ${display(obj, this.lang)}`, line);
  }

  memberGet(obj: Val, name: string, line: number): Val {
    if (obj && typeof obj === 'object' && 't' in obj) {
      if (obj.t === 'list') {
        if (name === 'length') return obj.items.length;
        return { t: 'native', kind: `list.${name}`, data: { list: obj } };
      }
      if (obj.t === 'map') {
        if (obj.m.has(name)) return obj.m.get(name)!;
        if (this.lang === 'javascript' && name === 'length') return obj.m.size;
        return { t: 'native', kind: `map.${name}`, data: { map: obj } };
      }
      if (obj.t === 'table') {
        return obj.map.get(name) ?? null;
      }
      if (obj.t === 'obj') {
        if (obj.fields.has(name)) return obj.fields.get(name)!;
        const m = obj.cls.methods.get(name);
        if (m) return { t: 'bound', self: obj, fn: m };
        return null;
      }
      if (obj.t === 'class') {
        const m = obj.methods.get(name);
        if (m) return m;
        return null;
      }
      if (obj.t === 'rbxinst') {
        return this.instanceGet(obj.inst, name, line);
      }
      if (obj.t === 'native' && obj.kind === 'namespace') {
        const members = (obj.data as { members: Map<string, Val> }).members;
        return members.get(name) ?? null;
      }
      if (obj.t === 'enum') {
        return { t: 'enum', path: `${obj.path}.${name}` };
      }
      if (obj.t === 'vector') {
        if (name === 'X' || name === 'x') return obj.x;
        if (name === 'Y' || name === 'y') return obj.y;
        if (name === 'Z' || name === 'z') return obj.z;
        if (name === 'Magnitude') return Math.sqrt(obj.x ** 2 + obj.y ** 2 + obj.z ** 2);
        return null;
      }
    }
    if (typeof obj === 'string') {
      if (name === 'length') return obj.length;
      return { t: 'native', kind: `str.${name}`, data: obj };
    }
    if (typeof obj === 'number') {
      return { t: 'native', kind: `num.${name}`, data: obj };
    }
    throw new CTErr('RuntimeError', `cannot read '${name}' from ${display(obj, this.lang)}`, line);
  }

  /** getters sobre instancias Roblox */
  instanceGet(inst: RbxInst, name: string, line: number): Val {
    if (name === 'Name') return inst.name;
    if (name === 'ClassName') return inst.className;
    if (name === 'Parent') return inst.parent ? { t: 'rbxinst', inst: inst.parent } : null;
    const EVENTS = ['Touched', 'PlayerAdded', 'CharacterAdded', 'MouseClick', 'Changed'];
    if (EVENTS.includes(name)) {
      return { t: 'native', kind: 'event', data: { inst, name } };
    }
    if (inst.props.has(name)) return inst.props.get(name)!;
    return null;
  }

  setInstanceProp(inst: RbxInst, name: string, value: Val, line: number): void {
    if (name === 'Name') {
      inst.name = display(value, this.lang);
      return;
    }
    if (name === 'Parent') {
      let newParent: RbxInst | null = null;
      if (value && typeof value === 'object' && 't' in value && value.t === 'rbxinst') {
        newParent = value.inst;
      }
      if (inst.parent) {
        const idx = inst.parent.children.indexOf(inst);
        if (idx >= 0) inst.parent.children.splice(idx, 1);
      }
      inst.parent = newParent;
      if (newParent) {
        newParent.children.push(inst);
        this.emit(`[${newParent.name}] added ${inst.className} "${inst.name}"`, 'sys');
      }
      return;
    }
    inst.props.set(name, value);
    if (inst.className === 'Humanoid' && ['Health', 'WalkSpeed', 'JumpPower', 'MaxHealth'].includes(name)) {
      this.emit(`[Humanoid] ${name} = ${display(value, this.lang)}`, 'sys');
    }
  }

  evalCall(e: Extract<Expr, { k: 'call' }>, env: Env): Val {
    // print/console.log especiales (para un buen formato)
    const callee = e.callee;
    if (callee.k === 'ident') {
      const fn = env.get(callee.name);
      if (fn === undefined) {
        throw new CTErr('RuntimeError', `unknown function '${callee.name}'`, e.line);
      }
      const args = e.args.map((a) => this.eval(a, env));
      return this.callValue(fn, args, e.line, callee.name);
    }
    if (callee.k === 'member') {
      const obj = this.eval(callee.obj, env);
      const name = callee.name;
      const args = e.args.map((a) => this.eval(a, env));
      return this.callMember(obj, name, args, e.line);
    }
    const fn = this.eval(callee, env);
    const args = e.args.map((a) => this.eval(a, env));
    return this.callValue(fn, args, e.line, 'anon');
  }

  /** llama un método: self (python) o this (javascript) según la firma */
  runMethod(fn: FnVal, self: Val, args: Val[], line: number): Val {
    if (fn.params[0] === 'self') {
      return this.callValue(fn, [self, ...args], line, fn.name ?? 'method');
    }
    const fenv = new Env(fn.env);
    fn.params.forEach((p, i) => fenv.vars.set(p, args[i] ?? null));
    fenv.vars.set('this', self);
    try {
      this.execBlock(fn.body, fenv);
    } catch (e) {
      if (e instanceof ReturnSig) return e.value;
      throw e;
    }
    return null;
  }

  callValue(fn: Val, args: Val[], line: number, name: string): Val {
    if (fn && typeof fn === 'object' && 't' in fn) {
      if (fn.t === 'fn') {
        const fenv = new Env(fn.env);
        fn.params.forEach((p, i) => fenv.vars.set(p, args[i] ?? null));
        try {
          this.execBlock(fn.body, fenv);
        } catch (e) {
          if (e instanceof ReturnSig) return e.value;
          throw e;
        }
        return null;
      }
      if (fn.t === 'bound') {
        return this.callValue(fn.fn, [fn.self, ...args], line, name);
      }
      if (fn.t === 'class') {
        // instanciación (python __init__ con self / js constructor con this)
        const fields = new Map<string, Val>();
        const obj: Val = { t: 'obj', cls: fn, fields };
        const init = fn.methods.get('__init__') ?? fn.methods.get('constructor');
        if (init) {
          this.runMethod(init, obj, args, line);
        }
        return obj;
      }
      if (fn.t === 'native') {
        return this.callNative(fn, args, line, name);
      }
    }
    throw new CTErr('RuntimeError', `${name ? `'${name}'` : 'value'} is not a function`, line);
  }

  callNative(fn: Extract<Val, { t: 'native' }>, args: Val[], line: number, name: string): Val {
    // builtins por lenguaje definidos como natives con kind 'builtin.<lang>.<name>'
    const b = fn.data as { call: (args: Val[]) => Val } | undefined;
    if (b && typeof b.call === 'function') return b.call(args);
    throw new CTErr('RuntimeError', `'${name}' is not callable`, line);
  }

  /** llamadas a métodos: strings, listas, mapas, instancias roblox, etc. */
  callMember(obj: Val, name: string, args: Val[], line: number): Val {
    const L = this.lang;
    if (obj && typeof obj === 'object' && 't' in obj) {
      // ── roblox ──
      if (obj.t === 'rbxinst') {
        const inst = obj.inst;
        if (inst.className === 'TweenService' && name === 'Create') {
          const target = args[0];
          const propsMap = new Map<string, Val>();
          const src = args[2];
          if (src && typeof src === 'object' && 't' in src && src.t === 'map') {
            for (const [k, v] of src.m) propsMap.set(k, v);
          } else if (src && typeof src === 'object' && 't' in src && src.t === 'table') {
            for (const [k, v] of src.map) propsMap.set(k, v);
          }
          if (target && typeof target === 'object' && 't' in target && target.t === 'rbxinst') {
            return { t: 'native', kind: 'tween', data: { inst: target.inst, props: propsMap } };
          }
          return { t: 'native', kind: 'tween', data: { inst: nullInst('Instance'), props: propsMap } };
        }
        if (name === 'FindFirstChild' || name === 'WaitForChild') {
          const target = args.length > 0 ? display(args[0], L) : '';
          const child = inst.children.find((ch) => ch.name === target);
          return child ? { t: 'rbxinst', inst: child } : null;
        }
        if (name === 'GetService') {
          const svc = args.length > 0 ? display(args[0], L) : '';
          return this.getService(svc);
        }
        if (name === 'Destroy') return null;
        if (name === 'GetChildren') {
          return LIST(inst.children.map((ch) => ({ t: 'rbxinst', inst: ch } as Val)));
        }
        throw new CTErr('RuntimeError', `${inst.className} has no method '${name}'`, line);
      }
      if (obj.t === 'native' && obj.kind === 'event') {
        const { inst, name: evName } = obj.data as { inst: RbxInst; name: string };
        if (name === 'Connect' || name === 'Once') {
          const fn = args[0] ?? null;
          this.connections.push({ inst, ev: evName, fn });
          this.emit(`[Event] ${inst.name}.${evName} connected`, 'sys');
          return { t: 'native', kind: 'connection' };
        }
        if (name === 'Wait') {
          // CharacterAdded:Wait() → personaje sintético
          const character = this.makeCharacter();
          return { t: 'rbxinst', inst: character };
        }
        throw new CTErr('RuntimeError', `event has no method '${name}'`, line);
      }
      if (obj.t === 'native' && obj.kind === 'tween') {
        const { inst, props } = obj.data as { inst: RbxInst; props: Map<string, Val> };
        if (name === 'Play') {
          this.emit(`[Tween] playing on "${inst.name}"`, 'sys');
          for (const [k, v] of props) {
            this.setInstanceProp(inst, k, v, line);
            this.emit(`[${inst.name}] ${k} = ${display(v, L)}`, 'sys');
          }
          return null;
        }
      }
      if (obj.t === 'native' && obj.kind === 'service') {
        const svc = obj.data as { name: string };
        if (svc.name === 'Players' && name === 'GetPlayers') return LIST([]);
      }
      // ── mapas con funciones guardadas (console.log, math.max, task.wait...) ──
      if (obj.t === 'map') {
        const mv = obj.m.get(name);
        if (mv && typeof mv === 'object' && 't' in mv && (mv.t === 'native' || mv.t === 'fn' || mv.t === 'bound')) {
          return this.callValue(mv, args, line, name);
        }
        if (name === 'items') {
          return LIST([...obj.m.entries()].map(([k, v]) => LIST([k, v])));
        }
        if (name === 'keys') return LIST([...obj.m.keys()]);
        if (name === 'values') return LIST([...obj.m.values()]);
        if (name === 'get') return obj.m.get(display(args[0] ?? '', L)) ?? null;
        throw new CTErr('RuntimeError', `dict has no method '${name}'`, line);
      }
      if (obj.t === 'table') {
        const tv = obj.map.get(name);
        if (tv && typeof tv === 'object' && 't' in tv && (tv.t === 'native' || tv.t === 'fn' || tv.t === 'bound')) {
          return this.callValue(tv, args, line, name);
        }
        throw new CTErr('RuntimeError', `table has no method '${name}'`, line);
      }
      if (obj.t === 'bound') {
        return this.callValue(obj, args, line, name);
      }
      // ── objetos python (métodos) y clases ──
      if (obj.t === 'obj') {
        const fnv = obj.fields.get(name);
        if (fnv && typeof fnv === 'object' && 't' in fnv && (fnv.t === 'fn' || fnv.t === 'bound' || fnv.t === 'native')) {
          return this.callValue(fnv, args, line, name);
        }
        const m = obj.cls.methods.get(name);
        if (m) return this.runMethod(m, obj, args, line);
        throw new CTErr('RuntimeError', `${obj.cls.name} has no method '${name}'`, line);
      }
      if (obj.t === 'class') {
        const m = obj.methods.get(name);
        if (m) return this.callValue(m, args, line, name);
        throw new CTErr('RuntimeError', `class ${obj.name} has no method '${name}'`, line);
      }
      // ── espacios de nombres nativos (Instance, Vector3, Object, Math...) ──
      if (obj.t === 'native' && obj.kind === 'namespace') {
        const members = (obj.data as { members: Map<string, Val> }).members;
        const fnv = members.get(name);
        if (fnv) return this.callValue(fnv, args, line, name);
        throw new CTErr('RuntimeError', `no member '${name}'`, line);
      }
      // ── listas ──
      if (obj.t === 'list') {
        if (name === 'append') {
          obj.items.push(args[0] ?? null);
          return null;
        }
        if (name === 'push') {
          for (const a of args) obj.items.push(a);
          return obj.items.length;
        }
        if (name === 'pop') {
          return obj.items.pop() ?? null;
        }
        if (name === 'join') {
          const sep = args.length > 0 ? display(args[0], L) : ',';
          return obj.items.map((x) => display(x, L)).join(sep);
        }
        if (name === 'map' || name === 'filter' || name === 'forEach') {
          const fn = args[0] ?? null;
          const outList: Val[] = [];
          obj.items.forEach((x, i) => {
            const r = this.callValue(fn, [x, i], line, name);
            if (name === 'map') outList.push(r);
            else if (name === 'filter' && truthy(r, L)) outList.push(x);
          });
          if (name === 'forEach') return null;
          return LIST(outList);
        }
        throw new CTErr('RuntimeError', `list has no method '${name}'`, line);
      }
    }
    if (typeof obj === 'string') {
      return this.stringMethod(obj, name, args, line);
    }
    throw new CTErr('RuntimeError', `cannot call '${name}' on ${display(obj, L)}`, line);
  }

  stringMethod(s: string, name: string, args: Val[], line: number): Val {
    const L = this.lang;
    switch (name) {
      case 'upper':
      case 'toUpperCase':
        return s.toUpperCase();
      case 'lower':
      case 'toLowerCase':
        return s.toLowerCase();
      case 'strip':
      case 'trim':
        return s.trim();
      case 'replace':
        return s.split(display(args[0] ?? '', L)).join(display(args[1] ?? '', L));
      case 'len':
        return s.length;
      case 'repeat':
      case 'rep':
        return s.repeat(Math.max(0, Math.floor(this.num(args[0] ?? 0))));
      case 'split':
        return LIST(s.split(display(args[0] ?? ' ', L)));
      case 'find':
      case 'indexOf':
        return s.indexOf(display(args[0] ?? '', L));
      case 'sub':
      case 'slice':
      case 'substring': {
        const a = Math.floor(this.num(args[0] ?? 0));
        const b = args.length > 1 ? Math.floor(this.num(args[1])) : undefined;
        if (L === 'luau' && name === 'sub') return s.slice(a - 1, b);
        return s.slice(a, b);
      }
      default:
        throw new CTErr('RuntimeError', `string has no method '${name}'`, line);
    }
  }

  getService(name: string): Val {
    const known = ['Players', 'TweenService', 'ReplicatedStorage', 'ServerStorage', 'Lighting', 'RunService'];
    if (!known.includes(name)) {
      // servicio genérico
n      return { t: 'native', kind: 'service', data: { name } };
    }
    const inst = this.rbxServices.get(name);
    if (inst) return { t: 'rbxinst', inst };
    const created = nullInst(name, name);
    this.rbxServices.set(name, created);
    return { t: 'rbxinst', inst: created };
  }

  rbxServices = new Map<string, RbxInst>();

  makeCharacter(): RbxInst {
    const model = nullInst('Model', 'Character');
    const humanoid = nullInst('Humanoid', 'Humanoid');
    humanoid.props.set('Health', 100);
    humanoid.props.set('WalkSpeed', 16);
    humanoid.parent = model;
    model.children.push(humanoid);
    return model;
  }
}

function typeName(v: Val): string {
  if (v === null) return 'nil';
  if (typeof v === 'number') return 'number';
  if (typeof v === 'string') return 'string';
  if (typeof v === 'boolean') return 'boolean';
  if (v && typeof v === 'object' && 't' in v) {
    switch (v.t) {
      case 'list':
        return 'list';
      case 'map':
        return 'dict';
      case 'table':
        return 'table';
      case 'fn':
      case 'bound':
        return 'function';
      case 'rbxinst':
        return 'Instance';
      default:
        return v.t;
    }
  }
  return 'value';
}

function valEq(a: Val, b: Val): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return a === b;
  if (typeof a === 'string' && typeof b === 'string') return a === b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return a === b;
  if (a === null || b === null) return false;
  return false;
}

function nullInst(className: string, name?: string): RbxInst {
  return {
    className,
    name: name ?? className,
    props: new Map(),
    children: [],
    parent: null,
  };
}

// ── construcción del entorno global por lenguaje ─────────────────────────────

function builtin(name: string, call: (args: Val[]) => Val): Val {
  return { t: 'native', kind: `builtin.${name}`, data: { call } };
}

function setupGlobals(interp: Interp, g: Env): void {
  const L = interp.lang;
  const printJoin = ' ';

  const printFn = builtin('print', (args) => {
    interp.emit(args.map((a) => display(a, L)).join(printJoin));
    return null;
  });

  if (L === 'python') {
    g.vars.set('print', printFn);
    g.vars.set('len', builtin('len', (args) => {
      const v = args[0] ?? null;
      if (typeof v === 'string') return v.length;
      if (v && typeof v === 'object' && 't' in v) {
        if (v.t === 'list') return v.items.length;
        if (v.t === 'map') return v.m.size;
        if (v.t === 'table') return v.list.length;
      }
      throw new CTErr('RuntimeError', `object has no len()`, 0);
    }));
    g.vars.set('sum', builtin('sum', (args) => {
      const v = args[0] ?? null;
      if (v && typeof v === 'object' && 't' in v && v.t === 'list') {
        return v.items.reduce((acc: number, x) => acc + interp.num(x), 0);
      }
      throw new CTErr('RuntimeError', 'sum() needs a list', 0);
    }));
    g.vars.set('min', builtin('min', (args) => {
      const xs = args.length === 1 && args[0] && typeof args[0] === 'object' && 't' in args[0] && args[0].t === 'list' ? args[0].items : args;
      return xs.reduce((m: Val, x) => (interp.num(x) < interp.num(m) ? x : m), xs[0] ?? null);
    }));
    g.vars.set('max', builtin('max', (args) => {
      const xs = args.length === 1 && args[0] && typeof args[0] === 'object' && 't' in args[0] && args[0].t === 'list' ? args[0].items : args;
      return xs.reduce((m: Val, x) => (interp.num(x) > interp.num(m) ? x : m), xs[0] ?? null);
    }));
    g.vars.set('abs', builtin('abs', (args) => Math.abs(interp.num(args[0] ?? 0))));
    g.vars.set('round', builtin('round', (args) => {
      const n = interp.num(args[0] ?? 0);
      const digits = args.length > 1 ? interp.num(args[1]) : 0;
      const f = Math.pow(10, digits);
      return Math.round(n * f) / f;
    }));
    g.vars.set('str', builtin('str', (args) => display(args[0] ?? null, L)));
    g.vars.set('float', builtin('float', (args) => interp.num(args[0] ?? 0)));
    g.vars.set('int', builtin('int', (args) => {
      const v = args[0] ?? null;
      if (typeof v === 'number') return Math.trunc(v);
      if (typeof v === 'boolean') return v ? 1 : 0;
      if (typeof v === 'string') {
        const t = v.trim();
        if (/^[+-]?\d+$/.test(t)) return parseInt(t, 10);
        if (/^[+-]?\d*\.\d+$/.test(t)) return Math.trunc(parseFloat(t));
        throw new PyErrorSig('ValueError', `invalid literal for int() with base 10: '${v}'`, 0);
      }
      throw new CTErr('RuntimeError', 'int() argument must be a string or a number', 0);
    }));
    g.vars.set('range', builtin('range', (args) => {
      const nums = args.map((a) => interp.num(a));
      const items: Val[] = [];
      const [a, b, c] = nums.length >= 2 ? [nums[0], nums[1], nums[2] ?? 1] : [0, nums[0] ?? 0, 1];
      const step = c || 1;
      if (step > 0) for (let i = a; i < b; i += step) items.push(i);
      else for (let i = a; i > b; i += step) items.push(i);
      if (items.length > 10000) throw new CTErr('RuntimeError', 'range() too large', 0);
      return LIST(items);
    }));
    return;
  }

  if (L === 'luau') {
    g.vars.set('print', printFn);
    g.vars.set('warn', builtin('warn', (args) => {
      interp.emit(args.map((a) => display(a, L)).join(' '), 'err');
      return null;
    }));
    g.vars.set('tostring', builtin('tostring', (args) => display(args[0] ?? null, L)));
    g.vars.set('tonumber', builtin('tonumber', (args) => {
      const v = args[0] ?? null;
      const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
      return isNaN(n) ? null : n;
    }));
    // math
    const mathMap = new Map<string, Val>();
    mathMap.set('floor', builtin('floor', (a) => Math.floor(interp.num(a[0] ?? 0))));
    mathMap.set('ceil', builtin('ceil', (a) => Math.ceil(interp.num(a[0] ?? 0))));
    mathMap.set('abs', builtin('abs', (a) => Math.abs(interp.num(a[0] ?? 0))));
    mathMap.set('sqrt', builtin('sqrt', (a) => Math.sqrt(interp.num(a[0] ?? 0))));
    mathMap.set('max', builtin('max', (a) => Math.max(...a.map((x) => interp.num(x)))));
    mathMap.set('min', builtin('min', (a) => Math.min(...a.map((x) => interp.num(x)))));
    mathMap.set('random', builtin('random', (a) => {
      if (a.length >= 2) {
        const lo = interp.num(a[0]);
        const hi = interp.num(a[1]);
        return Math.floor(Math.random() * (hi - lo + 1)) + lo;
      }
      return Math.random();
    }));
    mathMap.set('pi', Math.PI);
    mathMap.set('huge', Infinity);
    g.vars.set('math', MAP(mathMap));
    // string
    const stringMap = new Map<string, Val>();
    stringMap.set('upper', builtin('upper', (a) => display(a[0] ?? '', L).toUpperCase()));
    stringMap.set('lower', builtin('lower', (a) => display(a[0] ?? '', L).toLowerCase()));
    stringMap.set('rep', builtin('rep', (a) => display(a[0] ?? '', L).repeat(Math.max(0, Math.floor(interp.num(a[1] ?? 1))))));
    g.vars.set('string', MAP(stringMap));
    // table
    const tableMap = new Map<string, Val>();
    tableMap.set('insert', builtin('insert', (a) => {
      const t = a[0];
      if (t && typeof t === 'object' && 't' in t && t.t === 'table') {
        if (a.length >= 3) {
          const pos = Math.floor(interp.num(a[1]));
          t.list.splice(pos - 1, 0, a[2]);
        } else {
          t.list.push(a[1] ?? null);
        }
        return null;
      }
      throw new CTErr('RuntimeError', 'table.insert expects a table', 0);
    }));
    tableMap.set('remove', builtin('remove', (a) => {
      const t = a[0];
      if (t && typeof t === 'object' && 't' in t && t.t === 'table') {
        const pos = a.length >= 2 ? Math.floor(interp.num(a[1])) : t.list.length;
        const [removed] = t.list.splice(pos - 1, 1);
        return removed ?? null;
      }
      return null;
    }));
    g.vars.set('table', MAP(tableMap));
    g.vars.set('pairs', builtin('pairs', (a) => a[0] ?? null));
    g.vars.set('ipairs', builtin('ipairs', (a) => a[0] ?? null));
    g.vars.set('os', MAP(new Map<string, Val>([['time', builtin('time', () => 1718000000)]])));
    g.vars.set('task', MAP(new Map<string, Val>([['wait', builtin('wait', () => null)]])));
    // ── roblox ──
    const workspace = nullInst('Workspace', 'workspace');
    const scriptPart = nullInst('Part', 'Part');
    scriptPart.parent = workspace;
    workspace.children.push(scriptPart);
    const scriptInst = nullInst('Script', 'Script');
    scriptInst.parent = scriptPart;
    scriptPart.children.push(scriptInst);

    const player1 = nullInst('Player', 'Player1');
    const character = interp.makeCharacter();
    player1.props.set('Character', { t: 'rbxinst', inst: character });

    const playersSvc = nullInst('Players', 'Players');
    playersSvc.props.set('LocalPlayer', { t: 'rbxinst', inst: player1 });

    interp.rbxServices.set('Players', playersSvc);

    const gameInst = nullInst('DataModel', 'game');
    gameInst.props.set('Players', { t: 'rbxinst', inst: playersSvc });
    gameInst.props.set('Workspace', { t: 'rbxinst', inst: workspace });
    gameInst.props.set('workspace', { t: 'rbxinst', inst: workspace });

    g.vars.set('workspace', { t: 'rbxinst', inst: workspace });
    g.vars.set('script', { t: 'rbxinst', inst: scriptInst });
    g.vars.set('game', { t: 'rbxinst', inst: gameInst });

    // namespaces de constructores Roblox
    const instanceNs = new Map<string, Val>();
    instanceNs.set(
      'new',
      builtin('Instance.new', (args) => {
        const cls = display(args[0] ?? 'Instance', L);
        return { t: 'rbxinst', inst: nullInst(cls) };
      })
    );
    g.vars.set('Instance', { t: 'native', kind: 'namespace', data: { members: instanceNs } });

    const vectorNs = new Map<string, Val>();
    vectorNs.set(
      'new',
      builtin('Vector3.new', (args) => ({
        t: 'vector',
        x: interp.num(args[0] ?? 0),
        y: interp.num(args[1] ?? 0),
        z: interp.num(args[2] ?? 0),
      }))
    );
    g.vars.set('Vector3', { t: 'native', kind: 'namespace', data: { members: vectorNs } });

    const colorNs = new Map<string, Val>();
    const colorCtor = builtin('Color3', (args) => ({
      t: 'color',
      r: interp.num(args[0] ?? 0),
      g: interp.num(args[1] ?? 0),
      b: interp.num(args[2] ?? 0),
    }));
    colorNs.set('new', colorCtor);
    colorNs.set('fromRGB', colorCtor);
    g.vars.set('Color3', { t: 'native', kind: 'namespace', data: { members: colorNs } });

    const brickNs = new Map<string, Val>();
    brickNs.set(
      'new',
      builtin('BrickColor.new', (args) => ({ t: 'brick', name: display(args[0] ?? 'Medium stone grey', L) }))
    );
    g.vars.set('BrickColor', { t: 'native', kind: 'namespace', data: { members: brickNs } });

    g.vars.set('Enum', { t: 'enum', path: 'Enum' });
    g.vars.set('TweenInfo', builtin('TweenInfo', () => ({ t: 'native', kind: 'tweeninfo' })));
    return;
  }

  // ── javascript ──
  g.vars.set('console', MAP(new Map<string, Val>([['log', printFn]])));
  const mathMap = new Map<string, Val>();
  mathMap.set('floor', builtin('floor', (a) => Math.floor(interp.num(a[0] ?? 0))));
  mathMap.set('ceil', builtin('ceil', (a) => Math.ceil(interp.num(a[0] ?? 0))));
  mathMap.set('round', builtin('round', (a) => Math.round(interp.num(a[0] ?? 0))));
  mathMap.set('abs', builtin('abs', (a) => Math.abs(interp.num(a[0] ?? 0))));
  mathMap.set('sqrt', builtin('sqrt', (a) => Math.sqrt(interp.num(a[0] ?? 0))));
  mathMap.set('max', builtin('max', (a) => Math.max(...a.map((x) => interp.num(x)))));
  mathMap.set('min', builtin('min', (a) => Math.min(...a.map((x) => interp.num(x)))));
  mathMap.set('random', builtin('random', () => Math.random()));
  mathMap.set('PI', Math.PI);
  g.vars.set('Math', MAP(mathMap));
  g.vars.set('String', builtin('String', (a) => display(a[0] ?? null, L)));
  g.vars.set('Number', builtin('Number', (a) => {
    const v = a[0] ?? 0;
    const n = typeof v === 'number' ? v : parseFloat(String(v));
    return isNaN(n) ? NaN : n;
  }));
  // Object.keys / Object.values
  const objectNs = new Map<string, Val>();
  objectNs.set('keys', builtin('Object.keys', (a) => {
    const v = a[0] ?? null;
    if (v && typeof v === 'object' && 't' in v && v.t === 'map') return LIST([...v.m.keys()]);
    return LIST([]);
  }));
  objectNs.set('values', builtin('Object.values', (a) => {
    const v = a[0] ?? null;
    if (v && typeof v === 'object' && 't' in v && v.t === 'map') return LIST([...v.m.values()]);
    return LIST([]);
  }));
  g.vars.set('Object', { t: 'native', kind: 'namespace', data: { members: objectNs } });
}

// ── entrada principal ────────────────────────────────────────────────────────

export function interpret(lang: LangId, source: string): RunResult {
  const interp = new Interp(lang);
  try {
    if (lang === 'javascript') {
      // 'class' y otras reservas → error limpio
      // (el parser lo reporta como unsupported)
    }
    const toks = lex(lang, source);
    let program: Stmt[];
    if (lang === 'python') program = new PyParser(toks).parseProgram();
    else if (lang === 'luau') program = new LuaParser(toks).parseProgram();
    else program = new JsParser(toks).parseProgram();

    setupGlobals(interp, interp.globals);
    interp.execBlock(program, interp.globals);

    // luau: disparar los eventos conectados (una vez, en orden)
    if (lang === 'luau' && interp.connections.length > 0) {
      for (const conn of interp.connections) {
        if (!conn.fn) continue;
        try {
          if (conn.ev === 'Touched') {
            const model = interp.makeCharacter();
            const otherPart = nullInst('Part', 'Baseplate');
            otherPart.parent = model;
            model.children.push(otherPart);
            interp.emit(`⚡ Touched fired on "${conn.inst.name}"`, 'sys');
            interp.callValue(conn.fn, [{ t: 'rbxinst', inst: otherPart }], 0, 'handler');
          } else if (conn.ev === 'PlayerAdded') {
            const player = nullInst('Player', 'Player1');
            interp.emit(`⚡ PlayerAdded fired: "Player1"`, 'sys');
            interp.callValue(conn.fn, [{ t: 'rbxinst', inst: player }], 0, 'handler');
          } else if (conn.ev === 'CharacterAdded') {
            const character = interp.makeCharacter();
            interp.emit(`⚡ CharacterAdded fired`, 'sys');
            interp.callValue(conn.fn, [{ t: 'rbxinst', inst: character }], 0, 'handler');
          }
        } catch (err) {
          if (err instanceof ReturnSig) continue;
          const msg =
            err instanceof CTErr
              ? `${err.kind}: ${err.message} (line ${err.line})`
              : err instanceof PyErrorSig
                ? `${err.cls}: ${err.msg} (line ${err.line})`
                : 'RuntimeError: handler error';
          interp.emit(msg, 'err');
          return { ok: false, lines: interp.out, exitCode: 1 };
        }
      }
    }
    return { ok: true, lines: interp.out, exitCode: 0 };
  } catch (err) {
    if (err instanceof ReturnSig) {
      return { ok: true, lines: interp.out, exitCode: 0 };
    }
    const msg =
      err instanceof CTErr
        ? `${err.kind}: ${err.message} (line ${err.line})`
        : err instanceof PyErrorSig
          ? `${err.cls}: ${err.msg} (line ${err.line})`
          : `RuntimeError: ${err instanceof Error ? err.message : String(err)}`;
    interp.emit(msg, 'err');
    return { ok: false, lines: interp.out, exitCode: 1 };
  }
}
