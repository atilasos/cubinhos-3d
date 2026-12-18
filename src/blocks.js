import { extendPalette } from './catalog.js';
const NATURE   = 'Natureza';
const WOOD     = 'Madeiras';
const STONE    = 'Pedra';
const CONCRETE = 'Cores fortes';
const WOOL     = 'Lãs suaves';
const GLASS    = 'Vidros e luz';
const SPECIAL  = 'Materiais especiais';

// Cores hex aproximadas para fallback de UI (badges, status).
// Texturas reais vêm dos atlas PNG — estas cores não geram texturas.
export const BLOCKS = [
  { id: 'minecraft:air', name: 'Ar', color: '#f8fafc', category: 'Sistema', empty: true },

  // ── Atlas natural (4×6, células 16×16 geradas por tools/generate-atlases.mjs) ──
  // `faces` define células por face (top/bottom/side) para blocos tipo Minecraft;
  // (col, row) continua a ser a célula principal (swatches, ghost, vistas laterais).
  { id: 'minecraft:grass_block',   name: 'Relva',         color: '#5b9b3a', category: NATURE, atlas: 'natural', col: 1, row: 0,
    faces: { top: { col: 0, row: 0 }, bottom: { col: 2, row: 0 }, side: { col: 1, row: 0 } } },
  { id: 'minecraft:dirt',          name: 'Terra',         color: '#866043', category: NATURE, atlas: 'natural', col: 2, row: 0 },
  { id: 'minecraft:sand',          name: 'Areia',         color: '#d9c47a', category: NATURE, atlas: 'natural', col: 3, row: 0 },
  { id: 'minecraft:snow',          name: 'Neve',          color: '#f7fbff', category: NATURE, atlas: 'natural', col: 0, row: 1 },
  { id: 'minecraft:ice',           name: 'Gelo',          color: '#9bd6ff', category: NATURE, atlas: 'natural', col: 1, row: 1 },
  { id: 'minecraft:clay',          name: 'Argila',        color: '#a7b0bd', category: NATURE, atlas: 'natural', col: 2, row: 1 },
  { id: 'minecraft:stone',         name: 'Pedra',         color: '#7d7d7d', category: STONE,  atlas: 'natural', col: 3, row: 1 },
  { id: 'minecraft:cobblestone',   name: 'Calçada',       color: '#6f6f6f', category: STONE,  atlas: 'natural', col: 0, row: 2 },
  { id: 'minecraft:gravel',        name: 'Cascalho',      color: '#857f78', category: NATURE, atlas: 'natural', col: 1, row: 2 },
  { id: 'minecraft:mud',           name: 'Lama',          color: '#3a2e26', category: NATURE, atlas: 'natural', col: 2, row: 2 },
  { id: 'minecraft:birch_log',     name: 'Tronco de bétula',  color: '#d6c17b', category: WOOD,   atlas: 'natural', col: 3, row: 2,
    faces: { top: { col: 2, row: 4 }, bottom: { col: 2, row: 4 }, side: { col: 3, row: 2 } } },
  { id: 'minecraft:oak_log',       name: 'Tronco de carvalho',  color: '#7a5b32', category: WOOD,   atlas: 'natural', col: 0, row: 3,
    faces: { top: { col: 1, row: 4 }, bottom: { col: 1, row: 4 }, side: { col: 0, row: 3 } } },
  { id: 'minecraft:dark_oak_log',  name: 'Tronco de carvalho escuro', color: '#3a2818', category: WOOD,   atlas: 'natural', col: 1, row: 3,
    faces: { top: { col: 3, row: 4 }, bottom: { col: 3, row: 4 }, side: { col: 1, row: 3 } } },
  { id: 'minecraft:oak_planks',    name: 'Tábuas de carvalho',        color: '#d89d53', category: WOOD,   atlas: 'natural', col: 2, row: 3 },
  { id: 'minecraft:oak_wood',      name: 'Madeira de carvalho',         color: '#5d4222', category: WOOD,   atlas: 'natural', col: 3, row: 3 },
  { id: 'minecraft:oak_leaves',    name: 'Folhas de carvalho',        color: '#4da52d', category: NATURE, atlas: 'natural', col: 0, row: 4 },

  // ── Atlas cor (8×4) — concrete rows 0-1, wool rows 2-3 ─────────────
  { id: 'minecraft:white_concrete',      name: 'Branco',         color: '#f2f3f3', category: CONCRETE, atlas: 'color', col: 0, row: 0 },
  { id: 'minecraft:light_gray_concrete', name: 'Cinza claro',    color: '#8e8e86', category: CONCRETE, atlas: 'color', col: 1, row: 0 },
  { id: 'minecraft:gray_concrete',       name: 'Cinza',          color: '#373a3e', category: CONCRETE, atlas: 'color', col: 2, row: 0 },
  { id: 'minecraft:black_concrete',      name: 'Preto',          color: '#080a0f', category: CONCRETE, atlas: 'color', col: 3, row: 0 },
  { id: 'minecraft:brown_concrete',      name: 'Castanho',       color: '#603b1f', category: CONCRETE, atlas: 'color', col: 4, row: 0 },
  { id: 'minecraft:red_concrete',        name: 'Vermelho',       color: '#ea3935', category: CONCRETE, atlas: 'color', col: 5, row: 0 },
  { id: 'minecraft:orange_concrete',     name: 'Laranja',        color: '#e06101', category: CONCRETE, atlas: 'color', col: 6, row: 0 },
  { id: 'minecraft:yellow_concrete',     name: 'Amarelo',        color: '#f0af15', category: CONCRETE, atlas: 'color', col: 7, row: 0 },
  { id: 'minecraft:lime_concrete',       name: 'Lima',           color: '#5ea918', category: CONCRETE, atlas: 'color', col: 0, row: 1 },
  { id: 'minecraft:green_concrete',      name: 'Verde',          color: '#495b24', category: CONCRETE, atlas: 'color', col: 1, row: 1 },
  { id: 'minecraft:cyan_concrete',       name: 'Ciano',          color: '#157788', category: CONCRETE, atlas: 'color', col: 2, row: 1 },
  { id: 'minecraft:light_blue_concrete', name: 'Azul claro',     color: '#2389c6', category: CONCRETE, atlas: 'color', col: 3, row: 1 },
  { id: 'minecraft:blue_concrete',       name: 'Azul',           color: '#2c2e8f', category: CONCRETE, atlas: 'color', col: 4, row: 1 },
  { id: 'minecraft:purple_concrete',     name: 'Roxo',           color: '#641f9c', category: CONCRETE, atlas: 'color', col: 5, row: 1 },
  { id: 'minecraft:magenta_concrete',    name: 'Magenta',        color: '#a9309f', category: CONCRETE, atlas: 'color', col: 6, row: 1 },
  { id: 'minecraft:pink_concrete',       name: 'Rosa',           color: '#d5658e', category: CONCRETE, atlas: 'color', col: 7, row: 1 },

  { id: 'minecraft:white_wool',      name: 'Lã branca',     color: '#e9ecec', category: WOOL, atlas: 'color', col: 0, row: 2 },
  { id: 'minecraft:light_gray_wool', name: 'Lã cinza clara', color: '#8d8d87', category: WOOL, atlas: 'color', col: 1, row: 2 },
  { id: 'minecraft:gray_wool',       name: 'Lã cinza',      color: '#3e4447', category: WOOL, atlas: 'color', col: 2, row: 2 },
  { id: 'minecraft:black_wool',      name: 'Lã preta',      color: '#141519', category: WOOL, atlas: 'color', col: 3, row: 2 },
  { id: 'minecraft:brown_wool',      name: 'Lã castanha',   color: '#724728', category: WOOL, atlas: 'color', col: 4, row: 2 },
  { id: 'minecraft:red_wool',        name: 'Lã vermelha',   color: '#a12722', category: WOOL, atlas: 'color', col: 5, row: 2 },
  { id: 'minecraft:orange_wool',     name: 'Lã laranja',    color: '#f07613', category: WOOL, atlas: 'color', col: 6, row: 2 },
  { id: 'minecraft:yellow_wool',     name: 'Lã amarela',    color: '#f8c628', category: WOOL, atlas: 'color', col: 7, row: 2 },
  { id: 'minecraft:lime_wool',       name: 'Lã lima',       color: '#70b919', category: WOOL, atlas: 'color', col: 0, row: 3 },
  { id: 'minecraft:green_wool',      name: 'Lã verde',      color: '#556e2c', category: WOOL, atlas: 'color', col: 1, row: 3 },
  { id: 'minecraft:cyan_wool',       name: 'Lã ciano',      color: '#178691', category: WOOL, atlas: 'color', col: 2, row: 3 },
  { id: 'minecraft:light_blue_wool', name: 'Lã azul clara', color: '#3aa8db', category: WOOL, atlas: 'color', col: 3, row: 3 },
  { id: 'minecraft:blue_wool',       name: 'Lã azul',       color: '#35399d', category: WOOL, atlas: 'color', col: 4, row: 3 },
  { id: 'minecraft:purple_wool',     name: 'Lã roxa',       color: '#7b2bb2', category: WOOL, atlas: 'color', col: 5, row: 3 },
  { id: 'minecraft:magenta_wool',    name: 'Lã magenta',    color: '#c64fbd', category: WOOL, atlas: 'color', col: 6, row: 3 },
  { id: 'minecraft:pink_wool',       name: 'Lã rosa',       color: '#ed8dac', category: WOOL, atlas: 'color', col: 7, row: 3 },

  // ── Atlas especial (4×4) ───────────────────────────────────────────
  { id: 'minecraft:glass',                     name: 'Vidro',           color: '#a8d8ff', category: GLASS,   atlas: 'special', col: 0, row: 0 },
  { id: 'minecraft:light_blue_stained_glass',  name: 'Vidro azul claro',      color: '#54c8fa', category: GLASS,   atlas: 'special', col: 1, row: 0 },
  { id: 'minecraft:gold_block',                name: 'Ouro',            color: '#f5d33b', category: SPECIAL, atlas: 'special', col: 2, row: 0 },
  { id: 'minecraft:iron_block',                name: 'Ferro',           color: '#d8d8d8', category: SPECIAL, atlas: 'special', col: 3, row: 0 },
  { id: 'minecraft:diamond_block',             name: 'Diamante',        color: '#63d6cf', category: SPECIAL, atlas: 'special', col: 0, row: 1 },
  { id: 'minecraft:emerald_block',             name: 'Esmeralda',       color: '#2ecc71', category: SPECIAL, atlas: 'special', col: 1, row: 1 },
  { id: 'minecraft:lapis_block',               name: 'Lápis-lazúli',    color: '#214aa6', category: SPECIAL, atlas: 'special', col: 2, row: 1 },
  { id: 'minecraft:amethyst_block',            name: 'Ametista',        color: '#8561c5', category: SPECIAL, atlas: 'special', col: 3, row: 1 },
  { id: 'minecraft:glowstone',                 name: 'Pedra luminosa',       color: '#d7a947', category: GLASS,   atlas: 'special', col: 0, row: 2 },
  { id: 'minecraft:sea_lantern',               name: 'Lanterna do mar', color: '#bce6df', category: GLASS,   atlas: 'special', col: 1, row: 2 },
  { id: 'minecraft:quartz_block',              name: 'Quartzo',         color: '#eee7dc', category: STONE,   atlas: 'special', col: 2, row: 2 },
  { id: 'minecraft:copper_block',              name: 'Cobre',           color: '#c87534', category: SPECIAL, atlas: 'special', col: 3, row: 2 },
  { id: 'minecraft:obsidian',                  name: 'Obsidiana',       color: '#1c0f2a', category: STONE,   atlas: 'special', col: 0, row: 3 },
  { id: 'minecraft:redstone_block',            name: 'Bloco de redstone', color: '#a52121', category: SPECIAL, atlas: 'special', col: 1, row: 3 },
  { id: 'minecraft:smooth_quartz',             name: 'Quartzo liso',         color: '#ece4d3', category: STONE,   atlas: 'special', col: 2, row: 3 },
  { id: 'minecraft:deepslate_bricks',          name: 'Tijolos de ardósia',   color: '#3a3a3a', category: STONE,   atlas: 'special', col: 3, row: 3 },
];

