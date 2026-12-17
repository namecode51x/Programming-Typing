'use client';

// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — frontera de error GLOBAL (cubre fallos del layout raíz).
// Sin ella, un error en el layout muestra la página genérica "Application
// error" sin salida. Con ella: tarjeta clara + recarga en un click.
// ─────────────────────────────────────────────────────────────────────────────

import { Terminal } from 'lucide-react';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          padding: 24,
          textAlign: 'center',
          background: '#fafaf7',
          color: '#1c1917',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 12,
            background: '#1c1917',
            color: '#fafaf7',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" y1="19" x2="20" y2="19" />
          </svg>
        </div>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
            algo se rompió_
          </h1>
          <p style={{ fontSize: 13, lineHeight: 1.6, color: '#78716c', maxWidth: 420 }}>
            Error inesperado de la aplicación. Tus datos locales están a salvo —
            recarga para continuar.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={reset}
            style={{
              height: 36,
              padding: '0 16px',
              borderRadius: 8,
              border: 'none',
              background: '#1c1917',
              color: '#fafaf7',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            reintentar
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              height: 36,
              padding: '0 16px',
              borderRadius: 8,
              border: '1px solid rgba(28,25,23,0.25)',
              background: 'transparent',
              color: '#44403c',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            recargar
          </button>
        </div>
      </body>
    </html>
  );
}
