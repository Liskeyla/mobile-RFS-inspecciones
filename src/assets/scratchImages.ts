import type { ImageSourcePropType } from 'react-native';

import type { ScratchSideKey } from '../components/ScratchInspectionModal';

type ScratchAsset = { source: ImageSourcePropType; width: number; height: number };

/**
 * Imágenes base para el "rayado de daños" (Inspección visual del contenedor).
 * El usuario dibuja encima usando la nomenclatura:
 *   H Hueco · C Corte · D Hendidura · B Doblado · F Fisura · S Manchado · M Faltante
 *
 * Las dimensiones reales se hardcodean aquí (las 3 imágenes son ~1588x672)
 * porque `Image.resolveAssetSource` no existe en `react-native-web`.
 */
const SCRATCH_IMAGES: Record<ScratchSideKey, ScratchAsset> = {
  izq: {
    source: require('../../assets/scratch/izquierda.png'),
    width: 1588,
    height: 672,
  },
  der: {
    source: require('../../assets/scratch/derecho.png'),
    width: 1588,
    height: 672,
  },
  puerta: {
    source: require('../../assets/scratch/puerta.png'),
    width: 1589,
    height: 672,
  },
};

export function getScratchImage(side: ScratchSideKey): ImageSourcePropType {
  return SCRATCH_IMAGES[side].source;
}

export function getScratchAspectRatio(side: ScratchSideKey): number {
  const a = SCRATCH_IMAGES[side];
  return a.width / a.height;
}
