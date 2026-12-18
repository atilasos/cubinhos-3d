// Gera código MakeCode (Code Builder do Minecraft Education) a partir do modelo.
// Duas variantes: "construtor" (blocks.place/fill, rápida) e "agente" (o robot
// constrói camada a camada). API verificada em minecraft.makecode.com/reference.

import { contentBounds } from './views.js';
import { blockName, BLOCK_BY_ID } from './blocks.js';

// id minecraft → constante MakeCode. approx=true quando o bloco não existe no
// MakeCode e usamos o mais parecido (confirmado contra as constantes internas).
const MAKECODE = {
  'minecraft:grass_block': { expr: 'GRASS' },
  'minecraft:dirt': { expr: 'DIRT' },
  'minecraft:sand': { expr: 'SAND' },
  'minecraft:snow': { expr: 'SNOW' },
  'minecraft:ice': { expr: 'ICE' },
  'minecraft:clay': { expr: 'CLAY' },
  'minecraft:stone': { expr: 'STONE' },
  'minecraft:cobblestone': { expr: 'COBBLESTONE' },
  'minecraft:gravel': { expr: 'GRAVEL' },
  'minecraft:mud': { expr: 'COARSE_DIRT', approx: true },
  'minecraft:birch_log': { expr: 'LOG_BIRCH' },
  'minecraft:oak_log': { expr: 'LOG_OAK' },
  'minecraft:dark_oak_log': { expr: 'LOG_DARK_OAK' },
  'minecraft:oak_planks': { expr: 'PLANKS_OAK' },
  'minecraft:oak_wood': { expr: 'LOG_OAK', approx: true },
  'minecraft:oak_leaves': { expr: 'LEAVES_OAK' },
  'minecraft:glass': { expr: 'GLASS' },
  'minecraft:light_blue_stained_glass': { expr: 'LIGHT_BLUE_STAINED_GLASS' },
  'minecraft:gold_block': { expr: 'GOLD_BLOCK' },
  'minecraft:iron_block': { expr: 'IRON_BLOCK' },
  'minecraft:diamond_block': { expr: 'DIAMOND_BLOCK' },
  'minecraft:emerald_block': { expr: 'EMERALD_BLOCK' },
  'minecraft:lapis_block': { expr: 'LAPIS_LAZULI_BLOCK' },
  'minecraft:amethyst_block': { expr: 'AMETHYST_BLOCK' },
  'minecraft:glowstone': { expr: 'GLOWSTONE' },
  'minecraft:sea_lantern': { expr: 'SEA_LANTERN' },
  'minecraft:quartz_block': { expr: 'BLOCK_OF_QUARTZ' },
  'minecraft:copper_block': { expr: 'BLOCK_OF_COPPER' },
  'minecraft:obsidian': { expr: 'OBSIDIAN' },
  'minecraft:redstone_block': { expr: 'REDSTONE_BLOCK' },
  'minecraft:smooth_quartz': { expr: 'BLOCK_OF_QUARTZ', approx: true },
  'minecraft:deepslate_bricks': { expr: 'STONE_BRICKS', approx: true },
};

// Concrete e wool: constantes por cor. Exceção: lã branca chama-se WOOL.
const COLORS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
  'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];
for (const color of COLORS) {
  MAKECODE[`minecraft:${color}_concrete`] = { expr: `${color.toUpperCase()}_CONCRETE` };
  MAKECODE[`minecraft:${color}_wool`] = { expr: color === 'white' ? 'WOOL' : `${color.toUpperCase()}_WOOL` };
}

const AIR = 'minecraft:air';
const OFFSET = { x: 2, y: 0, z: 2 };   // afastamento do jogador, em pos() relativa

export function makecodeExpr(blockId) {
  const block = BLOCK_BY_ID[blockId];
  if (!block?.atlas) return null;
  const mapped = MAKECODE[block.id];
  if (mapped && blockId === block.id) return mapped;
  const name = block.id.replace(/^minecraft:/, '');
  return {
    expr: mapped?.expr ?? 'blocks.blockByName(' + JSON.stringify(name) + ')',
    byName: !mapped,
    approx: Boolean(mapped?.approx || blockId !== block.id || Object.keys(block.states).length),
  };
}

function cellId(model, x, y, z) {
  return model.cells[x * model.size.y * model.size.z + y * model.size.z + z];
}

function collectApprox(model) {
  const seen = new Set();
  const approx = [];
  const unknown = [];
  for (const id of model.cells) {
    if (!id || id === AIR || seen.has(id)) continue;
    seen.add(id);
    const entry = makecodeExpr(id);
    if (!entry) unknown.push(id);
    else if (entry.approx || entry.byName) approx.push({ id, expr: entry.expr });
  }
  return { approx, unknown, distinct: seen.size };
}

function approxComment(approx) {
  if (!approx.length) return [];
  const lines = [
    '// Nota: confirma estes blocos na tua versão. O código não define as orientações nem os estados:',
  ];
  for (const { id, expr } of approx) {
    lines.push(`//   ${blockName(id)} → ${expr}`);
  }
  return lines;
}

