# Mobile RFS Inspecciones

Aplicación móvil para gestión de inspecciones de contenedores refrigerados y dry, desarrollada con **React Native + Expo (SDK 54)**.

## Funcionalidades principales

- **Inspección Gate In / Gate Out** — Registro fotográfico de 7/8 puntos estructurales, panel frontal, máquina, tapas, video general.
- **Despacho** — Cola por booking (evacuación) y cola de contenedores. Configuración de máquina (seteo), cancelar seteo/despacho, daños y servicios Gate In, fotos de lavado.
- **PTI Reefer** — Inicio, registro, estimación, seteo de temperatura, estanqueidad, post-repair.
- **Módulos operativos** — Prueba de luz, fotografía de servicios, servicios complementarios.
- **Rayado (Scratch)** — Dibujo libre sobre lados izquierdo, derecho y puerta.
- **Sellos** — Registro fotográfico de sellos con tipo (plástico, metal, cable, botón).
- **Firma digital** del chofer.
- **Internacionalización** — Español / Inglés.
- **Perfiles demo** — RFS 1 (Reefer) y RFS 3 (Dry) con datos mock.

## Requisitos previos

| Herramienta | Versión mínima |
|---|---|
| Node.js | 18 LTS o superior |
| npm | 9+ (viene con Node) |
| Git | 2.x |

No necesitas Android Studio ni Xcode para ejecutar en **web** (desarrollo).

## Clonar el repositorio

```bash
git clone https://github.com/Liskeyla/mobile-RFS-inspecciones.git
cd mobile-RFS-inspecciones
```

## Instalar dependencias

```bash
npm install
```

## Ejecutar en modo web (desarrollo)

```bash
npx expo start --web
```

Esto abrirá automáticamente `http://localhost:8081` en el navegador.  
Si necesitas un puerto específico:

```bash
npx expo start --web --port 8090
```

## Ejecutar en dispositivo Android (Expo Go)

1. Instala **Expo Go** desde Google Play Store.
2. Ejecuta:

```bash
npx expo start
```

3. Escanea el código QR con Expo Go.

> Si estás en una red diferente al PC, usa tunnel:
> ```bash
> npx expo start --tunnel
> ```

## Ejecutar en iOS (Expo Go)

1. Instala **Expo Go** desde App Store.
2. Ejecuta `npx expo start` y escanea el QR con la cámara del iPhone.

## Credenciales de prueba (demo)

| Usuario | Contraseña | Perfil |
|---|---|---|
| `RFS 1` | `RFS 1` | Reefer (RFS 1) — inspección completa con máquina, PTI, seteo |
| `RFS 3` | `RFS 3` | Dry (RFS 3) — sin campos de máquina/seteo |

> También acepta variantes: `RFS1`, `rfs 1`, `rfs3`, etc.

## Estructura del proyecto

```
mobile-app/
├── App.tsx                  # Punto de entrada con providers
├── index.ts                 # Registro de la app
├── app.json                 # Configuración Expo (icon, splash, plugins)
├── assets/                  # Imágenes: logo, puntos de inspección, scratch
├── src/
│   ├── auth/                # Contexto de autenticación, usuarios demo
│   ├── assets/              # Referencias a imágenes (puntos, scratch)
│   ├── components/          # Componentes reutilizables
│   │   ├── ConfirmDeleteModal.tsx
│   │   ├── DispatchDespachoPanel.tsx   # Panel de despacho (config máquina, servicios)
│   │   ├── DrawingPad.tsx
│   │   ├── DriverSignaturePad.tsx
│   │   ├── MediaEvidenceModal.tsx
│   │   ├── ScratchInspectionModal.tsx
│   │   ├── SearchableSelectModal.tsx
│   │   ├── SelectModal.tsx
│   │   └── SellosModal.tsx
│   ├── config/              # Variables de entorno (DATA_MODE: mock/api)
│   ├── i18n/                # Internacionalización (es/en)
│   ├── navigation/          # AppNavigator + tipos de rutas
│   ├── screens/             # Pantallas principales
│   │   ├── LoginScreen.tsx
│   │   ├── MainMenuScreen.tsx
│   │   ├── InspectionScreen.tsx        # Pantalla central de inspección/despacho
│   │   ├── DispatchFlowScreens.tsx     # Cola booking + cola contenedores
│   │   ├── PtiFlowScreens.tsx
│   │   ├── OperationalModuleScreens.tsx
│   │   ├── ReeferHubScreen.tsx
│   │   ├── ReeferInspectionListScreen.tsx
│   │   ├── AddDamageScreen.tsx
│   │   └── picklists.ts / productOptions.ts
│   ├── services/            # Servicios de datos (mock / API)
│   │   ├── inspectionService.ts
│   │   ├── dispatchService.ts
│   │   └── mediaCapture.ts
│   ├── types/               # Tipos TypeScript (domain, dispatch, media)
│   └── utils/               # Almacenamiento local, slots de evidencia
├── tsconfig.json
└── package.json
```

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npx expo start --web` | Ejecutar en navegador |
| `npx expo start` | Iniciar Metro con QR para dispositivo |
| `npx expo start --tunnel` | Metro con tunnel (redes diferentes) |
| `npx tsc --noEmit` | Verificar tipos TypeScript |

## Generar APK / Build

Para generar un build de producción se usa [EAS Build](https://docs.expo.dev/build/introduction/):

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

## Notas para desarrolladores

- **Datos mock**: Mientras `DATA_MODE` en `src/config/env.ts` sea `'mock'`, la app usa datos locales sin backend.
- **Fotos/Video**: En web se simula con `expo-image-picker`; en dispositivo usa la cámara real.
- **Sin backend requerido**: Todo funciona offline con datos demo para desarrollo y revisión de UI.

## Tecnologías

- React Native 0.81 + Expo SDK 54
- TypeScript 5.9
- React Navigation 7 (Native Stack)
- expo-image-picker, expo-av, expo-font
- react-native-svg (firma y dibujo)
