# CodeType — Programming Typing

Practica mecanografía con **código real**, no palabras al azar. Un "Monkeytype para programadores": escribes Python, Luau o JavaScript en un editor con resaltado de sintaxis, autocorrección de pares (`(`, `[`, `{`, `"`, `'`) y un terminal que **ejecuta de verdad** lo que tecleas.

> Hecho con Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Desplegado en GitHub Pages

## Demo en vivo

**Puedes jugarlo ahora mismo, sin instalar nada (GitHub Pages):**

**https://namecode51x.github.io/Programming-Typing/**

## Características

- **Cursos por nivel** — Python, Luau y JavaScript con lecciones graduales (básico → avanzado).
- **Modo editor** — auto-pareo con skip-over: al teclear `(` el cursor salta sobre el `)` autocompletado, igual que VS Code.
- **Modo libre (infinite)** — generación infinita de snippets aleatorios para practicar sin fin.
- **Dos modos de juego** — `time` (contrarreloj) y `lines` (por líneas).
- **Terminal de salida** — ejecuta el código escrito y muestra el resultado real.
- **Guía de teclado y manos** — teclado visual con dedos y teclas Shift para símbolos especiales (`*`, `-`, `+`, etc.), pensado para quien aprende desde cero.
- **Layouts de teclado** — selecciona tu distribución (ES / US / LATAM) para que coincida con tu teclado físico.
- **7 temas de sintaxis** — Dracula, Monokai, Nord y más, sobre fondo de papel cuadriculado.
- **Mapa de actividad** — heatmap estilo GitHub de tu práctica diaria y racha.
- **4 idiomas** — Español (por defecto), English, Português, Русский.
- **Guardado local** — progreso y ajustes persistidos en localStorage con auto-reparación.

## Cómo correrlo

```bash
# 1. instalar dependencias
bun install   # o npm install / pnpm install

# 2. configurar la base de datos
cp .env.example .env
bun run db:push

# 3. modo desarrollo
bun run dev
```

Abre `http://localhost:3000`.

## Estructura

```
src/
  app/                  # App Router (layout, page, error boundaries)
  components/
    codetype/           # Motor de la app (stage, resultados, heatmap, guía de teclado...)
    ui/                 # Componentes shadcn/ui
  lib/
    lessons/            # Cursos de Python / Luau / JavaScript
    runtime/            # Intérprete para el terminal de salida
    store.ts            # Estado global (zustand + persist)
    i18n.ts             # Traducciones (es/en/pt/ru)
    themes.ts           # Temas de sintaxis
    keyboard.ts         # Layouts de teclado + mapa de dedos
```

## Scripts

| Comando | Descripción |
| --- | --- |
| `bun run dev` | Servidor de desarrollo (puerto 3000) |
| `bun run build` | Build de producción |
| `bun run build:static` | Build de export estático (GitHub Pages) |
| `bun run lint` | ESLint |
| `bun run db:push` | Aplicar schema de Prisma a SQLite |

## Despliegue

El deploy a **GitHub Pages** es automático: cada push a `main` ejecuta `.github/workflows/deploy-pages.yml`, que hace el export estático (`bun run build:static` con `STATIC_EXPORT=1` y `NEXT_PUBLIC_BASE_PATH=/Programming-Typing`) y publica el resultado en `https://namecode51x.github.io/Programming-Typing/`.

---

Hecho por **NameCode51** · [GitHub](https://github.com/namecode51x)
