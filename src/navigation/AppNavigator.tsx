import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AddDamageScreen } from '../screens/AddDamageScreen';
import { InspectionScreen } from '../screens/InspectionScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MainMenuHeaderRight, MainMenuScreen } from '../screens/MainMenuScreen';
import { ModuloScreen } from '../screens/ModuloScreen';
import {
  PtiInicioColaScreen,
  PtiInicioDetalleScreen,
  PtiPlaceholderScreen,
  PtiRegistroColaScreen,
  PtiRegistroDetalleScreen,
} from '../screens/PtiFlowScreens';
import {
  PtiEstimacionAgregarDanoScreen,
  PtiEstimacionColaScreen,
  PtiEstimacionDetalleScreen,
  PtiEstimacionVerDanosScreen,
  PtiEstimacionVerFotosScreen,
} from '../screens/PtiEstimacionScreens';
import {
  PtiPostRepairInicioColaScreen,
  PtiPostRepairInicioDetalleScreen,
  PtiPostRepairRegistroColaScreen,
  PtiPostRepairRegistroDetalleScreen,
} from '../screens/PtiPostRepairScreens';
import {
  LightTestDetailScreen,
  OperativeQueueScreen,
  WaterTestDetailScreen,
  WaterTestQueueScreen,
  ServicePhotoResultScreen,
  ServicePhotoSearchScreen,
} from '../screens/OperationalModuleScreens';
import { ComplementaryServicesScreen } from '../screens/complementary/ComplementaryServicesScreen';
import { GpsHubScreen } from '../screens/gps/GpsHubScreen';
import { GpsContainersScreen } from '../screens/gps/GpsContainersScreen';
import { GpsModemsScreen } from '../screens/gps/GpsModemsScreen';
import { GpsWarrantyScreen } from '../screens/gps/GpsWarrantyScreen';
import { GpsOperacionesScreen } from '../screens/gps/GpsOperacionesScreen';
import { GpsRevisionScreen } from '../screens/gps/GpsRevisionScreen';
import { GpsRevisionDetalleScreen } from '../screens/gps/GpsRevisionDetalleScreen';
import { GpsVerificacionFisicaScreen } from '../screens/gps/GpsVerificacionFisicaScreen';
import { GpsReparacionGlobeTrackerScreen } from '../screens/gps/GpsReparacionGlobeTrackerScreen';
import { GpsInstalacionScreen } from '../screens/gps/GpsInstalacionScreen';
import { GpsInstalacionAsistenteScreen } from '../screens/gps/GpsInstalacionAsistenteScreen';
import { GpsRepairsScreen } from '../screens/gps/GpsRepairsScreen';
import { GpsRepairDetailScreen } from '../screens/gps/GpsRepairDetailScreen';
import { GpsCreateRepairScreen } from '../screens/gps/GpsCreateRepairScreen';
import type { AppProfileId } from '../auth/types';
import { ReeferHubScreen } from '../screens/ReeferHubScreen';
import { ReeferInspectionListScreen } from '../screens/ReeferInspectionListScreen';
import {
  DispatchBookingQueueScreen,
  DispatchContainerQueueScreen,
} from '../screens/DispatchFlowScreens';

export type ReeferBackupMode = 'despacho' | 'inspeccion';

export type AppendedDamage = { id: string; summary: string; photoUri?: string };

