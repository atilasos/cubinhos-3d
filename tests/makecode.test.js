import test from 'node:test';
import assert from 'node:assert/strict';
import { createModel, setVoxel } from '../src/model.js';
import { makecodeExpr, generateBuilderCode, generateAgentCode } from '../src/makecode.js';
import { paletteBlocks } from '../src/blocks.js';

const GRASS = 'minecraft:grass_block';
const GOLD = 'minecraft:gold_block';

// ── makecodeExpr ─────────────────────────────────────────────────────────────

test('todos os blocos da paleta têm expressão MakeCode', () => {
  for (const block of paletteBlocks()) {
    const entry = makecodeExpr(block.id);
    assert.ok(entry?.expr, `sem mapeamento MakeCode: ${block.id}`);
    if (entry.byName) assert.equal(entry.expr,'blocks.blockByName("'+block.id.slice(10)+'")');
    else assert.match(entry.expr, /^[A-Z][A-Z0-9_]*$/);
  }
});

test('nomes verificados: quartzo é BLOCK_OF_QUARTZ e lã branca é WOOL', () => {
  assert.equal(makecodeExpr('minecraft:quartz_block').expr, 'BLOCK_OF_QUARTZ');
  assert.equal(makecodeExpr('minecraft:white_wool').expr, 'WOOL');
  assert.equal(makecodeExpr('minecraft:red_wool').expr, 'RED_WOOL');
  assert.equal(makecodeExpr('minecraft:light_blue_concrete').expr, 'LIGHT_BLUE_CONCRETE');
});

test('blocos sem equivalente ficam marcados como aproximação', () => {
  assert.equal(makecodeExpr('minecraft:mud').approx, true);
  assert.equal(makecodeExpr('minecraft:deepslate_bricks').approx, true);
});

// ── generateBuilderCode ──────────────────────────────────────────────────────

test('builder: modelo vazio devolve código vazio', () => {
  const { code, stats } = generateBuilderCode(createModel({ x: 4, y: 4, z: 4 }));
  assert.equal(code, '');
  assert.equal(stats.placed, 0);
});

test('builder: gera onChat com place e coordenadas relativas com offset', () => {
  const m = createModel({ x: 8, y: 8, z: 8 });
  setVoxel(m, 3, 2, 4, GOLD);
  const { code, stats } = generateBuilderCode(m);
  assert.match(code, /player\.onChat\("construir", function \(\) \{/);
  // Bloco único na origem do recorte → pos(offset) = pos(2, 0, 2)
  assert.match(code, /blocks\.place\(GOLD_BLOCK, pos\(2, 0, 2\)\)/);
  assert.equal(stats.placed, 1);
  assert.equal(stats.fills, 0);
});

test('builder: filas de 3+ blocos iguais comprimem em blocks.fill', () => {
  const m = createModel({ x: 8, y: 2, z: 2 });
  for (let x = 0; x < 5; x += 1) setVoxel(m, x, 0, 0, GRASS);
  const { code, stats } = generateBuilderCode(m);
  assert.match(code, /blocks\.fill\(GRASS, pos\(2, 0, 2\), pos\(6, 0, 2\)\)/);
  assert.equal(stats.fills, 1);
  assert.equal(stats.placed, 5);
});

test('builder: blocos aproximados aparecem na nota do cabeçalho', () => {
  const m = createModel({ x: 2, y: 2, z: 2 });
  setVoxel(m, 0, 0, 0, 'minecraft:mud');
  const { code, stats } = generateBuilderCode(m);
  assert.match(code, /Lama → COARSE_DIRT/);
  assert.equal(stats.approx.length, 1);
});

// ── generateAgentCode ────────────────────────────────────────────────────────

test('agente: gera mapa por camadas com legenda coerente', () => {
  const m = createModel({ x: 3, y: 2, z: 2 });
  setVoxel(m, 0, 0, 0, GRASS);
  setVoxel(m, 1, 0, 0, GRASS);
  setVoxel(m, 2, 0, 1, GOLD);
  setVoxel(m, 0, 1, 0, GOLD);
  const { code, stats } = generateAgentCode(m);
  assert.match(code, /let letras = "AB"/);
  assert.match(code, /let blocos = \[GRASS, GOLD_BLOCK\]/);
  // Camada 0: fila z=0 é "AA." e fila z=1 é "..B"
  assert.match(code, /"AA\.\|\.\.B",/);
  // Camada 1: só o ouro em (0,1,0)
  assert.match(code, /"B\.\.\|\.\.\.",/);
  assert.match(code, /player\.onChat\("agente", function \(\) \{/);
  assert.match(code, /agent\.teleportToPlayer\(\)/);
  assert.equal(stats.placed, 4);
});

test('agente: modelo vazio devolve código vazio', () => {
  const { code } = generateAgentCode(createModel({ x: 2, y: 2, z: 2 }));
  assert.equal(code, '');
});

test('agente: blocos aproximados para a mesma constante partilham a letra', () => {
  const m = createModel({ x: 2, y: 1, z: 1 });
  setVoxel(m, 0, 0, 0, 'minecraft:oak_log');
  setVoxel(m, 1, 0, 0, 'minecraft:oak_wood');   // aproxima para LOG_OAK
  const { code } = generateAgentCode(m);
  assert.match(code, /let letras = "A"/);
  assert.match(code, /let blocos = \[LOG_OAK\]/);
  assert.match(code, /"AA",/);
});

test('legenda A = primeiro bloco encontrado, com nome em português', () => {
  const m = createModel({ x: 2, y: 1, z: 1 });
  setVoxel(m, 0, 0, 0, GRASS);
  const { code } = generateAgentCode(m);
  assert.match(code, /\/\/ {3}A = Relva/);
});
