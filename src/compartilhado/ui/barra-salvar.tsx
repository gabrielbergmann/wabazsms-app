import { Botao } from './botao';

export interface PropsBarraSalvar {
  visivel: boolean;
  aoDescartar: () => void;
  aoSalvar: () => void;
  salvando?: boolean;
  mensagem?: string;
}

/** `.sticky-save`: aparece quando há alterações não salvas no formulário. */
export function BarraSalvar({
  visivel,
  aoDescartar,
  aoSalvar,
  salvando = false,
  mensagem = 'Você tem alterações não salvas.',
}: PropsBarraSalvar) {
  if (!visivel) return null;
  return (
    <div
      role="region"
      aria-label="Alterações não salvas"
      className="sticky bottom-4 mt-4 flex animate-entrar items-center justify-between gap-3 rounded-menu bg-texto px-3.5 py-2.5 text-texto-inverso shadow-pop"
    >
      <p className="text-[13.5px]">{mensagem}</p>
      <div className="flex gap-2">
        <Botao
          tamanho="sm"
          variante="fantasma"
          className="text-texto-inverso-2 hover:bg-texto-hover hover:text-texto-inverso"
          disabled={salvando}
          onClick={aoDescartar}
        >
          Descartar
        </Botao>
        <Botao tamanho="sm" variante="destaque" carregando={salvando} onClick={aoSalvar}>
          Salvar
        </Botao>
      </div>
    </div>
  );
}
