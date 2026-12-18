import * as THREE from 'three';
import { boxesFor } from './block-shapes.js';
import { blockColor, BLOCK_BY_ID } from './blocks.js';

export function createGhost(scene) {
  const geometry = new THREE.BoxGeometry(1.02, 1.02, 1.02);
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false });
  let mesh;
  function reserve(count) {
    if (mesh && mesh.instanceMatrix.count >= count) return;
    if (mesh) {
      scene.remove(mesh);
      mesh.dispose();
    }
    mesh = new THREE.InstancedMesh(geometry, material, THREE.MathUtils.ceilPowerOfTwo(Math.max(256, count)));
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  reserve(1);
  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04)),
    new THREE.LineBasicMaterial(),
  );
  border.visible = false;
  scene.add(border);
  function show(cells, block, erase = false) {
    // A peça individual mostra a sua orientação antes do clique. Pinceladas
    // grandes mantêm uma instância por célula, como o limite do terreno.
    const pieces = cells.length === 1 && !erase ? boxesFor(BLOCK_BY_ID[cells[0][3] ?? block]) : null;
    const count = pieces?.length ?? cells.length;
    reserve(count);
    mesh.count = count;
    mesh.visible = mesh.count > 0;
    const matrix = new THREE.Matrix4(),
      color = new THREE.Color();
    cells.forEach(([x, y, z, id], i) => {
      color.set(erase ? '#ff3030' : blockColor(id ?? block));
      if (pieces) {
        pieces.forEach(([a, b, c, d, e, f], j) => {
          matrix
            .makeScale(d - a, e - b, f - c)
            .setPosition(x + (a + d) / 2, y + (b + e) / 2, z + (c + f) / 2);
          mesh.setMatrixAt(j, matrix);
          mesh.setColorAt(j, color);
        });
      } else {
        mesh.setMatrixAt(i, matrix.makeTranslation(x + 0.5, y + 0.5, z + 0.5));
        mesh.setColorAt(i, color);
      }
      if (!i) border.position.set(x + 0.5, y + 0.5, z + 0.5);
    });
    border.visible = mesh.count === 1;
    border.material.color.set(erase ? 0xff1111 : 0xffffff);
    for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
      if (!attr || !mesh.count) continue;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, mesh.count * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
  return {
    show,
    hide() {
      mesh.visible = border.visible = false;
    },
  };
}
