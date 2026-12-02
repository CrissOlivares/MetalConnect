import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { aceptarOferta, obtenerOfertasTrabajo } from '../services/ofertas';
import { supabase } from '../services/supabase';

jest.mock('../services/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(),
    rpc: jest.fn(),
  },
}));

const mockGetUser = supabase.auth.getUser as jest.Mock;
const mockFrom = supabase.from as jest.Mock;
const mockRpc = supabase.rpc as jest.Mock;

describe('Pruebas unitarias - Recepción y Aceptación de Ofertas MetalConnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Debe devolver las ofertas recibidas con el nombre del taller para el dueño del trabajo', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'cliente-01' } },
      error: null,
    }));

    const ofertasRaw = [
      {
        id: 50,
        trabajo_id: 10,
        taller_id: 3,
        precio: 150000,
        mensaje: 'Incluye instalación',
        created_at: '2026-11-21T12:00:00Z',
      },
    ];

    mockFrom.mockImplementation((tabla: unknown) => {
      if (tabla === 'trabajos') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { id: 10 }, error: null }),
              }),
            }),
          }),
        };
      }
      if (tabla === 'ofertas') {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: ofertasRaw, error: null }),
            }),
          }),
        };
      }
      if (tabla === 'talleres') {
        return {
          select: () => ({
            in: async () => ({
              data: [{ id: 3, nombre: 'Maestranza Viña SpA' }],
              error: null,
            }),
          }),
        };
      }
      return {};
    });

    const resultado = await obtenerOfertasTrabajo(10);

    expect(resultado).toEqual([
      {
        ...ofertasRaw[0],
        taller: { nombre: 'Maestranza Viña SpA' },
      },
    ]);
  });

  test('Debe rechazar ver ofertas si el usuario no es dueño del trabajo', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'otro-usuario' } },
      error: null,
    }));

    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      }),
    }));

    await expect(obtenerOfertasTrabajo(10)).rejects.toThrow(
      'No tienes permiso para ver estas ofertas.'
    );
  });

  test('Debe aceptar una oferta invocando el RPC aceptar_oferta', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'cliente-01' } },
      error: null,
    }));

    mockRpc.mockImplementation(async () => ({ error: null }));

    await expect(aceptarOferta(10, 50)).resolves.toBeUndefined();
    expect(mockRpc).toHaveBeenCalledWith('aceptar_oferta', {
      p_trabajo_id: 10,
      p_oferta_id: 50,
    });
  });

  test('Debe lanzar error si falla el RPC aceptar_oferta', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'cliente-01' } },
      error: null,
    }));

    mockRpc.mockImplementation(async () => ({
      error: { message: 'Work is no longer open' },
    }));

    await expect(aceptarOferta(10, 50)).rejects.toThrow('Work is no longer open');
  });
});