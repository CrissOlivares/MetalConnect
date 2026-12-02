import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  aceptarOferta,
  enviarOferta,
  obtenerOfertasTrabajo,
  OfertaRecibida,
} from '../../services/ofertas';
import { obtenerPresupuestoIA } from '../../services/presupuestosIA';
import { supabase } from '../../services/supabase';
import { eliminarTrabajo, obtenerDetalleTrabajo, obtenerFotosTrabajo, Trabajo } from '../../services/trabajos';
import { trabajosStyles as styles } from '../../styles/trabajosStyles';
import { mostrarAlerta } from '../../utils/alerta';


const formatearCampo = (campo: string) => {
  return campo
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (letra) => letra.toUpperCase());
};

const formatearValor = (valor: unknown): string => {
  if (valor === null || valor === undefined || valor === '') {
    return 'No especificado';
  }

  if (typeof valor === 'boolean') {
    return valor ? 'Sí' : 'No';
  }

  if (Array.isArray(valor)) {
    return valor.map(formatearValor).join(', ');
  }

  if (typeof valor === 'object') {
    return JSON.stringify(valor);
  }

  return String(valor);
};


export default function DetalleTrabajoScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [trabajo, setTrabajo] = useState<Trabajo | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [presupuestoIA, setPresupeustoIA] = useState<any>(null);
  const [esPropietario, setEsPropietario] = useState(false);
  const [nombreCliente, setNombreCliente] = useState<string | null>(null);
  const [tallerId, setTallerId] = useState<number | null>(null);
  const [precioOferta, setPrecioOferta] = useState('');
  const [fotosTrabajo, setFotosTrabajo] = useState<string[]>([]);
  const [mensajeOferta, setMensajeOferta] = useState('');
  const [precioConvenir, setPrecioConvenir] = useState(false);
  const [enviandoOferta, setEnviandoOferta] = useState(false);
  const [aceptandoOferta, setAceptandoOferta] = useState(false);
  const [ofertasRecibidas, setOfertasRecibidas] =
    useState<OfertaRecibida[]>([]);

  const [cargandoOfertas, setCargandoOfertas] = useState(false);
  const [errorOfertas, setErrorOfertas] = useState('');
  const [eliminandoTrabajo, setEliminandoTrabajo] = useState(false);
  const [cancelandoTrabajo, setCancelandoTrabajo] = useState(false);
  const [esTaller, setEsTaller] = useState(false);
  const [cargandoPresupuesto, setCargandoPresupuesto] = useState(true);

  // Modal de confirmación para aceptar oferta
  const [modalVisible, setModalVisible] = useState(false);
  const [ofertaIdPendiente, setOfertaIdPendiente] = useState<number | null>(null);

  useEffect(() => {
    const cargarTrabajo = async () => {
      if (!id || !Number.isSafeInteger(Number(id))) {
        setError('El ID del trabajo no es válido.');
        setCargando(false);
        return;
      }

      const { data, error } = await obtenerDetalleTrabajo(Number(id));

      if (error) {
        setError(error.message);
      } else if (!data) {
        setError('No se encontró el trabajo.');
      } else {
        setTrabajo(data);

        const fotos = await obtenerFotosTrabajo(data.fotos ?? []);
        setFotosTrabajo(fotos);
      

        // se comprueba si el trabajo pertenece al usuario
        const { data: authData } = await supabase.auth.getUser();

        const propietario =
          !!authData.user &&
          authData.user.id === (data as Trabajo & {user_id : string })?.user_id;

        setEsPropietario(propietario);

        // traer nombre del cliente que publicó el trabajo
        console.log('data completa:', JSON.stringify(data));
        const userId = (data as any)?.user_id;
        if (userId) {
          const { data: perfil } = await supabase
            .from('profiles')
            .select('name')
            .eq('user_id', userId)
            .maybeSingle();
          setNombreCliente(perfil?.name ?? null);
        }

      if (authData.user && !propietario) {
        const { data: taller, error: errorTaller } = await supabase
          .from('talleres')
          .select('id')
          .eq('user_id', authData.user.id)
          .maybeSingle();

        if (errorTaller) {
          console.warn(
            'No se pudo consultar el taller:',
            errorTaller.message
          );
        } else {
          setTallerId(taller?.id ?? null);
          if (taller?.id) setEsTaller(true);

          // si ya envió oferta, pre-cargar los campos
          if (taller?.id) {
            const { data: ofertaPrevia } = await supabase
              .from('ofertas')
              .select('precio, mensaje')
              .eq('taller_id', taller.id)
              .eq('trabajo_id', Number(id))
              .maybeSingle();

            if (ofertaPrevia) {
              const esConvenir = Number(ofertaPrevia.precio) === 0;
              setPrecioConvenir(esConvenir);
              setPrecioOferta(esConvenir ? '' : String(ofertaPrevia.precio));
              setMensajeOferta(ofertaPrevia.mensaje ?? '');
            }
          }
        }
      }

      if (propietario) {
        setCargandoOfertas(true);
        setErrorOfertas('');

        try {
          const ofertas = await obtenerOfertasTrabajo(Number(id));
          setOfertasRecibidas(ofertas);
        } catch (error) {
          setErrorOfertas(
            error instanceof Error
              ? error.message
              : 'No se pudieron cargar las ofertas.'
          );
        } finally {
          setCargandoOfertas(false);
        }
      }


        // solo si es el propietario se calcula el presupuesto

        if (propietario) {
          const { data: presupuesto, error: errorPresupuesto } =
            await obtenerPresupuestoIA(Number(id));

          if (errorPresupuesto) {
            console.warn(
              'No se pudo consultar el presupuesto IA:',
              errorPresupuesto.message
            );
          } else {
            setPresupeustoIA(presupuesto);
          }
        }
      }

      setCargandoPresupuesto(false);
      setCargando(false);
    };

    cargarTrabajo();

    // Suscripción en tiempo real: si el trabajo cambia de estado, actualizar UI
    const canal = supabase
      .channel(`trabajo-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'trabajos', filter: `id=eq.${id}` },
        (payload) => {
          const nuevo = payload.new as any;
          if (nuevo.estado === 'Cancelado') {
            setTrabajo((prev) => prev ? { ...prev, estado: 'Cancelado' } : prev);
            mostrarAlerta('Trabajo cancelado', 'El taller ha cancelado este trabajo.');
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(canal); };
  }, [id]);


const abrirWhatsApp = (numero: string) => {
  const limpio = numero.replace(/\D/g, '');
  const url = `whatsapp://send?phone=${limpio}`;
  Linking.openURL(url).catch(() => {
    mostrarAlerta('Error', 'No se pudo abrir WhatsApp. Asegúrate de tenerlo instalado.');
  });
};

const manejarEnviarOferta = async () => {
  if (enviandoOferta) return;

  if (tallerId === null || !trabajo || esPropietario) {
    mostrarAlerta('Error', 'No tienes permiso para enviar esta oferta.');
      return;
    }

  const precio = precioConvenir ? 0 : Number(precioOferta.trim());

  if (!precioConvenir && (!Number.isSafeInteger(precio) || precio <= 0)) {
    mostrarAlerta('Precio inválido', 'Ingresa un precio válido en pesos chilenos.');
      return;
    }

  if (!mensajeOferta.trim()) {
    mostrarAlerta('Mensaje requerido', 'Escribe un mensaje para el cliente.');
      return;
    }

  try {
    setEnviandoOferta(true);

  await enviarOferta({
    trabajoId: Number(id),
    tallerId,
    precio,
    mensaje: mensajeOferta,
    });

  mostrarAlerta('Oferta enviada', 'Tu cotización fue enviada correctamente.');

    setPrecioOferta('');
    setMensajeOferta('');
    setPrecioConvenir(false);
  } catch (error) {
    const mensaje =
      error instanceof Error
        ? error.message
        : 'No se pudo enviar la oferta.';

    mostrarAlerta('Error al enviar oferta', mensaje);
  } finally {
    setEnviandoOferta(false);
    }
  };

// Abre el modal de confirmación guardando qué oferta se quiere aceptar
const manejarAceptarOferta = (ofertaId: number) => {
  if (aceptandoOferta || !trabajo || !esPropietario) return;
  setOfertaIdPendiente(ofertaId);
  setModalVisible(true);
};

// Se llama cuando el usuario confirma en el modal
const confirmarAceptacion = async () => {
  if (ofertaIdPendiente === null) return;
  setModalVisible(false);

  try {
    setAceptandoOferta(true);
    await aceptarOferta(Number(id), ofertaIdPendiente);
    setTrabajo((anterior) =>
      anterior
        ? { ...anterior, estado: 'Asignado', oferta_aceptada_id: ofertaIdPendiente }
        : anterior
    );
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo aceptar la oferta.';
    mostrarAlerta('Error', mensaje);
  } finally {
    setAceptandoOferta(false);
    setOfertaIdPendiente(null);
  }
};


const manejarEliminarTrabajo = () => {
  if (!trabajo || !esPropietario || trabajo.estado !== 'Abierto') {
    return;
  }

  const confirmarEliminacion = async () => {
    if (eliminandoTrabajo) return;

    setEliminandoTrabajo(true);

    try {
      const { error } = await eliminarTrabajo(trabajo.id);

      if (error) {
        mostrarAlerta('Error', error.message);
        return;
      }

      router.back();
    } catch {
      mostrarAlerta('Error', 'No se pudo eliminar el trabajo.');
    } finally {
      setEliminandoTrabajo(false);
    }
  };

  mostrarAlerta(
    'Eliminar trabajo',
    '¿Estás seguro de que deseas eliminar este trabajo? Esta acción no se puede deshacer.',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => void confirmarEliminacion(),
      },
    ]
  );
};

