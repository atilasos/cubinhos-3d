// Gera os atlas pixel-art (células 16×16) ao estilo Minecraft.
// Arte procedural original — não são as texturas oficiais da Mojang.
// Correr: node tools/generate-atlases.mjs   (escreve em assets/blocks/)

import { paletteBlocks } from '../src/blocks.js';
import { ATLASES } from '../src/atlas.js';
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CELL = 16;
const OUT = fileURLToPath(new URL('../assets/blocks/', import.meta.url));

// ── Codificador PNG mínimo (RGBA 8-bit, sem filtros) ─────────────────────────
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y += 1) {
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ── Cores ─────────────────────────────────────────────────────────────────────
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
const shade = (c, f) => [clamp8(c[0] * f), clamp8(c[1] * f), clamp8(c[2] * f)];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hashStr = (s) => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7);

// ── Atlas e pincel de célula ──────────────────────────────────────────────────
function makeAtlas(cols, rows) {
  return { cols, rows, w: cols * CELL, h: rows * CELL, data: Buffer.alloc(cols * CELL * rows * CELL * 4) };
}

function cellBrush(atlas, col, row, seedStr) {
  const rnd = mulberry32(hashStr(seedStr));
  const set = (x, y, c) => {
    if (x < 0 || y < 0 || x >= CELL || y >= CELL) return;
    const i = ((row * CELL + y) * atlas.w + (col * CELL + x)) * 4;
    atlas.data[i] = c[0]; atlas.data[i + 1] = c[1]; atlas.data[i + 2] = c[2]; atlas.data[i + 3] = 255;
  };
  return { set, rnd };
}

// ── Padrões base ──────────────────────────────────────────────────────────────
function fill(px, c) {
  for (let y = 0; y < CELL; y += 1) for (let x = 0; x < CELL; x += 1) px.set(x, y, c);
}

// Ruído granulado clássico: base + variantes espalhadas.
function speckle(px, base, variants, density = 0.5) {
  for (let y = 0; y < CELL; y += 2) {
    for (let x = 0; x < CELL; x += 2) {
      const color = px.rnd() < density ? variants[Math.floor(px.rnd() * variants.length)] : base;
      for (let v=0; v<2; v++) for (let u=0; u<2; u++) px.set(x+u,y+v,color);
    }
  }
}

// Moldura biselada (blocos minerais): claro em cima/esquerda, escuro em baixo/direita.
function bevelFrame(px, base) {
  const light = shade(base, 1.25);
  const dark = shade(base, 0.7);
  for (let i = 0; i < CELL; i += 1) {
    px.set(i, 0, light); px.set(0, i, light);
    px.set(i, CELL - 1, dark); px.set(CELL - 1, i, dark);
  }
  px.set(CELL - 1, 0, base); px.set(0, CELL - 1, base);
}

// Fissuras curtas (pedra, redstone).
function cracks(px, color, n = 3) {
  for (let k = 0; k < n; k += 1) {
    let x = Math.floor(px.rnd() * CELL);
    let y = Math.floor(px.rnd() * CELL);
    const len = 3 + Math.floor(px.rnd() * 4);
    for (let i = 0; i < len; i += 1) {
      px.set(x, y, color);
      x += px.rnd() < 0.6 ? 1 : 0;
      y += px.rnd() < 0.5 ? 1 : (px.rnd() < 0.3 ? -1 : 0);
    }
  }
}

// Tijolos com argamassa (deepslate bricks).
function bricks(px, base, variants, mortar, bw = 8, bh = 4) {
  speckle(px, base, variants, 0.4);
  for (let y = 0; y < CELL; y += 1) {
    const rowIdx = Math.floor(y / bh);
    const offset = (rowIdx % 2) * (bw / 2);
    for (let x = 0; x < CELL; x += 1) {
      if (y % bh === bh - 1 || (x + offset) % bw === bw - 1) px.set(x, y, mortar);
    }
  }
}

