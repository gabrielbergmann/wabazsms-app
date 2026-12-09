import { getObterConteudoImagemLandingUrl } from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { ImagemLanding, Landing } from '@/compartilhado/api/gerado/modelos';
import { atualizarLandingBodyDadosOneIdentidadeVisualGaleriaImagemIdsMax } from '@/compartilhado/api/gerado/zod/landings/landings.zod';
import { configuracao } from '@/compartilhado/configuracao';

/** DP-22: tipos aceitos no envio (a API confere o tipo real pelos bytes, ADR-006). */
export const TIPOS_IMAGEM_ACEITOS: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

/** DP-22: até 5 MB por imagem (`IMAGEM_TAMANHO_MAXIMO_BYTES` da API, 5 MiB). */
export const TAMANHO_MAXIMO_IMAGEM_BYTES = 5 * 1024 * 1024;

/** RF19: até seis imagens na galeria (`maxItems` de `galeriaImagemIds` no contrato). */
export const MAXIMO_IMAGENS_GALERIA =
  atualizarLandingBodyDadosOneIdentidadeVisualGaleriaImagemIdsMax;

export const MENSAGEM_TIPO_IMAGEM = 'Envie uma imagem JPEG, PNG ou WebP.';
export const MENSAGEM_TAMANHO_IMAGEM =
  'A imagem passa de 5 MB. Reduza o tamanho ou escolha outro arquivo.';

/**
 * Pré-validação barata antes do envio (RF17, ADR-006): tipo declarado e tamanho. Devolve a
 * mensagem do que fazer, ou `null` quando o arquivo pode seguir para a API.
 */
export function erroDoArquivoImagem(arquivo: Pick<File, 'type' | 'size'>): string | null {
  if (!TIPOS_IMAGEM_ACEITOS.includes(arquivo.type)) return MENSAGEM_TIPO_IMAGEM;
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM_BYTES) return MENSAGEM_TAMANHO_IMAGEM;
  return null;
}

/**
 * Endereço da miniatura na API (ADR-003): o elemento `img` envia o cookie de sessão porque
 * app e API são o mesmo site.
 */
export function urlConteudoImagem(idLanding: string, idImagem: string): string {
  return `${configuracao.urlApi}${getObterConteudoImagemLandingUrl(idLanding, idImagem)}`;
}

/**
 * Imagens de um uso, na ordem da identidade visual (logotipo; galeria na ordem de
 * `galeriaImagemIds`); imagens do uso que a identidade não cita vão no fim.
 */
export function imagensDoUso(landing: Landing, uso: ImagemLanding['uso']): ImagemLanding[] {
  const doUso = landing.imagens.filter((imagem) => imagem.uso === uso);
  const { logoImagemId, galeriaImagemIds } = landing.dados.identidadeVisual;
  const ordem = uso === 'LOGO' ? (logoImagemId === null ? [] : [logoImagemId]) : galeriaImagemIds;
  const posicao = (imagem: ImagemLanding) => {
    const indice = ordem.indexOf(imagem.id);
    return indice === -1 ? ordem.length : indice;
  };
  return [...doUso].sort((a, b) => posicao(a) - posicao(b));
}