extendPalette(BLOCKS);
export const BLOCK_BY_ID = Object.fromEntries(BLOCKS.map((block) => [block.id, block]));

export function blockColor(id) {
  return BLOCK_BY_ID[id]?.color ?? '#94a3b8';
}

export function blockName(id) {
  const block = BLOCK_BY_ID[id];
  if (!block) return id.replace('minecraft:', '').replaceAll('_', ' ');
  const hint = block.id === id && block.states && details(block.states);
  return hint ? block.name + ' · ' + hint : block.name;
}

export function paletteBlocks() {
  return BLOCKS.filter((b) => !b.empty);
}

// Uma variante é uma chave de paleta, partilhada por todas as células iguais.
// Só a chave é serializada. O texto mostrado no guia vem do catálogo local.
const identifier = /^[a-z0-9_.-]+:[a-zA-Z0-9_./-]+$/;
const valid = ({ name, states, version }) =>
  identifier.test(name) &&
  typeof name === 'string' &&
  Number.isInteger(version) &&
  states &&
  typeof states === 'object' &&
  !Array.isArray(states) &&
  Object.entries(states).every(
    ([key, v]) =>
      /^[\w:.-]+$/.test(key) && (typeof v === 'string' || typeof v === 'boolean' || Number.isInteger(v)),
  );

