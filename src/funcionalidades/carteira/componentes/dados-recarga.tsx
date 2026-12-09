import type { Recarga } from '@/compartilhado/api/gerado/modelos';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

/** "Dados da recarga" (RF12): valor, datas e identificador. */
export function DadosRecarga({ recarga }: { recarga: Recarga }) {
  return (
    <Cartao titulo="Dados da recarga">
      <ListaChaveValor
        itens={[
          {
            chave: 'Valor',
            valor: <span className="num">{formatarDinheiro(recarga.valorCentavos)}</span>,
          },
          { chave: 'Criada em', valor: formatarDataHora(recarga.criadoEm) },
          {
            chave: 'Confirmada em',
            valor: recarga.confirmadaEm === null ? '—' : formatarDataHora(recarga.confirmadaEm),
          },
          {
            chave: 'Identificador',
            valor: <span className="font-mono text-[12.5px] break-all">{recarga.id}</span>,
          },
        ]}
      />
    </Cartao>
  );
}
