import { boxesFor } from './block-shapes.js';
import { BLOCK_BY_ID } from './blocks.js';
import { ATLASES } from './atlas.js';

export const $ = (id) => document.getElementById(id);
export const icon = (name) => `<svg aria-hidden="true"><use href="./assets/icons.svg#${name}"/></svg>`;
export function icons() {
  document.querySelectorAll('i[data-icon]').forEach((i) => {
    i.outerHTML = icon(i.dataset.icon);
  });
  document.querySelectorAll('button[title]').forEach((b) => {
    if (!b.textContent.trim()) b.setAttribute('aria-label', b.title);
  });
}

let timer;
export function status(message) {
  $('status').textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => {
    $('status').textContent = '';
  }, 3500);
}

export function preview(cells, images, size = 300) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (!cells.length) return canvas;
  const points = cells.map(([x, y, z, id]) => [0.88 * (x - z), 0.43 * (x + z) - y, x + y + z, id]);
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const unit = (size - 4) / Math.max(maxX - minX + 1.76, maxY - minY + 1.86);
  ctx.translate(size / 2 - ((minX + maxX) * unit) / 2, size / 2 - ((minY + maxY) * unit) / 2);
  ctx.scale(unit, unit);
  for (const [x, y, , id] of points.sort((a, b) => a[2] - b[2])) {
    const block = BLOCK_BY_ID[id];
    const { cols, rows } = ATLASES[block.atlas];
    const img = images[block.atlas];
    const w = img.width / cols,
      h = img.height / rows;
    function face(cell, light, ...matrix) {
      ctx.save();
      ctx.translate(x, y);
      ctx.transform(...matrix);
      ctx.drawImage(img, cell.col * w, cell.row * h, w, h, -0.005, -0.005, 1.01, 1.01);
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 1, 1);
      ctx.restore();
    }
    for (const [a, b, c, d, e, f] of boxesFor(block)) {
      const w = d - a,
        h = e - b,
        depth = f - c;
      face(block, '#00123512', 0.88 * w, 0.43 * w, 0, h, 0.88 * (a - f), 0.43 * (a + f) - e + 0.07);
      face(block, '#09162e52', 0.88 * depth, -0.43 * depth, 0, h, 0.88 * (d - f), 0.43 * (d + f) - e + 0.07);
      face(
        block.faces?.top ?? block,
        '#fff2',
        0.88 * w,
        0.43 * w,
        -0.88 * depth,
        0.43 * depth,
        0.88 * (a - c),
        0.43 * (a + c) - e + 0.07,
      );
    }
  }
  return canvas;
}

export function createSounds() {
  let audio;
  function play(win = false) {
    if ($('sound').ariaPressed === 'false' || !window.AudioContext) return;
    audio ??= new AudioContext();
    for (const [i, f] of (win ? [523, 659, 784, 1047] : [340]).entries()) {
      const t = audio.currentTime + i * 0.095;
      const oscillator = audio.createOscillator(),
        gain = audio.createGain();
      oscillator.frequency.setValueAtTime(f, t);
      oscillator.frequency.exponentialRampToValueAtTime(win ? f : 125, t + 0.09);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (win ? 0.35 : 0.1));
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(t);
      oscillator.stop(t + 0.36);
    }
  }
  $('sound').onclick = () => {
    const off = $('sound').ariaPressed === 'true';
    $('sound').ariaPressed = String(!off);
    $('sound').innerHTML = icon(off ? 'volume-x' : 'volume-2');
    play();
  };
  return play;
}

export function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 60; i++) {
    const bit = document.createElement('span');
    bit.style.cssText = `pointer-events:none;position:fixed;z-index:25;top:-20px;left:${Math.random() * 100}%;width:11px;height:11px;background:hsl(${Math.random() * 360} 88% 57%)`;
    document.body.append(bit);
    bit.animate([{ transform: 'none' }, { transform: 'translate(40px,110vh) rotate(540deg)' }], {
      duration: 900 + Math.random() * 1100,
      delay: Math.random() * 360,
    }).onfinish = () => bit.remove();
  }
}
