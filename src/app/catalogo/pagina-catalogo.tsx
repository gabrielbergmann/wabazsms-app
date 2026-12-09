import {
  CircleDollarSign,
  ListOrdered,
  MoreHorizontal,
  Phone,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { AreaTexto } from '@/compartilhado/ui/area-texto';
import { Abas } from '@/compartilhado/ui/abas';
import { Avatar } from '@/compartilhado/ui/avatar';
import { Aviso } from '@/compartilhado/ui/aviso';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { BarraProgresso } from '@/compartilhado/ui/barra-progresso';
import { BarraSalvar } from '@/compartilhado/ui/barra-salvar';
import { Botao } from '@/compartilhado/ui/botao';
import { BotaoCopiar } from '@/compartilhado/ui/botao-copiar';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Caixa } from '@/compartilhado/ui/caixa';
import { CaixaCodigo } from '@/compartilhado/ui/caixa-codigo';
import { QrCode } from '@/compartilhado/ui/qr-code';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Carregando } from '@/compartilhado/ui/carregando';
import { Cartao } from '@/compartilhado/ui/cartao';
import { CartaoMetrica } from '@/compartilhado/ui/cartao-metrica';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { Entrada } from '@/compartilhado/ui/entrada';
import { EntradaDinheiro } from '@/compartilhado/ui/entrada-dinheiro';
import { EntradaDocumento } from '@/compartilhado/ui/entrada-documento';
import { EntradaSenha } from '@/compartilhado/ui/entrada-senha';
import { Escolha, GrupoEscolha } from '@/compartilhado/ui/escolha';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Gaveta } from '@/compartilhado/ui/gaveta';
import { Interruptor } from '@/compartilhado/ui/interruptor';
import { LinhaDoTempo } from '@/compartilhado/ui/linha-do-tempo';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { MenuAcoes } from '@/compartilhado/ui/menu-acoes';
import { Modal } from '@/compartilhado/ui/modal';
import { PainelFlutuante } from '@/compartilhado/ui/painel-flutuante';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { Segmentado } from '@/compartilhado/ui/segmentado';
import { Selecao } from '@/compartilhado/ui/selecao';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { Stepper } from '@/compartilhado/ui/stepper';
import {
  TabelaDados,
  type ColunaTabela,
  type DirecaoOrdenacao,
} from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

interface PedidoExemplo {
  id: string;
  numero: string;
  status: 'aguardando' | 'recebido' | 'expirado';
  valorCentavos: number;
  criadoEm: string;
}

const PEDIDOS: PedidoExemplo[] = [
  {
    id: '0193a1',
    numero: '+55 11 91234-5678',
    status: 'aguardando',
    valorCentavos: 1300,
    criadoEm: '2026-12-03T14:55:00Z',
  },
  {
    id: '0193a2',
    numero: '+55 21 99876-5432',
    status: 'recebido',
    valorCentavos: 1300,
    criadoEm: '2026-12-03T13:10:00Z',
  },
  {
    id: '0193a3',
    numero: '+55 31 98765-1234',
    status: 'expirado',
    valorCentavos: 900,
    criadoEm: '2026-12-02T18:40:00Z',
  },
];

const SELO_PEDIDO = {
  aguardando: { rotulo: 'Aguardando código', tom: 'alerta', pulsar: true },
  recebido: { rotulo: 'Código recebido', tom: 'sucesso', pulsar: false },
  expirado: { rotulo: 'Expirado', tom: 'neutro', pulsar: false },
} as const;

