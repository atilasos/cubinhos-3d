import * as THREE from 'three';

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 500);
  const sun = new THREE.DirectionalLight(0xfff6df, 2.45);
  sun.position.set(-14, 60, 48);
  sun.target.position.set(16, 3, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, bottom: -26, top: 26, near: 1, far: 120 });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00015;
  scene.add(new THREE.HemisphereLight(0xfffcff, 0xd7e3ff, 1.94), sun, sun.target);

  const floor = new THREE.Group();
  scene.add(floor);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf4fcff,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  const grid = new THREE.GridHelper(32, 32, 0x3175b5, 0x569bd0);
  grid.material.transparent = true;
  grid.material.opacity = 0.6;
  grid.position.y = 0.002;
  floor.add(plane, grid);
  floor.position.set(16, -0.008, 16);

  const ticks = new Set();
  let dirty = true,
    lastTime = performance.now();
  function invalidate() {
    dirty = true;
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    invalidate();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  function loop(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    for (const tick of ticks) tick(dt);
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return { scene, camera, floor, invalidate, addTick: (fn) => ticks.add(fn) };
}