// Tábuas horizontais com juntas e veios (planks).
function planks(px, base) {
  const seam = shade(base, 0.62);
  const joints = [5, 12, 2, 9];
  for (let y = 0; y < CELL; y += 1) {
    const plank = Math.floor(y / 4);
    const tone = shade(base, [1, 0.96, 1.05, 0.93][plank]);
    for (let x = 0; x < CELL; x += 1) {
      let c = px.rnd() < 0.07 ? shade(tone, 0.9) : tone;        // veio ligeiro
      if (y % 4 === 3) c = seam;                                // junta horizontal
      if (x === joints[plank] && y % 4 !== 3) c = seam;         // junta vertical
      px.set(x, y, c);
    }
  }
}

// Casca de tronco: estrias verticais.
function bark(px, base, rough = false) {
  const tones = [shade(base, 1.12), base, shade(base, 0.86), shade(base, 0.7)];
  for (let x = 0; x < CELL; x += 1) {
    let t = Math.floor(px.rnd() * tones.length);
    for (let y = 0; y < CELL; y += 1) {
      if (px.rnd() < (rough ? 0.3 : 0.15)) t = Math.floor(px.rnd() * tones.length);
      px.set(x, y, tones[t]);
    }
  }
}

// Topo de tronco: borda de casca + anéis de crescimento.
function logTop(px, barkColor, wood) {
  speckle(px, barkColor, [shade(barkColor, 0.85), shade(barkColor, 1.1)], 0.4);
  const rings = [
    { r: 5.5, c: shade(wood, 0.8) },
    { r: 3.2, c: shade(wood, 0.9) },
    { r: 1.2, c: shade(wood, 0.7) },
  ];
  for (let y = 2; y < CELL - 2; y += 1) {
    for (let x = 2; x < CELL - 2; x += 1) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      let c = shade(wood, 1 + (px.rnd() - 0.5) * 0.08);
      for (const ring of rings) if (Math.abs(d - ring.r) < 0.6) c = ring.c;
      px.set(x, y, c);
    }
  }
}

// Lado do bloco de relva: terra com banda verde recortada no topo.
function grassSide(px, dirtBase, dirtVars, greens) {
  speckle(px, dirtBase, dirtVars, 0.55);
  for (let x = 0; x < CELL; x += 1) {
    const depth = 3 + (px.rnd() < 0.45 ? 1 : 0) + (px.rnd() < 0.15 ? 1 : 0);
    for (let y = 0; y < depth; y += 1) {
      px.set(x, y, greens[Math.floor(px.rnd() * greens.length)]);
    }
    if (px.rnd() < 0.2) px.set(x, 5 + Math.floor(px.rnd() * 2), greens[0]); // raiz pendurada
  }
}

// Lã: trama diagonal suave.
function weave(px, base) {
  const light = shade(base, 1.08);
  const dark = shade(base, 0.9);
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      const k = (x + y) % 4;
      let c = k === 0 ? dark : k === 2 ? light : base;
      if (px.rnd() < 0.08) c = shade(c, 0.95);
      px.set(x, y, c);
    }
  }
}

// Vidro: quase liso, com moldura clara e brilho diagonal.
function glass(px, tint) {
  fill(px, tint);
  const frame = shade(tint, 1.3);
  const sheen = [255, 255, 255];
  for (let i = 0; i < CELL; i += 1) {
    px.set(i, 0, frame); px.set(i, CELL - 1, frame);
    px.set(0, i, frame); px.set(CELL - 1, i, frame);
  }
  for (let i = 2; i < 7; i += 1) px.set(i, 8 - i, sheen);
  for (let i = 6; i < 10; i += 1) px.set(i + 3, 15 - i, shade(tint, 1.2));
}

// Facetas de cristal (ametista, esmeralda).
function facets(px, base) {
  const light = shade(base, 1.2);
  const dark = shade(base, 0.75);
  speckle(px, base, [shade(base, 1.05), shade(base, 0.92)], 0.35);
  for (let k = 0; k < 4; k += 1) {
    const cx = 2 + Math.floor(px.rnd() * 11);
    const cy = 2 + Math.floor(px.rnd() * 11);
    const s = 2 + Math.floor(px.rnd() * 2);
    for (let i = 0; i < s; i += 1) {
      for (let j = 0; j <= i; j += 1) {
        px.set(cx + j, cy + i, light);
        px.set(cx + j + 1, cy + i + 1, dark);
      }
    }
  }
}

