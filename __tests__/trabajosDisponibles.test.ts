import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { supabase } from '../services/supabase';
import { obtenerTrabajosDisponibles } from '../services/trabajos';

jest.mock('expo-file-system', () => ({
  File: jest.fn(),
}));

jest.mock('../services/presupuestosIA', () => ({
  generarPresupuestoIA: jest.fn(),
}));

jest.mock('../services/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const mockFrom = supabase.from as jest.Mock;
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockOrder = jest.fn();

describe('Pruebas unitarias - Visualización de Trabajos Disponibles MetalConnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockOrder.mockImplementation(async () => ({ data: [], error: null }));
    mockEq.mockReturnValue({ order: mockOrder });
    mockSelect.mockReturnValue({ eq: mockEq });
    mockFrom.mockReturnValue({ select: mockSelect });
  });

  test('Debe retornar los trabajos abiertos ordenados por fecha', async () => {
    const trabajosMock = [
      {
        id: 1,
        titulo: 'Reja metálica patio',
        categoria: 'Estructuras metálicas',
        ubicacion: 'Viña del Mar',
        descripcion: 'Reja de fierro forjado',
        estado: 'Abierto',
        created_at: '2026-11-20T10:00:00Z',
        fotos: [],
        especificaciones: {},
      },
    ];

    mockOrder.mockImplementation(async () => ({
      data: trabajosMock,
      error: null,
    }));

    const resultado = await obtenerTrabajosDisponibles();

    expect(resultado.data).toEqual(trabajosMock);
    expect(resultado.error).toBeNull();
    expect(mockFrom).toHaveBeenCalledWith('trabajos');
    expect(mockEq).toHaveBeenCalledWith('estado', 'Abierto');
    expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  test('Debe devolver error cuando falla la consulta de trabajos disponibles', async () => {
    const mockError = { message: 'Failed to fetch' };

    mockOrder.mockImplementation(async () => ({
      data: null,
      error: mockError,
    }));

    const resultado = await obtenerTrabajosDisponibles();

    expect(resultado.data).toBeNull();
    expect(resultado.error).toEqual(mockError);
  });
});