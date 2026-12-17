// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — pares precalculados del documento (auto-pareo 100 % fiable)
//
// Esta es la RAÍZ del arreglo del auto-pareo ("a veces no se pone"): en vez de
// BUSCAR el cierre en el momento de cada pulsación (lo que fallaba cuando el
// cierre vivía dentro del contenido de un f-string `f"{x}"`, un template
// literal `` `${x}` `` o cualquier cadena — la máscara los escondía), aquí se
// PRECALCULAN todos los pares UNA sola vez al construir el documento, usando
// el mismo tokenizador del resaltado de sintaxis:
//
//   · comillas delimitadoras de cadena  →  abre ↔ cierra
//   · ( ) [ ] { } en código real        →  balanceado, puede cruzar líneas
//   · ( ) [ ] { } DENTRO de cadenas     →  balanceado dentro de la cadena
//     (f-strings de Python, template literals de JS, índices en texto…)
//   · ( ) [ ] { } dentro de comentarios →  balanceado dentro del comentario
//   · apóstrofes/comillas como CONTENIDO de una cadena ("it's") → NUNCA emparejan
//   · comilla de CIERRE de una cadena   →  su enlace apunta hacia atrás, así
//     que nunca reserva la apertura del siguiente string
//
// Al tipear no hay ninguna búsqueda: leer link[pos] es O(1) y determinista.
// Si el documento tiene el par, aparece; si no existe, no se inventa.
// ─────────────────────────────────────────────────────────────────────────────

import { tokenizeLine } from './highlight';
import type { LangId } from './snippets';

type BracketStacks = Record<'(' | '[' | '{', number[]>;

const CLOSER_OF: Record<string, '(' | '[' | '{'> = {
  ')': '(',
  ']': '[',
  '}': '{',
};

function isQuote(ch: string): boolean {
  return ch === '"' || ch === "'" || ch === '`';
}

/** escaneo balanceado de ()[]{} sobre un rango de la línea (para contenido) */
function linkBracketsInRange(
  line: string,
  from: number,
  to: number,
  off: number,
  link: Int32Array
): void {
  const stacks: BracketStacks = { '(': [], '[': [], '{': [] };
  for (let j = from; j < to; j++) {
    const ch = line[j];
    if (ch === '(' || ch === '[' || ch === '{') {
      stacks[ch].push(j);
    } else if (ch === ')' || ch === ']' || ch === '}') {
      const open = CLOSER_OF[ch];
      const fromIdx = stacks[open].pop();
      if (fromIdx !== undefined) {
        link[off + fromIdx] = off + j;
        link[off + j] = off + fromIdx;
      }
    }
  }
}

/**
 * Enlaza los delimitadores de un token de cadena y los brackets de su
 * contenido (f-strings, template literals, índices dentro de texto…).
 * Las comillas como CONTENIDO (apóstrofes, etc.) nunca se enlazan.
 */
function linkStringToken(
  line: string,
  start: number,
  end: number,
  off: number,
  link: Int32Array
): void {
  // delimitadores: primera comilla del token ↔ última comilla (si cierra)
  let q0 = -1;
  for (let j = start; j < end; j++) {
    if (isQuote(line[j])) {
      q0 = j;
      break;
    }
  }
  if (q0 !== -1 && end - 1 > q0 && line[end - 1] === line[q0]) {
    link[off + q0] = off + end - 1;
    link[off + end - 1] = off + q0;
  }
  // contenido entre delimitadores: brackets balanceados propios de la cadena
  if (q0 !== -1) {
    linkBracketsInRange(line, q0 + 1, end - 1, off, link);
  } else {
    // token de cadena sin comillas detectable (no debería pasar): contenido completo
    linkBracketsInRange(line, start, end, off, link);
  }
}

/**
 * Calcula el mapa de pares del documento, alineado con `doc.chars`
 * (mismo layout que buildDoc: líneas + '\n' entre ellas, sin '\n' final).
 *
 * `link[i]` = índice del par de i (opener ↔ closer), o -1 si i no forma par.
 */
export function computePairLinks(
  lang: LangId,
  lines: readonly string[]
): Int32Array {
  let total = 0;
  for (let i = 0; i < lines.length; i++) {
    total += lines[i].length + (i < lines.length - 1 ? 1 : 0);
  }
  const link = new Int32Array(total).fill(-1);

  // pilas de brackets EN CÓDIGO (fuera de cadenas/comentarios): pueden cruzar líneas
  const codeStacks: BracketStacks = { '(': [], '[': [], '{': [] };

  let off = 0;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    for (const tok of tokenizeLine(lang, line)) {
      if (tok.kind === 'str') {
        linkStringToken(line, tok.start, tok.end, off, link);
      } else if (tok.kind === 'com') {
        // brackets dentro de comentarios también emparejan (como en VS Code)
        linkBracketsInRange(line, tok.start, tok.end, off, link);
      } else {
        for (let j = tok.start; j < tok.end; j++) {
          const ch = line[j];
          if (ch === '(' || ch === '[' || ch === '{') {
            codeStacks[ch].push(off + j); // índice GLOBAL del documento
          } else if (ch === ')' || ch === ']' || ch === '}') {
            const open = CLOSER_OF[ch];
            const fromIdx = codeStacks[open].pop();
            if (fromIdx !== undefined) {
              link[fromIdx] = off + j;
              link[off + j] = fromIdx;
            }
          }
        }
      }
    }
    off += line.length + (li < lines.length - 1 ? 1 : 0);
  }

  return link;
}