// Manchas luminosas (glowstone).
function blotches(px, base, bright, brighter) {
  speckle(px, base, [shade(base, 0.9), shade(base, 1.08)], 0.4);
  for (let k = 0; k < 5; k += 1) {
    const cx = 1 + Math.floor(px.rnd() * 13);
    const cy = 1 + Math.floor(px.rnd() * 13);
    for (let dy = 0; dy < 3; dy += 1) {
      for (let dx = 0; dx < 3; dx += 1) {
        if (px.rnd() < 0.8) px.set(cx + dx, cy + dy, bright);
      }
    }
    px.set(cx + 1, cy + 1, brighter);
  }
}

// ── Definição dos atlas ───────────────────────────────────────────────────────
const GREENS = [hex('#83c843'), hex('#93d349'), hex('#79bf3f'), hex('#70b736')];
const DIRT = hex('#a46741');
const DIRT_VARS = [hex('#7a5539'), hex('#96704f'), hex('#6e4c33')];
const OAK = hex('#885032');
const BIRCH = hex('#e2ddca');
const DARKOAK = hex('#3d2b18');

const NATURAL = {
  cols: 4, rows: 6, file: 'atlas-natural.png',
  cells: {
    'grass-top': [0, 0, (px) => speckle(px, GREENS[0], GREENS.slice(1), 0.55)],
    'grass-side': [1, 0, (px) => grassSide(px, DIRT, DIRT_VARS, GREENS)],
    'dirt': [2, 0, (px) => { speckle(px, DIRT, DIRT_VARS, 0.55); cracks(px, hex('#5f4128'), 2); }],
    'sand': [3, 0, (px) => { speckle(px, hex('#d9c47a'), [hex('#e3d18d'), hex('#cbb469'), hex('#c0a95f')], 0.5); }],
    'snow': [0, 1, (px) => speckle(px, hex('#f4f8fb'), [hex('#ffffff'), hex('#e6edf3')], 0.35)],
    'ice': [1, 1, (px) => { speckle(px, hex('#9bd6ff'), [hex('#b3e1ff'), hex('#8ac8f4')], 0.3); cracks(px, hex('#d8f1ff'), 3); }],
    'clay': [2, 1, (px) => speckle(px, hex('#a2a7b4'), [hex('#949aa8'), hex('#b0b5c0'), hex('#9aa0ae')], 0.45)],
    'stone': [3, 1, (px) => { speckle(px, hex('#7d7d7d'), [hex('#878787'), hex('#717171'), hex('#8e8e8e')], 0.45); cracks(px, hex('#5c5c5c'), 3); }],
    'cobblestone': [0, 2, (px) => {
      speckle(px, hex('#6f6f6f'), [hex('#7d7d7d'), hex('#616161'), hex('#8a8a8a')], 0.5);
      // pedras arredondadas: argamassa em curvas horizontais e verticais com jitter
      for (const yBase of [4, 10]) {
        for (let x = 0; x < CELL; x += 1) px.set(x, yBase + (x % 5 === 0 ? 1 : 0), hex('#4e4e4e'));
      }
      for (const xBase of [5, 11]) {
        for (let y = 0; y < CELL; y += 1) px.set(xBase + (y % 4 === 0 ? 1 : 0), y, hex('#4e4e4e'));
      }
    }],
    'gravel': [1, 2, (px) => speckle(px, hex('#857f78'), [hex('#948d85'), hex('#6f6862'), hex('#a09890'), hex('#5d564f')], 0.65)],
    'mud': [2, 2, (px) => { speckle(px, hex('#4a3a2c'), [hex('#3a2e26'), hex('#57443a'), hex('#2e241d')], 0.55); }],
    'birch-side': [3, 2, (px) => {
      bark(px, BIRCH);
      for (let k = 0; k < 4; k += 1) {
        const y = 1 + Math.floor(px.rnd() * 13);
        const x = Math.floor(px.rnd() * 12);
        const w = 2 + Math.floor(px.rnd() * 3);
        for (let i = 0; i < w; i += 1) px.set(x + i, y, hex('#2b2b23'));
      }
    }],
    'oak-side': [0, 3, (px) => bark(px, OAK)],
    'darkoak-side': [1, 3, (px) => bark(px, DARKOAK)],
    'planks': [2, 3, (px) => planks(px, hex('#d89d53'))],
    'oak-bark': [3, 3, (px) => bark(px, shade(OAK, 0.85), true)],
    'leaves': [0, 4, (px) => {
      speckle(px, hex('#4da52d'), [hex('#5ab931'), hex('#369127'), hex('#6ac538')], 0.7);
      for (let k = 0; k < 7; k += 1) px.set(Math.floor(px.rnd() * CELL), Math.floor(px.rnd() * CELL), hex('#308132'));
    }],
    'oak-top': [1, 4, (px) => logTop(px, OAK, hex('#b08d55'))],
    'birch-top': [2, 4, (px) => logTop(px, BIRCH, hex('#d6c194'))],
    'darkoak-top': [3, 4, (px) => logTop(px, DARKOAK, hex('#6e4f2f'))],
    // Fila 5: reserva para blocos futuros (preenchida com pedra neutra).
    'spare-0': [0, 5, (px) => speckle(px, hex('#7d7d7d'), [hex('#717171')], 0.3)],
    'spare-1': [1, 5, (px) => speckle(px, hex('#7d7d7d'), [hex('#717171')], 0.3)],
    'spare-2': [2, 5, (px) => speckle(px, hex('#7d7d7d'), [hex('#717171')], 0.3)],
    'spare-3': [3, 5, (px) => speckle(px, hex('#7d7d7d'), [hex('#717171')], 0.3)],
  },
};

