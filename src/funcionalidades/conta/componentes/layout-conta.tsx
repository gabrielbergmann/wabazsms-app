import { Outlet, useLocation, useNavigate } from 'react-router';
import { Abas } from '@/compartilhado/ui/abas';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';

const ABAS_CONTA = [
  { valor: 'dados', rotulo: 'Dados', caminho: '/conta' },
  { valor: 'seguranca', rotulo: 'Segurança', caminho: '/conta/seguranca' },
  { valor: 'sessoes', rotulo: 'Sessões', caminho: '/conta/sessoes' },
] as const;

type AbaConta = (typeof ABAS_CONTA)[number]['valor'];

function abaDoCaminho(caminho: string): AbaConta {
  const encontrada = ABAS_CONTA.find(
    (aba) => aba.valor !== 'dados' && caminho.startsWith(aba.caminho),
  );
  return encontrada?.valor ?? 'dados';
}

/** Casca de `/conta`: cada aba é uma rota; a aba ativa vem do caminho (ADR-017). */
export function LayoutConta() {
  const local = useLocation();
  const navegar = useNavigate();
  const ativa = abaDoCaminho(local.pathname);
  return (
    <>
      <CabecalhoPagina
        titulo="Minha conta"
        descricao="Seus dados, a segurança da conta e onde você está conectado."
      />
      <Abas
        rotulo="Seções da conta"
        valor={ativa}
        aoMudar={(proxima) => {
          const destino = ABAS_CONTA.find((aba) => aba.valor === proxima);
          if (destino !== undefined) void navegar(destino.caminho);
        }}
        abas={ABAS_CONTA.map((aba) => ({
          valor: aba.valor,
          rotulo: aba.rotulo,
          conteudo: aba.valor === ativa ? <Outlet /> : null,
        }))}
      />
    </>
  );
}
