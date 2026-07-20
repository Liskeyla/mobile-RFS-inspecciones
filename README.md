# Mobile RFS Inspecciones

Aplicación móvil para gestión de inspecciones de contenedores refrigerados y dry, desarrollada con **React Native + Expo (SDK 54)**.

## Funcionalidades principales

- **Inspección Gate In / Gate Out** — Registro fotográfico de 7/8 puntos estructurales, panel frontal, máquina, tapas, video general.
- **Despacho** — Cola por booking (evacuación) y cola de contenedores. Configuración de máquina (seteo), cancelar seteo/despacho, daños y servicios Gate In, fotos de lavado.
- **PTI Reefer** — Inicio, registro, estimación, seteo de temperatura, estanqueidad, post-repair.
- **Prueba Interna / Prueba Externa** — Flujos separados de video (luz / agua), borradores y envío al reporte DMS.
- **Módulos operativos** — Fotografía de servicios, servicios complementarios.
- **Rayado (Scratch)** — Dibujo libre sobre lados izquierdo, derecho y puerta.
- **Sellos** — Registro fotográfico de sellos con tipo (plástico, metal, cable, botón).
- **Firma digital** del chofer.
- **Internacionalización** — Español / Inglés.
- **Perfiles demo** — RFS 1 (Reefer) y RFS 3 (Dry) con datos mock.

---

## Novedades (Mejoras Prueba de Luz) — para adaptar al desarrollo

Esta sección resume lo **nuevo o cambiado** respecto a la versión anterior del repo, pensado para que el desarrollador integre o porte el comportamiento a su código productivo.

### 1. Menú principal: Prueba Interna y Prueba Externa

| Antes | Ahora |
|---|---|
| Un mosaico genérico de “prueba de luz” / módulos | Dos entradas claras: **Prueba Interna** y **Prueba Externa** |

- Claves i18n: `menu.tile.pruebaLuz` → «Prueba Interna», `menu.tile.pruebaAgua` → «Prueba Externa».
- Navegación en `AppNavigator`: colas y pantallas de detalle propias para cada flujo.
- `MainMenuScreen`: `moduleFlow: 'pruebaLuz' | 'pruebaAgua'`.
- **Prueba Externa** visible en perfil Dry (RFS 3); ajustar visibilidad según reglas de negocio reales.

### 2. Flujo de captura (módulos)

Archivos clave:

- `src/screens/OperationalModuleScreens.tsx` — colas + detalle Interna/Externa
- `src/components/prueba/VideoCaptureBlock.tsx`
- `src/components/prueba/VideoRecorderModal.tsx`
- `src/lib/encodeVideoWithWatermark.ts`
- `src/services/pruebaModuloDraftStore.ts`
- `src/services/pruebaAguaExternaStore.ts`
- `src/types/pruebaVideo.ts`

Comportamiento a portar:

- Grabación / selección de **video** con marca de agua (usuario, contenedor, fecha).
- Toggle de **agua interna** en ambos flujos cuando aplique.
- Dos acciones en el pie:
  - **Guardar y Continuar** — guarda borrador local (no envía al reporte).
  - **Confirmar Prueba** — envía al reporte (demo / mock hacia DMS).
- Aviso si hay trabajo en paralelo entre Interna y Externa sobre el mismo contenedor.

### 3. Despacho: panel de estado Prueba Interna

Archivos clave:

- `src/components/PruebaLuzDespachoPanel.tsx`
- `src/services/pruebaLuzDespachoService.ts`
- `src/services/pruebaLuzDespachoMock.ts`
- Integración en `InspectionScreen` / flujo despacho

Estados demo: `SIN_PRUEBA` | `PENDIENTE` | `APROBADO` | `RECHAZADO`.

| Acción | Comportamiento actual |
|---|---|
| **Solicitar revisión** | Solo con estado `PENDIENTE` (notifica / marca revisión en oficina, mock). |
| **Revalidar** | Refresca el estado desde el servicio (mock). **No** abre grabación de video en despacho. |
| Bloqueo | Si no está `APROBADO`, no se puede confirmar el despacho. |
| Rechazo | Texto corto: el contenedor vuelve a la cola de Prueba Interna/Externa; usar Revalidar cuando esté lista. |

