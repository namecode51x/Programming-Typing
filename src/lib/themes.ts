// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — temas de color del CÓDIGO (resaltado de sintaxis)
//
// Cada tema define la paleta de tokens (palabras clave, cadenas, números,
// comentarios, funciones, tipos, operadores…) aplicada AL CÓDIGO del área de
// escritura, como en un editor real. La interfaz (papel cuadriculado, tarjetas,
// botones) no cambia: solo el código deja de verse plano/blanco.
//
// 'default' = "papel": paleta clara sobre el papel, con variante oscura si la
// interfaz está en modo oscuro. Los demás son temas oscuros de editor.
// ─────────────────────────────────────────────────────────────────────────────

export type ColorThemeId =
  | 'default'
  | 'nord'
  | 'dracula'
  | 'gruvbox'
  | 'tokyo-night'
  | 'monokai'
  | 'catppuccin'
  | 'rose-pine'
  | 'solarized'
  | 'one-night'
  | 'vscode'
  | 'cursor';

export type CodeThemeColors = {
  /** fondo del área de código ('' = hereda la tarjeta) */
  bg: string;
  /** texto / identificadores base */
  text: string;
  /** identificadores poco importantes y sangría auto-completada */
  dim: string;
  kw: string;
  bi: string;
  str: string;
  num: string;
  com: string;
  fn: string;
  ty: string;
  prop: string;
  op: string;
  pn: string;
  caret: string;
  err: string;
  errBg: string;
  /** color del par auto-cerrado ("…", (…), {…}) */
  pair: string;
  lineNo: string;
  lineNoActive: string;
  /** fondo sutil de la línea activa */
  cursorLine: string;
  /** borde del editor cuando el tema trae fondo propio */
  border: string;
};

export type CodeTheme = {
  id: ColorThemeId;
  label: string;
  dark: boolean;
  c: CodeThemeColors;
  /** color base para los degradados de fundido del área de código */
  fade: string;
};

const PAPER_LIGHT: CodeThemeColors = {
  bg: '',
  text: '#292524',
  dim: '#b8b2aa',
  kw: '#b3372b',
  bi: '#a16207',
  str: '#3a7d44',
  num: '#9a5b13',
  com: '#a9a29b',
  fn: '#0f766e',
  ty: '#7e22ce',
  prop: '#0f766e',
  op: '#57534e',
  pn: '#78716c',
  caret: '#059669',
  err: '#dc2626',
  errBg: 'rgba(220, 38, 38, 0.12)',
  pair: '#059669',
  lineNo: '#d8d5d0',
  lineNoActive: '#a8a29e',
  cursorLine: 'rgba(28, 25, 23, 0.045)',
  border: '',
};

const PAPER_DARK: CodeThemeColors = {
  bg: '',
  text: '#d6d3d1',
  dim: '#6b6560',
  kw: '#f47272',
  bi: '#e0a458',
  str: '#9ccc96',
  num: '#e5b567',
  com: '#78716c',
  fn: '#6fd3c7',
  ty: '#c8a4e0',
  prop: '#6fd3c7',
  op: '#a8a29e',
  pn: '#a8a29e',
  caret: '#34d399',
  err: '#f87171',
  errBg: 'rgba(248, 113, 113, 0.16)',
  pair: '#34d399',
  lineNo: '#57534e',
  lineNoActive: '#a8a29e',
  cursorLine: 'rgba(255, 255, 255, 0.05)',
  border: '',
};

