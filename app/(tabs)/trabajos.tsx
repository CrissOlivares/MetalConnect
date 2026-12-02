
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { mostrarAlerta } from '../../utils/alerta';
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
  const [tabActiva, setTabActiva] = useState<'disponibles' | 'cotizaciones' | 'asignados'>('disponibles');
  const [cotizaciones, setCotizaciones] = useState<any[]>([]);
  const [actualizando, setActualizando] = useState<number | null>(null);

  // modal editar cotización
  const [cotizacionEditando, setCotizacionEditando] = useState<any | null>(null);
  const [editPrecio, setEditPrecio] = useState('');
  const [editMensaje, setEditMensaje] = useState('');
  const [editPrecioConvenir, setEditPrecioConvenir] = useState(false);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      const cargarTrabajos = async () => {
        setCargando(true);
        setError('');
        setTrabajos([]);
        setTrabajosAsignados([]);
        setCotizaciones([]);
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
          // independiente: cargar disponibles + cotizaciones enviadas
          const disponibles = await obtenerTrabajosDisponibles();
          if (!activo) return;
          if (disponibles.error) {
            setError(disponibles.error.message);
          } else {
            setTrabajos(disponibles.data ?? []);
          }

          const { data: ofertasInd } = await supabase
            .from('ofertas')
            .select('id, precio, mensaje, created_at, trabajo_id')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          // independientes no usan tabla talleres, buscar por user_id directo en ofertas
          // si no funciona, buscar por taller asociado
          const { data: tallerInd } = await supabase
            .from('talleres')
            .select('id')
            .eq('user_id', user.id)
            .maybeSingle();

          let ofertasFinales: any[] = [];

          if (tallerInd) {
            const { data: ofs } = await supabase
              .from('ofertas')
              .select('id, precio, mensaje, created_at, trabajo_id')
              .eq('taller_id', tallerInd.id)
              .order('created_at', { ascending: false });
            ofertasFinales = ofs ?? [];
          }

          if (ofertasFinales.length > 0) {
            const ids = ofertasFinales.map((o: any) => o.trabajo_id);
            const { data: trabajosInfo } = await supabase
              .from('trabajos')
              .select('id, titulo, ubicacion, categoria, estado')
              .in('id', ids);
            const conTrabajo = ofertasFinales.map((o: any) => ({
              ...o,
              trabajos: trabajosInfo?.find((t: any) => t.id === o.trabajo_id) ?? null,
            }));
            if (activo) setCotizaciones(conTrabajo);
          }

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
            // filtrar disponibles: quitar los que ya tienen cotización enviada
            const idsConCotizacion = new Set<number>();

            const { data: taller } = await supabase
              .from('talleres')
              .select('id')
              .eq('user_id', user.id)
              .maybeSingle();

            if (taller) {
              const { data: misOfertas } = await supabase
                .from('ofertas')
                .select('trabajo_id')
                .eq('taller_id', taller.id);
              (misOfertas ?? []).forEach((o: any) => idsConCotizacion.add(o.trabajo_id));
            }

            setTrabajos((disponibles.data ?? []).filter((t: any) => !idsConCotizacion.has(t.id)));
            setTrabajosAsignados(asignados.data ?? []);

            if (taller) {
              const { data: ofertas } = await supabase
                .from('ofertas')
                .select('id, precio, mensaje, created_at, trabajo_id')
                .eq('taller_id', taller.id)
                .order('created_at', { ascending: false });

              if (ofertas && ofertas.length > 0) {
                const trabajoIds = ofertas.map((o: any) => o.trabajo_id);
                const { data: trabajosInfo } = await supabase
                  .from('trabajos')
                  .select('id, titulo, ubicacion, categoria, estado')
                  .in('id', trabajoIds);

                const cotizacionesConTrabajo = ofertas.map((o: any) => ({
                  ...o,
                  trabajos: trabajosInfo?.find((t: any) => t.id === o.trabajo_id) ?? null,
                }));

                if (activo) setCotizaciones(cotizacionesConTrabajo);
              } else {
                if (activo) setCotizaciones([]);
              }
            }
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

  const abrirEdicion = (cot: any) => {
    setCotizacionEditando(cot);
    const esConvenir = Number(cot.precio) === 0;
    setEditPrecioConvenir(esConvenir);
    setEditPrecio(esConvenir ? '' : String(cot.precio));
    setEditMensaje(cot.mensaje ?? '');
  };

  const guardarEdicion = async () => {
    if (!cotizacionEditando) return;
    const precio = editPrecioConvenir ? 0 : Number(editPrecio.trim());
    if (!editPrecioConvenir && (!Number.isSafeInteger(precio) || precio <= 0)) {
      mostrarAlerta('Precio inválido', 'Ingresa un precio válido.');
      return;
    }
    if (!editMensaje.trim()) {
      mostrarAlerta('Mensaje vacío', 'Escribe un mensaje para el cliente.');
      return;
    }
    setGuardandoEdicion(true);
    const { error } = await supabase
      .from('ofertas')
      .update({ precio, mensaje: editMensaje.trim() })
      .eq('id', cotizacionEditando.id);
    setGuardandoEdicion(false);
    if (error) {
      mostrarAlerta('Error', error.message);
      return;
    }
    setCotizaciones((prev) =>
      prev.map((c) => c.id === cotizacionEditando.id ? { ...c, precio, mensaje: editMensaje.trim() } : c)
    );
    setCotizacionEditando(null);
  };

  const retirarCotizacion = (cotId: number) => {
    mostrarAlerta(
      'Retirar cotización',
      '¿Seguro que deseas retirar esta cotización? El trabajo volverá a aparecer como disponible.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, retirar',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('ofertas')
              .delete()
              .eq('id', cotId);
            if (error) {
              mostrarAlerta('Error', error.message);
            } else {
              // Si la oferta estaba aceptada, devolver el trabajo a Abierto
              const cot = cotizaciones.find((c) => c.id === cotId);
              if (cot?.trabajo_id) {
                await supabase
                  .from('trabajos')
                  .update({ estado: 'Abierto', oferta_aceptada_id: null })
                  .eq('id', cot.trabajo_id)
                  .eq('oferta_aceptada_id', cotId);
              }
              setCotizaciones((prev) => prev.filter((c) => c.id !== cotId));
            }
          },
        },
      ]
    );
  };

  const renderizarTrabajo = (trabajo: TrabajoDisponible) => (
    <TouchableOpacity
      key={trabajo.id}
      style={trabajosStyles.tarjeta}
      onPress={() => router.push(`/detalle-trabajo/${trabajo.id}` as any)}
    >
      <Text style={trabajosStyles.tarjetaTitulo}>{trabajo.titulo}</Text>
      <Text style={trabajosStyles.tarjetaInfo}>📍 {trabajo.ubicacion}</Text>
      <Text style={trabajosStyles.tarjetaInfo}>Categoría: {trabajo.categoria}</Text>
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
        <Text style={trabajosStyles.tarjetaInfo}>Categoría: {trabajo.categoria}</Text>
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
    <>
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
            : rol === 'independiente'
              ? 'Explora trabajos disponibles y revisa tus cotizaciones.'
              : ''}
      </Text>

      {(rol === 'taller' || rol === 'independiente') && (
        <View style={trabajosStyles.contenedorTabs}>
          <TouchableOpacity
            style={[trabajosStyles.tab, tabActiva === 'disponibles' && trabajosStyles.tabActiva]}
            onPress={() => setTabActiva('disponibles')}
          >
            <Text style={[trabajosStyles.tabTexto, tabActiva === 'disponibles' && trabajosStyles.tabTextoActivo]}>
              Disponibles ({trabajos.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[trabajosStyles.tab, tabActiva === 'cotizaciones' && trabajosStyles.tabActiva]}
            onPress={() => setTabActiva('cotizaciones')}
          >
            <Text style={[trabajosStyles.tabTexto, tabActiva === 'cotizaciones' && trabajosStyles.tabTextoActivo]}>
              Enviadas ({cotizaciones.length})
            </Text>
          </TouchableOpacity>

          {rol === 'taller' && (
            <TouchableOpacity
              style={[trabajosStyles.tab, tabActiva === 'asignados' && trabajosStyles.tabActiva]}
              onPress={() => setTabActiva('asignados')}
            >
              <Text style={[trabajosStyles.tabTexto, tabActiva === 'asignados' && trabajosStyles.tabTextoActivo]}>
                Asignados ({trabajosAsignados.length})
              </Text>
            </TouchableOpacity>
          )}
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

      {!cargando && !error && (rol === 'taller' || rol === 'independiente') && (
        <>
          {tabActiva === 'disponibles' && (
            trabajos.length === 0 ? (
              <Text style={trabajosStyles.descripcion}>No hay trabajos disponibles por ahora.</Text>
            ) : (
              trabajos.map(renderizarTrabajo)
            )
          )}

          {tabActiva === 'cotizaciones' && (
            cotizaciones.length === 0 ? (
              <Text style={trabajosStyles.descripcion}>Aún no has enviado cotizaciones.</Text>
            ) : (
              cotizaciones.map((cot: any) => {
                const trabajo = cot.trabajos as any;
                const precioTexto = Number(cot.precio) === 0
                  ? 'Precio a convenir'
                  : `$${Number(cot.precio).toLocaleString('es-CL')} CLP`;
                const fecha = new Date(cot.created_at).toLocaleDateString('es-CL', {
                  day: 'numeric', month: 'short', year: 'numeric',
                });
                return (
                  <TouchableOpacity
                    key={cot.id}
                    style={trabajosStyles.tarjeta}
                    onPress={() => router.push(`/detalle-trabajo/${cot.trabajo_id}` as any)}
                  >
                    <Text style={trabajosStyles.tarjetaTitulo}>{trabajo?.titulo ?? 'Trabajo'}</Text>
                    {trabajo?.ubicacion && (
                      <Text style={trabajosStyles.tarjetaInfo}>📍 {trabajo.ubicacion}</Text>
                    )}
                    {trabajo?.categoria && (
                      <Text style={trabajosStyles.tarjetaInfo}>Categoría: {trabajo.categoria}</Text>
                    )}
                    <Text style={[trabajosStyles.tarjetaInfo, { color: '#FF6B00', fontWeight: 'bold' }]}>
                      💰 {precioTexto}
                    </Text>
                    {cot.mensaje ? (
                      <Text style={trabajosStyles.tarjetaDescripcion} numberOfLines={2}>
                        {cot.mensaje}
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                      <Text style={{ color: '#71717a', fontSize: 12 }}>Fecha: {fecha}</Text>
                      <Text style={{
                        color: trabajo?.estado === 'Asignado' ? '#25D366' : trabajo?.estado === 'Cancelado' ? '#FF4444' : '#A1A1AA',
                        fontSize: 12,
                        fontWeight: 'bold',
                      }}>
                        {trabajo?.estado ?? ''}
                      </Text>
                    </View>
                    {trabajo?.estado === 'Abierto' && (
                      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                        <TouchableOpacity
                          onPress={(e) => { e.stopPropagation?.(); abrirEdicion(cot); }}
                          style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: '#FF6B00' }}
                        >
                          <Text style={{ color: '#FF6B00', fontSize: 13 }}>✏️ Editar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={(e) => { e.stopPropagation?.(); retirarCotizacion(cot.id); }}
                          style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: '#FF4444' }}
                        >
                          <Text style={{ color: '#FF4444', fontSize: 13 }}>Retirar</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
            )
          )}

          {tabActiva === 'asignados' && rol === 'taller' && (
            trabajosAsignados.length === 0 ? (
              <Text style={trabajosStyles.descripcion}>Todavía no tienes trabajos asignados.</Text>
            ) : (
              trabajosAsignados.map(renderizarTrabajoAsignado)
            )
          )}
        </>
      )}
    </ScrollView>
    {/* Modal editar cotización */}
      <Modal visible={!!cotizacionEditando} transparent animationType="slide" onRequestClose={() => setCotizacionEditando(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#1c1c1e', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20 }}>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 16 }}>
              Editar cotización
            </Text>

            {/* Precio a convenir checkbox */}
            <TouchableOpacity
              onPress={() => setEditPrecioConvenir(!editPrecioConvenir)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}
            >
              <View style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: editPrecioConvenir ? '#FF6B00' : '#52525b', backgroundColor: editPrecioConvenir ? '#FF6B00' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {editPrecioConvenir && <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold' }}>✓</Text>}
              </View>
              <Text style={{ color: '#A1A1AA', fontSize: 14 }}>Precio a convenir</Text>
            </TouchableOpacity>

            {!editPrecioConvenir && (
              <TextInput
                style={{ backgroundColor: '#27272a', color: '#fff', borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 15 }}
                placeholder="Precio en CLP"
                placeholderTextColor="#71717a"
                keyboardType="numeric"
                value={editPrecio}
                onChangeText={setEditPrecio}
              />
            )}

            <TextInput
              style={{ backgroundColor: '#27272a', color: '#fff', borderRadius: 8, padding: 12, marginBottom: 20, fontSize: 15, minHeight: 100, textAlignVertical: 'top' }}
              placeholder="Mensaje para el cliente"
              placeholderTextColor="#71717a"
              multiline
              value={editMensaje}
              onChangeText={setEditMensaje}
            />

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
                onPress={() => setCotizacionEditando(null)}
                style={{ flex: 1, padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#52525b', alignItems: 'center' }}
              >
                <Text style={{ color: '#A1A1AA' }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={guardarEdicion}
                disabled={guardandoEdicion}
                style={{ flex: 1, padding: 14, borderRadius: 8, backgroundColor: '#FF6B00', alignItems: 'center' }}
              >
                {guardandoEdicion
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={{ color: '#fff', fontWeight: 'bold' }}>Guardar</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