const manejarCancelarTrabajo = () => {
  if (!trabajo || !esPropietario || trabajo.estado !== 'Asignado') {
    return;
  }

  mostrarAlerta(
    'Cancelar trabajo',
    '¿Estás seguro de que deseas cancelar este trabajo? El taller será notificado.',
    [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          if (cancelandoTrabajo) return;
          setCancelandoTrabajo(true);

          try {
            const { error } = await supabase
              .from('trabajos')
              .update({ estado: 'Cancelado' })
              .eq('id', trabajo.id);

            if (error) {
              mostrarAlerta('Error', error.message);
              return;
            }

            setTrabajo((anterior) =>
              anterior ? { ...anterior, estado: 'Cancelado' } : anterior
            );
          } catch {
            mostrarAlerta('Error', 'No se pudo cancelar el trabajo.');
          } finally {
            setCancelandoTrabajo(false);
          }
        },
      },
    ]
  );
};


const cancelarComoTaller = () => {
  if (!trabajo || trabajo.estado !== 'Asignado') return;

  mostrarAlerta(
    'Cancelar trabajo',
    '¿Estás seguro de que deseas cancelar este trabajo? El cliente será notificado.',
    [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          setCancelandoTrabajo(true);
          const { error } = await supabase
            .from('trabajos')
            .update({ estado: 'Cancelado' })
            .eq('id', trabajo.id);
          if (error) {
            mostrarAlerta('Error', error.message);
          } else {
            setTrabajo((prev) => prev ? { ...prev, estado: 'Cancelado' } : prev);
          }
          setCancelandoTrabajo(false);
        },
      },
    ]
  );
};