export const CODE_THEMES: Omit<CodeTheme, 'fade'>[] = [
  { id: 'default', label: 'Papel', dark: false, c: PAPER_LIGHT },
  {
    id: 'nord',
    label: 'Nord',
    dark: true,
    c: {
      bg: '#2e3440',
      text: '#d8dee9',
      dim: '#5c6674',
      kw: '#81a1c1',
      bi: '#88c0d0',
      str: '#a3be8c',
      num: '#b48ead',
      com: '#616e88',
      fn: '#88c0d0',
      ty: '#8fbcbb',
      prop: '#88c0d0',
      op: '#81a1c1',
      pn: '#a7b1c2',
      caret: '#88c0d0',
      err: '#bf616a',
      errBg: 'rgba(191, 97, 106, 0.2)',
      pair: '#a3be8c',
      lineNo: '#4c566a',
      lineNoActive: '#88a0b8',
      cursorLine: 'rgba(59, 66, 82, 0.6)',
      border: '#3b4252',
    },
  },
  {
    id: 'dracula',
    label: 'Dracula',
    dark: true,
    c: {
      bg: '#282a36',
      text: '#f8f8f2',
      dim: '#56576b',
      kw: '#ff79c6',
      bi: '#8be9fd',
      str: '#f1fa8c',
      num: '#bd93f9',
      com: '#6272a4',
      fn: '#50fa7b',
      ty: '#8be9fd',
      prop: '#50fa7b',
      op: '#ff79c6',
      pn: '#b6b8c8',
      caret: '#f8f8f0',
      err: '#ff5555',
      errBg: 'rgba(255, 85, 85, 0.18)',
      pair: '#50fa7b',
      lineNo: '#4b4d63',
      lineNoActive: '#8b90b8',
      cursorLine: 'rgba(68, 71, 90, 0.55)',
      border: '#343746',
    },
  },
  {
    id: 'gruvbox',
    label: 'Gruvbox',
    dark: true,
    c: {
      bg: '#282828',
      text: '#ebdbb2',
      dim: '#5f574f',
      kw: '#fb4934',
      bi: '#8ec07c',
      str: '#b8bb26',
      num: '#d3869b',
      com: '#928374',
      fn: '#fabd2f',
      ty: '#83a598',
      prop: '#fabd2f',
      op: '#8ec07c',
      pn: '#bdae93',
      caret: '#fabd2f',
      err: '#fb4934',
      errBg: 'rgba(251, 73, 52, 0.18)',
      pair: '#b8bb26',
      lineNo: '#504945',
      lineNoActive: '#bdae93',
      cursorLine: 'rgba(60, 56, 54, 0.7)',
      border: '#3c3836',
    },
  },
  {
    id: 'tokyo-night',
    label: 'Tokyo Night',
    dark: true,
    c: {
      bg: '#1a1b26',
      text: '#c0caf5',
      dim: '#3d4255',
      kw: '#bb9af7',
      bi: '#2ac3de',
      str: '#9ece6a',
      num: '#ff9e64',
      com: '#565f89',
      fn: '#7aa2f7',
      ty: '#2ac3de',
      prop: '#7aa2f7',
      op: '#89ddff',
      pn: '#9aa5ce',
      caret: '#7aa2f7',
      err: '#f7768e',
      errBg: 'rgba(247, 118, 142, 0.16)',
      pair: '#9ece6a',
      lineNo: '#2f334d',
      lineNoActive: '#737aa2',
      cursorLine: 'rgba(31, 35, 53, 0.75)',
      border: '#1f2335',
    },
  },
  {
    id: 'monokai',
    label: 'Monokai',
    dark: true,
    c: {
      bg: '#272822',
      text: '#f8f8f2',
      dim: '#59584f',
      kw: '#f92672',
      bi: '#66d9ef',
      str: '#e6db74',
      num: '#ae81ff',
      com: '#75715e',
      fn: '#a6e22e',
      ty: '#66d9ef',
      prop: '#a6e22e',
      op: '#f92672',
      pn: '#cfcfc5',
      caret: '#a6e22e',
      err: '#f92672',
      errBg: 'rgba(249, 38, 114, 0.16)',
      pair: '#a6e22e',
      lineNo: '#49483e',
      lineNoActive: '#9d9d8f',
      cursorLine: 'rgba(62, 61, 50, 0.7)',
      border: '#35352e',
    },
  },
  {
    id: 'catppuccin',
    label: 'Catppuccin',
    dark: true,
    c: {
      bg: '#1e1e2e',
      text: '#cdd6f4',
      dim: '#45475a',
      kw: '#cba6f7',
      bi: '#89dceb',
      str: '#a6e3a1',
      num: '#fab387',
      com: '#6c7086',
      fn: '#89b4fa',
      ty: '#f9e2af',
      prop: '#89b4fa',
      op: '#94e2d5',
      pn: '#a6adc8',
      caret: '#f5e0dc',
      err: '#f38ba8',
      errBg: 'rgba(243, 139, 168, 0.16)',
      pair: '#a6e3a1',
      lineNo: '#3c3a52',
      lineNoActive: '#8f8bb0',
      cursorLine: 'rgba(49, 50, 68, 0.6)',
      border: '#313244',
    },
  },
  {
    id: 'rose-pine',
    label: 'Rosé Pine',
    dark: true,
    c: {
      bg: '#191724',
      text: '#e0def4',
      dim: '#3f3b52',
      kw: '#c4a7e7',
      bi: '#9ccfd8',
      str: '#f6c177',
      num: '#ebbcba',
      com: '#6e6a86',
      fn: '#9ccfd8',
      ty: '#eb6f92',
      prop: '#9ccfd8',
      op: '#908caa',
      pn: '#908caa',
      caret: '#9ccfd8',
      err: '#eb6f92',
      errBg: 'rgba(235, 111, 146, 0.16)',
      pair: '#f6c177',
      lineNo: '#33314b',
      lineNoActive: '#908caa',
      cursorLine: 'rgba(38, 35, 58, 0.7)',
      border: '#26233a',
    },
  },
  {
    id: 'solarized',
    label: 'Solarized',
    dark: true,
    c: {
      bg: '#002b36',
      text: '#839496',
      dim: '#0a3b48',
      kw: '#859900',
      bi: '#268bd2',
      str: '#2aa198',
      num: '#d33682',
      com: '#586e75',
      fn: '#268bd2',
      ty: '#b58900',
      prop: '#268bd2',
      op: '#859900',
      pn: '#93a1a1',
      caret: '#93a1a1',
      err: '#dc322f',
      errBg: 'rgba(220, 50, 47, 0.18)',
      pair: '#2aa198',
      lineNo: '#0d4552',
      lineNoActive: '#647c82',
      cursorLine: 'rgba(7, 54, 66, 0.8)',
      border: '#073642',
    },
  },
  {
    id: 'one-night',
    label: 'One Night',
    dark: true,
    c: {
      bg: '#011627',
      text: '#d6deeb',
      dim: '#22384e',
      kw: '#c792ea',
      bi: '#7fdbca',
      str: '#ecc48d',
      num: '#f78c6c',
      com: '#5f7a99',
      fn: '#82aaff',
      ty: '#addb67',
      prop: '#82aaff',
      op: '#7fccca',
      pn: '#8babc9',
      caret: '#80cbc4',
      err: '#ef5350',
      errBg: 'rgba(239, 83, 80, 0.18)',
      pair: '#addb67',
      lineNo: '#1d3b53',
      lineNoActive: '#5f7e97',
      cursorLine: 'rgba(23, 42, 61, 0.55)',
      border: '#0e2a41',
    },
  },
  {
    id: 'vscode',
    label: 'VSCode Dark+',
    dark: true,
    c: {
      bg: '#1e1e1e',
      text: '#d4d4d4',
      dim: '#3c3c3c',
      kw: '#569cd6',
      bi: '#dcdcaa',
      str: '#ce9178',
      num: '#b5cea8',
      com: '#6a9955',
      fn: '#dcdcaa',
      ty: '#4ec9b0',
      prop: '#9cdcfe',
      op: '#d4d4d4',
      pn: '#d4d4d4',
      caret: '#aeafad',
      err: '#f14c4c',
      errBg: 'rgba(241, 76, 76, 0.18)',
      pair: '#4ec9b0',
      lineNo: '#3c3c3c',
      lineNoActive: '#858585',
      cursorLine: 'rgba(38, 38, 38, 0.85)',
      border: '#2b2b2b',
    },
  },
  {
    id: 'cursor',
    label: 'Cursor Dark',
    dark: true,
    c: {
      bg: '#18181a',
      text: '#e4e4e6',
      dim: '#38383c',
      kw: '#6ea1d8',
      bi: '#d8c56f',
      str: '#d49a6a',
      num: '#b5cea8',
      com: '#6b6b70',
      fn: '#d8c56f',
      ty: '#4ec9b0',
      prop: '#9cdcfe',
      op: '#c9c9cd',
      pn: '#c9c9cd',
      caret: '#c4c4c8',
      err: '#e5654f',
      errBg: 'rgba(229, 101, 79, 0.16)',
      pair: '#c586c0',
      lineNo: '#38383c',
      lineNoActive: '#7d7d84',
      cursorLine: 'rgba(36, 36, 40, 0.9)',
      border: '#262629',
    },
  },
];

export const DEFAULT_THEME: ColorThemeId = 'default';

export function isColorThemeId(v: string): v is ColorThemeId {
  return CODE_THEMES.some((t) => t.id === v);
}

/**
 * Devuelve la paleta concreta del tema. 'default' (papel) tiene variante
 * clara/oscura según el modo de la interfaz; los demás temas son siempre
 * oscuros (traen su propio fondo de editor).
 */
export function getCodeTheme(id: ColorThemeId, uiDark = false): CodeTheme {
  const t = CODE_THEMES.find((x) => x.id === id) ?? CODE_THEMES[0];
  if (t.id === 'default') {
    return uiDark
      ? { ...t, dark: false, c: PAPER_DARK, fade: '#18181b' }
      : { ...t, dark: false, c: PAPER_LIGHT, fade: '#ffffff' };
  }
  return { ...t, fade: t.c.bg };
}

/** hex → rgba (para degradados sobre el fondo del tema) */
export function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#')) return hex;
  const h = hex.slice(1);
  const full =
    h.length === 3
      ? h
          .split('')
          .map((x) => x + x)
          .join('')
      : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
