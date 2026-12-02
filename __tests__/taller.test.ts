import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { supabase } from '../services/supabase';
import { NuevoTaller, registrarTaller } from '../services/talleres';


jest.mock('../services/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const mockFrom = supabase.from as jest.Mock;
const mockInsert = jest.fn();
const mockSelect = jest.fn();
const mockSingle = jest.fn();

describe('Pruebas unitarias - Registro de Talleres MetalConnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    
    mockSingle.mockReturnValue(Promise.resolve({ data: null, error: null }));
    mockSelect.mockReturnValue({ single: mockSingle });
    mockInsert.mockReturnValue({ select: mockSelect });
    mockFrom.mockReturnValue({ insert: mockInsert });
  });

  const tallerValido: NuevoTaller = {
    nombre: 'Maestranza Viña SpA',
    rut: '76.123.456-7',
    direccion: 'Av. Libertad 1234, Viña del Mar',
    telefono: '322123456',
    whatsapp: '+56912345678',
    horario: 'Lunes a Viernes 08:30 - 18:00',
    especialidades: ['Soldadura TIG', 'Estructuras metálicas'],
  };

  test('Debe registrar un taller correctamente', async () => {
    const mockRespuesta = {
      id: 'taller-001',
      ...tallerValido,
    };

    mockSingle.mockImplementation(async () => ({
      data: mockRespuesta as any,
      error: null,
    }));

    const resultado = await registrarTaller(tallerValido);

    expect(resultado.data).toEqual(mockRespuesta);
    expect(resultado.error).toBeNull();
    expect(mockFrom).toHaveBeenCalledWith('talleres');
    expect(mockInsert).toHaveBeenCalledWith(tallerValido);
    expect(mockSelect).toHaveBeenCalledTimes(1);
    expect(mockSingle).toHaveBeenCalledTimes(1);
  });

  test('Debe devolver un error cuando falla el registro del taller', async () => {
    const mockError = {
      message: 'duplicate key value violates unique constraint "talleres_rut_key"',
    };

    mockSingle.mockImplementation(async () => ({
      data: null as any,
      error: mockError as any,
    }));

    const resultado = await registrarTaller(tallerValido);

    expect(resultado.data).toBeNull();
    expect(resultado.error).toEqual(mockError);
    expect(mockFrom).toHaveBeenCalledWith('talleres');
    expect(mockInsert).toHaveBeenCalledWith(tallerValido);
  });
});