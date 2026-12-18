// Caixas em unidades de um bloco [x0,y0,z0,x1,y1,z1]. A ausência de uma
// forma especial permite ao motor manter o caminho rápido dos cubos.
export const cube = [0, 0, 0, 1, 1, 1];
const cache = new WeakMap();
export function shapeOf(block) {
  if (!cache.has(block)) cache.set(block, buildShape(block.id.slice(10), block.states ?? {}));
  return cache.get(block);
}

function buildShape(k, s) {
  const box = (...coords) => [coords];
  if (k.endsWith('_stairs')) {
    const bottom = s.upside_down_bit ? 0.5 : 0;
    const top = 0.5 - bottom;
    const [x, z, r, f] = [
      [0.5, 0, 1, 1],
      [0, 0, 0.5, 1],
      [0, 0.5, 1, 1],
      [0, 0, 1, 0.5],
    ][s.weirdo_direction] ?? [0.5, 0, 1, 1];
    return [
      [0, bottom, 0, 1, bottom + 0.5, 1],
      [x, top, z, r, top + 0.5, f],
    ];
  }
  if (k.endsWith('_slab') && !k.includes('double')) {
    const y = s['minecraft:vertical_half'] === 'top' ? 0.5 : 0;
    return box(0, y, 0, 1, y + 0.5, 1);
  }
  if (/carpet$|pressure_plate$|rail$|redstone_wire$|^snow_layer$/.test(k)) return box(0, 0, 0, 1, 0.08, 1);
  if (k === 'bed' || k === 'straw_bed') return box(0, 0, 0, 1, 0.56, 1);
  if (k.endsWith('chest')) return box(0.04, 0, 0.04, 0.96, 0.88, 0.96);
  if (/^torch$|_torch$|candle$/.test(k)) return box(0.42, 0, 0.42, 0.58, 0.68, 0.58);
  if (/^short_grass$|^poppy$|flower$|^dandelion$|_sapling$/.test(k))
    return [
      [0.14, 0, 0.45, 0.86, 0.54, 0.55],
      [0.45, 0, 0.14, 0.55, 0.54, 0.86],
    ];
  if (k.endsWith('_fence') || k.endsWith('_wall') || k.endsWith('_pane') || k.endsWith('_bars'))
    return connected(k);
  if (k.endsWith('trapdoor') && !s.open_bit)
    return s.upside_down_bit ? box(0, 0.82, 0, 1, 1, 1) : box(0, 0, 0, 1, 0.18, 1);
  const facing =
    { south: 0, west: 1, north: 2, east: 3 }[s['minecraft:cardinal_direction']] ?? s.direction ?? 0;
  if (k.endsWith('_door') || k.endsWith('trapdoor') || k.endsWith('fence_gate')) {
    const angle = (facing + (s.open_bit && k.endsWith('_door') ? (s.door_hinge_bit ? 3 : 1) : 0)) % 4;
    if (k.endsWith('fence_gate'))
      return angle % 2 ? box(0.38, 0.23, 0, 0.62, 0.94, 1) : box(0, 0.23, 0.38, 1, 0.94, 0.62);
    return [
      [
        [0, 0, 0, 1, 1, 0.18],
        [0.82, 0, 0, 1, 1, 1],
        [0, 0, 0.82, 1, 1, 1],
        [0, 0, 0, 0.18, 1, 1],
      ][angle] ?? cube,
    ];
  }
  if (/ladder$|wall_sign$|_button$|^lever$/.test(k)) {
    const b = k.endsWith('button') || k === 'lever',
      a = b ? 0.34 : 0,
      y = b ? 0.37 : k.endsWith('sign') ? 0.24 : 0;
    return [
      [
        [a, 0.84, a, 1 - a, 1, 1 - a],
        [a, 0, a, 1 - a, 0.16, 1 - a],
        [a, y, 0.87, 1 - a, 1 - y, 1],
        [a, y, 0, 1 - a, 1 - y, 0.13],
        [0.87, y, a, 1, 1 - y, 1 - a],
        [0, y, a, 0.13, 1 - y, 1 - a],
      ][s.facing_direction] ?? [a, y, 0.43, 1 - a, 1 - y, 0.57],
    ];
  }
  return null;
}

function connected(k) {
  const fence = k.endsWith('_fence'),
    wall = k.endsWith('_wall');
  const radius = wall ? 0.25 : fence ? 0.13 : 0.065;
  const a = 0.5 - radius,
    b = 0.5 + radius;
  return (has = () => true) => {
    const pieces = [[a, 0, a, b, 1, b]];
    const t = fence ? 0.08 : radius;
    for (const [y, h] of fence
      ? [
          [0.34, 0.48],
          [0.7, 0.84],
        ]
      : [[0, wall ? 0.86 : 1]]) {
      if (has(-1, 0)) pieces.push([0, y, 0.5 - t, a, h, 0.5 + t]);
      if (has(1, 0)) pieces.push([b, y, 0.5 - t, 1, h, 0.5 + t]);
      if (has(0, -1)) pieces.push([0.5 - t, y, 0, 0.5 + t, h, a]);
      if (has(0, 1)) pieces.push([0.5 - t, y, b, 0.5 + t, h, 1]);
    }
    return pieces;
  };
}

export function boxesFor(block, has) {
  const shape = shapeOf(block);
  return typeof shape === 'function' ? shape(has) : (shape ?? [cube]);
}
