import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { rotuloPerfilMembro, SeloStatusMembro } from './selo-membro';

describe('selo do membro', () => {
  it('usa os rótulos conhecidos e mostra o código quando não conhece', () => {
    expect(rotuloPerfilMembro('FINANCEIRO')).toBe('Financeiro');
    expect(rotuloPerfilMembro('NOVO_PERFIL')).toBe('NOVO_PERFIL');

    render(
      <>
        <SeloStatusMembro status="DESATIVADO" />
        <SeloStatusMembro status="SUSPENSO" />
      </>,
    );
    expect(screen.getByText('Desativado')).toBeVisible();
    expect(screen.getByText('SUSPENSO')).toBeVisible();
  });
});
