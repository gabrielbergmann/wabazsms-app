import { createCn } from 'cn/config';

/**
 * Junta classes e resolve conflitos do Tailwind (substitui clsx + tailwind-merge).
 * Os raios e sombras do protótipo têm nomes próprios; registrá-los aqui faz
 * `rounded-modal` vencer `rounded-xl` das primitivas do shadcn, por exemplo.
 */
export const cn = createCn({
  extend: {
    theme: {
      radius: ['padrao', 'pequeno', 'menu', 'cartao', 'modal', 'logo', 'icone'],
      shadow: ['pop', 'segmento', 'foco-campo', 'selecionado', 'etapa-atual', 'botao-interruptor'],
      animate: ['pulsar', 'brilho', 'entrar'],
    },
  },
});