// Concrete (liso) e wool (trama), 16 cores cada, na ordem atual de blocks.js.
const COLOR_GRID = [
  ['white', '#f2f3f3'], ['light_gray', '#8e8e86'], ['gray', '#43474b'], ['black', '#141519'],
  ['brown', '#603b1f'], ['red', '#ea3935'], ['orange', '#e06101'], ['yellow', '#f0af15'],
  ['lime', '#5ea918'], ['green', '#495b24'], ['cyan', '#157788'], ['light_blue', '#2389c6'],
  ['blue', '#2c2e8f'], ['purple', '#641f9c'], ['magenta', '#a9309f'], ['pink', '#d5658e'],
];
const WOOL_GRID = [
  ['white', '#e9ecec'], ['light_gray', '#8d8d87'], ['gray', '#3e4447'], ['black', '#1d1f23'],
  ['brown', '#724728'], ['red', '#a12722'], ['orange', '#f07613'], ['yellow', '#f8c628'],
  ['lime', '#70b919'], ['green', '#556e2c'], ['cyan', '#178691'], ['light_blue', '#3aa8db'],
  ['blue', '#35399d'], ['purple', '#7b2bb2'], ['magenta', '#c64fbd'], ['pink', '#ed8dac'],
];

const COLOR = {
  cols: 8, rows: 4, file: 'atlas-cor.png',
  cells: Object.fromEntries([
    ...COLOR_GRID.map(([name, c], i) => [
      `concrete-${name}`,
      [i % 8, Math.floor(i / 8), (px) => speckle(px, hex(c), [shade(hex(c), 0.95), shade(hex(c), 1.05)], 0.25)],
    ]),
    ...WOOL_GRID.map(([name, c], i) => [
      `wool-${name}`,
      [i % 8, 2 + Math.floor(i / 8), (px) => weave(px, hex(c))],
    ]),
  ]),
};

