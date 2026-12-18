import test from 'node:test';
import assert from 'node:assert/strict';
import { paletteBlocks, BLOCK_BY_ID, turnBlock, variant } from '../src/blocks.js';
import { boxesFor } from '../src/block-shapes.js';
import { createModel, serializeModel, deserializeModel, loadCentered } from '../src/model.js';
import { importMcStructure, exportMcStructure, cropToBuild } from '../src/mcstructure.js';
import { parseNbt, isByte } from '../src/nbt.js';
import { generateBuilderCode, generateAgentCode } from '../src/makecode.js';
import { instructions } from '../src/guide.js';

test('catálogo completo cabe num modelo, é desenhável e volta do NBT sem perdas', () => {
  const keys = paletteBlocks().map((b) => b.id);
  const model = createModel({ x: 48, y: 1, z: 32 });
  model.cells.splice(0, keys.length, ...keys);
  for (const key of keys) {
    const block = BLOCK_BY_ID[key];
    assert.match(block.color, /^#[a-f0-9]{6}$/i);
    for (const box of boxesFor(block))
      for (let i = 0; i < 3; i++) assert.ok(box[i] >= 0 && box[i] < box[i + 3] && box[i + 3] <= 1, key);
  }
  const recovered = importMcStructure(exportMcStructure(model));
  assert.deepEqual(recovered.warnings, []);
  assert.deepEqual(recovered.model.cells, model.cells);
  assert.equal(generateBuilderCode(model).stats.placed, keys.length);
});

test('as oito escadas conservam a orientação, o tipo NBT, a versão e a água ao recarregar e recortar', () => {
  const model = createModel({ x: 8, y: 1, z: 1 });
  const name = 'minecraft:oak_stairs',
    version = 18153475;
  const water = { name: 'minecraft:water', states: { liquid_depth: 0 }, version };
  const keys = Array.from({ length: 8 }, (_, i) =>
    variant(
      { name, version, states: { upside_down_bit: i >= 4, weirdo_direction: i % 4 } },
      i === 0 ? water : null,
    ),
  );
  model.cells = keys;
  const saved = serializeModel(model);
  for (const key of keys) delete BLOCK_BY_ID[key];
  const target = createModel();
  assert.equal(
    loadCentered(target, deserializeModel(saved), (key) => !!BLOCK_BY_ID[key]?.atlas),
    0,
  );
  const cropped = cropToBuild(target);
  assert.deepEqual(cropped, model);
  const bytes = exportMcStructure(cropped);
  const {
    block_indices: [primary, secondary],
    palette,
  } = parseNbt(bytes).structure;
  const items = palette.default.block_palette;
  assert.deepEqual(items[secondary[0]], water);
  assert.ok(secondary.slice(1).every((i) => i === -1));
  primary.forEach((index, i) => {
    const b = items[index];
    assert.equal(b.name, name);
    assert.equal(b.version, version);
    assert.equal(b.states.weirdo_direction, i % 4);
    assert.equal(b.states.upside_down_bit, Number(i >= 4));
    assert.equal(isByte(b.states, 'upside_down_bit'), true);
    assert.equal(isByte(b.states, 'weirdo_direction'), false);
  });
  assert.deepEqual(importMcStructure(bytes).model.cells, keys);
  assert.equal(instructions(cropped).materials.length, 8);
  for (const generate of [generateBuilderCode, generateAgentCode]) {
    const { code, stats } = generate(cropped);
    assert.equal(stats.placed, 8);
    assert.match(code, /blocks\.blockByName\("oak_stairs"\)/);
    assert.ok(!code.includes('%5B'));
  }
});

test('rodar e inverter alteram a geometria e permitem voltar à peça original', () => {
  const stairs = 'minecraft:stone_stairs',
    slab = 'minecraft:cobblestone_slab';
  const boxes = (k) => boxesFor(BLOCK_BY_ID[k]);
  let key = stairs;
  const seen = new Set();
  for (let i = 0; i < 4; i++) {
    seen.add(JSON.stringify(boxes(key)));
    key = turnBlock(key);
  }
  assert.equal(key, stairs);
  assert.equal(seen.size, 4);
  for (const piece of [stairs, slab]) {
    assert.notDeepEqual(boxes(piece), boxes(turnBlock(piece, true)));
    assert.equal(turnBlock(turnBlock(piece, true), true), piece);
  }
  assert.deepEqual(boxes(turnBlock(slab, true)), [[0, 0.5, 0, 1, 1, 1]]);
  assert.equal(boxes('minecraft:double_stone_block_slab')[0][4], 1);
});

test('extensões mantêm o nome e os estados sem os usar como HTML', () => {
  const entry = { name: 'turma:telhado', states: { cor: '<b>azul</b>' }, version: 123 };
  const key = variant(entry);
  const model = createModel({ x: 1, y: 1, z: 1 });
  model.cells[0] = key;
  assert.doesNotMatch(instructions(model).materials[0].name, /[<>]/);
  assert.deepEqual(parseNbt(exportMcStructure(model)).structure.palette.default.block_palette[1], entry);
  assert.throws(() => variant({ ...entry, name: 'minecraft:<script>' }));
});