const COLUNAS: ColunaTabela<PedidoExemplo>[] = [
  { id: 'numero', titulo: 'Número', celula: (p) => <span className="mono">{p.numero}</span> },
  {
    id: 'status',
    titulo: 'Status',
    celula: (p) => (
      <SeloStatus tom={SELO_PEDIDO[p.status].tom} ponto pulsar={SELO_PEDIDO[p.status].pulsar}>
        {SELO_PEDIDO[p.status].rotulo}
      </SeloStatus>
    ),
  },
  {
    id: 'criadoEm',
    titulo: 'Criado em',
    ordenavel: true,
    celula: (p) => formatarDataHora(p.criadoEm),
  },
  {
    id: 'valor',
    titulo: 'Valor',
    alinhamento: 'direita',
    ordenavel: true,
    celula: (p) => formatarDinheiro(p.valorCentavos),
  },
];

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`secao-${titulo}`} className="flex flex-col gap-3">
      <h2 id={`secao-${titulo}`} className="text-[15px] font-semibold">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

/** Página /_componentes (só em desenvolvimento): todos os componentes e estados. */
export function PaginaCatalogo() {
  const [modalAberto, definirModalAberto] = useState(false);
  const [confirmacaoAberta, definirConfirmacaoAberta] = useState(false);
  const [gavetaAberta, definirGavetaAberta] = useState(false);
  const [visao, definirVisao] = useState<'todos' | 'andamento' | 'concluidos'>('todos');
  const [status, definirStatus] = useState('');
  const [niveis, definirNiveis] = useState<string[]>([]);
  const [busca, definirBusca] = useState('');
  const [ordem, definirOrdem] = useState<{ campo: string; direcao: DirecaoOrdenacao }>({
    campo: 'criadoEm',
    direcao: 'desc',
  });
  const [pagina, definirPagina] = useState(1);
  const [documento, definirDocumento] = useState('');
  const [valor, definirValor] = useState<number | null>(5000);
  const [ligado, definirLigado] = useState(true);
  const [aceito, definirAceito] = useState(false);
  const [nivel, definirNivel] = useState('basico');
  const [alterado, definirAlterado] = useState(true);

  return (
    <div className="mx-auto flex max-w-(--largura-maxima-pagina) flex-col gap-10 px-7 pt-7 pb-16">
      <CabecalhoPagina
        titulo="Catálogo de componentes"
        descricao="Componentes únicos de src/compartilhado/ui com os tokens do protótipo. Só em desenvolvimento."
      />

      <Secao titulo="Botao">
        <div className="flex flex-wrap items-center gap-2">
          <Botao>Secundário</Botao>
          <Botao variante="primario">Primário</Botao>
          <Botao variante="destaque">Destaque</Botao>
          <Botao variante="fantasma">Fantasma</Botao>
          <Botao variante="perigo">Perigo</Botao>
          <Botao variante="perigoSolido">Perigo sólido</Botao>
          <Botao carregando>Carregando</Botao>
          <Botao disabled>Desabilitado</Botao>
          <Botao tamanho="sm">Pequeno</Botao>
          <Botao tamanho="lg" variante="primario">
            Grande
          </Botao>
          <Botao tamanho="icone" aria-label="Mais ações">
            <MoreHorizontal aria-hidden="true" size={16} />
          </Botao>
          <BotaoCopiar texto="0193a1" />
        </div>
      </Secao>

      <Secao titulo="CartaoMetrica e Cartao">
        <div className="grid grid-cols-4 gap-4 max-[1101px]:grid-cols-2 max-[601px]:grid-cols-1">
          <CartaoMetrica
            rotulo="Saldo disponível"
            icone={<Wallet />}
            valor={formatarDinheiro(15000)}
            detalhe="R$ 13,00 reservado"
          />
          <CartaoMetrica
            rotulo="Pedidos hoje"
            icone={<ListOrdered />}
            valor="12"
            detalhe="+3 que ontem"
            tendencia="alta"
          />
          <CartaoMetrica
            rotulo="Taxa de sucesso"
            icone={<Smartphone />}
            valor="94%"
            detalhe="-2 pontos"
            tendencia="baixa"
          />
          <CartaoMetrica
            rotulo="Gasto no mês"
            icone={<CircleDollarSign />}
            valor={formatarDinheiro(48230)}
          />
        </div>
        <Cartao
          titulo="Cartão com cabeçalho"
          subtitulo="Subtítulo"
          acoes={<Botao tamanho="sm">Ação</Botao>}
        >
          Conteúdo do cartão.
        </Cartao>
      </Secao>

      <Secao titulo="TabelaDados, BarraFiltros, SeletorDropdown, Segmentado">
        <Segmentado
          rotulo="Visão dos pedidos"
          valor={visao}
          aoMudar={definirVisao}
          opcoes={[
            { valor: 'todos', rotulo: 'Todos', contagem: 3 },
            { valor: 'andamento', rotulo: 'Em andamento', contagem: 1 },
            { valor: 'concluidos', rotulo: 'Concluídos', contagem: 2 },
          ]}
        />
        <Cartao preenchido={false}>
          <BarraFiltros
            busca={{
              valor: busca,
              aoMudar: definirBusca,
              rotulo: 'Buscar pedidos',
              placeholder: 'Buscar por número',
            }}
            acoes={<Botao tamanho="sm">Exportar</Botao>}
          >
            <SeletorDropdown
              rotulo="Status"
              valor={status}
              aoMudar={definirStatus}
              opcoes={[
                { valor: 'aguardando', rotulo: 'Aguardando código' },
                { valor: 'recebido', rotulo: 'Código recebido' },
                { valor: 'expirado', rotulo: 'Expirado' },
              ]}
            />
            <SeletorDropdown
              multiplo
              comBusca
              rotulo="Nível"
              valor={niveis}
              aoMudar={definirNiveis}
              opcoes={[
                { valor: 'basico', rotulo: 'Básico' },
                { valor: 'intermediario', rotulo: 'Intermediário' },
                { valor: 'avancado', rotulo: 'Avançado' },
              ]}
            />
          </BarraFiltros>
          <TabelaDados
            rotulo="Pedidos de exemplo"
            colunas={COLUNAS}
            linhas={PEDIDOS}
            chaveLinha={(p) => p.id}
            aoClicarLinha={(p) => {
              exibirToast({ tom: 'info', titulo: `Pedido ${p.id}` });
            }}
            ordenacao={{
              campo: ordem.campo,
              direcao: ordem.direcao,
              aoMudar: (campo, direcao) => {
                definirOrdem({ campo, direcao });
              },
            }}
            paginacao={{ pagina, tamanho: 3, total: 42, aoMudar: definirPagina }}
          />
        </Cartao>
        <div className="grid grid-cols-2 gap-4 max-[901px]:grid-cols-1">
          <Cartao titulo="Carregando" preenchido={false}>
            <TabelaDados
              rotulo="Pedidos"
              colunas={COLUNAS}
              linhas={undefined}
              chaveLinha={(p) => p.id}
              carregando
            />
          </Cartao>
          <Cartao titulo="Vazio" preenchido={false}>
            <TabelaDados
              rotulo="Pedidos"
              colunas={COLUNAS}
              linhas={[]}
              chaveLinha={(p) => p.id}
              vazio={
                <EstadoVazio
                  icone={<Phone size={18} />}
                  titulo="Nenhum pedido ainda"
                  descricao="Compre um número para receber o código do WhatsApp."
                  acao={<Botao variante="primario">Comprar número</Botao>}
                />
              }
            />
          </Cartao>
        </div>
      </Secao>

      <Secao titulo="Abas, MenuAcoes e PainelFlutuante">
        <Abas
          rotulo="Seções da conta"
          abas={[
            { valor: 'perfil', rotulo: 'Perfil', conteudo: <p>Conteúdo da aba Perfil.</p> },
            {
              valor: 'seguranca',
              rotulo: 'Segurança',
              conteudo: <p>Conteúdo da aba Segurança.</p>,
            },
            { valor: 'sessoes', rotulo: 'Sessões', conteudo: <p>Conteúdo da aba Sessões.</p> },
          ]}
        />
        <div className="flex gap-2">
          <MenuAcoes
            gatilho={
              <Botao tamanho="icone" aria-label="Ações do pedido">
                <MoreHorizontal aria-hidden="true" size={16} />
              </Botao>
            }
            itens={[
              { tipo: 'titulo', rotulo: 'Pedido 0193a1' },
              {
                rotulo: 'Ver detalhes',
                aoSelecionar: () => exibirToast({ tom: 'info', titulo: 'Detalhes' }),
              },
              {
                rotulo: 'Copiar número',
                aoSelecionar: () => exibirToast({ tom: 'sucesso', titulo: 'Copiado' }),
              },
              { tipo: 'separador' },
              {
                rotulo: 'Cancelar pedido',
                perigo: true,
                aoSelecionar: () => exibirToast({ tom: 'erro', titulo: 'Cancelado' }),
              },
            ]}
          />
          <PainelFlutuante
            titulo="Painel"
            gatilho={<Botao>Abrir painel</Botao>}
            alinhamento="start"
          >
            <p className="p-4 text-texto-2">Conteúdo do painel flutuante.</p>
          </PainelFlutuante>
        </div>
      </Secao>

      <Secao titulo="Modal, ConfirmacaoAcao, Gaveta e Toast">
        <div className="flex flex-wrap gap-2">
          <Botao
            onClick={() => {
              definirModalAberto(true);
            }}
          >
            Abrir modal
          </Botao>
          <Botao
            variante="destaque"
            onClick={() => {
              definirConfirmacaoAberta(true);
            }}
          >
            Confirmar compra
          </Botao>
          <Botao
            onClick={() => {
              definirGavetaAberta(true);
            }}
          >
            Abrir gaveta
          </Botao>
          <Botao
            onClick={() =>
              exibirToast({
                tom: 'sucesso',
                titulo: 'Recarga confirmada',
                descricao: 'R$ 50,00 entrou na carteira.',
              })
            }
          >
            Toast de sucesso
          </Botao>
          <Botao
            onClick={() =>
              exibirToast({
                tom: 'erro',
                titulo: 'Saldo insuficiente para esta compra.',
                codigoRastreio: 'a1b2c3d4',
              })
            }
          >
            Toast de erro
          </Botao>
          <Botao onClick={() => exibirToast({ tom: 'info', titulo: 'Número reservado' })}>
            Toast de informação
          </Botao>
        </div>
        <Modal
          aberto={modalAberto}
          aoMudarAberto={definirModalAberto}
          titulo="Convidar membro"
          descricao="A pessoa recebe um e-mail com o convite."
          rodape={
            <>
              <Botao
                onClick={() => {
                  definirModalAberto(false);
                }}
              >
                Cancelar
              </Botao>
              <Botao variante="primario">Enviar convite</Botao>
            </>
          }
        >
          <CampoFormulario rotulo="E-mail" obrigatorio>
            <Entrada type="email" placeholder="pessoa@empresa.com.br" />
          </CampoFormulario>
        </Modal>
        <ConfirmacaoAcao
          aberto={confirmacaoAberta}
          aoMudarAberto={definirConfirmacaoAberta}
          titulo="Confirmar compra"
          descricao="O valor fica reservado até o código chegar."
          rotuloConfirmar="Comprar por R$ 13,00"
          variante="destaque"
          aoConfirmar={() => {
            definirConfirmacaoAberta(false);
            exibirToast({ tom: 'sucesso', titulo: 'Pedido criado' });
          }}
        >
          <ResumoValores
            linhas={[
              { rotulo: 'Nível', valor: 'Intermediário' },
              { rotulo: 'Saldo atual', valor: formatarDinheiro(15000) },
            ]}
            total={{ rotulo: 'Total', valor: formatarDinheiro(1300) }}
          />
        </ConfirmacaoAcao>
        <Gaveta
          aberto={gavetaAberta}
          aoMudarAberto={definirGavetaAberta}
          titulo="Detalhe do pedido"
          descricao="0193a1"
          rodape={
            <Botao
              onClick={() => {
                definirGavetaAberta(false);
              }}
            >
              Fechar
            </Botao>
          }
        >
          <ListaChaveValor
            itens={[
              { chave: 'Número', valor: <span className="mono">+55 11 91234-5678</span> },
              {
                chave: 'Status',
                valor: (
                  <SeloStatus tom="alerta" pulsar>
                    Aguardando código
                  </SeloStatus>
                ),
              },
              { chave: 'Criado em', valor: formatarDataHora('2026-12-03T14:55:00Z') },
            ]}
          />
        </Gaveta>
      </Secao>

      <Secao titulo="Aviso">
        <Aviso tom="info" titulo="Informação">
          Seu número fica reservado por 20 minutos.
        </Aviso>
        <Aviso tom="sucesso">Recarga confirmada.</Aviso>
        <Aviso tom="alerta">Seu saldo está baixo.</Aviso>
        <Aviso tom="erro" codigoRastreio="a1b2c3d4">
          Não foi possível concluir a compra.
        </Aviso>
      </Secao>

      <Secao titulo="Formulário">
        <div className="grid max-w-3xl grid-cols-2 gap-4 max-[601px]:grid-cols-1">
          <CampoFormulario rotulo="Nome" dica="Como aparece para a equipe." obrigatorio>
            <Entrada placeholder="Ana Souza" />
          </CampoFormulario>
          <CampoFormulario rotulo="E-mail" erro="Informe um e-mail válido.">
            <Entrada type="email" defaultValue="ana@" />
          </CampoFormulario>
          <CampoFormulario rotulo="Senha">
            <EntradaSenha />
          </CampoFormulario>
          <CampoFormulario rotulo="CPF ou CNPJ" dica="O CNPJ pode ter letras.">
            <EntradaDocumento valor={documento} aoMudar={definirDocumento} />
          </CampoFormulario>
          <CampoFormulario rotulo="Valor da recarga">
            <EntradaDinheiro valorCentavos={valor} aoMudar={definirValor} />
          </CampoFormulario>
          <CampoFormulario rotulo="Perfil">
            <Selecao
              textoVazio="Selecione"
              opcoes={[
                { valor: 'admin', rotulo: 'Admin' },
                { valor: 'operador', rotulo: 'Operador' },
                { valor: 'financeiro', rotulo: 'Financeiro' },
              ]}
            />
          </CampoFormulario>
          <CampoFormulario rotulo="Observação" className="col-span-full">
            <AreaTexto placeholder="Opcional" />
          </CampoFormulario>
        </div>
        <div className="flex max-w-3xl flex-col gap-4">
          <Interruptor
            marcado={ligado}
            aoMudar={definirLigado}
            rotulo="Avisar por e-mail"
            descricao="Receba um e-mail quando o código chegar."
          />
          <Caixa marcado={aceito} aoMudar={definirAceito} rotulo="Li e aceito os termos de uso" />
          <GrupoEscolha legenda="Nível do número">
            <Escolha
              nome="nivel"
              valor="basico"
              selecionada={nivel === 'basico'}
              aoSelecionar={definirNivel}
              icone={<Smartphone size={16} />}
              titulo="Básico"
              descricao="Mais barato, entrega em até 5 minutos."
              adorno={formatarDinheiro(900)}
            />
            <Escolha
              nome="nivel"
              valor="intermediario"
              selecionada={nivel === 'intermediario'}
              aoSelecionar={definirNivel}
              icone={<Smartphone size={16} />}
              titulo="Intermediário"
              descricao="Melhor taxa de sucesso."
              adorno={formatarDinheiro(1300)}
            />
            <Escolha
              nome="nivel"
              valor="avancado"
              selecionada={false}
              aoSelecionar={definirNivel}
              titulo="Avançado"
              descricao="Indisponível no momento."
              desabilitada
            />
          </GrupoEscolha>
          <BarraSalvar
            visivel={alterado}
            aoDescartar={() => {
              definirAlterado(false);
            }}
            aoSalvar={() => {
              definirAlterado(false);
            }}
          />
        </div>
      </Secao>

      <Secao titulo="Estados e exibição">
        <div className="grid grid-cols-2 gap-4 max-[901px]:grid-cols-1">
          <Cartao titulo="Selos">
            <div className="flex flex-wrap gap-2">
              <SeloStatus>Neutro</SeloStatus>
              <SeloStatus tom="sucesso" ponto>
                Concluído
              </SeloStatus>
              <SeloStatus tom="erro" ponto>
                Cancelado
              </SeloStatus>
              <SeloStatus tom="alerta" pulsar>
                Aguardando código
              </SeloStatus>
              <SeloStatus tom="info">Novo</SeloStatus>
              <SeloStatus tom="contorno">Contorno</SeloStatus>
            </div>
          </Cartao>
          <Cartao titulo="Carregando e avatar">
            <div className="flex flex-col gap-4">
              <Carregando mostrarRotulo />
              <Esqueleto linhas={3} />
              <div className="flex items-center gap-2">
                <Avatar nome="Ana Souza" />
                <Avatar nome="Bruno Lima" escuro />
                <Avatar nome="Carla Dias" tamanho="lg" />
              </div>
              <BarraProgresso valor={60} rotulo="Uso do limite diário" textoValor="60%" />
            </div>
          </Cartao>
          <Cartao titulo="Stepper">
            <Stepper etapas={['Nível', 'Confirmação', 'Código']} atual={1} />
          </Cartao>
          <Cartao titulo="CaixaCodigo">
            <div className="flex flex-col gap-3">
              <CaixaCodigo codigo="482913" />
              <CaixaCodigo codigo={null} />
              <CaixaCodigo
                compacto
                codigo="PIX-SIMULADO-0193a3f2-2222-7000-8000-000000000001"
                rotulo="Pix Copia e Cola"
                rotuloCopiar="Copiar"
              />
            </div>
          </Cartao>
          <Cartao titulo="QrCode">
            <QrCode
              valor="otpauth://totp/WabazSMS:ana@empresa.com.br?secret=JBSWY3DPEHPK3PXP&issuer=WabazSMS"
              rotulo="QR Code de exemplo"
              tamanho={144}
            />
          </Cartao>
          <Cartao titulo="LinhaDoTempo">
            <LinhaDoTempo
              itens={[
                { id: 'criado', titulo: 'Pedido criado', horario: '11:55', estado: 'concluida' },
                {
                  id: 'numero',
                  titulo: 'Número obtido',
                  descricao: '+55 11 91234-5678',
                  horario: '11:55',
                  estado: 'concluida',
                },
                {
                  id: 'aguardando',
                  titulo: 'Aguardando código',
                  estado: 'atual',
                  icone: <Smartphone />,
                },
                { id: 'recebido', titulo: 'Código recebido', estado: 'pendente' },
              ]}
            />
          </Cartao>
          <Cartao titulo="ResumoValores e ListaChaveValor">
            <div className="flex flex-col gap-4">
              <ResumoValores
                linhas={[
                  { rotulo: 'Recarga', valor: formatarDinheiro(5000) },
                  { rotulo: 'Taxa', valor: formatarDinheiro(0) },
                ]}
                total={{ rotulo: 'Total', valor: formatarDinheiro(5000) }}
              />
              <ListaChaveValor
                itens={[
                  { chave: 'Organização', valor: 'Empresa X' },
                  { chave: 'Perfil', valor: 'Admin' },
                ]}
              />
            </div>
          </Cartao>
        </div>
      </Secao>
    </div>
  );
}
