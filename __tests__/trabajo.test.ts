import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { File } from 'expo-file-system';
import { generarPresupuestoIA } from '../services/presupuestosIA';
import { supabase } from '../services/supabase';
import { NuevoTrabajo, publicarTrabajo, subirFotosTrabajo } from '../services/trabajos';

// Simulación de expo-file-system
jest.mock('expo-file-system', () => ({
  File: jest.fn(),
}));

// Simulación de presupuestosIA
jest.mock('../services/presupuestosIA', () => ({
  generarPresupuestoIA: jest.fn(),
}));

// Simulación de Supabase (auth, from y storage)
jest.mock('../services/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(),
    storage: {
      from: jest.fn(),
    },
  },
}));

const mockGetUser = supabase.auth.getUser as jest.Mock;
const mockFrom = supabase.from as jest.Mock;
const mockStorageFrom = supabase.storage.from as jest.Mock;
const mockGenerarPresupuestoIA = generarPresupuestoIA as jest.Mock;
const MockFile = File as unknown as jest.Mock;

const mockInsert = jest.fn();
const mockSelect = jest.fn();
const mockSingle = jest.fn();
const mockUpload = jest.fn();
const mockRemove = jest.fn();

describe('Pruebas unitarias - Publicación de Trabajos MetalConnect', () => {
  const trabajoValido: NuevoTrabajo = {
    titulo: 'Fabricación de portón metálico corredera',
    categoria: 'Estructuras metálicas',
    ubicacion: 'Viña del Mar',
    descripcion: 'Portón de acero 3x2 metros con pintura anticorrosiva',
    especificaciones: { material: 'Acero carbono', largo: '3m', alto: '2m' },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockSingle.mockImplementation(async () => ({ data: null, error: null }));
    mockSelect.mockReturnValue({ single: mockSingle });
    mockInsert.mockReturnValue({ select: mockSelect });
    mockFrom.mockReturnValue({ insert: mockInsert });

    mockUpload.mockImplementation(async () => ({ error: null }));
    mockRemove.mockImplementation(async () => ({ error: null }));
    mockStorageFrom.mockReturnValue({
      upload: mockUpload,
      remove: mockRemove,
    });

    mockGenerarPresupuestoIA.mockImplementation(async () => ({
      data: { estimado: 250000 },
      error: null,
    }));
  });

  test('Debe publicar un trabajo correctamente sin fotografías', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'user-123' } },
      error: null,
    }));

    const trabajoCreado = {
      id: 10,
      ...trabajoValido,
      user_id: 'user-123',
      fotos: [],
      estado: 'Abierto',
    };

    mockSingle.mockImplementation(async () => ({
      data: trabajoCreado,
      error: null,
    }));

    const resultado = await publicarTrabajo(trabajoValido);

    expect(resultado.data).toEqual(trabajoCreado);
    expect(resultado.error).toBeNull();
    expect(mockFrom).toHaveBeenCalledWith('trabajos');
    expect(mockInsert).toHaveBeenCalledWith({
      ...trabajoValido,
      user_id: 'user-123',
      fotos: [],
    });
    expect(mockGenerarPresupuestoIA).toHaveBeenCalledWith(10);
  });

  test('Debe devolver un error si el usuario no ha iniciado sesión', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: null },
      error: null,
    }));

    const resultado = await publicarTrabajo(trabajoValido);

    expect(resultado.data).toBeNull();
    expect(resultado.error?.message).toBe('Debes iniciar sesión para publicar un trabajo.');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test('Debe rechazar la subida si se superan las 5 fotografías permitidas', async () => {
    const seisFotos = [
      'file:///foto1.jpg',
      'file:///foto2.jpg',
      'file:///foto3.jpg',
      'file:///foto4.jpg',
      'file:///foto5.jpg',
      'file:///foto6.jpg',
    ];

    await expect(subirFotosTrabajo(seisFotos, 'user-123')).rejects.toThrow(
      'Solo puedes subir un máximo de 5 fotografías.'
    );
  });

  test('Debe rechazar una fotografía con formato no permitido', async () => {
    MockFile.mockImplementation(() => ({
      size: 1024 * 1024, // 1 MB
      arrayBuffer: async () => new ArrayBuffer(8),
    }));

    await expect(
      subirFotosTrabajo(['file:///documento.pdf'], 'user-123')
    ).rejects.toThrow('Solo se permiten imágenes JPG, PNG o WebP.');
  });

  test('Debe limpiar las fotografías subidas si falla la inserción en base de datos', async () => {
    mockGetUser.mockImplementation(async () => ({
      data: { user: { id: 'user-123' } },
      error: null,
    }));

    MockFile.mockImplementation(() => ({
      size: 2 * 1024 * 1024, // 2 MB
      arrayBuffer: async () => new ArrayBuffer(8),
    }));

    mockSingle.mockImplementation(async () => ({
      data: null,
      error: new Error('Error al insertar en tabla trabajos'),
    }));

    const resultado = await publicarTrabajo(trabajoValido, ['file:///porton.png']);

    expect(resultado.data).toBeNull();
    expect(resultado.error?.message).toBe('Error al insertar en tabla trabajos');
    expect(mockUpload).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });
});