if (cargando) {
  return (
    <View style={{ flex: 1, backgroundColor: '#181818', justifyContent: 'center' }}>
      <ActivityIndicator color="#FF6B00" size="large" />
    </View>
  );
}

if (error || !trabajo) {
  return (
    <View style={{ flex: 1, backgroundColor: '#181818', padding: 24 }}>
      <Text style={{ color: '#FFFFFF' }}>
        {error || 'No se encontró el trabajo.'}
      </Text>
    </View>
  );
}

return (
  <>
    <Stack.Screen
      options={{
        title: 'Detalle del trabajo',
        headerStyle: {
          backgroundColor: '#181818',
        },
        headerTintColor: '#FFFFFF',
      }}
  />

  {/* Modal de confirmación para aceptar oferta */}
  <Modal
    visible={modalVisible}
    transparent
    animationType="fade"
    onRequestClose={() => setModalVisible(false)}
  >
    <View style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.7)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    }}>
      <View style={{
        backgroundColor: '#242424',
        borderRadius: 16,
        padding: 24,
        width: '100%',
        maxWidth: 400,
        borderWidth: 1,
        borderColor: '#3f3f46',
      }}>
        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>
          Aceptar oferta
        </Text>
        <Text style={{ color: '#A1A1AA', marginBottom: 24, lineHeight: 22 }}>
          ¿Estás seguro de aceptar esta oferta? El trabajo quedará asignado a este taller y no podrás recibir más ofertas.
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity
            onPress={() => { setModalVisible(false); setOfertaIdPendiente(null); }}
            style={{
              flex: 1,
              borderWidth: 1,
              borderColor: '#3f3f46',
              borderRadius: 10,
              padding: 14,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#A1A1AA', fontWeight: '600' }}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={confirmarAceptacion}
            style={{
              flex: 1,
              backgroundColor: '#FF6B00',
              borderRadius: 10,
              padding: 14,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>Aceptar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>

  <KeyboardAvoidingView
    style={{ flex: 1 }}
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 24}
  >
    <ScrollView
      style={{ flex: 1, backgroundColor: '#181818' }}
      contentContainerStyle={{ padding: 20, paddingTop: 50, paddingBottom: 380 }}
      automaticallyAdjustKeyboardInsets={true}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
    <TouchableOpacity onPress={() => router.back()}>
      <Text style={{ color: '#FF6B00', marginBottom: 20 }}>
        ← Volver
      </Text>
    </TouchableOpacity>

    <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: 'bold' }}>
      {trabajo.titulo}
    </Text>

    <Text style={{ color: '#FF6B00', marginTop: 10 }}>
      {trabajo.estado}
    </Text>

    <Text style={{ color: '#A1A1AA', marginTop: 20 }}>
      📍 {trabajo.ubicacion}
    </Text>

    <Text style={{ color: '#A1A1AA', marginTop: 10 }}>
      🔧 {trabajo.categoria}
    </Text>

    <Text style={{ color: '#A1A1AA', marginTop: 10 }}>
      👤 {nombreCliente ?? 'Cliente'}
    </Text>

    <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginTop: 30 }}>
      Descripción
    </Text>

    <Text style={{ color: '#D4D4D8', marginTop: 10 }}>
      {trabajo.descripcion}
    </Text>

    {fotosTrabajo.length > 0 && (
      <View style={styles.contenedorFotos}>
        <Text style={styles.tituloFotos}>
          Fotografías del trabajo
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listaFotos}
        >
          {fotosTrabajo.map((foto, index) => (
            <Image
              key={index}
              source={{ uri: foto }}
              style={styles.fotoTrabajo}
              resizeMode="cover"
            />
        ))}
        </ScrollView>
      </View>
    )}

    

    <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginTop: 30 }}>
      Especificaciones
    </Text>


    {Object.entries(trabajo.especificaciones ?? {}).map(
      ([campo, valor]) => (
        <View
          key={campo}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginTop: 12,
            gap: 16,
          }}
        >
          <Text
            style={{
              color: '#A1A1AA',
              flex: 1,
            }}
          >
            {formatearCampo(campo)}
          </Text>

          <Text
            style={{
              color: '#FFFFFF',
              flex: 1,
              textAlign: 'right',
            }}
          >
            {formatearValor(valor)}
          </Text>
        </View>
      )
    )}


    <Text style={{ color: '#A1A1AA', marginTop: 30 }}>
      Publicado el {new Date(trabajo.created_at).toLocaleDateString('es-CL')}
    </Text>

  {esPropietario && presupuestoIA && (
    <View style={styles.tarjetaPresupuesto}>
      <Text style={styles.tituloPresupuesto}>
        ✨ Estimación de presupuesto
      </Text>

      <Text style={styles.montoTotal}>
        ${Number(presupuestoIA.costo_total).toLocaleString('es-CL')} CLP
      </Text>

    <View style={styles.filaCosto}>
      <Text style={styles.textoCosto}>Materiales</Text>
      <Text style={styles.valorCosto}>
        ${Number(presupuestoIA.costo_materiales).toLocaleString('es-CL')}
        </Text>
    </View>

    <View style={styles.filaCosto}>
      <Text style={styles.textoCosto}>Mano de obra</Text>
      <Text style={styles.valorCosto}>
        ${Number(presupuestoIA.costo_mano_obra).toLocaleString('es-CL')}
      </Text>
    </View>

    <View style={styles.filaCosto}>
      <Text style={styles.textoCosto}>Otros costos</Text>
      <Text style={styles.valorCosto}>
        ${Number(presupuestoIA.otros_costos).toLocaleString('es-CL')}
      </Text>
    </View>

    <Text style={styles.tituloSeccionPresupuesto}>
      ⏱ Tiempo estimado
    </Text>

    <Text style={styles.textoPresupuesto}>
      {presupuestoIA.tiempo_estimado}
    </Text>

    <Text style={styles.tituloSeccionPresupuesto}>
      Explicación de la estimación
    </Text>

    <Text style={styles.textoPresupuesto}>
      {presupuestoIA.explicacion}
    </Text>

    <Text style={styles.textoAvisoIA}>
      Este presupuesto es una estimación orientativa generada
      automáticamente. El precio final dependerá
      de las cotizaciones de los talleres.
    </Text>

    </View>
  )}


  {esPropietario && (
    <View style={styles.seccionOfertasRecibidas}>
      <Text style={styles.tituloOferta}>
        Ofertas recibidas ({ofertasRecibidas.length})
      </Text>

      {cargandoOfertas ? (
        <ActivityIndicator color="#FF6B00" />
      ) : errorOfertas ? (
        <Text style={styles.descripcionOferta}>
          {errorOfertas}
        </Text>
      ) : ofertasRecibidas.length === 0 ? (
        <Text style={styles.descripcionOferta}>
          Todavía no has recibido ofertas para este trabajo.
        </Text>
      ) : (
        ofertasRecibidas.map((oferta) => (
          <View key={oferta.id} style={styles.tarjetaOfertaRecibida}>
            <Text style={styles.nombreTallerOferta}>
              {oferta.taller?.nombre ?? 'Taller'}
            </Text>

            <Text style={styles.precioOfertaRecibida}>
              {Number(oferta.precio) === 0 ? 'Precio a convenir' : `$${Number(oferta.precio).toLocaleString('es-CL')} CLP`}
            </Text>

            <Text style={styles.mensajeOfertaRecibida}>
              {oferta.mensaje}
            </Text>

            <Text style={styles.fechaOfertaRecibida}>
              Enviada el{' '}
              {new Date(oferta.created_at).toLocaleDateString('es-CL')}
            </Text>
            {(trabajo as any).oferta_aceptada_id === oferta.id ? (
              <View style={{ backgroundColor: '#1a3a1a', borderRadius: 8, padding: 12, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: '#25D366', fontWeight: 'bold' }}>✓ Oferta aceptada</Text>
                {esPropietario && trabajo.estado === 'Asignado' && (
                  <TouchableOpacity onPress={manejarCancelarTrabajo} disabled={cancelandoTrabajo}>
                    <Text style={{ color: '#FF4444', fontSize: 13 }}>
                      {cancelandoTrabajo ? 'Cancelando...' : 'Cancelar trabajo'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : trabajo.estado === 'Abierto' && (
              <TouchableOpacity
                style={styles.botonAceptarOferta}
                onPress={() => manejarAceptarOferta(oferta.id)}
                disabled={aceptandoOferta}
              >
                <Text style={styles.textoBotonAceptarOferta}>
                  {aceptandoOferta ? 'Aceptando...' : 'Aceptar oferta'}
                </Text>
              </TouchableOpacity>
            )}
            {oferta.taller?.whatsapp && (
              <TouchableOpacity
                style={{ backgroundColor: '#25D366', borderRadius: 8, padding: 12, marginTop: 8, alignItems: 'center' }}
                onPress={() => abrirWhatsApp(oferta.taller!.whatsapp!)}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>
                  💬 Contactar por WhatsApp
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}
    </View>
  )}


  {tallerId !== null && !esPropietario && trabajo.estado === 'Abierto' && (
    <View style={styles.formularioOferta}>
      <Text style={styles.tituloOferta}>
        Enviar oferta
      </Text>

      <Text style={styles.descripcionOferta}>
        Envía tu cotización al cliente para este trabajo.
      </Text>

      <Text style={styles.etiquetaOferta}>
        Precio de tu oferta (CLP)
      </Text>

      {!precioConvenir && (
        <TextInput
          style={styles.inputOferta}
          placeholder="Ej: 150000"
          placeholderTextColor="#A1A1AA"
          keyboardType="numeric"
          value={precioOferta}
          onChangeText={setPrecioOferta}
        />
      )}

      <TouchableOpacity
        onPress={() => setPrecioConvenir(!precioConvenir)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 }}
      >
        <View style={{
          width: 20, height: 20, borderRadius: 4, borderWidth: 2,
          borderColor: precioConvenir ? '#FF6B00' : '#52525b',
          backgroundColor: precioConvenir ? '#FF6B00' : 'transparent',
          alignItems: 'center', justifyContent: 'center',
        }}>
          {precioConvenir && <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold' }}>✓</Text>}
        </View>
        <Text style={{ color: '#A1A1AA', fontSize: 14 }}>Precio a convenir</Text>
      </TouchableOpacity>

      <Text style={styles.etiquetaOferta}>
        Mensaje para el cliente
      </Text>

      <TextInput
        style={[styles.inputOferta, styles.inputMensajeOferta]}
        placeholder="Describe tu propuesta, materiales y plazo estimado..."
        placeholderTextColor="#A1A1AA"
        multiline
        value={mensajeOferta}
        onChangeText={setMensajeOferta}
      />

      <TouchableOpacity
        style={styles.botonEnviarOferta}
        onPress={manejarEnviarOferta}
        disabled={enviandoOferta}
      >
        <Text style={styles.textoBotonOferta}>
          {enviandoOferta ? 'Enviando...' : 'Enviar oferta'}
        </Text>
      </TouchableOpacity>
    </View>
  )}


{esTaller && trabajo.estado === 'Asignado' && (
  <View style={{ backgroundColor: '#1a3a1a', borderRadius: 10, padding: 16, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
    <Text style={{ color: '#25D366', fontWeight: 'bold', fontSize: 15 }}>✓ Tu oferta fue aceptada</Text>
    <TouchableOpacity onPress={cancelarComoTaller} disabled={cancelandoTrabajo}>
      <Text style={{ color: '#FF4444', fontSize: 13 }}>
        {cancelandoTrabajo ? 'Cancelando...' : 'Cancelar trabajo'}
      </Text>
    </TouchableOpacity>
  </View>
)}

{esTaller && trabajo.estado === 'Cancelado' && (
  <View style={{ backgroundColor: '#3a1a1a', borderRadius: 10, padding: 16, marginTop: 16 }}>
    <Text style={{ color: '#FF4444', fontWeight: 'bold', fontSize: 15 }}>✗ Trabajo cancelado</Text>
  </View>
)}

{esPropietario && trabajo.estado === 'Abierto' && (
  <TouchableOpacity
    style={styles.botonEliminarTrabajo}
    onPress={manejarEliminarTrabajo}
    disabled={eliminandoTrabajo}
  >
    <Text style={styles.textoBotonEliminarTrabajo}>
      {eliminandoTrabajo ? 'Eliminando...' : 'Eliminar trabajo'}
    </Text>
  </TouchableOpacity>
)}



  </ScrollView>
  </KeyboardAvoidingView>
  </>
);
}
