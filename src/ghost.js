import * as THREE from 'three';
import { blockColor } from './blocks.js';

export function createGhost(scene) {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.02, 1.02, 1.02),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false }),
    32 * 32 * 32,
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04)),
    new THREE.LineBasicMaterial(),
  );
  border.visible = false;
  scene.add(border);
  function show(cells, block, erase = false) {
    mesh.count = cells.length;
    mesh.visible = mesh.count > 0;
    const matrix = new THREE.Matrix4(),
      color = new THREE.Color();
    cells.forEach(([x, y, z, id], i) => {
      mesh.setMatrixAt(i, matrix.makeTranslation(x + 0.5, y + 0.5, z + 0.5));
      mesh.setColorAt(i, color.set(erase ? '#ff3030' : blockColor(id ?? block)));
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
