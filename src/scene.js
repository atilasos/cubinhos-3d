import * as THREE from 'three';

export function createScene(canvas, size) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 1200);
  const sun = new THREE.DirectionalLight(0xfff6df, 2.45);
  const cx = size.x / 2,
    cz = size.z / 2;
  sun.target.position.set(cx, size.y / 2, cz);
  sun.position.copy(sun.target.position).add(new THREE.Vector3(-30, 57, 32));
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  const reach = Math.ceil(Math.hypot(size.x, size.y, size.z) / 2);
  Object.assign(sun.shadow.camera, {
    left: -reach,
    right: reach,
    bottom: -reach,
    top: reach,
    near: 1,
    far: 135,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00015;
  scene.add(new THREE.HemisphereLight(0xfffcff, 0xd7e3ff, 1.94), sun, sun.target);

  const floor = new THREE.Group();
  scene.add(floor);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(size.x, size.z),
    new THREE.MeshBasicMaterial({
      color: 0xf4fcff,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  const grid = new THREE.GridHelper(size.x, size.x, 0x3175b5, 0x569bd0);
  grid.material.transparent = true;
  grid.material.opacity = 0.6;
  grid.position.y = 0.002;
  floor.add(plane, grid);
  floor.position.set(cx, -0.008, cz);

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
