// Modo jogo: voo em primeira pessoa com Pointer Lock, como o modo criativo
// do Minecraft — rato olha, WASD move, Espaço sobe, Shift desce, Esc sai.

import * as THREE from 'three';

const LOOK_SPEED = 0.0024;
const FLY_SPEED = 9;               // blocos por segundo
const PITCH_LIMIT = Math.PI / 2 - 0.05;
const PADDING = 8;                 // até onde se pode voar fora do mundo

// getSize é uma função: o tamanho do modelo pode mudar ao abrir/importar.
export function createFpControls(camera, canvas, { getSize, onEnter, onExit, onError }) {
  let enabled = false;
  let yaw = Math.PI / 4;
  let pitch = -0.15;
  let pos = null;   // criado no primeiro enter(), com o tamanho atual do mundo
  const keys = new Set();

  function ensurePos() {
    const size = getSize();
    if (!pos) pos = new THREE.Vector3(size.x / 2 + 10, 4.6, size.z / 2 + 10);
    pos.x = clamp(pos.x, -PADDING, size.x + PADDING);
    pos.y = clamp(pos.y, 0.6, size.y + PADDING);
    pos.z = clamp(pos.z, -PADDING, size.z + PADDING);
  }

  function enter() {
    ensurePos();
    try {
      const result = canvas.requestPointerLock();
      // Em Chrome moderno devolve uma promise que rejeita se o lock for negado.
      result?.catch?.(() => onError?.());
    } catch {
      onError?.();
    }
  }

  function exit() {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (locked && !enabled) {
      enabled = true;
      apply();
      onEnter?.();
    } else if (!locked && enabled) {
      enabled = false;
      keys.clear();
      onExit?.();
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!enabled) return;
    yaw -= e.movementX * LOOK_SPEED;
    pitch = clamp(pitch - e.movementY * LOOK_SPEED, -PITCH_LIMIT, PITCH_LIMIT);
    apply();
  });

  window.addEventListener('keydown', (e) => {
    if (!enabled) return;
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });
  window.addEventListener('blur', () => { keys.clear(); });

  // Chamado a cada frame pelo loop da cena.
  function tick(dt) {
    if (!enabled || dt <= 0) return;
    const step = FLY_SPEED * dt;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);   // frente no plano XZ
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);    // direita no plano XZ
    let mx = 0, my = 0, mz = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) { mx += fx; mz += fz; }
    if (keys.has('KeyS') || keys.has('ArrowDown')) { mx -= fx; mz -= fz; }
    if (keys.has('KeyD') || keys.has('ArrowRight')) { mx += rx; mz += rz; }
    if (keys.has('KeyA') || keys.has('ArrowLeft')) { mx -= rx; mz -= rz; }
    if (keys.has('Space')) my += 1;
    if (keys.has('ShiftLeft') || keys.has('ShiftRight')) my -= 1;
    if (!mx && !my && !mz) return;
    const size = getSize();
    const len = Math.hypot(mx, my, mz);
    pos.x = clamp(pos.x + (mx / len) * step, -PADDING, size.x + PADDING);
    pos.y = clamp(pos.y + (my / len) * step, 0.6, size.y + PADDING);
    pos.z = clamp(pos.z + (mz / len) * step, -PADDING, size.z + PADDING);
    apply();
  }

  function apply() {
    camera.position.copy(pos);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }

  // Raio a partir do centro do ecrã (direção do olhar).
  function getRay() {
    const cp = Math.cos(pitch);
    return {
      origin: pos.toArray(),
      dir: [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp],
    };
  }

  function isEnabled() { return enabled; }

  return { enter, exit, tick, getRay, isEnabled };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
