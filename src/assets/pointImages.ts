import type { ImageSourcePropType } from 'react-native';

import type { AppProfileId } from '../auth/types';

/**
 * Imágenes de referencia (dibujo del contenedor con el punto resaltado) para
 * cada punto de inspección. Se usan en la cabecera de cada tarjeta de punto y
 * en el bloque "Front Panel" (Reefer y Dry).
 *
 * Reglas:
 * - `tf` (T-Floor / Plywood) cambia entre RFS 1 (Reefer = T-Floor) y RFS 3
 *   (Dry = Plywood).
 * - `fp` (Front Panel del FrontPanelBlock RFS 1) usa la imagen Reefer.
 * - `fpR3` (Front Panel sólo de RFS 3) usa la imagen Dry.
 */
const IMAGES = {
  rp: require('../../assets/inspection-points/right-panel.png'),
  lp: require('../../assets/inspection-points/left-panel.png'),
  tFloor: require('../../assets/inspection-points/t-floor.png'),
  plywood: require('../../assets/inspection-points/plywood.png'),
  sub: require('../../assets/inspection-points/subfloor.png'),
  door: require('../../assets/inspection-points/door-panel.png'),
  roof: require('../../assets/inspection-points/roof-panel.png'),
  fpReefer: require('../../assets/inspection-points/front-panel-reefer.png'),
  fpDry: require('../../assets/inspection-points/front-panel-dry.png'),
} as const;

export function getPointImage(
  pointId: string,
  profile: AppProfileId | null,
): ImageSourcePropType | null {
  switch (pointId) {
    case 'rp':
      return IMAGES.rp;
    case 'lp':
      return IMAGES.lp;
    case 'tf':
      return profile === 'rfs3' ? IMAGES.plywood : IMAGES.tFloor;
    case 'sub':
      return IMAGES.sub;
    case 'door':
      return IMAGES.door;
    case 'roof':
      return IMAGES.roof;
    case 'fp':
      return IMAGES.fpReefer;
    case 'fpR3':
      return IMAGES.fpDry;
    default:
      return null;
  }
}
