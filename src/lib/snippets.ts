// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — datos y utilidades del motor de mecanografía de código
// ─────────────────────────────────────────────────────────────────────────────

export type LangId =
  | 'python'
  | 'luau'
  | 'javascript'
  | 'typescript'
  | 'rust'
  | 'go'
  | 'sql';

export type Snippet = { name: string; lang: LangId; code: string };

export type LanguageMeta = { id: LangId; label: string; dot: string };

export const LANGUAGES: LanguageMeta[] = [
  { id: 'python', label: 'python', dot: '#f59e0b' },
  { id: 'luau', label: 'luau', dot: '#f43f5e' },
  { id: 'javascript', label: 'javascript', dot: '#eab308' },
  { id: 'typescript', label: 'typescript', dot: '#0d9488' },
  { id: 'rust', label: 'rust', dot: '#ea580c' },
  { id: 'go', label: 'go', dot: '#10b981' },
  { id: 'sql', label: 'sql', dot: '#78716c' },
];

export type ModeChoice = '15' | '30' | '60' | 'l10' | 'l25' | 'l50' | 'l100' | 'custom';

/** modos por tiempo (segundos) */
export const TIME_MODES: { id: ModeChoice; label: string }[] = [
  { id: '15', label: '15s' },
  { id: '30', label: '30s' },
  { id: '60', label: '60s' },
];

/** modos por líneas (código generado nuevo cada vez) */
export const LINE_MODES: { id: ModeChoice; label: string }[] = [
  { id: 'l10', label: '10' },
  { id: 'l25', label: '25' },
  { id: 'l50', label: '50' },
  { id: 'l100', label: '100' },
];

/** compat: todas las opciones en una lista */
export const MODES: { id: ModeChoice; label: string }[] = [...TIME_MODES, ...LINE_MODES];

export const DEFAULT_MODE: ModeChoice = 'l25';

export function modeSeconds(mode: ModeChoice): number | null {
  if (mode === '15') return 15;
  if (mode === '30') return 30;
  if (mode === '60') return 60;
  return null;
}

/** número de líneas objetivo para modos de línea; null para tiempo */
export function modeLineCount(
  mode: ModeChoice,
  customLines: number
): number | null {
  switch (mode) {
    case 'l10':
      return 10;
    case 'l25':
      return 25;
    case 'l50':
      return 50;
    case 'l100':
      return 100;
    case 'custom':
      return Math.max(5, Math.min(300, Math.floor(customLines)));
    default:
      return null;
  }
}

/** etiqueta corta para récords: 30s · 25L · 42L */
export function modeLabel(mode: ModeChoice, customLines?: number): string {
  if (mode === 'custom') return `${Math.max(5, Math.min(300, Math.floor(customLines ?? 30)))}L`;
  if (mode.startsWith('l')) return `${mode.slice(1)}L`;
  return TIME_MODES.find((m) => m.id === mode)?.label ?? mode;
}

export function langLabel(lang: LangId): string {
  return LANGUAGES.find((l) => l.id === lang)?.label ?? lang;
}

export function randomLangId(): LangId {
  return LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)].id;
}

/** Estado de cada carácter del documento. */
export const CHAR = {
  PENDING: 0,
  CORRECT: 1,
  INCORRECT: 2,
  AUTO: 3, // sangría auto-completada
  PAIRED: 4, // par auto-cerrado estilo editor ("" () [] {})
} as const;

export type CodeDoc = {
  lines: string[];
  chars: string[];
  autoMask: boolean[];
  lineStarts: number[];
};

// ─────────────────────────────────────────────────────────────────────────────
// Snippets (ASCII puro, sin acentos, líneas ≤ ~70 caracteres)
// ─────────────────────────────────────────────────────────────────────────────

