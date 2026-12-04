import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Entrada, type PropsEntrada } from './entrada';

export type PropsEntradaSenha = Omit<PropsEntrada, 'type' | 'sufixo'>;

/** Campo de senha com botão de mostrar e ocultar. */
export function EntradaSenha(props: PropsEntradaSenha) {
  const [visivel, definirVisivel] = useState(false);
  return (
    <Entrada
      autoComplete="current-password"
      {...props}
      type={visivel ? 'text' : 'password'}
      sufixo={
        <button
          type="button"
          className="grid size-7 place-items-center rounded-pequeno text-texto-3 hover:bg-superficie-3 hover:text-texto"
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visivel}
          onClick={() => {
            definirVisivel(!visivel);
          }}
        >
          {visivel ? <EyeOff aria-hidden="true" size={15} /> : <Eye aria-hidden="true" size={15} />}
        </button>
      }
    />
  );
}