const directions = ['este', 'oeste', 'sul', 'norte'];
const compass = { east: 'este', west: 'oeste', south: 'sul', north: 'norte' };
function details(states) {
  const hints = [];
  if (Number.isInteger(states.weirdo_direction) && directions[states.weirdo_direction])
    hints.push('sobe para ' + directions[states.weirdo_direction]);
  if (states.upside_down_bit) hints.push('invertida');
  if (states['minecraft:vertical_half'] === 'top') hints.push('superior');
  if (states['minecraft:vertical_half'] === 'bottom') hints.push('inferior');
  for (const key of ['torch_facing_direction', 'lever_direction']) {
    if (Object.hasOwn(compass, states[key])) hints.push(compass[states[key]]);
  }
  if (Number.isInteger(states.liquid_depth) && states.liquid_depth > 0)
    hints.push('nível ' + states.liquid_depth);
  if (
    states['minecraft:cardinal_direction'] &&
    Object.hasOwn(compass, states['minecraft:cardinal_direction'])
  )
    hints.push(compass[states['minecraft:cardinal_direction']]);
  if (Number.isInteger(states.direction)) hints.push(['sul', 'oeste', 'norte', 'este'][states.direction]);
  if (Number.isInteger(states.facing_direction))
    hints.push(['baixo', 'cima', 'norte', 'sul', 'oeste', 'este'][states.facing_direction]);
  if (states.open_bit) hints.push('aberto');
  if (states.upper_block_bit) hints.push('parte de cima');
  if (states.head_piece_bit) hints.push('cabeceira');
  if (states.pillar_axis === 'x' || states.pillar_axis === 'z')
    hints.push('eixo ' + states.pillar_axis.toUpperCase());
  return hints.filter(Boolean).join(' · ');
}