export type RootStackParamList = {
  Login: undefined;
  MenuPrincipal: undefined;
  InspeccionesDry: { backupMode?: ReeferBackupMode; queueLabel?: string } | undefined;
  Inspeccion: {
    containerCode: string;
    backupMode?: ReeferBackupMode;
    appendedDamage?: AppendedDamage;
    /** Perfil demo fijado al abrir la pantalla (fallback si el contexto pierde el perfil en web). */
    demoProfile?: AppProfileId;
    /** Producto del booking / cola (solo lectura en panel despacho). */
    dispatchProducto?: string;
    dispatchTipoRefrigerado?: string;
    dispatchBooking?: string;
    dispatchSeteoStatus?: 'EJECUTADO' | 'SIN_SETEO';
  };
  DespachoBookingCola: undefined;
  DespachoContenedorCola: { bookingId?: string } | undefined;
  AgregarDaño: { containerCode?: string; backupMode?: ReeferBackupMode; demoProfile?: AppProfileId } | undefined;
  Modulo: { title: string };
  ModuloReefer: undefined;
  PtiInicioCola: undefined;
  PtiRegistroCola: undefined;
  PtiInicioDetalle: { containerCode: string; shippingLine: string };
  PtiRegistroDetalle: { containerCode: string; shippingLine: string };
  PtiEstimacion: undefined;
  PtiEstimacionDetalle: { containerCode: string; shippingLine: string; colaTipo: 'pti-inicial' | 'pti-post-repair' };
  PtiEstimacionAgregarDano: { containerCode: string };
  PtiEstimacionVerDanos: { containerCode: string };
  PtiEstimacionVerFotos: { containerCode: string };
  PtiSeteoTemperatura: undefined;
  PtiEstanqueidad: undefined;
  PtiPostRepair: undefined;
  PtiPostRepairInicioCola: undefined;
  PtiPostRepairInicioDetalle: { containerCode: string; shippingLine: string };
  PtiPostRepairRegistroDetalle: { containerCode: string; shippingLine: string };
  ColaOperativosLuz: undefined;
  PruebaLuzDetalle: {
    containerCode: string;
    shippingLine: string;
    daysInStock: number;
    tipoContenedor?: string;
  };
  ColaOperativosAgua: undefined;
  PruebaAguaDetalle: {
    containerCode: string;
    shippingLine: string;
    daysInStock: number;
    tipoContenedor?: string;
  };
  FotoServiciosBuscar: undefined;
  FotoServiciosResultado: { query: string };
  ServiciosComplementarios: undefined;
  GpsHub: undefined;
  GpsContenedores: undefined;
  GpsModems: undefined;
  GpsDanadosGarantia: undefined;
  GpsOperaciones: undefined;
  GpsRevision: undefined;
  GpsRevisionDetalle: { revisionId: string; containerNumber: string };
  GpsVerificacionFisica: {
    revisionId: string;
    containerNumber: string;
    linea: string;
    tecnico: string;
    torre: string;
    maquina: string;
    marcaGps: string;
    modeloGps: string;
    modeloContenedor: string;
    softwareControlador: string;
    pnDispositivo: string;
    observaciones: string;
    modemSerial: string | null;
  };
  GpsReparacionGlobeTracker: {
    revisionId: string;
    containerNumber: string;
    linea: string;
    tecnico: string;
    torre: string;
    maquina: string;
    marcaGps: string;
    modeloGps: string;
    modeloContenedor: string;
    softwareControlador: string;
    pnDispositivo: string;
    observaciones: string;
    modemSerial: string | null;
    hallazgosVerificacion: string;
  };
  GpsInstalacion: undefined;
  GpsInstalacionAsistente: { installId: string; containerNumber: string };
  GpsReparaciones: undefined;
  GpsReparacionDetalle: { repairId: string };
  GpsCrearReparacion: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Login"
      screenOptions={{ headerTitleAlign: 'center' }}
    >
      <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="MenuPrincipal"
        component={MainMenuScreen}
        options={{
          title: 'Menú Principal',
          headerBackVisible: false,
          headerRight: () => <MainMenuHeaderRight />,
        }}
      />
      <Stack.Screen
        name="InspeccionesDry"
        component={ReeferInspectionListScreen}
        options={{ title: 'Inspecciones' }}
      />
      <Stack.Screen name="ModuloReefer" component={ReeferHubScreen} options={{ title: 'Módulo Reefer · PTI' }} />
      <Stack.Screen name="PtiInicioCola" component={PtiInicioColaScreen} options={{ title: 'Cola · Inicio PTI' }} />
      <Stack.Screen name="PtiRegistroCola" component={PtiRegistroColaScreen} options={{ title: 'Cola · Registro PTI' }} />
      <Stack.Screen name="PtiInicioDetalle" component={PtiInicioDetalleScreen} options={{ title: 'Inicio PTI' }} />
      <Stack.Screen name="PtiRegistroDetalle" component={PtiRegistroDetalleScreen} options={{ title: 'Registro PTI' }} />
      <Stack.Screen name="PtiEstimacion" component={PtiEstimacionColaScreen} options={{ title: 'Registro Estimación PTI' }} />
      <Stack.Screen name="PtiEstimacionDetalle" component={PtiEstimacionDetalleScreen} options={{ title: 'Registro Estimación PTI' }} />
      <Stack.Screen name="PtiEstimacionAgregarDano" component={PtiEstimacionAgregarDanoScreen} options={{ title: 'Información de Estimación' }} />
      <Stack.Screen name="PtiEstimacionVerDanos" component={PtiEstimacionVerDanosScreen} options={{ title: 'Daños registrados' }} />
      <Stack.Screen name="PtiEstimacionVerFotos" component={PtiEstimacionVerFotosScreen} options={{ title: 'Fotos PTI' }} />
      <Stack.Screen
        name="PtiSeteoTemperatura"
        component={PtiPlaceholderScreen}
        options={{ title: 'Seteo de temperatura' }}
      />
      <Stack.Screen name="PtiEstanqueidad" component={PtiPlaceholderScreen} options={{ title: 'Estanqueidad' }} />
      <Stack.Screen name="PtiPostRepairInicioCola" component={PtiPostRepairInicioColaScreen} options={{ title: 'Cola · Inicio Post Repair' }} />
      <Stack.Screen name="PtiPostRepairInicioDetalle" component={PtiPostRepairInicioDetalleScreen} options={{ title: 'Inicio PTI Post Repair' }} />
      <Stack.Screen name="PtiPostRepair" component={PtiPostRepairRegistroColaScreen} options={{ title: 'Cola · Registro Post Repair' }} />
      <Stack.Screen name="PtiPostRepairRegistroDetalle" component={PtiPostRepairRegistroDetalleScreen} options={{ title: 'Registro PTI Post Repair' }} />
      <Stack.Screen
        name="ColaOperativosLuz"
        component={OperativeQueueScreen}
        options={{ title: 'Prueba Interna — Cola' }}
      />
      <Stack.Screen name="PruebaLuzDetalle" component={LightTestDetailScreen} />
      <Stack.Screen
        name="ColaOperativosAgua"
        component={WaterTestQueueScreen}
        options={{ title: 'Prueba Externa — Cola' }}
      />
      <Stack.Screen name="PruebaAguaDetalle" component={WaterTestDetailScreen} />
      <Stack.Screen name="FotoServiciosBuscar" component={ServicePhotoSearchScreen} options={{ title: 'Fotografía de Servicios' }} />
      <Stack.Screen name="FotoServiciosResultado" component={ServicePhotoResultScreen} options={{ title: 'Fotografía de Servicios' }} />
      <Stack.Screen
        name="ServiciosComplementarios"
        component={ComplementaryServicesScreen}
        options={{ title: 'Servicios complementarios' }}
      />
      <Stack.Screen name="GpsHub" component={GpsHubScreen} options={{ title: 'Servicio de GPS' }} />
      <Stack.Screen
        name="GpsContenedores"
        component={GpsContainersScreen}
        options={{ title: 'Contenedores GPS' }}
      />
      <Stack.Screen
        name="GpsModems"
        component={GpsModemsScreen}
        options={{ title: 'Dispositivo Modem - GPS' }}
      />
      <Stack.Screen
        name="GpsDanadosGarantia"
        component={GpsWarrantyScreen}
        options={{ title: 'Dañados-Garantía' }}
      />
      <Stack.Screen
        name="GpsOperaciones"
        component={GpsOperacionesScreen}
        options={{ title: 'Operaciones GPS' }}
      />
      <Stack.Screen
        name="GpsRevision"
        component={GpsRevisionScreen}
        options={{ title: 'Revisión GPS' }}
      />
      <Stack.Screen
        name="GpsRevisionDetalle"
        component={GpsRevisionDetalleScreen}
        options={({ route }) => ({ title: route.params.containerNumber })}
      />
      <Stack.Screen
        name="GpsVerificacionFisica"
        component={GpsVerificacionFisicaScreen}
        options={{ title: 'Revisión · Verificación física' }}
      />
      <Stack.Screen
        name="GpsReparacionGlobeTracker"
        component={GpsReparacionGlobeTrackerScreen}
        options={{ title: 'Reparación GPS' }}
      />
      <Stack.Screen
        name="GpsInstalacion"
        component={GpsInstalacionScreen}
        options={{ title: 'Instalación GPS' }}
      />
      <Stack.Screen
        name="GpsInstalacionAsistente"
        component={GpsInstalacionAsistenteScreen}
        options={({ route }) => ({ title: route.params.containerNumber })}
      />
      <Stack.Screen
        name="GpsReparaciones"
        component={GpsRepairsScreen}
        options={{ title: 'Reparación GPS' }}
      />
      <Stack.Screen
        name="GpsReparacionDetalle"
        component={GpsRepairDetailScreen}
        options={{ title: 'Detalle Reparación' }}
      />
      <Stack.Screen
        name="GpsCrearReparacion"
        component={GpsCreateRepairScreen}
        options={{ title: 'Crear Reparación GPS' }}
      />
      <Stack.Screen
        name="DespachoBookingCola"
        component={DispatchBookingQueueScreen}
        options={{ title: 'Cola de Despacho' }}
      />
      <Stack.Screen
        name="DespachoContenedorCola"
        component={DispatchContainerQueueScreen}
        options={{ title: 'Cola de despacho de contenedores' }}
      />
      <Stack.Screen
        name="Inspeccion"
        component={InspectionScreen}
        options={{ title: 'Inspección' }}
      />
      <Stack.Screen name="AgregarDaño" component={AddDamageScreen} options={{ title: 'Agregar Daño' }} />
      <Stack.Screen
        name="Modulo"
        component={ModuloScreen}
        options={({ route }) => ({ title: route.params.title })}
      />
    </Stack.Navigator>
  );
}
