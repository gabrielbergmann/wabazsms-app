import { useEffect, useRef } from 'react';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import { Aviso } from './aviso';

export interface PropsAvisoErroApi {
  erro: unknown;
  /** Leva o foco ao aviso quando ele aparece (ex.: conta bloqueada, RF18). */
  focar?: boolean;
}

/** Erro geral de um envio: `detail` da API (ou a mensagem padrão) com o código de rastreio. */
export function AvisoErroApi({ erro, focar = false }: PropsAvisoErroApi) {
  const conteiner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focar && erro !== null) conteiner.current?.focus();
  }, [erro, focar]);
  if (erro === null || erro === undefined) return null;
  const apiErro = erro instanceof ErroApi ? erro : null;
  return (
    <div ref={conteiner} tabIndex={-1} className="outline-none">
      <Aviso tom="erro" codigoRastreio={apiErro?.rastreio}>
        {apiErro?.detail ?? MENSAGEM_ERRO_INESPERADO}
      </Aviso>
    </div>
  );
}