export function variant(entry, secondary = null) {
  if (!valid(entry) || (secondary && !valid(secondary))) throw new Error('Bloco ou estado inválido.');
  const { name, states, version } = entry;
  if (name === 'minecraft:air') return name;
  let base = BLOCK_BY_ID[name];
  if (!base) {
    base = {
      ...BLOCK_BY_ID['minecraft:unknown'],
      id: name,
      custom: true,
      name: name.replaceAll('_', ' '),
      states: {},
    };
    BLOCK_BY_ID[name] = base;
  }
  if (
    !base.custom &&
    !secondary &&
    version === blockVersion(base) &&
    JSON.stringify(states) === JSON.stringify(base.states)
  )
    return name;
  const key = name + '#' + encodeURIComponent(JSON.stringify([states, version, secondary]));
  if (!BLOCK_BY_ID[key]) {
    let look = base;
    if (name === 'minecraft:stonebrick' && ['mossy', 'cracked'].includes(states.stone_brick_type))
      look = BLOCK_BY_ID['minecraft:' + states.stone_brick_type + '_stone_bricks'];
    if (
      name === 'minecraft:double_stone_block_slab' &&
      ['wood', 'cobblestone', 'smooth_stone'].includes(states.stone_slab_type)
    )
      look =
        BLOCK_BY_ID[
          'minecraft:' + (states.stone_slab_type === 'wood' ? 'oak_planks' : states.stone_slab_type)
        ];
    const hint = details(states);
    BLOCK_BY_ID[key] = {
      ...look,
      id: name,
      states,
      version,
      secondary,
      name: look.name + (hint ? ' · ' + hint : ''),
    };
  }
  return key;
}

