// Plano de trabalho visual: uma grelha dourada translúcida à altura da camada
// ativa, para as crianças verem onde os blocos vão pousar.

import * as THREE from 'three';

export function createLayerPlane(scene, size) {
  const group = new THREE.Group();
  group.visible = false;

  const geo = new THREE.PlaneGeometry(size.x, size.z);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd83d,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(geo, mat);
  quad.rotation.x = -Math.PI / 2;
  quad.position.set(size.x / 2, 0, size.z / 2);
  group.add(quad);

  const grid = new THREE.GridHelper(size.x, size.x, 0xd8a900, 0xd8a900);
  grid.position.set(size.x / 2, 0.005, size.z / 2);
  grid.material.opacity = 0.45;
  grid.material.transparent = true;
  group.add(grid);

  scene.add(group);

  function update({ active, y }) {
    group.visible = active;
    group.position.y = y + 0.02;
  }

  return { update };
}
