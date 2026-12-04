import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderizar } from '@/testes/renderizar';
import { URL_API } from '@/testes/servidor-msw';
import { PaginaApi, TITULO_API_EM_BREVE, urlDocumentacaoApi } from './pagina-api';

describe('PaginaApi (em breve, ADR-034)', () => {
  it('(RF26) o link da documentação abre VITE_API_URL + /v1/docs numa aba nova', () => {
    renderizar(<PaginaApi />, { caminho: '/organizacao/api' });
    const link = screen.getByRole('link', { name: 'Documentação da API' });
    expect(link).toHaveAttribute('href', `${URL_API}/v1/docs`);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('mostra o estado "em breve" sem nenhuma chamada à API', () => {
    renderizar(<PaginaApi />, { caminho: '/organizacao/api' });
    expect(screen.getByRole('heading', { name: 'API e webhooks' })).toBeInTheDocument();
    expect(screen.getByText(TITULO_API_EM_BREVE)).toBeInTheDocument();
  });

  it('não duplica a barra no fim da URL da API', () => {
    expect(urlDocumentacaoApi('https://api.exemplo.com/')).toBe('https://api.exemplo.com/v1/docs');
  });
});
