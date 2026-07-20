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
  ComplementaryServicesScreen,
  LightTestDetailScreen,
  OperativeQueueScreen,
  WaterTestDetailScreen,
  WaterTestQueueScreen,
  ServicePhotoResultScreen,
  ServicePhotoSearchScreen,
} from '../screens/OperationalModuleScreens';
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
