import * as THREE from 'three';
import { BLOCK_BY_ID } from './blocks.js';
import { ATLASES } from './atlas.js';

// Só as faces expostas chegam à GPU. Uma geometria por atlas, com sombra
// calculada nos cantos a partir dos três vizinhos exteriores a cada face.
const faces = [
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  [
    [-1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, -1],
  ],
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 0, -1],
    [-1, 0, 0],
    [0, 1, 0],
  ],
];
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

export function createVoxelMeshes(scene, atlases) {
  const meshes = {};
  for (const [key, map] of Object.entries(atlases)) {
    const mesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshLambertMaterial({ map, vertexColors: true }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    meshes[key] = mesh;
  }
  function rebuild({ size, cells }, maxY = Infinity) {
    const groups = {};
    for (const key in meshes) groups[key] = { position: [], normal: [], uv: [], color: [], indices: [] };
    const sx = size.y * size.z,
      sy = size.z;
    const top = Math.min(maxY, size.y - 1);
    function solid(x, y, z) {
      return (
        x >= 0 &&
        y >= 0 &&
        z >= 0 &&
        x < size.x &&
        y <= top &&
        z < size.z &&
        cells[x * sx + y * sy + z] !== 'minecraft:air'
      );
    }
    for (let x = 0; x < size.x; x++)
      for (let y = 0; y <= top; y++)
        for (let z = 0; z < size.z; z++) {
          const block = BLOCK_BY_ID[cells[x * sx + y * sy + z]];
          if (!block?.atlas) continue;
          const g = groups[block.atlas];
          const { cols, rows } = ATLASES[block.atlas];
          for (const [n, u, v] of faces) {
            const a = x + n[0],
              b = y + n[1],
              c = z + n[2];
            if (solid(a, b, c)) continue;
            const { col, row } = block.faces?.[n[1] === 1 ? 'top' : n[1] === -1 ? 'bottom' : 'side'] ?? block;
            const start = g.position.length / 3;
            for (const [i, j] of corners) {
              const dx = i * u[0],
                dy = i * u[1],
                dz = i * u[2],
                ex = j * v[0],
                ey = j * v[1],
                ez = j * v[2];
              g.position.push(
                (x + a + 1 + dx + ex) / 2,
                (y + b + 1 + dy + ey) / 2,
                (z + c + 1 + dz + ez) / 2,
              );
              g.normal.push(...n);
              g.uv.push((col + 0.5 + i * 0.499) / cols, 1 - (row + 0.5 - j * 0.499) / rows);
              const shade =
                1 -
                0.18 * (solid(a + dx, b + dy, c + dz) + solid(a + ex, b + ey, c + ez)) -
                0.1 * solid(a + dx + ex, b + dy + ey, c + dz + ez);
              g.color.push(shade, shade, shade);
            }
            g.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
          }
        }
    for (const [key, mesh] of Object.entries(meshes)) {
      const { indices, ...attributes } = groups[key];
      mesh.geometry.dispose();
      const geo = (mesh.geometry = new THREE.BufferGeometry());
      for (const [name, data] of Object.entries(attributes))
        geo.setAttribute(name, new THREE.Float32BufferAttribute(data, name === 'uv' ? 2 : 3));
      geo.setIndex(indices);
      mesh.visible = indices.length > 0;
    }
  }
  return { rebuild };
}