// ── Variante construtor: blocks.place/fill relativos ao jogador ──────────────
// Comprime filas iguais ao longo de x em blocks.fill (runs >= 3).
export function generateBuilderCode(model, { chatCommand = 'construir' } = {}) {
  const bounds = contentBounds(model);
  if (!bounds) return { code: '', stats: emptyStats() };
  const { min, max } = bounds;
  const { approx, unknown } = collectApprox(model);

  const body = [];
  let placed = 0;
  let fills = 0;
  for (let y = min.y; y <= max.y; y += 1) {
    for (let z = min.z; z <= max.z; z += 1) {
      let x = min.x;
      while (x <= max.x) {
        const id = cellId(model, x, y, z);
        if (!id || id === AIR || !makecodeExpr(id)) { x += 1; continue; }
        let end = x;
        while (end + 1 <= max.x && cellId(model, end + 1, y, z) === id) end += 1;
        const expr = makecodeExpr(id).expr;
        const px = x - min.x + OFFSET.x;
        const py = y - min.y + OFFSET.y;
        const pz = z - min.z + OFFSET.z;
        const runLen = end - x + 1;
        if (runLen >= 3) {
          body.push(`    blocks.fill(${expr}, pos(${px}, ${py}, ${pz}), pos(${px + runLen - 1}, ${py}, ${pz}))`);
          fills += 1;
        } else {
          for (let i = 0; i < runLen; i += 1) {
            body.push(`    blocks.place(${expr}, pos(${px + i}, ${py}, ${pz}))`);
          }
        }
        placed += runLen;
        x = end + 1;
      }
    }
  }

  const size = { x: max.x - min.x + 1, y: max.y - min.y + 1, z: max.z - min.z + 1 };
  const code = [
    `// Constrói a tua obra (${size.x}×${size.y}×${size.z} blocos) ao teu lado.`,
    `// No Minecraft Education: abre o Code Builder (tecla C), cola este código`,
    `// em JavaScript e escreve "${chatCommand}" no chat do jogo.`,
    ...approxComment(approx),
    `player.onChat("${chatCommand}", function () {`,
    ...body,
    '})',
    '',
  ].join('\n');

  return { code, stats: { placed, fills, lines: body.length, approx, unknown, size } };
}

// ── Variante agente: constrói camada a camada a partir de um "mapa" ──────────
// Cada camada é uma string com filas separadas por "|"; "." é vazio e cada
// letra corresponde a um bloco na legenda. O agente anda em serpentina simples.
export function generateAgentCode(model, { chatCommand = 'agente' } = {}) {
  const bounds = contentBounds(model);
  if (!bounds) return { code: '', stats: emptyStats() };
  const { min, max } = bounds;
  const { approx, unknown } = collectApprox(model);

  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  // A legenda é indexada pela constante MakeCode, não pelo id: blocos
  // aproximados para a mesma constante partilham a letra.
  const letterByExpr = new Map();
  const legendExprs = [];
  const legendNames = [];
  let placed = 0;

  const layers = [];
  for (let y = min.y; y <= max.y; y += 1) {
    const rows = [];
    for (let z = min.z; z <= max.z; z += 1) {
      let row = '';
      for (let x = min.x; x <= max.x; x += 1) {
        const id = cellId(model, x, y, z);
        if (!id || id === AIR || !makecodeExpr(id)) { row += '.'; continue; }
        const expr = makecodeExpr(id).expr;
        if (!letterByExpr.has(expr)) {
          if (letterByExpr.size >= LETTERS.length) {
            return { code: '', stats: { ...emptyStats(), error: 'too-many-blocks', approx, unknown } };
          }
          const letter = LETTERS[letterByExpr.size];
          letterByExpr.set(expr, letter);
          legendExprs.push(expr);
          legendNames.push(`//   ${letter} = ${blockName(id)}`);
        }
        row += letterByExpr.get(expr);
        placed += 1;
      }
      rows.push(row);
    }
    layers.push(rows.join('|'));
  }

  const letters = [...letterByExpr.values()].join('');
  const size = { x: max.x - min.x + 1, y: max.y - min.y + 1, z: max.z - min.z + 1 };
  const code = [
    `// O agente constrói a tua obra (${size.x}×${size.y}×${size.z} blocos) camada a camada,`,
    `// para onde estiver virado. No Code Builder, cola este código em JavaScript`,
    `// e escreve "${chatCommand}" no chat. Legenda do mapa:`,
    ...legendNames,
    ...approxComment(approx),
    `let letras = "${letters}"`,
    `let blocos = [${legendExprs.join(', ')}]`,
    'let camadas = [',
    ...layers.map((layer) => `    "${layer}",`),
    ']',
    `player.onChat("${chatCommand}", function () {`,
    '    agent.teleportToPlayer()',
    '    agent.move(SixDirection.Up, 1)',
    '    agent.move(SixDirection.Forward, 2)',
    '    for (let y = 0; y < camadas.length; y++) {',
    '        let filas = camadas[y].split("|")',
    '        for (let z = 0; z < filas.length; z++) {',
    '            for (let x = 0; x < filas[z].length; x++) {',
    '                let letra = filas[z].charAt(x)',
    '                let qual = letras.indexOf(letra)',
    '                if (qual >= 0) {',
    '                    agent.setItem(blocos[qual], 64, 1)',
    '                    agent.setSlot(1)',
    '                    agent.place(SixDirection.Down)',
    '                }',
    '                if (x < filas[z].length - 1) {',
    '                    agent.move(SixDirection.Forward, 1)',
    '                }',
    '            }',
    '            agent.move(SixDirection.Back, filas[z].length - 1)',
    '            agent.move(SixDirection.Right, 1)',
    '        }',
    '        agent.move(SixDirection.Left, filas.length)',
    '        agent.move(SixDirection.Up, 1)',
    '    }',
    '})',
    '',
  ].join('\n');

  return { code, stats: { placed, lines: layers.length, approx, unknown, size } };
}

function emptyStats() {
  return { placed: 0, fills: 0, lines: 0, approx: [], unknown: [], size: null };
}
