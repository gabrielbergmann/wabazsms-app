import { useState } from 'react';
import {
  atualizarProvedorPlataformaBodyPrioridadeMax as PRIORIDADE_MAXIMA,
  atualizarProvedorPlataformaBodyPrioridadeMin as PRIORIDADE_MINIMA,
} from '@/compartilhado/api/gerado/zod/plataforma/plataforma.zod';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';

export const MENSAGEM_PRIORIDADE = `Use um número de ${PRIORIDADE_MINIMA} a ${PRIORIDADE_MAXIMA}.`;

export interface PropsCampoPrioridade {
  nomeProvedor: string;
  prioridade: number;
  salvando: boolean;
  aoSalvar: (prioridade: number) => void;
}

/** Prioridade de 1 a 100 (RF11): "Salvar" aparece só quando o valor mudou. */
export function CampoPrioridade({
  nomeProvedor,
  prioridade,
  salvando,
  aoSalvar,
}: PropsCampoPrioridade) {
  const [texto, definirTexto] = useState(String(prioridade));
  const [anterior, definirAnterior] = useState(prioridade);
  if (prioridade !== anterior) {
    definirAnterior(prioridade);
    definirTexto(String(prioridade));
  }
  const numero = Number(texto);
  const valido = /^\d+$/.test(texto) && numero >= PRIORIDADE_MINIMA && numero <= PRIORIDADE_MAXIMA;
  const mudou = texto !== String(prioridade);

  return (
    <form
      noValidate
      className="flex items-start gap-1.5"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (valido && mudou) aoSalvar(numero);
      }}
    >
      <CampoFormulario
        rotulo={<span className="sr-only">Prioridade de {nomeProvedor}</span>}
        erro={mudou && !valido ? MENSAGEM_PRIORIDADE : undefined}
        className="w-[88px] gap-1"
      >
        <Entrada
          tamanho="sm"
          inputMode="numeric"
          value={texto}
          onChange={(evento) => {
            definirTexto(evento.target.value.trim());
          }}
        />
      </CampoFormulario>
      {mudou && (
        <Botao type="submit" tamanho="sm" disabled={!valido} carregando={salvando}>
          Salvar
        </Botao>
      )}
    </form>
  );
}
