import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export type TomToast = 'sucesso' | 'erro' | 'info';

export interface DadosToast {
  tom: TomToast;
  titulo: string;
  descricao?: string | undefined;
  /** Código de rastreio do erro, mostrado como "Código de rastreio: X". */
  codigoRastreio?: string | undefined;
  /** Tempo na tela; padrão 5 s (ADR-009). */
  duracaoMs?: number;
  /** Ação ao lado do texto (por exemplo "Ativar verificação em duas etapas"). Fecha o toast. */
  acao?: { rotulo: string; aoClicar: () => void } | undefined;
}

export interface Toast extends DadosToast {
  id: number;
}

export const DURACAO_PADRAO_MS = 5_000;
const MAXIMO_NA_TELA = 4;

let toasts: readonly Toast[] = [];
let proximoId = 1;
const ouvintes = new Set<() => void>();
const temporizadores = new Map<number, ReturnType<typeof setTimeout>>();

function avisar() {
  for (const ouvinte of ouvintes) ouvinte();
}

/** Fecha um toast antes do tempo. */
export function fecharToast(id: number) {
  const temporizador = temporizadores.get(id);
  if (temporizador !== undefined) clearTimeout(temporizador);
  temporizadores.delete(id);
  toasts = toasts.filter((toast) => toast.id !== id);
  avisar();
}

/** Mostra um toast no canto inferior direito; devolve o id para fechar antes. */
export function exibirToast(dados: DadosToast): number {
  const id = proximoId++;
  toasts = [...toasts, { ...dados, id }].slice(-MAXIMO_NA_TELA);
  temporizadores.set(
    id,
    setTimeout(() => {
      fecharToast(id);
    }, dados.duracaoMs ?? DURACAO_PADRAO_MS),
  );
  avisar();
  return id;
}

/** Remove todos os toasts (usado nos testes). */
export function limparToasts() {
  for (const temporizador of temporizadores.values()) clearTimeout(temporizador);
  temporizadores.clear();
  toasts = [];
  avisar();
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

function lerToasts() {
  return toasts;
}

const icones = {
  sucesso: { Icone: CircleCheck, cor: 'text-toast-sucesso' },
  erro: { Icone: CircleAlert, cor: 'text-toast-erro' },
  info: { Icone: Info, cor: 'text-toast-info' },
} as const satisfies Record<TomToast, unknown>;

function ItemToast({ toast }: { toast: Toast }) {
  const { Icone, cor } = icones[toast.tom];
  return (
    <div className="flex animate-entrar items-start gap-2.5 rounded-menu bg-texto px-3 py-[11px] text-texto-inverso shadow-pop">
      <Icone aria-hidden="true" size={16} className={cn('mt-0.5 shrink-0', cor)} />
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-[550]">{toast.titulo}</p>
        {toast.descricao !== undefined && (
          <p className="mt-px text-[12.5px] text-texto-inverso-2">{toast.descricao}</p>
        )}
        {toast.codigoRastreio !== undefined && (
          <p className="mt-px text-[12.5px] text-texto-inverso-2">
            Código de rastreio: <span className="mono">{toast.codigoRastreio}</span>
          </p>
        )}
        {toast.acao !== undefined && (
          <button
            type="button"
            className="mt-1.5 min-h-6 rounded-pequeno text-[13px] font-[550] text-texto-inverso underline underline-offset-2"
            onClick={() => {
              toast.acao?.aoClicar();
              fecharToast(toast.id);
            }}
          >
            {toast.acao.rotulo}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="Fechar aviso"
        className="ml-auto grid size-6 shrink-0 place-items-center rounded-pequeno text-texto-3 hover:text-texto-inverso"
        onClick={() => {
          fecharToast(toast.id);
        }}
      >
        <X aria-hidden="true" size={14} />
      </button>
    </div>
  );
}

/**
 * Região dos toasts (`.toasts`). Montada uma vez no app. Sucesso e informação são lidos
 * com educação (`polite`); erro interrompe (`assertive`).
 */
export function Toaster() {
  const lista = useSyncExternalStore(assinar, lerToasts, lerToasts);
  const erros = lista.filter((toast) => toast.tom === 'erro');
  const outros = lista.filter((toast) => toast.tom !== 'erro');
  return (
    <div className="fixed right-5 bottom-5 z-[120] flex w-[340px] max-w-[calc(100vw-40px)] flex-col gap-2">
      <div aria-live="polite" role="status" className="flex flex-col gap-2">
        {outros.map((toast) => (
          <ItemToast key={toast.id} toast={toast} />
        ))}
      </div>
      <div aria-live="assertive" role="alert" className="flex flex-col gap-2">
        {erros.map((toast) => (
          <ItemToast key={toast.id} toast={toast} />
        ))}
      </div>
    </div>
  );
}
