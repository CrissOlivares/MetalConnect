import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { enviarOferta } from '../services/ofertas';
import { supabase } from '../services/supabase';

jest.mock('../services/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(),
  },
}));

const mockGetUser = supabase.auth.getUser as jest.Mock;
const mockFrom = supabase.from as jest.Mock;

describe('Pruebas unitarias - Envío de Presupuestos (Ofertas) MetalConnect', () => {
  const ofertaValida = {
    trabajoId: 10,
    tallerId: 5,
    precio: 180000,
    mensaje: 'Incluye materiales, soldadura MIG y pintura anticorrosiva.',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Debe enviar una oferta correctamente cuando todos los datos son válidos', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'taller-user-1' } },
      error: null,
    }));

    const ofertaCreada = {
      id: 99,
      trabajo_id: 10,
      taller_id: 5,
      precio: 180000,
      mensaje: 'Incluye materiales, soldadura MIG y pintura anticorrosiva.',
    };

    mockFrom.mockImplementation((tabla: unknown) => {
      if (tabla === 'talleres') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { id: 5 }, error: null }),
              }),
            }),
          }),
        };
      }
      if (tabla === 'trabajos') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: 10, user_id: 'cliente-otro', estado: 'Abierto' },
                error: null,
              }),
            }),
          }),
        };
      }
      if (tabla === 'ofertas') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: null, error: null }),
              }),
            }),
          }),
          insert: () => ({
            select: () => ({
              single: async () => ({ data: ofertaCreada, error: null }),
            }),
          }),
        };
      }
      return {};
    });

    const resultado = await enviarOferta(ofertaValida);

    expect(resultado).toEqual(ofertaCreada);
    expect(mockFrom).toHaveBeenCalledWith('ofertas');
  });

  test('Debe rechazar el envío si el precio es menor o igual a cero', async () => {
    await expect(
      enviarOferta({ ...ofertaValida, precio: 0 })
    ).rejects.toThrow('Ingresa un precio válido en pesos chilenos.');

    expect(mockGetUser).not.toHaveBeenCalled();
  });

  test('Debe rechazar el envío si no hay una sesión activa', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: null },
      error: null,
    }));

    await expect(enviarOferta(ofertaValida)).rejects.toThrow(
      'Debes iniciar sesión para enviar una oferta.'
    );
  });

  test('Debe impedir que un taller envíe una oferta a su propio trabajo', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'mismo-usuario' } },
      error: null,
    }));

    mockFrom.mockImplementation((tabla: unknown) => {
      if (tabla === 'talleres') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { id: 5 }, error: null }),
              }),
            }),
          }),
        };
      }
      if (tabla === 'trabajos') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: 10, user_id: 'mismo-usuario', estado: 'Abierto' },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    await expect(enviarOferta(ofertaValida)).rejects.toThrow(
      'No puedes enviar una oferta a tu propio trabajo.'
    );
  });

  test('Debe impedir enviar una oferta duplicada para el mismo trabajo', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'taller-user-1' } },
      error: null,
    }));

    mockFrom.mockImplementation((tabla: unknown) => {
      if (tabla === 'talleres') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { id: 5 }, error: null }),
              }),
            }),
          }),
        };
      }
      if (tabla === 'trabajos') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: 10, user_id: 'cliente-otro', estado: 'Abierto' },
                error: null,
              }),
            }),
          }),
        };
      }
      if (tabla === 'ofertas') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { id: 77 }, error: null }),
              }),
            }),
          }),
        };
      }
      return {};
    });

    await expect(enviarOferta(ofertaValida)).rejects.toThrow(
      'Tu taller ya envió una oferta para este trabajo.'
    );
  });
});