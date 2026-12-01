import { supabase } from './supabase';

// Tipos de usuario permitidos en la aplicación
export type TipoUsuario = 'cliente' | 'taller' | 'independiente';

// Revisa que el correo no esté vacío y tenga un formato básico válido (ej: algo@dominio.cl)
export const validarCorreo = (correo: string): { valido: boolean; mensaje?: string } => {
  // Quitamos espacios a los lados y pasamos a minúsculas para evitar errores tontos al escribir
  const limpio = correo.trim().toLowerCase();

  // Si quedó vacío después de limpiar, avisamos que falta el correo
  if (!limpio) {
    return { valido: false, mensaje: 'Ingresa un correo electrónico.' };
  }

  // Revisamos que tenga texto antes del @, un dominio y una extensión de al menos 2 letras
  const regexCorreo = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  if (!regexCorreo.test(limpio)) {
    return { valido: false, mensaje: 'Ingresa un correo electrónico válido.' };
  }

  // Si pasó las revisiones, el correo es válido
  return { valido: true };
};

// Revisa que la contraseña cumpla con un largo mínimo antes de enviarla a Supabase
export const validarPassword = (password: string): { valido: boolean; mensaje?: string } => {
  // Evitamos que se envíe una contraseña vacía
  if (!password) {
    return { valido: false, mensaje: 'Ingresa una contraseña.' };
  }

  // Pedimos al menos 6 caracteres (puedes subirlo a 8 si prefieres exigir un poco más)
  if (password.length < 6) {
    return { valido: false, mensaje: 'La contraseña debe tener al menos 6 caracteres.' };
  }

  // Si cumple el largo mínimo, es válida
  return { valido: true };
};

// Registra un usuario nuevo en Supabase Auth y guarda sus datos adicionales en metadata
export const signUp = async (
  email: string,
  password: string,
  nombre: string,
  telefono: string,
  ciudad: string,
  tipoUsuario: TipoUsuario
) => {
  // Validamos el correo antes de llamar a Supabase para no mandar datos mal formados
  const validacionCorreo = validarCorreo(email);
  if (!validacionCorreo.valido) {
    return {
      data: null,
      error: { message: validacionCorreo.mensaje || 'Correo electrónico inválido.' },
    };
  }

  // Validamos también la contraseña antes de intentar crear la cuenta
  const validacionPassword = validarPassword(password);
  if (!validacionPassword.valido) {
    return {
      data: null,
      error: { message: validacionPassword.mensaje || 'Contraseña inválida.' },
    };
  }

  // Usamos el correo ya limpio (sin espacios extras y en minúsculas)
  const emailLimpio = email.trim().toLowerCase();

  // Creamos la cuenta en Supabase con los datos del perfil en options.data
  const { data, error } = await supabase.auth.signUp({
    email: emailLimpio,
    password,
    options: {
      data: {
        name: nombre,
        phone: telefono,
        address: ciudad,
        tipo_usuario: tipoUsuario,
      },
    },
  });

  return { data, error };
};

// Inicia sesión con correo y contraseña
export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  return { data, error };
};

// Cierra la sesión actual del usuario
export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

// Envía un correo para restablecer la contraseña
export const resetPassword = async (email: string) => {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  return { data, error };
};