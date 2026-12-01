
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../../hooks/useAuth';
import { obtenerRolUsuario } from '../../services/profiles';
import { supabase } from '../../services/supabase';
import {
  obtenerMisTrabajos,
  obtenerTrabajosAsignados,
  obtenerTrabajosDisponibles,
  TrabajoAsignado,
} from '../../services/trabajos';
import { trabajosStyles } from '../../styles/trabajosStyles';

type TrabajoDisponible = {
  id: number;
  titulo: string;
  categoria: string | null;
  ubicacion: string | null;
  descripcion: string | null;
  estado: string;
};

export default function TrabajosScreen() {
  const router = useRouter();
  const { user, loading: cargandoSesion } = useAuth();

  const [trabajos, setTrabajos] = useState<TrabajoDisponible[]>([]);
  const [trabajosAsignados, setTrabajosAsignados] = useState<TrabajoAsignado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [rol, setRol] = useState<'cliente' | 'taller' | 'independiente' | null>(null);
  const [error, setError] = useState('');
  const [tabActiva, setTabActiva] = useState<'disponibles' | 'asignados'>('disponibles');
  const [actualizando, setActualizando] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      const cargarTrabajos = async () => {
        setCargando(true);
        setError('');
        setTrabajos([]);
        setTrabajosAsignados([]);
        setRol(null);

        if (cargandoSesion) return;

        if (!user) {
          if (activo) {
            setError('Debes iniciar sesión para ver los trabajos.');
            setCargando(false);
          }
          return;
        }

        const { rol: rolUsuario, error: errorRol } =
          await obtenerRolUsuario(user.id);

        if (!activo) return;

        if (errorRol || !rolUsuario) {
          setError('No se pudo obtener el rol del usuario.');
          setCargando(false);
          return;
        }

        setRol(rolUsuario);

        if (rolUsuario === 'independiente') {
          setCargando(false);
          return;
        }

        if (rolUsuario === 'cliente') {
          const { data, error } = await obtenerMisTrabajos(user.id);
          if (!activo) return;
          if (error) setError(error.message);
          else setTrabajos(data ?? []);
        }

        if (rolUsuario === 'taller') {
          const [disponibles, asignados] = await Promise.all([
            obtenerTrabajosDisponibles(),
            obtenerTrabajosAsignados(user.id),
          ]);

          if (!activo) return;

          if (disponibles.error) {
            setError(disponibles.error.message);
          } else if (asignados.error) {
            setError(asignados.error.message);
          } else {
            setTrabajos(disponibles.data ?? []);
            setTrabajosAsignados(asignados.data ?? []);
          }
        }

        setCargando(false);
      };

      cargarTrabajos();

      return () => { activo = false; };
    }, [user, cargandoSesion])
  );

  const toggleCompletado = async (trabajo: TrabajoAsignado) => {
    if (actualizando === trabajo.id) return;
    setActualizando(trabajo.id);

    const nuevoValor = !trabajo.completado;

    // Actualizar optimístamente en pantalla
    setTrabajosAsignados((prev) =>
      prev.map((t) => t.id === trabajo.id ? { ...t, completado: nuevoValor } : t)
    );

    // Guardar en Supabase
    const { error } = await supabase
      .from('ofertas')
      .update({ completado: nuevoValor })
      .eq('id', trabajo.oferta_id);

    if (error) {
      // Revertir si falla
      setTrabajosAsignados((prev) =>
        prev.map((t) => t.id === trabajo.id ? { ...t, completado: !nuevoValor } : t)
      );
    }

    setActualizando(null);
  };

  const renderizarTrabajo = (trabajo: TrabajoDisponible) => (
    <TouchableOpacity
      key={trabajo.id}
      style={trabajosStyles.tarjeta}
      onPress={() => router.push(`/detalle-trabajo/${trabajo.id}` as any)}
    >
      <Text style={trabajosStyles.tarjetaTitulo}>{trabajo.titulo}</Text>
      <Text style={trabajosStyles.tarjetaInfo}>📍 {trabajo.ubicacion}</Text>
      <Text style={trabajosStyles.tarjetaInfo}>🔧 {trabajo.categoria}</Text>
      <Text style={trabajosStyles.tarjetaDescripcion}>{trabajo.descripcion}</Text>
      {trabajo.estado === 'Asignado' && (
        <Text style={trabajosStyles.estadoAsignado}>✓ Trabajo asignado</Text>
      )}
      <Text style={trabajosStyles.verDetalle}>Ver detalles →</Text>
    </TouchableOpacity>
  );

  const renderizarTrabajoAsignado = (trabajo: TrabajoAsignado) => {
    const hecho = trabajo.completado;
    const cargandoEste = actualizando === trabajo.id;

    return (
      <View
        key={trabajo.id}
        style={{
          ...trabajosStyles.tarjeta,
          opacity: hecho ? 0.6 : 1,
          borderLeftWidth: 4,
          borderLeftColor: hecho ? '#25D366' : '#FF6B00',
        }}
      >
        {/* Fila: título + checkbox */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <Text
            style={[
              trabajosStyles.tarjetaTitulo,
              { flex: 1, textDecorationLine: hecho ? 'line-through' : 'none', color: hecho ? '#71717a' : '#FFFFFF' },
            ]}
          >
            {trabajo.titulo}
          </Text>

          <TouchableOpacity
            onPress={() => toggleCompletado(trabajo)}
            disabled={cargandoEste}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              borderWidth: 2,
              borderColor: hecho ? '#25D366' : '#3f3f46',
              backgroundColor: hecho ? '#1a3a1a' : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 2,
            }}
          >
            {cargandoEste ? (
              <ActivityIndicator size="small" color="#FF6B00" />
            ) : hecho ? (
              <Text style={{ color: '#25D366', fontSize: 16, fontWeight: 'bold' }}>✓</Text>
            ) : null}
          </TouchableOpacity>
        </View>

        <Text style={trabajosStyles.tarjetaInfo}>📍 {trabajo.ubicacion}</Text>
        <Text style={trabajosStyles.tarjetaInfo}>🔧 {trabajo.categoria}</Text>
        <Text style={[
          trabajosStyles.tarjetaDescripcion,
          hecho && { textDecorationLine: 'line-through', color: '#71717a' },
        ]}>
          {trabajo.descripcion}
        </Text>

        <TouchableOpacity onPress={() => router.push(`/detalle-trabajo/${trabajo.id}` as any)}>
          <Text style={trabajosStyles.verDetalle}>Ver detalles →</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <ScrollView
      style={trabajosStyles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <Text style={trabajosStyles.titulo}>
        {rol === 'cliente' ? 'Mis trabajos' : 'Trabajos'}
      </Text>

      <Text style={trabajosStyles.descripcion}>
        {rol === 'cliente'
          ? 'Consulta los trabajos que has publicado.'
          : rol === 'taller'
            ? 'Explora trabajos disponibles y revisa tus asignaciones.'
            : 'Esta sección estará disponible próximamente.'}
      </Text>

      {rol === 'taller' && (
        <View style={trabajosStyles.contenedorTabs}>
          <TouchableOpacity
            style={[trabajosStyles.tab, tabActiva === 'disponibles' && trabajosStyles.tabActiva]}
            onPress={() => setTabActiva('disponibles')}
          >
            <Text style={[trabajosStyles.tabTexto, tabActiva === 'disponibles' && trabajosStyles.tabTextoActivo]}>
              Disponibles
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[trabajosStyles.tab, tabActiva === 'asignados' && trabajosStyles.tabActiva]}
            onPress={() => setTabActiva('asignados')}
          >
            <Text style={[trabajosStyles.tabTexto, tabActiva === 'asignados' && trabajosStyles.tabTextoActivo]}>
              Asignados ({trabajosAsignados.length})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {cargando && (
        <ActivityIndicator size="large" color="#FF6B00" style={{ marginTop: 30 }} />
      )}

      {!!error && (
        <Text style={trabajosStyles.descripcion}>Error al cargar trabajos: {error}</Text>
      )}

      {!cargando && !error && rol === 'cliente' && (
        <>
          {trabajos.length === 0 ? (
            <Text style={trabajosStyles.descripcion}>Aún no has publicado trabajos.</Text>
          ) : (
            trabajos.map(renderizarTrabajo)
          )}
        </>
      )}

      {!cargando && !error && rol === 'taller' && (
        <>
          {tabActiva === 'disponibles' ? (
            trabajos.length === 0 ? (
              <Text style={trabajosStyles.descripcion}>No hay trabajos disponibles por ahora.</Text>
            ) : (
              trabajos.map(renderizarTrabajo)
            )
          ) : (
            trabajosAsignados.length === 0 ? (
              <Text style={trabajosStyles.descripcion}>Todavía no tienes trabajos asignados.</Text>
            ) : (
              trabajosAsignados.map(renderizarTrabajoAsignado)
            )
          )}
        </>
      )}
    </ScrollView>
  );
}
