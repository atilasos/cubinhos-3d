import * as THREE from 'three';
import { contentBounds } from './views.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const top = Math.PI / 2 - 0.0001;
const views = {
  front: [0, 0.001],
  back: [Math.PI, 0.001],
  left: [Math.PI / 2, 0.001],
  right: [-Math.PI / 2, 0.001],
  top: [0, top],
};

export function createControls(camera, canvas, model, invalidate) {
  let enabled = true,
    moving = false,
    drag = null;
  let yaw, pitch, distance;
  const target = new THREE.Vector3();
  function apply() {
    if (!enabled) return;
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw).add(target);
    camera.lookAt(target);
    const shift = innerWidth <= 700 && innerHeight > 570 ? 20 : 0;
    camera.setViewOffset(
      canvas.clientWidth,
      canvas.clientHeight,
      shift,
      0,
      canvas.clientWidth,
      canvas.clientHeight,
    );
    camera.updateMatrixWorld();
    invalidate();
  }
  function home() {
    if (!enabled) return;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    const bounds = contentBounds(model);
    const { min, max } = bounds ?? { min: { x: 0, y: 0, z: 0 }, max: { x: 31, y: 0, z: 31 } };
    target.set((min.x + max.x + 1) / 2, 0, (min.z + max.z + 1) / 2);
    // Nas torres o centro visual é mais alto do que nas ilhas largas.
    const tall = max.y - min.y + 1;
    target.y = min.y + tall * clamp(0.53 - (0.35 * Math.max(max.x - min.x, max.z - min.z)) / tall, 0.28, 0.5);
    yaw = 0.59;
    pitch = bounds ? 0.48 : 0.83;
    const width = (max.x - min.x + 1) * 0.84 + (max.z - min.z + 1) * 0.56;
    const height = width * Math.sin(pitch) + (max.y - min.y + 1) * Math.cos(pitch);
    distance = Math.max(
      19,
      (width * (innerWidth <= 700 ? 2.5 : 2.65)) / camera.aspect,
      height * (bounds ? 2.28 : 3.1),
    );
    // Garante que também cabem as extremidades de obras altas ou assimétricas.
    distance = Math.max(distance, tall * 2.85);
    apply();
  }
  home();
  const zoom = (scale) => {
    distance = clamp(distance * scale, 5, 320);
    apply();
  };
  const pan = (dx, dy) => {
    const speed = (distance * 0.51) / canvas.clientHeight;
    const right = new THREE.Vector3(),
      up = new THREE.Vector3();
    camera.matrixWorld.extractBasis(right, up, new THREE.Vector3());
    target
      .addScaledVector(right, -dx * speed)
      .addScaledVector(up, dy * speed)
      .clampScalar(-12, 44);
  };
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled || !(e.button === 2 || e.button === 1 || moving) || !e.isPrimary) return;
    drag = e;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.clientX,
      dy = e.clientY - drag.clientY;
    if (e.shiftKey || e.buttons === 4) pan(dx, dy);
    else {
      yaw -= dx * 0.008;
      pitch = clamp(pitch + dy * 0.008, 0.06, top);
    }
    drag = e;
    apply();
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (enabled) zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.025 : 0.0013), -0.4, 0.4)));
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    if (
      !enabled ||
      e.target.closest('input,textarea,select,button') ||
      document.querySelector('.mc-dialog:not(.hidden)')
    )
      return;
    if (e.code === 'Space') {
      e.preventDefault();
      home();
    }
    if (['PageUp', 'PageDown'].includes(e.code)) {
      target.y = clamp(target.y + (e.code === 'PageUp' ? 2 : -2), 0, 32);
      apply();
    }
  });
  return {
    home,
    zoom,
    setView(name) {
      [yaw, pitch] = views[name];
      apply();
    },
    setMoving(flag) {
      moving = flag;
      canvas.classList.toggle('moving', flag);
    },
    isMoving: () => moving || !!drag,
    setEnabled(flag) {
      enabled = flag;
      drag = null;
      if (!flag) camera.clearViewOffset();
      camera.fov = flag ? 28 : 70;
      camera.updateProjectionMatrix();
      apply();
    },
  };
}

export function attachViewCube(controls, container) {
  container.querySelector('[data-home]').onclick = controls.home;
  container.querySelector('[data-in]').onclick = () => controls.zoom(0.8);
  container.querySelector('[data-out]').onclick = () => controls.zoom(1.25);
  container
    .querySelectorAll('[data-view]')
    .forEach((btn) => (btn.onclick = () => controls.setView(btn.dataset.view)));
}
