


import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { supabase } from '../services/supabase';

import {
    resetPassword,
    signIn,
    signOut,
    signUp,
} from '../services/auth';

// Simulación de Supabase
jest.mock('../services/supabase', () => ({
  supabase: {
    auth: {
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      resetPasswordForEmail: jest.fn(),
    },
  },
}));

// Mocks individuales
const mockSignUp = supabase.auth.signUp as jest.Mock;
const mockSignIn = supabase.auth.signInWithPassword as jest.Mock;
const mockSignOut = supabase.auth.signOut as jest.Mock;
const mockResetPassword = supabase.auth.resetPasswordForEmail as jest.Mock;

describe('Pruebas unitarias - Autenticación MetalConnect', () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==================================
  // REGISTRO
  // ==================================

  test('Debe registrar un usuario correctamente', async () => {
    const mockData = {
      user: { id: '123' },
      session: null,
    };

    mockSignUp.mockImplementation(async () => ({
      data: mockData as any,
      error: null,
    }));

    const resultado = await signUp(
      'usuario@gmail.com',
      '12345678',
      'Usuario Prueba',
      '912345678',
      'Viña del Mar',
      'cliente'
    );

    expect(resultado.data).toEqual(mockData);
    expect(resultado.error).toBeNull();
    expect(mockSignUp).toHaveBeenCalledTimes(1);

    expect(mockSignUp).toHaveBeenCalledWith({
      email: 'usuario@gmail.com',
      password: '12345678',
      options: {
        data: {
          name: 'Usuario Prueba',
          phone: '912345678',
          address: 'Viña del Mar',
          tipo_usuario: 'cliente',
        },
      },
    });
  });

  test('Debe devolver un error cuando el registro falla', async () => {
    const mockError = {
      message: 'User already registered',
    };

    mockSignUp.mockImplementation(async () => ({
      data: { user: null, session: null } as any,
      error: mockError as any,
    }));

    const resultado = await signUp(
      'usuario@gmail.com',
      '12345678',
      'Usuario Prueba',
      '912345678',
      'Viña del Mar',
      'cliente'
    );

    expect(resultado.error).toEqual(mockError);
    expect(resultado.data.user).toBeNull();
  });

  // ==================================
  // INICIO DE SESIÓN
  // ==================================

  test('Debe iniciar sesión correctamente', async () => {
    const mockData = {
      user: { id: '123' },
      session: { access_token: 'token123' },
    };

    mockSignIn.mockImplementation(async () => ({
      data: mockData as any,
      error: null,
    }));

    const resultado = await signIn(
      'usuario@gmail.com',
      '12345678'
    );

    expect(resultado.data).toEqual(mockData);
    expect(resultado.error).toBeNull();
    expect(mockSignIn).toHaveBeenCalledTimes(1);
  });

  test('Debe devolver un error con credenciales incorrectas', async () => {
    const mockError = {
      message: 'Invalid login credentials',
    };

    mockSignIn.mockImplementation(async () => ({
      data: { user: null, session: null } as any,
      error: mockError as any,
    }));

    const resultado = await signIn(
      'usuario@gmail.com',
      'contraseñaIncorrecta'
    );

    expect(resultado.error).toEqual(mockError);
    expect(resultado.data.user).toBeNull();
  });

  // ==================================
  // CIERRE DE SESIÓN
  // ==================================

  test('Debe cerrar sesión correctamente', async () => {
    mockSignOut.mockImplementation(async () => ({
      error: null,
    }));

    const resultado = await signOut();

    expect(resultado.error).toBeNull();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  test('Debe devolver un error cuando falla el cierre de sesión', async () => {
    const mockError = {
      message: 'Logout failed',
    };

    mockSignOut.mockImplementation(async () => ({
      error: mockError as any,
    }));

    const resultado = await signOut();

    expect(resultado.error).toEqual(mockError);
  });

  // ==================================
  // RECUPERACIÓN DE CONTRASEÑA
  // ==================================

  test('Debe solicitar la recuperación correctamente', async () => {
    const mockData = {};

    mockResetPassword.mockImplementation(async () => ({
      data: mockData as any,
      error: null,
    }));

    const resultado = await resetPassword('usuario@gmail.com');

    expect(resultado.data).toEqual(mockData);
    expect(resultado.error).toBeNull();

    expect(mockResetPassword).toHaveBeenCalledWith(
      'usuario@gmail.com'
    );
  });

  test('Debe devolver un error cuando falla la recuperación', async () => {
    const mockError = {
      message: 'Invalid email',
    };

    mockResetPassword.mockImplementation(async () => ({
      data: null as any,
      error: mockError as any,
    }));

    const resultado = await resetPassword('correoIncorrecto');

    expect(resultado.error).toEqual(mockError);
    expect(resultado.data).toBeNull();
  });

});