> **Importante para integración:** se eliminó del UI de despacho el botón «Grabar nueva Prueba Interna». La nueva prueba se hace en las colas del menú (Interna/Externa), no dentro del despacho.

### 4. Confirmación de despacho / inspección

- En despacho, el CTA de cierre usa el flujo de **Confirmar inspección** (envío del despacho), alineado con i18n `insp.confirmar.*`.
- En módulos de prueba, el CTA de envío es **Confirmar Prueba** (`insp.confirmarPrueba.*` / `insp.btn.confirmarPrueba`).

### 5. Dependencias nuevas relevantes

En `package.json` se agregaron (entre otras) capacidades de cámara/video usadas por el módulo de prueba:

- `expo-camera`
- `expo-av` (ya existente; se usa más en captura/reproducción)

Tras clonar: `npm install`.

### 6. Cómo probar rápido (demo)

1. Login `RFS 1` / `RFS 1` (o `RFS 3` para ver Prueba Externa en menú Dry).
2. Menú → **Prueba Interna**: grabar video → Guardar y Continuar o Confirmar Prueba.
3. Menú → **Prueba Externa** (RFS 3): mismo patrón con agua externa.
4. Despacho → abrir un contenedor con producto que requiera luz → ver panel de estado; probar Revalidar / Solicitar revisión según mock.

Datos mock de despacho: `src/services/pruebaLuzDespachoMock.ts`.

### 7. Puntos de integración sugeridos (backend real)

| Mock actual | Sustituir por |
|---|---|
| `pruebaLuzDespachoService` + `*Mock` | API DMS: estado por contenedor, histórico, solicitar revisión, revalidar |
| `pruebaModuloDraftStore` | Persistencia servidor o sync offline → online |
| Upload de video | Endpoint de evidencias (mismo contrato que DMS web) |
| `DATA_MODE` en `src/config/env.ts` | `'api'` cuando exista backend |

---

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
| `RFS 3` | `RFS 3` | Dry (RFS 3) — sin campos de máquina/seteo; incluye Prueba Externa |

> También acepta variantes: `RFS1`, `rfs 1`, `rfs3`, etc.

## Estructura del proyecto

```
├── App.tsx
├── index.ts
├── app.json
├── assets/
├── src/
│   ├── auth/
│   ├── assets/
│   ├── components/
│   │   ├── DispatchDespachoPanel.tsx
│   │   ├── PruebaLuzDespachoPanel.tsx   # NUEVO — estado prueba en despacho
│   │   ├── prueba/                      # NUEVO — captura / recorder de video
│   │   │   ├── VideoCaptureBlock.tsx
│   │   │   └── VideoRecorderModal.tsx
│   │   └── ...
│   ├── config/env.ts                    # DATA_MODE: mock | api
│   ├── i18n/
│   ├── lib/
│   │   └── encodeVideoWithWatermark.ts  # NUEVO
│   ├── navigation/AppNavigator.tsx
│   ├── screens/
│   │   ├── MainMenuScreen.tsx           # Prueba Interna / Externa
│   │   ├── OperationalModuleScreens.tsx # Flujos de prueba + Guardar/Confirmar
│   │   ├── InspectionScreen.tsx
│   │   ├── DispatchFlowScreens.tsx
│   │   └── ...
│   ├── services/
│   │   ├── pruebaLuzDespachoService.ts  # NUEVO
│   │   ├── pruebaLuzDespachoMock.ts     # NUEVO
│   │   ├── pruebaModuloDraftStore.ts    # NUEVO
│   │   ├── pruebaAguaExternaStore.ts    # NUEVO
│   │   └── ...
│   ├── types/pruebaVideo.ts             # NUEVO
│   └── utils/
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
- **Fotos/Video**: En web se simula con picker; en dispositivo usa cámara (`expo-camera` / `expo-image-picker`).
- **Sin backend requerido**: Todo funciona offline con datos demo para desarrollo y revisión de UI.
- **Companion web DMS**: el reporte de oficina (columnas Interno/Externo/Juntos, PDF, video combinado) vive en el repo de mejoras DMS; este repo es solo la app móvil.

## Tecnologías

- React Native 0.81 + Expo SDK 54
- TypeScript 5.9
- React Navigation 7 (Native Stack)
- expo-image-picker, expo-camera, expo-av, expo-font
- react-native-svg (firma y dibujo)
