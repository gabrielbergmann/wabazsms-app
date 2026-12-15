import type { ReactNode } from 'react';
import type { WabaMeta } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from './aviso';

export const TITULO_SEM_ENVIO = 'A Meta informa que esta conta não consegue enviar mensagens agora';
export const TEXTO_SEM_MOTIVO =
  'A Meta não informou o motivo. Abra a conta no Gerenciador do WhatsApp para ver o que falta.';

/**
 * WABA com saúde `BLOCKED` (spec 006, RF14a e RF17a): o motivo e a solução vêm da Meta, no idioma
 * em que ela respondeu. Com outra saúde, não mostra nada.
 */
export function AvisoSemEnvio({
  waba,
  children,
}: {
  waba: Pick<WabaMeta, 'saude' | 'motivosSaude'>;
  children?: ReactNode;
}) {
  if (waba.saude !== 'BLOCKED') return null;
  return (
    <Aviso tom="alerta" titulo={TITULO_SEM_ENVIO}>
      {waba.motivosSaude.length === 0 ? (
        <p>{TEXTO_SEM_MOTIVO}</p>
      ) : (
        <ul className="list-disc pl-4">
          {waba.motivosSaude.map((motivo, indice) => (
            <li key={indice} className="break-words">
              {motivo.descricao}
              {motivo.solucao !== null && ` ${motivo.solucao}`}
            </li>
          ))}
        </ul>
      )}
      {children}
    </Aviso>
  );
}
