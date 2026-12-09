import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getObterLandingQueryKey,
  useEnviarImagemLanding,
  useRemoverImagemLanding,
} from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { ImagemLandingUso, Landing } from '@/compartilhado/api/gerado/modelos';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Carregando } from '@/compartilhado/ui/carregando';
import { Entrada } from '@/compartilhado/ui/entrada';
import {
  erroDoArquivoImagem,
  imagensDoUso,
  MAXIMO_IMAGENS_GALERIA,
  TIPOS_IMAGEM_ACEITOS,
  urlConteudoImagem,
} from '../dominio/imagens-landing';

const TEXTOS = {
  LOGO: {
    rotulo: 'Logotipo',
    miniaturas: 'Logotipo enviado',
    dica: 'JPEG, PNG ou WebP, até 5 MB. Um novo envio substitui o atual.',
    alt: () => 'Logotipo',
  },
  GALERIA: {
    rotulo: 'Galeria de imagens',
    miniaturas: 'Imagens da galeria',
    dica: `JPEG, PNG ou WebP, até 5 MB cada. Até ${MAXIMO_IMAGENS_GALERIA} imagens.`,
    alt: (indice: number) => `Imagem ${indice + 1} da galeria`,
  },
} as const satisfies Record<ImagemLandingUso, unknown>;

function mensagemDoErro(erro: unknown): string {
  return erro instanceof ErroApi ? erro.detail : MENSAGEM_ERRO_INESPERADO;
}

export interface PropsCampoImagemLanding {
  landing: Landing;
  uso: ImagemLandingUso;
}

/**
 * Logotipo ou galeria (RF17 a RF20): pré-valida tipo e tamanho (ADR-006), envia em
 * `multipart/form-data` pela função gerada, mostra as miniaturas lidas da API (ADR-003) e
 * remove. A API liga a imagem à identidade visual a cada envio; o detalhe é relido depois.
 */
export function CampoImagemLanding({ landing, uso }: PropsCampoImagemLanding) {
  const queryClient = useQueryClient();
  const [erro, definirErro] = useState<string | undefined>(undefined);
  const textos = TEXTOS[uso];
  const imagens = imagensDoUso(landing, uso);
  const galeriaCheia = uso === 'GALERIA' && imagens.length >= MAXIMO_IMAGENS_GALERIA;
  const opcoes = {
    mutation: {
      meta: { erroTratadoNaTela: true },
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getObterLandingQueryKey(landing.id) }),
      onError: (falha: unknown) => {
        definirErro(mensagemDoErro(falha));
      },
    },
  };
  const enviar = useEnviarImagemLanding(opcoes);
  const remover = useRemoverImagemLanding(opcoes);
  const ocupado = enviar.isPending || remover.isPending;

  function escolher(arquivo: File | undefined) {
    if (arquivo === undefined) return;
    const recusa = erroDoArquivoImagem(arquivo);
    definirErro(recusa ?? undefined);
    if (recusa !== null) return;
    enviar.mutate({ id: landing.id, data: { arquivo, uso } });
  }

  return (
    <div className="flex flex-col gap-3">
      <CampoFormulario rotulo={textos.rotulo} dica={textos.dica} erro={erro}>
        <Entrada
          type="file"
          accept={TIPOS_IMAGEM_ACEITOS.join(',')}
          disabled={galeriaCheia || ocupado}
          className="h-auto py-1.5"
          onChange={(evento) => {
            const arquivo = evento.target.files?.[0];
            // Limpa a escolha para o mesmo arquivo poder ser escolhido de novo.
            evento.target.value = '';
            escolher(arquivo);
          }}
        />
      </CampoFormulario>
      {ocupado && <Carregando rotulo="Enviando a imagem" mostrarRotulo />}
      {imagens.length > 0 && (
        <ul aria-label={textos.miniaturas} className="flex flex-wrap gap-3">
          {imagens.map((imagem, indice) => {
            const alt = textos.alt(indice);
            return (
              <li
                key={imagem.id}
                className="flex flex-col items-center gap-1.5 rounded-cartao border border-borda p-2"
              >
                <img
                  src={urlConteudoImagem(landing.id, imagem.id)}
                  alt={alt}
                  width={96}
                  height={96}
                  loading="lazy"
                  className="size-24 rounded-pequeno object-contain"
                />
                <Botao
                  type="button"
                  tamanho="sm"
                  variante="fantasma"
                  disabled={ocupado}
                  aria-label={`Remover ${alt.toLowerCase()}`}
                  onClick={() => {
                    definirErro(undefined);
                    remover.mutate({ id: landing.id, imagemId: imagem.id });
                  }}
                >
                  <Trash2 aria-hidden="true" size={14} />
                  Remover
                </Botao>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
