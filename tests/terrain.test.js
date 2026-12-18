import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createModel,
  setVoxel,
  getVoxel,
  createHistory,
  serializeModel,
  deserializeModel,
  loadCentered,
} from '../src/model.js';
import { createTools } from '../src/tools.js';
import { unpack } from '../src/copies.js';
import { column, instructions, printTiles } from '../src/guide.js';
import { mirrorCells, shape } from '../src/brush.js';

const stone = 'minecraft:stone',
  dirt = 'minecraft:dirt',
  air = 'minecraft:air';

test('projetos e cópias antigos mantêm a posição relativa e a altura ao abrir', () => {
  const size = { x: 32, y: 32, z: 32 };
  const old = createModel(size);
  setVoxel(old, 0, 0, 0, stone);
  setVoxel(old, 31, 31, 31, dirt);
  const target = createModel();
  const copy = { size, palette: [air, stone, dirt], data: 'B' + 'A'.repeat(32766) + 'C' };
  for (const project of [deserializeModel(JSON.stringify({ version: 1, ...old })), unpack(copy)]) {
    setVoxel(target, 0, 0, 0, stone);
    assert.equal(loadCentered(target, project), 0);
    assert.equal(getVoxel(target, 16, 0, 16), stone);
    assert.equal(getVoxel(target, 47, 31, 47), dirt);
    assert.equal(getVoxel(target, 0, 0, 0), air);
  }
});
test('compressão de sequências, padrão alternado e histórico nos extremos', () => {
  const model = createModel();
  const history = createHistory(model);
  setVoxel(model, 63, 31, 63, dirt);
  history.commit(model);
  assert(history.snapshot().length < 250);
  const sparse = serializeModel(model);
  model.cells = model.cells.map((_, i) => (i % 2 ? stone : dirt));
  history.commit(model);
  assert.deepEqual(deserializeModel(history.snapshot()), model);
  history.undo(model);
  assert.equal(serializeModel(model), sparse);
  history.redo(model);
  assert.equal(getVoxel(model, 63, 31, 63), stone);
  assert.throws(() => deserializeModel({ size: model.size, palette: [stone], runs: [0, 131073] }));
});
test('encher todos os quadrados e aplicar uma forma espelhada sem duplicados', () => {
  const model = createModel();
  const tools = createTools(model);
  tools.setTool('fill');
  tools.startStroke();
  tools.applyAt({ kind: 'floor', ghostVoxel: [63, 0, 63] });
  assert.equal(tools.endStroke().length, 4096);
  assert.equal(getVoxel(model, 0, 0, 0), stone);
  const volume = mirrorCells(shape('floor', [0, 1, 0], [63, 1, 63], 12), 64);
  assert.equal(volume.length, 49152);
  tools.setBlock(dirt);
  tools.startStroke();
  tools.applyCells(volume);
  assert.equal(tools.endStroke().length, 49152);
  assert.equal(getVoxel(model, 63, 12, 63), dirt);
});
test('coordenadas do guia de A1 até BL64 e totais das folhas A4', () => {
  assert.deepEqual([0, 25, 26, 51, 52, 63].map(column), ['A', 'Z', 'AA', 'AZ', 'BA', 'BL']);
  const model = createModel();
  for (const x of [0, 31, 32, 63]) for (const z of [0, 31, 32, 63]) setVoxel(model, x, 0, z, stone);
  setVoxel(model, 63, 2, 63, dirt);
  const { layers } = instructions(model);
  const tiles = printTiles(layers[0]);
  assert.equal(tiles.length, 4);
  for (const tile of tiles) {
    assert.equal(tile.width, 32);
    assert.equal(tile.rows.length, 32);
    assert.equal(tile.parts[0].count, 4);
    assert.equal(tile.total, 4);
  }
  assert.equal(printTiles(layers[1]).length, 1);
  const [last] = printTiles(layers[2]);
  assert.equal(last.x, 32);
  assert.equal(last.z, 32);
  assert.equal(last.rows[31][31].id, dirt);
});
