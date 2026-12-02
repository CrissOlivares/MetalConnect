import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { mostrarAlerta } from '../utils/alerta';
import { ThemeColors } from '../constants/theme';
import { comunasPorRegion, regiones } from '../constants/ubicaciones';
import { signUp } from '../services/auth';
import { registroStyles } from '../styles/registroStyles';

type TipoUsuario = 'cliente' | 'taller' | 'independiente';


export default function RegistroScreen() {
    const router = useRouter();
    const [nombre, setNombre] = useState('')
    const [correo, setCorreo] = useState('')
    const [clave, setClave] = useState('')
    const [telefono, setTelefono] = useState('')
    const [ciudad, setCiudad] = useState('')
    const [region, setRegion] = useState('')
    const [tipoUsuario, setTipoUsuario] = useState<TipoUsuario>('cliente')
    const [confirmarClave, setConfirmarClave] = useState('')
    const [claveVisible, setClaveVisible] = useState(false)
    const [confirmarClaveVisible, setConfirmarClaveVisible] = useState(false)
    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(false)
    const [selectorAbierto, setSelectorAbierto] = useState<'region' | 'comuna' | null>(null);

    const opcionesSelector =
        selectorAbierto === 'region'
            ? regiones.map((item) => ({
                label: item.label,
                value: item.value,
            }))
            : (comunasPorRegion[region] ?? []).map((comuna) => ({
                label: comuna,
                value: comuna,
            }));
    
    const seleccionarOpcion = (valor: string) => {
        if (selectorAbierto === 'region') {
            setRegion(valor);
            setCiudad('');
        } else {
            setCiudad(valor);
        }
        setSelectorAbierto(null);
    }

    
            
    const handleRegistro = async () => {
        if (!nombre || !correo || !telefono || !ciudad || !clave || !confirmarClave) {
            setError('Por favor completa todos los campos')
            return
        }
        if (clave !== confirmarClave) {
            setError('Las contraseñas no coinciden')
            return
        }
        if (clave.length < 6 ) {
            setError('La contraseña debe tener al menos 6 caracteres')
            return
        }

        if(!region) {
            setError('Por favor selecciona tu región');
            return;
        }

        if(!/^9\d{8}$/.test(telefono)) {
            setError('Ingresa un celular chileno válido de 9 dígitos');
            return;
        }


        setCargando(true)
        setError('')

        const telefonoCompleto = `+56${telefono}`;
        const ubicacionCompleta = `${ciudad}, ${region}`;



        const { error: authError } = await signUp(
        correo.trim(),
        clave,
        nombre.trim(),
        telefonoCompleto,
        ubicacionCompleta,
        tipoUsuario
        );
        if (authError) {
            setError(authError.message)
        } else {
            mostrarAlerta(
                '¡Cuenta creada!',
                'Tu cuenta fue creada exitosamente. Ahora puedes iniciar sesión.',
                [{ text: 'Aceptar', onPress: () => router.replace('/login') }]
            )
        }
        setCargando(false)
    }

    return (
        <KeyboardAvoidingView
            style={registroStyles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}

        >
            <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={registroStyles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
        >
            {/* Logo y título */}
            <View style={registroStyles.logoContainer}>
                <View style={registroStyles.iconoContainer}>
                    <Ionicons name="construct" size={40} color="white" />
                </View>
                <Text style={registroStyles.titulo}>MetalConnect</Text>
                <Text style={registroStyles.subtitulo}>Crea tu cuenta</Text>
            </View>

            {/* Formulario */}
            <View style={registroStyles.formulario}>
                {/* Nombre */}
                <View>
                    <Text style={registroStyles.etiquetaCampo}>Nombre Completo</Text>
                    <TextInput
                        style={registroStyles.campo}
                        placeholder="Tu nombre completo"
                        placeholderTextColor={ThemeColors.textoGris}
                        value={nombre}
                        onChangeText={setNombre}
                        autoCapitalize="words"
                    />
                </View>

            {/* Correo */}
            <View>
                <Text style={registroStyles.etiquetaCampo}>Correo electrónico</Text>
                <TextInput
                        style={registroStyles.campo}
                        placeholder="tucorreo@email.com"
                        placeholderTextColor={ThemeColors.textoGris}
                        value={correo}
                        onChangeText={setCorreo}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
            </View>

            {/* Teléfono */}
            <View>
                <Text style={registroStyles.etiquetaCampo}>Teléfono</Text>
                
                <View style={registroStyles.telefonoFile}>
                    <View style={registroStyles.prefijoContainer}>
                        <Text style={registroStyles.prefijoTexto}> 🇨🇱 +56

                        </Text>
                    </View>
                    <TextInput
                        style={registroStyles.telefonoInput}
                        placeholder="9 1234 5678"
                        placeholderTextColor={ThemeColors.textoGris}
                        keyboardType="phone-pad"
                        value={telefono}
                        onChangeText={(texto) => {
                            const numeros = texto.replace(/\D/g, '').slice(0, 9);
                            setTelefono(numeros);
                        }}
                        maxLength={9}
                    />
                </View>
            </View>
                    
            

            {/* Región */}
            <View>
                <Text style={registroStyles.etiquetaCampo}>Región</Text>
                
                <TouchableOpacity
                style={registroStyles.selectorCampo}
                onPress={() => setSelectorAbierto('region')}
            >

                <Text
                    style={[
                        registroStyles.selectorTexto,
                        !region && registroStyles.selectorPlaceholder,

                    ]}
                >
                    {regiones.find((item) => item.value === region)?.label ||
                        'Selecciona tu región'}
                </Text>

                <Ionicons
                    name="chevron-down"
                    size={20}
                    color="#FF6B00"
                />
                </TouchableOpacity>
            </View>


            {/* comuna */}

            <View>
                <Text style={registroStyles.etiquetaCampo}>Comuna</Text>
               
                <TouchableOpacity
                    style={[
                        registroStyles.selectorCampo,
                        !region && registroStyles.selectorDeshabilitado,
                    ]}
                    disabled={!region}
                    onPress={() => setSelectorAbierto('comuna')}
                >
                    <Text
                        style={[
                            registroStyles.selectorTexto,
                            !ciudad &&registroStyles.selectorPlaceholder,
                            !region && registroStyles.selectorDeshabilitado,
                        ]}
                    >
                        {ciudad ||
                            (region
                                ? 'Selecciona tu comuna'
                                : 'Selecciona primero tu región')}
                    </Text>
                    <Ionicons
                        name="chevron-down"
                        size={20}
                        color="#FF6B00"
                    />
                </TouchableOpacity>

            </View>

            {/* Contraseña */}
            <View>
                <Text style={registroStyles.etiquetaCampo}>Contraseña</Text>
                <View style={registroStyles.campoFila}>
                <TextInput
                        style={registroStyles.campoFilaTexto}
                        placeholder="••••••••"
                        placeholderTextColor={ThemeColors.textoGris}
                        value={clave}
                        onChangeText={setClave}
                        secureTextEntry={!claveVisible}
                    />
                <TouchableOpacity onPress={() => setClaveVisible(!claveVisible)}>
                <Ionicons
                        name={claveVisible ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={ThemeColors.textoGris}
                    />
                </TouchableOpacity>
            </View>
            </View>


            {/* Confirmar contraseña */}
            <View>
                <Text style={registroStyles.etiquetaCampo}>Confirmar contraseña</Text>
                <View style={registroStyles.campoFila}>
                <TextInput
                        style={registroStyles.campoFilaTexto}
                        placeholder="••••••••"
                        placeholderTextColor={ThemeColors.textoGris}
                        value={confirmarClave}
                        onChangeText={setConfirmarClave}
                        secureTextEntry={!confirmarClaveVisible}
                    />
                <TouchableOpacity onPress={() => setConfirmarClaveVisible(!confirmarClaveVisible)}>
                    <Ionicons
                        name={confirmarClaveVisible ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={ThemeColors.textoGris}
                    />
                </TouchableOpacity>
                </View>
            </View>

            {/* Tipo de usuario */}

            <View style={registroStyles.contenedorRoles}>
                <Text style={registroStyles.tituloRoles}>
                    ¿Qué tipo de cuenta deseas crear?
                </Text>

                {([
                    { valor: 'cliente', texto: '👤 Cliente' },
                    { valor: 'taller', texto: '🏭 Taller' },
                    { valor: 'independiente', texto: '🔧 Trabajador independiente' },
                ] as const).map((opcion) => (
                    <TouchableOpacity
                        key={opcion.valor}
                        onPress={() => setTipoUsuario(opcion.valor)}
                        style={[
                            registroStyles.opcionRol,
                            tipoUsuario === opcion.valor &&
                                registroStyles.opcionRolSeleccionada,
                    ]}
             >
                    <Text style={registroStyles.textoOpcionRol}>
                        {opcion.texto}
                    </Text>
                </TouchableOpacity>
            ))}

            <Text style={registroStyles.avisoRol}>
                El tipo de cuenta no podrá cambiarse después del registro.
            </Text>
        </View>

            {/* Error */}
            {error ? (
                <Text style={{ color: 'red', textAlign: 'center', marginTop: 8 }}>{error}</Text>
            ) : null}
            </View>

            {/* Botón registro */}
            <TouchableOpacity
                style={registroStyles.btnRegistro}
                onPress={handleRegistro}
                disabled={cargando}
            >
                <Text style={registroStyles.btnRegistroTexto}>
                {cargando ? 'Creando cuenta...' : 'Crear cuenta'}
                </Text>
            </TouchableOpacity>

            {/* Separador */}
            <View style={registroStyles.separador}>
                <View style={registroStyles.separadorLinea} />
                <Text style={registroStyles.separadorTexto}>o</Text>
                <View style={registroStyles.separadorLinea} />
            </View>

            {/* Botón Google */}
            <TouchableOpacity style={registroStyles.btnGoogle} onPress={() => {}}>
                <Ionicons name="logo-google" size={20} color={ThemeColors.textoBlanco} />
                <Text style={registroStyles.btnGoogleTexto}>Continuar con Google</Text>
            </TouchableOpacity>

            {/* Ya tienes cuenta */}
            <View style={registroStyles.loginFila}>
                <Text style={registroStyles.loginTexto}>¿Ya tienes cuenta?</Text>
                <TouchableOpacity onPress={() => router.push('/login')}>
                    <Text style={registroStyles.loginEnlace}>Inicia sesión</Text>
                </TouchableOpacity>
            </View>

             </ScrollView>

             <Modal
                 visible={selectorAbierto !== null}
                 transparent
                 animationType="fade"
                 onRequestClose={() => setSelectorAbierto(null)}
                >
                <View style={registroStyles.modalFondo}>
                    <Pressable
                        style={registroStyles.modalFondoTouchable}
                        onPress={() => setSelectorAbierto(null)}
                    />

                    <View style={registroStyles.modalContenido}>
                        <View style={registroStyles.modalEncabezado}>
                            <Text style={registroStyles.modalTitulo}>
                                {selectorAbierto === 'region'
                                    ? 'Selecciona tu región'
                                    : 'Selecciona tu comuna'}
                            </Text>

                            <TouchableOpacity
                                onPress={() => setSelectorAbierto(null)}
                            >
                                <Ionicons name="close" size={24} color="#FFFFFF" />
                            </TouchableOpacity>

                        </View>

                            <FlatList
                                data={opcionesSelector}
                                keyExtractor={(item) => item.value}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={registroStyles.modalOpcion}
                                        onPress={() => seleccionarOpcion(item.value)}
                                    >
                                        <Text style={registroStyles.modalOpcionTexto}>
                                            {item.label}
                                        </Text>
                                        <Ionicons
                                            name="chevron-forward"
                                            size={18}
                                            color="#FF6B00"
                                        />
                                    </TouchableOpacity>
                                )}
                            />


        
                        </View>
                    </View>
                </Modal>

        </KeyboardAvoidingView>
  );
}