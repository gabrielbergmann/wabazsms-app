import { Clock } from 'lucide-react';
import { useContagemRegressiva } from '@/compartilhado/hooks/use-contagem-regressiva';
import { BarraProgresso } from '@/compartilhado/ui/barra-progresso';

export interface PropsJanelaPedido {
  criadoEm: string;
  janelaExpiraEm: string;
}

/**
 * Contagem regressiva da janela (RF13): `role="timer"` sem anúncio a cada segundo; só o fim é
 * anunciado (RNF02).
 */
export function JanelaPedido({ criadoEm, janelaExpiraEm }: PropsJanelaPedido) {
  const { segundosRestantes, texto, terminou } = useContagemRegressiva(janelaExpiraEm);
  const totalSegundos = Math.max(1, (Date.parse(janelaExpiraEm) - Date.parse(criadoEm)) / 1000);
  const percentual = Math.round((segundosRestantes / totalSegundos) * 100);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="flex items-center gap-1.5 text-texto-2">
          <Clock aria-hidden="true" size={14} />
          Janela de verificação
        </span>
        <span className="num font-medium">
          {terminou ? (
            'Encerrada'
          ) : (
            <>
              Fecha em{' '}
              <span role="timer" aria-live="off" aria-atomic="true">
                {texto}
              </span>
            </>
          )}
        </span>
      </div>
      <BarraProgresso
        valor={percentual}
        rotulo="Tempo restante da janela"
        textoValor={terminou ? 'Janela encerrada' : `${texto} restantes`}
      />
      <p className="sr-only" aria-live="polite">
        {terminou ? 'A janela de verificação terminou.' : ''}
      </p>
    </div>
  );
}
