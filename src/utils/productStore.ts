/**
 * Mini-almacén en memoria + sessionStorage para asociar un código de
 * contenedor con el producto seleccionado durante la inspección.
 *
 * El visual de despacho (RFS 3 / Dry) consume este valor en modo solo lectura.
 */

const KEY_PREFIX = 'rfs_inspection_product_v1_';
const memory = new Map<string, string>();

function normalizeKey(containerCode: string): string {
  return containerCode.trim().toUpperCase();
}

function readWeb(key: string): string {
  try {
    if (typeof globalThis.sessionStorage === 'undefined') return '';
    return globalThis.sessionStorage.getItem(`${KEY_PREFIX}${key}`) ?? '';
  } catch {
    return '';
  }
}

function writeWeb(key: string, product: string) {
  try {
    if (typeof globalThis.sessionStorage === 'undefined') return;
    if (!product) {
      globalThis.sessionStorage.removeItem(`${KEY_PREFIX}${key}`);
      return;
    }
    globalThis.sessionStorage.setItem(`${KEY_PREFIX}${key}`, product);
  } catch {
    // modo privado / quota — ignorar.
  }
}

export function getContainerProduct(containerCode: string): string {
  if (!containerCode) return '';
  const key = normalizeKey(containerCode);
  if (memory.has(key)) return memory.get(key) ?? '';
  const fromWeb = readWeb(key);
  if (fromWeb) {
    memory.set(key, fromWeb);
    return fromWeb;
  }
  return '';
}

export function setContainerProduct(containerCode: string, product: string) {
  if (!containerCode) return;
  const key = normalizeKey(containerCode);
  const value = product.trim();
  if (!value) {
    memory.delete(key);
  } else {
    memory.set(key, value);
  }
  writeWeb(key, value);
}
