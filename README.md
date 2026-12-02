# MetalConnect

> Conecta con los mejores talleres metalúrgicos de tu zona

## ¿Qué es MetalConnect?

App de marketplace que conecta talleres metalúrgicos e independientes con clientes que necesitan servicios industriales. Diseñada inicialmente para Chile con proyección a expandirse a toda Latinoamérica.

> **En desarrollo activo 2026**

## Disponibilidad

Actualmente en desarrollo para personas de Chile. Diseñado para expandirse a toda Latinoamérica.

---

## Tecnologías

**Frontend**
- React Native
- Expo (SDK 58)
- TypeScript
- React Navigation

**Backend**
- Supabase (DB, Auth, Storage)

**Funcionalidades específicas**
- Expo Image Picker — fotos de trabajos y talleres
- Expo Location — obtener ubicación del usuario
- React Native Maps — mostrar mapa
- Expo Notifications — notificaciones push
- Google Gemini API — estimaciones orientativas de presupuesto

---

## Estructura del repositorio

```
MetalConnect/
├── app/                    # Pantallas y rutas (Expo Router)
├── services/               # Lógica de negocio y conexión a Supabase
├── styles/                 # Estilos globales
├── utils/                  # Utilidades
├── docs/                   # Documentación del proyecto
│   └── (inicio, planificación, diseño, pruebas, despliegue y cierre)
├── agil/                   # Product Backlog, sprints y retrospectivas
├── tests/                  # Pruebas del sistema
│   ├── unitarias/
│   ├── rendimiento/        # Apache JMeter
│   └── seguridad/
└── evidencias/             # Capturas y respaldos
    ├── pruebas/
    └── despliegue/
```

---

## Cómo instalar el proyecto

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
```env
EXPO_PUBLIC_SUPABASE_URL=https://auvdtuozebzruwmibuuu.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
```

**5. Correr la app**
```bash
npx expo start
```

**6. Escanear el QR con Expo Go**

Abre Expo Go en tu celular y escanea el código QR que aparece en la terminal.

---

## Build de producción

```bash
eas build --platform android --profile preview
```

---

*Proyecto académico — DuocUC Viña del Mar, 2026*
