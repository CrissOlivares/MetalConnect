import { Alert, Platform } from 'react-native';

type Boton = {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};

export const mostrarAlerta = (titulo: string, mensaje: string, botones?: Boton[]) => {
  if (Platform.OS === 'web') {
    if (!botones || botones.length <= 1) {
      window.alert(`${titulo}\n\n${mensaje}`);
      botones?.[0]?.onPress?.();
    } else {
      // Para confirmaciones con múltiples botones en web usamos confirm()
      const confirmar = window.confirm(`${titulo}\n\n${mensaje}`);
      if (confirmar) {
        // ejecutar el último botón (el de confirmar, no el de cancelar)
        const botonConfirmar = botones.find(b => b.style !== 'cancel');
        botonConfirmar?.onPress?.();
      } else {
        const botonCancelar = botones.find(b => b.style === 'cancel');
        botonCancelar?.onPress?.();
      }
    }
  } else {
    Alert.alert(titulo, mensaje, botones?.map(b => ({ text: b.text, onPress: b.onPress, style: b.style })));
  }
};
