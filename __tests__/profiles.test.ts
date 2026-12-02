import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { obtenerRolUsuario } from '../services/profiles';
import { supabase } from '../services/supabase';

jest.mock('../services/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const mockFrom = supabase.from as jest.Mock;
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockSingle = jest.fn();

describe('Pruebas unitarias - Gestión de Perfiles y Roles MetalConnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockSingle.mockImplementation(async () => ({ data: null, error: null }));
    mockEq.mockReturnValue({ single: mockSingle });
    mockSelect.mockReturnValue({ eq: mockEq });
    mockFrom.mockReturnValue({ select: mockSelect });
  });

  test('Debe identificar correctamente el rol "taller" cuando is_taller es true', async () => {
    mockSingle.mockImplementation(async () => ({
      data: { is_taller: true, is_independiente: false },
      error: null,
    }));

    const resultado = await obtenerRolUsuario('user-taller-01');

    expect(resultado.rol).toBe('taller');
    expect(resultado.error).toBeNull();
    expect(mockFrom).toHaveBeenCalledWith('profiles');
    expect(mockEq).toHaveBeenCalledWith('user_id', 'user-taller-01');
  });

  test('Debe identificar correctamente el rol "independiente" cuando is_independiente es true', async () => {
    mockSingle.mockImplementation(async () => ({
      data: { is_taller: false, is_independiente: true },
      error: null,
    }));

    const resultado = await obtenerRolUsuario('user-indep-01');

    expect(resultado.rol).toBe('independiente');
    expect(resultado.error).toBeNull();
  });

  test('Debe identificar correctamente el rol "cliente" cuando ambos indicadores son false', async () => {
    mockSingle.mockImplementation(async () => ({
      data: { is_taller: false, is_independiente: false },
      error: null,
    }));

    const resultado = await obtenerRolUsuario('user-cliente-01');

    expect(resultado.rol).toBe('cliente');
    expect(resultado.error).toBeNull();
  });

  test('Debe devolver rol null y el error cuando falla la consulta del perfil', async () => {
    const mockError = { message: 'JSON object requested, multiple (or no) rows returned' };

    mockSingle.mockImplementation(async () => ({
      data: null,
      error: mockError,
    }));

    const resultado = await obtenerRolUsuario('user-inexistente');

    expect(resultado.rol).toBeNull();
    expect(resultado.error).toEqual(mockError);
  });
});