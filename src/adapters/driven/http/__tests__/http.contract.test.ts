import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mapHttpError } from '../HttpClient';
import { DomainError } from '../../../../domain/errors';

describe('adaptador HTTP - contrato de errores', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mapea 400 preservando código y mensaje del servidor', () => {
    const err = mapHttpError(400, {
      type: 'https://api/problemas/campo',
      detail: 'campo inválido',
    });
    expect(err).toBeInstanceOf(DomainError);
    expect(err.code).toBe('https://api/problemas/campo');
    expect(err.message).toBe('campo inválido');
  });

  it('mapea 404 con código HTTP_404 y el título como mensaje', () => {
    const err = mapHttpError(404, { title: 'No encontrado' });
    expect(err).toBeInstanceOf(DomainError);
    expect(err.code).toBe('HTTP_404');
    expect(err.message).toBe('No encontrado');
  });

  it('mapea 409 con código HTTP_409', () => {
    const err = mapHttpError(409, {});
    expect(err).toBeInstanceOf(DomainError);
    expect(err.code).toBe('HTTP_409');
    expect(err.message).toBe('Error HTTP 409');
  });

  it('mapea 422 con código HTTP_422', () => {
    const err = mapHttpError(422, { detail: 'No hay stock suficiente' });
    expect(err).toBeInstanceOf(DomainError);
    expect(err.code).toBe('HTTP_422');
    expect(err.message).toBe('No hay stock suficiente');
  });

  it('mapea 500 con código HTTP_500', () => {
    const err = mapHttpError(500, {});
    expect(err).toBeInstanceOf(DomainError);
    expect(err.code).toBe('HTTP_500');
  });

  it('HttpClient lanza el error de dominio mapeado cuando el backend responde error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ detail: 'No hay stock suficiente' }), {
            status: 422,
            statusText: 'Unprocessable',
          })
        )
      ) as any
    );

    const { HttpClient } = await import('../HttpClient');
    const client = new HttpClient('http://api.test');

    await expect(client.get('/api/v1/sales/1')).rejects.toMatchObject(
      { code: 'HTTP_422', message: 'No hay stock suficiente' } as any
    );
  });

  it('HttpClient devuelve el JSON cuando el backend responde OK', async () => {
    const body = { id: 's-1', saleNumber: 'VTA-001' };
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))) as any
    );

    const { HttpClient } = await import('../HttpClient');
    const client = new HttpClient('http://api.test');

    const data = await client.get<{ id: string }>('/api/v1/sales/s-1');
    expect(data.id).toBe('s-1');
  });
});
