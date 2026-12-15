import * as THREE from 'three';
import { ATLASES } from './atlas.js';

// Carrega os 3 atlas PNG uma vez. Cada textura fica com NearestFilter
// (pixel-art preservado), SRGBColorSpace e mipmaps para vistas distantes.
export async function loadBlockAtlases(loader = new THREE.TextureLoader()) {
  const entries = await Promise.all(
    Object.entries(ATLASES).map(async ([key, meta]) => {
      const tex = await loader.loadAsync(meta.path);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestMipmapLinearFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      return [key, tex];
    }),
  );
  return Object.fromEntries(entries);
}
