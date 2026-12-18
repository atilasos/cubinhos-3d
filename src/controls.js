import * as THREE from 'three';
import { castRay } from './raycaster.js';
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

export function createControls(camera, canvas, model, invalidate, rayOptions) {
  let enabled = true,
    moving = false,
    drag = null;
  let yaw, pitch, distance, overview;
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
  function home(entire = false) {
    if (!enabled) return;
    overview = entire;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    const bounds = entire ? null : contentBounds(model);
    const { min, max } = bounds ?? {
      min: { x: 0, y: 0, z: 0 },
      max: { x: model.size.x - 1, y: 0, z: model.size.z - 1 },
    };
    target.set((min.x + max.x + 1) / 2, 0, (min.z + max.z + 1) / 2);
    // Nas torres o centro visual é mais alto do que nas ilhas largas.
    const tall = max.y - min.y + 1;
    target.y = min.y + tall * clamp(0.53 - (0.35 * Math.max(max.x - min.x, max.z - min.z)) / tall, 0.28, 0.5);
    yaw = 0.59;
    pitch = bounds ? 0.48 : 0.83;
    const dx = max.x - min.x + 1,
      dz = max.z - min.z + 1;
    const width = dx * Math.cos(yaw) + dz * Math.sin(yaw);
    // O canto mais próximo da base pode ficar por baixo da paleta
    // em obras largas e baixas. Reservar espaço para a perspetiva.
    const near = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / 2;
    const below = target.y - min.y;
    const down = near * Math.sin(pitch) + below * Math.cos(pitch);
    const toward = near * Math.cos(pitch) - below * Math.sin(pitch);
    const fitBase = toward + down / (0.78 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const height = width * Math.sin(pitch) + (max.y - min.y + 1) * Math.cos(pitch);
    distance = Math.max(
      19,
      (width * (innerWidth <= 700 ? 2.5 : 2.65)) / camera.aspect,
      height * (bounds ? 2.28 : 3.1),
    );
    // Garante que também cabem as extremidades de obras altas ou assimétricas.
    distance = Math.max(distance, tall * 2.85, fitBase);
    apply();
  }
  home();
  const zoom = (scale, event) => {
    const next = clamp(distance * scale, 5, 960);
    if (event) {
      // Mantém a célula apontada debaixo do rato mesmo nos cantos do terreno.
      const rect = canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(
        new THREE.Vector2(
          (2 * (event.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (event.clientY - rect.top)) / rect.height,
        ),
        camera,
      );
      const { origin, direction } = ray.ray;
      const hit = castRay(model, { origin: origin.toArray(), dir: direction.toArray() }, rayOptions());
      if (hit)
        target
          .lerp(ray.ray.at(hit.distance, new THREE.Vector3()), 1 - next / distance)
          .clampScalar(-12, model.size.x + 12);
    }
    distance = next;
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
      .clampScalar(-12, model.size.x + 12);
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
      if (enabled) zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.025 : 0.0013), -0.4, 0.4)), e);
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
      target.y = clamp(target.y + (e.code === 'PageUp' ? 2 : -2), 0, model.size.y);
      apply();
    }
  });
  return {
    home,
    zoom,
    setView(name) {
      if (name === 'world') return home(true);
      [yaw, pitch] = views[name];
      apply();
    },
    setMoving(flag) {
      moving = flag;
      canvas.classList.toggle('moving', flag);
    },
    overview: () => overview,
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
  container.querySelector('[data-home]').onclick = () => controls.home();
  container.querySelector('[data-in]').onclick = () => controls.zoom(0.8);
  container.querySelector('[data-out]').onclick = () => controls.zoom(1.25);
  container
    .querySelectorAll('[data-view]')
    .forEach((btn) => (btn.onclick = () => controls.setView(btn.dataset.view)));
}
