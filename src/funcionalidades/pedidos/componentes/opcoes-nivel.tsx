import type { PrecosItensItem } from '@/compartilhado/api/gerado/modelos';
import { nivel as configNivel, type Nivel } from '@/compartilhado/dominio/nivel';
import { Escolha, GrupoEscolha } from '@/compartilhado/ui/escolha';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

export const TEXTO_INDISPONIVEL = 'Indisponível no momento';

/** Nível pode ser comprado agora (RF05). */
export function nivelDisponivel(item: PrecosItensItem): boolean {
  return item.disponivel && item.precoCentavos !== null;
}

function textoTentativas(quantidade: number): string {
  return quantidade === 1 ? 'até 1 tentativa' : `até ${quantidade} tentativas`;
}

export interface PropsOpcoesNivel {
  itens: readonly PrecosItensItem[];
  selecionado: Nivel | null;
  aoSelecionar: (nivel: Nivel) => void;
}

/** Os três níveis com preço, tentativas, janela e descrição; indisponível desabilitado (RF05). */
export function OpcoesNivel({ itens, selecionado, aoSelecionar }: PropsOpcoesNivel) {
  return (
    <GrupoEscolha legenda="Nível do número" ocultarLegenda>
      {itens.map((item) => {
        const disponivel = nivelDisponivel(item);
        const config = configNivel[item.nivel];
        return (
          <Escolha
            key={item.nivel}
            nome="nivel"
            valor={item.nivel}
            selecionada={selecionado === item.nivel}
            aoSelecionar={() => {
              aoSelecionar(item.nivel);
            }}
            desabilitada={!disponivel}
            titulo={config.rotulo}
            descricao={
              <>
                <span className="block">
                  {textoTentativas(item.tentativasMaximas)} · janela de {item.janelaMinutos} min
                </span>
                <span className="block">{disponivel ? config.descricao : TEXTO_INDISPONIVEL}</span>
              </>
            }
            adorno={
              item.precoCentavos === null ? undefined : (
                <span className="num">{formatarDinheiro(item.precoCentavos)}</span>
              )
            }
          />
        );
      })}
    </GrupoEscolha>
  );
}