const SPECIAL = {
  cols: 4, rows: 4, file: 'atlas-especial.png',
  cells: {
    'glass': [0, 0, (px) => glass(px, hex('#d3ecf8'))],
    'lb-glass': [1, 0, (px) => glass(px, hex('#54c8fa'))],
    'gold': [2, 0, (px) => { speckle(px, hex('#f0c53a'), [hex('#f8d963'), hex('#dbb02c')], 0.35); bevelFrame(px, hex('#f0c53a')); px.set(7, 7, hex('#fdf0a8')); px.set(8, 8, hex('#fdf0a8')); }],
    'iron': [3, 0, (px) => { speckle(px, hex('#d8d8d8'), [hex('#e4e4e4'), hex('#c8c8c8')], 0.3); bevelFrame(px, hex('#d8d8d8')); }],
    'diamond': [0, 1, (px) => { speckle(px, hex('#63d6cf'), [hex('#83e6de'), hex('#4cbfb9'), hex('#a9f2ec')], 0.4); bevelFrame(px, hex('#63d6cf')); }],
    'emerald': [1, 1, (px) => { facets(px, hex('#2ecc71')); bevelFrame(px, hex('#2ecc71')); }],
    'lapis': [2, 1, (px) => {
      speckle(px, hex('#274fa8'), [hex('#1e3f8c'), hex('#3560bd')], 0.5);
      for (let k = 0; k < 5; k += 1) px.set(Math.floor(px.rnd() * CELL), Math.floor(px.rnd() * CELL), hex('#c9a53f'));
    }],
    'amethyst': [3, 1, (px) => facets(px, hex('#8561c5'))],
    'glowstone': [0, 2, (px) => blotches(px, hex('#8a6a3a'), hex('#f4b93c'), hex('#ffe084'))],
    'sea-lantern': [1, 2, (px) => {
      speckle(px, hex('#bce6df'), [hex('#a9d8cf'), hex('#cdf0e9')], 0.4);
      for (let y = 5; y < 11; y += 1) for (let x = 5; x < 11; x += 1) px.set(x, y, hex('#e8fffb'));
      for (let i = 6; i < 10; i += 1) { px.set(i, 6, hex('#ffffff')); px.set(i, 9, hex('#ffffff')); }
    }],
    'quartz': [2, 2, (px) => {
      speckle(px, hex('#eee7dc'), [hex('#f6f0e6'), hex('#e2d8c8')], 0.3);
      for (const x of [4, 11]) for (let y = 0; y < CELL; y += 1) { if (px.rnd() < 0.5) px.set(x, y, hex('#ded2be')); }
    }],
    'copper': [3, 2, (px) => { speckle(px, hex('#c87534'), [hex('#d98a45'), hex('#b26429'), hex('#a55a24')], 0.5); cracks(px, hex('#8f4d1e'), 2); }],
    'obsidian': [0, 3, (px) => {
      speckle(px, hex('#1a1024'), [hex('#241536'), hex('#120a1a')], 0.4);
      cracks(px, hex('#3a2452'), 3);
      for (let k = 0; k < 3; k += 1) px.set(Math.floor(px.rnd() * CELL), Math.floor(px.rnd() * CELL), hex('#52356e'));
    }],
    'redstone': [1, 3, (px) => { speckle(px, hex('#a52121'), [hex('#b62c2c'), hex('#8e1a1a')], 0.4); cracks(px, hex('#6f1010'), 3); px.set(5, 5, hex('#ff5f52')); px.set(10, 9, hex('#ff5f52')); bevelFrame(px, hex('#a52121')); }],
    'smooth-quartz': [2, 3, (px) => speckle(px, hex('#ece4d3'), [hex('#f2ecdd'), hex('#e5dbc8')], 0.2)],
    'deepslate-bricks': [3, 3, (px) => bricks(px, hex('#3d3d43'), [hex('#46464d'), hex('#34343a')], hex('#26262b'))],
  },
};

