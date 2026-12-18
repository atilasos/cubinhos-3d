import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKS, BLOCK_BY_ID, paletteBlocks, blockColor, blockName } from '../src/blocks.js';
import { bedrockGroups } from '../src/bedrock-data.js';
import { ATLASES } from '../src/atlas.js';

test('todos os identificadores Bedrock e três blocos antigos do castelo estão disponíveis', () => {
  const names = bedrockGroups.flatMap(([, keys]) => keys.split(' '));
  assert.equal(names.length, 1493);
  assert.equal(paletteBlocks().length, 1495);
  for (const k of [...names, 'yellow_flower', 'stonebrick', 'double_stone_block_slab']) {
    const id = 'minecraft:' + k;
    assert.equal(BLOCK_BY_ID[id].id, id);
    if (k !== 'air') assert.ok(BLOCK_BY_ID[id].atlas);
  }
});

test('os atlas originais mantêm os 64 blocos e o novo atlas acrescenta 1431', () => {
  const counts = { natural: 0, color: 0, special: 0, bedrock: 0 };
  for (const b of paletteBlocks()) counts[b.atlas] += 1;
  assert.deepEqual(counts, { natural: 16, color: 32, special: 16, bedrock: 1431 });
});

test('all block ids are unique', () => {
  const ids = paletteBlocks().map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('all block ids start with minecraft:', () => {
  for (const b of paletteBlocks()) assert.match(b.id, /^minecraft:/);
});

test('all (atlas, col, row) coordinates are valid', () => {
  for (const b of paletteBlocks()) {
    const meta = ATLASES[b.atlas];
    assert.ok(meta, `unknown atlas: ${b.atlas} for ${b.id}`);
    assert.ok(b.col >= 0 && b.col < meta.cols, `col out of range for ${b.id}`);
    assert.ok(b.row >= 0 && b.row < meta.rows, `row out of range for ${b.id}`);
  }
});

test('no two blocks share the same (atlas, col, row)', () => {
  const seen = new Set();
  for (const b of paletteBlocks()) {
    const key = `${b.atlas}:${b.col},${b.row}`;
    assert.ok(!seen.has(key), `duplicate atlas slot: ${key}`);
    seen.add(key);
  }
});

test('BLOCK_BY_ID resolves every palette block', () => {
  for (const b of paletteBlocks()) assert.equal(BLOCK_BY_ID[b.id], b);
});

test('legacy helpers still work', () => {
  assert.equal(blockName('minecraft:grass_block'), 'Relva');
  assert.match(blockColor('minecraft:grass_block'), /^#[0-9a-f]{6}$/i);
});

test('air block is present and marked empty', () => {
  assert.equal(BLOCK_BY_ID['minecraft:air'].empty, true);
});

test('faces (top/bottom/side) apontam para células válidas do atlas', () => {
  for (const b of paletteBlocks()) {
    if (!b.faces) continue;
    const meta = ATLASES[b.atlas];
    for (const key of ['top', 'bottom', 'side']) {
      const cell = b.faces[key];
      assert.ok(cell, `face ${key} em falta para ${b.id}`);
      assert.ok(cell.col >= 0 && cell.col < meta.cols, `faces.${key}.col fora do atlas para ${b.id}`);
      assert.ok(cell.row >= 0 && cell.row < meta.rows, `faces.${key}.row fora do atlas para ${b.id}`);
    }
  }
});

test('relva e troncos têm faces por lado', () => {
  for (const id of ['minecraft:grass_block', 'minecraft:oak_log', 'minecraft:birch_log', 'minecraft:dark_oak_log']) {
    assert.ok(BLOCK_BY_ID[id].faces, `${id} devia ter faces`);
  }
});
