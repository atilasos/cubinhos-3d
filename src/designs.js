import { createModel, setVoxel } from './model.js';

// Peças em coordenadas locais. A origem de cada carimbo é o centro da base.
function design(draw) {
  const cells = new Map();
  function put(x, y, z, name) {
    const key = [x, y, z].join(',');
    if (name) cells.set(key, [x, y, z, 'minecraft:' + name]);
    else cells.delete(key);
  }
  function box(x, y, z, w, h, d, name) {
    for (let i = x; i < x + w; i++)
      for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) put(i, j, k, name);
  }
  function add(piece, x, y, z) {
    for (const [i, j, k, id] of piece) put(x + i, y + j, z + k, id.slice(10));
  }
  draw({ put, box, add });
  return [...cells.values()];
}

const log = 'oak_log',
  leaves = 'oak_leaves',
  boards = 'oak_planks',
  glass = 'light_blue_stained_glass';
const red = 'red_concrete',
  white = 'white_concrete',
  yellow = 'yellow_concrete';
const stone = 'cobblestone',
  grass = 'grass_block';

function tree(tall, crown) {
  return design(({ put, box }) => {
    box(0, 0, 0, 1, tall, 1, log);
    for (let y = 0; y < 4; y++) {
      const r = y > 1 ? 1 : 2;
      for (let x = -r; x <= r; x++)
        for (let z = -r; z <= r; z++) {
          if (Math.abs(x) + Math.abs(z) > [3, 4, 2, 1][y]) continue;
          put(x, tall + y, z, crown);
        }
    }
  });
}
const oak = tree(3, leaves);
const pine = design(({ box, put }) => {
  box(0, 0, 0, 1, 2, 1, log);
  for (const [i, r] of [2, 2, 1, 2, 1, 1, 0].entries()) {
    for (let x = -r; x <= r; x++)
      for (let z = -r; z <= r; z++)
        if (Math.abs(x) + Math.abs(z) <= [3, 2, 2, 3, 2, 1, 0][i]) put(x, i + 2, z, leaves);
  }
});
const heart = design(({ put }) => {
  ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'].forEach((row, i) =>
    [...row].forEach((c, j) => {
      if (c === '#') put(j - 3, 5 - i, 0, red);
    }),
  );
});
const flower = design(({ box, put }) => {
  box(0, 0, 0, 1, 3, 1, 'lime_concrete');
  put(-1, 1, 0, leaves);
  put(1, 0, 0, leaves);
  for (const [x, y] of [
    [0, 2],
    [0, 4],
    [-1, 3],
    [1, 3],
  ])
    put(x, y, 0, 'pink_wool');
  put(0, 3, 0, yellow);
});
const lamp = design(({ box, put }) => {
  box(0, 0, 0, 1, 3, 1, log);
  put(0, 3, 0, 'glowstone');
  put(0, 4, 0, 'deepslate_bricks');
});
const arch = design(({ box }) => {
  for (const x of [-2, 2]) box(x, 0, 0, 1, 4, 1, stone);
  box(-1, 4, 0, 3, 1, 1, stone);
  box(0, 5, 0, 1, 1, 1, 'gold_block');
});
const hut = design(({ box, put }) => {
  for (const z of [-3, 3]) box(-4, 0, z, 9, 5, 1, white);
  for (const x of [-4, 4]) {
    box(x, 0, -3, 1, 5, 7, boards);
    box(x, 1, -1, 1, 2, 3, glass);
    for (const z of [-3, 3]) box(x, 0, z, 1, 5, 1, log);
  }
  for (const x of [-3, 2]) {
    box(x, 1, 3, 2, 2, 1, glass);
    box(x, 0, 4, 2, 1, 1, leaves);
    box(x, 1, -3, 2, 2, 1, glass);
  }
  box(-3, 4, 3, 7, 1, 1, log);
  box(-1, 0, 3, 3, 4, 1, boards);
  box(0, 0, 3, 1, 3, 1, null);
  put(0, 3, 3, 'glowstone');
  for (let i = 0; i <= 5; i++) {
    const r = 5 - i;
    for (const x of [-r, r]) box(x, 4 + i, -4, 1, 1, 9, red);
    if (i && r) for (const z of [-3, 3]) box(1 - r, 4 + i, z, 2 * r - 1, 1, 1, white);
  }
  box(0, 5, 3, 1, 2, 1, glass);
  put(0, 7, 3, log);
  box(2, 7, -2, 1, 4, 2, stone);
  box(2, 11, -2, 1, 1, 2, 'deepslate_bricks');
  box(-3, 0, -2, 7, 1, 5, boards);
  box(0, 0, 2, 1, 1, 1, null);
});