// As estruturas importadas conservam a versão de cada entrada. Para os
// blocos novos usa a revisão do catálogo em vez da dos 64 blocos originais.
export function blockVersion(block) {
  return block.version ?? (block.atlas === 'bedrock' ? 0x011a4603 : 17959425);
}

export function restoreBlock(key) {
  if (BLOCK_BY_ID[key]?.id) return;
  const split = key.indexOf('#');
  if (split < 0) return;
  const [states, version, secondary] = JSON.parse(decodeURIComponent(key.slice(split + 1)));
  if (variant({ name: key.slice(0, split), states, version }, secondary) !== key)
    throw new Error('Variante inválida.');
}

export function turnBlock(key, flip = false) {
  const block = BLOCK_BY_ID[key];
  const states = { ...block.states };
  if (flip) {
    if ('upside_down_bit' in states) states.upside_down_bit = !states.upside_down_bit;
    else if ('minecraft:vertical_half' in states)
      states['minecraft:vertical_half'] = states['minecraft:vertical_half'] === 'top' ? 'bottom' : 'top';
    else return key;
  } else if ('weirdo_direction' in states) states.weirdo_direction = [2, 3, 1, 0][states.weirdo_direction];
  else if ('minecraft:cardinal_direction' in states) {
    const order = ['north', 'east', 'south', 'west'];
    states['minecraft:cardinal_direction'] =
      order[(order.indexOf(states['minecraft:cardinal_direction']) + 1) % 4];
  } else if ('direction' in states) states.direction = (states.direction + 1) % 4;
  else if ('facing_direction' in states)
    states.facing_direction = [0, 1, 5, 4, 2, 3][states.facing_direction];
  else if ('ground_sign_direction' in states)
    states.ground_sign_direction = (states.ground_sign_direction + 4) % 16;
  else if ('pillar_axis' in states) states.pillar_axis = { x: 'z', z: 'y', y: 'x' }[states.pillar_axis];
  else return key;
  if (Object.values(states).includes(undefined) || JSON.stringify(states) === JSON.stringify(block.states))
    return key;
  return variant({ name: block.id, states, version: blockVersion(block) }, block.secondary);
}
