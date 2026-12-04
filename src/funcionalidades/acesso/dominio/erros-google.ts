export const MENSAGEM_ERRO_GOOGLE_PADRAO = 'Não foi possível entrar com o Google. Tente de novo.';

/** Códigos que a API põe em `/entrar?erro=` ao voltar do Google (mapa do RF20). */
const MENSAGENS_ERRO_GOOGLE = new Map<string, string>([
  [
    'GOOGLE_EMAIL_NAO_VERIFICADO',
    'Seu e-mail no Google não está verificado. Verifique-o no Google ou entre com e-mail e senha.',
  ],
  [
    'GOOGLE_DESATIVADO',
    'O login com Google está indisponível no momento. Entre com e-mail e senha.',
  ],
  ['GOOGLE_FALHOU', MENSAGEM_ERRO_GOOGLE_PADRAO],
  ['USUARIO_BLOQUEADO', 'Sua conta está bloqueada. Fale com o suporte.'],
]);

/** Mensagem para o `?erro=`; o texto do parâmetro nunca é exibido. `null` sem erro. */
export function mensagemErroGoogle(codigo: string | null): string | null {
  if (codigo === null || codigo === '') return null;
  return MENSAGENS_ERRO_GOOGLE.get(codigo) ?? MENSAGEM_ERRO_GOOGLE_PADRAO;
}
