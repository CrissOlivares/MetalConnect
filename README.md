<div align="center">

# MetalConnect

### Conecta con los mejores talleres metalúrgicos de tu zona

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)

![Estado](https://img.shields.io/badge/Estado-En%20desarrollo-orange?style=flat-square)
![Plataforma](https://img.shields.io/badge/Plataforma-Android-blue?style=flat-square)
![País](https://img.shields.io/badge/País-Chile-red?style=flat-square)

</div>

---

## Qué es MetalConnect

App de marketplace que conecta talleres metalúrgicos e independientes con clientes que necesitan servicios industriales. Diseñada inicialmente para Chile con proyección a expandirse a toda Latinoamérica.

> En desarrollo activo — Mayo 2026

---

## Disponibilidad

Actualmente a fecha 14-04-2026 se esta desarrollando para personas de Chile.
Diseñado para expandirse a toda Latinoamérica.

---

## Tecnologías

- React Native
- Expo
- React Navigation
- TypeScript
- Google Gemini IA

Base de datos:
- Supabase (DB, Auth, Storage)

Funcionalidades específicas:
- Expo Image Picker (fotos)
- Expo Location (Obtener ubicación del usuario)
- React Native Maps (Mostrar mapa)
- Expo Notifications (Notificaciones push)
- Gemini Api estimaciones orientativas de presupuesto

Estructura del repositorio
- 'docs/': Documentación del proyecto (inicio, planificación, diseño, pruebas, despliegue y cierre)
- 'agil/': Product Backlog, sprints y retrospectivas
- 'test/': Pruebas del sistema ('unitarias/', 'rendimiento/' con Apache JMeter, 'seguridad/')
- 'evidencias/': Capturas y respaldos ('pruebas/', 'despliegue/')

---

## Como instalar el proyecto

### Requisitos
- Node.js instalado
- Expo Go en el celular

### Pasos

**1. Clonar el repositorio**
```bash
git clone https://github.com/CrissOlivares/MetalConnect.git
```

**2. Entrar a la carpeta**
```bash
cd MetalConnect
```

**3. Instalar dependencias**
```bash
npm install
```

**4. Crear el archivo de variables de entorno**

Crea un archivo `.env` en la raíz del proyecto:
```
EXPO_PUBLIC_SUPABASE_URL=https://auvdtuozebzruwmibuuu.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
```

**5. Correr la app**
```bash
npx expo start
```

**6. Escanear el QR con Expo Go**