export const SNIPPETS: Record<LangId, Snippet[]> = {
  python: [
    {
      name: 'fibonacci.py',
      lang: 'python',
      code: `def fibonacci(n):
    a, b = 0, 1
    secuencia = []
    for _ in range(n):
        secuencia.append(a)
        a, b = b, a + b
    return secuencia

print(fibonacci(10))`,
    },
    {
      name: 'filtrar.py',
      lang: 'python',
      code: `usuarios = {"ana": 28, "luis": 34, "eva": 19}
mayores = {n: e for n, e in usuarios.items() if e >= 21}
for nombre, edad in mayores.items():
    print(nombre, "->", edad)`,
    },
    {
      name: 'punto.py',
      lang: 'python',
      code: `class Punto:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def distancia(self, otro):
        dx = self.x - otro.x
        dy = self.y - otro.y
        return (dx ** 2 + dy ** 2) ** 0.5`,
    },
    {
      name: 'cuadrados.py',
      lang: 'python',
      code: `datos = [3, 1, 4, 1, 5, 9, 2, 6]
pares = [n for n in datos if n % 2 == 0]
cuadrados = [n * n for n in datos]
print("pares:", pares)
print("suma de cuadrados:", sum(cuadrados))`,
    },
    {
      name: 'agenda.py',
      lang: 'python',
      code: `import json

agenda = [{"nombre": "ana", "tel": "555-1234"}]
texto = json.dumps(agenda, indent=2)
print(texto)`,
    },
  ],
  luau: [
    {
      name: 'velocidad.luau',
      lang: 'luau',
      code: `local player = game.Players.LocalPlayer
local character = player.Character or player.CharacterAdded:Wait()
local humanoid = character:WaitForChild("Humanoid")
humanoid.WalkSpeed = 32
humanoid.JumpPower = 60`,
    },
    {
      name: 'plataforma.luau',
      lang: 'luau',
      code: `local part = Instance.new("Part")
part.Size = Vector3.new(6, 1, 6)
part.Position = Vector3.new(0, 10, 0)
part.Anchored = true
part.BrickColor = BrickColor.new("Bright green")
part.Parent = workspace`,
    },
    {
      name: 'trampa.luau',
      lang: 'luau',
      code: `local function alTocar(otraParte)
    local humano = otraParte.Parent:FindFirstChild("Humanoid")
    if humano then
        humano.Health = 0
    end
end

script.Parent.Touched:Connect(alTocar)`,
    },
    {
      name: 'monedas.luau',
      lang: 'luau',
      code: `local Players = game:GetService("Players")

local function cargarJugador(jugador)
    local stats = Instance.new("Folder")
    stats.Name = "leaderstats"
    local monedas = Instance.new("IntValue")
    monedas.Name = "Monedas"
    monedas.Parent = stats
    stats.Parent = jugador
end

Players.PlayerAdded:Connect(cargarJugador)`,
    },
    {
      name: 'puerta.luau',
      lang: 'luau',
      code: `local TweenService = game:GetService("TweenService")
local puerta = script.Parent

local info = TweenInfo.new(1.2, Enum.EasingStyle.Quad)
local meta = { Transparency = 0.6, CanCollide = false }
local tween = TweenService:Create(puerta, info, meta)
puerta.Touched:Connect(function()
    tween:Play()
end)`,
    },
  ],
  javascript: [
    {
      name: 'carrito.js',
      lang: 'javascript',
      code: `const carrito = [
  { nombre: "teclado", precio: 49 },
  { nombre: "mouse", precio: 25 },
];
const total = carrito.reduce((suma, item) => suma + item.precio, 0);
console.log(\`Total: $\${total}\`);`,
    },
    {
      name: 'debounce.js',
      lang: 'javascript',
      code: `function debounce(fn, delay = 250) {
  let temporizador;
  return (...args) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => fn(...args), delay);
  };
}`,,
    },
    {
      name: 'api.js',
      lang: 'javascript',
      code: `async function obtenerUsuario(id) {
  const res = await fetch(\`/api/users/\${id}\`);
  if (!res.ok) throw new Error("usuario no encontrado");
  return await res.json();
}`,` + '`,
    },
    {
      name: 'pila.js',
      lang: 'javascript',
      code: `class Pila {
  #items = [];
  push(valor) { this.#items.push(valor); }
  pop() { return this.#items.pop(); }
  get tamano() { return this.#items.length; }
}`,
    },
  ],
  typescript: [
    {
      name: 'tipos.ts',
      lang: 'typescript',
      code: `interface Usuario {
  id: number;
  nombre: string;
  roles: string[];
}

function primero<T>(items: T[]): T | null {
  return items.length > 0 ? items[0] : null;
}`,
    },
    {
      name: 'estado.ts',
      lang: 'typescript',
      code: `type Estado = "idle" | "cargando" | "error";

const etiquetas: Record<Estado, string> = {
  idle: "listo",
  cargando: "cargando",
  error: "fallo",
};`,
    },
    {
      name: 'reintentar.ts',
      lang: 'typescript',
      code: `async function reintentar<T>(fn: () => Promise<T>, veces = 3): Promise<T> {
  let ultimo: unknown;
  for (let i = 0; i < veces; i++) {
    try { return await fn(); } catch (e) { ultimo = e; }
  }
  throw ultimo;
}`,
    },
  ],
  rust: [
    {
      name: 'suma.rs',
      lang: 'rust',
      code: `fn main() {
    let nums = vec![4, 8, 15, 16, 23, 42];
    let suma: i32 = nums.iter().sum();
    let max = nums.iter().max().unwrap();
    println!("suma = {suma}, max = {max}");
}`,
    },
    {
      name: 'figuras.rs',
      lang: 'rust',
      code: `enum Figura {
    Circulo(f64),
    Rect(f64, f64),
}

fn area(figura: &Figura) -> f64 {
    match figura {
        Figura::Circulo(r) => 3.14159 * r * r,
        Figura::Rect(w, h) => w * h,
    }
}`,
    },
  ],
  go: [
    {
      name: 'suma.go',
      lang: 'go',
      code: `package main

import "fmt"

func main() {
    nums := []int{2, 4, 6, 8}
    total := 0
    for _, n := range nums {
        total += n
    }
    fmt.Println("total:", total)
}`,
    },
    {
      name: 'rect.go',
      lang: 'go',
      code: `type Rect struct {
    ancho, alto float64
}

func (r Rect) Area() float64 {
    return r.ancho * r.alto
}`,
    },
  ],
  sql: [
    {
      name: 'top_usuarios.sql',
      lang: 'sql',
      code: `SELECT u.nombre, COUNT(o.id) AS pedidos
FROM usuarios u
LEFT JOIN pedidos o ON o.usuario_id = u.id
GROUP BY u.nombre
ORDER BY pedidos DESC
LIMIT 10;`,
    },
    {
      name: 'descuento.sql',
      lang: 'sql',
      code: `UPDATE productos
SET precio = precio * 0.90
WHERE stock > 0
  AND creado_en < '2024-01-01';`,
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Utilidades del documento
// ─────────────────────────────────────────────────────────────────────────────

export function pickSnippet(lang: LangId, excludeName?: string): Snippet {
  const list = SNIPPETS[lang];
  const pool =
    excludeName && list.length > 1
      ? list.filter((s) => s.name !== excludeName)
      : list;
  const p = pool.length > 0 ? pool : list;
  return p[Math.floor(Math.random() * p.length)];
}

/** Normaliza un snippet: tabs → 4 espacios, sin espacios al final, máx. 1 línea vacía seguida. */
export function prepareLines(code: string): string[] {
  const raw = code
    .replace(/\t/g, '    ')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''));
  const out: string[] = [];
  for (const l of raw) {
    if (l.length === 0) {
      if (out.length > 0 && out[out.length - 1].length > 0) out.push(l);
    } else {
      out.push(l);
    }
  }
  while (out.length > 0 && out[out.length - 1].length === 0) out.pop();
  return out;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Genera un flujo largo de líneas para el modo por tiempo. */
export function buildPoolLines(lang: LangId, count: number): string[] {
  let batch = shuffle(SNIPPETS[lang]);
  const lines: string[] = [];
  let guard = 0;
  while (lines.length < count && guard < 30) {
    guard += 1;
    for (const s of batch) {
      for (const l of prepareLines(s.code)) {
        lines.push(l);
        if (lines.length >= count) break;
      }
      if (lines.length >= count) break;
    }
    batch = shuffle(batch);
  }
  // evita líneas idénticas consecutivas
  const dedup: string[] = [];
  for (const l of lines) {
    if (dedup.length === 0 || dedup[dedup.length - 1] !== l) dedup.push(l);
  }
  return dedup.slice(0, count);
}

/**
 * Construye el documento plano:
 * - `chars` incluye cada carácter y `\n` entre líneas (no al final).
 * - `autoMask` marca la sangría inicial de cada línea (se auto-completa).
 */
export function buildDoc(lines: string[]): CodeDoc {
  const chars: string[] = [];
  const autoMask: boolean[] = [];
  const lineStarts: number[] = [];
  lines.forEach((ln, idx) => {
    lineStarts.push(chars.length);
    const lead = ln.match(/^ +/)?.[0].length ?? 0;
    for (let i = 0; i < ln.length; i++) {
      chars.push(ln[i]);
      autoMask.push(i < lead);
    }
    if (idx < lines.length - 1) {
      chars.push('\n');
      autoMask.push(false);
    }
  });
  lineStarts.push(chars.length);
  return { lines, chars, autoMask, lineStarts };
}

export function findActiveLine(lineStarts: number[], pos: number): number {
  for (let i = 0; i < lineStarts.length - 1; i++) {
    if (pos < lineStarts[i + 1]) return i;
  }
  return Math.max(0, lineStarts.length - 2);
}

// ─────────────────────────────────────────────────────────────────────────────
// Récords personales (localStorage) y formato
// ─────────────────────────────────────────────────────────────────────────────

export function fmtTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

function bestKey(lang: string, mode: string): string {
  return `codetype:best:${lang}:${mode}`;
}

export function loadBest(lang: string, mode: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const v = window.localStorage.getItem(bestKey(lang, mode));
    if (!v) return null;
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function saveBest(lang: string, mode: string, wpm: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(bestKey(lang, mode), String(wpm));
  } catch {
    // almacenamiento no disponible: ignorar
  }
}
