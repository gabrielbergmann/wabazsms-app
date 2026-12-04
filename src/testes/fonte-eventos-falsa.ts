import type { FonteEventos } from '@/compartilhado/api/sse';

/** EventSource de mentira: o teste abre, derruba e emite eventos na mão. */
export class FonteFalsa implements FonteEventos {
  static criadas: FonteFalsa[] = [];
  readyState = 0;
  onopen: ((evento: Event) => unknown) | null = null;
  onerror: ((evento: Event) => unknown) | null = null;
  fechada = false;
  ouvintes = new Map<string, (evento: MessageEvent<string>) => void>();

  constructor(readonly url: string) {
    FonteFalsa.criadas.push(this);
  }

  addEventListener(tipo: string, ouvinte: (evento: MessageEvent<string>) => void) {
    this.ouvintes.set(tipo, ouvinte);
  }

  close() {
    this.fechada = true;
    this.readyState = 2;
  }

  abrir() {
    this.readyState = 1;
    this.onopen?.(new Event('open'));
  }

  emitir(tipo: string, dados: string) {
    this.ouvintes.get(tipo)?.(new MessageEvent(tipo, { data: dados }));
  }

  cair(fechou: boolean) {
    this.readyState = fechou ? 2 : 0;
    this.onerror?.(new Event('error'));
  }
}
