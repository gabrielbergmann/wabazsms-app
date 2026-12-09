import { Cartao } from '@/compartilhado/ui/cartao';

/** Como o integrador confere cada entrega (RF39; algoritmo da spec 009 da API, ADR-004). */
export function InstrucaoAssinatura() {
  return (
    <Cartao titulo="Verificar a assinatura">
      <p className="text-[13.5px] leading-relaxed text-texto-2">
        Confira o cabeçalho <code className="mono text-texto">X-WabazSMS-Assinatura</code>:{' '}
        <code className="mono text-texto">v1=</code> seguido do HMAC-SHA256, com o segredo, de{' '}
        <code className="mono text-texto">timestamp.corpo</code> (timestamp do cabeçalho{' '}
        <code className="mono text-texto">X-WabazSMS-Timestamp</code> e o corpo exato recebido).
        Recuse carimbos com mais de 5 minutos e eventos com{' '}
        <code className="mono text-texto">X-WabazSMS-Evento-Id</code> já processado.
      </p>
    </Cartao>
  );
}
