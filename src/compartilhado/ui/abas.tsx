import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './base/tabs';

export interface Aba<Valor extends string> {
  valor: Valor;
  rotulo: ReactNode;
  conteudo: ReactNode;
}

export interface PropsAbas<Valor extends string> {
  /** Nome da lista de abas para leitores de tela. */
  rotulo: string;
  abas: readonly Aba<Valor>[];
  /** Aba ativa controlada (por exemplo guardada na URL). */
  valor?: Valor;
  aoMudar?: (valor: Valor) => void;
  valorInicial?: Valor;
}

/** `.tabs`: abas com setas do teclado e painéis ligados (`role="tablist"`). */
export function Abas<Valor extends string>({
  rotulo,
  abas,
  valor,
  aoMudar,
  valorInicial,
}: PropsAbas<Valor>) {
  return (
    <Tabs
      {...(valor !== undefined && { value: valor })}
      defaultValue={valorInicial ?? abas[0]?.valor}
      onValueChange={(proximo: Valor) => {
        aoMudar?.(proximo);
      }}
      className="gap-0"
    >
      <TabsList
        variant="line"
        aria-label={rotulo}
        className="mb-5 h-auto w-full justify-start gap-5 rounded-none border-b border-borda p-0 group-data-horizontal/tabs:h-auto"
      >
        {abas.map((aba) => (
          <TabsTrigger
            key={aba.valor}
            value={aba.valor}
            className={cn(
              'h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-0 py-2 text-sm font-medium text-texto-2 hover:text-texto',
              'mb-[-1px] after:hidden data-active:border-texto data-active:text-texto',
            )}
          >
            {aba.rotulo}
          </TabsTrigger>
        ))}
      </TabsList>
      {abas.map((aba) => (
        <TabsContent key={aba.valor} value={aba.valor}>
          {aba.conteudo}
        </TabsContent>
      ))}
    </Tabs>
  );
}
