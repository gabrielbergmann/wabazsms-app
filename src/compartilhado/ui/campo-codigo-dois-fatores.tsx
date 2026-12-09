import { useWatch, type UseFormReturn } from 'react-hook-form';
import {
  atributosCampoCodigo,
  OPCOES_MODO_CODIGO,
  type ModoCodigoDoisFatores,
  type ValoresCodigoDoisFatores,
} from '@/compartilhado/dominio/dois-fatores';
import { CampoFormulario } from './campo-formulario';
import { Entrada } from './entrada';
import { Segmentado } from './segmentado';

export interface PropsCampoCodigoDoisFatores {
  formulario: UseFormReturn<ValoresCodigoDoisFatores>;
}

/** Escolha entre código do aplicativo e de recuperação, e o campo do código (spec 002, RF22 e RF33). */
export function CampoCodigoDoisFatores({ formulario }: PropsCampoCodigoDoisFatores) {
  const {
    control,
    register,
    setValue,
    clearErrors,
    setFocus,
    formState: { errors },
  } = formulario;
  // `useWatch` em vez de `watch()`: o React Compiler memoriza o componente e o `watch()` não
  // dispara nova renderização, então a troca de modo não aparecia na tela.
  const modo = useWatch({ control, name: 'modo' });
  return (
    <>
      <Segmentado
        rotulo="Tipo de código"
        opcoes={OPCOES_MODO_CODIGO}
        valor={modo}
        aoMudar={(proximo: ModoCodigoDoisFatores) => {
          setValue('modo', proximo);
          setValue('codigo', '');
          clearErrors('codigo');
          setFocus('codigo');
        }}
      />
      <CampoFormulario
        rotulo={modo === 'aplicativo' ? 'Código do aplicativo' : 'Código de recuperação'}
        dica={
          modo === 'aplicativo'
            ? 'Abra o aplicativo autenticador e digite os 6 números.'
            : 'Use um dos códigos que você guardou ao ativar. Cada um vale uma vez.'
        }
        erro={errors.codigo?.message}
        obrigatorio
      >
        <Entrada {...atributosCampoCodigo(modo)} {...register('codigo')} />
      </CampoFormulario>
    </>
  );
}