export const stamps = [
  ['Carvalho', oak],
  ['Pinheiro', pine],
  ['Cerejeira', tree(3, 'pink_wool')],
  ['Coração', heart],
  ['Flor', flower],
  ['Candeeiro', lamp],
  ['Arco', arch],
  ['Casa', hut],
];

const cottage = design(({ put, box, add }) => {
  for (let x = -10; x <= 10; x++)
    for (let z = -8; z <= 8; z++) {
      if (Math.abs(x) + Math.abs(z) > 16) continue;
      put(x, 0, z, 'dirt');
      put(x, 1, z, grass);
    }
  add(hut, -1, 2, -1);
  add(tree(4, leaves), -8, 2, 0);
  add(pine, 6, 2, -5);
  add(oak, 8, 2, 1);
  for (let z = 3; z <= 8; z++) {
    const x = z < 5 ? -1 : z < 7 ? 0 : 1;
    box(x - 1, 1, z, 3, 1, 1, boards);
    if (z !== 3) put(x + (z % 2 ? -1 : 1), 1, z, z % 2 ? 'sand' : 'oak_planks');
  }
  for (let z = 3; z <= 6; z++) box(z === 3 || z === 6 ? 5 : 4, 1, z, z === 3 || z === 6 ? 3 : 5, 1, 1, glass);
  for (const [x, z] of [
    [-8, 4],
    [-7, 4],
    [-7, 5],
    [-5, 6],
    [3, 3],
    [8, 6],
    [9, 5],
    [5, -1],
  ])
    put(x, 2, z, leaves);
  for (const [x, z, c] of [
    [-7, 4, yellow],
    [-5, 6, red],
    [3, 3, yellow],
    [8, 6, red],
    [-8, 4, 'pink_wool'],
  ])
    put(x, 3, z, c);
});

const fort = design(({ put, box }) => {
  for (const a of [-5, 5]) {
    box(a, 0, -5, 1, 4, 11, 'stone');
    box(-5, 0, a, 11, 4, 1, 'stone');
    for (let i = -4; i <= 4; i += 2) {
      put(a, 4, i, stone);
      put(i, 4, a, stone);
    }
    for (const b of [-5, 5]) {
      box(a - 1, 0, b - 1, 3, 7, 3, stone);
      box(a, 0, b, 1, 6, 1, null);
      for (const x of [-1, 1]) for (const z of [-1, 1]) put(a + x, 7, b + z, stone);
      box(a, 7, b, 1, 4, 1, log);
      box(a + 1, 9, b, 2, 2, 1, 'blue_wool');
    }
  }
  box(-1, 0, 5, 3, 3, 1, null);
  put(0, 3, 5, 'gold_block');
});
const rocket = design(({ put, box }) => {
  for (let y = 2; y <= 10; y++)
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++)
        if (Math.abs(x) + Math.abs(z) <= 3) put(x, y, z, y === 3 || y === 10 ? red : white);
  for (const s of [-1, 1]) {
    box(s * 3, 0, -1, 1, 5, 3, red);
    box(-1, 0, s * 3, 3, 5, 1, red);
  }
  box(-1, 11, -1, 3, 2, 3, red);
  put(0, 13, 0, red);
  box(-1, 6, 2, 3, 3, 1, 'blue_concrete');
  put(0, 7, 2, 'diamond_block');
  box(-1, 0, -1, 3, 2, 3, 'orange_concrete');
});
const bot = design(({ put, box }) => {
  for (const s of [-1, 1]) {
    box(s * 2 - 1, 0, -1, 3, 2, 3, 'cyan_concrete');
    box(s * 4, 3, 0, 1, 3, 1, 'diamond_block');
    box(s * 4, 2, 0, 1, 1, 1, red);
  }
  box(-2, 2, -1, 5, 4, 3, 'light_blue_concrete');
  box(-1, 4, 2, 3, 1, 1, red);
  put(0, 3, 2, red);
  box(-3, 6, -2, 7, 5, 5, 'diamond_block');
  box(-2, 7, 2, 5, 3, 1, 'black_concrete');
  for (const x of [-1, 1]) put(x, 8, 2, 'sea_lantern');
  put(0, 11, 0, log);
  put(0, 12, 0, yellow);
});

export const templates = [
  ['Mundo vazio', []],
  ['Casa da Floresta', cottage],
  ['Castelo Azul', fort],
  ['Foguetão', rocket],
  ['Robô Pixel', bot],
  ['Coração', heart],
];

export function designModel(piece) {
  const model = createModel();
  for (const [x, y, z, id] of piece) setVoxel(model, model.size.x / 2 + x, y, model.size.z / 2 + z, id);
  return model;
}

export function newDesign(index) {
  return designModel(templates[index][1]);
}