// ── Geração ───────────────────────────────────────────────────────────────────
// Texturas simplificadas e determinísticas para o catálogo alargado.
function paintBedrock(px,block) {
  const k=block.id.slice(10), base=hex(block.color);
  const light=shade(base,1.14),dark=shade(base,.78),outline=shade(base,.5);
  const rect=(x,y,w,h,c)=>{
    for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++) px.set(i,j,c);
  };
  if (k.includes('glass')) return glass(px,base);
  if (/_log$|_wood$|_stem$|hyphae$/.test(k)) return bark(px,base);
  if (/brick|stonebrick|cobblestone|^stone_stairs/.test(k)) {
    const cobble=/cobblestone|^stone_stairs/.test(k);
    const stone=k.startsWith('mossy')?hex('#83857e'):base;
    bricks(px,stone,[shade(stone,.85),shade(stone,1.12)],shade(stone,.65),cobble?4:8,4);
    if(k.startsWith('mossy')) for(let i=0;i<19;i++) rect(Math.floor(px.rnd()*16),Math.floor(px.rnd()*16),2,2,px.rnd()<.5?dark:base);
    if(k.startsWith('cracked')) cracks(px,outline,6);
    return;
  }
  if (/shelf|chest|planks|door|fence|sign|ladder|crafting|barrel|oak|spruce|birch|jungle|bamboo|cherry|mangrove|acacia|poplar/.test(k) && !/leaves|sapling/.test(k)) planks(px,base);
  else speckle(px,base,[dark,light],.48);
  if(k.includes('bookshelf')) {
    const books=['#b64434','#e2a72b','#295086','#549056','#f0d7b4'].map(hex);
    for(const y of [1,9]) {
      rect(0,y,16,6,outline);
      for(let x=1;x<15;x+=2) {
        rect(x,y,2,6,books[Math.floor(px.rnd()*5)]);
        rect(x,y+1,1,1,hex('#ffe7b0'));
      }
    }
  } else if (k.endsWith('chest')) {
    bevelFrame(px,base);rect(0,5,16,2,outline);rect(6,4,4,5,hex('#e2e5e6'));
  } else if (/door|^crafting_table$/.test(k)) {
    bevelFrame(px,base);
    for(const x of [2,9]) for(const y of [2,9]) {rect(x,y,5,5,outline);rect(x+1,y+1,4,4,dark);}
  } else if (/furnace|smoker|dispenser/.test(k)) {
    bevelFrame(px,base);rect(3,3,10,3,outline);rect(3,9,10,5,hex('#34333c'));
    if(k.startsWith('lit_')) rect(4,11,8,2,hex('#ffac46'));
  } else if (k.endsWith('_ore')) {
    const stone=hex(k.startsWith('deepslate')?'#434450':'#858587');
    speckle(px,stone,[shade(stone,.82),shade(stone,1.1)],.65);
    for(let i=0;i<10;i++) rect(Math.floor(px.rnd()*15),Math.floor(px.rnd()*15),2,2,base);
  } else if (/torch$/.test(k)) {
    rect(0,6,16,10,hex('#955231'));rect(0,0,16,3,hex('#fff49e'));
  } else if (/^element_|block$|copper|piston|lantern|shulker/.test(k)) bevelFrame(px,base);
}
const BEDROCK = {...ATLASES.bedrock,file:'atlas-bedrock.png',
  cells:Object.fromEntries(paletteBlocks().filter(b=>b.atlas==='bedrock').map(b=>[b.id,[b.col,b.row,px=>paintBedrock(px,b)]]))};

for (const spec of [NATURAL, COLOR, SPECIAL, BEDROCK]) {
  const atlas = makeAtlas(spec.cols, spec.rows);
  for (const [name, [col, row, painter]] of Object.entries(spec.cells)) {
    painter(cellBrush(atlas, col, row, name));
  }
  const png = encodePng(atlas.w, atlas.h, atlas.data);
  writeFileSync(OUT + spec.file, png);
  console.log(`${spec.file}: ${atlas.w}×${atlas.h} (${Object.keys(spec.cells).length} células, ${png.length} bytes)`);
}
