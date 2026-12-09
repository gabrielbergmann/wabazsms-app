import { z } from 'zod';
import {
  SecoesLandingContatoUf,
  type Landing,
  type SecoesLandingContato,
} from '@/compartilhado/api/gerado/modelos';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';
import { digitosOpcional, secoesGeradas, semVazios, textoOpcional } from './comum';

const contato = secoesGeradas.contato.unwrap().shape;
const redes = contato.redesSociais.unwrap().shape;

/** Siglas aceitas no campo UF (enum gerado). */
export const UFS = Object.values(SecoesLandingContatoUf);

/** Site da empresa: `https:` sem usuário e senha, no limite do contrato (spec 008 da API). */
function siteValido(texto: string): boolean {
  if (!redes.site.unwrap().safeParse(texto).success) return false;
  try {
    const url = new URL(texto);
    return url.protocol === 'https:' && url.username === '' && url.password === '';
  } catch {
    // Texto que não é URL absoluta.
    return false;
  }
}

/** Etapa Contato (RF09, RF11). Telefone e WhatsApp vão só com dígitos. */
export const esquemaContato = z.object({
  telefone: digitosOpcional(contato.telefone.unwrap()),
  whatsapp: digitosOpcional(contato.whatsapp.unwrap()),
  email: textoOpcional(contato.email.unwrap()),
  endereco: textoOpcional(contato.endereco.unwrap()),
  cidade: textoOpcional(contato.cidade.unwrap()),
  uf: z.union([z.literal(''), contato.uf.unwrap()]),
  pais: textoOpcional(contato.pais.unwrap()),
  horarioAtendimento: textoOpcional(contato.horarioAtendimento.unwrap()),
  redesSociais: z.object({
    instagram: textoOpcional(redes.instagram.unwrap()),
    facebook: textoOpcional(redes.facebook.unwrap()),
    linkedin: textoOpcional(redes.linkedin.unwrap()),
    site: textoOpcional(z.string().refine(siteValido)),
  }),
});
export type ValoresContato = z.infer<typeof esquemaContato>;

export const CAMPOS_CONTATO = [
  'telefone',
  'whatsapp',
  'email',
  'endereco',
  'cidade',
  'uf',
  'pais',
  'horarioAtendimento',
  'redesSociais.instagram',
  'redesSociais.facebook',
  'redesSociais.linkedin',
  'redesSociais.site',
] as const;

export const mensagensContato = mensagensPorCampo({
  telefone: 'Informe o telefone só com números e DDD (10 a 13 dígitos), como 1130402210.',
  whatsapp: 'Informe o WhatsApp só com números e DDD (10 a 13 dígitos), como 11988427310.',
  email: 'Informe um e-mail válido, como contato@empresa.com.br.',
  endereco: 'Use até 200 caracteres no endereço.',
  cidade: 'Use até 100 caracteres na cidade.',
  uf: 'Escolha o estado na lista.',
  pais: 'Use até 60 caracteres no país.',
  horarioAtendimento: 'Use até 120 caracteres no horário de atendimento.',
  'redesSociais.instagram': 'Informe só o usuário do Instagram: letras, números, ponto e _.',
  'redesSociais.facebook': 'Informe só o nome da página do Facebook: letras, números, ponto e -.',
  'redesSociais.linkedin': 'Informe só o identificador do LinkedIn: letras, números e -.',
  'redesSociais.site': 'Informe o site completo com https://, como https://empresa.com.br.',
});

export function valoresContato(landing: Landing): ValoresContato {
  const dados = landing.dados.contato;
  return {
    telefone: dados.telefone ?? '',
    whatsapp: dados.whatsapp ?? '',
    email: dados.email ?? '',
    endereco: dados.endereco ?? '',
    cidade: dados.cidade ?? '',
    uf: dados.uf ?? '',
    pais: dados.pais ?? '',
    horarioAtendimento: dados.horarioAtendimento ?? '',
    redesSociais: {
      instagram: dados.redesSociais?.instagram ?? '',
      facebook: dados.redesSociais?.facebook ?? '',
      linkedin: dados.redesSociais?.linkedin ?? '',
      site: dados.redesSociais?.site ?? '',
    },
  };
}

/** Seção `contato` do `PATCH`: só o que foi preenchido; redes sociais só se houver alguma. */
export function corpoContato(valores: ValoresContato): SecoesLandingContato {
  const { uf, redesSociais, ...textos } = valores;
  const redesPreenchidas = semVazios(redesSociais);
  return {
    ...semVazios(textos),
    ...(uf !== '' && { uf }),
    ...(Object.keys(redesPreenchidas).length > 0 && { redesSociais: redesPreenchidas }),
  };
}
