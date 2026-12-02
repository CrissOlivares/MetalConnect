import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemeColors } from '../constants/theme';
import { supabase } from '../services/supabase';
import { tallerStyles } from '../styles/tallerStyles';

const especialidades = [
  'Soldadura MIG/TIG',
  'Carpintería Metálica',
  'Torno/Fresado',
  'Corte Láser',
  'Plegado',
  'Caldería',
  'Estructuras',
  'Cerrajería',
  'Corte Plasma',
  'Mecanizado CNC',
];

const HORARIOS_COMUNES = [
  'Lun-Vie 8:00-18:00',
  'Lun-Sáb 8:00-13:00',
  'Lun-Vie 9:00-19:00',
  'Lun-Sáb 8:00-18:00',
  'Lun-Dom 8:00-20:00',
];

export default function TallerScreen() {

  const router = useRouter();

  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [verificandoRol, setVerificandoRol] = useState(true);
  const [accesoPermitido, setAccesoPermitido] = useState(false);
  const[tallerId, setTallerId] = useState<number | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [rut, setRut] = useState('');
  const [direccion, setDireccion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [horario, setHorario] = useState('');
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);
  const [otrasEspecialidades, setOtrasEspecialidades] = useState<string[]>([]);
  const [nuevaEspecialidad, setNuevaEspecialidad] = useState('');
  const [mostrarInputOtros, setMostrarInputOtros] = useState(false);
  const [fotos, setFotos] = useState<string[]>([]);

  useEffect(() => {
    const verificarRol = async () => {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

          if(authError || !authData.user) {
            router.replace('/login');
            return;
          }

          const { data: perfil, error } = await supabase
            .from('profiles')
            .select('is_taller')
            .eq('user_id', authData.user.id)
            .single();

          if (error || !perfil?.is_taller) {
            setAccesoPermitido(false);
            return;
          }

          setUsuarioId(authData.user.id);
          setAccesoPermitido(true);

        const { data: taller, error: errorTaller } = await supabase
          .from('talleres')
          .select('id, nombre, rut, direccion, telefono, whatsapp, horario, especialidades')
          .eq('user_id', authData.user.id)
          .maybeSingle();

        if (errorTaller) {
          throw errorTaller;
        }

        if (taller){
          setTallerId(taller.id);
          setNombre(taller.nombre ?? '');
          setRut(taller.rut ?? '');
          setDireccion(taller.direccion ?? '');
          setTelefono(taller.telefono ?? '');
          setWhatsapp(taller.whatsapp ?? '');
          setHorario(taller.horario ?? '');
          const todasEsp = taller.especialidades ?? [];
          const predefinidas = ['Soldadura MIG/TIG','Carpintería Metálica','Torno/Fresado','Corte Láser','Plegado','Caldería','Estructuras','Cerrajería','Corte Plasma','Mecanizado CNC'];
          setSeleccionadas(todasEsp.filter((e: string) => predefinidas.includes(e)));
          setOtrasEspecialidades(todasEsp.filter((e: string) => !predefinidas.includes(e)));
        } else {
          setTallerId(null);
        }

        } catch (error) {
          console.error('Error verificando el rol:', error);
          setAccesoPermitido(false);
        } finally {
          setVerificandoRol(false);
        }
     };

     verificarRol();
  }, [router]);


  const seleccionarFotos = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para subir fotos.');
      return;
    }
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!resultado.canceled) {
      const nuevasFotos = resultado.assets.map((a) => a.uri);
      setFotos([...fotos, ...nuevasFotos]);
    }
  };

  const eliminarFoto = (uri: string) => {
    setFotos(fotos.filter((f) => f !== uri));
  };

  const toggleEspecialidad = (especialidad: string) => {
    if (seleccionadas.includes(especialidad)) {
      setSeleccionadas(seleccionadas.filter((e) => e !== especialidad));
    } else {
      setSeleccionadas([...seleccionadas, especialidad]);
    }
  };

  const eliminarTaller = async () => {
    console.log('eliminarTaller - tallerId:', tallerId, 'usuarioId:', usuarioId);
    if (!tallerId || !usuarioId) return;

    Alert.alert(
      'Eliminar taller',
      '¿Estás seguro? Se eliminará toda la información de tu taller. Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('talleres')
                .delete()
                .eq('id', tallerId)
                .eq('user_id', usuarioId);

              if (error) throw error;

              Alert.alert('Taller eliminado', 'Tu taller fue eliminado correctamente.', [
                { text: 'Aceptar', onPress: () => router.replace('/(tabs)/perfil') },
              ]);
            } catch (error: any) {
              Alert.alert('Error', error.message ?? 'No se pudo eliminar el taller.');
            }
          },
        },
      ]
    );
  };

  const agregarOtraEspecialidad = () => {
    const val = nuevaEspecialidad.trim();
    if (!val) return;
    if (otrasEspecialidades.includes(val)) { setNuevaEspecialidad(''); return; }
    setOtrasEspecialidades([...otrasEspecialidades, val]);
    setNuevaEspecialidad('');
  };

  const quitarOtraEspecialidad = (esp: string) => {
    setOtrasEspecialidades(otrasEspecialidades.filter((e) => e !== esp));
  };

  const registrarTaller = async () => {
    if (guardando || !accesoPermitido || !usuarioId) return;

    if (!nombre.trim()) {
      Alert.alert('Campo obligatorio', 'Ingresa el nombre del taller.');
      return;
    }
  

    if (seleccionadas.length === 0 && otrasEspecialidades.length === 0){
      Alert.alert('Especialidades', 'Selecciona al menos una especialidad');
      return;
    }

    try {
      setGuardando(true);

      const datosTaller = {
        nombre: nombre.trim(),
        rut: rut.trim() || null,
        direccion: direccion.trim() || null,
        telefono: telefono.trim() || null,
        whatsapp: whatsapp.trim() || null,
        horario: horario.trim() || null,
        especialidades: [...seleccionadas, ...otrasEspecialidades],   
      };

      let error;

      if (tallerId !== null) {
        
        const resultado = await supabase
          .from('talleres')
          .update(datosTaller)
          .eq('id', tallerId)
          .eq('user_id', usuarioId)
          .select('id')
          .single();
          error = resultado.error;
      } else {
        const resultado = await supabase
          .from('talleres')
          .insert({
            ...datosTaller,
            user_id: usuarioId,
          })
          .select('id')
          .single();
          error = resultado.error;
      }

      if (error) {
        console.error('Error al guardar taller:', error);

        if(error.code === '23505') {
          Alert.alert('Taller existente', 'Ya tienes un taller registrado');
        } else {
          Alert.alert('Error', 'No se pudo guardar la información del taller.');
        }
        return;
      }

      
      Alert.alert('¡Éxito', tallerId !== null
      ? 'Los datos del taller se actualizaron correctamente.'
      : 'Tu taller se registró correctamente.',
      [
        {
          text: 'Aceptar',
          onPress: () => router.replace('/(tabs)/perfil'),
        },
      ]
    );
    } catch (error) {
      console.error('Error inesperado:', error);

      Alert.alert('Error', 'Ocurrió un problema al guardar el taller.');

    } finally {
      setGuardando(false);
    }
    };

  if (verificandoRol) {
    return (
      <View style={tallerStyles.pantallaVerificacion}>
        <Text style={tallerStyles.textoVerificacion}>
          Verificando Cuenta...
        </Text>
      </View>

    );
  }

  if (!accesoPermitido) {
    return (
      <View style={tallerStyles.pantallaAccesoRestringido}>
        <Ionicons name= "lock-closed-outline" size={55} color="#FF6B00"/>

        <Text style={tallerStyles.tituloAccesoRestringido}>
          Acceso restringido
        </Text>

        <Text style={tallerStyles.textoAccesoRestringido}>
          Solo los usuarios registrados como Talleres pueden ingresar a esta sección. Si crees que esto es un error, por favor contacta al soporte.
        </Text>

        <TouchableOpacity style={[tallerStyles.btnRegistrar, tallerStyles.botonVolverPerfil,]}
          onPress={() => router.replace('/(tabs)/perfil')}
        >
          <Text style= {tallerStyles.btnRegistrarTexto}>
            Volver a mi Perfil 
          </Text>
        </TouchableOpacity>

        </View>
    );
  }

  return (
    <ScrollView style={tallerStyles.container} showsVerticalScrollIndicator={false}>

      <Text style={tallerStyles.titulo}>
        {tallerId !== null ? 'Administrar Mi Taller' : 'Registrar Mi Taller'}
      </Text>
      <Text style={tallerStyles.subtitulo}>
        Completa la información de tu empresa para recibir solicitudes
      </Text>

      <View style={tallerStyles.campoContainer}>
        <Text style={tallerStyles.etiqueta}>Nombre del Taller</Text>
        <TextInput
          style={tallerStyles.campo}
          placeholder="Ej: Taller MetalPro"
          placeholderTextColor={ThemeColors.textoGris}
          value={nombre}
          onChangeText={setNombre}
        />
      </View>

      <View style={tallerStyles.campoContainer}>
        <Text style={tallerStyles.etiqueta}>RUT Empresa</Text>
        <TextInput
          style={tallerStyles.campo}
          placeholder="76.123.456-7"
          placeholderTextColor={ThemeColors.textoGris}
          value={rut}
          onChangeText={setRut}
        />
      </View>

      <View style={tallerStyles.campoContainer}>
        <Text style={tallerStyles.etiqueta}>Dirección</Text>
        <TextInput
          style={tallerStyles.campo}
          placeholder="Av. Industrial 1234, Santiago"
          placeholderTextColor={ThemeColors.textoGris}
          value={direccion}
          onChangeText={setDireccion}
        />
      </View>

      <View style={tallerStyles.fila}>
        <View style={tallerStyles.campoMitad}>
          <Text style={tallerStyles.etiqueta}>Teléfono</Text>
          <TextInput
            style={tallerStyles.campo}
            placeholder="+56 9 1234 5678"
            placeholderTextColor={ThemeColors.textoGris}
            value={telefono}
            onChangeText={setTelefono}
            keyboardType="phone-pad"
          />
        </View>
        <View style={tallerStyles.campoMitad}>
          <Text style={tallerStyles.etiqueta}>WhatsApp</Text>
          <TextInput
            style={tallerStyles.campo}
            placeholder="+56912345678"
            placeholderTextColor={ThemeColors.textoGris}
            value={whatsapp}
            onChangeText={setWhatsapp}
            keyboardType="phone-pad"
          />
        </View>
      </View>

      <View style={tallerStyles.campoContainer}>
        <Text style={tallerStyles.etiqueta}>Horario de Atención</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          {HORARIOS_COMUNES.map((h) => (
            <TouchableOpacity
              key={h}
              style={[tallerStyles.especialidadBtn, horario === h && tallerStyles.especialidadBtnActiva]}
              onPress={() => setHorario(horario === h ? '' : h)}
            >
              <Text style={[tallerStyles.especialidadTexto, horario === h && tallerStyles.especialidadTextoActiva]}>
                {h}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={tallerStyles.campo}
          placeholder="O escribe tu horario manualmente"
          placeholderTextColor={ThemeColors.textoGris}
          value={horario}
          onChangeText={setHorario}
        />
      </View>

      <Text style={tallerStyles.especialidadesTitulo}>Especialidades</Text>
      <View style={tallerStyles.especialidadesGrilla}>
        {especialidades.map((especialidad) => {
          const activa = seleccionadas.includes(especialidad);
          return (
            <TouchableOpacity
              key={especialidad}
              style={[tallerStyles.especialidadBtn, activa && tallerStyles.especialidadBtnActiva]}
              onPress={() => toggleEspecialidad(especialidad)}
            >
              <Text style={[tallerStyles.especialidadTexto, activa && tallerStyles.especialidadTextoActiva]}>
                {especialidad}
              </Text>
            </TouchableOpacity>
          );
        })}
        {otrasEspecialidades.map((esp) => (
          <TouchableOpacity
            key={esp}
            style={[tallerStyles.especialidadBtn, tallerStyles.especialidadBtnActiva, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}
            onPress={() => quitarOtraEspecialidad(esp)}
          >
            <Text style={[tallerStyles.especialidadTexto, tallerStyles.especialidadTextoActiva]}>{esp}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={[tallerStyles.especialidadBtn, mostrarInputOtros && tallerStyles.especialidadBtnActiva]}
          onPress={() => setMostrarInputOtros(!mostrarInputOtros)}
        >
          <Text style={[tallerStyles.especialidadTexto, mostrarInputOtros && tallerStyles.especialidadTextoActiva]}>
            + Otros
          </Text>
        </TouchableOpacity>
      </View>
      {mostrarInputOtros && (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 4 }}>
          <TextInput
            style={[tallerStyles.campo, { flex: 1, marginBottom: 0 }]}
            placeholder="Ej: Herrería artesanal"
            placeholderTextColor={ThemeColors.textoGris}
            value={nuevaEspecialidad}
            onChangeText={setNuevaEspecialidad}
            onSubmitEditing={agregarOtraEspecialidad}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={{ backgroundColor: ThemeColors.naranja, borderRadius: 8, paddingHorizontal: 14, justifyContent: 'center' }}
            onPress={agregarOtraEspecialidad}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Agregar</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={tallerStyles.portafolioTitulo}>Portafolio de Trabajos (opcional)</Text>
      <TouchableOpacity style={tallerStyles.portafolioArea} onPress={seleccionarFotos}>
        <Ionicons name="cloud-upload-outline" size={32} color={ThemeColors.naranja} />
        <Text style={tallerStyles.portafolioTexto}>Sube fotos de tus mejores trabajos</Text>
        <Text style={tallerStyles.portafolioSubtexto}>JPG o PNG hasta 10MB cada una</Text>
      </TouchableOpacity>

      {fotos.length > 0 && (
        <View style={tallerStyles.fotosGrilla}>
          {fotos.map((uri) => (
            <View key={uri} style={tallerStyles.fotoContenedor}>
              <Image source={{ uri }} style={tallerStyles.foto} />
              <TouchableOpacity
                style={tallerStyles.fotoBorrar}
                onPress={() => eliminarFoto(uri)}
              >
                <Ionicons name="close-circle" size={22} color={ThemeColors.naranja} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity style={tallerStyles.btnRegistrar} onPress={registrarTaller} disabled={guardando}>
        <Text style={tallerStyles.btnRegistrarTexto}>
          {guardando
            ? 'Guardando...'
            : tallerId !== null
              ? 'Guardar cambios'
              : 'Registrar Taller'}
        </Text>
      </TouchableOpacity>

      {tallerId !== null && (
        <TouchableOpacity
          style={{
            marginTop: 12,
            marginBottom: 32,
            padding: 16,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: '#FF4444',
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
            gap: 8,
          }}
          onPress={eliminarTaller}
        >
          <Text style={{ color: '#FF4444', fontWeight: '600', fontSize: 15 }}>
            Eliminar taller
          </Text>
        </TouchableOpacity>
      )}

    </ScrollView>
  );
}
