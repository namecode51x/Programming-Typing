// ─────────────────────────────────────────────────────────────────────────────
// codetype_ — bus de eventos del motor de escritura.
//
// Puente mínimo (pub/sub síncrono) entre el motor (CodeTypeApp) y la vista
// (TypingStage). Permite aplicar cada pulsación IMPERATIVAMENTE sobre el DOM
// sin pasar por el estado de React: cero re-renders y cero copias de arrays
// por pulsación → la página consume lo mínimo y se siente instantánea.
// ─────────────────────────────────────────────────────────────────────────────

export type TickPayload = {
  /** inicio del rango sucio (índice global de carácter, inclusive) */
  from: number;
  /** fin del rango sucio (exclusive) */
  to: number;
  /** nueva posición del cursor */
  pos: number;
};

export type BusEvents = {
  /** estados de caracteres cambiados + cursor movido */
  tick: TickPayload;
  /** tecla equivocada: parpadeo rojo del caret + sacudida sutil */
  err: undefined;
};

type Handler<K extends keyof BusEvents> = (payload: BusEvents[K]) => void;

class EngineBus {
  private map = new Map<keyof BusEvents, Set<Handler<never>>>();

  on<K extends keyof BusEvents>(key: K, handler: Handler<K>): () => void {
    let set = this.map.get(key);
    if (!set) {
      set = new Set();
      this.map.set(key, set);
    }
    set.add(handler as Handler<never>);
    return () => {
      set.delete(handler as Handler<never>);
    };
  }

  emit<K extends keyof BusEvents>(key: K, payload: BusEvents[K]): void {
    const set = this.map.get(key);
    if (!set || set.size === 0) return;
    for (const h of set) {
      // AISLAMIENTO: un suscriptor con problemas (vista, tooltip…) JAMÁS
      // puede romper el hot path del motor ni dejar el tecleo en limbo.
      try {
        (h as Handler<K>)(payload);
      } catch (err) {
        console.error('[codetype] bus handler falló:', err);
      }
    }
  }
}

/** bus singleton — vive fuera de React, los buffers del motor son mutables */
export const engineBus = new EngineBus();
