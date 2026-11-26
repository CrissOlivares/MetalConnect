import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { generarPresupuestoIA, obtenerPresupuestoIA } from '../services/presupuestosIA';
import { supabase } from '../services/supabase';

jest.mock('../services/supabase', () => ({
  supabase: {
    functions: {
      invoke: jest.fn(),
    },
    from: jest.fn(),
  },
}));

const mockInvoke = supabase.functions.invoke as jest.Mock;
const mockFrom = supabase.from as jest.Mock;

describe('Pruebas unitarias - Presupuestos con IA Gemini MetalConnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Debe invocar generar-presupuesto-ia y retornar el presupuesto generado', async () => {
    const presupuestoMock = {
      id: 1,
      trabajo_id: 10,
      costo_materiales: 120000,
      costo_mano_obra: 90000,
      otros_costos: 15000,
      costo_total: 225000,
      estado: 'completado',
    };

    mockInvoke.mockImplementation(async () => ({
      data: { presupuesto: presupuestoMock },
      error: null,
    }));

    const resultado = await generarPresupuestoIA(10);

    expect(resultado.data).toEqual(presupuestoMock);
    expect(resultado.error).toBeNull();
    expect(mockInvoke).toHaveBeenCalledWith('generar-presupuesto-ia', {
      body: { trabajo_id: 10 },
    });
  });

  test('Debe devolver error cuando falla la Edge Function generar-presupuesto-ia', async () => {
    const spyConsole = jest.spyOn(console, 'error').mockImplementation(() => {});
    const mockError = { message: 'Edge Function returned a non-2xx status code' };

    mockInvoke.mockImplementation(async () => ({
      data: null,
      error: mockError,
    }));

    const resultado = await generarPresupuestoIA(10);

    expect(resultado.data).toBeNull();
    expect(resultado.error).toEqual(mockError);
    spyConsole.mockRestore();
  });

  test('Debe obtener un presupuesto IA existente desde presupuestos_ia', async () => {
    const presupuestoGuardado = { id: 1, trabajo_id: 10, costo_total: 225000 };

    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: presupuestoGuardado, error: null }),
        }),
      }),
    }));

    const resultado = await obtenerPresupuestoIA(10);

    expect(resultado.data).toEqual(presupuestoGuardado);
    expect(resultado.error).toBeNull();
    expect(mockFrom).toHaveBeenCalledWith('presupuestos_ia');
  });
});