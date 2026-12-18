import * as THREE from 'three';
import { BLOCK_BY_ID } from './blocks.js';
import { boxesFor, shapeOf, cube } from './block-shapes.js';
import { ATLASES } from './atlas.js';

// Só as faces expostas chegam à GPU. Uma geometria por zona e atlas, com sombra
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
  const side = 16;
  const tiles = new Map();
  const materials = Object.fromEntries(
    Object.entries(atlases).map(([key, map]) => [
      key,
      new THREE.MeshLambertMaterial({ map, vertexColors: true }),
    ]),
  );

  function rebuild(model, maxY = Infinity) {
    for (let x = 0; x < model.size.x; x += side)
      for (let z = 0; z < model.size.z; z += side) buildTile(model, maxY, x, z);
  }

  function update(model, changes, maxY = Infinity) {
    const { size } = model;
    const dirty = new Set();
    // Um bloco também altera a luz dos cantos de vizinhos diagonais.
    for (const { x, z } of changes) {
      for (let i = Math.floor((x - 1) / side); i <= Math.floor((x + 1) / side); i++)
        for (let k = Math.floor((z - 1) / side); k <= Math.floor((z + 1) / side); k++)
          if (i >= 0 && k >= 0 && i * side < size.x && k * side < size.z)
            dirty.add(i * side * size.z + k * side);
    }
    for (const key of dirty) buildTile(model, maxY, Math.floor(key / size.z), key % size.z);
  }

  function buildTile({ size, cells }, maxY, left, back) {
    const key = left * size.z + back;
    if (!tiles.has(key)) tiles.set(key, {});
    const meshes = tiles.get(key);
    const groups = {};
    for (const atlas in materials)
      groups[atlas] = { position: [], normal: [], uv: [], color: [], indices: [] };
    const right = Math.min(left + side, size.x),
      front = Math.min(back + side, size.z);
    const sx = size.y * size.z,
      sy = size.z;
    const top = Math.min(maxY, size.y - 1);
    function occupied(x, y, z) {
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
    function solid(x, y, z) {
      return occupied(x, y, z) && !shapeOf(BLOCK_BY_ID[cells[x * sx + y * sy + z]]);
    }
    for (let x = left; x < right; x++)
      for (let y = 0; y <= top; y++)
        for (let z = back; z < front; z++) {
          const block = BLOCK_BY_ID[cells[x * sx + y * sy + z]];
          if (!block?.atlas) continue;
          const g = groups[block.atlas];
          const { cols, rows } = ATLASES[block.atlas];
          const pieces = boxesFor(block, (dx, dz) => occupied(x + dx, y, z + dz));
          for (const part of pieces)
            for (const [n, u, v] of faces) {
              const a = x + n[0],
                b = y + n[1],
                c = z + n[2];
              const axis = n[0] ? 0 : n[1] ? 1 : 2;
              const outer = n[axis] > 0 ? part[axis + 3] === 1 : part[axis] === 0;
              if (outer && solid(a, b, c)) continue;
              const pole = block.states?.pillar_axis;
              const end = n[pole === 'x' ? 0 : pole === 'z' ? 2 : 1];
              const { col, row } = block.faces?.[end === 1 ? 'top' : end === -1 ? 'bottom' : 'side'] ?? block;
              const start = g.position.length / 3;
              for (const [i, j] of corners) {
                const dx = i * u[0],
                  dy = i * u[1],
                  dz = i * u[2],
                  ex = j * v[0],
                  ey = j * v[1],
                  ez = j * v[2];
                const px = part[n[0] + dx + ex > 0 ? 3 : 0],
                  py = part[n[1] + dy + ey > 0 ? 4 : 1],
                  pz = part[n[2] + dz + ez > 0 ? 5 : 2];
                g.position.push(x + px, y + py, z + pz);
                g.normal.push(...n);
                const tu = u[0] * (px - 0.5) + u[1] * (py - 0.5) + u[2] * (pz - 0.5);
                const tv = v[0] * (px - 0.5) + v[1] * (py - 0.5) + v[2] * (pz - 0.5);
                g.uv.push((col + 0.5 + tu * 0.998) / cols, 1 - (row + 0.5 - tv * 0.998) / rows);
                const shade =
                  part !== cube
                    ? 1
                    : 1 -
                      0.18 * (solid(a + dx, b + dy, c + dz) + solid(a + ex, b + ey, c + ez)) -
                      0.1 * solid(a + dx + ex, b + dy + ey, c + dz + ez);
                g.color.push(shade, shade, shade);
              }
              g.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
            }
        }
    for (const [atlas, { indices, ...attributes }] of Object.entries(groups)) {
      const existing = meshes[atlas];
      existing?.geometry.dispose();
      if (!indices.length) {
        if (existing) scene.remove(existing);
        delete meshes[atlas];
        continue;
      }
      const geo = new THREE.BufferGeometry();
      for (const [name, data] of Object.entries(attributes))
        geo.setAttribute(name, new THREE.Float32BufferAttribute(data, name === 'uv' ? 2 : 3));
      geo.setIndex(indices);
      if (existing) existing.geometry = geo;
      else {
        const mesh = new THREE.Mesh(geo, materials[atlas]);
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
        meshes[atlas] = mesh;
      }
    }
  }
  return { rebuild, update };
}
