import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { Abas } from '@/compartilhado/ui/abas';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { AbaConvites } from '../componentes/aba-convites';
import { AbaMembros } from '../componentes/aba-membros';
import { DialogoConvidar } from '../componentes/dialogo-convidar';
import { esquemaFiltrosEquipe, type FiltrosEquipe } from '../esquemas/filtros-equipe';

/** `/organizacao/equipe`: membros e convites da organização ativa (RF10 a RF20). */
export function PaginaEquipe() {
  const { podeNaApi } = usePermissao();
  const podeGerenciar = podeNaApi('equipe:gerenciar');
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosEquipe);
  const [convidando, definirConvidando] = useState(false);

  function abrirConvite() {
    definirConvidando(true);
  }

  function trocarAba(aba: FiltrosEquipe['aba']) {
    // Os filtros de uma aba não valem na outra.
    definirFiltros({ aba, status: '', perfil: '', situacao: '' });
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Equipe"
        descricao="Gerencie quem acessa a organização e o que cada pessoa pode fazer."
        acoes={
          podeGerenciar ? (
            <Botao
              variante="primario"
              icone={<UserPlus aria-hidden="true" size={15} />}
              onClick={abrirConvite}
            >
              Convidar usuário
            </Botao>
          ) : undefined
        }
      />
      <Abas
        rotulo="Equipe"
        valor={filtros.aba}
        aoMudar={trocarAba}
        abas={[
          {
            valor: 'membros',
            rotulo: 'Membros',
            conteudo: (
              <Cartao preenchido={false}>
                <AbaMembros
                  filtros={filtros}
                  definirFiltros={definirFiltros}
                  podeGerenciar={podeGerenciar}
                />
              </Cartao>
            ),
          },
          {
            valor: 'convites',
            rotulo: 'Convites',
            conteudo: (
              <Cartao preenchido={false}>
                <AbaConvites
                  filtros={filtros}
                  definirFiltros={definirFiltros}
                  podeGerenciar={podeGerenciar}
                  aoConvidar={abrirConvite}
                />
              </Cartao>
            ),
          },
        ]}
      />
      {podeGerenciar && (
        <DialogoConvidar
          aberto={convidando}
          aoFechar={() => {
            definirConvidando(false);
          }}
          aoEnviar={() => {
            if (filtros.aba !== 'convites') trocarAba('convites');
          }}
        />
      )}
    </>
  );
}
